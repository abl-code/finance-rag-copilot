// frontend/src/hooks/useDocuments.js

import { useState, useCallback, useEffect, useRef } from "react";
import { api } from "../services/api";

/**
 * Manages the list of indexed documents and the upload/delete lifecycle.
 *
 * Returns:
 *   documents      — array of DocumentInfo objects from the backend
 *   loading        — true while fetching the document list
 *   uploading      — true while a file is being uploaded + indexed
 *   uploadProgress — 0-100 integer for XHR upload progress
 *   upload(file)   — async fn, uploads a File and refreshes the list
 *   remove(docId)  — async fn, deletes a document by ID
 *   refetch()      — manually refresh the document list
 */
export function useDocuments() {
  const [documents,      setDocuments]      = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [uploading,      setUploading]      = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Guard against state updates after unmount
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── Fetch list ─────────────────────────────────────────────────────────────
  const refetch = useCallback(async () => {
    if (!mountedRef.current) return;
    setLoading(true);
    try {
      const docs = await api.listDocuments();
      if (mountedRef.current) setDocuments(Array.isArray(docs) ? docs : []);
    } catch (err) {
      console.error("[useDocuments] Failed to fetch documents:", err.message);
      if (mountedRef.current) setDocuments([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => { refetch(); }, [refetch]);

  // ── Upload ─────────────────────────────────────────────────────────────────
  const upload = useCallback(
    async (file) => {
      if (!file) throw new Error("No file provided to upload");
      if (!(file instanceof File)) throw new Error("upload() expects a File object");

      if (!mountedRef.current) return;
      setUploading(true);
      setUploadProgress(0);

      try {
        // api.uploadDocument returns { document: {...}, message: "..." }
        const response = await api.uploadDocument(file, (pct) => {
          if (mountedRef.current) setUploadProgress(pct);
        });

        // Refresh list so sidebar shows the new document
        await refetch();

        return response;   // caller (App.jsx) reads response.document.filename etc.
      } finally {
        if (mountedRef.current) {
          setUploading(false);
          setUploadProgress(0);
        }
      }
    },
    [refetch]
  );

  // ── Delete ─────────────────────────────────────────────────────────────────
  const remove = useCallback(async (docId) => {
    if (!docId) throw new Error("No docId provided to remove");
    await api.deleteDocument(docId);
    if (mountedRef.current) {
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    }
  }, []);

  return {
    documents,
    loading,
    uploading,
    uploadProgress,
    upload,     // <-- this is what App.jsx calls as docs.upload(file)
    remove,     // <-- this is what App.jsx calls as docs.remove(docId)
    refetch,
  };
}