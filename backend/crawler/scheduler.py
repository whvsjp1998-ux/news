try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    from apscheduler.triggers.interval import IntervalTrigger
    APSCHEDULER_AVAILABLE = True
except ImportError:
    APSCHEDULER_AVAILABLE = False
    AsyncIOScheduler = object
    IntervalTrigger = object

from .rss_fetcher import RssFetcher
from ..core.database import get_supabase


class CrawlerScheduler:
    def __init__(self):
        if not APSCHEDULER_AVAILABLE:
            raise ImportError("apscheduler is required. Install with: pip install apscheduler")

        self.scheduler = AsyncIOScheduler()
        self.fetcher = RssFetcher()
        self.supabase = get_supabase()

    async def fetch_all_sources(self):
        sources = self.supabase.table("rss_sources").select("*").eq("enabled", True).execute()
        for source in sources.data:
            try:
                await self.fetcher.fetch_and_save(source["url"])
                self.supabase.table("rss_sources").update(
                    {"last_fetched_at": "now()"}
                ).eq("id", source["id"]).execute()
            except Exception as e:
                print(f"Error fetching {source['name']}: {e}")

    def start(self):
        from ..core.config import get_settings
        settings = get_settings()
        interval = settings.crawler_interval_hours

        self.scheduler.add_job(
            self.fetch_all_sources,
            trigger=IntervalTrigger(hours=interval),
            id="crawl_rss",
            name="Crawl RSS feeds",
            replace_existing=True
        )
        self.scheduler.start()
        print(f"Scheduler started, crawling every {interval} hours")

    def stop(self):
        self.scheduler.shutdown()
