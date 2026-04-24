import asyncio
from datetime import datetime, timezone
from typing import Optional
from ..core.config import get_settings
from ..core.database import get_service_client


class TwitterFetcher:
    def __init__(self):
        self.settings = get_settings()
        self._api = None

    async def _get_api(self):
        if self._api is not None:
            return self._api
        from twscrape import API
        api = API()
        accounts = await api.pool.get_all()
        if not accounts:
            raise RuntimeError("No Twitter accounts configured. Call /api/twitter/setup first.")
        self._api = api
        return api

    async def add_account(self, username: str, password: str, email: str, email_password: str = ""):
        from twscrape import API
        api = API()
        await api.pool.add_account(username, password, email, email_password)
        await api.pool.login_all()
        self._api = api
        return True

    async def get_user_tweets(self, username: str, limit: int = 20) -> list[dict]:
        api = await self._get_api()
        user = await api.user_by_login(username)
        if not user:
            raise ValueError(f"User @{username} not found")

        tweets = []
        async for tweet in api.user_tweets(user.id, limit=limit):
            if tweet.retweetedTweet:
                continue
            full_text = tweet.rawContent or tweet.text or ""
            tweets.append({
                "title": full_text[:100] + ("…" if len(full_text) > 100 else ""),
                "url": f"https://x.com/{username}/status/{tweet.id}",
                "summary": full_text,
                "content": full_text,
                "author": f"@{username}",
                "published_at": tweet.date if isinstance(tweet.date, datetime)
                                else datetime.fromtimestamp(tweet.date, tz=timezone.utc),
                "source_name": f"X @{username}",
                "source_type": "twitter",
            })
        return tweets

    async def fetch_and_save(self, username: str, limit: int = 20) -> list[str]:
        client = get_service_client()
        tweets = await self.get_user_tweets(username, limit)
        saved_ids = []

        for tweet in tweets:
            url = tweet["url"]
            existing = client.table("articles").select("id").eq("url", url).execute()
            if existing.data:
                continue

            import hashlib
            checksum = hashlib.md5((tweet["content"] or "").encode()).hexdigest()
            published_at = tweet["published_at"]
            if isinstance(published_at, datetime):
                published_at = published_at.isoformat()

            result = client.table("articles").insert({
                "title": tweet["title"],
                "url": url,
                "content": tweet["content"],
                "summary": tweet["summary"],
                "source_type": "twitter",
                "source_name": tweet["source_name"],
                "author": tweet["author"],
                "published_at": published_at,
                "checksum": checksum,
                "metadata": {"platform": "twitter", "username": username},
                "status": "pending",
            }).execute()

            if result.data:
                saved_ids.append(result.data[0]["id"])

        return saved_ids
