import { useEffect, useState } from 'react'
import { useApp } from '../app-context'
import { Button } from '../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog'
import { Switch } from '../components/switch'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'

type Preferences = {
  version: string
  dataDir: string
  canOpenDataDir: boolean
  startupSupported: boolean
  startupEnabled: boolean
  backgroundSupported: boolean
  backgroundEnabled: boolean
}

export function SettingsPage({ onPipeline }: { onPipeline: () => void }) {
  const { server, toast, theme, setTheme } = useApp()
  const [prefs, setPrefs] = useState<Preferences | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [minutes, setMinutes] = useState(30)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState('')
  const [about, setAbout] = useState(false)

  useEffect(() => {
    let cancel = false
    ;(async () => {
      try {
        const next = await api<Preferences>('preferences')
        if (!cancel) setPrefs(next)
      } catch (error) {
        if (!cancel) toast(error instanceof Error ? error.message : '无法读取资料位置')
      }
      try {
        const schedule = await api<{ enabled: boolean; intervalMinutes: number; nextRun?: string }>('sync-schedule')
        if (cancel) return
        if (!dirty && !pending) {
          setEnabled(schedule.enabled)
          setMinutes(schedule.intervalMinutes)
        }
      } catch (error) {
        if (!cancel) setStatus('无法读取定时配置：' + (error instanceof Error ? error.message : ''))
      }
    })()
    return () => { cancel = true }
  }, [server?.schedule.nextRun, server?.schedule.enabled, dirty, pending, toast])

  useEffect(() => {
    const schedule = server?.schedule
    if (!schedule) return
    setStatus(!schedule.enabled ? '定时同步已关闭，仍可手动更新。' : server?.sync.running ? '正在同步，完成后安排下一次检查。' : schedule.nextRun ? '下次检查：' + formatDate(schedule.nextRun) + '（应用运行期间）' : '等待当前同步完成。')
  }, [server])

  async function save(event: { preventDefault: () => void }) {
    event.preventDefault()
    if (pending) return
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) { toast('请输入 1–1440 的整数分钟'); return }
    setPending(true)
    try {
      const result = await api<{ enabled: boolean; intervalMinutes: number; nextRun?: string }>('sync-schedule', { enabled, intervalMinutes: minutes })
      setDirty(false)
      setEnabled(result.enabled)
      setMinutes(result.intervalMinutes)
      toast('定时同步配置已保存')
    } catch (error) {
      toast(error instanceof Error ? error.message : '无法保存')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
        <div>
          <h2 className="text-base font-medium">同步调度与本机设置</h2>
          <p className="mt-1 text-sm text-muted-foreground">定时扫描、外观、资料目录和桌面端选项。</p>
        </div>
        <form id="sync-schedule-form" onSubmit={(event) => void save(event)} className="rounded-xl bg-card p-4">
          <h3 className="text-sm font-medium">定时同步</h3>
          <div className="mt-3 flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <p className="text-sm">自动同步</p>
              <p className="text-xs text-muted-foreground">运行期间定时检查已开启备份的本机来源。</p>
            </div>
            <Switch checked={enabled} label="自动同步" onChange={(value) => { setEnabled(value); setDirty(true) }} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <label htmlFor="schedule-interval" className="text-sm">同步间隔</label>
              <p className="text-xs text-muted-foreground">1–1440 分钟</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <input id="schedule-interval" type="number" min={1} max={1440} required aria-label="同步间隔（分钟）" value={minutes} onChange={(event) => { setMinutes(Number(event.target.value)); setDirty(true) }} className="h-8 w-24 rounded-lg border border-input bg-background px-2" />
              <span>分钟</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 pt-3">
            <p id="schedule-status" role="status" className="text-sm text-muted-foreground">{status}</p>
            <Button id="schedule-save" type="submit" disabled={pending}>保存调度</Button>
          </div>
        </form>
        <div id="settings-general" className="rounded-xl bg-card p-4">
          <h3 className="text-sm font-medium">外观与系统</h3>
          <div className="mt-3 flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <label htmlFor="theme-select" className="text-sm">外观主题</label>
              <p className="text-xs text-muted-foreground">跟随系统，或固定浅色 / 深色。</p>
            </div>
            <select id="theme-select" aria-label="外观主题" value={theme} onChange={(event) => { setTheme(event.target.value as 'system' | 'light' | 'dark'); toast('外观已切换为：' + { system: '系统', light: '浅色', dark: '深色' }[event.target.value as 'system' | 'light' | 'dark']) }} className="h-8 rounded-lg border border-input bg-background px-2 text-sm">
              <option value="system">跟随系统</option>
              <option value="light">浅色模式</option>
              <option value="dark">深色模式</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border py-3">
            <label htmlFor="settings-language" className="text-sm">界面语言</label>
            <select id="settings-language" className="h-8 rounded-lg border border-input bg-background px-2 text-sm"><option value="zh-CN">简体中文</option></select>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <p className="text-sm">本地资料目录</p>
              <p id="data-location" className="text-xs text-muted-foreground">{prefs?.dataDir || '正在读取资料位置…'}</p>
            </div>
            <Button type="button" id="open-data" variant="outline" onClick={() => {
              if (!prefs) return
              void (async () => {
                try {
                  if (prefs.canOpenDataDir) { await api('open-data', {}); toast('已打开本地资料文件夹') }
                  else { await navigator.clipboard.writeText(prefs.dataDir); toast('资料路径已复制，可在文件管理器中打开') }
                } catch (error) { toast(error instanceof Error ? error.message : '复制失败，请手动复制下方路径') }
              })()
            }}>{prefs?.canOpenDataDir ? '打开文件夹' : '复制路径'}</Button>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <p className="text-sm">开机自启</p>
              <p id="startup-help" className="text-xs text-muted-foreground">{prefs?.startupSupported ? '登录系统时启动 logone' : '请安装桌面版以启用'}</p>
            </div>
            <Switch checked={!!prefs?.startupEnabled} disabled={!prefs?.startupSupported} label="开机自启" onChange={(wanted) => {
              void (async () => {
                try {
                  const result = await api<{ enabled: boolean }>('startup', { enabled: wanted })
                  setPrefs((prev) => prev ? { ...prev, startupEnabled: result.enabled } : prev)
                  toast(result.enabled ? '已启用开机自启' : '已关闭开机自启')
                } catch (error) { toast(error instanceof Error ? error.message : '无法更新开机自启') }
              })()
            }} />
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-border py-3">
            <div>
              <p className="text-sm">关闭窗口保持后台运行</p>
              <p id="background-help" className="text-xs text-muted-foreground">{prefs?.backgroundSupported ? '关闭主窗口后继续保持 47821 服务与扩展同步。' : '请使用桌面版以启用后台驻留'}</p>
            </div>
            <Switch checked={!!prefs?.backgroundEnabled} disabled={!prefs?.backgroundSupported} label="关闭窗口保持后台运行" onChange={(wanted) => {
              void (async () => {
                try {
                  const result = await api<{ enabled: boolean }>('background', { enabled: wanted })
                  setPrefs((prev) => prev ? { ...prev, backgroundEnabled: result.enabled } : prev)
                  toast(result.enabled ? '已开启后台驻留运行' : '已关闭后台驻留，关闭主窗口时将退出服务')
                } catch (error) { toast(error instanceof Error ? error.message : '无法更新后台运行') }
              })()
            }} />
          </div>
          <div className="flex items-center justify-between gap-4 pt-3">
            <div>
              <p className="text-sm">版本与来源配置</p>
              <p className="text-xs text-muted-foreground">logone <span id="settings-version">{prefs?.version || '0.5.0'}</span> · 纯本机离线架构</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" id="manage-sources" variant="outline" onClick={onPipeline}>前往数据管道</Button>
              <Button type="button" id="about-app" variant="outline" onClick={() => setAbout(true)}>关于</Button>
            </div>
          </div>
        </div>
      </div>
      <Dialog open={about} onOpenChange={setAbout}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>logone</DialogTitle>
            <DialogDescription>版本 {prefs?.version || '0.5.0'}。本地 AI 对话归档、结构化阅读与跨会话记忆召回。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setAbout(false)}>完成</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
