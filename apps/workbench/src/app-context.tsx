import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api } from './lib/api'
import { pageFromHash, pageTitle, type PageId, normalizePage } from './lib/pages'

export type ThemePref = 'system' | 'light' | 'dark'
const THEME_KEY = 'kb-archive-theme'
const themeLabels: Record<ThemePref, string> = { system: '系统', light: '浅色', dark: '深色' }

export type ServerState = {
  stats: { conversations: number; messages: number; recalls: number }
  activeSources: { source: string; count: number }[]
  sync: { running: boolean; lastRun?: string; changed?: number; issues?: unknown[] }
  schedule: { enabled: boolean; intervalMinutes: number; nextRun?: string }
  defaults: { id: string; path: string }[]
  mcp?: string
}

type Toast = { id: number; text: string }

type AppContextValue = {
  page: PageId
  go: (page: string, fromHistory?: boolean) => void
  title: string
  theme: ThemePref
  setTheme: (pref: ThemePref) => void
  cycleTheme: () => void
  themeLabel: string
  toast: (text: string) => void
  toasts: Toast[]
  server: ServerState | null
  today: number
  syncGeneration: number
  refreshServer: () => Promise<void>
  searchRequest: number
  requestSearch: () => void
  desktop: boolean
}

const AppContext = createContext<AppContextValue | null>(null)

function readTheme(): ThemePref {
  try {
    const value = localStorage.getItem(THEME_KEY)
    if (value === 'light' || value === 'dark' || value === 'system') return value
  } catch { /* private mode */ }
  return 'system'
}

export function effectiveTheme(pref: ThemePref) {
  if (pref === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return pref
}

export function applyTheme(pref: ThemePref) {
  const mode = effectiveTheme(pref)
  document.documentElement.classList.toggle('dark', mode === 'dark')
  document.documentElement.style.colorScheme = mode
  document.documentElement.dataset.theme = mode
}

export function AppProvider({ children }: { children: ReactNode }) {
  const desktop = useMemo(() => new URLSearchParams(location.search).get('desktop') === '1', [])
  const [page, setPage] = useState<PageId>(() => pageFromHash())
  const [theme, setThemeState] = useState<ThemePref>(() => readTheme())
  const [toasts, setToasts] = useState<Toast[]>([])
  const [server, setServer] = useState<ServerState | null>(null)
  const [today, setToday] = useState(0)
  const [syncGeneration, setSyncGeneration] = useState(0)
  const [searchRequest, setSearchRequest] = useState(0)
  const running = useRef(false)
  const toastTimer = useRef(0)

  const toast = useCallback((text: string) => {
    const id = Date.now()
    setToasts([{ id, text }])
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToasts([]), 5000)
  }, [])

  const setTheme = useCallback((pref: ThemePref) => {
    try { localStorage.setItem(THEME_KEY, pref) } catch { /* ignore */ }
    setThemeState(pref)
    applyTheme(pref)
  }, [])

  const cycleTheme = useCallback(() => {
    const order: ThemePref[] = ['system', 'light', 'dark']
    const next = order[(order.indexOf(readTheme()) + 1) % order.length]
    setTheme(next)
    toast(`外观已切换为：${themeLabels[next]}`)
  }, [setTheme, toast])

  const refreshServer = useCallback(async () => {
    const next = await api<ServerState>('state')
    if (running.current && !next.sync.running) {
      toast(`同步完成，更新 ${next.sync.changed ?? 0} 条；问题 ${next.sync.issues?.length ?? 0} 项`)
      setSyncGeneration((value) => value + 1)
    }
    running.current = !!next.sync.running
    setServer(next)
    try {
      const dashboard = await api<{ today: number }>('dashboard')
      setToday(dashboard.today)
    } catch { /* metrics are optional */ }
  }, [toast])

  const go = useCallback((next: string, fromHistory = false) => {
    const target = normalizePage(next)
    setPage(target)
    const hash = '#' + target
    if (!fromHistory && location.hash !== hash) history.pushState({ page: target }, '', hash)
    window.scrollTo(0, 0)
  }, [])

  const requestSearch = useCallback(() => {
    go('workspace')
    setSearchRequest((value) => value + 1)
  }, [go])

  useEffect(() => {
    document.documentElement.classList.toggle('desktop', desktop)
    applyTheme(theme)
  }, [desktop, theme])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { if (readTheme() === 'system') applyTheme('system') }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const onHash = () => go(pageFromHash(), true)
    window.addEventListener('hashchange', onHash)
    window.addEventListener('popstate', onHash)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('popstate', onHash)
    }
  }, [go])

  useEffect(() => {
    let stop = false
    const tick = async () => {
      try { if (!stop) await refreshServer() } catch { /* server unavailable */ }
    }
    void tick()
    const timer = window.setInterval(() => { void tick() }, 2500)
    return () => { stop = true; window.clearInterval(timer) }
  }, [refreshServer])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        requestSearch()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [requestSearch])

  const value = useMemo<AppContextValue>(() => ({
    page,
    go,
    title: pageTitle[page],
    theme,
    setTheme,
    cycleTheme,
    themeLabel: themeLabels[theme],
    toast,
    toasts,
    server,
    today,
    syncGeneration,
    refreshServer,
    searchRequest,
    requestSearch,
    desktop,
  }), [page, go, theme, setTheme, cycleTheme, toast, toasts, server, today, syncGeneration, refreshServer, searchRequest, requestSearch, desktop])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp')
  return value
}
