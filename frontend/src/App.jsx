import { useState, useRef, useEffect, useCallback } from "react";
import "./App.css";

import { Sidebar }                  from "./components/Sidebar";
import { Message, TypingIndicator } from "./components/Message";
import { WelcomeScreen }            from "./components/WelcomeScreen";
import { ChatInput }                from "./components/ChatInput";
import { Toast }                    from "./components/Toast";

import { useDocuments } from "./hooks/useDocuments";
import { useHealth }    from "./hooks/useHealth";
import { useToast }     from "./hooks/useToast";
import { api }          from "./services/api";

export default function App() {
  const [messages, setMessages]             = useState([]);
  const [inputValue, setInputValue]         = useState("");
  const [isThinking, setIsThinking]         = useState(false);
  const [conversationId, setConversationId] = useState(null);

  const bottomRef = useRef(null);
  const health    = useHealth();
  const toast     = useToast();
  const docs      = useDocuments();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // ── Send ────────────────────────────────────────────────────────────────────
  const sendQuestion = useCallback(
    async (question) => {
      const q = (question ?? inputValue).trim();
      if (!q || isThinking) return;

      setInputValue("");
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "user", content: q, timestamp: new Date().toISOString() },
      ]);
      setIsThinking(true);

      try {
        const res = await api.chat(q, conversationId);
        setConversationId(res.conversation_id ?? null);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "assistant",
            content: res.answer,
            sources: res.sources ?? [],
            confidence: res.confidence,
            timestamp: res.timestamp ?? new Date().toISOString(),
          },
        ]);
      } catch (err) {
        toast.error(err.message ?? "Failed to get answer. Is Ollama running?");
        setMessages((prev) => prev.slice(0, -1));
      } finally {
        setIsThinking(false);
      }
    },
    [inputValue, isThinking, conversationId, toast]
  );

  // ── Upload ──────────────────────────────────────────────────────────────────
  const handleUpload = useCallback(
    async (file) => {
      try {
        const result = await docs.upload(file);
        toast.success(
          `"${result.document.filename}" indexed — ${result.document.pages} pages, ${result.document.chunks} chunks`
        );
      } catch (err) {
        toast.error(`Upload failed: ${err.message}`);
      }
    },
    [docs, toast]
  );

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = useCallback(
    async (docId) => {
      try {
        await docs.remove(docId);
        toast.info("Document removed.");
      } catch (err) {
        toast.error(`Delete failed: ${err.message}`);
      }
    },
    [docs, toast]
  );

  const clearChat = () => { setMessages([]); setConversationId(null); };

  return (
    <div className="app">
      <Sidebar
        documents={docs.documents}
        loading={docs.loading}
        uploading={docs.uploading}
        uploadProgress={docs.uploadProgress}
        onUpload={handleUpload}
        onDelete={handleDelete}
        health={health}
      />

      <div className="main">
        <div className="topbar">
          <span className="topbar-title">
            {messages.length > 0
              ? `${messages.filter((m) => m.role === "user").length} question${messages.filter((m) => m.role === "user").length !== 1 ? "s" : ""} · ${docs.documents.length} doc${docs.documents.length !== 1 ? "s" : ""}`
              : "Finance Analysis Chat"}
          </span>
          <div className="topbar-badges">
            {health && (
              <>
                <span className="badge accent">{health.ollama_embed_model}</span>
                <span className="badge accent">{health.ollama_llm_model}</span>
              </>
            )}
            {messages.length > 0 && (
              <button className="badge" style={{ cursor: "pointer" }} onClick={clearChat}>
                Clear chat
              </button>
            )}
          </div>
        </div>

        <div className="chat-area">
          {messages.length === 0 ? (
            <WelcomeScreen
              hasDocuments={docs.documents.length > 0}
              onQuestion={sendQuestion}
            />
          ) : (
            messages.map((msg) => <Message key={msg.id} msg={msg} />)
          )}
          {isThinking && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>

        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={() => sendQuestion()}
          disabled={isThinking}
        />
      </div>

      <Toast toasts={toast.toasts} remove={toast.remove} />
    </div>
  );
}