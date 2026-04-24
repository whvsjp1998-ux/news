from supabase import Client
from typing import Optional
from ..core.database import get_service_client
from ..processor.embedding import EmbeddingGenerator, chunk_text
import asyncio


class VectorStore:
    def __init__(self):
        self.service_client: Client = get_service_client()
        self.embedding_gen = EmbeddingGenerator()

    async def process_article(self, article_id: str, content: str) -> list[str]:
        if not content or not content.strip():
            return []

        chunks = chunk_text(content, chunk_size=2000, overlap=200)
        if not chunks:
            return []

        embeddings = await self.embedding_gen.generate_batch(chunks)

        embedding_ids = []
        for chunk, embedding in zip(chunks, embeddings):
            if embedding is None:
                continue
            result = self.service_client.table("article_embeddings").insert({
                "article_id": article_id,
                "content": chunk,
                "embedding": embedding
            }).execute()
            if result.data:
                embedding_ids.append(result.data[0]["id"])

        self.service_client.table("articles").update({"status": "processed"}).eq("id", article_id).execute()
        return embedding_ids

    async def process_pending_articles(self, batch_size: int = 10) -> dict:
        result = self.service_client.table("articles").select(
            "id, title, content"
        ).eq("status", "pending").limit(batch_size).execute()

        if not result.data:
            return {"processed": 0, "failed": 0}

        processed = 0
        failed = 0

        for article in result.data:
            try:
                content = article.get("content", "") or ""
                if len(content) < 50:
                    self.service_client.table("articles").update({"status": "processed"}).eq("id", article["id"]).execute()
                    processed += 1
                    continue

                await self.process_article(article["id"], content)
                processed += 1
            except Exception as e:
                print(f"Error processing article {article['id']}: {e}")
                self.service_client.table("articles").update({"status": "failed"}).eq("id", article["id"]).execute()
                failed += 1

        return {"processed": processed, "failed": failed}

    async def delete_embeddings_for_article(self, article_id: str) -> bool:
        self.service_client.table("article_embeddings").delete().eq("article_id", article_id).execute()
        return True
