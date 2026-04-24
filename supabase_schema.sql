-- ============================================
-- AI News Workflow Database Schema
-- Supabase (PostgreSQL + pgvector)
-- ============================================

-- 启用 UUID 生成
create extension if not exists "uuid-ossp";

-- ============================================
-- 1. 原始文章表 (采集层原始数据)
-- ============================================
create table if not exists articles (
    id uuid primary key default uuid_generate_v4(),
    title varchar(500) not null,
    content text,
    summary text,
    url text unique not null,
    source_type varchar(20) not null check (source_type in ('rss', 'newsletter')),
    source_name varchar(200),
    author varchar(200),
    published_at timestamp with time zone,
    fetched_at timestamp with time zone default now(),
    status varchar(20) default 'pending' check (status in ('pending', 'processing', 'processed', 'duplicate', 'failed')),
    checksum varchar(64),
    metadata jsonb default '{}'
);

create index if not exists idx_articles_status on articles(status);
create index if not exists idx_articles_fetched_at on articles(fetched_at);
create index if not exists idx_articles_source_type on articles(source_type);

-- ============================================
-- 2. 向量化文章表 (处理层 + RAG检索)
-- ============================================
create table if not exists article_embeddings (
    id uuid primary key default uuid_generate_v4(),
    article_id uuid not null references articles(id) on delete cascade,
    content text not null,
    embedding vector(1536),
    created_at timestamp with time zone default now(),
    metadata jsonb default '{}'
);

create index if not exists idx_embeddings_article_id on article_embeddings(article_id);
create index if not exists idx_embeddings_vector on article_embeddings using ivfflat (embedding vector_cosine_ops);

-- ============================================
-- 3. RSS 源配置表
-- ============================================
create table if not exists rss_sources (
    id uuid primary key default uuid_generate_v4(),
    name varchar(200) not null,
    url text not null unique,
    category varchar(100),
    enabled boolean default true,
    last_fetched_at timestamp with time zone,
    fetch_interval_hours int default 4,
    created_at timestamp with time zone default now(),
    metadata jsonb default '{}'
);

-- ============================================
-- 4. 风格模板表 (分析层)
-- ============================================
create table if not exists style_templates (
    id uuid primary key default uuid_generate_v4(),
    name varchar(200) not null unique,
    description text,
    style_prompt text not null,
    sample_article_ids uuid[],
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now(),
    metadata jsonb default '{}'
);

-- ============================================
-- 5. 选题表
-- ============================================
create table if not exists topics (
    id uuid primary key default uuid_generate_v4(),
    title varchar(500) not null,
    keywords text[],
    target_audience text,
    description text,
    status varchar(20) default 'draft' check (status in ('draft', 'generating', 'draft_generated', 'editing', 'published', 'archived')),
    style_template_id uuid references style_templates(id),
    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now()
);

create index if not exists idx_topics_status on topics(status);

-- ============================================
-- 6. 生成稿件表
-- ============================================
create table if not exists drafts (
    id uuid primary key default uuid_generate_v4(),
    topic_id uuid not null references topics(id) on delete cascade,
    content text,
    version int default 1,
    status varchar(20) default 'generated' check (status in ('generated', 'edited', 'approved', 'published')),
    referenced_article_ids uuid[],
    generated_at timestamp with time zone default now(),
    edited_at timestamp with time zone,
    published_at timestamp with time zone,
    metadata jsonb default '{}'
);

create index if not exists idx_drafts_topic_id on drafts(topic_id);
create index if not exists idx_drafts_version on drafts(topic_id, version);

-- ============================================
-- 7. 发布记录表
-- ============================================
create table if not exists publications (
    id uuid primary key default uuid_generate_v4(),
    draft_id uuid not null references drafts(id),
    topic_id uuid not null references topics(id),
    platform varchar(50) default 'wechat',
    published_url text,
    published_at timestamp with time zone default now(),
    metadata jsonb default '{}'
);

-- ============================================
-- 辅助函数
-- ============================================

-- 自动更新 updated_at
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- 为 style_templates 和 topics 添加 updated_at 触发器
create trigger update_style_templates_updated_at
    before update on style_templates
    for each row execute function update_updated_at_column();

create trigger update_topics_updated_at
    before update on topics
    for each row execute function update_updated_at_column();

-- ============================================
-- RLS 策略 (Row Level Security)
-- 如需多用户，可启用以下策略
-- ============================================

alter table articles enable row level security;
alter table article_embeddings enable row level security;
alter table rss_sources enable row level security;
alter table style_templates enable row level security;
alter table topics enable row level security;
alter table drafts enable row level security;
alter table publications enable row level security;

-- 公开访问策略 (单人使用)
create policy "Allow all for anon" on articles for select using (true);
create policy "Allow insert for anon" on articles for insert with check (true);
create policy "Allow update for anon" on articles for update using (true);
create policy "Allow delete for anon" on articles for delete using (true);

create policy "Allow all for anon" on article_embeddings for select using (true);
create policy "Allow insert for anon" on article_embeddings for insert with check (true);
create policy "Allow update for anon" on article_embeddings for update using (true);
create policy "Allow delete for anon" on article_embeddings for delete using (true);

create policy "Allow all for anon" on rss_sources for select using (true);
create policy "Allow insert for anon" on rss_sources for insert with check (true);
create policy "Allow update for anon" on rss_sources for update using (true);
create policy "Allow delete for anon" on rss_sources for delete using (true);

create policy "Allow all for anon" on style_templates for select using (true);
create policy "Allow insert for anon" on style_templates for insert with check (true);
create policy "Allow update for anon" on style_templates for update using (true);
create policy "Allow delete for anon" on style_templates for delete using (true);

create policy "Allow all for anon" on topics for select using (true);
create policy "Allow insert for anon" on topics for insert with check (true);
create policy "Allow update for anon" on topics for update using (true);
create policy "Allow delete for anon" on topics for delete using (true);

create policy "Allow all for anon" on drafts for select using (true);
create policy "Allow insert for anon" on drafts for insert with check (true);
create policy "Allow update for anon" on drafts for update using (true);
create policy "Allow delete for anon" on drafts for delete using (true);

create policy "Allow all for anon" on publications for select using (true);
create policy "Allow insert for anon" on publications for insert with check (true);
create policy "Allow update for anon" on publications for update using (true);
create policy "Allow delete for anon" on publications for delete using (true);
