import asyncio
import warnings
from typing import Optional


class EmbeddingGenerator:
    """
    Embedding generator — currently a no-op placeholder.
    DeepSeek does not provide an embedding API.
    To enable vector search, set EMBEDDING_API_KEY in .env and point to a
    provider that supports /v1/embeddings (e.g. OpenAI, Zhipu AI, etc.).
    """

    def __init__(self):
        from ..core.config import get_settings
        settings = get_settings()
        self._enabled = False

        # Optional: wire up a separate embedding provider here if configured
        # e.g. EMBEDDING_API_KEY / EMBEDDING_BASE_URL in .env

    async def generate(self, text: str) -> Optional[list[float]]:
        if not self._enabled:
            return None
        raise NotImplementedError

    async def generate_batch(self, texts: list[str], max_concurrent: int = 5) -> list[Optional[list[float]]]:
        return [None] * len(texts)


def chunk_text(text: str, chunk_size: int = 2000, overlap: int = 200) -> list[str]:
    if not text:
        return []
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start += chunk_size - overlap
    return chunks
