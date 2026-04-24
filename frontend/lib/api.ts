import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  timeout: 120000,
})

export interface ArticleStats {
  total: number
  pending: number
  processed: number
  duplicates: number
}

export interface Article {
  id: string
  title: string
  url: string
  summary: string | null
  content: string | null
  source_type: string
  source_name: string | null
  author: string | null
  published_at: string | null
  fetched_at: string
  status: string
}

export interface RssSource {
  id: string
  name: string
  url: string
  category: string | null
  enabled: boolean
  last_fetched_at: string | null
}

export interface Topic {
  id: string
  title: string
  keywords: string[]
  target_audience: string | null
  description: string | null
  status: string
  style_template_id: string | null
  created_at: string
  updated_at: string
}

export interface Draft {
  id: string
  topic_id: string
  content: string
  version: number
  status: string
  referenced_article_ids: string[]
  generated_at: string
  edited_at: string | null
}

export const apiClient = {
  // Stats
  getStats: () => api.get<ArticleStats>('/articles/stats'),

  // Articles
  getArticles: (params?: { limit?: number; offset?: number; status?: string }) =>
    api.get<Article[]>('/articles', { params }),

  // RSS Sources
  getSources: () => api.get<RssSource[]>('/sources/rss'),
  addSource: (data: { name: string; url: string; category?: string }) =>
    api.post<RssSource>('/sources/rss', data),
  fetchAll: () => api.post('/crawl/fetch-all'),

  // Topics
  getTopics: (params?: { limit?: number; status?: string }) =>
    api.get<Topic[]>('/topics', { params }),
  createTopic: (data: {
    title: string
    keywords: string[]
    target_audience?: string
    description?: string
    style_template_id?: string
  }) => api.post<Topic>('/topics', data),

  // Generate
  generateForTopic: (topicId: string) =>
    api.post<{ draft: Draft }>(`/topics/${topicId}/generate`),
  getDrafts: (topicId: string) =>
    api.get<Draft[]>(`/topics/${topicId}/drafts`),
  quickGenerate: (data: {
    topic: string
    keywords: string[]
    target_audience?: string
  }) => api.post<{ content: string; referenced_articles: string[] }>('/generate', data),
}

export default api
