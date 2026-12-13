import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { useApp } from '../app-context'
import { Button } from '../components/ui/button'
import { Switch } from '../components/switch'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { interopScopeIds, sourceAbbrev, sourcePlainName } from '../lib/sources'

type SourceInfo = {
  id: string
  path: string
  enabled: boolean
  detected: boolean
  authorized?: boolean
  todayMessages: number
  todayConversations: number
  conversations: number
  messages: number
  lastRun?: string | null
  issues: { path?: string; error: string }[]
}
type SourceStatus = { items: SourceInfo[]; running: boolean; canPickDirectory: boolean }
type Draft = { path: string; dirty: boolean; pending: boolean; open: boolean }
type Client = {
  id: string
  name: string
  enabled: boolean
  kind: string
  location: string
  url: string
  config: string
  sources: string[] | null
  recalls: number
  lastRequest?: string | null
}
type InteropDraft = { open: boolean; dirty: boolean; pending: boolean; all: boolean; sources: string[] }
type Bridge = {
  enabled: boolean
  extensionId?: string
  token?: string
  conversations?: number
  messages?: number
  lastPaired?: string
  lastSync?: string
}

export function PipelinePage() {
  const { server, toast, refreshServer } = useApp()
  const [status, setStatus] = useState<SourceStatus | null>(null)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [clients, setClients] = useState<Client[]>([])
  const [interop, setInterop] = useState<Record<string, InteropDraft>>({})
  const [bridge, setBridge] = useState<Bridge | null>(null)
  const [bridgeBusy, setBridgeBusy] = useState(false)
  const [error, setError] = useState('')

  async function loadSources() {
    try {
      const next = await api<SourceStatus>('source-status')
      setStatus(next)
      setError('')
      setDrafts((prev) => {
        const copy = { ...prev }
        for (const item of next.items) {
          const current = copy[item.id]
          const focused = document.activeElement?.id === 'path-' + item.id
          if (!current) copy[item.id] = { path: item.path, dirty: false, pending: false, open: false }
          else if (!current.dirty && !current.pending && !focused) copy[item.id] = { ...current, path: item.path }
        }
        return copy
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '无法读取来源状态')
    }
  }

  async function loadInterop() {
    try {
      const next = await api<{ clients: Client[] }>('interop')
      setClients(next.clients)
      setInterop((prev) => {
        const copy = { ...prev }
        for (const client of next.clients) {
          const current = copy[client.id]
          if (!current || (!current.dirty && !current.pending)) {
            copy[client.id] = {
              open: current?.open || false,
              dirty: false,
              pending: false,
              all: client.sources === null,
              sources: client.sources === null ? [...interopScopeIds] : [...client.sources],
            }
          }
        }
        return copy
      })
    } catch (reason) {
      if (!clients.length) setError(reason instanceof Error ? reason.message : '无法读取互通配置')
    }
  }

  async function loadBridge() {
    if (bridgeBusy) return
    try { setBridge(await api<Bridge>('browser/config')) } catch { /* keep last */ }
  }

  useEffect(() => {
    void loadSources()
    void loadInterop()
    void loadBridge()
    const timer = window.setInterval(() => { void loadSources(); void loadInterop(); void loadBridge() }, 2500)
    return () => window.clearInterval(timer)
  }, [])

  const defaults = [...(server?.defaults || [])].sort((a, b) => a.id === 'codex' ? -1 : b.id === 'codex' ? 1 : 0)
  const items = defaults.map((def) => status?.items.find((item) => item.id === def.id)).filter((item): item is SourceInfo => !!item)
  const detected = items.filter((item) => item.detected || item.enabled)
  const missing = items.filter((item) => !item.detected && !item.enabled)

  async function patchSource(id: string, patch: { path?: string; enabled?: boolean }) {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], pending: true } }))
    try { return await api('sources/' + id, patch) }
    finally { setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], pending: false } })) }
  }

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-medium">数据管道</h2>
            <p className="mt-1 text-sm text-muted-foreground">采集本机与浏览器里的 AI 对话，再按授权范围提供给其他客户端。</p>
          </div>
          <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">本机闭环</span>
        </div>
        {error && <p className="text-sm">{error}</p>}

        <section id="backup-panel" className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-medium">输入 · 本机与浏览器采集来源</h3>
            <p className="mt-1 text-sm text-muted-foreground">只读扫描本机终端日志，并接收浏览器扩展同步的网页对话。</p>
          </div>
          <BrowserBridge bridge={bridge} busy={bridgeBusy} onPatch={async (patch) => {
            setBridgeBusy(true)
            try { setBridge(await api<Bridge>('browser/config', patch)) }
            catch (reason) { toast(reason instanceof Error ? reason.message : '无法更新扩展连接') }
            finally { setBridgeBusy(false) }
          }} />
            <SourceList
            items={detected}
            defaults={defaults}
            drafts={drafts}
            running={!!status?.running}
            canPick={!!status?.canPickDirectory}
            setDrafts={setDrafts}
            patchSource={patchSource}
            reload={async () => { await loadSources(); await refreshServer() }}
            toast={toast}
          />
          {!!missing.length && (
            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground">未检测到（{missing.length}）</summary>
              <div className="mt-2">
                <SourceList items={missing} defaults={defaults} drafts={drafts} running={!!status?.running} canPick={!!status?.canPickDirectory} setDrafts={setDrafts} patchSource={patchSource} reload={async () => { await loadSources(); await refreshServer() }} toast={toast} />
              </div>
            </details>
          )}
          <p className="text-xs text-muted-foreground">关闭来源仅停止新采集，已备份的对话记录不会被删除。</p>
        </section>

        <section id="interop-panel" className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-medium">输出 · 本机 MCP 服务端点</h3>
            <p className="mt-1 text-sm text-muted-foreground">为不同客户端配置开关、接入指令和可读取的来源。</p>
          </div>
          <div id="interop-clients" className="flex flex-col gap-2">
            {clients.map((client) => {
              const draft = interop[client.id] || { open: false, dirty: false, pending: false, all: true, sources: [...interopScopeIds] }
              const subtitle = client.enabled
                ? '已开启 · ' + (client.sources === null ? '全部来源' : client.sources.length ? client.sources.map(sourcePlainName).join('、') : '未授权资料来源')
                : '已关闭端点'
              return (
                <div key={client.id} className="rounded-xl bg-card">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={draft.open} onClick={() => setInterop((prev) => ({ ...prev, [client.id]: { ...draft, open: !draft.open } }))}>
                      <span className="block text-sm">{client.name}</span>
                      <small className="text-xs text-muted-foreground">{subtitle}</small>
                    </button>
                    <Switch checked={client.enabled} disabled={draft.pending} label={client.name + ' 跨 AI 互通'} onChange={(enabled) => {
                      void (async () => {
                        setInterop((prev) => ({ ...prev, [client.id]: { ...draft, pending: true } }))
                        try {
                          await api('interop/' + client.id, { enabled })
                          toast(client.name + (enabled ? ' 跨 AI 互通已开启' : ' 跨 AI 互通已关闭'))
                          await loadInterop()
                        } catch (reason) {
                          toast(reason instanceof Error ? reason.message : '无法更新')
                        } finally {
                          setInterop((prev) => ({ ...prev, [client.id]: { ...(prev[client.id] || draft), pending: false } }))
                        }
                      })()
                    }} />
                  </div>
                  {draft.open && (
                    <div className="flex flex-col gap-3 border-t border-border px-3 py-3">
                      <label className="text-xs text-muted-foreground" htmlFor={'interop-url-' + client.id}>{client.name} MCP 地址</label>
                      <input id={'interop-url-' + client.id} readOnly value={client.url} className="h-8 rounded-lg border border-input bg-muted px-2 font-mono text-xs" />
                      <p className="text-xs text-muted-foreground">{client.location}</p>
                      <pre className="overflow-auto rounded-lg bg-muted p-3 text-xs">{client.config}</pre>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" onClick={() => void copy(client.config, client.name + ' 配置', toast)}>复制{client.kind === 'command' ? '接入命令' : '配置'}</Button>
                        <Button type="button" variant="outline" onClick={() => void copy(client.url, client.name + ' 地址', toast)}>复制地址</Button>
                        <Button type="button" variant="outline" disabled={!client.enabled} onClick={() => void testHandshake(client, toast)}>测试握手</Button>
                      </div>
                      <p id={'interop-test-' + client.id} role="status" className="text-xs text-muted-foreground" />
                      <form onSubmit={(event) => {
                        event.preventDefault()
                        if (draft.pending) return
                        void (async () => {
                          setInterop((prev) => ({ ...prev, [client.id]: { ...draft, pending: true } }))
                          try {
                            await api('interop/' + client.id, { sources: draft.all ? null : draft.sources })
                            toast(client.name + ' 的资料范围已保存')
                            setInterop((prev) => ({ ...prev, [client.id]: { ...draft, dirty: false, pending: false } }))
                            await loadInterop()
                          } catch (reason) {
                            toast(reason instanceof Error ? reason.message : '无法保存')
                            setInterop((prev) => ({ ...prev, [client.id]: { ...(prev[client.id] || draft), pending: false } }))
                          }
                        })()
                      }}>
                        <h4 className="text-sm">允许召回的资料来源</h4>
                        <label className="mt-2 flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={draft.all} aria-label={client.name + ' 读取全部资料'} onChange={(event) => {
                            const all = event.target.checked
                            setInterop((prev) => ({ ...prev, [client.id]: { ...draft, dirty: true, all, sources: all ? [...interopScopeIds] : draft.sources } }))
                          }} />
                          全部已保存来源（包括以后新增的来源）
                        </label>
                        <fieldset className="mt-2 flex flex-col gap-1" disabled={draft.all}>
                          <legend className="text-xs text-muted-foreground">指定来源</legend>
                          {interopScopeIds.map((id) => (
                            <label key={id} className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                value={id}
                                checked={draft.all || draft.sources.includes(id)}
                                aria-label={client.name + ' 可读取 ' + sourcePlainName(id)}
                                onChange={(event) => {
                                  const sources = event.target.checked ? [...draft.sources, id] : draft.sources.filter((item) => item !== id)
                                  setInterop((prev) => ({ ...prev, [client.id]: { ...draft, dirty: true, sources } }))
                                }}
                              />
                              {sourcePlainName(id)}
                            </label>
                          ))}
                        </fieldset>
                        <Button type="submit" variant="outline" className="mt-3" disabled={draft.pending}>保存资料范围</Button>
                        <p className="mt-2 text-xs text-muted-foreground">未选择任何来源时，此 AI 无法读取资料。</p>
                      </form>
                      <p className="text-xs text-muted-foreground">已完成 {client.recalls || 0} 次取用 · {client.lastRequest ? '最近请求 ' + formatDate(client.lastRequest) : '尚无请求记录'}</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-xs text-muted-foreground">路径名称仅用于区分本机调用方，不构成身份认证。握手测试仅检查本机 MCP 服务可用性。</p>
        </section>
      </div>
    </div>
  )
}

function SourceList({
  items,
  defaults,
  drafts,
  running,
  canPick,
  setDrafts,
  patchSource,
  reload,
  toast,
}: {
  items: SourceInfo[]
  defaults: { id: string; path: string }[]
  drafts: Record<string, Draft>
  running: boolean
  canPick: boolean
  setDrafts: Dispatch<SetStateAction<Record<string, Draft>>>
  patchSource: (id: string, patch: { path?: string; enabled?: boolean }) => Promise<unknown>
  reload: () => Promise<void>
  toast: (text: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const draft = drafts[item.id] || { path: item.path, dirty: false, pending: false, open: false }
        const name = sourcePlainName(item.id)
        const subtitle = !item.detected
          ? '未找到目录 · 点击配置'
          : !item.enabled
            ? '已关闭采集'
            : item.todayMessages
              ? `今日 +${item.todayMessages} 条（${item.todayConversations} 会话）`
              : '已开启 · 今日暂无新增'
        return (
          <div key={item.id} className="rounded-xl bg-card">
            <div className="flex items-center gap-3 px-3 py-2">
              <span className="w-8 shrink-0 text-center text-[11px] text-muted-foreground" aria-hidden="true">{sourceAbbrev(item.id)}</span>
              <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={draft.open} onClick={() => setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, open: !draft.open } }))}>
                <span className="block text-sm">{name}</span>
                <small className="text-xs text-muted-foreground">{subtitle}</small>
              </button>
              <Switch
                checked={item.enabled}
                disabled={draft.pending}
                label={name + ' 本地备份'}
                onChange={(enabled) => {
                  void (async () => {
                    try {
                      await patchSource(item.id, { enabled })
                      toast(name + (enabled ? ' 本地备份已开启' : ' 本地备份已关闭，历史记录已保留'))
                      await reload()
                      if (enabled) {
                        try { await api('sources/' + item.id + '/sync', {}) } catch { /* sync may already be running */ }
                        await reload()
                      }
                    } catch (reason) {
                      toast(reason instanceof Error ? reason.message : '无法更新来源')
                    }
                  })()
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
              <span>{item.conversations} 会话 · {item.messages} 消息</span>
              <span className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={!item.enabled || running || draft.pending} onClick={() => {
                  void (async () => {
                    try { await api('sources/' + item.id + '/sync', {}); toast('正在同步 ' + name); await reload() }
                    catch (reason) { toast(reason instanceof Error ? reason.message : '无法同步') }
                  })()
                }}>立即同步</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, open: !draft.open } }))}>{draft.open ? '收起配置' : '目录配置'}</Button>
              </span>
            </div>
            {draft.open && (
              <form className="flex flex-col gap-2 border-t border-border px-3 py-3" onSubmit={(event) => {
                event.preventDefault()
                if (draft.pending) return
                const directory = draft.path.trim()
                // Accept POSIX roots and Windows drive/UNC paths: the workbench is
                // served on both. The server re-validates with the real platform.
                if (!/^(?:[A-Za-z]:[\\/]|\\\\[^\\]|\/)/.test(directory)) { toast('请输入绝对目录路径'); return }
                void (async () => {
                  try {
                    await patchSource(item.id, { path: directory })
                    setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, dirty: false } }))
                    toast(name + ' 配置已保存')
                    await reload()
                  } catch (reason) { toast(reason instanceof Error ? reason.message : '无法保存') }
                })()
              }}>
                <label className="text-xs text-muted-foreground" htmlFor={'path-' + item.id}>{name} 来源目录</label>
                <input
                  id={'path-' + item.id}
                  value={draft.path}
                  autoComplete="off"
                  onChange={(event) => setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, path: event.target.value, dirty: true } }))}
                  className="h-8 rounded-lg border border-input bg-background px-2 font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {canPick && <Button type="button" variant="outline" disabled={draft.pending} onClick={() => {
                    void (async () => {
                      setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, pending: true } }))
                      try {
                        const response = await api<{ canceled?: boolean; source?: { path?: string; authorized?: boolean } }>('sources/' + item.id + '/pick', {})
                        if (!response.canceled && response.source?.path) {
                          setDrafts((prev) => ({ ...prev, [item.id]: { ...prev[item.id], path: response.source?.path || draft.path, dirty: false, pending: false } }))
                          toast(name + (response.source.authorized ? ' 目录已授权并保存' : ' 目录已选择'))
                          await reload()
                        }
                      } catch (reason) { toast(reason instanceof Error ? reason.message : '无法选择目录') }
                      finally { setDrafts((prev) => ({ ...prev, [item.id]: { ...prev[item.id], pending: false } })) }
                    })()
                  }}>选择文件夹…</Button>}
                  <Button type="submit" disabled={draft.pending}>保存配置</Button>
                  <Button type="button" variant="outline" onClick={() => { const fallback = defaults.find((entry) => entry.id === item.id)?.path || item.path; setDrafts((prev) => ({ ...prev, [item.id]: { ...draft, path: fallback, dirty: true } })); toast('已填入默认目录，保存后生效') }}>恢复默认</Button>
                </div>
                <p className="text-xs text-muted-foreground">目录修改保存后生效，仅影响此 AI；已备份记录不会删除。</p>
                <p className="text-xs text-muted-foreground">{(item.enabled ? '备份已开启' : '备份已关闭') + (item.authorized ? ' · 目录已授权' : '') + (item.lastRun ? ' · 上次检查 ' + formatDate(item.lastRun) : ' · 尚未同步')}</p>
                {!!item.issues.length && (
                  <details>
                    <summary className="cursor-pointer text-xs">查看同步问题</summary>
                    {item.issues.map((issue, index) => <p key={index} className="mt-1 text-xs">{issue.path || ''} {issue.error}</p>)}
                  </details>
                )}
              </form>
            )}
          </div>
        )
      })}
    </div>
  )
}

function BrowserBridge({
  bridge,
  busy,
  onPatch,
}: {
  bridge: Bridge | null
  busy: boolean
  onPatch: (patch: { enabled?: boolean; rotate?: boolean; disconnect?: boolean }) => Promise<void>
}) {
  const connected = !!(bridge?.enabled && bridge.extensionId)
  return (
    <section className="rounded-xl bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">浏览器对话归档</h3>
        <span className="text-xs text-muted-foreground">{!bridge?.enabled ? '已关闭' : connected ? '已连接' : '等待连接'}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">在 Chrome / Edge 加载扩展后，与本机 logone 一键配对即可同步网页对话。</p>
      <ol className="browser-bridge-steps mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>运行 logone 桌面版或 npm start（47821）</li>
        <li>加载 dist/logone-extension 并重载</li>
        <li>在扩展点击「一键连接 logone 并同步」</li>
      </ol>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm">允许浏览器扩展自动连接</span>
        <Switch checked={!!bridge?.enabled} disabled={busy || !bridge} label="允许浏览器扩展自动连接" onChange={(enabled) => void onPatch({ enabled })} />
      </div>
      <label className="mt-3 block text-xs text-muted-foreground">已绑定扩展 ID</label>
      <input readOnly value={bridge?.extensionId || ''} placeholder="等待浏览器扩展发起连接…" className="mt-1 h-8 w-full rounded-lg border border-input bg-muted px-2 text-xs" />
      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" disabled={busy || (!bridge?.extensionId && !bridge?.token)} onClick={() => void onPatch({ rotate: true })}>重置密钥</Button>
        <Button type="button" variant="outline" disabled={busy || (!bridge?.extensionId && !bridge?.token)} onClick={() => void onPatch({ disconnect: true })}>解除绑定</Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">已保存 {bridge?.conversations || 0} 个网页会话 · {bridge?.messages || 0} 条消息</p>
      <p className="text-xs text-muted-foreground" role="status">
        {!bridge?.enabled ? '已关闭浏览器扩展连接' : bridge.extensionId ? `已连接扩展 ${bridge.extensionId}` : '等待扩展连接（请在扩展中点击连接并同步）'}
        {bridge?.lastSync ? ' · 最近同步 ' + new Date(bridge.lastSync).toLocaleString('zh-CN') : ' · 尚无同步记录'}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">本机监听地址：{location.origin}。同步后可在对话记录与记忆召回中选择网页来源。</p>
    </section>
  )
}

async function copy(text: string, label: string, toast: (text: string) => void) {
  try { await navigator.clipboard.writeText(text); toast(label + '已复制') }
  catch { toast('无法访问剪贴板，请手动复制展开的配置') }
}

async function testHandshake(client: Client, toast: (text: string) => void) {
  const status = document.getElementById('interop-test-' + client.id)
  if (status) status.textContent = '正在测试 MCP 握手…'
  try {
    const response = await fetch(client.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 'test-' + Date.now(), method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'logone-check', version: '0.5.0' } } }),
    })
    const rpc = await response.json() as { error?: { message?: string }; result?: { serverInfo?: { name: string; version: string } } }
    if (!response.ok || rpc.error || !rpc.result?.serverInfo) throw new Error(rpc.error?.message || 'MCP 握手失败')
    if (status) status.textContent = '握手正常 · ' + rpc.result.serverInfo.name + ' ' + rpc.result.serverInfo.version + '（尚不代表客户端已接入）'
  } catch (error) {
    const message = error instanceof Error ? error.message : 'MCP 握手失败'
    if (status) status.textContent = message
    else toast(message)
  }
}
