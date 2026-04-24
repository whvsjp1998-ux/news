from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from ..crawler.rss_fetcher import RssFetcher
from ..analyzer.style_analyzer import StyleAnalyzer
from ..generator.content_generator import ContentGenerator
from ..core.database import get_supabase, get_service_client
from ..processor.embedding import EmbeddingGenerator
from ..services.vector_store import VectorStore
from ..services.processing_pipeline import ProcessingPipeline

router = APIRouter()
fetcher = RssFetcher()
analyzer = StyleAnalyzer()
generator = ContentGenerator()
embedding_gen = EmbeddingGenerator()
vector_store = VectorStore()
pipeline = ProcessingPipeline()


@router.get("/health")
async def health():
    return {"status": "ok"}


class RssSourceCreate(BaseModel):
    name: str
    url: str
    category: Optional[str] = None


@router.post("/sources/rss")
async def add_rss_source(source: RssSourceCreate):
    client = get_service_client()
    result = client.table("rss_sources").insert({
        "name": source.name,
        "url": source.url,
        "category": source.category
    }).execute()
    return result.data[0] if result.data else None


@router.get("/sources/rss")
async def list_rss_sources():
    client = get_supabase()
    result = client.table("rss_sources").select("*").execute()
    return result.data


@router.post("/crawl/fetch")
async def crawl_source(url: str):
    try:
        saved_ids = await fetcher.fetch_and_save(url)
        return {"fetched": len(saved_ids), "article_ids": saved_ids}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/crawl/fetch-all")
async def crawl_all_sources():
    try:
        result = await pipeline.fetch_all_sources()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/process/pending")
async def process_pending_articles(batch_size: int = 10):
    try:
        result = await vector_store.process_pending_articles(batch_size)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sync/full")
async def full_sync():
    try:
        result = await pipeline.full_sync()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class StyleAnalysisRequest(BaseModel):
    article_texts: list[str]
    name: str
    description: Optional[str] = None


@router.post("/style/analyze")
async def analyze_style(request: StyleAnalysisRequest):
    try:
        style_result = analyzer.analyze_articles(request.article_texts)
        style_prompt = analyzer.generate_style_prompt(style_result)

        client = get_service_client()
        result = client.table("style_templates").insert({
            "name": request.name,
            "description": request.description,
            "style_prompt": style_prompt
        }).execute()
        return {"id": result.data[0]["id"] if result.data else None, "prompt": style_prompt}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/style/templates")
async def list_style_templates():
    client = get_supabase()
    result = client.table("style_templates").select("*").execute()
    return result.data


@router.delete("/style/templates/{template_id}")
async def delete_style_template(template_id: str):
    client = get_service_client()
    client.table("style_templates").delete().eq("id", template_id).execute()
    return {"deleted": True}


class GenerateRequest(BaseModel):
    topic: str
    keywords: list[str]
    style_template_id: Optional[str] = None
    target_audience: Optional[str] = None


@router.post("/generate")
async def generate_content(request: GenerateRequest):
    try:
        client = get_supabase()
        style_prompt = "你是资深科技内容编辑，擅长撰写公众号科技/AI资讯文章。"

        if request.style_template_id:
            template = client.table("style_templates").select("style_prompt").eq(
                "id", request.style_template_id
            ).execute()
            if template.data:
                style_prompt = template.data[0]["style_prompt"]

        content, ref_ids = await generator.generate(
            topic=request.topic,
            keywords=request.keywords,
            style_prompt=style_prompt,
            target_audience=request.target_audience
        )
        return {"content": content, "referenced_articles": ref_ids}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/articles")
async def list_articles(limit: int = 20, offset: int = 0, status: Optional[str] = None):
    client = get_supabase()
    query = client.table("articles").select("*").order("fetched_at", desc=True).range(offset, offset + limit - 1)
    if status:
        query = query.eq("status", status)
    result = query.execute()
    return result.data


@router.get("/articles/stats")
async def get_article_stats():
    client = get_supabase()

    total = client.table("articles").select("id", count="exact").execute()
    pending = client.table("articles").select("id", count="exact").eq("status", "pending").execute()
    processed = client.table("articles").select("id", count="exact").eq("status", "processed").execute()
    duplicates = client.table("articles").select("id", count="exact").eq("status", "duplicate").execute()

    return {
        "total": total.count,
        "pending": pending.count,
        "processed": processed.count,
        "duplicates": duplicates.count
    }


class TopicCreate(BaseModel):
    title: str
    keywords: list[str]
    target_audience: Optional[str] = None
    description: Optional[str] = None
    style_template_id: Optional[str] = None


@router.post("/topics")
async def create_topic(topic: TopicCreate):
    client = get_service_client()
    result = client.table("topics").insert({
        "title": topic.title,
        "keywords": topic.keywords,
        "target_audience": topic.target_audience,
        "description": topic.description,
        "style_template_id": topic.style_template_id,
        "status": "draft"
    }).execute()
    return result.data[0] if result.data else None


@router.get("/topics")
async def list_topics(limit: int = 20, status: Optional[str] = None):
    client = get_supabase()
    query = client.table("topics").select("*").order("created_at", desc=True).limit(limit)
    if status:
        query = query.eq("status", status)
    result = query.execute()
    return result.data


@router.post("/topics/{topic_id}/generate")
async def generate_topic_content(topic_id: str):
    try:
        client = get_supabase()
        topic = client.table("topics").select("*").eq("id", topic_id).execute()
        if not topic.data:
            raise HTTPException(status_code=404, detail="Topic not found")

        topic_data = topic.data[0]
        style_prompt = "你是资深科技内容编辑，擅长撰写公众号科技/AI资讯文章。"

        if topic_data.get("style_template_id"):
            template = client.table("style_templates").select("style_prompt").eq(
                "id", topic_data["style_template_id"]
            ).execute()
            if template.data:
                style_prompt = template.data[0]["style_prompt"]

        content, ref_ids = await generator.generate(
            topic=topic_data["title"],
            keywords=topic_data.get("keywords", []),
            style_prompt=style_prompt,
            target_audience=topic_data.get("target_audience")
        )

        client.table("topics").update({"status": "draft_generated"}).eq("id", topic_id).execute()

        draft = client.table("drafts").insert({
            "topic_id": topic_id,
            "content": content,
            "referenced_article_ids": ref_ids,
            "status": "generated"
        }).execute()

        return {"draft": draft.data[0] if draft.data else None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/topics/{topic_id}/drafts")
async def list_topic_drafts(topic_id: str):
    client = get_supabase()
    result = client.table("drafts").select("*").eq("topic_id", topic_id).order("version", desc=True).execute()
    return result.data


# ── Twitter / X ──────────────────────────────────────────────

class TwitterSetupRequest(BaseModel):
    username: str
    password: str
    email: str
    email_password: str = ""

class TwitterAccountAdd(BaseModel):
    username: str   # X handle to follow, e.g. "karpathy"
    label: str = ""

@router.post("/twitter/setup")
async def setup_twitter_account(req: TwitterSetupRequest):
    """Login with your own X account so twscrape can fetch tweets."""
    try:
        from ..crawler.twitter_fetcher import TwitterFetcher
        fetcher = TwitterFetcher()
        await fetcher.add_account(req.username, req.password, req.email, req.email_password)
        return {"status": "ok", "message": f"Account @{req.username} logged in successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/twitter/accounts")
async def list_twitter_accounts():
    """List X accounts being tracked as sources."""
    client = get_supabase()
    result = client.table("rss_sources").select("*").like("url", "x://user/%").execute()
    return result.data

@router.post("/twitter/accounts")
async def add_twitter_account(req: TwitterAccountAdd):
    """Add an X account handle to track."""
    client = get_service_client()
    handle = req.username.lstrip("@")
    name = req.label or f"X @{handle}"
    existing = client.table("rss_sources").select("id").eq("url", f"x://user/{handle}").execute()
    if existing.data:
        raise HTTPException(status_code=409, detail="Account already added")
    result = client.table("rss_sources").insert({
        "name": name,
        "url": f"x://user/{handle}",
        "category": "X",
        "metadata": {"source_type": "twitter", "handle": handle},
    }).execute()
    return result.data[0] if result.data else None

@router.delete("/twitter/accounts/{source_id}")
async def remove_twitter_account(source_id: str):
    client = get_service_client()
    client.table("rss_sources").delete().eq("id", source_id).execute()
    return {"deleted": True}

@router.post("/twitter/fetch/{handle}")
async def fetch_twitter_account(handle: str, limit: int = 30):
    """Fetch latest tweets from a specific X account."""
    try:
        from ..crawler.twitter_fetcher import TwitterFetcher
        fetcher = TwitterFetcher()
        saved = await fetcher.fetch_and_save(handle.lstrip("@"), limit=limit)
        return {"saved": len(saved), "ids": saved}
    except RuntimeError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/twitter/fetch-all")
async def fetch_all_twitter_accounts():
    """Fetch tweets from all tracked X accounts."""
    client = get_supabase()
    sources = client.table("rss_sources").select("*").like("url", "x://user/%").eq("enabled", True).execute()
    if not sources.data:
        return {"saved": 0, "accounts": 0}

    from ..crawler.twitter_fetcher import TwitterFetcher
    fetcher = TwitterFetcher()
    total_saved = 0
    results = []
    for src in sources.data:
        handle = (src.get("metadata") or {}).get("handle") or src["url"].replace("x://user/", "")
        try:
            saved = await fetcher.fetch_and_save(handle, limit=20)
            total_saved += len(saved)
            results.append({"handle": handle, "saved": len(saved)})
        except Exception as e:
            results.append({"handle": handle, "error": str(e)})

    return {"total_saved": total_saved, "accounts": len(sources.data), "details": results}


# ── Daily influencer discovery ────────────────────────────────

import time as _time
from ..core.config import get_settings

_discover_cache: dict = {"ts": 0.0, "data": []}
_DISCOVER_TTL = 86400  # 24 hours


@router.get("/twitter/discover")
async def discover_twitter_accounts(force: bool = False):
    """Use DeepSeek to recommend new AI influencers to follow, cached 24h."""
    if not force and _time.time() - _discover_cache["ts"] < _DISCOVER_TTL and _discover_cache["data"]:
        return _discover_cache["data"]

    client = get_supabase()
    existing = client.table("rss_sources").select("url").like("url", "x://user/%").execute()
    existing_handles = {r["url"].replace("x://user/", "") for r in (existing.data or [])}

    articles = client.table("articles").select("title").order("fetched_at", desc=True).limit(30).execute()
    context = "\n".join(f"- {a['title']}" for a in (articles.data or []))

    from openai import OpenAI
    import json, re
    settings = get_settings()
    ai = OpenAI(api_key=settings.deepseek_api_key, base_url=settings.deepseek_base_url)

    already = ", ".join(f"@{h}" for h in existing_handles) or "（无）"
    prompt = (
        f"你是AI领域资深研究者。以下是当前热点文章标题：\n{context}\n\n"
        f"已关注账号（请勿重复推荐）：{already}\n\n"
        "请推荐10个值得关注的X（原Twitter）账号，聚焦AI/技术领域，包含学术研究者、工程师、产品经理、创始人等。"
        "返回纯JSON数组，每项字段：handle（不含@）、name（显示名）、description（中文简介20字内）、category（如：研究员/工程师/创始人/产品经理）。"
        "只返回JSON，不要其他文字。"
    )

    try:
        resp = ai.chat.completions.create(
            model=settings.chat_model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1200,
        )
        text = resp.choices[0].message.content or ""
        match = re.search(r'\[.*\]', text, re.DOTALL)
        if not match:
            return []
        recs = json.loads(match.group())
        recs = [r for r in recs if isinstance(r, dict) and r.get("handle") and r["handle"] not in existing_handles]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    _discover_cache["ts"] = _time.time()
    _discover_cache["data"] = recs
    return recs
