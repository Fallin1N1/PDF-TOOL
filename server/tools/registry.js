export const toolCatalog = [
  {
    id: "workflows",
    label: "Workflows",
    tools: [
      tool("merge", "Merge PDF", "Combine PDFs in the order you want with a fast PDF merger.", "ready", {
        endpoint: "/api/pdf/merge",
        mode: "multi",
        accepts: ".pdf",
      }),
      tool("split", "Split PDF", "Separate one page or a whole set into independent PDF files.", "ready", {
        endpoint: "/api/pdf/split",
        mode: "single",
        accepts: ".pdf",
      }),
      tool("compress", "Compress PDF", "Reduce file size while keeping strong visual quality.", "planned"),
      tool("scan-to-pdf", "Scan to PDF", "Capture document scans and turn them into PDFs.", "planned"),
    ],
  },
  {
    id: "organize",
    label: "Organize PDF",
    tools: [
      tool("organize", "Organize PDF", "Sort, delete, reorder, and insert PDF pages.", "planned"),
      tool("extract", "Extract Pages", "Create a new PDF from selected pages like 1-3, 7.", "ready", {
        endpoint: "/api/pdf/extract",
        mode: "single",
        accepts: ".pdf",
        fields: [{ name: "pages", label: "Pages", placeholder: "1-3, 7" }],
      }),
      tool("rotate", "Rotate PDF", "Rotate all pages, or selected pages, by 90, 180, or 270 degrees.", "ready", {
        endpoint: "/api/pdf/rotate",
        mode: "single",
        accepts: ".pdf",
        fields: [
          { name: "degrees", label: "Degrees", placeholder: "90" },
          { name: "pages", label: "Pages", placeholder: "All pages" },
        ],
      }),
      tool("crop", "Crop PDF", "Crop margins or selected page areas.", "planned"),
      tool("page-numbers", "Page Numbers", "Add page numbers with position, style, and size options.", "planned"),
    ],
  },
  {
    id: "optimize",
    label: "Optimize PDF",
    tools: [
      tool("repair", "Repair PDF", "Recover data from damaged or corrupt PDF files.", "planned"),
      tool("pdf-info", "PDF Info", "Read page count, title, author, dates, and file size.", "ready", {
        endpoint: "/api/pdf/info",
        mode: "single",
        accepts: ".pdf",
        responseType: "json",
      }),
      tool("pdf-to-pdfa", "PDF to PDF/A", "Create archive-friendly PDF/A documents.", "planned"),
      tool("compare", "Compare PDF", "Show side-by-side document differences.", "planned"),
    ],
  },
  {
    id: "convert",
    label: "Convert PDF",
    tools: [
      tool("pdf-to-word", "PDF to Word", "Convert PDF files into editable DOC and DOCX documents.", "planned"),
      tool("pdf-to-ppt", "PDF to PowerPoint", "Turn PDF files into editable presentation slides.", "planned"),
      tool("pdf-to-excel", "PDF to Excel", "Pull tabular data from PDFs into spreadsheets.", "planned"),
      tool("word-to-pdf", "Word to PDF", "Convert DOC and DOCX documents to PDF.", "planned"),
      tool("ppt-to-pdf", "PowerPoint to PDF", "Convert PPT and PPTX files into clean PDFs.", "planned"),
      tool("excel-to-pdf", "Excel to PDF", "Convert spreadsheets into print-ready PDF files.", "planned"),
      tool("pdf-to-jpg", "PDF to JPG", "Export PDF pages as JPG images.", "planned"),
      tool("jpg-to-pdf", "JPG to PDF", "Turn images into a PDF document.", "planned"),
      tool("html-to-pdf", "HTML to PDF", "Convert webpages or pasted HTML into PDF.", "planned"),
    ],
  },
  {
    id: "edit",
    label: "Edit PDF",
    tools: [
      tool("edit-pdf", "Edit PDF", "Add text, shapes, images, and annotations.", "planned"),
      tool("watermark", "Watermark", "Stamp text across every PDF page.", "ready", {
        endpoint: "/api/pdf/watermark",
        mode: "single",
        accepts: ".pdf",
        fields: [{ name: "text", label: "Watermark Text", placeholder: "Confidential" }],
      }),
      tool("sign", "Sign PDF", "Sign yourself or request electronic signatures.", "planned"),
      tool("redact", "Redact PDF", "Permanently remove sensitive text and graphics.", "planned"),
      tool("pdf-forms", "PDF Forms", "Create and fill interactive PDF forms.", "planned", { badge: "New" }),
      tool("ocr", "OCR PDF", "Make scanned PDF text searchable and selectable.", "planned"),
    ],
  },
  {
    id: "security",
    label: "PDF Security",
    tools: [
      tool("unlock", "Unlock PDF", "Remove PDF password security when you have permission.", "planned"),
      tool("protect", "Protect PDF", "Add password protection and permission controls.", "planned"),
      tool("encrypt", "Encrypt PDF", "Secure PDF files with stronger encryption options.", "planned"),
      tool("permissions", "PDF Permissions", "Control printing, copying, and editing behavior.", "planned"),
    ],
  },
  {
    id: "intelligence",
    label: "PDF Intelligence",
    tools: [
      tool("ai-summarizer", "AI Summarizer", "Generate concise summaries from PDF content.", "planned", {
        badge: "New",
      }),
      tool("translate", "Translate PDF", "Translate documents while preserving layout.", "planned", {
        badge: "New",
      }),
      tool("chat-pdf", "Chat with PDF", "Ask questions about a PDF and get grounded answers.", "planned", {
        badge: "New",
      }),
      tool("extract-data", "Extract Data", "Pull names, dates, totals, tables, and key fields.", "planned"),
    ],
  },
  {
    id: "more",
    label: "More Tools",
    tools: [
      tool("image-tools", "Image Tools", "Resize, convert, compress, and clean image files.", "planned"),
      tool("excel-tools", "Excel Tools", "Merge, split, clean, and convert spreadsheets.", "planned"),
      tool("ppt-tools", "PPT Tools", "Compress, convert, and organize presentations.", "planned"),
      tool("word-tools", "Word Tools", "Convert, merge, split, and clean Word documents.", "planned"),
    ],
  },
];

function tool(id, title, description, status, options = {}) {
  return {
    id,
    title,
    description,
    status,
    ...options,
  };
}
