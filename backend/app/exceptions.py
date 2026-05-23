"""
Custom exception hierarchy for Finance RAG Copilot.
Each exception maps to a specific HTTP status code.
"""

from fastapi import HTTPException, status


# ── Base ──────────────────────────────────────────────────────────────────────

class FinanceRAGException(Exception):
    """Base exception for the application."""


# ── Domain Exceptions ─────────────────────────────────────────────────────────

class NoDocumentsIndexedException(FinanceRAGException):
    """No documents have been uploaded/indexed yet."""

class DocumentProcessingError(FinanceRAGException):
    """PDF could not be parsed or chunked."""

class VectorStoreError(FinanceRAGException):
    """ChromaDB operation failed."""

class OllamaConnectionError(FinanceRAGException):
    """Cannot reach the local Ollama server."""

class OllamaModelNotFoundError(FinanceRAGException):
    """Requested Ollama model is not pulled."""

class DocumentNotFoundError(FinanceRAGException):
    """Requested document does not exist."""


# ── Converter ─────────────────────────────────────────────────────────────────

_ERROR_MAP: dict[type, tuple[int, str]] = {
    NoDocumentsIndexedException: (
        status.HTTP_404_NOT_FOUND,
        "No documents indexed yet. Upload a PDF first.",
    ),
    DocumentProcessingError: (
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        "Failed to process the document. Ensure it is a valid, non-encrypted PDF.",
    ),
    VectorStoreError: (
        status.HTTP_500_INTERNAL_SERVER_ERROR,
        "Vector database error. Please try again.",
    ),
    OllamaConnectionError: (
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "Cannot connect to Ollama. Is it running at http://localhost:11434?",
    ),
    OllamaModelNotFoundError: (
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "Required Ollama model not found. Run: ollama pull <model>",
    ),
    DocumentNotFoundError: (
        status.HTTP_404_NOT_FOUND,
        "Document not found.",
    ),
}


def handle_rag_exception(exc: FinanceRAGException) -> HTTPException:
    """Convert a domain exception to the appropriate FastAPI HTTPException."""
    status_code, default_detail = _ERROR_MAP.get(
        type(exc),
        (status.HTTP_500_INTERNAL_SERVER_ERROR, str(exc)),
    )
    detail = str(exc) if str(exc) else default_detail
    return HTTPException(status_code=status_code, detail=detail)