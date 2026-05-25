import { motion } from "framer-motion";
import { FileText, BookOpen } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { formatTime } from "../lib/utils";

export function TypingIndicator() {
  return (
    <motion.div className="msg-row assistant"
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className="msg-avatar ai-avatar">AI</div>
      <div className="msg-content">
        <div className="msg-bubble ai-bubble" style={{ width: "auto", display: "inline-flex" }}>
          <div className="typing-dots">
            {[0,1,2].map(i => (
              <motion.span key={i} className="typing-dot"
                animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                transition={{ duration: 1, delay: i * 0.18, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function Message({ msg }) {
  const isUser = msg.role === "user";

  return (
    <>
      <motion.div className={`msg-row ${msg.role}`}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}>

        <div className={`msg-avatar ${isUser ? "user-avatar" : "ai-avatar"}`}>
          {isUser ? "You" : "AI"}
        </div>

        <div className="msg-content">
          <div className={`msg-bubble ${isUser ? "user-bubble" : "ai-bubble"}`}>
            {isUser
              ? <p style={{ margin: 0, lineHeight: 1.65 }}>{msg.content}</p>
              : <MarkdownRenderer content={msg.content} />
            }
          </div>

          {/* Sources */}
          {msg.sources?.length > 0 && (
            <div className="sources-wrap">
              <div className="sources-hd">
                <BookOpen size={11} /><span>Sources</span>
              </div>
              <div className="sources-list">
                {msg.sources.map((s, i) => (
                  <div key={i} className="src-chip">
                    <FileText size={11} className="src-icon" />
                    <div>
                      <span className="src-loc">{s.filename} · p.{s.page}</span>
                      <span className="src-text">{s.snippet}{s.snippet?.length >= 200 ? "…" : ""}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Meta */}
          {!isUser && (
            <div className="msg-meta">
              {msg.confidence && (
                <span className={`conf-pill conf-${msg.confidence}`}>{msg.confidence}</span>
              )}
              <span className="msg-time">{formatTime(msg.timestamp)}</span>
            </div>
          )}
        </div>
      </motion.div>

      <style>{`
        /* Row */
        .msg-row { display:flex; gap:12px; max-width:100%; }
        .msg-row.user { flex-direction:row-reverse; }
        .msg-content { flex:1; min-width:0; max-width:calc(100% - 46px); display:flex; flex-direction:column; gap:8px; }
        .msg-row.user .msg-content { align-items:flex-end; }

        /* Avatars */
        .msg-avatar {
          width:34px; height:34px; border-radius:10px; flex-shrink:0;
          display:flex; align-items:center; justify-content:center;
          font-size:10px; font-weight:700; letter-spacing:.03em;
        }
        .user-avatar { background:var(--ink-700); color:var(--ink-200); border:1px solid var(--ink-600); }
        .ai-avatar {
          background: linear-gradient(135deg, #18164a 0%, #25216a 100%);
          border: 1px solid rgba(99,87,240,.28); color: var(--vi-300);
        }

        /* Bubbles */
        .msg-bubble {
          padding: 12px 16px; border-radius: 14px;
          font-size: 14px; line-height: 1.7; word-break: break-word;
        }
        .user-bubble {
          background: var(--surface-raised); border: 1px solid var(--border);
          border-bottom-right-radius: 4px; color: var(--text); max-width: 80%;
        }
        .ai-bubble {
          background: var(--surface); border: 1px solid var(--border-sub);
          border-bottom-left-radius: 4px; color: var(--text); width: 100%;
        }

        /* Markdown body */
        .md-body {}
        .md-p  { margin-bottom: 10px; line-height: 1.75; }
        .md-p:last-child { margin-bottom: 0; }
        .md-h1 { font-size:18px; font-weight:600; color:var(--ink-100); margin:14px 0 6px; letter-spacing:-.015em; }
        .md-h2 { font-size:16px; font-weight:600; color:var(--ink-100); margin:12px 0 5px; letter-spacing:-.01em; }
        .md-h3 { font-size:14px; font-weight:600; color:var(--ink-100); margin:10px 0 4px; }
        .md-strong { color:var(--vi-300); font-weight:600; }
        .md-em { color:var(--ink-200); font-style:italic; }
        .md-ul,.md-ol { list-style:none; padding:0; margin:8px 0; display:flex; flex-direction:column; gap:4px; }
        .md-li { display:flex; align-items:flex-start; gap:8px; line-height:1.6; padding-left:2px; }
        .md-ul .md-li::before { content:'·'; color:var(--vi-400); font-size:16px; line-height:1.4; flex-shrink:0; }
        .md-ol { counter-reset:li; }
        .md-ol .md-li { counter-increment:li; }
        .md-ol .md-li::before { content:counter(li)'.'; color:var(--vi-400); font-size:12px; font-family:var(--font-mono); flex-shrink:0; min-width:16px; }
        .md-blockquote { border-left:2px solid var(--vi-500); padding:4px 0 4px 12px; margin:8px 0; color:var(--text-3); font-style:italic; }
        .md-code { font-family:var(--font-mono); font-size:12px; background:var(--surface-over); border:1px solid var(--border); padding:1px 5px; border-radius:5px; color:var(--vi-200); }
        .md-pre { background:var(--ink-900); border:1px solid var(--border); border-radius:10px; padding:14px 16px; overflow-x:auto; margin:10px 0; font-family:var(--font-mono); font-size:12px; line-height:1.6; color:var(--ink-100); }
        .md-pre code { font-family:inherit; background:none; border:none; padding:0; color:inherit; }
        .md-table-wrap { overflow-x:auto; margin:10px 0; border-radius:10px; border:1px solid var(--border); }
        .md-table { width:100%; border-collapse:collapse; font-size:13px; }
        .md-table th { background:var(--surface-over); padding:8px 12px; text-align:left; font-size:10px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--vi-300); border-bottom:1px solid var(--border); }
        .md-table td { padding:8px 12px; border-bottom:1px solid var(--border-sub); color:var(--text-2); vertical-align:top; }
        .md-table tr:last-child td { border-bottom:none; }
        .md-table tr:hover td { background:var(--surface-over); }

        /* Sources */
        .sources-wrap { margin-top:2px; }
        .sources-hd { display:flex; align-items:center; gap:5px; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--text-4); margin-bottom:6px; }
        .sources-list { display:flex; flex-direction:column; gap:5px; }
        .src-chip { display:flex; align-items:flex-start; gap:8px; background:var(--surface); border:1px solid var(--border-sub); border-radius:8px; padding:8px 10px; font-size:12px; }
        .src-icon { color:var(--vi-400); flex-shrink:0; margin-top:1px; }
        .src-loc { display:block; font-family:var(--font-mono); font-size:10px; color:var(--vi-400); margin-bottom:2px; }
        .src-text { display:block; color:var(--text-2); line-height:1.5; }

        /* Meta */
        .msg-meta { display:flex; align-items:center; gap:8px; padding-left:2px; }
        .conf-pill { font-size:10px; font-family:var(--font-mono); padding:2px 7px; border-radius:20px; }
        .conf-high   { background:var(--em-glow); color:var(--em-400); border:1px solid rgba(16,185,129,.25); }
        .conf-medium { background:rgba(251,191,36,.07); color:var(--am-400); border:1px solid rgba(251,191,36,.2); }
        .conf-low    { background:var(--ro-glow); color:var(--ro-400); border:1px solid rgba(244,63,94,.2); }
        .msg-time { font-size:10px; color:var(--text-4); font-family:var(--font-mono); }

        /* Typing indicator */
        .typing-dots { display:flex; gap:4px; align-items:center; padding:4px 0; }
        .typing-dot { display:block; width:6px; height:6px; border-radius:50%; background:var(--vi-400); }
      `}</style>
    </>
  );
}