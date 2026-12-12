import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDownIcon, ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react'
import { visibleConversationText } from '../../../../public/display-text.js'
import { useApp } from '../app-context'
import { Markdown } from '../components/markdown'
import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { ScrollArea } from '../components/ui/scroll-area'
import { api } from '../lib/api'
import { formatClock, formatDate, highlightMatches, recordDay } from '../lib/format'
import { browserNames, isBrowserSource, optionSourceLabel, rankSource, sourcePlainName } from '../lib/sources'
import {
  conversationView,
  downloadFile,
  formatConversationMarkdown,
  formatPromptContext,
  prepareDisplayTurns,
  safeFileName,
  type ConversationView,
  type Turn,
  type TurnImage,
} from '../lib/turns'

type Scope = { hall: string; source: string; project: string }
type ProjectNode = { key: string; label: string; count: number }
type SourceNode = { id: string; count: number; projects?: ProjectNode[] }
type Hall = { id: string; label: string; count: number; sources?: SourceNode[] }
type Tree = { total: number; halls: Hall[] }
type ListItem = { id: number; source: string; title?: string; updated?: string; preview?: string }

const emptyScope: Scope = { hall: 'all', source: '', project: '' }

function defaultScope(tree: Tree): Scope {
  const local = tree.halls?.find((hall) => hall.id === 'local')
  const workbuddy = local?.sources?.find((source) => source.id === 'workbuddy' && source.count > 0)
  if (workbuddy) return { hall: 'local', source: 'workbuddy', project: '' }
  if (local?.count) return { hall: 'local', source: '', project: '' }
  return { ...emptyScope }
}

function fallbackTree(active: { source: string; count: number }[] = [], total = 0): Tree {
  const rows = active.filter((row) => row?.count > 0 && row.source)
  const sum = rows.reduce((count, row) => count + Number(row.count), 0)
  const allCount = total > 0 ? total : sum
  const halls: Hall[] = [{ id: 'all', label: '全部资料', count: allCount, sources: [] }]
  const local = rows.filter((row) => !isBrowserSource(row.source))
  const web = rows.filter((row) => isBrowserSource(row.source))
  if (local.length) {
    halls.push({
      id: 'local',
      label: '本机 Agent',
      count: local.reduce((count, row) => count + Number(row.count), 0),
      sources: local.map((row) => ({ id: row.source, count: Number(row.count), projects: [] })),
    })
  }
  const webSources = Object.keys(browserNames).map((key) => {
    const id = 'browser-' + key
    const row = web.find((item) => item.source === id)
    return { id, count: row ? Number(row.count) : 0, projects: [] as ProjectNode[] }
  })
  halls.push({ id: 'web', label: '网页 AI', count: webSources.reduce((count, row) => count + row.count, 0), sources: webSources })
  return { total: allCount, halls }
}

function queryString(scope: Scope, query: string, offset: number) {
  const params = new URLSearchParams()
  params.set('q', query)
  params.set('offset', String(offset))
  if (scope.project && scope.source) {
    params.set('source', scope.source)
    params.set('project', scope.project)
  } else if (scope.source) params.set('source', scope.source)
  else if (scope.hall && scope.hall !== 'all') params.set('hall', scope.hall)
  return params.toString()
}

export function Workspace({ onOpenPipeline }: { onOpenPipeline: () => void }) {
  const { server, toast, page, searchRequest, syncGeneration } = useApp()
  const [tree, setTree] = useState<Tree | null>(null)
  const [scope, setScope] = useState<Scope>(emptyScope)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['local']))
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [items, setItems] = useState<ListItem[]>([])
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [current, setCurrent] = useState<ConversationView | null>(null)
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null)
  const [previewError, setPreviewError] = useState(false)
  const [activeQuestion, setActiveQuestion] = useState(0)
  const ready = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancel = false
    ;(async () => {
      let next: Tree
      try { next = await api<Tree>('library-tree') }
      catch { next = fallbackTree(server?.activeSources, server?.stats.conversations) }
      if (cancel) return
      setTree(next)
      if (!ready.current) {
        ready.current = true
        const initial = defaultScope(next)
        if (initial.hall && initial.hall !== 'all') setExpanded((prev) => new Set(prev).add(initial.hall))
        setScope(initial)
      }
    })()
    return () => { cancel = true }
  }, [server?.stats.conversations, syncGeneration])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOffset(0)
      setQuery(input)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [input])

  useEffect(() => {
    if (!ready.current) return
    let cancel = false
    ;(async () => {
      try {
        const data = await api<{ items: ListItem[]; total: number }>('conversations?' + queryString(scope, query, offset))
        if (cancel) return
        setTotal(data.total)
        setItems((prev) => offset === 0 ? data.items : [...prev, ...data.items])
      } catch (error) {
        if (!cancel) toast(error instanceof Error ? error.message : '无法读取会话')
      }
    })()
    return () => { cancel = true }
  }, [scope, query, offset, syncGeneration, toast])

  useEffect(() => {
    if (!items.length || offset !== 0) return
    if (query.trim()) { void openConversation(items[0].id); return }
    if (selected == null) void openConversation(items[0].id)
    // openConversation is stable enough for the first page of results
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, query, offset])

  useEffect(() => {
    if (!searchRequest) return
    searchRef.current?.focus()
  }, [searchRequest])

  useEffect(() => {
    const pending = sessionStorage.getItem('logone-open-conversation')
    if (!pending) return
    sessionStorage.removeItem('logone-open-conversation')
    void openConversation(Number(pending))
  }, [page])

  useEffect(() => {
    const root = listRef.current
    const detail = detailRef.current
    if (root) highlightMatches(root, query)
    if (detail) highlightMatches(detail, query)
  }, [items, current, query])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (page !== 'workspace') return
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      const cards = [...document.querySelectorAll<HTMLButtonElement>('#conversation-list .conversation')]
      if (!cards.length) return
      event.preventDefault()
      const index = cards.findIndex((card) => card.dataset.id === String(selected))
      const nextIndex = event.key === 'ArrowDown'
        ? (index < cards.length - 1 ? index + 1 : 0)
        : (index > 0 ? index - 1 : cards.length - 1)
      const next = cards[nextIndex]
      if (!next?.dataset.id) return
      next.scrollIntoView({ block: 'nearest' })
      void openConversation(Number(next.dataset.id))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  async function openConversation(id: number) {
    try {
      const raw = await api<ConversationView>(`conversations/${id}`)
      setSelected(id)
      setCurrent(conversationView(raw))
      setActiveQuestion(0)
      detailRef.current?.scrollTo(0, 0)
    } catch (error) {
      toast(error instanceof Error ? error.message : '无法打开会话')
    }
  }

  const turns = useMemo(() => current ? prepareDisplayTurns(current) : [], [current])
  const questions = turns.filter((turn) => turn.role === 'user')
  const sources = useMemo(() => {
    const rows = (server?.activeSources || []).filter((row) => row?.count > 0 && row.source)
    return [...rows].sort((a, b) => rankSource(a.source) - rankSource(b.source) || a.source.localeCompare(b.source))
  }, [server?.activeSources])

  function applyScope(next: Scope) {
    setOffset(0)
    setScope({
      hall: next.hall || '',
      source: next.source || '',
      project: next.project && next.source ? next.project : '',
    })
  }

  function toggleBranch(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  useEffect(() => {
    const pane = detailRef.current
    if (!pane) return
    const onScroll = () => {
      const line = pane.getBoundingClientRect().top + 48
      let currentIndex = 0
      questions.forEach((turn, index) => {
        const node = pane.querySelector(`[data-minimap-id="${turn.recordIndex}"]`)
        if (node && node.getBoundingClientRect().top <= line) currentIndex = index
      })
      setActiveQuestion(currentIndex)
    }
    pane.addEventListener('scroll', onScroll, { passive: true })
    return () => pane.removeEventListener('scroll', onScroll)
  }, [questions])

  function jumpToQuestion(turn: Turn) {
    const pane = detailRef.current
    const target = pane?.querySelector<HTMLElement>(`[data-minimap-id="${turn.recordIndex}"]`)
    if (!pane || !target) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const top = target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 16
    pane.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
    setActiveQuestion(questions.indexOf(turn))
  }

  async function copyText(text: string, ok: string) {
    try { await navigator.clipboard.writeText(text); toast(ok) }
    catch { toast('无法访问剪贴板') }
  }

  const crumbs = useMemo(() => {
    const list: { label: string; scope: Scope }[] = [{ label: '资料库', scope: emptyScope }]
    if (scope.hall && scope.hall !== 'all') {
      const hall = tree?.halls?.find((item) => item.id === scope.hall)
      list.push({ label: hall?.label || scope.hall, scope: { hall: scope.hall, source: '', project: '' } })
    }
    if (scope.source) {
      list.push({ label: sourcePlainName(scope.source), scope: { hall: scope.hall || 'all', source: scope.source, project: '' } })
    }
    if (scope.project && scope.source) {
      const source = tree?.halls?.flatMap((hall) => hall.sources || []).find((item) => item.id === scope.source)
      const project = source?.projects?.find((item) => item.key === scope.project)
      list.push({ label: project?.label || scope.project, scope })
    }
    return list
  }, [scope, tree])

  let previousDay = ''
  const listBody = items.length ? items.map((item) => {
    const day = item.updated ? recordDay(item.updated) : '未知日期'
    const heading = day === previousDay ? null : <p key={'d' + day + item.id} className="date-group px-2 pb-1 pt-3 text-xs text-muted-foreground">{day}</p>
    previousDay = day
    const active = selected === item.id
    return (
      <div key={item.id}>
        {heading}
        <button
          type="button"
          data-id={item.id}
          className={`conversation w-full rounded-lg px-2.5 py-2 text-left ${active ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'}`}
          onClick={() => void openConversation(item.id)}
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm">{visibleConversationText(item.title) || '未命名会话'}</span>
            <time className="shrink-0 text-xs text-muted-foreground">{formatClock(item.updated)}</time>
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {visibleConversationText(item.preview || '').replace(/\s+/g, ' ').trim() || '暂无正文摘要'}
          </span>
          <span className="conv-source-tag mt-1 block text-[11px] text-muted-foreground">{sourcePlainName(item.source)}</span>
        </button>
      </div>
    )
  }) : <p className="px-2 py-6 text-sm text-muted-foreground">没有匹配的会话。可在数据管道中开启来源目录。</p>

  const listPane = (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex flex-col gap-2 px-3 pb-2 pt-3">
        <nav id="library-breadcrumb" aria-label="当前位置" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label + index} className="flex items-center gap-1">
              {index > 0 && <span>/</span>}
              <button
                type="button"
                className={index === crumbs.length - 1 ? 'text-foreground' : 'hover:text-foreground'}
                onClick={() => { if (index < crumbs.length - 1) applyScope(crumb.scope) }}
              >
                {crumb.label}
              </button>
            </span>
          ))}
        </nav>
        <div className="flex h-8 items-center gap-2 rounded-lg border border-input bg-background px-2">
          <SearchIcon className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
          <input
            id="search"
            ref={searchRef}
            aria-label="搜索会话"
            placeholder="搜索标题、正文或代码…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {input && (
            <button id="search-clear" type="button" aria-label="清空搜索" onClick={() => { setInput(''); searchRef.current?.focus() }}>
              <XIcon className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <select
            id="source-filter"
            aria-label="筛选来源"
            className="h-7 max-w-[11rem] rounded-md bg-transparent text-xs text-muted-foreground outline-none"
            value={sources.some((row) => row.source === scope.source) ? scope.source : ''}
            onChange={(event) => {
              const value = event.target.value
              if (value) applyScope({ hall: isBrowserSource(value) ? 'web' : 'local', source: value, project: '' })
              else applyScope(emptyScope)
            }}
          >
            <option value="">全部来源</option>
            {sources.map((row) => <option key={row.source} value={row.source}>{optionSourceLabel(row.source)}</option>)}
          </select>
          <small id="result-count" className="text-xs text-muted-foreground">{total} 条</small>
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div id="conversation-list" ref={listRef} className="flex flex-col gap-0.5 px-2 pb-3">
          {listBody}
          <button id="more" type="button" className="mt-2 text-sm text-muted-foreground" hidden={offset + items.length >= total} onClick={() => setOffset((value) => value + 200)}>
            加载更多
          </button>
        </div>
      </ScrollArea>
    </div>
  )

  const reader = (
    <article id="conversation-detail" ref={detailRef} className="detail h-full overflow-y-auto bg-background">
      {current ? (
        <>
          <div className="sticky top-0 z-10 flex justify-end bg-background px-3 py-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="会话操作">⋯</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => void copyText(formatPromptContext(current), 'Prompt 上下文已复制')}>复制为 Prompt 上下文</DropdownMenuItem>
                <DropdownMenuItem onClick={() => void copyText(formatConversationMarkdown(current), 'Markdown 已复制')}>复制 Markdown</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { downloadFile(formatConversationMarkdown(current), safeFileName(current.meta.title)); toast('已下载 Markdown') }}>导出 Markdown 文件</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => {
                  const path = current.meta.sourcePath || ''
                  if (!path) { toast('此会话无来源路径'); return }
                  void copyText(path, '来源路径已复制')
                }}>复制来源路径</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="detail-turns mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pb-16">
            <header>
              <h2 className="text-xl font-medium">{visibleConversationText(current.meta.title) || '未命名会话'}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {sourcePlainName(current.meta.channelId || '')} · {formatDate(current.meta.lastActiveAt)}
              </p>
            </header>
            {turns.map((turn) => (
              <section
                key={turn.recordIndex}
                className={`message ${turn.role}`}
                aria-label={turn.role === 'user' ? '用户提问' : 'AI 回复'}
                data-minimap-id={turn.role === 'user' ? String(turn.recordIndex) : undefined}
              >
                {turn.role === 'user' ? (
                  <div className="message-bubble max-w-prose rounded-lg bg-muted px-3 py-2 text-sm">
                    <TurnBody turn={turn} conversationId={selected} onImage={(image) => { setPreviewError(false); setPreview({ src: '/api/images/' + encodeURIComponent(image.id || ''), alt: image.alt || '对话图片' }) }} />
                  </div>
                ) : (
                  <div className="message-body max-w-prose text-base leading-7">
                    <TurnBody turn={turn} conversationId={selected} onImage={(image) => { setPreviewError(false); setPreview({ src: '/api/images/' + encodeURIComponent(image.id || ''), alt: image.alt || '对话图片' }) }} />
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
          <h2 className="text-xl font-medium">打开一条对话</h2>
          <p className="max-w-sm text-sm text-muted-foreground">在资料架里选来源，或按 ⌘K 搜索。<span className="mx-1">↑</span><span>↓</span> 切换会话。</p>
          <Button onClick={onOpenPipeline}>配置来源与同步</Button>
        </div>
      )}
      {preview && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-6" onClick={() => setPreview(null)}>
          <div className="max-h-full max-w-4xl" onClick={(event) => event.stopPropagation()} role="dialog" aria-label="图片预览">
            <button type="button" className="mb-2 text-sm text-background" onClick={() => setPreview(null)} aria-label="关闭图片预览">关闭</button>
            {!previewError && <img src={preview.src} alt={preview.alt} className="max-h-[80vh] max-w-full" onError={() => setPreviewError(true)} />}
            {previewError && <p className="rounded-lg bg-background px-4 py-3 text-sm">图片无法加载，缓存可能已被移除。</p>}
          </div>
        </div>
      )}
    </article>
  )

  const outline = (
    <aside className="question-outline flex h-full min-h-0 flex-col" aria-label="提问目录">
      <p className="px-3 pb-1 pt-3 text-xs text-muted-foreground">提问</p>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-0.5 px-2 pb-4">
          {questions.length === 0 && <p className="px-2 text-xs text-muted-foreground">这篇会话还没有提问。</p>}
          {questions.map((turn, index) => {
            const summary = (turn.visibleText || '发送了附件').replace(/\s+/g, ' ').trim()
            const label = summary.length > 42 ? summary.slice(0, 42) + '…' : summary
            return (
              <button
                key={turn.recordIndex}
                type="button"
                className={`rounded-lg px-2 py-1.5 text-left text-sm ${index === activeQuestion ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                onClick={() => jumpToQuestion(turn)}
              >
                <span className="mr-1 tabular-nums">{index + 1}</span>
                {label || '发送了附件'}
              </button>
            )
          })}
        </div>
      </ScrollArea>
    </aside>
  )

  return (
    <div className="grid h-full min-h-0 grid-cols-[210px_minmax(240px,320px)_minmax(0,1fr)_220px] max-xl:grid-cols-[200px_minmax(220px,300px)_minmax(0,1fr)] max-md:grid-cols-1 max-md:grid-rows-[minmax(180px,42%)_minmax(0,1fr)]">
      <div id="library-shelf" className="flex min-h-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar max-md:hidden" aria-label="资料架">
        <p className="px-3 pb-1 pt-3 text-xs text-muted-foreground">资料架</p>
        <ScrollArea className="min-h-0 flex-1">
          <div className="px-1.5 pb-4">
            <ShelfTree
              tree={tree}
              scope={scope}
              expanded={expanded}
              onToggle={toggleBranch}
              onScope={(next) => {
                if (next.hall && next.hall !== 'all') setExpanded((prev) => new Set(prev).add(next.hall))
                applyScope(next)
              }}
            />
          </div>
        </ScrollArea>
      </div>
      {listPane}
      {reader}
      <div className="hidden h-full min-h-0 border-l border-border xl:block">{outline}</div>
    </div>
  )
}

function TurnBody({
  turn,
  conversationId,
  onImage,
}: {
  turn: Turn
  conversationId: number | null
  onImage: (image: TurnImage) => void
}) {
  return (
    <>
      {turn.visibleText && <Markdown text={turn.visibleText} />}
      {turn.files.map(({ file, recordIndex, fileIndex }) => (
        <a
          key={file.path + fileIndex}
          className="mt-2 flex items-center gap-2 text-sm underline"
          href={`/api/documents/${conversationId}/${recordIndex}/${fileIndex}`}
          download={file.name}
          title={file.path}
        >
          {file.name}
          <small className="text-muted-foreground">{file.label}</small>
        </a>
      ))}
      {turn.images.map((image, index) => (
        <figure key={image.id || index} className="message-image mt-2">
          {!image.id ? (
            <span className="text-sm text-muted-foreground">{image.alt || '图片'} · {image.reason || '原图片不可用'}</span>
          ) : (
            <button type="button" aria-label={'放大查看 ' + (image.alt || '对话图片')} onClick={() => onImage(image)}>
              <img src={'/api/images/' + encodeURIComponent(image.id)} alt={image.alt || '对话图片'} className="max-h-64 rounded-lg" />
            </button>
          )}
        </figure>
      ))}
    </>
  )
}

export function ShelfTree({
  tree,
  scope,
  expanded,
  onToggle,
  onScope,
}: {
  tree: Tree | null
  scope: Scope
  expanded: Set<string>
  onToggle: (id: string) => void
  onScope: (scope: Scope) => void
}) {
  if (!tree) return <p className="px-2 text-xs text-muted-foreground">正在读取资料架…</p>
  const all = tree.halls?.find((hall) => hall.id === 'all')
  const allActive = !scope.source && !scope.project && (!scope.hall || scope.hall === 'all')
  return (
    <div className="flex flex-col gap-0.5" aria-label="资料架">
      <ShelfRow label={all?.label || '全部资料'} count={all?.count ?? tree.total ?? 0} active={allActive} depth={0} onClick={() => onScope(emptyScope)} />
      {(tree.halls || []).filter((hall) => hall.id !== 'all').map((hall) => {
        const open = expanded.has(hall.id)
        return (
          <div key={hall.id}>
            <ShelfRow
              label={hall.label}
              count={hall.count}
              active={scope.hall === hall.id && !scope.source && !scope.project}
              depth={0}
              open={open}
              onToggle={() => onToggle(hall.id)}
              onClick={() => onScope({ hall: hall.id, source: '', project: '' })}
            />
            {open && (hall.sources || []).map((source) => {
              const branch = hall.id + '/' + source.id
              const hasProjects = !!source.projects?.length
              const sourceOpen = expanded.has(branch)
              return (
                <div key={source.id}>
                  <ShelfRow
                    label={sourcePlainName(source.id)}
                    count={source.count}
                    active={scope.source === source.id && !scope.project}
                    depth={1}
                    open={hasProjects ? sourceOpen : undefined}
                    onToggle={hasProjects ? () => onToggle(branch) : undefined}
                    onClick={() => onScope({ hall: hall.id, source: source.id, project: '' })}
                  />
                  {hasProjects && sourceOpen && source.projects?.map((project) => (
                    <ShelfRow
                      key={project.key}
                      label={project.label || project.key}
                      count={project.count}
                      active={scope.source === source.id && scope.project === project.key}
                      depth={2}
                      onClick={() => onScope({ hall: hall.id, source: source.id, project: project.key })}
                    />
                  ))}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function ShelfRow({
  label,
  count,
  active,
  depth,
  open,
  onToggle,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  depth: number
  open?: boolean
  onToggle?: () => void
  onClick: () => void
}) {
  return (
    <div className={`flex items-start gap-0.5 ${depth === 1 ? 'pl-3' : ''} ${depth === 2 ? 'pl-6' : ''}`}>
      {onToggle ? (
        <button type="button" aria-label={open ? '收起' : '展开'} className="mt-1.5 text-muted-foreground" onClick={onToggle}>
          {open ? <ChevronDownIcon className="size-3.5" strokeWidth={1.5} /> : <ChevronRightIcon className="size-3.5" strokeWidth={1.5} />}
        </button>
      ) : <span className="w-3.5" />}
      <button
        type="button"
        onClick={onClick}
        className={`flex min-w-0 flex-1 items-start justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'hover:bg-sidebar-accent/70'}`}
      >
        <span className="line-clamp-2">{label}</span>
        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{count}</span>
      </button>
    </div>
  )
}

export type { Scope, Tree }
