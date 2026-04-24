import hashlib
from typing import Optional
from datetime import datetime, timezone
import time as time_module
import feedparser
import httpx
from bs4 import BeautifulSoup
from supabase import Client

from ..core.database import get_supabase, get_service_client
from ..models.schemas import ArticleCreate


class RssFetcher:
    def __init__(self):
        self.client: Client = get_supabase()
        self.service_client: Client = get_service_client()

    async def fetch_feed(self, url: str) -> list[dict]:
        feed = feedparser.parse(url)
        entries = []
        for entry in feed.entries:
            content = ""
            if hasattr(entry, "content"):
                content = entry.content[0].value
            elif hasattr(entry, "summary"):
                content = entry.summary

            content = self._clean_html(content)

            raw_time = entry.get("published_parsed") or entry.get("updated_parsed")
            if isinstance(raw_time, time_module.struct_time):
                published_at = datetime.fromtimestamp(
                    time_module.mktime(raw_time), tz=timezone.utc
                )
            else:
                published_at = raw_time

            entries.append({
                "title": entry.get("title", ""),
                "url": entry.get("link", entry.get("id", "")),
                "summary": entry.get("summary", ""),
                "content": content,
                "author": entry.get("author", ""),
                "published_at": published_at,
                "source_name": feed.feed.get("title", ""),
            })
        return entries

    def _clean_html(self, html_content: str) -> str:
        if not html_content:
            return ""
        soup = BeautifulSoup(html_content, "lxml")
        text = soup.get_text(separator="\n", strip=True)
        return text

    def _compute_checksum(self, content: str) -> str:
        return hashlib.md5(content.encode()).hexdigest()

    async def save_article(self, entry: dict, source_type: str = "rss") -> Optional[str]:
        url = entry.get("url", "")
        if not url:
            return None

        content = entry.get("content", "") or entry.get("summary", "")
        checksum = self._compute_checksum(content)

        existing = self.service_client.table("articles").select("id").eq("url", url).execute()
        if existing.data:
            self.service_client.table("articles").update({"status": "duplicate"}).eq("url", url).execute()
            return existing.data[0]["id"]

        article = ArticleCreate(
            title=entry.get("title", ""),
            url=url,
            content=content[:10000] if content else None,
            summary=entry.get("summary", "")[:2000] if entry.get("summary") else None,
            source_type=source_type,
            source_name=entry.get("source_name"),
            author=entry.get("author"),
            published_at=entry.get("published_at"),
            checksum=checksum,
            metadata={}
        )

        result = self.service_client.table("articles").insert(article.model_dump(mode='json')).execute()
        return result.data[0]["id"] if result.data else None

    async def fetch_and_save(self, url: str) -> list[str]:
        entries = await self.fetch_feed(url)
        saved_ids = []
        for entry in entries:
            article_id = await self.save_article(entry)
            if article_id:
                saved_ids.append(article_id)
        return saved_ids
