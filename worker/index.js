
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
