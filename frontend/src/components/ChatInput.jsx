import { useRef, useEffect } from "react";
import { Send } from "lucide-react";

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

  return (
    <div className="input-area">
      <div className="input-bar">
        <textarea
          ref={ref}
          rows={1}
          placeholder="Ask about your finances… (Enter to send, Shift+Enter for newline)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <button
          className="send-btn"
          onClick={onSubmit}
          disabled={disabled || !value.trim()}
          title="Send"
        >
          <Send size={16} />
        </button>
      </div>
      <div className="input-hint">
        <kbd>Enter</kbd> send · <kbd>Shift+Enter</kbd> newline · Powered by Ollama (local)
      </div>
    </div>
  );
}