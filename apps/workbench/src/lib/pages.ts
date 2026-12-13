export const pages = ['workspace', 'recall', 'pipeline', 'stats', 'settings'] as const
export type PageId = (typeof pages)[number]

export function normalizePage(page: string): PageId {
  if (['workspace', 'library', 'home', ''].includes(page)) return 'workspace'
  if (['recall', 'activity', 'history-interop'].includes(page)) return 'recall'
  if (['pipeline', 'connections'].includes(page)) return 'pipeline'
  if (['stats', 'history', 'history-backup', 'history-storage', 'system'].includes(page)) return 'stats'
  if (['settings', 'preferences'].includes(page)) return 'settings'
  return 'workspace'
}

export function pageFromHash() {
  return normalizePage((location.hash || '').replace(/^#/, ''))
}

export const pageTitle: Record<PageId, string> = {
  workspace: '资料库',
  recall: '检索实验',
  pipeline: '来源与同步',
  stats: '统计',
  settings: '设置',
}
