import archiver from "archiver";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";

export async function mergePdfs(files) {
  const output = await PDFDocument.create();

  for (const file of files) {
    const source = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
    const copiedPages = await output.copyPages(source, source.getPageIndices());
    copiedPages.forEach((page) => output.addPage(page));
  }

  return output.save();
}

export async function splitPdf(file, writable) {
  const source = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
  const archive = archiver("zip", { zlib: { level: 9 } });

  archive.on("error", (error) => {
    throw error;
  });

  archive.pipe(writable);

  for (const pageIndex of source.getPageIndices()) {
    const output = await PDFDocument.create();
    const [page] = await output.copyPages(source, [pageIndex]);
    output.addPage(page);
    const bytes = await output.save();
    archive.append(Buffer.from(bytes), {
      name: `${cleanBaseName(file.originalname)}-page-${pageIndex + 1}.pdf`,
    });
  }

  await archive.finalize();
}

export async function extractPdfPages(file, pageRange) {
  const source = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
  const pageIndices = parsePageSelection(pageRange, source.getPageCount());
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, pageIndices);
  pages.forEach((page) => output.addPage(page));
  return output.save();
}

export async function rotatePdfPages(file, degreesValue = "90", pageRange = "") {
  const angle = Number(degreesValue);
  if (![90, 180, 270].includes(angle)) {
    throw userError("Rotation must be 90, 180, or 270 degrees.");
  }

  const document = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
  const pageIndices = pageRange?.trim()
    ? parsePageSelection(pageRange, document.getPageCount())
    : document.getPageIndices();

  for (const pageIndex of pageIndices) {
    const page = document.getPage(pageIndex);
    const currentAngle = page.getRotation().angle;
    page.setRotation(degrees((currentAngle + angle) % 360));
  }

  return document.save();
}

export async function watermarkPdf(file, text = "Confidential") {
  const stampText = text.trim();
  if (!stampText) {
    throw userError("Enter watermark text.");
  }

  const document = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
  const font = await document.embedFont(StandardFonts.HelveticaBold);

  for (const page of document.getPages()) {
    const { width, height } = page.getSize();
    const fontSize = Math.max(28, Math.min(width, height) / 10);
    const textWidth = font.widthOfTextAtSize(stampText, fontSize);

    page.drawText(stampText, {
      x: (width - textWidth) / 2,
      y: height / 2,
      size: fontSize,
      font,
      color: rgb(0.86, 0.18, 0.13),
      opacity: 0.22,
      rotate: degrees(-35),
    });
  }

  return document.save();
}

export async function getPdfInfo(file) {
  const document = await PDFDocument.load(file.buffer, { ignoreEncryption: false });

  return {
    name: file.originalname,
    size: file.size,
    pages: document.getPageCount(),
    title: document.getTitle() || "",
    author: document.getAuthor() || "",
    subject: document.getSubject() || "",
    creator: document.getCreator() || "",
    producer: document.getProducer() || "",
    created: document.getCreationDate()?.toISOString() || "",
    modified: document.getModificationDate()?.toISOString() || "",
  };
}

function parsePageSelection(value, pageCount) {
  if (!value?.trim()) {
    throw userError("Enter pages to extract, for example 1-3, 7.");
  }

  const selected = new Set();
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);

  for (const part of parts) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) {
      throw userError(`Invalid page selection: ${part}`);
    }

    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > pageCount) {
      throw userError(`Page selection ${part} is outside this PDF's ${pageCount} pages.`);
    }

    for (let page = start; page <= end; page += 1) {
      selected.add(page - 1);
    }
  }

  return [...selected].sort((a, b) => a - b);
}

function cleanBaseName(filename) {
  return filename.replace(/\.pdf$/i, "").replace(/[^\w.-]+/g, "-") || "pdf";
}

function userError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
