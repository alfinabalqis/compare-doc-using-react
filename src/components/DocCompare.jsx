import { useState, useRef, useEffect, useCallback } from "react";
import dummyHtml from "../assets/dummy.html?raw";

const sanitizePdf2HtmlExHtml = (html) => {
  if (typeof html !== "string") return "";
  const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const override = `<style>
html, body { margin: 0; padding: 0; }
#sidebar { display: none !important; }
#page-container { left: 0 !important; top: 0 !important; right: 0 !important; bottom: 0 !important; }
</style>`;
  if (withoutScripts.includes("</head>")) return withoutScripts.replace("</head>", `${override}</head>`);
  return `${override}${withoutScripts}`;
};

const getHtmlByteLength = (html) => {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(html).length;
  return html.length;
};

const makeHtmlDoc = (name, html) => ({
  name,
  srcdoc: sanitizePdf2HtmlExHtml(html),
  size: getHtmlByteLength(html),
  date: new Date().toLocaleDateString(),
});

// ─── HARDCODED DIFF DATA (ganti sesuai dokumen kamu) ───
const DIFF_DATA = {
  summary: { added: 8, removed: 5, modified: 11 },
  sections: [
    {
      label: "Section 1 — Introduction",
      entries: [
        {
          type: "modified",
          section: "Preamble — Prime Minister Statement",
          loc: "§1.1",
          from: "…uphold the highest standards of public conduct and integrity in office.",
          to: "…uphold the highest standards of conduct, integrity, and transparency in office.",
        },
        {
          type: "added",
          section: "New Clause — Accountability Framework",
          loc: "§1.4",
          text: "Ministers must ensure that any decisions made under delegated authority are documented and subject to periodic review by the relevant department secretary.",
        },
      ],
    },
    {
      label: "Section 2 — Ministers' Obligations",
      entries: [
        {
          type: "modified",
          section: "Clause 2.1 — General Conduct",
          loc: "§2.1",
          from: "Ministers must act in accordance with the law and the conventions of the Constitution.",
          to: "Ministers must act in accordance with the law, the Constitution, and applicable international obligations.",
        },
        {
          type: "deleted",
          section: "Clause 2.3 — Portfolio Responsibilities",
          loc: "§2.3",
          text: "A Minister is responsible for the general conduct of their portfolio and must be aware of significant activities within their Department.",
        },
        {
          type: "added",
          section: "Clause 2.5 — Digital Records",
          loc: "§2.5",
          text: "All ministerial communications conducted via electronic means, including messaging applications, are subject to the record-keeping obligations under the Archives Act 1983.",
        },
      ],
    },
    {
      label: "Section 4 — Conflict of Interest",
      entries: [
        {
          type: "modified",
          section: "Clause 4.2 — Pecuniary Interests",
          loc: "§4.2",
          from: "…register of interests within 30 days of appointment.",
          to: "…register of interests within 14 days of appointment or any material change.",
        },
        {
          type: "modified",
          section: "Clause 4.5 — Divestiture Requirements",
          loc: "§4.5",
          from: "Ministers may be required to divest investments that create a conflict.",
          to: "Ministers shall divest, place in trust, or recuse themselves from all decisions where a real or perceived conflict exists.",
        },
      ],
    },
    {
      label: "Section 5 — Gifts & Benefits",
      entries: [
        {
          type: "modified",
          section: "Threshold Value — Reportable Gifts",
          loc: "§5.2",
          from: "Gifts exceeding AUD $300 must be declared.",
          to: "Gifts exceeding AUD $100 must be declared to the departmental secretary within 7 days.",
        },
        {
          type: "deleted",
          section: "Clause 5.4 — Hospitality Exceptions",
          loc: "§5.4",
          text: "Hospitality received in the course of official duties at an official function need not be declared provided its value does not exceed $500.",
        },
      ],
    },
    {
      label: "Section 7 — Post-Separation",
      entries: [
        {
          type: "modified",
          section: "Cooling-Off Period",
          loc: "§7.1",
          from: "Former Ministers must not lobby for 12 months after leaving office.",
          to: "Former Ministers must not lobby for 18 months after leaving office, extended to 24 months for senior portfolio holders.",
        },
        {
          type: "added",
          section: "Clause 7.4 — Foreign Government Roles",
          loc: "§7.4",
          text: "Former Ministers must obtain Secretary approval before accepting any paid or advisory role with a foreign government entity within 3 years of separation.",
        },
      ],
    },
  ],
};

const STATS = [
  { val: "24", lbl: "Total Changes", pct: 80, color: "#f0a500" },
  { val: "7", lbl: "Sections Affected", pct: 58, color: "#4a9eff" },
  { val: "~340", lbl: "Words Added", pct: 40, color: "#4dde8a" },
  { val: "~210", lbl: "Words Removed", pct: 28, color: "#ff5f5f" },
];

// ─── STYLES ───
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=IBM+Plex+Mono:wght@400;500&family=Outfit:wght@300;400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0e1117; --surface: #161b27; --surface2: #1d2438;
    --border: rgba(255,255,255,0.07); --border2: rgba(255,255,255,0.12);
    --amber: #f0a500; --amber-lt: #ffc940;
    --blue: #4a9eff; --red: #ff5f5f; --green: #4dde8a;
    --muted: #5a6478; --text: #cdd6f4; --text-dim: #8892a4;
    --del-bg: rgba(255,95,95,0.08); --del-border: rgba(255,95,95,0.25);
    --add-bg: rgba(77,222,138,0.07); --add-border: rgba(77,222,138,0.25);
    --mod-bg: rgba(240,165,0,0.07); --mod-border: rgba(240,165,0,0.3);
  }
  html, body, #root { height: 100%; overflow: hidden; font-family: 'Outfit', sans-serif; background: var(--bg); color: var(--text); }

  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

  .upload-zone {
    border: 1.5px dashed var(--border2);
    border-radius: 8px;
    padding: 2rem 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
    transition: all 0.2s;
    background: var(--surface2);
    text-align: center;
  }
  .upload-zone:hover, .upload-zone.drag { border-color: var(--amber); background: rgba(240,165,0,0.05); }
  .upload-zone.loaded { border-color: rgba(77,222,138,0.4); background: rgba(77,222,138,0.04); }

  .diff-entry { border-radius: 5px; overflow: hidden; border: 1px solid var(--border); background: rgba(255,255,255,0.025); transition: border-color 0.15s; cursor: pointer; animation: fadeIn 0.2s ease; }
  .diff-entry:hover { border-color: var(--border2); }
  .diff-entry.added { border-color: var(--add-border); background: var(--add-bg); }
  .diff-entry.deleted { border-color: var(--del-border); background: var(--del-bg); }
  .diff-entry.modified { border-color: var(--mod-border); background: var(--mod-bg); }

  .tab-btn { font-size: 0.62rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; padding: 0.15rem 0.55rem; border-radius: 3px; cursor: pointer; color: var(--muted); border: 1px solid transparent; transition: all 0.15s; background: transparent; font-family: 'Outfit', sans-serif; }
  .tab-btn:hover { color: var(--text); }
  .tab-btn.active { background: rgba(240,165,0,0.1); color: var(--amber); border-color: rgba(240,165,0,0.2); }

  .nav-pill { font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; padding: 0.25rem 0.7rem; border-radius: 20px; cursor: pointer; transition: all 0.15s; border: 1px solid transparent; color: var(--muted); background: none; font-family: 'Outfit', sans-serif; }
  .nav-pill:hover { color: var(--text); background: rgba(255,255,255,0.05); }
  .nav-pill.active { background: rgba(240,165,0,0.12); color: var(--amber); border-color: rgba(240,165,0,0.25); }

  .pt-btn { font-family: 'Outfit', sans-serif; font-size: 0.62rem; padding: 0.18rem 0.5rem; border-radius: 3px; border: 1px solid var(--border); background: transparent; color: var(--muted); cursor: pointer; transition: all 0.15s; }
  .pt-btn:hover { color: var(--text); border-color: var(--border2); background: rgba(255,255,255,0.04); }

  .resize-handle { width: 4px; background: var(--border); cursor: col-resize; flex-shrink: 0; transition: background 0.15s; position: relative; z-index: 10; user-select: none; }
  .resize-handle:hover, .resize-handle.dragging { background: var(--amber); }
`;

// ─── UPLOAD SCREEN ───
function UploadScreen({ onLoad }) {
  const [docA, setDocA] = useState(null);
  const [docB, setDocB] = useState(null);
  const [dragA, setDragA] = useState(false);
  const [dragB, setDragB] = useState(false);
  const inputA = useRef();
  const inputB = useRef();

  const handleFile = (file, setter) => {
    if (!file || !file.name.endsWith(".html")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setter({ name: file.name, srcdoc: e.target.result, size: file.size, date: new Date().toLocaleDateString() });
    };
    reader.readAsText(file);
  };

  const handleDrop = (e, setter, setDrag) => {
    e.preventDefault();
    setDrag(false);
    handleFile(e.dataTransfer.files[0], setter);
  };

  const canCompare = docA && docB;

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: "var(--bg)" }}>
      {/* Nav */}
      <div style={{ height: 52, background: "var(--surface)", borderBottom: "1px solid var(--border2)", display: "flex", alignItems: "center", padding: "0 1.5rem", gap: "0.8rem", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 700, fontSize: "1rem", color: "#fff" }}>
          <div style={{ width: 28, height: 28, background: "var(--amber)", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>⇄</div>
          DocCompare
          <sup style={{ fontSize: "0.55rem", background: "rgba(240,165,0,0.2)", color: "var(--amber)", border: "1px solid rgba(240,165,0,0.3)", borderRadius: 3, padding: "0.05rem 0.3rem", verticalAlign: "super" }}>BETA</sup>
        </div>
      </div>

      {/* Upload area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2rem", padding: "2rem" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "1.8rem", color: "#fff", marginBottom: "0.4rem" }}>Upload Documents to Compare</div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-dim)" }}>Upload dua file .html untuk memulai perbandingan</div>
        </div>

        <div style={{ display: "flex", gap: "1.5rem", width: "100%", maxWidth: 700 }}>
          {/* Doc A */}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ background: "rgba(74,158,255,0.15)", color: "var(--blue)", border: "1px solid rgba(74,158,255,0.25)", borderRadius: 3, padding: "0.1rem 0.4rem" }}>Doc A</span>
              <span style={{ color: "var(--muted)" }}>Dokumen Pertama</span>
            </div>
            <div
              className={`upload-zone${docA ? " loaded" : dragA ? " drag" : ""}`}
              onClick={() => inputA.current.click()}
              onDragOver={e => { e.preventDefault(); setDragA(true); }}
              onDragLeave={() => setDragA(false)}
              onDrop={e => handleDrop(e, setDocA, setDragA)}
            >
              <input ref={inputA} type="file" accept=".html" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0], setDocA)} />
              {docA ? (
                <>
                  <div style={{ fontSize: "1.5rem" }}>✓</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--green)", fontWeight: 600 }}>{docA.name}</div>
                  <div style={{ fontSize: "0.62rem", color: "var(--muted)" }}>{(docA.size / 1024).toFixed(1)} KB · {docA.date}</div>
                  <div style={{ fontSize: "0.62rem", color: "var(--text-dim)", marginTop: "0.3rem" }}>Klik untuk ganti</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: "2rem", opacity: 0.4 }}>📄</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-dim)" }}>Klik atau drag file .html</div>
                  <div style={{ fontSize: "0.65rem", color: "var(--muted)" }}>Versi lama / baseline</div>
                </>
              )}
            </div>
          </div>

          {/* Arrow */}
          <div style={{ display: "flex", alignItems: "center", paddingTop: "2rem", color: "var(--amber)", fontSize: "1.5rem", opacity: canCompare ? 1 : 0.3 }}>⇄</div>

          {/* Doc B */}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <span style={{ background: "rgba(77,222,138,0.12)", color: "var(--green)", border: "1px solid rgba(77,222,138,0.2)", borderRadius: 3, padding: "0.1rem 0.4rem" }}>Doc B</span>
              <span style={{ color: "var(--muted)" }}>Dokumen Terbaru</span>
            </div>
            <div
              className={`upload-zone${docB ? " loaded" : dragB ? " drag" : ""}`}
              onClick={() => inputB.current.click()}
              onDragOver={e => { e.preventDefault(); setDragB(true); }}
              onDragLeave={() => setDragB(false)}
              onDrop={e => handleDrop(e, setDocB, setDragB)}
            >
              <input ref={inputB} type="file" accept=".html" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0], setDocB)} />
              {docB ? (
                <>
                  <div style={{ fontSize: "1.5rem" }}>✓</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--green)", fontWeight: 600 }}>{docB.name}</div>
                  <div style={{ fontSize: "0.62rem", color: "var(--muted)" }}>{(docB.size / 1024).toFixed(1)} KB · {docB.date}</div>
                  <div style={{ fontSize: "0.62rem", color: "var(--text-dim)", marginTop: "0.3rem" }}>Klik untuk ganti</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: "2rem", opacity: 0.4 }}>📄</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-dim)" }}>Klik atau drag file .html</div>
                  <div style={{ fontSize: "0.65rem", color: "var(--muted)" }}>Versi baru / revisi</div>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={() => canCompare && onLoad(docA, docB)}
          disabled={!canCompare}
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 700,
            fontSize: "0.85rem",
            letterSpacing: "0.04em",
            padding: "0.7rem 2.5rem",
            borderRadius: 6,
            border: "none",
            background: canCompare ? "var(--amber)" : "var(--surface2)",
            color: canCompare ? "#000" : "var(--muted)",
            cursor: canCompare ? "pointer" : "not-allowed",
            transition: "all 0.2s",
          }}
        >
          {canCompare ? "⇄  Mulai Perbandingan" : "Upload kedua dokumen terlebih dahulu"}
        </button>

        <button
          onClick={() => onLoad(makeHtmlDoc("dummy.html (A)", dummyHtml), makeHtmlDoc("dummy.html (B)", dummyHtml))}
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 700,
            fontSize: "0.85rem",
            letterSpacing: "0.04em",
            padding: "0.7rem 2.5rem",
            borderRadius: 6,
            border: "1px solid var(--border2)",
            background: "transparent",
            color: "var(--text)",
            cursor: "pointer",
            transition: "all 0.2s",
          }}
        >
          Pakai dummy.html (tanpa upload)
        </button>
      </div>
    </div>
  );
}

// ─── DIFF PANEL ───
function DiffPanel({ docA, docB }) {
  const leadsA = docA?.pageLeads || [];
  const leadsB = docB?.pageLeads || [];
  const pages = (() => {
    const nums = [...leadsA, ...leadsB].map((p) => Number(p?.page)).filter((n) => Number.isFinite(n));
    const maxFromLabels = nums.length ? Math.max(...nums) : 0;
    const pageCount = Math.max(maxFromLabels, leadsA.length, leadsB.length);
    return Array.from({ length: pageCount }, (_, i) => String(i + 1));
  })();
  const getLead = (arr, page) => arr.find((p) => String(p.page) === String(page))?.text || "";

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "var(--surface)" }}>
      <div style={{ height: 36, background: "rgba(0,0,0,0.2)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 0.8rem", gap: "0.5rem", flexShrink: 0 }}>
        <span style={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--muted)" }}>Kalimat awal per halaman</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: "0.65rem", color: "var(--muted)", fontFamily: "'IBM Plex Mono', monospace" }}>{`${pages.length} p`}</span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.55rem", padding: "0.8rem" }}>
        {pages.length ? (
          pages.map((page) => (
            <div key={page} style={{ border: "1px solid var(--border)", borderRadius: 5, background: "rgba(255,255,255,0.02)", overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", padding: "0.45rem 0.6rem", borderBottom: "1px solid rgba(255,255,255,0.05)", gap: "0.5rem" }}>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.62rem", color: "var(--muted)" }}>{`Page ${page}`}</span>
                <span style={{ flex: 1 }} />
              </div>
              <div style={{ padding: "0.55rem 0.6rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div>
                  <div style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--blue)", marginBottom: "0.25rem" }}>Doc A</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-dim)", lineHeight: 1.6 }}>{getLead(leadsA, page) || "—"}</div>
                </div>
                <div style={{ height: 1, background: "rgba(255,255,255,0.05)" }} />
                <div>
                  <div style={{ fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--green)", marginBottom: "0.25rem" }}>Doc B</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-dim)", lineHeight: 1.6 }}>{getLead(leadsB, page) || "—"}</div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ fontSize: "0.72rem", color: "var(--muted)", lineHeight: 1.7 }}>
            Belum ada data. Pastikan dokumen sudah termuat.
          </div>
        )}
      </div>
    </div>
  );
}

function DiffEntry({ entry }) {
  return (
    <div className={`diff-entry ${entry.type}`} style={{ marginBottom: "0.4rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.45rem 0.7rem", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <span style={{
          fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
          padding: "0.1rem 0.4rem", borderRadius: 2,
          background: entry.type === "added" ? "rgba(77,222,138,0.15)" : entry.type === "deleted" ? "rgba(255,95,95,0.15)" : "rgba(240,165,0,0.15)",
          color: entry.type === "added" ? "var(--green)" : entry.type === "deleted" ? "var(--red)" : "var(--amber)",
        }}>
          {entry.type === "added" ? "Added" : entry.type === "deleted" ? "Removed" : "Modified"}
        </span>
        <span style={{ fontSize: "0.73rem", fontWeight: 600, color: "var(--text)" }}>{entry.section}</span>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.62rem", color: "var(--muted)", marginLeft: "auto" }}>{entry.loc}</span>
      </div>
      <div style={{ padding: "0.55rem 0.7rem" }}>
        {entry.type === "modified" && (
          <>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", lineHeight: 1.5, borderRadius: 3, padding: "0.3rem 0.5rem", background: "rgba(255,95,95,0.08)", color: "#ff9090", textDecoration: "line-through", marginBottom: "0.3rem" }}>{entry.from}</div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", lineHeight: 1.5, borderRadius: 3, padding: "0.3rem 0.5rem", background: "rgba(77,222,138,0.07)", color: "#7effc0" }}>{entry.to}</div>
          </>
        )}
        {(entry.type === "added") && (
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", color: "var(--green)", lineHeight: 1.5, padding: "0.3rem 0.5rem", background: "rgba(77,222,138,0.07)", borderRadius: 3 }}>{entry.text}</div>
        )}
        {(entry.type === "deleted") && (
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.68rem", color: "#ff9090", lineHeight: 1.5, padding: "0.3rem 0.5rem", background: "rgba(255,95,95,0.08)", borderRadius: 3, textDecoration: "line-through" }}>{entry.text}</div>
        )}
      </div>
    </div>
  );
}

// ─── MAIN COMPARE VIEW ───
function CompareView({ docA, docB, onReset }) {
  const frameARef = useRef();
  const frameBRef = useRef();
  const [syncOn, setSyncOn] = useState(true);
  const [loadedA, setLoadedA] = useState(false);
  const [loadedB, setLoadedB] = useState(false);
  const [zooms, setZooms] = useState({ A: 1, B: 1 });
  const [pageLeads, setPageLeads] = useState({ A: [], B: [] });
  const isSyncing = useRef(false);
  const panelARef = useRef();
  const panelBRef = useRef();
  const diffPanelRef = useRef();
  const rh1Ref = useRef();
  const rh2Ref = useRef();

  // Sync scroll
  useEffect(() => {
    const setupSync = (frameRef, otherRef) => {
      const frame = frameRef.current;
      if (!frame) return;
      let cleanupScroll = null;

      const getScrollTarget = (win) => {
        const doc = win?.document;
        if (!doc) return null;
        const pageContainer = doc.getElementById("page-container");
        if (pageContainer && pageContainer.scrollHeight > pageContainer.clientHeight) return pageContainer;
        const scrollingElement = doc.scrollingElement || doc.documentElement;
        if (scrollingElement && scrollingElement.scrollHeight > scrollingElement.clientHeight) return scrollingElement;
        return win;
      };

      const attach = () => {
        cleanupScroll?.();
        cleanupScroll = null;

        const win = frame.contentWindow;
        if (!win) return;

        const source = getScrollTarget(win);
        if (!source) return;

        const onScroll = () => {
          if (!syncOn || isSyncing.current) return;
          isSyncing.current = true;

          const ratio = (() => {
            if (source === win) {
              const max = (win.document?.body?.scrollHeight ?? 0) - win.innerHeight;
              return (win.scrollY || 0) / (max || 1);
            }
            const max = source.scrollHeight - source.clientHeight;
            return source.scrollTop / (max || 1);
          })();

          try {
            const ow = otherRef.current?.contentWindow;
            if (!ow) return;
            const target = getScrollTarget(ow);
            if (!target) return;

            if (target === ow) {
              const maxScroll = (ow.document?.body?.scrollHeight ?? 0) - ow.innerHeight;
              ow.scrollTo(0, ratio * (maxScroll || 1));
            } else {
              const maxScroll = target.scrollHeight - target.clientHeight;
              target.scrollTop = ratio * (maxScroll || 1);
            }
          } catch {
            void 0;
          } finally {
            setTimeout(() => { isSyncing.current = false; }, 50);
          }
        };

        if (source === win) {
          win.addEventListener("scroll", onScroll, { passive: true });
          cleanupScroll = () => win.removeEventListener("scroll", onScroll);
        } else {
          source.addEventListener("scroll", onScroll, { passive: true });
          cleanupScroll = () => source.removeEventListener("scroll", onScroll);
        }
      };

      frame.addEventListener("load", attach);
      attach();

      return () => {
        frame.removeEventListener("load", attach);
        cleanupScroll?.();
      };
    };
    const c1 = setupSync(frameARef, frameBRef);
    const c2 = setupSync(frameBRef, frameARef);
    return () => { c1?.(); c2?.(); };
  }, [syncOn, docA?.srcdoc, docB?.srcdoc]);

  const extractPageLeads = useCallback((frame) => {
    const win = frame?.contentWindow;
    const doc = frame?.contentDocument;
    if (!win || !doc) return [];

    const container = doc.getElementById("page-container");
    if (!container) return [];

    const pages = Array.from(container.querySelectorAll(".pf"));
    return pages.map((pageEl, index) => {
      const pageNo = pageEl.getAttribute("data-page-no") || String(index + 1);
      const items = Array.from(pageEl.querySelectorAll(".t"))
        .map((el) => {
          const text = (el.textContent || "").replace(/\s+/g, " ").trim();
          if (!text) return null;
          const style = win.getComputedStyle(el);
          if (style.visibility === "hidden" || style.display === "none") return null;
          const bottom = Number.parseFloat(style.bottom) || 0;
          const left = Number.parseFloat(style.left) || 0;
          return { text, bottom, left };
        })
        .filter(Boolean)
        .sort((a, b) => (b.bottom - a.bottom) || (a.left - b.left));

      const normalizeLetters = (s) => s.toUpperCase().replace(/[^A-Z]/g, "");
      const isOnlyNumber = (s) => /^\d+$/.test(s);
      const hasLetters = (s) => /[A-Za-zÀ-ÿ]/.test(s);

      const headerNeedle = "STATEMENTOFMINISTERIALSTANDARDS";
      const probe = items.slice(0, 20).map((it) => it.text).join(" ");
      const headerSeen = normalizeLetters(probe).includes(headerNeedle);

      let lastHeaderIdx = -1;
      if (headerSeen) {
        for (let i = 0; i < Math.min(items.length, 25); i += 1) {
          const norm = normalizeLetters(items[i].text);
          if (norm.includes("STATEMENT") || norm.includes("MINISTERIAL") || norm.includes("STANDARDS")) {
            lastHeaderIdx = i;
          }
        }
      }

      const startFrom = headerSeen ? lastHeaderIdx + 1 : 0;
      let startIdx = -1;
      for (let i = startFrom; i < items.length; i += 1) {
        const text = items[i].text;
        const norm = normalizeLetters(text);
        if (!hasLetters(text) || isOnlyNumber(text)) continue;
        if (headerSeen && (norm.includes("STATEMENT") || norm.includes("MINISTERIAL") || norm.includes("STANDARDS"))) continue;
        startIdx = i;
        break;
      }
      if (startIdx < 0) return { page: pageNo, text: "" };

      const start = items[startIdx];
      if (!start) return { page: pageNo, text: "" };

      const lineGapMax = 28;
      const maxChars = 260;
      let out = start.text;
      let lastBottom = start.bottom;

      for (let i = startIdx + 1; i < items.length; i += 1) {
        const cur = items[i];
        const gap = lastBottom - cur.bottom;
        if (gap > lineGapMax) break;
        const next = `${out} ${cur.text}`.trim();
        if (next.length > maxChars) break;
        out = next;
        lastBottom = cur.bottom;
      }

      const firstSentence = (() => {
        const s = out.replace(/\s+/g, " ").trim();
        if (!s) return "";
        const m = s.match(/^(.+?[.!?])(\s|$)/);
        if (m?.[1]) return m[1].trim();
        if (s.length <= 160) return s;
        const cut = s.slice(0, 160);
        const lastSpace = cut.lastIndexOf(" ");
        return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim();
      })();

      return { page: pageNo, text: firstSentence };
    });
  }, []);

  useEffect(() => {
    if (!loadedA && !loadedB) return;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setPageLeads((prev) => ({
          A: loadedA ? extractPageLeads(frameARef.current) : prev.A,
          B: loadedB ? extractPageLeads(frameBRef.current) : prev.B,
        }));
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [loadedA, loadedB, docA?.srcdoc, docB?.srcdoc, extractPageLeads]);

  // Zoom
  const applyZoom = (id, delta) => {
    setZooms(z => {
      const newZ = Math.min(2, Math.max(0.4, z[id] + delta));
      return { ...z, [id]: newZ };
    });
  };

  // Resize
  useEffect(() => {
    const makeResizable = (handle, getLeft) => {
      if (!handle) return;
      let dragging = false;
      const onDown = e => { dragging = true; handle.classList.add("dragging"); e.preventDefault(); };
      const onMove = e => {
        if (!dragging) return;
        const leftPanel = getLeft();
        if (!leftPanel) return;
        const leftRect = leftPanel.getBoundingClientRect();
        const newW = Math.max(200, e.clientX - leftRect.left);
        leftPanel.style.flex = "none";
        leftPanel.style.width = newW + "px";
      };
      const onUp = () => { if (dragging) { dragging = false; handle.classList.remove("dragging"); } };
      handle.addEventListener("mousedown", onDown);
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
      return () => { handle.removeEventListener("mousedown", onDown); document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    };
    const c1 = makeResizable(rh1Ref.current, () => panelARef.current);
    const c2 = makeResizable(rh2Ref.current, () => panelBRef.current);
    return () => { c1?.(); c2?.(); };
  }, []);

  const zoomStyle = (z) => ({ transform: `scale(${z})`, transformOrigin: "top left", width: `${100 / z}%`, height: `${100 / z}%` });

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Top nav */}
      <div style={{ height: 52, background: "var(--surface)", borderBottom: "1px solid var(--border2)", display: "flex", alignItems: "center", padding: "0 1.2rem", gap: "0.8rem", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 700, fontSize: "1rem", color: "#fff", marginRight: "0.3rem" }}>
          <div style={{ width: 28, height: 28, background: "var(--amber)", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>⇄</div>
          DocCompare
          <sup style={{ fontSize: "0.55rem", background: "rgba(240,165,0,0.2)", color: "var(--amber)", border: "1px solid rgba(240,165,0,0.3)", borderRadius: 3, padding: "0.05rem 0.3rem", verticalAlign: "super" }}>BETA</sup>
        </div>
        <div style={{ width: 1, height: 24, background: "var(--border2)" }} />
        <button className="nav-pill active">Side-by-Side</button>
        <div style={{ flex: 1 }} />

        {/* Sync toggle */}
        <div
          onClick={() => setSyncOn(s => !s)}
          style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontSize: "0.72rem", color: syncOn ? "var(--blue)" : "var(--text-dim)", cursor: "pointer", padding: "0.3rem 0.7rem", borderRadius: 4, border: `1px solid ${syncOn ? "rgba(74,158,255,0.3)" : "var(--border)"}`, background: syncOn ? "rgba(74,158,255,0.07)" : "transparent", userSelect: "none", transition: "all 0.15s" }}
        >
          <div style={{ width: 28, height: 15, background: syncOn ? "var(--blue)" : "var(--surface2)", borderRadius: 8, position: "relative", border: "1px solid var(--border2)", transition: "background 0.2s" }}>
            <div style={{ width: 10, height: 10, background: "#fff", borderRadius: "50%", position: "absolute", top: 1.5, left: syncOn ? 14 : 1.5, transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.4)" }} />
          </div>
          Sync Scroll
        </div>
        <div style={{ width: 1, height: 24, background: "var(--border2)" }} />
        <button className="pt-btn" onClick={onReset} style={{ fontSize: "0.7rem", padding: "0.3rem 0.85rem" }}>↩ Ganti Dokumen</button>
      </div>

      {/* Compare header */}
      <div style={{ height: 46, background: "var(--surface)", borderBottom: "1px solid var(--border)", display: "flex", flexShrink: 0 }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 1rem", gap: "0.6rem", borderRight: "1px solid var(--border)", minWidth: 0 }}>
          <span style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", padding: "0.15rem 0.5rem", borderRadius: 3, background: "rgba(74,158,255,0.15)", color: "var(--blue)", border: "1px solid rgba(74,158,255,0.25)", flexShrink: 0 }}>Doc A</span>
          <span style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{docA.name}</span>
          <span style={{ fontSize: "0.65rem", color: "var(--muted)", marginLeft: "auto", flexShrink: 0 }}>{(docA.size / 1024).toFixed(1)} KB</span>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 1rem", gap: "0.6rem", borderRight: "1px solid var(--border)", minWidth: 0 }}>
          <span style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", padding: "0.15rem 0.5rem", borderRadius: 3, background: "rgba(77,222,138,0.12)", color: "var(--green)", border: "1px solid rgba(77,222,138,0.2)", flexShrink: 0 }}>Doc B</span>
          <span style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{docB.name}</span>
          <span style={{ fontSize: "0.65rem", color: "var(--muted)", marginLeft: "auto", flexShrink: 0 }}>{(docB.size / 1024).toFixed(1)} KB</span>
        </div>
        <div style={{ flex: "0 0 320px", display: "flex", alignItems: "center", padding: "0 1rem", gap: "0.6rem" }}>
          <span style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", padding: "0.15rem 0.5rem", borderRadius: 3, background: "rgba(240,165,0,0.12)", color: "var(--amber)", border: "1px solid rgba(240,165,0,0.25)" }}>DIFF</span>
          <span style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--text)" }}>Comparison Analysis</span>
          <span style={{ fontSize: "0.65rem", color: "var(--muted)", marginLeft: "auto" }}>24 changes</span>
        </div>
      </div>

      {/* Panels */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Panel A */}
        <div ref={panelARef} id="panelA" style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, borderRight: "1px solid var(--border)", overflow: "hidden" }}>
          <div style={{ height: 36, background: "rgba(0,0,0,0.25)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 0.8rem", gap: "0.4rem", flexShrink: 0 }}>
            <span style={{ fontSize: "0.65rem", color: "var(--muted)", marginRight: "auto", fontFamily: "'IBM Plex Mono', monospace" }}>{docA.name}</span>
            <button className="pt-btn" onClick={() => applyZoom("A", 0.1)}>＋</button>
            <button className="pt-btn" onClick={() => applyZoom("A", -0.1)}>－</button>
            <button className="pt-btn" onClick={() => setZooms(z => ({ ...z, A: 1 }))}>↺</button>
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "#fff" }}>
            {!loadedA && (
              <div style={{ position: "absolute", inset: 0, background: "var(--surface)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.8rem", zIndex: 5 }}>
                <div style={{ width: 32, height: 32, border: "2.5px solid var(--border2)", borderTopColor: "var(--amber)", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                <span style={{ fontSize: "0.7rem", color: "var(--muted)" }}>Loading Doc A…</span>
              </div>
            )}
            <iframe ref={frameARef} srcDoc={docA.srcdoc} style={{ ...zoomStyle(zooms.A), border: "none", display: "block" }} sandbox="allow-same-origin" onLoad={() => setLoadedA(true)} />
          </div>
        </div>

        <div ref={rh1Ref} className="resize-handle" />

        {/* Panel B */}
        <div ref={panelBRef} id="panelB" style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, borderRight: "1px solid var(--border)", overflow: "hidden" }}>
          <div style={{ height: 36, background: "rgba(0,0,0,0.25)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 0.8rem", gap: "0.4rem", flexShrink: 0 }}>
            <span style={{ fontSize: "0.65rem", color: "var(--muted)", marginRight: "auto", fontFamily: "'IBM Plex Mono', monospace" }}>{docB.name}</span>
            <button className="pt-btn" onClick={() => applyZoom("B", 0.1)}>＋</button>
            <button className="pt-btn" onClick={() => applyZoom("B", -0.1)}>－</button>
            <button className="pt-btn" onClick={() => setZooms(z => ({ ...z, B: 1 }))}>↺</button>
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "#fff" }}>
            {!loadedB && (
              <div style={{ position: "absolute", inset: 0, background: "var(--surface)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.8rem", zIndex: 5 }}>
                <div style={{ width: 32, height: 32, border: "2.5px solid var(--border2)", borderTopColor: "var(--amber)", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                <span style={{ fontSize: "0.7rem", color: "var(--muted)" }}>Loading Doc B…</span>
              </div>
            )}
            <iframe ref={frameBRef} srcDoc={docB.srcdoc} style={{ ...zoomStyle(zooms.B), border: "none", display: "block" }} sandbox="allow-same-origin" onLoad={() => setLoadedB(true)} />
          </div>
        </div>

        <div ref={rh2Ref} className="resize-handle" />

        {/* Diff panel */}
        <div ref={diffPanelRef} style={{ flex: "0 0 320px", overflow: "hidden" }}>
          <DiffPanel docA={{ ...docA, pageLeads: pageLeads.A }} docB={{ ...docB, pageLeads: pageLeads.B }} />
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{ height: 28, background: "var(--bg)", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 1rem", gap: "1.5rem", flexShrink: 0, fontSize: "0.62rem", color: "var(--muted)", fontFamily: "'IBM Plex Mono', monospace" }}>
        <div><span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--green)", display: "inline-block", marginRight: "0.3rem" }} />Both documents loaded</div>
        <div>Diff: Hardcoded</div>
        <div>Sync: {syncOn ? "ON" : "OFF"}</div>
        <div style={{ flex: 1 }} />
        <div>DocCompare · {new Date().getFullYear()}</div>
      </div>
    </div>
  );
}

export default function DocCompare() {
  const [docA, setDocA] = useState(() => makeHtmlDoc("dummy.html (A)", dummyHtml));
  const [docB, setDocB] = useState(() => makeHtmlDoc("dummy.html (B)", dummyHtml));
  const [view, setView] = useState("compare");

  const handleLoad = useCallback((a, b) => {
    setDocA(a);
    setDocB(b);
    setView("compare");
  }, []);

  const handleReset = useCallback(() => {
    setDocA(null);
    setDocB(null);
    setView("upload");
  }, []);

  return (
    <>
      <style>{css}</style>
      {view === "upload" ? (
        <UploadScreen onLoad={handleLoad} />
      ) : (
        <CompareView docA={docA} docB={docB} onReset={handleReset} />
      )}
    </>
  );
}
