const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    throw new Error(`Network error — is the backend running at ${BASE_URL}? (${err.message})`);
  }
  if (!res.ok) {
    let detail = `Server error ${res.status}`;
    try { const b = await res.json(); detail = b.detail || b.message || detail; } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  health()          { return request("/health"); },
  listDocuments()   { return request("/documents"); },
  deleteDocument(id){ return request(`/documents/${id}`, { method: "DELETE" }); },

  chat(question, conversationId = null) {
    return request("/chat", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ question, conversation_id: conversationId }),
    });
  },

  uploadDocument(file, onProgress) {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("file", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BASE_URL}/upload`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && typeof onProgress === "function")
          onProgress(Math.round((e.loaded / e.total) * 100));
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try { resolve(JSON.parse(xhr.responseText)); }
          catch { reject(new Error("Invalid JSON response")); }
        } else {
          let detail = `Upload failed (HTTP ${xhr.status})`;
          try { const b = JSON.parse(xhr.responseText); detail = b.detail || b.message || detail; } catch {}
          reject(new Error(detail));
        }
      };

      xhr.onerror   = () => reject(new Error(`Network error — is the backend running at ${BASE_URL}?`));
      xhr.ontimeout = () => reject(new Error("Upload timed out"));
      xhr.timeout   = 300_000;
      xhr.send(form);
    });
  },
};