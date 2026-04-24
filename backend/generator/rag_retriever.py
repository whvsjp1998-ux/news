from supabase import Client
from typing import Optional
from ..core.database import get_service_client


class RAGRetriever:
    def __init__(self):
        self.client: Client = get_service_client()
        self.top_k: int = 5

    def retrieve(
        self,
        query: str,
        embedding: list[float],
        filters: Optional[dict] = None
    ) -> list[dict]:
        result = self.client.rpc(
            "match_article_embeddings",
            {
                "query_embedding": embedding,
                "match_threshold": 0.7,
                "match_count": self.top_k
            }
        ).execute()

        articles = []
        for item in result.data:
            article_data = self.client.table("articles").select(
                "id, title, content, summary, source_name, url"
            ).eq("id", item["article_id"]).execute()

            if article_data.data:
                articles.append({
                    "id": article_data.data[0]["id"],
                    "title": article_data.data[0]["title"],
                    "content": article_data.data[0]["content"],
                    "summary": article_data.data[0].get("summary"),
                    "source": article_data.data[0].get("source_name"),
                    "url": article_data.data[0]["url"],
                    "relevance_score": item.get("distance", 0)
                })
        return articles

    def retrieve_by_keyword(
        self,
        keyword: str,
        filters: Optional[dict] = None
    ) -> list[dict]:
        result = self.client.table("articles").select(
            "id, title, content, summary, source_name, url"
        ).or_(
            f"title.ilike.%{keyword}%,content.ilike.%{keyword}%"
        ).limit(self.top_k).execute()

        return [{
            "id": item["id"],
            "title": item["title"],
            "content": item["content"],
            "summary": item.get("summary"),
            "source": item.get("source_name"),
            "url": item["url"]
        } for item in result.data]
