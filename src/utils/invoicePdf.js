
import html2pdf from "html2pdf.js";
import { auth } from "../firebase";

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 8 * 1024 * 1024;

const getWorkerUrl = () => {
  const url = import.meta.env.VITE_CLOUDFLARE_API_URL?.trim();

  if (!url) {
    throw new Error("CLOUDFLARE_URL_MISSING: Worker URL is not configured.");
  }

  return url.replace(/\/+$/, "");
};

const waitForImages = async (doc) => {
  const images = Array.from(doc.images);

  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();

      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    })
  );
};

export async function generateInvoicePdf(invoiceHtml) {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("AUTH_REQUIRED: Please log in again.");
  }

  if (
    typeof invoiceHtml !== "string" ||
    !invoiceHtml.includes("print-invoice")
  ) {
    throw new Error("INVOICE_HTML_INVALID: Invoice markup is missing.");
  }

  if (new Blob([invoiceHtml]).size > MAX_HTML_BYTES) {
    throw new Error("INVOICE_TOO_LARGE: Invoice content is too large.");
  }

  const workerUrl = getWorkerUrl();

  const iframe = document.createElement("iframe");

  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "794px";
  iframe.style.height = "1123px";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");

  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument;

    if (!iframeDoc) {
      throw new Error("PDF_FRAME_FAILED: Unable to create PDF document.");
    }

    iframeDoc.open();
    iframeDoc.write(invoiceHtml);
    iframeDoc.close();

    await new Promise((resolve, reject) => {
      if (iframeDoc.readyState === "complete") {
        resolve();
        return;
      }

      iframe.onload = resolve;
      iframe.onerror = reject;
    });

    if (iframeDoc.fonts?.ready) {
      await iframeDoc.fonts.ready;
    }

    await waitForImages(iframeDoc);

    const invoiceElement = iframeDoc.querySelector(".print-invoice");

    if (!invoiceElement) {
      throw new Error("INVOICE_ELEMENT_MISSING");
    }

    const pdfBlob = await html2pdf()
      .set({
        margin: [8, 8, 8, 8],
        image: {
          type: "jpeg",
          quality: 0.98,
        },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
        pagebreak: {
          mode: ["css", "legacy"],
        },
      })
      .from(invoiceElement)
      .outputPdf("blob");

    if (!pdfBlob || pdfBlob.size < 100) {
      throw new Error("PDF_GENERATION_FAILED");
    }

    if (pdfBlob.size > MAX_PDF_BYTES) {
      throw new Error("PDF_TOO_LARGE: PDF exceeds the 8 MB limit.");
    }

    const idToken = await currentUser.getIdToken(true);
    console.log("BILLBOX AUTH DEBUG:", {
      userExists: !!currentUser,
      userId: currentUser?.uid || null,
      tokenExists: !!idToken,
      tokenLength: idToken?.length || 0,
      tokenParts: idToken?.split(".").length || 0,
      workerUrl,
    });

    const response = await fetch(`${workerUrl}/api/upload-invoice`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "X-Firebase-Auth": idToken,
        "Content-Type": "application/pdf",
        Accept: "application/json",
      },
      body: pdfBlob,
    });

    const responseText = await response.text();

    let result;

    try {
      result = responseText ? JSON.parse(responseText) : null;
    } catch {
      throw new Error(
        `API_INVALID_RESPONSE: Worker returned invalid response (${response.status}).`
      );
    }

    if (!response.ok || result?.success !== true) {
      throw new Error(
        result?.details ||
        result?.error ||
        `PDF upload failed (${response.status}).`
      );
    }

    const pdfUrl = result.pdfUrl || result.previewUrl;

    if (!pdfUrl) {
      throw new Error("PDF_URL_MISSING");
    }

    return pdfUrl;
  } finally {
    iframe.remove();
  }
}

export function getInvoiceApiUserMessage(error, language = "en") {
  const message = String(error?.message || "");

  if (message.includes("AUTH_REQUIRED")) {
    return language === "hi"
      ? "कृपया दोबारा लॉगिन करें।"
      : "Please log in again.";
  }

  if (message.includes("CLOUDFLARE_URL_MISSING")) {
    return language === "hi"
      ? "Cloudflare Worker URL configure नहीं है।"
      : "Cloudflare Worker URL is not configured.";
  }

  if (message.includes("PDF_TOO_LARGE")) {
    return language === "hi"
      ? "PDF का आकार 8 MB से अधिक है।"
      : "PDF exceeds the 8 MB limit.";
  }

  return language === "hi"
    ? `बिल PDF तैयार या अपलोड नहीं हो सकी। कारण: ${message || "अज्ञात त्रुटि"}`
    : `Unable to generate or upload invoice PDF. Reason: ${message || "Unknown error"}`;
}
