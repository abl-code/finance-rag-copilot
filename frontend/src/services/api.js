// frontend/src/services/api.js

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ── Generic fetch wrapper ─────────────────────────────────────────────────────
async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    throw new Error(`Network error — is the backend running at ${BASE_URL}? (${err.message})`);
  }

  if (!res.ok) {
    let detail = `Server error ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail || body.message || detail;
    } catch {}
    throw new Error(detail);
  }

  return res.json();
}

// ── API surface ───────────────────────────────────────────────────────────────
export const api = {

  health() {
    return request("/health");
  },

  listDocuments() {
    return request("/documents");
  },

  deleteDocument(docId) {
    return request(`/documents/${docId}`, { method: "DELETE" });
  },

  chat(question, conversationId = null) {
    return request("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, conversation_id: conversationId }),
    });
  },

  /**
   * Upload a PDF with progress reporting.
   * Returns the full backend UploadResponse:
   *   { document: { id, filename, pages, chunks, size_bytes, uploaded_at }, message }
   */
  uploadDocument(file, onProgress) {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BASE_URL}/upload`);

      // Progress
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && typeof onProgress === "function") {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      // Success
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve(data);        // shape: { document: {...}, message: "..." }
          } catch {
            reject(new Error("Invalid JSON response from server"));
          }
        } else {
          let detail = `Upload failed (HTTP ${xhr.status})`;
          try {
            const body = JSON.parse(xhr.responseText);
            detail = body.detail || body.message || detail;
          } catch {}
          reject(new Error(detail));
        }
      };

      // Network failure
      xhr.onerror   = () => reject(new Error(`Network error — is the backend running at ${BASE_URL}?`));
      xhr.ontimeout = () => reject(new Error("Upload timed out"));
      xhr.timeout   = 300_000;   // 5 min — Ollama embedding takes time

      xhr.send(form);
    });
  },
};