
import puppeteer from "@cloudflare/puppeteer";

let cachedJwks = null;
let jwksExpiresAt = 0;

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, X-Firebase-Auth",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);

  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeBase64Url(bytes) {
  let binary = "";

  for (const byte of new Uint8Array(bytes)) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getFirebaseJwks() {
  const now = Date.now();

  if (cachedJwks && now < jwksExpiresAt) {
    return cachedJwks;
  }

  const response = await fetch(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve Firebase public signing keys.");
  }

  const data = await response.json();
  cachedJwks = data.keys || [];

  const cacheControl = response.headers.get("Cache-Control") || "";
  const maxAge = Number(
    cacheControl.match(/max-age=(\d+)/i)?.[1] || 3600
  );

  jwksExpiresAt = now + Math.max(300, maxAge) * 1000;

  return cachedJwks;
}

async function verifyFirebaseIdToken(request, projectId) {
  const authorization = request.headers.get("Authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  const token =
    match?.[1] ||
    request.headers.get("X-Firebase-Auth") ||
    request.headers.get("X-Firebase-Token");

  if (!token) {
    throw new Error("Missing Firebase authentication token.");
  }

  const parts = token.split(".");

  if (parts.length !== 3) {
    throw new Error("Invalid Firebase token format.");
  }

  const header = JSON.parse(
    new TextDecoder().decode(decodeBase64Url(parts[0]))
  );

  const claims = JSON.parse(
    new TextDecoder().decode(decodeBase64Url(parts[1]))
  );

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Firebase token signature.");
  }

  const now = Math.floor(Date.now() / 1000);

  if (
    claims.aud !== projectId ||
    claims.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now + 60 ||
    !Number.isFinite(claims.auth_time) ||
    claims.auth_time > now + 60
  ) {
    throw new Error("Firebase token claims are invalid or expired.");
  }

  const jwks = await getFirebaseJwks();

  const jwk = jwks.find(
    (key) => key.kid === header.kid && key.alg === "RS256"
  );

  if (!jwk) {
    cachedJwks = null;
    jwksExpiresAt = 0;
    throw new Error("Firebase signing key was not found. Please retry.");
  }

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["verify"]
  );

  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );

  if (!valid) {
    throw new Error("Firebase token signature is invalid.");
  }

  return claims.sub;
}

async function hmacSignature(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return encodeBase64Url(signature);
}

async function verifyInvoiceLink(secret, value, signature) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    ["verify"]
  );

  return crypto.subtle.verify(
    "HMAC",
    key,
    decodeBase64Url(signature),
    new TextEncoder().encode(value)
  );
}

// ========================================
// CHROMIUM PDF GENERATION + R2 UPLOAD
// ========================================

async function uploadInvoice(request, env, url) {
  if (!env.INVOICES_BUCKET) {
    return json({
      success: false,
      error: "R2 bucket binding INVOICES_BUCKET is missing.",
    }, 500);
  }

  if (!env.FIREBASE_PROJECT_ID) {
    return json({
      success: false,
      error: "FIREBASE_PROJECT_ID is not configured.",
    }, 500);
  }

  if (!env.INVOICE_LINK_SECRET) {
    return json({
      success: false,
      error: "INVOICE_LINK_SECRET is not configured.",
    }, 500);
  }

  if (!env.BROWSER) {
    return json({
      success: false,
      error: "Cloudflare Browser binding BROWSER is missing.",
    }, 500);
  }

  let uid;

  try {
    uid = await verifyFirebaseIdToken(
      request,
      env.FIREBASE_PROJECT_ID
    );
  } catch (error) {
    return json({
      success: false,
      error: "Authentication failed.",
      details: error.message,
    }, 401);
  }

  const contentType = request.headers.get("Content-Type") || "";

  if (!contentType.toLowerCase().includes("application/json")) {
    return json({
      success: false,
      error: "Expected application/json request body.",
    }, 415);
  }

  const contentLength = Number(
    request.headers.get("Content-Length") || 0
  );

  if (contentLength > 2 * 1024 * 1024) {
    return json({
      success: false,
      error: "Invoice HTML exceeds the 2 MB limit.",
    }, 413);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json({
      success: false,
      error: "Invalid JSON request.",
    }, 400);
  }

  const html = body?.html;

  if (
    typeof html !== "string" ||
    !html.trim() ||
    new TextEncoder().encode(html).byteLength > 2 * 1024 * 1024 ||
    !/class=["'][^"']*\bprint-invoice\b/i.test(html)
  ) {
    return json({
      success: false,
      error: "Invalid invoice HTML.",
    }, 400);
  }

  let browser;

  try {
    // Launch Cloudflare Browser Run
    browser = await puppeteer.launch(env.BROWSER);

    const page = await browser.newPage();

    await page.setViewport({
      width: 1200,
      height: 1600,
      deviceScaleFactor: 1,
    });

    // Apply print CSS
    await page.emulateMediaType("print");

    // Load original invoice HTML
    await page.setContent(html, {
      waitUntil: "networkidle0",
      timeout: 30000,
    });

    // Wait for fonts and images
    await page.evaluate(async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      await Promise.all(
        Array.from(document.images).map((img) => {
          if (img.complete) {
            return Promise.resolve();
          }

          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        })
      );
    });

    // Generate real vector PDF using Chromium
    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
    });

    if (
      !pdfBytes ||
      pdfBytes.byteLength < 100 ||
      pdfBytes.byteLength > 8 * 1024 * 1024
    ) {
      return json({
        success: false,
        error: "Generated PDF is empty or exceeds 8 MB.",
      }, 413);
    }

    const prefix = new TextDecoder().decode(
      pdfBytes.slice(0, 5)
    );

    if (prefix !== "%PDF-") {
      return json({
        success: false,
        error: "Chromium generated an invalid PDF.",
      }, 500);
    }

    // Upload generated PDF to existing R2 bucket
    const id = crypto.randomUUID();
    const objectKey = `invoices/${id}.pdf`;

    await env.INVOICES_BUCKET.put(objectKey, pdfBytes, {
      httpMetadata: {
        contentType: "application/pdf",
        contentDisposition:
          'inline; filename="billbox-invoice.pdf"',
        cacheControl: "private, max-age=0, no-cache",
      },
      customMetadata: {
        ownerId: uid,
        createdAt: new Date().toISOString(),
      },
    });

    // Generate existing 7-day signed URL
    const expires =
      Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;

    const signedValue = `${objectKey}\n${expires}`;

    const signature = await hmacSignature(
      env.INVOICE_LINK_SECRET,
      signedValue
    );

    const pdfUrl =
      `${url.origin}/api/invoices/${id}.pdf?expires=${expires}&sig=${signature}`;

    return json({
      success: true,
      message: "Invoice PDF generated and uploaded successfully.",
      fileName: objectKey,
      pdfUrl,
      previewUrl: pdfUrl,
    });

  } catch (error) {
    console.error("Invoice PDF generation failed:", error);

    return json({
      success: false,
      error: "Invoice PDF generation failed.",
      details: error?.message || "Unknown error.",
    }, 500);

  } finally {
    // Always close browser to avoid consuming extra Browser Run time
    if (browser) {
      try {
        await browser.close();
      } catch (closeError) {
        console.error("Browser close failed:", closeError);
      }
    }
  }
}

// ========================================
// EXISTING INVOICE RETRIEVAL
// ========================================

async function serveInvoice(request, env, url, id) {
  if (!env.INVOICES_BUCKET || !env.INVOICE_LINK_SECRET) {
    return new Response(
      "Invoice storage is not configured.",
      { status: 500 }
    );
  }

  const expires = Number(url.searchParams.get("expires"));
  const signature = url.searchParams.get("sig") || "";

  const objectKey = `invoices/${id}.pdf`;
  const now = Math.floor(Date.now() / 1000);

  if (
    !Number.isFinite(expires) ||
    expires <= now ||
    expires > now + 7 * 24 * 60 * 60 + 60 ||
    !signature
  ) {
    return new Response(
      "This invoice link has expired or is invalid.",
      { status: 403 }
    );
  }

  let valid = false;

  try {
    valid = await verifyInvoiceLink(
      env.INVOICE_LINK_SECRET,
      `${objectKey}\n${expires}`,
      signature
    );
  } catch {
    valid = false;
  }

  if (!valid) {
    return new Response(
      "This invoice link is invalid.",
      { status: 403 }
    );
  }

  const object = await env.INVOICES_BUCKET.get(objectKey);

  if (!object) {
    return new Response(
      "Invoice not found.",
      { status: 404 }
    );
  }

  const headers = new Headers();

  object.writeHttpMetadata(headers);

  headers.set("Content-Type", "application/pdf");
  headers.set(
    "Content-Disposition",
    'inline; filename="billbox-invoice.pdf"'
  );
  headers.set("Cache-Control", "private, max-age=0, no-cache");
  headers.set("ETag", object.httpEtag);

  if (request.method === "HEAD") {
    return new Response(null, { headers });
  }

  return new Response(object.body, { headers });
}





// ========================================
// SUBSCRIPTION RECEIPT EMAIL
// ========================================

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

async function sendSubscriptionReceipt(request, env) {
  if (!env.FIREBASE_PROJECT_ID || !env.RESEND_API_KEY) {
    return json({
      success: false,
      error: "Firebase or Resend configuration is missing.",
    }, 500);
  }

  let uid;

  try {
    uid = await verifyFirebaseIdToken(
      request,
      env.FIREBASE_PROJECT_ID
    );
  } catch {
    return json({
      success: false,
      error: "Authentication failed.",
    }, 401);
  }

  // Only BillBox Admin can send receipts
  if (uid !== "TYIeFUesz4epuJpigQlcH5BR2ua2") {
    return json({
      success: false,
      error: "Unauthorized access.",
    }, 403);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json({
      success: false,
      error: "Invalid JSON request.",
    }, 400);
  }

  const {
    receiptNumber,
    shopName,
    ownerName,
    planName,
    amount,
    paymentMode,
    transactionId,
    paymentDate,
    startDate,
    endDate,
  } = body || {};

  const email = String(
    body?.recipientEmail || body?.email || ""
  ).trim();

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !receiptNumber ||
    !shopName ||
    !planName ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) < 0
  ) {
    return json({
      success: false,
      error: "Required receipt details are missing or invalid.",
    }, 400);
  }

  const safe = {
    receiptNumber: escapeHtml(receiptNumber),
    shopName: escapeHtml(shopName),
    ownerName: escapeHtml(ownerName || "Valued Customer"),
    planName: escapeHtml(planName),
    amount: Number(amount).toFixed(2),
    paymentMode: escapeHtml(paymentMode || "N/A"),
    transactionId: escapeHtml(transactionId || "N/A"),
    paymentDate: escapeHtml(paymentDate || "N/A"),
    startDate: escapeHtml(startDate || "N/A"),
    endDate: escapeHtml(endDate || "N/A"),
  };

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222">
      <div style="background:#101d3a;padding:25px;text-align:center;color:white">
        <h1 style="margin:0">BillBox</h1>
        <p style="margin:8px 0 0">Subscription Payment Receipt</p>
      </div>

      <div style="padding:25px;border:1px solid #eee">
        <h2>Payment Received</h2>
        <p>Hello ${safe.ownerName},</p>
        <p>Your BillBox subscription payment has been recorded successfully.</p>

        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Receipt No.</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.receiptNumber}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Shop</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.shopName}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Plan</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.planName}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Amount</td><td style="padding:10px;border-bottom:1px solid #eee">₹${safe.amount}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Payment Mode</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.paymentMode}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Transaction ID</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.transactionId}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Payment Date</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.paymentDate}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Valid From</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.startDate}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #eee">Valid Until</td><td style="padding:10px;border-bottom:1px solid #eee">${safe.endDate}</td></tr>
        </table>

        <p style="margin-top:25px">Thank you for choosing BillBox.</p>
        <p style="color:#777;font-size:12px">This is a computer-generated payment receipt.</p>
      </div>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "BillBox <receipts@billboxd.in>",
        to: [email],
        subject: `BillBox Subscription Receipt - ${receiptNumber}`,
        html,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Resend API error:", result);

      return json({
        success: false,
        error: "Receipt email could not be sent.",
      }, 502);
    }

    return json({
      success: true,
      message: "Subscription receipt email sent.",
      emailId: result.id,
    });

  } catch (error) {
    console.error("Receipt email error:", error);

    return json({
      success: false,
      error: "Email service request failed.",
    }, 500);
  }
}



// ========================================
// MAIN WORKER ROUTER
// ========================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: JSON_HEADERS,
      });
    }


    // SUBSCRIPTION RECEIPT EMAIL ROUTE
    if (path === "/api/send-subscription-receipt") {
      if (request.method !== "POST") {
        return json({
          success: false,
          error: "Method not allowed.",
        }, 405);
      }

      try {
        return await sendSubscriptionReceipt(request, env);
      } catch (error) {
        console.error("Subscription receipt route failed:", error);

        return json({
          success: false,
          error: "Subscription receipt email failed.",
        }, 500);
      }
    }

    if (path === "/api/upload-invoice") {
      if (request.method === "GET") {
        return json({
          success: true,
          message: "Cloudflare Invoice API is available.",
          route: "/api/upload-invoice",
          methods: ["POST"],
          upload: "application/json (invoice HTML)",
        });
      }

      if (request.method !== "POST") {
        return json({
          success: false,
          error: "Method not allowed.",
        }, 405);
      }

      try {
        return await uploadInvoice(request, env, url);
      } catch (error) {
        console.error("Invoice PDF upload failed:", error);

        return json({
          success: false,
          error: "Invoice PDF upload failed.",
          details: error?.message || "Unknown error.",
        }, 500);
      }
    }

    const invoiceMatch = path.match(
      /^\/api\/invoices\/([0-9a-f-]+)\.pdf$/i
    );

    if (
      invoiceMatch &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      return serveInvoice(
        request,
        env,
        url,
        invoiceMatch[1]
      );
    }

    return env.ASSETS.fetch(request);
  },
};
