import { FileText } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";

function formatTime(iso) {
  try { return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); }
  catch { return ""; }
}

export function TypingIndicator() {
  return (
    <div className="message assistant">
      <div className="message-avatar">AI</div>
      <div className="message-body">
        <div className="message-bubble">
          <div className="typing">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Message({ msg }) {
  const isUser = msg.role === "user";

  return (
    <div className={`message ${msg.role}`}>
      <div className="message-avatar">{isUser ? "U" : "AI"}</div>
      <div className="message-body">
        <div className="message-bubble">
          {isUser
            ? <p style={{ margin: 0 }}>{msg.content}</p>
            : <MarkdownRenderer content={msg.content} />
          }
        </div>

        {msg.sources && msg.sources.length > 0 && (
          <div className="sources">
            <div className="sources-label">Sources</div>
            {msg.sources.map((s, i) => (
              <div className="source-chip" key={i}>
                <FileText size={12} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div className="source-chip-meta">{s.filename} · p.{s.page}</div>
                  <div className="source-chip-text">
                    {s.snippet}{s.snippet?.length >= 200 ? "…" : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {msg.confidence && !isUser && (
          <div className={`confidence ${msg.confidence}`}>
            ● {msg.confidence} confidence
          </div>
        )}

        <div className="message-time">{formatTime(msg.timestamp)}</div>
      </div>
    </div>
  );
}