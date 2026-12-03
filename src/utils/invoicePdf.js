
import { auth } from "../firebase";

const MAX_HTML_BYTES = 2 * 1024 * 1024;

const getWorkerUrl = () => {
  const url = import.meta.env.VITE_CLOUDFLARE_API_URL?.trim();

  if (!url) {
    throw new Error(
      "CLOUDFLARE_URL_MISSING: Worker URL is not configured."
    );
  }

  return url.replace(/\/+$/, "");
};

/**
 * Sends original invoice HTML to Cloudflare Worker.
 * Chromium generates the A4 PDF on the server.
 * Generated PDF is uploaded to the existing R2 bucket.
 */
export async function generateInvoicePdf(invoiceHtml) {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("AUTH_REQUIRED: Please log in again.");
  }

  if (
    typeof invoiceHtml !== "string" ||
    !invoiceHtml.trim() ||
    !invoiceHtml.includes("print-invoice")
  ) {
    throw new Error(
      "INVOICE_HTML_INVALID: Invoice markup is missing."
    );
  }

  const htmlBlob = new Blob([invoiceHtml], {
    type: "text/html;charset=utf-8",
  });

  if (htmlBlob.size > MAX_HTML_BYTES) {
    throw new Error(
      "INVOICE_TOO_LARGE: Invoice content exceeds the 2 MB limit."
    );
  }

  const workerUrl = getWorkerUrl();

  // Get fresh Firebase authentication token
  const idToken = await currentUser.getIdToken(true);

  // Send HTML instead of an already generated PDF
  const response = await fetch(
    `${workerUrl}/api/upload-invoice`,
    {
      method: "POST",

      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },

      body: JSON.stringify({
        html: invoiceHtml,
      }),
    }
  );

  const responseText = await response.text();

  let result;

  try {
    result = responseText
      ? JSON.parse(responseText)
      : null;
  } catch {
    throw new Error(
      `API_INVALID_RESPONSE: Worker returned invalid response (${response.status}).`
    );
  }

  if (!response.ok || result?.success !== true) {
    throw new Error(
      result?.details ||
        result?.error ||
        `PDF generation failed (${response.status}).`
    );
  }

  const pdfUrl = result.pdfUrl || result.previewUrl;

  if (
    typeof pdfUrl !== "string" ||
    !pdfUrl.startsWith("https://")
  ) {
    throw new Error("PDF_URL_MISSING: Invalid PDF URL returned.");
  }

  return pdfUrl;
}

/**
 * Converts technical errors into user-friendly messages.
 */
export function getInvoiceApiUserMessage(
  error,
  language = "en"
) {
  const message = String(error?.message || "");

  if (message.includes("AUTH_REQUIRED") ||
      message.includes("Authentication failed")) {
    return language === "hi"
      ? "कृपया दोबारा लॉगिन करें।"
      : "Please log in again.";
  }

  if (message.includes("CLOUDFLARE_URL_MISSING")) {
    return language === "hi"
      ? "Cloudflare Worker URL configure नहीं है।"
      : "Cloudflare Worker URL is not configured.";
  }

  if (message.includes("INVOICE_HTML_INVALID")) {
    return language === "hi"
      ? "बिल का डेटा सही नहीं है। कृपया दोबारा प्रयास करें।"
      : "Invoice content is invalid. Please try again.";
  }

  if (
    message.includes("INVOICE_TOO_LARGE") ||
    message.includes("2 MB")
  ) {
    return language === "hi"
      ? "बिल का HTML आकार 2 MB से अधिक है।"
      : "Invoice content exceeds the 2 MB limit.";
  }

  if (
    message.includes("8 MB") ||
    message.includes("PDF_TOO_LARGE")
  ) {
    return language === "hi"
      ? "PDF का आकार 8 MB से अधिक है।"
      : "PDF exceeds the 8 MB limit.";
  }

  return language === "hi"
    ? `बिल PDF तैयार या अपलोड नहीं हो सकी। कारण: ${
        message || "अज्ञात त्रुटि"
      }`
    : `Unable to generate or upload invoice PDF. Reason: ${
        message || "Unknown error"
      }`;
}
