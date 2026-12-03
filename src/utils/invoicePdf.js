import html2pdf from "html2pdf.js";
import { auth } from "../firebase";

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 8 * 1024 * 1024;

const getWorkerUrl = () => {
  const url = import.meta.env.VITE_CLOUDFLARE_API_URL?.trim();

  if (!url) {
    throw new Error(
      "CLOUDFLARE_URL_MISSING: Worker URL is not configured."
    );
  }

  return url.replace(/\/+$/, "");
};

const waitForImages = async (doc) => {
  await Promise.all(
    Array.from(doc.images).map(async (img) => {
      if (img.complete && img.naturalWidth > 0) return;

      if (typeof img.decode === "function") {
        try {
          await img.decode();
          return;
        } catch {
          // Use load fallback
        }
      }

      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    })
  );
};

/**
 * html2canvas does not apply @media print rules automatically.
 * Copy the contents of print media rules into a normal stylesheet so the
 * PDF uses the invoice's existing print typography, visibility and layout.
 */
const applyPrintStylesForPdf = (doc) => {
  const rulesToApply = [];

  const collect = (rules, insidePrint = false) => {
    Array.from(rules || []).forEach((rule) => {
      // CSSMediaRule
      if (rule.type === 4) {
        const mediaText =
          rule.conditionText || rule.media?.mediaText || "";

        if (insidePrint || /\bprint\b/i.test(mediaText)) {
          collect(rule.cssRules, true);
        }

        return;
      }

      if (!insidePrint) return;

      // CSSPageRule (@page) is handled by jsPDF's A4 page configuration.
      if (rule.type === 6) return;

      if (rule.cssRules) {
        collect(rule.cssRules, true);
        return;
      }

      if (rule.cssText) {
        rulesToApply.push(rule.cssText);
      }
    });
  };

  Array.from(doc.styleSheets).forEach((sheet) => {
    try {
      collect(sheet.cssRules);
    } catch (error) {
      console.warn(
        "BillBox: a stylesheet's print rules could not be read.",
        error
      );
    }
  });

  if (!rulesToApply.length) {
    console.warn("BillBox: no readable @media print rules were found.");
    return;
  }

  const style = doc.createElement("style");

  style.setAttribute("data-billbox-pdf-print-styles", "true");
  style.textContent = rulesToApply.join("\n");

  doc.head.appendChild(style);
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
      throw new Error(
        "PDF_FRAME_FAILED: Unable to create PDF document."
      );
    }

    iframeDoc.open();
    iframeDoc.write(invoiceHtml);
    iframeDoc.close();

    await new Promise((resolve, reject) => {
      if (iframeDoc.readyState === "complete") {
        return resolve();
      }

      iframe.onload = resolve;
      iframe.onerror = reject;
    });

    await Promise.all(
      Array.from(
        iframeDoc.querySelectorAll('link[rel="stylesheet"]')
      ).map(
        (link) =>
          new Promise((resolve) => {
            if (link.sheet) return resolve();

            link.onload = resolve;
            link.onerror = resolve;
          })
      )
    );

    if (iframeDoc.fonts?.ready) {
      await iframeDoc.fonts.ready;
    }

    await waitForImages(iframeDoc);

    // Make the same print-only CSS used by window.print()
    // available to html2canvas.
    applyPrintStylesForPdf(iframeDoc);

    const invoiceElement =
      iframeDoc.querySelector(".print-invoice");

    if (!invoiceElement) {
      throw new Error("INVOICE_ELEMENT_MISSING");
    }

    invoiceElement.style.display = "flex";
    invoiceElement.style.visibility = "visible";
    invoiceElement.style.width = "194mm";
    invoiceElement.style.maxWidth = "194mm";
    invoiceElement.style.margin = "0 auto";
    invoiceElement.style.background = "#ffffff";

    const pdfBlob = await html2pdf()
      .set({
        margin: [8, 8, 8, 8],

        image: {
          type: "jpeg",
          quality: 0.98,
        },

        html2canvas: {
          scale: 3,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          windowWidth: 794,
          windowHeight: 1123,
          scrollX: 0,
          scrollY: 0,
          logging: false,
        },

        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
          compress: true,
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
      throw new Error(
        "PDF_TOO_LARGE: PDF exceeds the 8 MB limit."
      );
    }

    const idToken = await currentUser.getIdToken(true);

    // Never log or expose Firebase ID tokens in browser logs.
    const response = await fetch(
      `${workerUrl}/api/upload-invoice`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/pdf",
          Accept: "application/json",
        },
        body: pdfBlob,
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

export function getInvoiceApiUserMessage(
  error,
  language = "en"
) {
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
    ? `बिल PDF तैयार या अपलोड नहीं हो सकी। कारण: ${
        message || "अज्ञात त्रुटि"
      }`
    : `Unable to generate or upload invoice PDF. Reason: ${
        message || "Unknown error"
      }`;
}