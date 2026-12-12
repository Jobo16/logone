import { useEffect, useState } from 'react'
import { Button } from '../components/ui/button'
import { api } from '../lib/api'
import { formatBytes, formatDate, shiftHistoryDay, todayDay } from '../lib/format'
import { sourcePlainName } from '../lib/sources'
import { visibleConversationText } from '../../../../public/display-text.js'

type History = {
  today: string
  end: string
  day: string
  days: number
  daily: { day: string; counts: Record<string, number> }[]
  sources: string[]
  totals: { source: string; messages: number }[]
  records: { source: string; title?: string; created: string; messages: number; conversationId: number | null }[]
  totalRecords: number
  storage: { conversations: number; messages: number; platforms: number; bytes: number; distribution: { source: string; conversations: number; messages: number }[] }
}

const shade = ['bg-foreground', 'bg-foreground/70', 'bg-foreground/45', 'bg-foreground/25']

export function StatsPage({ onOpen }: { onOpen: (id: number) => void }) {
  const [period, setPeriod] = useState(7)
  const [end, setEnd] = useState('')
  const [day, setDay] = useState('')
  const [offset, setOffset] = useState(0)
  const [data, setData] = useState<History | null>(null)
  const [records, setRecords] = useState<History['records']>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancel = false
    ;(async () => {
      const params = new URLSearchParams({ days: String(period), offset: String(offset) })
      if (end) params.set('end', end)
      const today = todayDay()
      if (day && (!end || day <= end) && day >= shiftHistoryDay(end || today, 1 - period)) params.set('day', day)
      try {
        const next = await api<History>('history?' + params.toString())
        if (cancel) return
        setError('')
        setData(next)
        setEnd(next.end)
        setDay(next.day)
        setRecords((prev) => offset === 0 ? next.records : [...prev, ...next.records])
      } catch (reason) {
        if (!cancel) setError(reason instanceof Error ? reason.message : '无法读取统计')
      }
    })()
    return () => { cancel = true }
  }, [period, end, day, offset])

  const max = Math.max(1, ...(data?.daily.map((entry) => Object.values(entry.counts).reduce((sum, value) => sum + value, 0)) || [1]))
  const scale = max <= 5 ? 5 : Math.ceil(max / 10 ** Math.floor(Math.log10(max))) * 10 ** Math.floor(Math.log10(max))
  const [, month, date] = (data?.day || '0000-00-00').split('-')

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
        <div>
          <h2 className="text-base font-medium">存储洞察与入库统计</h2>
          <p className="mt-1 text-sm text-muted-foreground">资料库体积、各来源占比与每日同步增量。</p>
        </div>
        {error && <p role="alert" className="text-sm">{error}</p>}
        {data && (
          <div className="grid grid-cols-4 gap-3 max-sm:grid-cols-2">
            {[['会话总数', data.storage.conversations.toLocaleString()], ['消息总数', data.storage.messages.toLocaleString()], ['活跃平台', String(data.storage.platforms)], ['磁盘占用', formatBytes(data.storage.bytes)]].map(([name, value]) => (
              <div key={name} className="rounded-xl bg-card px-3 py-3">
                <span className="text-xs text-muted-foreground">{name}</span>
                <strong className="mt-1 block text-xl font-medium">{value}</strong>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)]">
          <div className="rounded-xl bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium">{data ? `${Number(month)}月${Number(date)}日` : '今日入库'}</h3>
                <span className="text-xs text-muted-foreground">{data ? (data.day === data.today ? '今天' : data.day) : ''}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" aria-label="上一时间段" onClick={() => { setEnd(shiftHistoryDay(end || todayDay(), -period)); setDay(shiftHistoryDay(end || todayDay(), -period)); setOffset(0) }}>‹</Button>
                <select aria-label="统计周期" value={period} onChange={(event) => { setPeriod(Number(event.target.value)); setOffset(0) }} className="h-8 rounded-lg border border-input bg-background px-2 text-sm">
                  <option value={7}>7 天</option>
                  <option value={30}>30 天</option>
                </select>
                <Button type="button" variant="ghost" size="sm" aria-label="下一时间段" disabled={!data || data.end >= data.today} onClick={() => { const next = [shiftHistoryDay(end || todayDay(), period), todayDay()].sort()[0]; setEnd(next); setDay(next); setOffset(0) }}>›</Button>
              </div>
            </div>
            <div className="mt-4 flex h-40 items-end gap-1">
              {data?.daily.map((entry) => {
                const total = Object.values(entry.counts).reduce((sum, value) => sum + value, 0)
                return (
                  <button key={entry.day} type="button" title={`${entry.day}：${total} 条消息`} aria-label={`${entry.day}：${total} 条消息`} aria-pressed={entry.day === data.day} className={`flex h-full min-w-0 flex-1 flex-col justify-end ${entry.day === data.day ? 'opacity-100' : 'opacity-70'}`} onClick={() => { setDay(entry.day); setOffset(0) }}>
                    <span className="flex flex-1 flex-col justify-end">
                      {data.sources.map((source, index) => {
                        const value = entry.counts[source] || 0
                        if (!value) return null
                        return <span key={source} className={shade[index % shade.length]} style={{ height: (value / scale * 100) + '%' }} />
                      })}
                    </span>
                    <span className="mt-1 text-[10px] text-muted-foreground">{Number(entry.day.slice(5, 7))}/{Number(entry.day.slice(8))}</span>
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {data?.totals.map((item, index) => (
                <span key={item.source} className="inline-flex items-center gap-1">
                  <i className={`inline-block size-2 rounded-full ${shade[index % shade.length]}`} />
                  {sourcePlainName(item.source)} {item.messages.toLocaleString()} 条
                </span>
              ))}
            </div>
            <h4 className="mt-4 text-sm">当日入库记录</h4>
            <div className="mt-2 flex flex-col">
              {records.map((row, index) => (
                <button key={index} type="button" disabled={!row.conversationId} className="flex items-center justify-between gap-3 border-t border-border py-2 text-left disabled:opacity-50" onClick={() => row.conversationId && onOpen(row.conversationId)}>
                  <span>
                    <strong className="block text-sm font-medium">{visibleConversationText(row.title) || '未命名会话'}</strong>
                    <small className="text-xs text-muted-foreground">{sourcePlainName(row.source)} 存入 {row.messages} 条新消息</small>
                  </span>
                  <time className="shrink-0 text-xs text-muted-foreground">{formatDate(row.created)}</time>
                </button>
              ))}
              {data && !data.totalRecords && <p className="py-3 text-sm text-muted-foreground">当天没有记录到新的同步入库事件。</p>}
            </div>
            {data && offset + records.length < data.totalRecords && <Button type="button" variant="outline" className="mt-2" onClick={() => setOffset((value) => value + 50)}>加载更多</Button>}
          </div>
          <div className="rounded-xl bg-card p-4">
            <h3 className="text-sm font-medium">来源分布占比</h3>
            <div className="mt-3 flex flex-col gap-3">
              {data?.storage.distribution.map((part) => {
                const ratio = data.storage.messages ? Math.round(part.messages / data.storage.messages * 100) : 0
                return (
                  <div key={part.source}>
                    <div className="flex justify-between text-sm">
                      <span>{sourcePlainName(part.source)}</span>
                      <span className="text-muted-foreground">{ratio}%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{part.conversations} 会话 · {part.messages.toLocaleString()} 消息</p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full bg-foreground" style={{ width: ratio + '%' }} /></div>
                  </div>
                )
              })}
              {data && !data.storage.distribution.length && <p className="text-sm text-muted-foreground">暂无保存记录，接入来源后即可查看。</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
