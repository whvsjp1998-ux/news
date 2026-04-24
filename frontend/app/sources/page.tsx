'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { apiClient, RssSource } from '@/lib/api'
import { Plus, X, RefreshCw, Rss, AtSign, Loader2, ShieldCheck, UserPlus, Sparkles } from 'lucide-react'
import axios from 'axios'

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'

const RECOMMENDED_X_ACCOUNTS = [
  { handle: 'sama', label: 'Sam Altman (OpenAI CEO)', desc: 'OpenAI 动态、AI 行业观点' },
  { handle: 'karpathy', label: 'Andrej Karpathy', desc: 'AI 技术深度，LLM 教程' },
  { handle: 'ylecun', label: 'Yann LeCun (Meta AI)', desc: 'AI 研究、争议性观点' },
  { handle: 'OpenAI', label: 'OpenAI 官方', desc: 'GPT 系列产品发布' },
  { handle: 'AnthropicAI', label: 'Anthropic 官方', desc: 'Claude 系列发布' },
  { handle: 'GoogleDeepMind', label: 'Google DeepMind', desc: 'Gemini 及研究进展' },
  { handle: 'GaryMarcus', label: 'Gary Marcus', desc: 'AI 批评与反思' },
  { handle: 'emollick', label: 'Ethan Mollick', desc: 'AI 应用于教育、工作' },
]

type Tab = 'rss' | 'x'

export default function SourcesPage() {
  const [tab, setTab] = useState<Tab>('rss')

  // RSS state
  const [sources, setSources] = useState<RssSource[]>([])
  const [loadingRss, setLoadingRss] = useState(true)
  const [fetching, setFetching] = useState(false)
  const [showRssForm, setShowRssForm] = useState(false)
  const [addingRss, setAddingRss] = useState(false)
  const [rssForm, setRssForm] = useState({ name: '', url: '', category: '' })

  // X state
  const [xAccounts, setXAccounts] = useState<any[]>([])
  const [loadingX, setLoadingX] = useState(false)
  const [showSetup, setShowSetup] = useState(false)
  const [setupDone, setSetupDone] = useState(false)
  const [setupForm, setSetupForm] = useState({ username: '', password: '', email: '', email_password: '' })
  const [settingUp, setSettingUp] = useState(false)
  const [addingX, setAddingX] = useState<string | null>(null)
  const [fetchingX, setFetchingX] = useState(false)
  const [discovering, setDiscovering] = useState(false)
  const [discovered, setDiscovered] = useState<any[]>([])

  async function loadRss() {
    setLoadingRss(true)
    try {
      const res = await apiClient.getSources()
      setSources(res.data.filter((s: any) => !s.url?.startsWith('x://')))
    } finally {
      setLoadingRss(false)
    }
  }

  async function loadX() {
    setLoadingX(true)
    try {
      const res = await axios.get(`${API}/twitter/accounts`)
      setXAccounts(res.data)
    } catch {} finally {
      setLoadingX(false)
    }
  }

  useEffect(() => { loadRss() }, [])
  useEffect(() => { if (tab === 'x') loadX() }, [tab])

  async function handleAddRss(e: React.FormEvent) {
    e.preventDefault()
    setAddingRss(true)
    try {
      await apiClient.addSource({ name: rssForm.name, url: rssForm.url, category: rssForm.category || undefined })
      setRssForm({ name: '', url: '', category: '' })
      setShowRssForm(false)
      await loadRss()
    } catch (e: any) {
      alert('添加失败：' + (e?.response?.data?.detail ?? e.message))
    } finally {
      setAddingRss(false)
    }
  }

  async function handleFetchAll() {
    setFetching(true)
    try {
      await apiClient.fetchAll()
      alert('RSS 采集完成！')
    } finally {
      setFetching(false)
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault()
    setSettingUp(true)
    try {
      await axios.post(`${API}/twitter/setup`, setupForm)
      setSetupDone(true)
      setShowSetup(false)
      alert('X 账号登录成功！')
    } catch (e: any) {
      alert('登录失败：' + (e?.response?.data?.detail ?? e.message))
    } finally {
      setSettingUp(false)
    }
  }

  async function handleAddX(handle: string, label: string) {
    setAddingX(handle)
    try {
      await axios.post(`${API}/twitter/accounts`, { username: handle, label })
      await loadX()
    } catch (e: any) {
      if (e?.response?.status === 409) {
        alert(`@${handle} 已添加`)
      } else {
        alert('添加失败：' + (e?.response?.data?.detail ?? e.message))
      }
    } finally {
      setAddingX(null)
    }
  }

  async function handleRemoveX(id: string) {
    try {
      await axios.delete(`${API}/twitter/accounts/${id}`)
      await loadX()
    } catch {}
  }

  async function handleDiscover(force = false) {
    setDiscovering(true)
    try {
      const res = await axios.get(`${API}/twitter/discover${force ? '?force=true' : ''}`)
      setDiscovered(res.data)
    } catch (e: any) {
      alert('发现失败：' + (e?.response?.data?.detail ?? e.message))
    } finally {
      setDiscovering(false)
    }
  }

  async function handleFetchX() {
    setFetchingX(true)
    try {
      const res = await axios.post(`${API}/twitter/fetch-all`)
      alert(`X 采集完成，新增 ${res.data.total_saved} 条推文`)
      await loadX()
    } catch (e: any) {
      alert('采集失败：' + (e?.response?.data?.detail ?? e.message))
    } finally {
      setFetchingX(false)
    }
  }

  const trackedHandles = new Set(xAccounts.map(a => a.url?.replace('x://user/', '')))

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">内容源管理</h1>
          <p className="text-sm text-zinc-500 mt-0.5">RSS 订阅与 X (AtSign) 账号</p>
        </div>
      </div>

      {/* Tab */}
      <div className="flex rounded-lg border border-zinc-200 overflow-hidden bg-white w-fit">
        <button
          onClick={() => setTab('rss')}
          className={`flex items-center gap-2 px-5 py-2 text-sm font-medium transition-colors ${
            tab === 'rss' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'
          }`}
        >
          <Rss size={14} /> RSS 源
        </button>
        <button
          onClick={() => setTab('x')}
          className={`flex items-center gap-2 px-5 py-2 text-sm font-medium transition-colors ${
            tab === 'x' ? 'bg-zinc-900 text-white' : 'text-zinc-500 hover:bg-zinc-50'
          }`}
        >
          <AtSign size={14} /> X 账号
        </button>
      </div>

      {/* ── RSS Tab ── */}
      {tab === 'rss' && (
        <>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleFetchAll} disabled={fetching}>
              <RefreshCw size={14} className={`mr-1.5 ${fetching ? 'animate-spin' : ''}`} />
              {fetching ? '采集中…' : '全量采集'}
            </Button>
            <Button size="sm" onClick={() => setShowRssForm(v => !v)}>
              {showRssForm ? <X size={14} className="mr-1.5" /> : <Plus size={14} className="mr-1.5" />}
              {showRssForm ? '取消' : '添加源'}
            </Button>
          </div>

          {showRssForm && (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardContent className="pt-5">
                <form onSubmit={handleAddRss} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-zinc-600 block mb-1">名称 *</label>
                      <input className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="例：机器之心" value={rssForm.name}
                        onChange={e => setRssForm(f => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-600 block mb-1">分类</label>
                      <input className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="AI / 科技" value={rssForm.category}
                        onChange={e => setRssForm(f => ({ ...f, category: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-600 block mb-1">RSS URL *</label>
                    <input className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="https://example.com/feed/" value={rssForm.url}
                      onChange={e => setRssForm(f => ({ ...f, url: e.target.value }))} required />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={addingRss}>
                      {addingRss ? '添加中…' : '添加'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {loadingRss ? (
              [...Array(4)].map((_, i) => <div key={i} className="h-16 bg-zinc-100 rounded-lg animate-pulse" />)
            ) : sources.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-zinc-400 text-sm">暂无 RSS 源</CardContent></Card>
            ) : sources.map(s => (
              <Card key={s.id}>
                <CardContent className="py-3 px-5 flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${s.enabled ? 'bg-green-100 text-green-600' : 'bg-zinc-100 text-zinc-400'}`}>
                    <Rss size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{s.name}</p>
                      {s.category && <span className="text-xs bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded">{s.category}</span>}
                    </div>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">{s.url}</p>
                  </div>
                  <div className="text-xs text-zinc-400 shrink-0 text-right">
                    {s.last_fetched_at ? new Date(s.last_fetched_at).toLocaleDateString('zh-CN') : '未采集'}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* ── X Tab ── */}
      {tab === 'x' && (
        <div className="space-y-4">
          {/* Setup Banner */}
          {!setupDone && (
            <Card className="border-amber-200 bg-amber-50/40">
              <CardContent className="py-4 px-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck size={18} className="text-amber-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-amber-800">需要先绑定你的 X 账号</p>
                    <p className="text-xs text-amber-700 mt-0.5">
                      twscrape 会用你的账号凭证抓取公开推文，凭证仅存储在你自己的服务器上。
                      建议使用小号，不影响主账号使用。
                    </p>
                    <button className="text-xs text-amber-800 underline mt-1.5 font-medium"
                      onClick={() => setShowSetup(v => !v)}>
                      {showSetup ? '收起' : '点击绑定 X 账号 →'}
                    </button>
                  </div>
                </div>

                {showSetup && (
                  <form onSubmit={handleSetup} className="mt-4 space-y-3 border-t border-amber-200 pt-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-zinc-600 block mb-1">X 用户名 *</label>
                        <input className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="不含 @" value={setupForm.username}
                          onChange={e => setSetupForm(f => ({ ...f, username: e.target.value }))} required />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-600 block mb-1">X 密码 *</label>
                        <input type="password" className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={setupForm.password}
                          onChange={e => setSetupForm(f => ({ ...f, password: e.target.value }))} required />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-600 block mb-1">注册邮箱 *</label>
                        <input type="email" className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={setupForm.email}
                          onChange={e => setSetupForm(f => ({ ...f, email: e.target.value }))} required />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-zinc-600 block mb-1">邮箱密码（可选）</label>
                        <input type="password" className="w-full border border-zinc-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="用于验证码，可不填"
                          value={setupForm.email_password}
                          onChange={e => setSetupForm(f => ({ ...f, email_password: e.target.value }))} />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={settingUp}>
                        {settingUp ? <><Loader2 size={13} className="mr-1.5 animate-spin" />登录中…</> : '确认登录'}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          )}

          {/* Fetch button */}
          {xAccounts.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleFetchX} disabled={fetchingX}>
              <RefreshCw size={14} className={`mr-1.5 ${fetchingX ? 'animate-spin' : ''}`} />
              {fetchingX ? '采集中…' : `采集全部 ${xAccounts.length} 个账号`}
            </Button>
          )}

          {/* Already added */}
          {xAccounts.length > 0 && (
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wide">已添加的账号</p>
              <div className="space-y-2">
                {xAccounts.map(a => {
                  const handle = a.url?.replace('x://user/', '')
                  return (
                    <Card key={a.id}>
                      <CardContent className="py-3 px-5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                          <AtSign size={14} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">@{handle}</p>
                          <p className="text-xs text-zinc-400">{a.name}</p>
                        </div>
                        <button onClick={() => handleRemoveX(a.id)} className="text-zinc-300 hover:text-red-400 transition-colors">
                          <X size={14} />
                        </button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {/* Daily discover */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">每日 AI 大 V 发现</p>
              <div className="flex gap-2">
                {discovered.length > 0 && (
                  <button
                    onClick={() => handleDiscover(true)}
                    className="text-xs text-zinc-400 hover:text-zinc-600 flex items-center gap-1"
                    disabled={discovering}
                  >
                    <RefreshCw size={11} className={discovering ? 'animate-spin' : ''} />
                    刷新
                  </button>
                )}
                {discovered.length === 0 && (
                  <Button size="sm" variant="outline" onClick={() => handleDiscover()} disabled={discovering} className="h-7 text-xs">
                    {discovering
                      ? <><Loader2 size={12} className="mr-1.5 animate-spin" />AI 发现中…</>
                      : <><Sparkles size={12} className="mr-1.5" />一键发现大 V</>
                    }
                  </Button>
                )}
              </div>
            </div>

            {discovering && discovered.length === 0 && (
              <Card>
                <CardContent className="py-8 text-center text-zinc-400 text-sm space-y-2">
                  <Loader2 size={24} className="mx-auto animate-spin text-blue-400" />
                  <p>DeepSeek 正在分析当前热点，挖掘值得关注的 AI 大 V…</p>
                </CardContent>
              </Card>
            )}

            {discovered.length > 0 && (
              <div className="space-y-2">
                {discovered.map((acc: any) => {
                  const handle = (acc.handle || '').replace(/^@/, '')
                  const isAdded = trackedHandles.has(handle)
                  return (
                    <Card key={handle} className={`border-blue-100 bg-blue-50/20 ${isAdded ? 'opacity-60' : ''}`}>
                      <CardContent className="py-3 px-5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 text-xs font-bold">
                          {handle[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{acc.name || handle}</p>
                            <span className="text-xs text-zinc-400">@{handle}</span>
                            {acc.category && (
                              <span className="text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">{acc.category}</span>
                            )}
                          </div>
                          {acc.description && <p className="text-xs text-zinc-400 mt-0.5">{acc.description}</p>}
                        </div>
                        <Button
                          size="sm"
                          variant={isAdded ? 'outline' : 'default'}
                          disabled={isAdded || addingX === handle}
                          onClick={() => handleAddX(handle, acc.name || handle)}
                          className="shrink-0 h-8"
                        >
                          {addingX === handle
                            ? <Loader2 size={13} className="animate-spin" />
                            : isAdded ? '已添加' : <><UserPlus size={13} className="mr-1" />添加</>
                          }
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>

          {/* Recommended */}
          <div>
            <p className="text-xs font-medium text-zinc-500 mb-2 uppercase tracking-wide">推荐关注的 AI 大 V</p>
            <div className="space-y-2">
              {RECOMMENDED_X_ACCOUNTS.map(acc => {
                const isAdded = trackedHandles.has(acc.handle)
                return (
                  <Card key={acc.handle} className={isAdded ? 'opacity-60' : ''}>
                    <CardContent className="py-3 px-5 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-100 text-zinc-500 flex items-center justify-center shrink-0 text-xs font-bold">
                        {acc.handle[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm">{acc.label}</p>
                          <span className="text-xs text-zinc-400">@{acc.handle}</span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">{acc.desc}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={isAdded ? 'outline' : 'default'}
                        disabled={isAdded || addingX === acc.handle}
                        onClick={() => handleAddX(acc.handle, acc.label)}
                        className="shrink-0 h-8"
                      >
                        {addingX === acc.handle
                          ? <Loader2 size={13} className="animate-spin" />
                          : isAdded
                            ? '已添加'
                            : <><UserPlus size={13} className="mr-1" />添加</>
                        }
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
