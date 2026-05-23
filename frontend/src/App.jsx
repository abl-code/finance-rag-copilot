// frontend/src/App.jsx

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
  const [messages,       setMessages]       = useState([]);
  const [inputValue,     setInputValue]     = useState("");
  const [isThinking,     setIsThinking]     = useState(false);
  const [conversationId, setConversationId] = useState(null);

  const bottomRef = useRef(null);
  const health    = useHealth();
  const toast     = useToast();
  const docs      = useDocuments();

  // Auto-scroll chat to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // ── Send question ───────────────────────────────────────────────────────────
  const sendQuestion = useCallback(
    async (question) => {
      const q = (typeof question === "string" ? question : inputValue).trim();
      if (!q || isThinking) return;

      setInputValue("");
      setMessages((prev) => [
        ...prev,
        {
          id:        Date.now(),
          role:      "user",
          content:   q,
          timestamp: new Date().toISOString(),
        },
      ]);
      setIsThinking(true);

      try {
        const res = await api.chat(q, conversationId);
        setConversationId(res.conversation_id ?? null);
        setMessages((prev) => [
          ...prev,
          {
            id:         Date.now() + 1,
            role:       "assistant",
            content:    res.answer,
            sources:    res.sources ?? [],
            confidence: res.confidence ?? "medium",
            timestamp:  res.timestamp ?? new Date().toISOString(),
          },
        ]);
      } catch (err) {
        toast.error(err.message ?? "Failed to get answer. Is Ollama running?");
        // Remove the orphaned user bubble
        setMessages((prev) => prev.slice(0, -1));
      } finally {
        setIsThinking(false);
      }
    },
    [inputValue, isThinking, conversationId, toast]
  );

  // ── Upload handler ──────────────────────────────────────────────────────────
  const handleUpload = useCallback(
    async (file) => {
      // Defensive: confirm the hook exported upload correctly
      if (typeof docs.upload !== "function") {
        toast.error("Upload function not available — please refresh the page.");
        return;
      }

      try {
        const response = await docs.upload(file);

        // Backend returns: { document: { filename, pages, chunks, ... }, message }
        const doc = response?.document;

        if (doc) {
          toast.success(
            `"${doc.filename}" indexed — ${doc.pages} page${doc.pages !== 1 ? "s" : ""}, ${doc.chunks} chunks`
          );
        } else {
          // Fallback: upload worked but response shape was unexpected
          toast.success("File uploaded and indexed successfully.");
        }
      } catch (err) {
        toast.error(`Upload failed: ${err.message}`);
      }
    },
    [docs, toast]
  );

  // ── Delete handler ──────────────────────────────────────────────────────────
  const handleDelete = useCallback(
    async (docId) => {
      if (typeof docs.remove !== "function") {
        toast.error("Delete function not available — please refresh the page.");
        return;
      }
      try {
        await docs.remove(docId);
        toast.info("Document removed.");
      } catch (err) {
        toast.error(`Delete failed: ${err.message}`);
      }
    },
    [docs, toast]
  );

  // ── Clear chat ──────────────────────────────────────────────────────────────
  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
  }, []);

  // ── Derived state ───────────────────────────────────────────────────────────
  const userMsgCount = messages.filter((m) => m.role === "user").length;
  const showWelcome  = messages.length === 0;

  return (
    <div className="app">

      {/* ── Sidebar ── */}
      <Sidebar
        documents={docs.documents}
        loading={docs.loading}
        uploading={docs.uploading}
        uploadProgress={docs.uploadProgress}
        onUpload={handleUpload}
        onDelete={handleDelete}
        health={health}
      />

      {/* ── Main panel ── */}
      <div className="main">

        {/* Top bar */}
        <div className="topbar">
          <span className="topbar-title">
            {messages.length > 0
              ? `${userMsgCount} question${userMsgCount !== 1 ? "s" : ""} · ${docs.documents.length} doc${docs.documents.length !== 1 ? "s" : ""}`
              : "Finance Analysis Chat"}
          </span>
          <div className="topbar-badges">
            {health?.ollama_embed_model && (
              <span className="badge accent">{health.ollama_embed_model}</span>
            )}
            {health?.ollama_llm_model && (
              <span className="badge accent">{health.ollama_llm_model}</span>
            )}
            {messages.length > 0 && (
              <button className="badge" style={{ cursor: "pointer" }} onClick={clearChat}>
                Clear chat
              </button>
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className="chat-area">
          {showWelcome ? (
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

        {/* Input */}
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={() => sendQuestion()}
          disabled={isThinking}
        />
      </div>

      {/* Toasts */}
      <Toast toasts={toast.toasts} remove={toast.remove} />
    </div>
  );
}