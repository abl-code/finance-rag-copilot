import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp, ChevronLeft, ChevronRight,
  UploadCloud, FileText, Trash2, Loader2,
} from "lucide-react";
import { formatBytes, formatDate } from "../lib/utils";

// ── Stage labels ─────────────────────────────────────
const STAGE_LABEL = {
  reading:   "Extracting text…",
  embedding: "Generating embeddings…",
  indexing:  "Building index…",
};

// ── Upload Zone ──────────────────────────────────────
function UploadZone({ uploading, uploadProgress, uploadStage, onUpload }) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = useCallback((files) => {
    if (uploading || !files?.length) return;
    const pdf = Array.from(files).find(
      f => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!pdf) { alert("Please select a PDF file."); return; }
    onUpload?.(pdf);
  }, [uploading, onUpload]);

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  return (
    <>
      <p className="sb-section-label">Upload</p>
      <div
        className={`upload-zone${dragOver ? " drag-over" : ""}${uploading ? " is-uploading" : ""}`}
        onClick={() => { if (!uploading) inputRef.current?.click(); }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        aria-label="Upload PDF document"
        onKeyDown={(e) => e.key === "Enter" && !uploading && inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept=".pdf,application/pdf"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
          style={{ display: "none" }} tabIndex={-1}
        />

        <AnimatePresence mode="wait">
          {uploading ? (
            <motion.div key="up" className="upload-inner"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {/* Circular progress */}
              <div className="upload-ring-wrap">
                <svg viewBox="0 0 40 40" className="upload-ring">
                  <circle cx="20" cy="20" r="15" fill="none" stroke="var(--border)" strokeWidth="2.5"/>
                  <circle cx="20" cy="20" r="15" fill="none"
                    stroke="var(--vi-500)" strokeWidth="2.5" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 15}`}
                    strokeDashoffset={`${2 * Math.PI * 15 * (1 - uploadProgress / 100)}`}
                    style={{ transform:"rotate(-90deg)", transformOrigin:"center", transition:"stroke-dashoffset .25s ease" }}
                  />
                </svg>
                <span className="upload-pct">{uploadProgress}%</span>
              </div>
              <p className="upload-stage-text">{STAGE_LABEL[uploadStage] || "Processing…"}</p>
              {/* Stage dots */}
              <div className="stage-dots">
                {["reading","embedding","indexing"].map((s,i) => {
                  const stages = ["reading","embedding","indexing"];
                  const isDone   = stages.indexOf(s) < stages.indexOf(uploadStage);
                  const isActive = s === uploadStage;
                  return (
                    <div key={s} className={`stage-dot${isActive?" active":""}${isDone?" done":""}`} />
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div key="idle" className="upload-inner"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className={`upload-icon${dragOver ? " glow" : ""}`}>
                <UploadCloud size={18} />
              </div>
              <p className="upload-title">Drop PDF here</p>
              <p className="upload-hint">or click to browse</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

// ── Document List ────────────────────────────────────
function DocList({ documents, loading, onDelete }) {
  return (
    <>
      <p className="sb-section-label">Documents ({documents.length})</p>
      <div className="doc-list">
        {loading ? (
          <div className="doc-empty">
            <Loader2 size={13} className="spin-icon" />
            <span>Loading…</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="doc-empty">
            <FileText size={13} style={{ opacity: 0.35 }} />
            <span>No documents yet</span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {documents.map(doc => (
              <motion.div key={doc.id} className="doc-item"
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.18 }} layout>
                <FileText size={13} className="doc-icon" />
                <div className="doc-info">
                  <span className="doc-name" title={doc.filename}>{doc.filename}</span>
                  <span className="doc-meta">
                    {doc.pages}p · {doc.chunks} chunks · {formatBytes(doc.size_bytes)} · {formatDate(doc.uploaded_at)}
                  </span>
                </div>
                <button className="doc-del" onClick={() => onDelete?.(doc.id)}
                  title="Remove document" aria-label={`Delete ${doc.filename}`}>
                  <Trash2 size={12} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </>
  );
}

// ── Status Bar ───────────────────────────────────────
function StatusBar({ health, collapsed }) {
  const status = !health ? "connecting"
    : !health.ollama_connected ? "offline"
    : "online";
  const dotColor = status === "online"  ? "var(--em-400)"
    : status === "offline" ? "var(--ro-400)"
    : "var(--am-400)";
  const label = status === "online"  ? health?.ollama_llm_model
    : status === "offline" ? "Ollama offline"
    : "Connecting…";

  return (
    <div className="status-bar">
      <div className="status-dot" style={{ background: dotColor, boxShadow: `0 0 6px ${dotColor}88` }} />
      <AnimatePresence>
        {!collapsed && (
          <motion.span className="status-text"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}>
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Sidebar (main export) ────────────────────────────
export function Sidebar({
  open, onToggle,
  documents, loading, uploading, uploadProgress, uploadStage,
  onUpload, onDelete, health,
}) {
  return (
    <>
      <motion.aside className="sidebar"
        animate={{ width: open ? "var(--sidebar-w)" : "var(--sidebar-col)" }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Header */}
        <div className="sb-header">
          <AnimatePresence>
            {open && (
              <motion.div className="sb-brand"
                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.16 }}>
                <div className="sb-logo"><TrendingUp size={15} /></div>
                <span className="sb-name">Ledger<em>AI</em></span>
              </motion.div>
            )}
          </AnimatePresence>
          <button className="sb-toggle" onClick={onToggle}
            title={open ? "Collapse sidebar" : "Expand sidebar"}>
            {open ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>

        {/* Body */}
        <div className="sb-scroll">
          <AnimatePresence>
            {open && (
              <motion.div className="sb-body"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
                <UploadZone
                  uploading={uploading}
                  uploadProgress={uploadProgress}
                  uploadStage={uploadStage}
                  onUpload={onUpload}
                />
                <div className="sb-divider" />
                <DocList documents={documents} loading={loading} onDelete={onDelete} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Status */}
        <StatusBar health={health} collapsed={!open} />
      </motion.aside>

      <style>{`
        /* ── Sidebar shell ─────────────────────────── */
        .sidebar {
          position: fixed; left: 0; top: 0; bottom: 0; z-index: 40;
          display: flex; flex-direction: column;
          background: var(--surface);
          border-right: 1px solid var(--border-sub);
          overflow: hidden; will-change: width;
        }
        .sb-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 10px 0 14px; height: 54px;
          border-bottom: 1px solid var(--border-sub);
          flex-shrink: 0; gap: 6px;
        }
        .sb-brand {
          display: flex; align-items: center; gap: 9px;
          overflow: hidden; white-space: nowrap; min-width: 0;
        }
        .sb-logo {
          width: 28px; height: 28px; border-radius: 8px; flex-shrink: 0;
          background: var(--vi-glow); border: 1px solid rgba(99,87,240,.25);
          display: flex; align-items: center; justify-content: center;
          color: var(--vi-300);
        }
        .sb-name {
          font-size: 14px; font-weight: 600; letter-spacing: -.015em;
          color: var(--text);
        }
        .sb-name em { color: var(--vi-300); font-style: normal; }
        .sb-toggle {
          width: 26px; height: 26px; border-radius: 7px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          color: var(--text-4); transition: background .12s, color .12s;
        }
        .sb-toggle:hover { background: var(--surface-over); color: var(--text-2); }
        .sb-scroll {
          flex: 1; overflow-y: auto; overflow-x: hidden; min-height: 0;
        }
        .sb-body {
          padding: 14px 12px;
          display: flex; flex-direction: column; gap: 14px;
        }
        .sb-divider { height: 1px; background: var(--border-sub); margin: 0 -2px; }
        .sb-section-label {
          font-size: 10px; font-weight: 600; letter-spacing: .08em;
          text-transform: uppercase; color: var(--text-4);
          padding: 0 4px; margin-bottom: 8px;
        }

        /* ── Upload zone ───────────────────────────── */
        .upload-zone {
          border: 1.5px dashed var(--border);
          border-radius: var(--r-md); padding: 18px 12px;
          text-align: center; cursor: pointer;
          transition: border-color .18s, background .18s;
          position: relative; overflow: hidden;
        }
        .upload-zone::before {
          content:''; position:absolute; inset:0;
          background: radial-gradient(ellipse at 50% 70%, var(--vi-glow-sm), transparent 70%);
          opacity:0; transition: opacity .25s;
        }
        .upload-zone:hover::before,
        .upload-zone.drag-over::before { opacity:1; }
        .upload-zone:hover,
        .upload-zone.drag-over {
          border-color: var(--vi-500);
          background: var(--vi-glow-sm);
        }
        .upload-zone.is-uploading { cursor:default; pointer-events:none; }
        .upload-inner {
          display: flex; flex-direction: column;
          align-items: center; gap: 6px;
          position: relative; z-index: 1;
        }
        .upload-icon {
          width: 38px; height: 38px; border-radius: 10px; margin-bottom: 2px;
          background: var(--surface-over); border: 1px solid var(--border);
          display: flex; align-items: center; justify-content: center;
          color: var(--vi-400); transition: all .18s;
        }
        .upload-icon.glow {
          border-color: var(--vi-500); background: var(--vi-glow);
          box-shadow: 0 0 14px var(--vi-glow);
        }
        .upload-title { font-size: 12px; font-weight: 500; color: var(--text-2); }
        .upload-hint  { font-size: 11px; color: var(--text-4); }
        .upload-ring-wrap {
          position: relative; width: 42px; height: 42px;
          display: flex; align-items: center; justify-content: center;
        }
        .upload-ring {
          width: 42px; height: 42px;
          position: absolute; top:0; left:0;
        }
        .upload-pct {
          font-size: 10px; font-weight: 500; font-family: var(--font-mono);
          color: var(--vi-200); position: relative; z-index:1;
        }
        .upload-stage-text { font-size: 11px; color: var(--text-3); margin-top: 2px; }
        .stage-dots { display:flex; gap:5px; margin-top:4px; }
        .stage-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: var(--border); transition: all .25s;
        }
        .stage-dot.active { background: var(--vi-400); box-shadow: 0 0 6px var(--vi-glow); }
        .stage-dot.done   { background: var(--em-500); }

        /* ── Doc list ──────────────────────────────── */
        .doc-list { display:flex; flex-direction:column; gap:2px; }
        .doc-empty {
          display:flex; align-items:center; gap:8px;
          padding: 10px 6px; font-size:12px; color: var(--text-4);
        }
        .doc-item {
          display:flex; align-items:flex-start; gap:8px;
          padding: 7px 8px; border-radius: var(--r-sm);
          cursor:default; transition: background .1s;
        }
        .doc-item:hover { background: var(--surface-over); }
        .doc-icon { color: var(--vi-400); flex-shrink:0; margin-top:1px; opacity:.8; }
        .doc-info { flex:1; min-width:0; overflow:hidden; }
        .doc-name {
          display:block; font-size:12px; font-weight:500; color: var(--text-2);
          white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        }
        .doc-meta {
          display:block; font-size:10px; color: var(--text-4);
          font-family: var(--font-mono); margin-top:1px;
          white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        }
        .doc-del {
          opacity:0; color: var(--ro-400); padding:3px;
          border-radius:4px; flex-shrink:0; transition: opacity .1s, background .1s;
        }
        .doc-item:hover .doc-del { opacity:1; }
        .doc-del:hover { background: var(--ro-glow); }

        /* ── Status bar ────────────────────────────── */
        .status-bar {
          display:flex; align-items:center; gap:8px;
          padding: 10px 14px; border-top: 1px solid var(--border-sub);
          flex-shrink:0; overflow:hidden;
        }
        .status-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }
        .status-text {
          font-size:11px; font-family: var(--font-mono); color: var(--text-4);
          white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        }

        /* ── Misc ──────────────────────────────────── */
        .spin-icon { animation: spin 1.1s linear infinite; }
      `}</style>
    </>
  );
}