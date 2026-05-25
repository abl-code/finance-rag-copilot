import { useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Trash2, Zap } from "lucide-react";
import { Message, TypingIndicator } from "../Message";
import { ChatInput } from "../ChatInput";
import { WelcomeScreen } from "../WelcomeScreen";

export function ChatArea({
  messages, inputValue, onInputChange, onSubmit,
  isThinking, hasDocuments, onClearChat, health,
  sidebarOpen, onToggleSidebar,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const userCount  = messages.filter(m => m.role === "user").length;
  const showWelcome = messages.length === 0;

  return (
    <>
      <div className="ca-wrap">
        {/* ── Top bar ── */}
        <header className="ca-topbar">
          <div className="ca-top-left">
            {!sidebarOpen && (
              <button className="ca-top-btn" onClick={onToggleSidebar} title="Open sidebar">
                <Menu size={16} />
              </button>
            )}
            <span className="ca-top-title">
              {showWelcome
                ? "Finance Intelligence"
                : `${userCount} question${userCount !== 1 ? "s" : ""}`}
            </span>
          </div>

          <div className="ca-top-right">
            {health?.ollama_llm_model && (
              <span className="ca-model-badge">
                <Zap size={10} />{health.ollama_llm_model}
              </span>
            )}
            {messages.length > 0 && (
              <button className="ca-top-btn" onClick={onClearChat} title="Clear conversation">
                <Trash2 size={14} /><span>Clear</span>
              </button>
            )}
          </div>
        </header>

        {/* ── Messages ── */}
        <div className="ca-scroll">
          <div className="ca-inner">
            {showWelcome ? (
              <WelcomeScreen hasDocuments={hasDocuments} onQuestion={onSubmit} />
            ) : (
              <AnimatePresence initial={false}>
                {messages.map(msg => <Message key={msg.id} msg={msg} />)}
              </AnimatePresence>
            )}
            {isThinking && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* ── Input ── */}
        <ChatInput
          value={inputValue}
          onChange={onInputChange}
          onSubmit={onSubmit}
          disabled={isThinking}
        />
      </div>

      <style>{`
        .ca-wrap {
          display: flex; flex-direction: column;
          height: 100vh; background: var(--bg); overflow: hidden;
        }
        .ca-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 20px; height: var(--topbar-h); flex-shrink: 0;
          border-bottom: 1px solid var(--border-sub);
          background: rgba(7,8,12,.88);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
        }
        .ca-top-left  { display:flex; align-items:center; gap:10px; }
        .ca-top-right { display:flex; align-items:center; gap:8px; }
        .ca-top-title { font-size:14px; font-weight:500; color:var(--text-2); letter-spacing:-.01em; }
        .ca-top-btn {
          display:flex; align-items:center; gap:6px;
          padding:5px 10px; border-radius:8px; font-size:12px; color:var(--text-4);
          transition: background .12s, color .12s;
        }
        .ca-top-btn:hover { background:var(--surface-over); color:var(--text-2); }
        .ca-model-badge {
          display:flex; align-items:center; gap:5px;
          font-size:11px; font-family:var(--font-mono); color:var(--vi-300);
          background:var(--vi-glow-sm); border:1px solid rgba(99,87,240,.18);
          padding:3px 9px; border-radius:20px;
        }
        .ca-scroll { flex:1; overflow-y:auto; min-height:0; }
        .ca-inner {
          max-width:780px; margin:0 auto; padding:32px 24px 16px;
          display:flex; flex-direction:column; gap:24px;
        }
        @media (max-width:640px) {
          .ca-inner { padding:16px 12px; }
          .ca-topbar { padding:0 12px; }
        }
      `}</style>
    </>
  );
}