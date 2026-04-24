import asyncio
import argparse
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
from tabulate import tabulate
from backend.core.config import get_settings
from backend.core.database import get_supabase, get_service_client
from backend.crawler.rss_fetcher import RssFetcher
from backend.services.vector_store import VectorStore
from backend.services.processing_pipeline import ProcessingPipeline
from backend.analyzer.style_analyzer import StyleAnalyzer
from backend.generator.content_generator import ContentGenerator


def print_header(text: str):
    print(f"\n{'=' * 50}")
    print(f"  {text}")
    print(f"{'=' * 50}\n")


async def cmd_add_rss(name: str, url: str, category: str = None):
    client = get_service_client()
    data = {"name": name, "url": url}
    if category:
        data["category"] = category
    result = client.table("rss_sources").insert(data).execute()
    print(f"✓ 添加 RSS 源成功: {result.data[0]['id']}")


async def cmd_list_sources():
    client = get_supabase()
    result = client.table("rss_sources").select("*").execute()
    if not result.data:
        print("暂无 RSS 源")
        return
    table_data = [[s["name"], s["url"], s.get("category", ""), "✓" if s.get("enabled") else "✗"] for s in result.data]
    print(tabulate(table_data, headers=["名称", "URL", "分类", "启用"]))


async def cmd_fetch_source(url: str):
    fetcher = RssFetcher()
    saved_ids = await fetcher.fetch_and_save(url)
    print(f"✓ 采集完成，新增 {len(saved_ids)} 篇文章")


async def cmd_fetch_all():
    pipeline = ProcessingPipeline()
    result = await pipeline.fetch_all_sources()
    print(f"✓ 采集完成: 新增 {result['saved']} 篇, 跳过 {result['duplicates']} 篇重复")


async def cmd_process_pending(batch_size: int = 10):
    vector_store = VectorStore()
    result = await vector_store.process_pending_articles(batch_size)
    print(f"✓ 处理完成: 成功 {result['processed']} 篇, 失败 {result['failed']} 篇")


async def cmd_full_sync():
    pipeline = ProcessingPipeline()
    result = await pipeline.full_sync()
    print(f"✓ 全量同步完成:")
    print(f"  - 采集: 新增 {result['fetch']['saved']} 篇, 重复 {result['fetch']['duplicates']} 篇")
    print(f"  - 处理: 成功 {result['process']['processed']} 篇, 失败 {result['process']['failed']} 篇")


async def cmd_analyze_style(article_texts: list[str], name: str, description: str = None):
    analyzer = StyleAnalyzer()
    style_result = analyzer.analyze_articles(article_texts)
    style_prompt = analyzer.generate_style_prompt(style_result)

    client = get_service_client()
    result = client.table("style_templates").insert({
        "name": name,
        "description": description,
        "style_prompt": style_prompt
    }).execute()

    print(f"✓ 风格模板创建成功: {result.data[0]['id']}")
    print(f"\n风格 Prompt 预览:\n{style_prompt[:500]}...")


async def cmd_generate(topic: str, keywords: list[str], style_template_id: str = None):
    client = get_supabase()
    style_prompt = "你是资深科技内容编辑，擅长撰写公众号科技/AI资讯文章。"

    if style_template_id:
        template = client.table("style_templates").select("style_prompt").eq("id", style_template_id).execute()
        if template.data:
            style_prompt = template.data[0]["style_prompt"]

    generator = ContentGenerator()
    content, ref_ids = await generator.generate(
        topic=topic,
        keywords=keywords,
        style_prompt=style_prompt
    )

    print(f"✓ 内容生成完成 (引用 {len(ref_ids)} 篇参考文献)")
    print(f"\n{'=' * 50}")
    print(content)
    print(f"{'=' * 50}\n")


async def cmd_stats():
    client = get_supabase()

    total = client.table("articles").select("id", count="exact").execute()
    pending = client.table("articles").select("id", count="exact").eq("status", "pending").execute()
    processed = client.table("articles").select("id", count="exact").eq("status", "processed").execute()

    print(f"\n{'📊 数据统计':=^50}")
    print(f"  文章总数:   {total.count}")
    print(f"  待处理:     {pending.count}")
    print(f"  已向量化:   {processed.count}")


def main():
    parser = argparse.ArgumentParser(description="AI News Workflow CLI")
    subparsers = parser.add_subparsers(dest="command", help="可用命令")

    source_parser = subparsers.add_parser("source-add", help="添加 RSS 源")
    source_parser.add_argument("--name", required=True)
    source_parser.add_argument("--url", required=True)
    source_parser.add_argument("--category")

    subparsers.add_parser("source-list", help="列出所有 RSS 源")

    fetch_parser = subparsers.add_parser("fetch", help="采集指定 RSS 源")
    fetch_parser.add_argument("--url", required=True)

    subparsers.add_parser("fetch-all", help="采集所有 RSS 源")

    process_parser = subparsers.add_parser("process", help="处理待向量化的文章")
    process_parser.add_argument("--batch-size", type=int, default=10)

    subparsers.add_parser("sync", help="全量同步 (采集+处理)")

    analyze_parser = subparsers.add_parser("analyze", help="分析文章风格")
    analyze_parser.add_argument("--name", required=True)
    analyze_parser.add_argument("--texts", nargs="+", required=True)
    analyze_parser.add_argument("--description")

    gen_parser = subparsers.add_parser("generate", help="生成内容")
    gen_parser.add_argument("--topic", required=True)
    gen_parser.add_argument("--keywords", nargs="+", required=True)
    gen_parser.add_argument("--style-template-id")

    subparsers.add_parser("stats", help="查看数据统计")

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        return

    if args.command == "source-add":
        asyncio.run(cmd_add_rss(args.name, args.url, args.category))
    elif args.command == "source-list":
        asyncio.run(cmd_list_sources())
    elif args.command == "fetch":
        asyncio.run(cmd_fetch_source(args.url))
    elif args.command == "fetch-all":
        asyncio.run(cmd_fetch_all())
    elif args.command == "process":
        asyncio.run(cmd_process_pending(args.batch_size))
    elif args.command == "sync":
        asyncio.run(cmd_full_sync())
    elif args.command == "analyze":
        asyncio.run(cmd_analyze_style(args.texts, args.name, args.description))
    elif args.command == "generate":
        asyncio.run(cmd_generate(args.topic, args.keywords, args.style_template_id))
    elif args.command == "stats":
        asyncio.run(cmd_stats())


if __name__ == "__main__":
    main()
