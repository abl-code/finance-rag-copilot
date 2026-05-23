"""
Finance RAG Copilot — FastAPI application entry point.

Endpoints:
  GET    /health
  POST   /upload
  POST   /chat
  GET    /documents
  DELETE /documents/{doc_id}
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import Settings, get_settings
from app.exceptions import FinanceRAGException, handle_rag_exception
from app.models import (
    ChatRequest,
    ChatResponse,
    DeleteResponse,
    DocumentInfo,
    HealthResponse,
    SourceChunk,
    UploadResponse,
)
from app.rag_service import FinanceRAGService

# ── Logging ───────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    settings.create_directories()
    logger.info("╔══════════════════════════════════════════╗")
    logger.info("║   Finance RAG Copilot — Starting up      ║")
    logger.info("╚══════════════════════════════════════════╝")
    logger.info("Environment  : %s", settings.environment)
    logger.info("Ollama URL   : %s", settings.ollama_url)
    logger.info("LLM model    : %s", settings.ollama_llm_model)
    logger.info("Embed model  : %s", settings.ollama_embed_model)
    yield
    logger.info("Finance RAG Copilot — Shut down cleanly.")


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Finance RAG Copilot",
    description=(
        "Local AI-powered financial document analysis using Ollama + ChromaDB. "
        "No cloud APIs — fully offline."
    ),
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Exception handler ─────────────────────────────────────────────────────────

@app.exception_handler(FinanceRAGException)
async def rag_exc_handler(request, exc: FinanceRAGException):
    http_exc = handle_rag_exception(exc)
    return JSONResponse(
        status_code=http_exc.status_code,
        content={"detail": http_exc.detail},
    )


# ── Dependency ────────────────────────────────────────────────────────────────

def get_rag() -> FinanceRAGService:
    return FinanceRAGService()


# ═════════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═════════════════════════════════════════════════════════════════════════════

@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check(
    settings: Settings = Depends(get_settings),
    rag: FinanceRAGService = Depends(get_rag),
):
    """Returns service status, Ollama connectivity, and index stats."""
    stats = rag.get_stats()
    return HealthResponse(
        status="healthy",
        environment=settings.environment,
        ollama_connected=stats["ollama_connected"],
        ollama_llm_model=stats["ollama_llm_model"],
        ollama_embed_model=stats["ollama_embed_model"],
        documents_indexed=stats["documents_indexed"],
        vector_store_ready=stats["vector_store_ready"],
    )


@app.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED, tags=["Documents"])
async def upload_document(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    rag: FinanceRAGService = Depends(get_rag),
):
    """Upload and index a PDF financial document."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are accepted.",
        )

    contents = await file.read()
    size = len(contents)

    if size == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.max_upload_size_mb} MB limit.",
        )

    dest = settings.upload_dir / file.filename
    try:
        dest.write_bytes(contents)
        logger.info("Saved '%s' (%d bytes)", file.filename, size)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save file: {exc}",
        )

    try:
        doc_info = rag.index_document(dest)
    except FinanceRAGException:
        raise
    except Exception as exc:
        logger.error("Unexpected indexing error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Indexing failed: {exc}",
        )

    return UploadResponse(document=doc_info)


@app.post("/chat", response_model=ChatResponse, tags=["Chat"])
async def chat(
    request: ChatRequest,
    rag: FinanceRAGService = Depends(get_rag),
):
    """Ask a natural-language question about your uploaded documents."""
    logger.info("Question: %s", request.question)
    try:
        result = rag.chat(
            question=request.question,
            conversation_id=request.conversation_id,
        )
    except FinanceRAGException:
        raise
    except Exception as exc:
        logger.error("Chat error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process question: {exc}",
        )

    return ChatResponse(
        answer=result["answer"],
        sources=result.get("sources", []),
        confidence=result.get("confidence", "medium"),
        conversation_id=result.get("conversation_id"),
    )


@app.get("/documents", response_model=list[DocumentInfo], tags=["Documents"])
async def list_documents(rag: FinanceRAGService = Depends(get_rag)):
    """Returns metadata for every indexed document."""
    return rag.list_documents()


@app.delete("/documents/{doc_id}", response_model=DeleteResponse, tags=["Documents"])
async def delete_document(
    doc_id: str,
    rag: FinanceRAGService = Depends(get_rag),
):
    """Remove a document and all its embeddings from the vector store."""
    try:
        info = rag.delete_document(doc_id)
    except FinanceRAGException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Delete failed: {exc}",
        )
    return DeleteResponse(id=info.id, filename=info.filename)