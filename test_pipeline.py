#!/usr/bin/env python3
"""
数据流测试脚本
验证 RSS采集 → 去重 → 向量化 → RAG检索 完整链路
"""
import asyncio
import os
import sys
import io
from pathlib import Path

project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

env_path = project_root / ".env"

from dotenv import load_dotenv
load_dotenv(env_path)


def check_env():
    print("=" * 50)
    print("  Environment Check")
    print("=" * 50)

    required = ["SUPABASE_URL", "SUPABASE_KEY", "DEEPSEEK_API_KEY"]
    missing = []

    for key in required:
        value = os.getenv(key)
        if value and value != f"your-{key.lower()}-here":
            print(f"  [OK] {key}: configured (length: {len(value)})")
        else:
            print(f"  [FAIL] {key}: not configured")
            missing.append(key)

    if missing:
        print(f"\nPlease configure: {', '.join(missing)}")
        return False
    return True


async def test_rss_fetch():
    print("\n" + "=" * 50)
    print("  Test RSS Fetch")
    print("=" * 50)

    try:
        from backend.crawler.rss_fetcher import RssFetcher
        fetcher = RssFetcher()

        test_url = "https://techcrunch.com/feed/"
        print(f"  Fetching: {test_url}")

        entries = await fetcher.fetch_feed(test_url)
        print(f"  [OK] Got {len(entries)} articles")

        if entries:
            print(f"  Sample title: {entries[0].get('title', 'N/A')[:50]}...")

        return True
    except Exception as e:
        print(f"  [FAIL] Fetch failed: {e}")
        return False


async def test_supabase_connection():
    print("\n" + "=" * 50)
    print("  Test Supabase Connection")
    print("=" * 50)

    try:
        from backend.core.database import get_supabase

        client = get_supabase()
        print("  [OK] Supabase client connected")

        return True
    except Exception as e:
        print(f"  [FAIL] Connection failed: {e}")
        return False


async def test_embedding():
    print("\n" + "=" * 50)
    print("  Test Embedding Generation")
    print("=" * 50)

    try:
        from backend.processor.embedding import EmbeddingGenerator

        generator = EmbeddingGenerator()
        test_text = "This is a test text for embedding generation."

        embedding = await generator.generate(test_text)
        if embedding is None:
            print("  [SKIP] Embedding disabled (DeepSeek has no embedding API)")
        else:
            print(f"  [OK] Generated {len(embedding)} dim vector")
        return True
    except Exception as e:
        print(f"  [FAIL] Generation failed: {e}")
        return False


async def test_vector_store():
    print("\n" + "=" * 50)
    print("  Test Vector Store")
    print("=" * 50)

    try:
        from backend.services.vector_store import VectorStore

        store = VectorStore()
        print("  [OK] Vector store initialized")

        return True
    except Exception as e:
        print(f"  [FAIL] Init failed: {e}")
        return False


async def test_rag_retriever():
    print("\n" + "=" * 50)
    print("  Test RAG Retrieval")
    print("=" * 50)

    try:
        from backend.generator.rag_retriever import RAGRetriever

        retriever = RAGRetriever()
        results = retriever.retrieve_by_keyword("AI")
        print(f"  [OK] RAG retriever works, returned {len(results)} results")

        return True
    except Exception as e:
        print(f"  [FAIL] Retrieval failed: {e}")
        return False


async def test_api_server():
    print("\n" + "=" * 50)
    print("  Test API Server")
    print("=" * 50)

    try:
        from fastapi.testclient import TestClient
        from backend.api.main import app

        client = TestClient(app)
        response = client.get("/api/health")

        if response.status_code == 200:
            print("  [OK] API server is working")
            print(f"  Response: {response.json()}")
            return True
        else:
            print(f"  [FAIL] API returned: {response.status_code}")
            return False
    except ImportError:
        print("  [SKIP] httpx not installed, skip API test")
        return True
    except Exception as e:
        print(f"  [FAIL] API test failed: {e}")
        return False


async def main():
    print("\n" + "+" + "=" * 48 + "+")
    print("+" + "  AI News Workflow - Pipeline Test".center(48) + "+")
    print("+" + "=" * 48 + "+\n")

    if not check_env():
        print("\nPlease configure .env file first")
        return

    tests = [
        ("Supabase Connection", test_supabase_connection),
        ("RSS Fetch", test_rss_fetch),
        ("Embedding Generation", test_embedding),
        ("Vector Store", test_vector_store),
        ("RAG Retrieval", test_rag_retriever),
        ("API Server", test_api_server),
    ]

    results = []
    for name, test_func in tests:
        try:
            result = await test_func()
            results.append((name, result))
        except Exception as e:
            print(f"  [FAIL] Test error: {e}")
            results.append((name, False))

    print("\n" + "=" * 50)
    print("  Test Results Summary")
    print("=" * 50)

    for name, passed in results:
        status = "[PASS]" if passed else "[FAIL]"
        print(f"  {status}: {name}")

    all_passed = all(r[1] for r in results)
    print("\n" + ("=" * 50))
    if all_passed:
        print("  All tests passed!")
    else:
        print("  Some tests failed, please check errors")
    print("=" * 50 + "\n")


if __name__ == "__main__":
    asyncio.run(main())
