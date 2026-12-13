import { ChartColumnIcon, LibraryIcon, RefreshCwIcon, SearchIcon, SettingsIcon, WaypointsIcon } from 'lucide-react'
import { AppProvider, useApp } from './app-context'
import { BrandMark } from './components/brand-mark'
import { Button } from './components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from './components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from './components/ui/tooltip'
import { api } from './lib/api'
import { formatDate } from './lib/format'
import type { PageId } from './lib/pages'
import { PipelinePage } from './pages/pipeline'
import { RecallPage } from './pages/recall'
import { SettingsPage } from './pages/settings'
import { StatsPage } from './pages/stats'
import { Workspace } from './pages/workspace'

const nav: { id: PageId; label: string; icon: typeof LibraryIcon }[] = [
  { id: 'workspace', label: '资料库', icon: LibraryIcon },
  { id: 'recall', label: '记忆召回', icon: SearchIcon },
  { id: 'pipeline', label: '数据管道', icon: WaypointsIcon },
  { id: 'stats', label: '统计', icon: ChartColumnIcon },
  { id: 'settings', label: '设置', icon: SettingsIcon },
]

function Shell() {
  const { page, go, title, server, today, themeLabel, cycleTheme, requestSearch, toasts, toast, refreshServer } = useApp()
  let host = '本机'
  if (server?.mcp) {
    try { host = new URL(server.mcp).host } catch { host = '本机' }
  }
  const conversations = server?.stats.conversations ?? 0
  const messages = server?.stats.messages ?? 0
  const recalls = server?.stats.recalls ?? 0

  return (
    <SidebarProvider className="h-dvh min-h-0!">
      <Sidebar collapsible="offcanvas" className="border-sidebar-border">
        <SidebarHeader className="app-sidebar px-3 py-3">
          <button type="button" className="flex items-center gap-2 text-left" onClick={() => go('workspace')} aria-label="logone 资料库">
            <BrandMark className="size-7 shrink-0 text-foreground" />
            <span>
              <strong className="block text-sm font-medium">logone</strong>
              <small className="text-xs text-muted-foreground">一库 · 本机 AI 会话</small>
            </span>
          </button>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>工作区</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {nav.map((item) => {
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton isActive={page === item.id} onClick={() => go(item.id)}>
                        <Icon strokeWidth={1.5} />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border">
          <div className="flex items-center gap-2 px-1 py-1 text-xs text-muted-foreground">
            <span className="size-1.5 shrink-0 rounded-full bg-foreground/80" />
            <span id="sync-label" className="min-w-0 flex-1 truncate">{server?.sync.running ? '同步中…' : server?.sync.lastRun ? `${formatDate(server.sync.lastRun)} 更新` : '尚未更新'}</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button id="sync" variant="ghost" size="icon" aria-label="马上更新" disabled={!!server?.sync.running} onClick={() => {
                  void (async () => {
                    try { await api('sync', {}); await refreshServer(); toast('正在同步已启用的来源') }
                    catch (error) { toast(error instanceof Error ? error.message : '无法同步') }
                  })()
                }}>
                  <RefreshCwIcon className={server?.sync.running ? 'animate-spin' : ''} strokeWidth={1.5} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>立即同步已开启来源</TooltipContent>
            </Tooltip>
          </div>
          <p className="px-2 pb-1 text-[11px] text-muted-foreground">纯本机存储 · 无云端</p>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
        <header className="topbar flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger className="md:hidden" />
            <h1 id="workspace-title" className="truncate text-sm font-medium">{title}</h1>
            {page === 'workspace' && (
              <p className="hidden truncate text-xs text-muted-foreground lg:block">
                <strong id="stat-conversations" className="font-medium text-foreground">{conversations.toLocaleString()}</strong> 会话
                <span className="px-1">·</span>
                <strong id="stat-messages" className="font-medium text-foreground">{messages.toLocaleString()}</strong> 消息
                <span className="px-1">·</span>
                今日 +<strong id="today-messages" className="font-medium text-foreground">{today.toLocaleString()}</strong>
                <span className="px-1">·</span>
                <strong id="stat-recalls" className="font-medium text-foreground">{recalls.toLocaleString()}</strong> 次取用
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button id="topbar-search" type="button" variant="outline" onClick={requestSearch}>
              <SearchIcon strokeWidth={1.5} />
              <span className="hidden sm:inline">搜索记录</span>
              <kbd className="text-[10px] text-muted-foreground">⌘K</kbd>
            </Button>
            <Button id="theme-toggle" type="button" variant="ghost" aria-label="切换外观主题" title={`当前主题：${themeLabel}（点击切换）`} onClick={cycleTheme}>
              <span id="theme-toggle-label">{themeLabel}</span>
            </Button>
            <span className="hidden text-xs text-muted-foreground xl:inline"><b id="workspace-port-label" className="font-normal">{host}</b></span>
          </div>
        </header>
        <div className="min-h-0 flex-1 pb-14 md:pb-0">
          <div className={page === 'workspace' ? 'h-full' : 'hidden'}><Workspace onOpenPipeline={() => go('pipeline')} /></div>
          <div className={page === 'recall' ? 'h-full' : 'hidden'}><RecallPage /></div>
          <div className={page === 'pipeline' ? 'h-full' : 'hidden'}><PipelinePage /></div>
          <div className={page === 'stats' ? 'h-full' : 'hidden'}><StatsPage onOpen={(id) => { sessionStorage.setItem('logone-open-conversation', String(id)); go('workspace') }} /></div>
          <div className={page === 'settings' ? 'h-full' : 'hidden'}><SettingsPage onPipeline={() => go('pipeline')} /></div>
        </div>
        <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-background md:hidden" aria-label="主导航">
          {nav.map((item) => (
            <button key={item.id} type="button" className={`flex-1 py-2 text-[11px] ${page === item.id ? 'text-foreground' : 'text-muted-foreground'}`} onClick={() => go(item.id)}>{item.label}</button>
          ))}
        </nav>
      </SidebarInset>
      <div id="toast" role="status" className={`fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-foreground px-3 py-2 text-sm text-background md:bottom-6 ${toasts.length ? '' : 'hidden'}`}>
        {toasts[0]?.text}
      </div>
    </SidebarProvider>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
