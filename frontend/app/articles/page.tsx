'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { apiClient, Article } from '@/lib/api'
import { ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react'

const STATUS_FILTERS = [
  { value: '', label: '全部' },
  { value: 'pending', label: '待处理' },
  { value: 'processed', label: '已处理' },
  { value: 'duplicate', label: '重复' },
  { value: 'failed', label: '失败' },
]

const statusStyle: Record<string, string> = {
  pending:   'bg-amber-50 text-amber-700 border-amber-200',
  processed: 'bg-green-50 text-green-700 border-green-200',
  duplicate: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  failed:    'bg-red-50 text-red-600 border-red-200',
}

const PAGE_SIZE = 20

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await apiClient.getArticles({
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
        status: status || undefined,
      })
      setArticles(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [status, page])

  function handleFilter(s: string) {
    setStatus(s)
    setPage(0)
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">文章库</h1>
        <p className="text-sm text-zinc-500 mt-0.5">共 {articles.length} 篇（当前页）</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5">
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => handleFilter(f.value)}
            className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
              status === f.value
                ? 'bg-zinc-900 text-white'
                : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(8)].map((_, i) => <div key={i} className="h-12 bg-zinc-100 rounded animate-pulse" />)}
            </div>
          ) : articles.length === 0 ? (
            <p className="text-center text-zinc-400 py-16 text-sm">暂无文章</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="text-left px-5 py-3 text-zinc-500 font-medium">标题</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium w-32">来源</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium w-28">发布时间</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium w-24">状态</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody>
                {articles.map(a => (
                  <tr key={a.id} className="border-b border-zinc-50 hover:bg-zinc-50 transition-colors">
                    <td className="px-5 py-3 max-w-0">
                      <p className="truncate font-medium text-zinc-800">{a.title}</p>
                      {a.summary && (
                        <p className="truncate text-xs text-zinc-400 mt-0.5">{a.summary}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 truncate">{a.source_name ?? '—'}</td>
                    <td className="px-4 py-3 text-zinc-500 whitespace-nowrap">
                      {a.published_at ? new Date(a.published_at).toLocaleDateString('zh-CN') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${statusStyle[a.status] ?? ''}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a href={a.url} target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-zinc-700">
                        <ExternalLink size={14} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center gap-2 justify-end">
        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>
          <ChevronLeft size={14} />
        </Button>
        <span className="text-sm text-zinc-500">第 {page + 1} 页</span>
        <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={articles.length < PAGE_SIZE}>
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  )
}
