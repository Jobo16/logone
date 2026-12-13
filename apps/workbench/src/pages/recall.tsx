import { useEffect, useState, type FormEvent } from 'react'
import { visibleConversationText } from '../../../../public/display-text.js'
import { useApp } from '../app-context'
import { Button } from '../components/ui/button'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { isBrowserSource, optionSourceLabel, rankSource, sourcePlainName } from '../lib/sources'

type Evidence = {
  score?: number
  truncated?: boolean
  text?: string
  meta: { title?: string; channelId?: string; sourcePath?: string; lastActiveAt?: string; threadId?: string }
}
type RecallResult = { process_id: string; estimatedTokens: number; evidence: Evidence[]; timeZone: string; partial?: boolean }
type Activity = {
  caller: string
  created: string
  status: string
  query: string
  process: string
  payload: { evidence: Evidence[] }
}

const statusText: Record<string, string> = { committed: '已返回', prepared: '待返回', abandoned: '未完成' }

export function RecallPage() {
  const { toast, server, go, refreshServer } = useApp()
  const [query, setQuery] = useState('')
  const [keyword, setKeyword] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [source, setSource] = useState('')
  const [range, setRange] = useState('all')
  const [busy, setBusy] = useState(false)
  const [processId, setProcessId] = useState<string>()
  const [result, setResult] = useState<RecallResult | null>(null)
  const [tokens, setTokens] = useState(0)
  const [context, setContext] = useState('当前上下文将在首次召回后建立。同一上下文内会对已返回的完整片段去重。')
  const [activity, setActivity] = useState<Activity[] | null>(null)

  const sources = [...(server?.activeSources || [])].filter((row) => row.count > 0 && row.source)
    .sort((a, b) => rankSource(a.source) - rankSource(b.source) || a.source.localeCompare(b.source))

  async function loadActivity() {
    try { setActivity(await api<Activity[]>('activity')) }
    catch (error) { toast(error instanceof Error ? error.message : '无法读取取用记录') }
  }

  useEffect(() => { void loadActivity() }, [])

  function addKeywords(raw: string) {
    const parts = raw.split(/[\n,，]+/).map((item) => item.trim()).filter(Boolean)
    if (!parts.length) return
    setKeywords((prev) => {
      const next = [...prev]
      for (const part of parts) {
        if (next.includes(part)) continue
        if (next.length >= 8) { toast('最多支持 8 条补充关键词'); break }
        next.push(part)
      }
      return next
    })
    setKeyword('')
  }

  function setQuickRange(value: string) {
    setRange(value)
    if (value === 'all') { setFrom(''); setTo(''); return }
    const days = Number(value)
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - days)
    const fmt = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    setFrom(fmt(start))
    setTo(fmt(end))
  }

  async function openEvidence(meta: Evidence['meta']) {
    try {
      const title = visibleConversationText(meta.title || '')
      let match: { id: number; thread?: string } | undefined
      if (title) {
        const searched = await api<{ items: { id: number; thread?: string }[] }>(`conversations?source=${encodeURIComponent(meta.channelId || '')}&q=${encodeURIComponent(title)}&offset=0`)
        match = searched.items.find((item) => item.thread === meta.threadId) || searched.items[0]
      }
      if (!match) {
        const listed = await api<{ items: { id: number; thread?: string }[] }>(`conversations?source=${encodeURIComponent(meta.channelId || '')}&offset=0`)
        match = listed.items.find((item) => item.thread === meta.threadId)
      }
      if (!match) {
        toast('未能定位到对应会话，已在工作台搜索')
        go('workspace')
        return
      }
      sessionStorage.setItem('logone-open-conversation', String(match.id))
      go('workspace')
    } catch (error) {
      toast(error instanceof Error ? error.message : '无法打开会话')
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const pending = keyword.trim() ? [...keywords] : keywords
    if (keyword.trim()) addKeywords(keyword)
    const alternatives = keyword.trim()
      ? [...new Set([...pending, ...keyword.split(/[\n,，]+/).map((item) => item.trim()).filter(Boolean)])].slice(0, 8)
      : keywords
    setBusy(true)
    try {
      const input: Record<string, unknown> = { query, alternatives }
      if (processId) input.process_id = processId
      if (from) input.from = from
      if (to) input.to = to
      if (source) input.sources = [source]
      const response = await api<RecallResult>('recall', input)
      setProcessId(response.process_id)
      setResult(response)
      setTokens(response.estimatedTokens)
      setContext('当前上下文：' + response.process_id)
      await Promise.all([refreshServer(), loadActivity()])
    } catch (error) {
      toast(error instanceof Error ? error.message : '召回失败')
    } finally {
      setBusy(false)
    }
  }

  const used = Math.ceil(Number(tokens) || 0)
  const pct = Math.min(100, Math.round((used / 9600) * 100))

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)] gap-6 overflow-auto p-6 max-lg:grid-cols-1">
      <div>
        <h2 className="text-base font-medium">记忆召回沙盒</h2>
        <p className="mt-1 text-sm text-muted-foreground">在本机会话里检索片段，查看外部客户端会拿到的上下文。</p>
        <form id="recall-form" onSubmit={(event) => void onSubmit(event)} className="mt-4 flex flex-col gap-3">
          <label className="text-sm" htmlFor="query">主查询问题</label>
          <textarea id="query" required value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例如：我们之前确定的数据库方案是什么？" className="min-h-24 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none" />
          <label className="text-sm" htmlFor="keyword-input">补充关键词 <span className="text-muted-foreground">可选，回车添加，最多 8 条</span></label>
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((item) => (
              <span key={item} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs">
                {item}
                <button type="button" aria-label={`移除关键词 ${item}`} onClick={() => setKeywords((prev) => prev.filter((value) => value !== item))}>×</button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input id="keyword-input" value={keyword} onChange={(event) => setKeyword(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addKeywords(keyword) } }} placeholder="输入同义词或英文关键词，按回车添加…" className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm outline-none" />
            <Button type="button" variant="outline" id="keyword-add" onClick={() => addKeywords(keyword)}>添加</Button>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="快捷日期范围">
            {[['all', '全部日期'], ['7', '近 7 天'], ['30', '近 30 天']].map(([value, label]) => (
              <Button key={value} type="button" variant={range === value ? 'secondary' : 'ghost'} onClick={() => setQuickRange(value)}>{label}</Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <label>从<input id="from" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setRange('') }} className="ml-2 h-8 rounded-lg border border-input bg-background px-2" /></label>
            <label>至<input id="to" type="date" value={to} onChange={(event) => { setTo(event.target.value); setRange('') }} className="ml-2 h-8 rounded-lg border border-input bg-background px-2" /></label>
            <label>来源
              <select id="recall-source" value={source} onChange={(event) => setSource(event.target.value)} className="ml-2 h-8 rounded-lg border border-input bg-background px-2">
                <option value="">全部来源</option>
                {sources.map((row) => <option key={row.source} value={row.source}>{optionSourceLabel(row.source)}</option>)}
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <Button id="recall-submit" type="submit" disabled={busy}>{busy ? '正在同步与召回…' : '执行召回'}</Button>
            <Button id="new-context" type="button" variant="outline" onClick={() => { setProcessId(undefined); setResult(null); setTokens(0); setContext('已重置上下文，下次召回可重新取用历史片段。') }}>重置上下文</Button>
          </div>
        </form>
        <div className="mt-4 rounded-xl bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <p id="context-label" className="text-sm text-muted-foreground">{context}</p>
            <Button type="button" variant="outline" className={result?.evidence.length ? '' : 'hidden'} onClick={() => {
              if (!result?.evidence.length) return
              const text = result.evidence.map((item, index) => `[${index + 1}] ${item.meta.title} (${sourcePlainName(item.meta.channelId || '')})\n${item.text}`).join('\n\n---\n\n')
              void navigator.clipboard.writeText(text).then(() => toast('已复制全部命中片段'), () => toast('无法访问剪贴板'))
            }}>复制命中片段</Button>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Token 预算占用</span>
              <strong id="token-meter-text" className="font-medium text-foreground">{used.toLocaleString()} / 9,600 token ({pct}%)</strong>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div id="token-meter-fill" className="h-full bg-foreground" style={{ width: pct + '%' }} />
            </div>
          </div>
        </div>
        <div id="recall-results" className="mt-4 flex flex-col gap-3">
          {result && <p className="text-sm text-muted-foreground">{result.evidence.length} 个命中区域 · 约 {Math.ceil(result.estimatedTokens)} token · {result.timeZone}{result.partial ? ' · 部分来源读取失败，结果不完整' : ''}</p>}
          {result?.evidence.map((item, index) => <EvidenceCard key={index} item={item} onOpen={() => void openEvidence(item.meta)} />)}
          {result && !result.evidence.length && <div className="rounded-xl bg-card p-4 text-sm">没有新的匹配片段。可调整关键词或点击「重置上下文」。</div>}
        </div>
      </div>
      <aside aria-label="MCP 取用审计">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-medium">MCP 取用审计流</h2>
            <p className="mt-1 text-sm text-muted-foreground">本机沙盒与外部客户端的历史取用。</p>
          </div>
          <Button id="refresh-activity" type="button" variant="outline" onClick={() => void loadActivity()}>刷新</Button>
        </div>
        <div id="activity-list" className="mt-4 flex flex-col gap-3">
          {activity && !activity.length && <div className="rounded-xl bg-card p-4 text-sm text-muted-foreground">暂无取用记录。在左侧召回沙盒执行一次查询，或接入外部 MCP 客户端。</div>}
          {activity?.map((row, index) => (
            <div key={index} className="rounded-xl bg-card p-4">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{sourcePlainName(row.caller)}{isBrowserSource(row.caller) ? '' : ''}</span>
                <span>{formatDate(row.created)} · {statusText[row.status] || row.status}</span>
              </div>
              <p className="mt-2 text-sm">{row.query}</p>
              <p className="mt-1 text-xs text-muted-foreground">{row.payload.evidence.length} 个区域 · 上下文 {row.process.slice(0, 8)}…</p>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm">查看当时交付的原文快照</summary>
                <div className="mt-2 flex flex-col gap-2">
                  {row.payload.evidence.map((item, evidenceIndex) => <EvidenceCard key={evidenceIndex} item={item} onOpen={() => void openEvidence(item.meta)} />)}
                </div>
              </details>
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}

function EvidenceCard({ item, onOpen }: { item: Evidence; onOpen: () => void }) {
  return (
    <div className="evidence-card rounded-xl border-l-2 border-foreground bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span>{sourcePlainName(item.meta.channelId || '')}</span>
          {typeof item.score === 'number' && <span>相关度 {Math.round(item.score * 100)}%</span>}
          {item.truncated && <span>已截断</span>}
        </div>
        <Button type="button" variant="outline" onClick={onOpen}>在工作台打开</Button>
      </div>
      <h3 className="mt-2 text-sm font-medium">{visibleConversationText(item.meta.title) || '未命名会话'}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{item.meta.sourcePath} · {formatDate(item.meta.lastActiveAt)}</p>
      <p className="mt-2 whitespace-pre-wrap text-sm">{visibleConversationText(item.text) || '此片段仅包含环境信息，已隐藏。'}</p>
    </div>
  )
}
