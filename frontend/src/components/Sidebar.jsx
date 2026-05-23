// frontend/src/components/Sidebar.jsx

import { useRef, useState, useCallback } from "react";
import {
  TrendingUp, FileText, Trash2,
  ChevronLeft, ChevronRight,
  UploadCloud, Loader2,
} from "lucide-react";

function formatBytes(b = 0) {
  if (b < 1024)        return `${b} B`;
  if (b < 1_048_576)   return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1_048_576).toFixed(1)} MB`;
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch { return ""; }
}

export function Sidebar({
  documents = [],
  loading = false,
  uploading = false,
  uploadProgress = 0,
  onUpload,
  onDelete,
  health,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [dragOver,  setDragOver]  = useState(false);
  const inputRef = useRef(null);

  // Pick the first valid PDF from a FileList
  const handleFiles = useCallback(
    (files) => {
      if (uploading) return;                          // already uploading
      if (!files || files.length === 0) return;
      const pdf = Array.from(files).find(
        (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
      );
      if (!pdf) {
        alert("Please select a PDF file.");
        return;
      }
      if (typeof onUpload === "function") {
        onUpload(pdf);                               // pass File up to App.jsx
      }
    },
    [uploading, onUpload]
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const onInputChange = useCallback(
    (e) => {
      handleFiles(e.target.files);
      // Reset input so same file can be re-uploaded after deletion
      e.target.value = "";
    },
    [handleFiles]
  );

  // Ollama health indicator
  const { cls: dotCls, label: dotLabel } = (() => {
    if (!health)                    return { cls: "yellow", label: "Connecting…"    };
    if (!health.ollama_connected)   return { cls: "red",    label: "Ollama offline" };
    return                                 { cls: "green",  label: health.ollama_llm_model };
  })();

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>

      {/* Logo */}
      <div className="sidebar-logo">
        <TrendingUp size={20} />
        <span className="sidebar-logo-text">
          Finance<span>RAG</span>
        </span>
      </div>

      {/* Collapse toggle */}
      <button className="sidebar-toggle" onClick={() => setCollapsed((c) => !c)}>
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {!collapsed && (
        <>
          {/* ── Upload zone ── */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Upload Document</div>
            <div
              className={`upload-zone ${dragOver ? "drag-over" : ""}`}
              onClick={() => { if (!uploading) inputRef.current?.click(); }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              {/* Hidden file input */}
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={onInputChange}
                tabIndex={-1}
              />

              {uploading ? (
                <>
                  <Loader2
                    size={22}
                    className="upload-icon"
                    style={{ animation: "spin 1s linear infinite" }}
                  />
                  <div className="upload-label">
                    <strong>Indexing…</strong>
                    Embedding with Ollama
                  </div>
                  <div className="upload-progress">
                    <div
                      className="upload-progress-bar"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <div className="upload-status">{uploadProgress}%</div>
                </>
              ) : (
                <>
                  <UploadCloud size={22} className="upload-icon" />
                  <div className="upload-label">
                    <strong>Drop PDF here</strong>
                    or click to browse
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ── Document list ── */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">
              Indexed Documents ({documents.length})
            </div>
          </div>

          <div className="doc-list">
            {loading ? (
              <div className="doc-empty">
                <Loader2
                  size={16}
                  style={{
                    animation: "spin 1s linear infinite",
                    margin: "0 auto 8px",
                    display: "block",
                  }}
                />
                Loading…
              </div>
            ) : documents.length === 0 ? (
              <div className="doc-empty">
                No documents yet.<br />
                Upload a PDF to get started.
              </div>
            ) : (
              documents.map((doc) => (
                <div className="doc-item" key={doc.id}>
                  <FileText size={14} className="doc-item-icon" />
                  <div className="doc-item-info">
                    <span className="doc-item-name" title={doc.filename}>
                      {doc.filename}
                    </span>
                    <span className="doc-item-meta">
                      {doc.pages}p · {doc.chunks} chunks · {formatBytes(doc.size_bytes)} · {formatDate(doc.uploaded_at)}
                    </span>
                  </div>
                  <button
                    className="doc-delete"
                    title="Delete document"
                    onClick={() => {
                      if (typeof onDelete === "function") onDelete(doc.id);
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Health status bar */}
      <div className="health-bar">
        <div className={`health-dot ${dotCls}`} />
        {!collapsed && <span>{dotLabel}</span>}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </aside>
  );
}