
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";

/**
 * Extract text from PDF file
 */
export const extractTextFromPDF = async (filePath) => {
  let parser;

  try {
    console.log("Reading PDF:", filePath);

    const dataBuffer = await fs.readFile(filePath);

    if (!dataBuffer || dataBuffer.length === 0) {
      throw new Error("PDF file is empty");
    }

    // Correct PDFParse v2 initialization
    parser = new PDFParse({
      data: new Uint8Array(dataBuffer),
    });

    console.log("Starting PDF text extraction...");

    const data = await parser.getText();

    const extractedText = data.text || "";

    console.log("PDF extraction completed");
    console.log("Pages:", data.total);
    console.log("Extracted characters:", extractedText.length);

    if (!extractedText.trim()) {
      throw new Error(
        "No text found in PDF. The PDF may be scanned or image-based."
      );
    }

    return {
      text: extractedText,
      numPages: data.total,
      info: data.info || {},
    };

  } catch (error) {
    console.error("PDF parsing error:", error.message);
    throw error;

  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
};
