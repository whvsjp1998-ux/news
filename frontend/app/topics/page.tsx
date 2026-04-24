'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { apiClient, Topic } from '@/lib/api'
import { Plus, Wand2, ChevronRight, X } from 'lucide-react'
import { useRouter } from 'next/navigation'

const statusStyle: Record<string, { label: string; cls: string }> = {
  draft:            { label: '草稿', cls: 'bg-zinc-100 text-zinc-600' },
  draft_generated:  { label: '已生成', cls: 'bg-blue-50 text-blue-700' },
  editing:          { label: '编辑中', cls: 'bg-amber-50 text-amber-700' },
  published:        { label: '已发布', cls: 'bg-green-50 text-green-700' },
  archived:         { label: '已归档', cls: 'bg-zinc-100 text-zinc-400' },
}

export default function TopicsPage() {
  const router = useRouter()
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', keywords: '', target_audience: '', description: '' })

  async function load() {
    setLoading(true)
    try {
      const res = await apiClient.getTopics({ limit: 50 })
      setTopics(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setCreating(true)
    try {
      await apiClient.createTopic({
        title: form.title.trim(),
        keywords: form.keywords.split(/[,，\s]+/).filter(Boolean),
        target_audience: form.target_audience || undefined,
        description: form.description || undefined,
      })
      setForm({ title: '', keywords: '', target_audience: '', description: '' })
      setShowForm(false)
      await load()
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">选题</h1>
          <p className="text-sm text-zinc-500 mt-0.5">管理内容选题，一键生成初稿</p>
        </div>
        <Button onClick={() => setShowForm(v => !v)} size="sm">
          {showForm ? <X size={14} className="mr-1.5" /> : <Plus size={14} className="mr-1.5" />}
          {showForm ? '取消' : '新建选题'}
        </Button>
      </div>

      {/* Create Form */}
      {showForm && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-blue-800">新建选题</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1">选题标题 *</label>
                <input
                  className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="例：OpenAI o3 发布，AI 推理能力迎来新突破"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1">关键词（逗号或空格分隔）</label>
                <input
                  className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  placeholder="例：OpenAI, o3, 推理, LLM"
                  value={form.keywords}
                  onChange={e => setForm(f => ({ ...f, keywords: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1">目标读者</label>
                  <input
                    className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    placeholder="例：AI 从业者、产品经理"
                    value={form.target_audience}
                    onChange={e => setForm(f => ({ ...f, target_audience: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1">备注描述</label>
                  <input
                    className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    placeholder="可选"
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={creating}>
                  {creating ? '创建中…' : '创建选题'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Topics List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-zinc-100 rounded-lg animate-pulse" />)}
        </div>
      ) : topics.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-zinc-400 text-sm">暂无选题，点击「新建选题」开始</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {topics.map(t => {
            const s = statusStyle[t.status] ?? { label: t.status, cls: 'bg-zinc-100 text-zinc-500' }
            return (
              <Card key={t.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="py-4 px-5 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      <span className="text-xs text-zinc-400">{new Date(t.created_at).toLocaleDateString('zh-CN')}</span>
                    </div>
                    <p className="font-medium text-zinc-900 truncate">{t.title}</p>
                    {t.keywords?.length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {t.keywords.slice(0, 5).map(k => (
                          <span key={k} className="text-xs bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded">{k}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push(`/generate?topicId=${t.id}`)}
                    className="shrink-0"
                  >
                    <Wand2 size={13} className="mr-1.5" />
                    生成
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
