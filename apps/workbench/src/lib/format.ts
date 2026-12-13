export function parseTime(value: unknown) {
  if (value == null || value === '') return null
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value)
  const numeric = Number(value)
  if (Number.isFinite(numeric) && String(value).trim() !== '') return new Date(numeric)
  const date = new Date(String(value))
  return Number.isFinite(date.valueOf()) ? date : null
}

export function formatDate(value: unknown) {
  const date = parseTime(value)
  return date
    ? date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '未知时间'
}

export function formatClock(value: unknown) {
  const date = parseTime(value)
  return date ? date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : ''
}

export function recordDay(value: unknown) {
  const parsed = parseTime(value)
  if (!parsed) return '未知日期'
  const day = parsed.toLocaleDateString('zh-CN')
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (day === today.toLocaleDateString('zh-CN')) return '今天'
  if (day === yesterday.toLocaleDateString('zh-CN')) return '昨天'
  return day
}

export function formatBytes(bytes: number) {
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB'
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return bytes + ' B'
}

export function shiftHistoryDay(day: string, amount: number) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function todayDay() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function highlightMatches(root: ParentNode, query: string) {
  const element = root as HTMLElement
  for (const mark of element.querySelectorAll?.('mark.search-hit') ?? []) {
    mark.replaceWith(document.createTextNode(mark.textContent ?? ''))
  }
  if ('normalize' in element) element.normalize()
  const terms = [...new Set(query.trim().split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length)
  if (!terms.length) return
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(terms.map(escape).join('|'), 'giu')
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) {
    const parent = (walker.currentNode.parentElement)
    if (parent?.closest('button,.source-path,.message-head,.conv-source-tag,script,style')) continue
    nodes.push(walker.currentNode as Text)
  }
  for (const node of nodes) {
    const text = node.data
    const matches = [...text.matchAll(pattern)]
    if (!matches.length) continue
    const fragment = document.createDocumentFragment()
    let start = 0
    for (const match of matches) {
      const index = match.index ?? 0
      fragment.append(document.createTextNode(text.slice(start, index)))
      const mark = document.createElement('mark')
      mark.className = 'search-hit'
      mark.textContent = match[0]
      fragment.append(mark)
      start = index + match[0].length
    }
    fragment.append(document.createTextNode(text.slice(start)))
    node.replaceWith(fragment)
  }
}
