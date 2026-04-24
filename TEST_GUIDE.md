# 数据流测试指南

## 前置准备

### 1. 获取 Supabase API 密钥

1. 登录 [supabase.com](https://supabase.com)
2. 创建或选择项目
3. 进入 **Settings > API**
4. 复制以下信息到 `.env` 文件：
   - `SUPABASE_URL`: Project URL
   - `SUPABASE_KEY`: anon public key
   - `SUPABASE_SERVICE_KEY`: service_role key (需要勾选 Show 才会显示)

### 2. 获取 Gemini API 密钥

1. 访问 [Google AI Studio](https://aistudio.google.com/)
2. 创建 API 密钥
3. 填入 `.env` 文件的 `GEMINI_API_KEY`

### 3. 初始化 Supabase 数据库

在 Supabase Dashboard > **SQL Editor** 中依次运行：

```sql
-- 1. 先运行 supabase_schema.sql (创建表结构)
-- 2. 再运行 supabase_match_function.sql (创建向量匹配函数)
```

或者手动复制执行 `supabase_schema.sql` 和 `supabase_match_function.sql` 的内容。

### 4. 添加 RSS 源

```bash
cd ai-news-workflow
python cli.py source-add --name "TechCrunch" --url "https://techcrunch.com/feed/" --category "科技"
python cli.py source-add --name "36氪" --url "https://36kr.com/feed" --category "科技"
python cli.py source-list
```

## 运行测试

### 方式一：一键测试

```bash
cd ai-news-workflow
python test_pipeline.py
```

### 方式二：API 测试

```bash
# 启动服务
uvicorn backend.api.main:app --reload

# 新开终端测试
curl http://localhost:8000/api/health
curl http://localhost:8000/api/articles/stats
```

### 方式三：CLI 测试

```bash
# 查看数据统计
python cli.py stats

# 采集所有 RSS 源
python cli.py fetch-all

# 处理待向量化的文章
python cli.py process

# 查看文章列表
curl http://localhost:8000/api/articles?limit=10
```

## 完整数据流验证

```bash
# 1. 添加 RSS 源
python cli.py source-add --name "Hacker News" --url "https://hnrss.org/frontpage" --category "科技"

# 2. 全量同步 (采集 + 处理)
python cli.py sync

# 3. 查看统计数据
python cli.py stats

# 4. 启动 API 服务
uvicorn backend.api.main:app --reload

# 5. 在浏览器打开
# http://localhost:8000/docs
# 测试 /api/generate 端点
```

## 常见问题

### Q: Supabase 连接失败
- 检查 `.env` 文件中的 URL 和 Key 是否正确
- 确认 Service Key 有正确的权限

### Q: RSS 采集失败
- 检查 RSS URL 是否可访问
- 部分网站可能需要认证或有限流

### Q: Embedding 生成失败
- 检查 GEMINI_API_KEY 是否有效
- 检查网络是否能访问 Google API

### Q: 向量检索失败
- 确认已运行 `supabase_match_function.sql`
- 检查 `article_embeddings` 表是否有数据
