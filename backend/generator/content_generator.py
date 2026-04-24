from openai import AsyncOpenAI
from typing import Optional
from .rag_retriever import RAGRetriever
from ..processor.embedding import EmbeddingGenerator


class ContentGenerator:
    def __init__(self):
        from ..core.config import get_settings
        settings = get_settings()
        self.client = AsyncOpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )
        self.model = settings.chat_model
        self.retriever = RAGRetriever()
        self.embedding_generator = EmbeddingGenerator()

    def build_reference_context(self, articles: list[dict]) -> str:
        context = ""
        for i, article in enumerate(articles, 1):
            context += f"\n[参考{i}] {article.get('title', '')}\n"
            content = article.get('content') or article.get('summary', '')
            context += f"来源: {article.get('source', '未知')}\n"
            context += f"内容摘要: {content[:500] if content else ''}\n"
        return context

    async def generate(
        self,
        topic: str,
        keywords: list[str],
        style_prompt: str,
        target_audience: Optional[str] = None,
        reference_article_ids: Optional[list[str]] = None
    ) -> tuple[str, list]:
        # Try RAG retrieval; fall back to keyword search if no embeddings
        rag_articles = []
        try:
            query = f"{topic} {' '.join(keywords)}"
            query_embedding = await self.embedding_generator.generate(query)
            if query_embedding:
                rag_articles = self.retriever.retrieve(query, query_embedding)
        except Exception:
            pass

        if not rag_articles:
            rag_articles = self.retriever.retrieve_by_keyword(topic)

        reference_context = self.build_reference_context(rag_articles)
        referenced_ids = [a["id"] for a in rag_articles]

        audience_note = f"\n目标读者: {target_audience}" if target_audience else ""

        prompt = f"""{style_prompt}

## 选题
{topic}
关键词: {', '.join(keywords)}
{audience_note}

## 参考资料
{reference_context}

## 输出要求
请基于以上参考资料，写一篇完整的公众号文章初稿。确保：
1. 内容有深度，信息准确
2. 结构清晰，逻辑连贯
3. 适当引用参考资料中的关键信息
4. 字数1500-2500字
"""
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.choices[0].message.content, referenced_ids
