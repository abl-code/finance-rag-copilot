import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";

export function ChatInput({ value, onChange, onSubmit, disabled }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim()) onSubmit();
    }
  };

  const canSend = !disabled && value.trim();

  return (
    <>
      <div className="ci-wrap">
        <div className={`ci-shell${disabled ? " ci-disabled" : ""}`}>
          <textarea
            ref={ref}
            rows={1}
            placeholder="Ask anything about your documents…"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            className="ci-textarea"
            aria-label="Message input"
          />
          <motion.button
            className="ci-send"
            onClick={onSubmit}
            disabled={!canSend}
            title="Send (Enter)"
            aria-label="Send message"
            whileHover={canSend ? { scale: 1.06 } : {}}
            whileTap={canSend ? { scale: 0.94 } : {}}
          >
            <ArrowUp size={15} strokeWidth={2.5} />
          </motion.button>
        </div>
        <div className="ci-hint">
          <span><kbd>↵</kbd> send</span>
          <span><kbd>⇧↵</kbd> newline</span>
          <span className="ci-hint-right">Powered by Ollama · local inference</span>
        </div>
      </div>

      <style>{`
        .ci-wrap {
          padding: 12px 24px 18px;
          border-top: 1px solid var(--border-sub);
          background: rgba(7,8,12,.9);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          flex-shrink: 0;
        }
        .ci-shell {
          display: flex; align-items: flex-end; gap: 8px;
          background: var(--surface);
          border: 1.5px solid var(--border);
          border-radius: 14px;
          padding: 10px 10px 10px 16px;
          transition: border-color .15s, box-shadow .15s;
        }
        .ci-shell:focus-within {
          border-color: var(--vi-500);
          box-shadow: 0 0 0 3px var(--vi-glow-sm);
        }
        .ci-shell.ci-disabled { opacity: .6; }
        .ci-textarea {
          flex: 1; background: none; border: none; outline: none;
          resize: none; font-size: 14px; color: var(--text);
          line-height: 1.6; max-height: 140px;
          overflow-y: auto; font-family: var(--font);
        }
        .ci-textarea::placeholder { color: var(--text-4); }
        .ci-send {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: var(--vi-600);
          display: flex; align-items: center; justify-content: center;
          color: #fff; transition: background .14s, opacity .14s;
        }
        .ci-send:hover:not(:disabled) { background: var(--vi-500); }
        .ci-send:disabled { background: var(--ink-700); opacity: .38; cursor: not-allowed; }
        .ci-hint {
          display: flex; align-items: center; gap: 14px;
          padding: 6px 2px 0; font-size: 11px; color: var(--text-4);
        }
        .ci-hint kbd {
          display: inline-block; background: var(--surface-over);
          border: 1px solid var(--border); border-radius: 4px;
          padding: 1px 4px; font-size: 10px; font-family: var(--font-mono);
          margin-right: 2px;
        }
        .ci-hint-right { margin-left: auto; opacity: .5; }
        @media (max-width: 640px) {
          .ci-wrap { padding: 10px 12px 14px; }
          .ci-hint { display: none; }
        }
      `}</style>
    </>
  );
}