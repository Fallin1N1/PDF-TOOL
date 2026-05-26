import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import JSZip from "jszip";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import {
  ArrowLeft,
  BadgeInfo,
  Bot,
  Braces,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  Crop,
  Download,
  Eraser,
  FileArchive,
  FileCheck2,
  FileCog,
  FileImage,
  FileInput,
  FileLock2,
  FileOutput,
  FilePenLine,
  FilePlus2,
  FileScan,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileType2,
  Files,
  FormInput,
  Globe2,
  Home,
  Languages,
  Layers3,
  ListOrdered,
  LockKeyholeOpen,
  Menu,
  Minimize2,
  PanelTop,
  RotateCw,
  Search,
  Scissors,
  ShieldCheck,
  Sparkles,
  Stamp,
  Table2,
  Wrench,
  X,
} from "lucide-react";
import "./styles.css";

const MAX_BROWSER_UPLOAD_MB = 50;
const MAX_BROWSER_UPLOAD_BYTES = MAX_BROWSER_UPLOAD_MB * 1024 * 1024;

const toolIcons = {
  merge: Files,
  split: Scissors,
  compress: Minimize2,
  "pdf-to-word": FileText,
  "pdf-to-ppt": PanelTop,
  "pdf-to-excel": FileSpreadsheet,
  "word-to-pdf": FileInput,
  "ppt-to-pdf": FileOutput,
  "excel-to-pdf": Table2,
  "pdf-to-jpg": FileImage,
  "jpg-to-pdf": FilePlus2,
  "edit-pdf": FilePenLine,
  sign: FileCheck2,
  watermark: Stamp,
  rotate: RotateCw,
  "html-to-pdf": Braces,
  unlock: LockKeyholeOpen,
  protect: FileLock2,
  organize: Layers3,
  extract: FileOutput,
  "pdf-to-pdfa": FileArchive,
  repair: Wrench,
  "page-numbers": ListOrdered,
  "scan-to-pdf": FileScan,
  ocr: FileType2,
  compare: FileSearch,
  redact: Eraser,
  crop: Crop,
  "pdf-forms": FormInput,
  "ai-summarizer": Sparkles,
  translate: Languages,
  "chat-pdf": Bot,
  "extract-data": Table2,
  "image-tools": FileImage,
  "excel-tools": FileSpreadsheet,
  "ppt-tools": PanelTop,
  "word-tools": FileText,
  encrypt: ShieldCheck,
  permissions: FileCog,
  "pdf-info": BadgeInfo,
};

function App() {
  const [catalog, setCatalog] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [files, setFiles] = useState([]);
  const [fields, setFields] = useState({});
  const [status, setStatus] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [result, setResult] = useState(null);
  const [route, setRoute] = useState(getRoute());

  useEffect(() => {
    fetch("/api/tools")
      .then((response) => response.json())
      .then(setCatalog)
      .catch(() => setStatus("Could not connect to the API."));
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(getRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const tools = useMemo(
    () =>
      catalog.flatMap((group) =>
        group.tools.map((tool) => ({
          ...tool,
          categoryId: group.id,
          categoryLabel: group.label,
        })),
      ),
    [catalog],
  );
  const visibleTools = useMemo(
    () => tools.filter((tool) => activeCategory === "all" || tool.categoryId === activeCategory),
    [activeCategory, tools],
  );
  const activeTool = useMemo(
    () => tools.find((tool) => tool.id === route.toolId),
    [route.toolId, tools],
  );

  function navigate(path) {
    window.history.pushState({}, "", path);
    setRoute(getRoute());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openTool(toolId) {
    setFiles([]);
    setFields({});
    setStatus("");
    setResult(null);
    navigate(`/tool/${toolId}`);
  }

  async function runTool(event) {
    event.preventDefault();
    if (!activeTool || activeTool.status !== "ready") return;

    const uploadSize = files.reduce((total, file) => total + file.size, 0);
    if (uploadSize > MAX_BROWSER_UPLOAD_BYTES) {
      setStatus(`Keep the total upload under ${MAX_BROWSER_UPLOAD_MB} MB.`);
      return;
    }

    if (activeTool.mode === "multi" && files.length < 2) {
      setStatus("Choose at least two PDF files.");
      return;
    }

    if (activeTool.mode === "single" && files.length < 1) {
      setStatus("Choose one PDF file.");
      return;
    }

    setIsWorking(true);
    setStatus("");
    setResult(null);

    try {
      setResult(await runBrowserPdfTool(activeTool, files, fields));

      navigate(`/download/${activeTool.id}`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setIsWorking(false);
    }
  }

  if (route.page === "tool") {
    return (
      <ToolPage
        files={files}
        fields={fields}
        isWorking={isWorking}
        onBack={() => navigate("/")}
        onFiles={setFiles}
        onFields={setFields}
        onRun={runTool}
        status={status}
        tool={activeTool}
      />
    );
  }

  if (route.page === "download") {
    return (
      <DownloadPage
        onHome={() => navigate("/")}
        onTool={() => navigate(`/tool/${route.toolId}`)}
        result={result}
        tool={activeTool || result?.tool}
      />
    );
  }

  if (route.page === "info") {
    return (
      <InfoPage
        onHome={() => navigate("/")}
        pageId={route.toolId}
      />
    );
  }

  if (route.page === "not-found") {
    return <NotFoundPage onHome={() => navigate("/")} />;
  }

  return (
    <HomePage
      activeCategory={activeCategory}
      catalog={catalog}
      onCategory={setActiveCategory}
      onTool={openTool}
      tools={visibleTools}
    />
  );
}

async function runBrowserPdfTool(tool, files, fields) {
  switch (tool.id) {
    case "merge":
      return fileResult(await mergePdfsInBrowser(files), "merged.pdf", tool);
    case "split":
      return fileResult(await splitPdfInBrowser(files[0]), "split-pages.zip", tool);
    case "extract":
      return fileResult(await extractPdfPagesInBrowser(files[0], fields.pages), "extracted-pages.pdf", tool);
    case "rotate":
      return fileResult(await rotatePdfPagesInBrowser(files[0], fields.degrees, fields.pages), "rotated.pdf", tool);
    case "watermark":
      return fileResult(await watermarkPdfInBrowser(files[0], fields.text), "watermarked.pdf", tool);
    case "pdf-info":
      return { type: "json", data: await getPdfInfoInBrowser(files[0]), tool };
    default:
      throw new Error("This tool is not available in browser mode yet.");
  }
}

function fileResult(blob, filename, tool) {
  return {
    type: "file",
    url: URL.createObjectURL(blob),
    filename,
    tool,
  };
}

async function mergePdfsInBrowser(files) {
  const output = await PDFDocument.create();

  for (const file of files) {
    const source = await loadPdfFromFile(file);
    const copiedPages = await output.copyPages(source, source.getPageIndices());
    copiedPages.forEach((page) => output.addPage(page));
  }

  return pdfBlob(await output.save());
}

async function splitPdfInBrowser(file) {
  const source = await loadPdfFromFile(file);
  const zip = new JSZip();

  for (const pageIndex of source.getPageIndices()) {
    const output = await PDFDocument.create();
    const [page] = await output.copyPages(source, [pageIndex]);
    output.addPage(page);
    zip.file(`${cleanBaseName(file.name)}-page-${pageIndex + 1}.pdf`, await output.save());
  }

  return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}

async function extractPdfPagesInBrowser(file, pageRange) {
  const source = await loadPdfFromFile(file);
  const pageIndices = parsePageSelection(pageRange, source.getPageCount());
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, pageIndices);
  pages.forEach((page) => output.addPage(page));
  return pdfBlob(await output.save());
}

async function rotatePdfPagesInBrowser(file, degreesValue = "90", pageRange = "") {
  const angle = Number(degreesValue || 90);
  if (![90, 180, 270].includes(angle)) {
    throw new Error("Rotation must be 90, 180, or 270 degrees.");
  }

  const document = await loadPdfFromFile(file);
  const pageIndices = pageRange?.trim()
    ? parsePageSelection(pageRange, document.getPageCount())
    : document.getPageIndices();

  for (const pageIndex of pageIndices) {
    const page = document.getPage(pageIndex);
    const currentAngle = page.getRotation().angle;
    page.setRotation(degrees((currentAngle + angle) % 360));
  }

  return pdfBlob(await document.save());
}

async function watermarkPdfInBrowser(file, text = "Confidential") {
  const stampText = text.trim();
  if (!stampText) {
    throw new Error("Enter watermark text.");
  }

  const document = await loadPdfFromFile(file);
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

  return pdfBlob(await document.save());
}

async function getPdfInfoInBrowser(file) {
  const document = await loadPdfFromFile(file);

  return {
    name: file.name,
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

async function loadPdfFromFile(file) {
  return PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
}

function pdfBlob(bytes) {
  return new Blob([bytes], { type: "application/pdf" });
}

function parsePageSelection(value, pageCount) {
  if (!value?.trim()) {
    throw new Error("Enter pages to extract, for example 1-3, 7.");
  }

  const selected = new Set();
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);

  for (const part of parts) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) {
      throw new Error(`Invalid page selection: ${part}`);
    }

    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Page selection ${part} is outside this PDF's ${pageCount} pages.`);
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

function Header({ onHome }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    ["Upload", "#tools"],
    ["Tools", "#tools"],
    ["Docs", "/page/help-center"],
    ["Changelog", "/page/api-roadmap"],
  ];

  return (
    <header className="site-header">
      <div className="nav-shell">
        <button className="site-logo" onClick={onHome} type="button">
          <span className="logo-mark">
            <FileText size={16} />
          </span>
          <span>PDF Tool Suite</span>
        </button>
        <nav className="header-nav" aria-label="Primary">
          {links.map(([label, href]) => (
            <a href={href} key={label}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="help-link" href="/page/help-center">Get Help</a>
          <button className="button-primary-pill" onClick={onHome} type="button">
            Start for Free
          </button>
        </div>
        <button
          aria-expanded={menuOpen}
          aria-label="Open navigation menu"
          className="mobile-menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <nav className={menuOpen ? "mobile-drawer open" : "mobile-drawer"} aria-label="Mobile primary">
        {links.map(([label, href]) => (
          <a href={href} key={label} onClick={() => setMenuOpen(false)}>{label}</a>
        ))}
        <a href="/page/help-center" onClick={() => setMenuOpen(false)}>Get Help</a>
        <button className="button-primary-pill" onClick={onHome} type="button">
          Start for Free
        </button>
      </nav>
    </header>
  );
}

function HomePage({ activeCategory, catalog, onCategory, onTool, tools }) {
  return (
    <main className="app">
      <Header onHome={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
      <section className="hero">
        <div className="hero-copy">
          <span className="badge-tag">Developer-grade PDF workflows</span>
          <h1>Every PDF workflow in one polished workspace</h1>
          <p>
            Merge, split, rotate, watermark, inspect, and prepare future conversion and AI tools
            from a fast interface built for secure document work.
          </p>
          <div className="hero-actions">
            <a className="button-accent-green-pill" href="#tools">Get Started</a>
            <a className="button-secondary-pill" href="/page/help-center">Learn More</a>
          </div>
        </div>
        <div className="hero-mockup" aria-label="PDF processing preview">
          <div className="mockup-toolbar">
            <span />
            <span />
            <span />
            <button type="button"><Clipboard size={14} />Copy</button>
          </div>
          <div className="mockup-body">
            <article className="pdf-preview">
              <div className="pdf-line wide" />
              <div className="pdf-line" />
              <div className="pdf-block" />
              <div className="pdf-annotation">OCR ready</div>
            </article>
            <aside className="tool-overlay">
              <span><CheckCircle2 size={16} /> Merge complete</span>
              <span><Sparkles size={16} /> AI roadmap</span>
              <span><ShieldCheck size={16} /> Private files</span>
            </aside>
          </div>
        </div>
      </section>

      <section className="tools-section" id="tools" aria-label="Tools">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Tool library</p>
            <h2>Choose a PDF action</h2>
          </div>
          <label className="search-pill">
            <Search size={16} />
            <span className="sr-only">Search documentation</span>
            <input placeholder="Search documentation..." type="search" />
          </label>
        </div>
        <div className="filters" aria-label="Tool filters">
          <button
            className={activeCategory === "all" ? "filter active" : "filter"}
            onClick={() => onCategory("all")}
            type="button"
          >
            All
          </button>
          {catalog.map((group) => (
            <button
              className={group.id === activeCategory ? "filter active" : "filter"}
              key={group.id}
              onClick={() => onCategory(group.id)}
              type="button"
            >
              {group.label}
            </button>
          ))}
        </div>
        <div className="tool-grid">
          {tools.map((tool) => {
            const Icon = toolIcons[tool.id] || FileSearch;
            return (
              <button className="tool-card card-base" key={tool.id} onClick={() => onTool(tool.id)} type="button">
                <span className="icon-box">
                  <Icon size={24} />
                </span>
                {tool.badge && <span className="badge-required">{tool.badge}</span>}
                <strong>{tool.title}</strong>
                <small>{tool.description}</small>
                <em className={tool.status === "ready" ? "status-ready" : "status-planned"}>
                  {tool.status === "ready" ? "Open tool" : "Coming soon"}
                </em>
              </button>
            );
          })}
        </div>
      </section>

      <TrustSection />
      <HomeSections />
      <Footer />
    </main>
  );
}

function ToolPage({ files, fields, isWorking, onBack, onFiles, onFields, onRun, status, tool }) {
  const Icon = toolIcons[tool?.id] || FileSearch;

  if (!tool) {
    return (
      <main className="app page-center">
        <Header onHome={onBack} />
        <div className="empty-state">
          <FileSearch size={42} />
          <h1>Tool not found</h1>
          <button className="button-primary-pill" onClick={onBack} type="button">
            <Home size={18} />
            Back Home
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="app">
      <Header onHome={onBack} />
      <button className="button-ghost-rect page-back" onClick={onBack} type="button">
        <ArrowLeft size={18} />
        All Tools
      </button>

      <section className="tool-page">
        <div className="tool-hero">
          <span className="tool-page-icon">
            <Icon size={48} />
          </span>
          <p className="eyebrow">{tool.categoryLabel}</p>
          <h1>{tool.title}</h1>
          <p>{tool.description}</p>
        </div>

        {isWorking ? (
          <ProcessingPanel title={tool.title} />
        ) : tool.status === "ready" ? (
          <form className="runner" onSubmit={onRun}>
            <div className="dropzone">
              <input
                accept={tool.accepts}
                multiple={tool.mode === "multi"}
                onChange={(event) => onFiles([...event.target.files])}
                type="file"
              />
              <FilePlus2 size={38} />
              <strong>{tool.mode === "multi" ? "Choose PDF files" : "Choose a PDF file"}</strong>
              <span>
                {files.length
                  ? files.map((file) => file.name).join(", ")
                  : "Click here or drag files into this upload area."}
              </span>
            </div>

            {tool.fields?.length > 0 && (
              <div className="fields">
                {tool.fields.map((field) => (
                  <label key={field.name}>
                    <span>{field.label} <em className="badge-required">REQUIRED</em></span>
                    <input
                      onChange={(event) =>
                        onFields((current) => ({ ...current, [field.name]: event.target.value }))
                      }
                      placeholder={field.placeholder}
                      value={fields[field.name] || ""}
                    />
                  </label>
                ))}
              </div>
            )}

            <button className="button-accent-green-pill" type="submit">
              Process File
            </button>

            {status && <p className="status error">{status}</p>}
          </form>
        ) : (
          <div className="planned-panel">
            <CalendarDays size={34} />
            <p>
              This tool has its own page already. The processing backend can be connected later.
            </p>
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}

function ProcessingPanel({ title }) {
  return (
    <section className="processing-panel">
      <Loader />
      <h2>Processing {title}</h2>
      <p>Your file is being prepared. The download page will open when it is complete.</p>
    </section>
  );
}

function DownloadPage({ onHome, onTool, result, tool }) {
  return (
    <main className="app page-center">
      <Header onHome={onHome} />
      <section className="download-page">
        <CheckCircle2 size={58} />
        <p className="eyebrow">{tool?.title || "Tool Complete"}</p>
        <h1>Your file is ready</h1>
        {result?.type === "file" && (
          <a className="download large" href={result.url} download={result.filename}>
            <Download size={19} />
            Download {result.filename}
          </a>
        )}
        {result?.type === "json" && <InfoResult data={result.data} />}
        {!result && (
          <p className="status">
            No completed file is available in this browser session. Run the tool again.
          </p>
        )}
        <div className="download-actions">
          <button className="button-secondary-pill" onClick={onTool} type="button">
            <ArrowLeft size={18} />
            Use Tool Again
          </button>
          <button className="button-primary-pill" onClick={onHome} type="button">
            <Home size={18} />
            All Tools
          </button>
        </div>
      </section>
      <Footer />
    </main>
  );
}

function TrustSection() {
  return (
    <section className="trust-section" id="security">
      <div>
        <p className="eyebrow">Trusted PDF Software</p>
        <h2>The PDF software trusted by millions of users</h2>
        <p>
          PDF Tool Suite is your number one web app for editing PDF with ease. Enjoy all the tools
          you need to work efficiently with your digital documents while keeping your data safe and
          secure.
        </p>
      </div>
      <div className="trust-badges">
        <span><CheckCircle2 size={16} /> ISO27001 planning</span>
        <span><CheckCircle2 size={16} /> Secure HTTPS connection</span>
        <span><CheckCircle2 size={16} /> PDF Association ready</span>
      </div>
    </section>
  );
}

function HomeSections() {
  return (
    <>
      <section className="feature-band" id="workflow">
        <div>
          <p className="eyebrow">Fast Workflow</p>
          <h2>Pick a tool, upload, process, download</h2>
          <p>
            Every ready tool now has its own page, a processing screen, and a clean download result
            page. Future tools can plug into the same flow.
          </p>
        </div>
        <div className="steps">
          <span><code className="badge-type">01</code> Choose tool</span>
          <span><code className="badge-type">02</code> Upload files</span>
          <span><code className="badge-type">03</code> Process securely</span>
          <span><code className="badge-type">04</code> Download result</span>
        </div>
      </section>

      <section className="insight-grid">
        <article>
          <ShieldCheck size={30} />
          <h3>Built for private documents</h3>
          <p>Local server processing keeps the foundation simple while you decide deployment rules.</p>
        </article>
        <article>
          <Layers3 size={30} />
          <h3>Expandable tool system</h3>
          <p>Add PDF, Word, Excel, PowerPoint, image, and AI tools from the same registry.</p>
        </article>
        <article>
          <Bot size={30} />
          <h3>AI-ready roadmap</h3>
          <p>Summaries, translation, document chat, OCR, and data extraction already have pages.</p>
        </article>
      </section>
    </>
  );
}

function Footer() {
  const columns = [
    ["Product", ["Merge PDF", "/tool/merge"], ["Split PDF", "/tool/split"], ["Edit PDF", "/tool/edit-pdf"], ["Convert PDF", "/tool/pdf-to-word"]],
    ["Resources", ["Tools", "/"], ["API Roadmap", "/page/api-roadmap"], ["Security", "/page/security"], ["Help Center", "/page/help-center"]],
    ["Legal", ["Privacy", "/page/privacy"], ["Terms", "/page/terms"], ["Cookies", "/page/cookies"], ["Compliance", "/page/compliance"]],
    ["Company", ["About", "/page/about"], ["Contact", "/page/contact"], ["Status", "/page/status"]],
  ];

  return (
    <footer className="site-footer" id="footer">
      <div className="footer-top">
        {columns.map(([title, ...links]) => (
          <div className="footer-column" key={title}>
            <h3>{title}</h3>
            {links.map(([label, href]) => (
              <a href={href} key={label}>
                {label}
              </a>
            ))}
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <button className="language-button" type="button">
          <Globe2 size={17} />
          English
          <ChevronDown size={16} />
        </button>
        <div className="socials" aria-label="Social links">
          <a href="#footer">X</a>
          <a href="#footer">f</a>
          <a href="#footer">in</a>
        </div>
        <p>Dev by techcloude</p>
      </div>
    </footer>
  );
}

function InfoPage({ onHome, pageId }) {
  const page = infoPages[pageId];

  if (!page) {
    return <NotFoundPage onHome={onHome} />;
  }

  return (
    <main className="app page-center">
      <Header onHome={onHome} />
      <section className="content-page">
        <p className="eyebrow">{page.kicker}</p>
        <h1>{page.title}</h1>
        <p>{page.body}</p>
        <div className="content-list">
          {page.points.map((point) => (
            <span key={point}>{point}</span>
          ))}
        </div>
        <button className="button-primary-pill" onClick={onHome} type="button">
          <Home size={18} />
          Back to Tools
        </button>
      </section>
      <Footer />
    </main>
  );
}

function NotFoundPage({ onHome }) {
  return (
    <main className="app page-center">
      <Header onHome={onHome} />
      <section className="empty-state">
        <FileSearch size={48} />
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p className="status">The page you opened does not exist yet.</p>
        <button className="button-primary-pill" onClick={onHome} type="button">
          <Home size={18} />
          Back to Tools
        </button>
      </section>
      <Footer />
    </main>
  );
}

function Loader() {
  return (
    <div className="loader" aria-label="Processing">
      <PegTop id="one" />
      <PegTop id="two" />
      <PegTop id="three" />
    </div>
  );
}

function PegTop({ id }) {
  const gradient = (name) => `${name}-${id}`;

  return (
    <svg
      className={`pegtop pegtop-${id}`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
    >
      <defs>
        <filter id={gradient("shine")}>
          <feGaussianBlur stdDeviation={3} />
        </filter>
        <mask id={gradient("mask")}>
          <path d={pegPath} fill="white" />
        </mask>
        <radialGradient
          cx={50}
          cy={66}
          fx={50}
          fy={66}
          gradientTransform="translate(0 35) scale(1 0.5)"
          gradientUnits="userSpaceOnUse"
          id={gradient("gradient-1")}
          r={30}
        >
          <stop offset="0%" stopColor="black" stopOpacity="0.3" />
          <stop offset="50%" stopColor="black" stopOpacity="0.1" />
          <stop offset="100%" stopColor="black" stopOpacity={0} />
        </radialGradient>
        <radialGradient
          cx={55}
          cy={20}
          fx={55}
          fy={20}
          gradientUnits="userSpaceOnUse"
          id={gradient("gradient-2")}
          r={30}
        >
          <stop offset="0%" stopColor="white" stopOpacity="0.3" />
          <stop offset="50%" stopColor="white" stopOpacity="0.1" />
          <stop offset="100%" stopColor="white" stopOpacity={0} />
        </radialGradient>
        <radialGradient
          cx={85}
          cy={50}
          fx={85}
          fy={50}
          href={`#${gradient("gradient-2")}`}
          id={gradient("gradient-3")}
        />
        <radialGradient
          cx={50}
          cy={58}
          fx={50}
          fy={58}
          gradientTransform="translate(0 47) scale(1 0.2)"
          href={`#${gradient("gradient-3")}`}
          id={gradient("gradient-4")}
          r={60}
        />
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={gradient("gradient-5")}
          x1={50}
          x2={50}
          y1={90}
          y2={10}
        >
          <stop offset="0%" stopColor="black" stopOpacity="0.2" />
          <stop offset="40%" stopColor="black" stopOpacity={0} />
        </linearGradient>
      </defs>
      <g>
        <path d={pegPath} fill="currentColor" />
        <path d={pegPath} fill={`url(#${gradient("gradient-1")})`} />
        <path
          d={pegPath}
          fill="none"
          filter={`url(#${gradient("shine")})`}
          mask={`url(#${gradient("mask")})`}
          opacity="0.3"
          stroke="white"
          strokeWidth={3}
        />
        <path d={pegPath} fill={`url(#${gradient("gradient-2")})`} />
        <path d={pegPath} fill={`url(#${gradient("gradient-3")})`} />
        <path d={pegPath} fill={`url(#${gradient("gradient-4")})`} />
        <path d={pegPath} fill={`url(#${gradient("gradient-5")})`} />
      </g>
    </svg>
  );
}

function InfoResult({ data }) {
  return (
    <dl className="info-result">
      {Object.entries(data).map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{String(value || "-")}</dd>
        </div>
      ))}
    </dl>
  );
}

function getRoute() {
  const [, page, toolId] = window.location.pathname.split("/");
  if (page === "tool" || page === "download") {
    return { page, toolId };
  }
  if (page === "page") {
    return { page: "info", toolId };
  }
  if (page) {
    return { page: "not-found", toolId: page };
  }
  return { page: "home", toolId: "" };
}

const pegPath =
  "M63,37c-6.7-4-4-27-13-27s-6.3,23-13,27-27,4-27,13,20.3,9,27,13,4,27,13,27,6.3-23,13-27,27-4,27-13-20.3-9-27-13Z";

const infoPages = {
  "api-roadmap": {
    kicker: "Resources",
    title: "API Roadmap",
    body: "The app is built around a shared tool registry so new PDF, Word, Excel, PowerPoint, image, and AI routes can be added without redesigning the interface.",
    points: ["Tool registry", "Reusable upload flow", "Download result pages", "Future automation APIs"],
  },
  security: {
    kicker: "Resources",
    title: "Security",
    body: "Security pages document how uploads, processing, retention, permissions, and deployment rules should work as the project grows.",
    points: ["HTTPS ready", "Private processing options", "Password tool roadmap", "Compliance notes"],
  },
  "help-center": {
    kicker: "Resources",
    title: "Help Center",
    body: "Find guidance for choosing tools, preparing files, and understanding common PDF workflows.",
    points: ["Merge and split help", "Page range examples", "Download troubleshooting", "Tool status notes"],
  },
  privacy: {
    kicker: "Legal",
    title: "Privacy Policy",
    body: "This starter app processes files on the configured server. Production deployments should define retention, storage, deletion, and access policies.",
    points: ["File handling", "Data deletion", "Access control", "Deployment policy"],
  },
  terms: {
    kicker: "Legal",
    title: "Terms of Use",
    body: "Use the tools only with documents you own or have permission to process.",
    points: ["Permitted use", "User responsibility", "Service limits", "Future paid plans"],
  },
  cookies: {
    kicker: "Legal",
    title: "Cookie Policy",
    body: "The current app does not need marketing cookies. Future analytics or account features can be documented here.",
    points: ["Essential app state", "Analytics roadmap", "Consent options", "Browser storage"],
  },
  compliance: {
    kicker: "Legal",
    title: "Compliance",
    body: "This page can track ISO27001, PDF Association, audit logging, and enterprise security goals.",
    points: ["ISO27001 planning", "Audit logs", "Secure connections", "Document controls"],
  },
  about: {
    kicker: "Company",
    title: "About",
    body: "PDF Tool Suite is a modular document toolkit built for fast PDF workflows today and Office, image, and AI tools tomorrow.",
    points: ["Built for speed", "Expandable design", "Clean user flow", "Made by techcloude"],
  },
  contact: {
    kicker: "Company",
    title: "Contact",
    body: "Use this page later for support email, sales inquiries, feedback, and feature requests.",
    points: ["Support", "Feedback", "Feature requests", "Partnerships"],
  },
  status: {
    kicker: "Company",
    title: "Status",
    body: "Track tool availability, API health, and planned maintenance here.",
    points: ["Frontend online", "API online", "PDF tools ready", "Office tools planned"],
  },
};

createRoot(document.getElementById("root")).render(<App />);
