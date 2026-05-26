import express from "express";
import multer from "multer";
import {
  extractPdfPages,
  getPdfInfo,
  mergePdfs,
  rotatePdfPages,
  splitPdf,
  watermarkPdf,
} from "./tools/pdf.js";
import { toolCatalog } from "./tools/registry.js";

const app = express();
const vercelFunctionPayloadLimitBytes = 4 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: vercelFunctionPayloadLimitBytes,
    files: 30,
  },
});

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/tools", (_req, res) => {
  res.json(toolCatalog);
});

app.post("/api/pdf/merge", upload.array("files", 30), async (req, res, next) => {
  try {
    if (!req.files?.length || req.files.length < 2) {
      return res.status(400).json({ error: "Upload at least two PDF files." });
    }

    const bytes = await mergePdfs(req.files);
    sendFile(res, bytes, "merged.pdf", "application/pdf");
  } catch (error) {
    next(error);
  }
});

app.post("/api/pdf/split", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Upload one PDF file." });
    }

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="split-pages.zip"');
    await splitPdf(req.file, res);
  } catch (error) {
    next(error);
  }
});

app.post("/api/pdf/extract", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Upload one PDF file." });
    }

    const bytes = await extractPdfPages(req.file, req.body.pages);
    sendFile(res, bytes, "extracted-pages.pdf", "application/pdf");
  } catch (error) {
    next(error);
  }
});

app.post("/api/pdf/rotate", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Upload one PDF file." });
    }

    const bytes = await rotatePdfPages(req.file, req.body.degrees, req.body.pages);
    sendFile(res, bytes, "rotated.pdf", "application/pdf");
  } catch (error) {
    next(error);
  }
});

app.post("/api/pdf/watermark", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Upload one PDF file." });
    }

    const bytes = await watermarkPdf(req.file, req.body.text);
    sendFile(res, bytes, "watermarked.pdf", "application/pdf");
  } catch (error) {
    next(error);
  }
});

app.post("/api/pdf/info", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Upload one PDF file." });
    }

    res.json(await getPdfInfo(req.file));
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error:
        "This file is too large for the Vercel-hosted API. Keep uploads under 4 MB or move PDF processing to a separate backend.",
    });
  }

  const status = error.statusCode || 500;
  res.status(status).json({ error: error.message || "Something went wrong." });
});

const port = process.env.PORT || 4000;
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`API running on http://localhost:${port}`);
  });
}

function sendFile(res, bytes, filename, contentType) {
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(Buffer.from(bytes));
}

export default app;
