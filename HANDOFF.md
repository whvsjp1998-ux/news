# AI News Workflow - 项目交接文档

> 创建日期：2026-04-24
> 最后更新：2026-04-24

---

## 1. 项目概述和目标

**项目名称**：AI News Workflow
**项目目标**：搭建一个科技/AI资讯公众号的内容生产工作流

**核心功能**：
1. 采集层：定时从 RSS 源抓取文章
2. 处理层：去重 + Embedding 向量化存入 Supabase pgvector
3. 分析层：用 AI 分析参考文章风格，生成风格模板
4. 生成层：结合风格模板 + RAG 检索，调 AI 生成初稿
5. 发布层：Dashboard，选题 → 生成 → 编辑 → 发布

**技术栈**：
- 后端：Python FastAPI
- 前端：Next.js（待实现）
- 数据库：Supabase (PostgreSQL + pgvector)
- AI 模型：Gemini API

---

## 2. 已完成的工作

### 阶段一：项目结构规划（已完成）

- [x] 规划 5 层架构：采集层、处理层、分析层、生成层、发布层
- [x] 确定技术选型（Gemini API + Supabase pgvector）
- [x] 确定 MVP 优先级：RSS采集 → 去重 → 向量存储 → RAG检索 → 基础生成

### 阶段二：基础代码框架（已完成）

- [x] 创建项目目录结构
- [x] 生成配置文件（requirements.txt, .env.example, pyproject.toml）
- [x] 设计并修复 Supabase 建表 SQL Schema
- [x] 初始化 FastAPI 后端基础代码
  - core/ 模块：配置和数据库连接
  - models/ 模块：Pydantic 数据模型
  - crawler/ 模块：RSS 采集器和调度器
  - processor/ 模块：去重和向量化
  - analyzer/ 模块：风格分析
  - generator/ 模块：RAG 检索和内容生成
  - api/ 模块：FastAPI 路由

### 阶段三：Supabase 数据库配置（已完成）

- [x] 在 Supabase 创建 7 张表（需用户手动执行 SQL）
- [x] 创建向量匹配函数 `match_article_embeddings`
- [x] 修复 RLS 策略语法错误（将 `for all` 改为分开的 select/insert/update/delete）

### 阶段四：API 和 CLI（已完成）

- [x] 实现完整的 FastAPI 路由（/api/sources/rss, /api/crawl/fetch-all 等）
- [x] 实现 CLI 命令行工具（cli.py）
- [x] 实现一键测试脚本（test_pipeline.py）

### 阶段五：环境配置（进行中）

- [x] 配置 .env 文件（Supabase URL/Key + Gemini API Key）
- [x] 测试 RSS 采集功能正常
- [ ] 安装所有 Python 依赖（部分依赖因权限问题未安装成功）

---

## 3. 当前项目目录结构

```
ai-news-workflow/
├── backend/
│   ├── __init__.py
│   ├── api/
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI 入口
│   │   └── routes.py         # 所有 API 端点
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py         # 环境配置 (Settings)
│   │   └── database.py       # Supabase 客户端
│   ├── crawler/
│   │   ├── __init__.py
│   │   ├── rss_fetcher.py    # RSS 解析 + 存储
│   │   └── scheduler.py      # APScheduler 调度器 (可选)
│   ├── processor/
│   │   ├── __init__.py
│   │   ├── deduplicator.py   # SimHash 去重
│   │   └── embedding.py      # Gemini Embedding 生成
│   ├── analyzer/
│   │   ├── __init__.py
│   │   └── style_analyzer.py # 风格分析 + Prompt 构建
│   ├── generator/
│   │   ├── __init__.py
│   │   ├── rag_retriever.py  # pgvector RAG 检索
│   │   └── content_generator.py # 内容生成
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py        # Pydantic 数据模型
│   └── services/
│       ├── __init__.py
│       ├── vector_store.py    # 向量存储服务
│       └── processing_pipeline.py # 完整处理流水线
├── frontend/                  # Next.js (待实现)
├── .env                       # 环境配置（已配置密钥）
├── .env.example              # 环境变量模板
├── requirements.txt           # Python 依赖
├── pyproject.toml           # 项目配置
├── supabase_schema.sql       # 数据库建表 SQL
├── supabase_match_function.sql # 向量匹配函数
├── cli.py                    # 命令行工具
├── test_pipeline.py          # 一键测试脚本
├── TEST_GUIDE.md            # 测试指南
└── README.md
```

---

## 4. 环境配置

### Python 版本
- Python 3.12.10

### 已安装的依赖（全局环境）

```
feedparser==6.0.12
httpx==0.28.1
supabase==2.28.3
google-generativeai==0.8.6
beautifulsoup4==4.14.3
lxml==6.1.0
tabulate==0.10.0
fastapi==0.136.1
uvicorn==0.44.0
python-dotenv==1.2.2
pydantic==2.13.1
pydantic-settings==2.13.1
aiofiles==25.1.0
```

### 待安装的依赖（因权限问题未安装）

```
apscheduler==3.11.2  # 定时任务调度（可选，不影响核心功能）
```

### .env 配置

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_KEY=<your-anon-key>
SUPABASE_SERVICE_KEY=<your-service-key>
DEEPSEEK_API_KEY=<your-deepseek-key>
CRAWLER_INTERVAL_HOURS=4
```

---

## 5. Supabase 配置情况

### 已创建的表

| 表名 | 说明 | 状态 |
|------|------|------|
| articles | 原始文章表 | ✅ 已创建 |
| article_embeddings | 向量存储表 | ✅ 已创建 |
| rss_sources | RSS 源配置表 | ✅ 已创建 |
| style_templates | 风格模板表 | ✅ 已创建 |
| topics | 选题表 | ✅ 已创建 |
| drafts | 稿件版本表 | ✅ 已创建 |
| publications | 发布记录表 | ✅ 已创建 |

### 已创建的函数

| 函数名 | 说明 | 状态 |
|------|------|------|
| match_article_embeddings | 向量相似度检索 | ✅ 已创建 |
| update_updated_at_column | 自动更新 updated_at | ✅ 已创建 |

### 已创建的索引

- `idx_articles_status` - 按状态索引
- `idx_articles_fetched_at` - 按采集时间索引
- `idx_articles_source_type` - 按来源类型索引
- `idx_embeddings_article_id` - 按文章ID索引
- `idx_embeddings_vector` - 向量索引 (ivfflat)
- `idx_topics_status` - 按状态索引
- `idx_drafts_topic_id` - 按选题ID索引
- `idx_drafts_version` - 按版本索引

---

## 6. 还没完成的部分

### 核心功能

- [ ] 实现向量存储和 RAG 检索链路（代码已写，需要完整测试）
- [ ] 完善 RAG 检索的向量匹配 RPC 函数测试
- [ ] 风格分析和内容生成测试
- [ ] 定时任务调度（需要先解决 apscheduler 安装问题）

### 前端

- [ ] Next.js Dashboard 开发
- [ ] 选题管理界面
- [ ] 编辑工作台
- [ ] 发布流程

### 扩展功能

- [ ] Newsletter 采集器
- [ ] Twitter 采集器
- [ ] 批量生成能力
- [ ] 单元测试覆盖

---

## 7. 下一步要做什么

### 立即可做

1. **验证 Supabase 连接**：在 Supabase Dashboard 确认表都已创建
2. **测试完整数据流**：
   ```bash
   cd ai-news-workflow
   python test_pipeline.py
   ```
3. **添加 RSS 源并测试采集**：
   ```bash
   python cli.py source-add --name "TechCrunch" --url "https://techcrunch.com/feed/" --category "科技"
   python cli.py fetch-all
   python cli.py stats
   ```

### 解决权限问题后

1. 以管理员身份运行命令安装 apscheduler：
   ```bash
   pip install --user apscheduler
   ```

### 后续开发

1. 测试向量存储功能（将采集的文章自动向量化）
2. 测试 RAG 检索功能
3. 实现风格分析（提供参考文章）
4. 测试内容生成
5. 开发 Next.js Dashboard

---

## 8. 注意事项和踩过的坑

### 数据库建表

1. **RLS 策略语法问题**：PostgreSQL 不支持 `for all` 语法，必须分拆为 select/insert/update/delete 四条策略
   ```sql
   # 错误
   create policy "Allow all for anon" on articles for all using (true) to anon;

   # 正确
   create policy "Allow select for anon" on articles for select using (true);
   create policy "Allow insert for anon" on articles for insert with check (true);
   create policy "Allow update for anon" on articles for update using (true);
   create policy "Allow delete for anon" on articles for delete using (true);
   ```

2. **Supabase 网络问题**：有时 Supabase SQL Editor 无法连接，稍后重试即可

### Python 环境

1. **依赖安装权限问题**：全局 pip 安装被拒绝，需要使用 `--user` 参数或以管理员身份运行
2. **多 Python 环境**：测试脚本在不同 Python 环境下路径可能不同
3. **中文编码问题**：Windows 终端默认 GBK 编码，测试脚本已改用英文输出

### API 密钥格式

1. **Supabase 密钥**：使用的是 sb_ 开头的自定义格式（可能不是标准 Supabase 格式），需要确认是否有效
2. **Gemini API Key**：需要确认是 Gemini API 格式（以 sk- 开头），且账户有可用配额

### 测试结果

已验证通过的功能：
- [x] 环境变量配置正确
- [x] RSS 采集功能正常（成功获取 TechCrunch 20 篇文章）

待验证的功能：
- [ ] Supabase 数据库读写
- [ ] Embedding 向量生成
- [ ] 向量存储
- [ ] RAG 检索
- [ ] API 服务启动

---

## 快速启动命令

```bash
# 1. 进入项目目录
cd ai-news-workflow

# 2. 运行测试
python test_pipeline.py

# 3. 添加 RSS 源
python cli.py source-add --name "36氪" --url "https://36kr.com/feed" --category "科技"

# 4. 采集所有源
python cli.py fetch-all

# 5. 查看数据统计
python cli.py stats

# 6. 启动 API 服务
uvicorn backend.api.main:app --reload
# 访问 http://localhost:8000/docs 查看 API 文档
```

---

## 联系方式

如有疑问，请检查：
1. `.env` 文件中的密钥是否正确
2. Supabase 表是否已创建
3. Python 依赖是否全部安装
