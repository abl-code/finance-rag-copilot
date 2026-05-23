"""
Pydantic v2 request/response models.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field, field_validator


# ── Requests ──────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    """Body for POST /chat."""

    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        description="Question about your financial documents",
    )
    conversation_id: Optional[str] = Field(
        None,
        description="Optional conversation ID for multi-turn memory",
    )

    @field_validator("question")
    @classmethod
    def strip_and_validate(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Question cannot be empty or whitespace only")
        return v


# ── Responses ─────────────────────────────────────────────────────────────────

class SourceChunk(BaseModel):
    """A single retrieved source chunk."""
    filename: str
    page: int | str
    snippet: str = Field(..., description="Short excerpt from the source chunk")


class ChatResponse(BaseModel):
    """Response for POST /chat."""
    answer: str
    sources: list[SourceChunk] = Field(default_factory=list)
    conversation_id: Optional[str] = None
    confidence: str = "medium"
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DocumentInfo(BaseModel):
    """Metadata about a single indexed document."""
    id: str
    filename: str
    size_bytes: int
    pages: int
    chunks: int
    uploaded_at: datetime


class UploadResponse(BaseModel):
    """Response for POST /upload."""
    document: DocumentInfo
    message: str = "File uploaded and indexed successfully"


class DeleteResponse(BaseModel):
    """Response for DELETE /documents/{id}."""
    id: str
    filename: str
    message: str = "Document deleted successfully"


class HealthResponse(BaseModel):
    """Response for GET /health."""
    status: str
    environment: str
    ollama_connected: bool
    ollama_llm_model: str
    ollama_embed_model: str
    documents_indexed: int
    vector_store_ready: bool