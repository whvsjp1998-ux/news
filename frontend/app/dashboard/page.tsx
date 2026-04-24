'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { apiClient, ArticleStats, Article, RssSource } from '@/lib/api'
import { Newspaper, Clock, CheckCircle2, Copy, Rss, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

function StatCard({ title, value, icon: Icon, color }: {
  title: string; value: number | undefined; icon: any; color: string
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500">{title}</p>
            <p className="text-3xl font-bold mt-1">{value ?? '—'}</p>
          </div>
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color}`}>
            <Icon size={22} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const statusLabel: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending:    { label: '待处理', variant: 'outline' },
  processed:  { label: '已处理', variant: 'default' },
  duplicate:  { label: '重复', variant: 'secondary' },
  failed:     { label: '失败', variant: 'destructive' },
}

export default function DashboardPage() {
  const [stats, setStats] = useState<ArticleStats>()
  const [articles, setArticles] = useState<Article[]>([])
  const [sources, setSources] = useState<RssSource[]>([])
  const [fetching, setFetching] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const [s, a, src] = await Promise.all([
        apiClient.getStats(),
        apiClient.getArticles({ limit: 8 }),
        apiClient.getSources(),
      ])
      setStats(s.data)
      setArticles(a.data)
      setSources(src.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleFetchAll() {
    setFetching(true)
    try {
      await apiClient.fetchAll()
      await load()
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">总览</h1>
          <p className="text-sm text-zinc-500 mt-0.5">内容生产工作台</p>
        </div>
        <Button onClick={handleFetchAll} disabled={fetching} size="sm">
          <RefreshCw size={14} className={fetching ? 'animate-spin mr-2' : 'mr-2'} />
          {fetching ? '采集中…' : '立即采集'}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="文章总数" value={stats?.total} icon={Newspaper} color="bg-blue-50 text-blue-600" />
        <StatCard title="待处理" value={stats?.pending} icon={Clock} color="bg-amber-50 text-amber-600" />
        <StatCard title="已处理" value={stats?.processed} icon={CheckCircle2} color="bg-green-50 text-green-600" />
        <StatCard title="重复" value={stats?.duplicates} icon={Copy} color="bg-zinc-100 text-zinc-500" />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Recent Articles */}
        <div className="col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">最新文章</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-10 bg-zinc-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : articles.length === 0 ? (
                <p className="text-sm text-zinc-400 py-4 text-center">暂无文章，点击「立即采集」获取数据</p>
              ) : (
                <div className="space-y-2">
                  {articles.map(a => {
                    const s = statusLabel[a.status] ?? { label: a.status, variant: 'outline' as const }
                    return (
                      <div key={a.id} className="flex items-start gap-3 py-2 border-b border-zinc-50 last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-zinc-800 truncate">{a.title}</p>
                          <p className="text-xs text-zinc-400 mt-0.5">{a.source_name} · {a.published_at ? new Date(a.published_at).toLocaleDateString('zh-CN') : '—'}</p>
                        </div>
                        <Badge variant={s.variant} className="text-xs shrink-0">{s.label}</Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RSS Sources */}
        <div>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Rss size={15} /> RSS 源
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {sources.map(s => (
                  <div key={s.id} className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${s.enabled ? 'bg-green-400' : 'bg-zinc-300'}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-xs text-zinc-400">{s.category ?? '未分类'}</p>
                    </div>
                  </div>
                ))}
                {sources.length === 0 && <p className="text-sm text-zinc-400">暂无 RSS 源</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
