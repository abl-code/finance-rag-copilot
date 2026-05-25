import { useState, useCallback, useEffect, useRef } from "react";
import { api } from "../services/api";

export function useDocuments() {
  const [documents,      setDocuments]      = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [uploading,      setUploading]      = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage,    setUploadStage]    = useState(""); // "reading" | "embedding" | "indexing"
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── Fetch ────────────────────────────────────────────
  const refetch = useCallback(async () => {
    if (!mountedRef.current) return;
    setLoading(true);
    try {
      const docs = await api.listDocuments();
      if (mountedRef.current) setDocuments(Array.isArray(docs) ? docs : []);
    } catch {
      if (mountedRef.current) setDocuments([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => { refetch(); }, [refetch]);

  // ── Upload ───────────────────────────────────────────
  const upload = useCallback(async (file) => {
    if (!file) throw new Error("No file provided");
    if (!mountedRef.current) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadStage("reading");

    try {
      const response = await api.uploadDocument(file, (pct) => {
        if (!mountedRef.current) return;
        setUploadProgress(pct);
        if      (pct < 35) setUploadStage("reading");
        else if (pct < 75) setUploadStage("embedding");
        else               setUploadStage("indexing");
      });
      await refetch();
      return response;
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setUploadProgress(0);
        setUploadStage("");
      }
    }
  }, [refetch]);

  // ── Delete ───────────────────────────────────────────
  const remove = useCallback(async (docId) => {
    if (!docId) throw new Error("No docId provided");
    await api.deleteDocument(docId);
    if (mountedRef.current)
      setDocuments(prev => prev.filter(d => d.id !== docId));
  }, []);

  return { documents, loading, uploading, uploadProgress, uploadStage, upload, remove, refetch };
}