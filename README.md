# AI News Workflow

科技/AI 公众号内容生产工作流

## 技术栈

- **后端**: Python FastAPI + Supabase (pgvector)
- **前端**: Next.js (待实现)
- **AI**: Gemini API
- **向量**: Supabase pgvector

## 目录结构

```
ai-news-workflow/
├── backend/
│   ├── api/           # API 路由
│   ├── core/          # 核心配置 (config, database)
│   ├── crawler/        # RSS 采集模块
│   ├── processor/     # 去重 + Embedding
│   ├── analyzer/      # 风格分析
│   ├── generator/     # RAG 检索 + 生成
│   └── models/        # Pydantic 模型
├── frontend/          # Next.js 前端 (待实现)
├── supabase_schema.sql
└── requirements.txt
```

## 快速开始

### 1. 配置环境

```bash
cd ai-news-workflow
cp .env.example .env
# 编辑 .env 填入 Supabase 和 Gemini API 密钥
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 初始化 Supabase

1. 登录 [supabase.com](https://supabase.com) 创建项目
2. 在 SQL Editor 中运行 `supabase_schema.sql`
3. 运行 `supabase_match_function.sql` (创建向量匹配函数)

### 4. 启动后端

```bash
uvicorn backend.api.main:app --reload
```

API 文档: http://localhost:8000/docs

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/sources/rss` | 添加 RSS 源 |
| GET | `/api/sources/rss` | 列出所有 RSS 源 |
| POST | `/api/crawl/fetch` | 采集指定 URL |
| POST | `/api/crawl/fetch-all` | 采集所有 RSS 源 |
| POST | `/api/style/analyze` | 分析文章风格 |
| GET | `/api/style/templates` | 列出风格模板 |
| POST | `/api/generate` | 生成内容 |
| POST | `/api/topics` | 创建选题 |
| GET | `/api/topics` | 列出选题 |
| GET | `/api/articles` | 列出文章 |

## 开发计划

- [x] 第一阶段: 基础设施 + RSS 采集
- [ ] 第二阶段: 处理层完善 + RAG 能力
- [ ] 第三阶段: 风格分析 + 内容生成
- [ ] 第四阶段: Next.js Dashboard
