import { useState, useRef, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "./components/Sidebar";
import { ChatArea } from "./components/chat/ChatArea";
import { Toast } from "./components/ui/Toast";
import { useDocuments } from "./hooks/useDocuments";
import { useHealth } from "./hooks/useHealth";
import { useToast } from "./hooks/useToast";
import { api } from "./services/api";
import "./App.css";

export default function App() {
  const [messages,       setMessages]       = useState([]);
  const [inputValue,     setInputValue]     = useState("");
  const [isThinking,     setIsThinking]     = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [sidebarOpen,    setSidebarOpen]    = useState(true);

  const health = useHealth();
  const toast  = useToast();
  const docs   = useDocuments();

  // ── Send ────────────────────────────────────────────
  const sendQuestion = useCallback(async (question) => {
    const q = (typeof question === "string" ? question : inputValue).trim();
    if (!q || isThinking) return;

    setInputValue("");
    setMessages(prev => [...prev, {
      id: Date.now(),
      role: "user",
      content: q,
      timestamp: new Date().toISOString(),
    }]);
    setIsThinking(true);

    try {
      const res = await api.chat(q, conversationId);
      setConversationId(res.conversation_id ?? null);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: "assistant",
        content: res.answer,
        sources: res.sources ?? [],
        confidence: res.confidence ?? "medium",
        timestamp: res.timestamp ?? new Date().toISOString(),
      }]);
    } catch (err) {
      toast.error(err.message ?? "Failed to get answer. Is Ollama running?");
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsThinking(false);
    }
  }, [inputValue, isThinking, conversationId, toast]);

  // ── Upload ──────────────────────────────────────────
  const handleUpload = useCallback(async (file) => {
    try {
      const response = await docs.upload(file);
      const doc = response?.document;
      if (doc) {
        toast.success(`"${doc.filename}" indexed — ${doc.pages}p, ${doc.chunks} chunks`);
      } else {
        toast.success("File uploaded and indexed.");
      }
    } catch (err) {
      toast.error(`Upload failed: ${err.message}`);
    }
  }, [docs, toast]);

  // ── Delete ──────────────────────────────────────────
  const handleDelete = useCallback(async (docId) => {
    try {
      await docs.remove(docId);
      toast.info("Document removed.");
    } catch (err) {
      toast.error(`Delete failed: ${err.message}`);
    }
  }, [docs, toast]);

  // ── Clear ───────────────────────────────────────────
  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onToggle={() => setSidebarOpen(o => !o)}
        documents={docs.documents}
        loading={docs.loading}
        uploading={docs.uploading}
        uploadProgress={docs.uploadProgress}
        uploadStage={docs.uploadStage}
        onUpload={handleUpload}
        onDelete={handleDelete}
        health={health}
      />

      <motion.main
        className="app-main"
        animate={{ marginLeft: sidebarOpen ? "var(--sidebar-w)" : "var(--sidebar-col)" }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <ChatArea
          messages={messages}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={sendQuestion}
          isThinking={isThinking}
          hasDocuments={docs.documents.length > 0}
          onClearChat={clearChat}
          health={health}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(o => !o)}
        />
      </motion.main>

      <Toast toasts={toast.toasts} remove={toast.remove} />
    </div>
  );
}