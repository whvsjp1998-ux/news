-- 需要在 Supabase Dashboard > SQL Editor 中运行此函数
-- 创建向量匹配 RPC 函数 (pgvector)

create or replace function match_article_embeddings(
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  article_id uuid,
  content text,
  distance float
)
language plpgsql
as $$
begin
  return query
  select
    ae.article_id,
    ae.content,
    1 - (ae.embedding <=> query_embedding) as distance
  from article_embeddings ae
  where 1 - (ae.embedding <=> query_embedding) > match_threshold
  order by ae.embedding <=> query_embedding
  limit match_count;
end;
$$;
