import asyncio
from datetime import datetime, timezone
from typing import Optional
from ..core.database import get_supabase, get_service_client
from ..crawler.rss_fetcher import RssFetcher
from ..processor.deduplicator import Deduplicator
from .vector_store import VectorStore


class ProcessingPipeline:
    def __init__(self):
        self.supabase = get_supabase()
        self.service_client = get_service_client()
        self.fetcher = RssFetcher()
        self.deduplicator = Deduplicator()
        self.vector_store = VectorStore()

    async def fetch_all_sources(self) -> dict:
        sources = self.supabase.table("rss_sources").select("*").eq("enabled", True).execute()
        total_saved = 0
        total_duplicates = 0

        for source in sources.data:
            try:
                existing_articles = self.service_client.table("articles").select("url").execute()
                existing_urls = {a["url"] for a in existing_articles.data}

                entries = await self.fetcher.fetch_feed(source["url"])
                for entry in entries:
                    url = entry.get("url", "")
                    if url in existing_urls:
                        total_duplicates += 1
                        continue
                    article_id = await self.fetcher.save_article(entry)
                    if article_id:
                        total_saved += 1

                self.service_client.table("rss_sources").update(
                    {"last_fetched_at": datetime.now(timezone.utc).isoformat()}
                ).eq("id", source["id"]).execute()

            except Exception as e:
                print(f"Error fetching {source['name']}: {e}")

        return {"saved": total_saved, "duplicates": total_duplicates}

    async def process_pending(self, batch_size: int = 10) -> dict:
        result = await self.vector_store.process_pending_articles(batch_size)
        return result

    async def full_sync(self) -> dict:
        fetch_result = await self.fetch_all_sources()
        process_result = await self.process_pending()

        return {
            "fetch": fetch_result,
            "process": process_result
        }
