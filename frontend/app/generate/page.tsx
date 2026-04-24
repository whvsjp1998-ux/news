'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { apiClient, Topic, Draft } from '@/lib/api'
import { Wand2, Copy, Check, BookOpen } from 'lucide-react'

function GenerateContent() {
  const searchParams = useSearchParams()
  const topicId = searchParams.get('topicId')

  const [topics, setTopics] = useState<Topic[]>([])
  const [selectedTopicId, setSelectedTopicId] = useState(topicId ?? '')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [content, setContent] = useState('')
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  // Quick generate form
  const [quickTopic, setQuickTopic] = useState('')
  const [quickKeywords, setQuickKeywords] = useState('')
  const [quickAudience, setQuickAudience] = useState('')
  // Which mode: 'quick' | 'topic'
  const [mode, setMode] = useState<'quick' | 'topic'>(topicId ? 'topic' : 'quick')

  async function loadTopics() {
    try {
      const res = await apiClient.getTopics({ limit: 50 })
      setTopics(res.data)
    } catch {}
  }

  async function loadDrafts(id: string) {
    try {
      const res = await apiClient.getDrafts(id)
      setDrafts(res.data)
      if (res.data.length > 0) setContent(res.data[0].content)
    } catch {}
  }

  useEffect(() => { loadTopics() }, [])
  useEffect(() => {
    if (selectedTopicId) loadDrafts(selectedTopicId)
    else { setDrafts([]); setContent('') }
  }, [selectedTopicId])

  async function handleGenerate() {
    if (mode === 'topic' && !selectedTopicId) {
      alert('请先选择一个选题')
      return
    }
    if (mode === 'quick' && !quickTopic.trim()) {
      alert('请输入选题标题')
      return
    }
    setGenerating(true)
    setContent('')
    try {
      if (mode === 'topic') {
        const res = await apiClient.generateForTopic(selectedTopicId)
        if (res.data.draft) {
          setContent(res.data.draft.content)
          loadDrafts(selectedTopicId)
        }
      } else {
        const res = await apiClient.quickGenerate({
          topic: quickTopic.trim(),
          keywords: quickKeywords.split(/[,，\s]+/).filter(Boolean),
          target_audience: quickAudience || undefined,
        })
        setContent(res.data.content)
      }
    } catch (e: any) {
      alert('生成失败：' + (e?.response?.data?.detail ?? e.message))
    } finally {
      setGenerating(false)
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const selectedTopic = topics.find(t => t.id === selectedTopicId)
  const canGenerate = mode === 'quick' ? quickTopic.trim().length > 0 : selectedTopicId.length > 0

  return (
    <div className="max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">创作</h1>
        <p className="text-sm text-zinc-500 mt-0.5">AI 生成公众号初稿，支持直接编辑修改</p>
      </div>

      <div className="grid grid-cols-5 gap-5">
        {/* Left: Input Panel */}
        <div className="col-span-2 space-y-4">

          {/* Mode Toggle */}
          <div className="flex rounded-lg border border-zinc-200 overflow-hidden bg-white">
            <button
              onClick={() => setMode('quick')}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                mode === 'quick' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'
              }`}
            >
              快速创作
            </button>
            <button
              onClick={() => setMode('topic')}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                mode === 'topic' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'
              }`}
            >
              从选题生成
            </button>
          </div>

          {/* Quick Mode */}
          {mode === 'quick' && (
            <Card>
              <CardContent className="pt-5 space-y-3">
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                    选题标题 <span className="text-red-400">*</span>
                  </label>
                  <input
                    className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="例：DeepSeek R2 发布，国产大模型再破纪录"
                    value={quickTopic}
                    onChange={e => setQuickTopic(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1.5">关键词</label>
                  <input
                    className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="DeepSeek, R2, 大模型, 推理（逗号分隔）"
                    value={quickKeywords}
                    onChange={e => setQuickKeywords(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1.5">目标读者</label>
                  <input
                    className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="例：AI 从业者、产品经理（可留空）"
                    value={quickAudience}
                    onChange={e => setQuickAudience(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Topic Mode */}
          {mode === 'topic' && (
            <Card>
              <CardContent className="pt-5 space-y-3">
                {topics.length === 0 ? (
                  <div className="text-center py-6 space-y-2">
                    <BookOpen size={32} className="mx-auto text-zinc-300" />
                    <p className="text-sm text-zinc-500">还没有选题</p>
                    <a href="/topics" className="text-sm text-blue-600 hover:underline block">
                      去「选题」页面新建 →
                    </a>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-medium text-zinc-600 block mb-1.5">选择选题</label>
                      <select
                        className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={selectedTopicId}
                        onChange={e => setSelectedTopicId(e.target.value)}
                      >
                        <option value="">— 请选择 —</option>
                        {topics.map(t => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                      </select>
                    </div>
                    {selectedTopic && (
                      <div className="bg-zinc-50 rounded-md p-3 space-y-1 text-xs text-zinc-500">
                        {selectedTopic.keywords?.length > 0 && (
                          <p>关键词：{selectedTopic.keywords.join('、')}</p>
                        )}
                        {selectedTopic.target_audience && (
                          <p>目标读者：{selectedTopic.target_audience}</p>
                        )}
                        {selectedTopic.description && (
                          <p>备注：{selectedTopic.description}</p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Draft History */}
          {drafts.length > 0 && (
            <Card>
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-xs text-zinc-500 uppercase tracking-wide">历史稿件</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 space-y-1">
                {drafts.map(d => (
                  <button
                    key={d.id}
                    onClick={() => setContent(d.content)}
                    className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-zinc-50 border border-zinc-100 flex justify-between items-center"
                  >
                    <span className="font-medium">版本 {d.version}</span>
                    <span className="text-zinc-400">{new Date(d.generated_at).toLocaleDateString('zh-CN')}</span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          <Button
            className="w-full h-11 text-sm"
            onClick={handleGenerate}
            disabled={generating || !canGenerate}
          >
            <Wand2 size={15} className={`mr-2 ${generating ? 'animate-pulse' : ''}`} />
            {generating ? 'AI 生成中，请稍候…' : '生成初稿'}
          </Button>

          {mode === 'quick' && (
            <p className="text-xs text-zinc-400 text-center">生成约需 15-30 秒，字数 1500-2500 字</p>
          )}
        </div>

        {/* Right: Editor */}
        <div className="col-span-3">
          <Card className="h-full">
            <CardHeader className="py-3 px-5 border-b border-zinc-100 flex flex-row items-center justify-between">
              <span className="text-sm font-semibold text-zinc-700">稿件编辑器</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-400">{content.length.toLocaleString()} 字</span>
                {content && (
                  <Button size="sm" variant="outline" onClick={handleCopy} className="h-7 text-xs">
                    {copied
                      ? <><Check size={12} className="mr-1 text-green-600" />已复制</>
                      : <><Copy size={12} className="mr-1" />复制全文</>
                    }
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {generating ? (
                <div className="flex flex-col items-center justify-center h-[580px] text-zinc-400 gap-4">
                  <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-zinc-600">DeepSeek 正在创作中…</p>
                    <p className="text-xs text-zinc-400 mt-1">正在结合最新资讯生成内容，请稍候</p>
                  </div>
                </div>
              ) : (
                <Textarea
                  className="min-h-[580px] rounded-none border-0 border-t border-zinc-100 font-mono text-sm resize-none focus-visible:ring-0 focus-visible:ring-offset-0 p-5"
                  placeholder={`点击「生成初稿」，AI 将根据你输入的选题和关键词，结合最新抓取的资讯，生成一篇完整的公众号文章。\n\n生成后可在这里直接编辑修改。`}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function GeneratePage() {
  return (
    <Suspense>
      <GenerateContent />
    </Suspense>
  )
}
