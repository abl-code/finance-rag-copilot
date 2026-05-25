"""
Core RAG service — Ollama + ChromaDB edition.

Pipeline:
  PDF upload → extract text → chunk → embed (nomic-embed-text via Ollama)
            → store in ChromaDB → user query → retrieve top-k chunks
            → build prompt → generate answer (llama3 via Ollama) → return
"""

from __future__ import annotations

import hashlib
import json
import logging
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import httpx
import pdfplumber
from chromadb import PersistentClient
from chromadb.config import Settings as ChromaSettings
from langchain_ollama import OllamaEmbeddings, ChatOllama
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

from app.config import get_settings
from app.exceptions import (
    DocumentNotFoundError,
    DocumentProcessingError,
    NoDocumentsIndexedException,
    OllamaConnectionError,
    OllamaModelNotFoundError,
    VectorStoreError,
)
from app.models import DocumentInfo, SourceChunk

logger = logging.getLogger(__name__)

_META_FILE = "doc_metadata.json"


# ── Helpers ───────────────────────────────────────────────────────────────────

def _file_id(path: Path) -> str:
    """Deterministic ID from file content hash (first 64 KB)."""
    h = hashlib.sha256()
    with open(path, "rb") as f:
        h.update(f.read(65536))
    return h.hexdigest()[:16]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── RAG Service ───────────────────────────────────────────────────────────────

class FinanceRAGService:
    """
    Orchestrates the entire RAG pipeline against local Ollama models.
    One instance per request (stateless); ChromaDB is the persistent store.
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self._check_ollama()
        self._embeddings = OllamaEmbeddings(
            model=self.settings.ollama_embed_model,
            base_url=self.settings.ollama_url,
        )
        self._llm = ChatOllama(
            model=self.settings.ollama_llm_model,
            base_url=self.settings.ollama_url,
            temperature=0.1,
            num_predict=1024,
        )
        self._chroma = PersistentClient(
            path=str(self.settings.chroma_persist_dir),
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._collection = self._chroma.get_or_create_collection(
            name=self.settings.chroma_collection_name,
            metadata={"hnsw:space": "cosine"},
        )
        self._meta_path = self.settings.chroma_persist_dir / _META_FILE

    # ── Ollama connectivity ───────────────────────────────────────────────────

    def _check_ollama(self) -> None:
        """Raise OllamaConnectionError if Ollama is unreachable."""
        try:
            r = httpx.get(f"{self.settings.ollama_url}/api/tags", timeout=5)
            r.raise_for_status()
            tags = r.json()
            model_names = [m["name"].split(":")[0] for m in tags.get("models", [])]
            for required in [
                self.settings.ollama_llm_model,
                self.settings.ollama_embed_model,
            ]:
                base = required.split(":")[0]
                if base not in model_names:
                    raise OllamaModelNotFoundError(
                        f"Model '{required}' not found. Run: ollama pull {required}"
                    )
        except OllamaModelNotFoundError:
            raise
        except Exception as exc:
            raise OllamaConnectionError(
                f"Cannot reach Ollama at {self.settings.ollama_url}. "
                "Start it with: ollama serve"
            ) from exc

    def is_ollama_up(self) -> bool:
        try:
            httpx.get(f"{self.settings.ollama_url}/api/tags", timeout=3).raise_for_status()
            return True
        except Exception:
            return False

    # ── Document metadata sidecar ─────────────────────────────────────────────

    def _load_meta(self) -> dict[str, dict]:
        if self._meta_path.exists():
            try:
                return json.loads(self._meta_path.read_text())
            except Exception:
                return {}
        return {}

    def _save_meta(self, meta: dict[str, dict]) -> None:
        self._meta_path.write_text(json.dumps(meta, default=str, indent=2))

    # ── PDF extraction ────────────────────────────────────────────────────────


    def _extract_text(self, pdf_path: Path) -> tuple[list[Document], int]:
        """
        Extract pages from a PDF using pdfplumber.
        Returns (list[Document], page_count).
        ChromaDB requires all metadata values to be str | int | float | bool —
        we normalise everything to str to be safe.
        """
        docs: list[Document] = []
        try:
            with pdfplumber.open(pdf_path) as pdf:
                page_count = len(pdf.pages)
                for page_num, page in enumerate(pdf.pages, start=1):
                    text = (page.extract_text() or "").strip()
                    if not text:
                        continue
                    docs.append(
                        Document(
                            page_content=text,
                            metadata={
                                "source_file": str(pdf_path.name),
                                "page":        str(page_num),      # str — chroma safe
                                "file_path":   str(pdf_path),
                            },
                        )
                    )
        except Exception as exc:
            err = str(exc).lower()
            if "encrypt" in err or "password" in err:
                raise DocumentProcessingError(
                    f"'{pdf_path.name}' is password-protected. Remove protection first."
                )
            raise DocumentProcessingError(
                f"Cannot read '{pdf_path.name}': {exc}"
            ) from exc

        if not docs:
            raise DocumentProcessingError(
                f"No text extracted from '{pdf_path.name}'. "
                "It may be a scanned image PDF (OCR not supported)."
            )
        return docs, page_count
  

    # ── Chunking ──────────────────────────────────────────────────────────────

    def _chunk_documents(self, docs: list[Document]) -> list[Document]:
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=self.settings.chunk_size,
            chunk_overlap=self.settings.chunk_overlap,
            separators=["\n\n", "\n","  ", ""],
        )
        chunks = splitter.split_documents(docs)
        for i, chunk in enumerate(chunks):
            chunk.metadata["chunk_index"] = str(i)
        logger.debug("Split %d pages into %d chunks", len(docs), len(chunks))
        return chunks

    # ── Embedding + storage ───────────────────────────────────────────────────

    def _embed_and_store(self, doc_id: str, chunks: list[Document]) -> None:
        """Embed chunks and upsert into ChromaDB."""
        try:
            texts = [c.page_content for c in chunks]
            metadatas = [c.metadata for c in chunks]
            ids = [f"{doc_id}_chunk_{i}" for i in range(len(chunks))]

            logger.info("Generating embeddings for %d chunks…", len(chunks))
            t0 = time.time()
            embeddings = self._embeddings.embed_documents(texts)
            logger.info("Embeddings done in %.1fs", time.time() - t0)

            self._collection.upsert(
                ids=ids,
                documents=texts,
                embeddings=embeddings,
                metadatas=metadatas,
            )
        except Exception as exc:
            raise VectorStoreError(f"Failed to store embeddings: {exc}") from exc

    # ── Public: index ─────────────────────────────────────────────────────────

    def index_document(self, pdf_path: Path) -> DocumentInfo:
        """
        Full pipeline: PDF → extract → chunk → embed → store.
        Idempotent: re-indexing the same file replaces its chunks.
        """
        doc_id = _file_id(pdf_path)
        raw_docs, page_count = self._extract_text(pdf_path)
        chunks = self._chunk_documents(raw_docs)
        self._embed_and_store(doc_id, chunks)

        meta = self._load_meta()
        info = {
            "id": doc_id,
            "filename": pdf_path.name,
            "size_bytes": pdf_path.stat().st_size,
            "pages": page_count,
            "chunks": len(chunks),
            "uploaded_at": _now_iso(),
        }
        meta[doc_id] = info
        self._save_meta(meta)

        logger.info(
            "Indexed '%s': %d pages, %d chunks (id=%s)",
            pdf_path.name, page_count, len(chunks), doc_id,
        )
        return DocumentInfo(**info)

    # ── Public: list / delete ─────────────────────────────────────────────────

    def list_documents(self) -> list[DocumentInfo]:
        meta = self._load_meta()
        return [DocumentInfo(**v) for v in meta.values()]

    def delete_document(self, doc_id: str) -> DocumentInfo:
        meta = self._load_meta()
        if doc_id not in meta:
            raise DocumentNotFoundError(f"Document '{doc_id}' not found.")

        info = DocumentInfo(**meta[doc_id])

        try:
            results = self._collection.get(where={"source_file": info.filename})
            if results["ids"]:
                self._collection.delete(ids=results["ids"])
        except Exception as exc:
            raise VectorStoreError(f"Failed to delete vectors: {exc}") from exc

        upload_path = self.settings.upload_dir / info.filename
        if upload_path.exists():
            upload_path.unlink()

        del meta[doc_id]
        self._save_meta(meta)
        logger.info("Deleted document '%s' (id=%s)", info.filename, doc_id)
        return info

    # ── Public: query ─────────────────────────────────────────────────────────

    def chat(self, question: str, conversation_id: Optional[str] = None) -> dict[str, Any]:
        """
        RAG query:
          1. Embed the question
          2. Retrieve top-k chunks from ChromaDB
          3. Build prompt
          4. Generate answer with local LLM
          5. Return answer + sources
        """
        if self._collection.count() == 0:
            raise NoDocumentsIndexedException(
                "No documents indexed yet. Upload a PDF first."
            )

        # Retrieve
        try:
            q_embedding = self._embeddings.embed_query(question)
            results = self._collection.query(
                query_embeddings=[q_embedding],
                n_results=min(self.settings.top_k_results, self._collection.count()),
                include=["documents", "metadatas", "distances"],
            )
        except Exception as exc:
            raise VectorStoreError(f"Retrieval failed: {exc}") from exc

        docs_retrieved = results["documents"][0]
        metas_retrieved = results["metadatas"][0]
        distances = results["distances"][0]

        if not docs_retrieved:
            return {
                "answer": "I couldn't find relevant information in your documents for that question.",
                "sources": [],
                "confidence": "low",
                "conversation_id": conversation_id or str(uuid.uuid4()),
            }

        # Build context
        context_parts: list[str] = []
        source_chunks: list[SourceChunk] = []

        for i, (text, meta, dist) in enumerate(
            zip(docs_retrieved, metas_retrieved, distances), start=1
        ):
            filename = meta.get("source_file", "Unknown")
            page = meta.get("page", "?")
            snippet = text[:200].replace("\n", " ").strip()

            context_parts.append(
                f"[Source {i} — {filename}, page {page}]\n{text.strip()}"
            )
            source_chunks.append(
                SourceChunk(filename=filename, page=page, snippet=snippet)
            )

        context = "\n\n---\n\n".join(context_parts)

        # Deduplicate sources
        seen: set[tuple] = set()
        unique_sources: list[SourceChunk] = []
        for s in source_chunks:
            key = (s.filename, s.page)
            if key not in seen:
                seen.add(key)
                unique_sources.append(s)

        # Generate
        prompt = _build_prompt(question, context)
        try:
            response = self._llm.invoke(prompt)
            answer = response.content.strip()
        except Exception as exc:
            raise OllamaConnectionError(
                f"LLM generation failed: {exc}. Is Ollama running?"
            ) from exc

        confidence = "high" if len(docs_retrieved) >= 3 else "medium"
        conv_id = conversation_id or str(uuid.uuid4())

        return {
            "answer": answer,
            "sources": unique_sources,
            "confidence": confidence,
            "conversation_id": conv_id,
        }

    # ── Stats ─────────────────────────────────────────────────────────────────

    def get_stats(self) -> dict[str, Any]:
        meta = self._load_meta()
        return {
            "documents_indexed": len(meta),
            "total_chunks": self._collection.count(),
            "vector_store_ready": self._collection.count() > 0,
            "ollama_connected": self.is_ollama_up(),
            "ollama_llm_model": self.settings.ollama_llm_model,
            "ollama_embed_model": self.settings.ollama_embed_model,
        }


# ── Prompt ────────────────────────────────────────────────────────────────────

def _build_prompt(question: str, context: str) -> str:
    return f"""You are a precise personal finance analyst AI assistant.

Your ONLY knowledge source is the document excerpts provided below.
Do NOT hallucinate data that is not present in the context.

CRITICAL RULES:
1. Base ALL answers strictly on the provided context.
2. When asked for totals, you MUST include EVERY transaction visible in ALL sources below.
   Do not stop after the first source — check every [Source N] block for additional transactions.
3. Show calculations line by line. List every item, then sum.
4. If a transaction appears in any source block, it must be included in totals.
5. If data is missing or unclear, say so explicitly.
6. Never invent transactions, amounts, or dates.

FINANCIAL TASKS (when data is available):
- List every debit/credit transaction with date, description, amount
- Calculate totals by summing every single line item — miss none
- Cash flow = total credits minus total debits
- Savings rate = (net cash flow / total income) × 100
- Category breakdowns with subtotals that sum to the grand total

CONTEXT FROM DOCUMENTS:
{context}

QUESTION: {question}

ANSWER (list every transaction you can see across ALL sources above, then calculate):"""