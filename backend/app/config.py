"""
Application configuration using Pydantic Settings.
All settings can be overridden via environment variables or .env file.
"""

from pathlib import Path
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Application settings with validation.
    Environment variables override defaults; .env file is auto-loaded.
    """

    # Application
    environment: str = "development"
    log_level: str = "INFO"

    # Ollama — local inference, no API keys
    ollama_base_url: str = "http://localhost:11434"
    ollama_llm_model: str = "llama3"
    ollama_embed_model: str = "nomic-embed-text"

    # File Upload
    upload_dir: Path = Path("uploads")
    max_upload_size_mb: int = 50

    # RAG Tuning
    chunk_size: int = 800
    chunk_overlap: int = 150
    top_k_results: int = 4

    # ChromaDB Vector Store
    chroma_persist_dir: Path = Path("data/chroma_db")
    chroma_collection_name: str = "finance_docs"

    class Config:
        env_file = ".env"
        case_sensitive = False

    def create_directories(self) -> None:
        """Ensure required directories exist at startup."""
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        self.chroma_persist_dir.mkdir(parents=True, exist_ok=True)

    @property
    def ollama_url(self) -> str:
        return self.ollama_base_url.rstrip("/")


@lru_cache()
def get_settings() -> Settings:
    """Return a cached singleton Settings instance."""
    return Settings()