import { pastedDocuments, sanitizeUserMessageText, visibleConversationText } from '../../../../public/display-text.js'
import { isBrowserSource, sourcePlainName } from './sources'
import { formatDate } from './format'

export type TurnFile = { label: string; path: string; name: string }
export type TurnImage = { id?: string; alt?: string; reason?: string; markers?: string[] }
export type Turn = {
  role: string
  visibleText: string
  files: { file: TurnFile; recordIndex: number; fileIndex: number }[]
  images: TurnImage[]
  recordIndex: number
}

export type ConversationView = {
  meta: {
    title?: string
    channelId?: string
    sourcePath?: string
    lastActiveAt?: string
    threadId?: string
    createdAt?: string
  }
  records: {
    role?: string
    text?: string
    ts?: string
    images?: TurnImage[]
  }[]
}

export function conversationView(value: ConversationView & { source?: string; title?: string; updated?: string; sourcePath?: string; thread?: string; created?: string; records?: ConversationView['records'] }): ConversationView {
  if (value?.meta) return value
  return {
    meta: {
      title: value?.title,
      channelId: value?.source || '',
      sourcePath: value?.sourcePath || '',
      lastActiveAt: value?.updated,
      threadId: value?.thread,
      createdAt: value?.created,
    },
    records: value?.records || [],
  }
}

export function prepareDisplayTurns(conversation: ConversationView): Turn[] {
  const turns: Turn[] = []
  for (const [recordIndex, record] of (conversation.records || []).entries()) {
    const documents = pastedDocuments(record.text)
    let visibleText = record.role === 'user'
      ? sanitizeUserMessageText(documents.text)
      : visibleConversationText(documents.text)
    for (const image of record.images || []) {
      for (const marker of image.markers || []) visibleText = visibleText.replaceAll(marker, '')
    }
    if (record.images?.length) visibleText = visibleText.replace(/<\/image\s*>/g, '').trim()
    const files = documents.files.map((file, fileIndex) => ({ file, recordIndex, fileIndex }))
    const images = record.images || []
    if (!visibleText && !images.length && !files.length) continue
    turns.push({ role: record.role || 'assistant', visibleText, files, images, recordIndex })
  }
  return turns
}

export function formatConversationMarkdown(conversation: ConversationView) {
  const title = visibleConversationText(conversation.meta.title) || '未命名会话'
  const source = conversation.meta.channelId || ''
  const body = prepareDisplayTurns(conversation).map((turn) => `## ${turn.role === 'user' ? '提问' : 'AI 回复'}\n\n${turn.visibleText || '[图片或附件]'}`).join('\n\n---\n\n')
  return `# ${title}\n\n来源：${sourcePlainName(source)}${isBrowserSource(source) ? ' (Web)' : ''}\n路径：${conversation.meta.sourcePath || ''}\n\n${body}\n`
}

export function formatPromptContext(conversation: ConversationView) {
  const title = visibleConversationText(conversation.meta.title) || '未命名会话'
  let question = 0
  const turns = prepareDisplayTurns(conversation).map((turn) => {
    if (!turn.visibleText) return ''
    const label = turn.role === 'user' ? `[提问 #${++question}]` : '[AI 回复]'
    return `${label}\n${turn.visibleText}`
  }).filter(Boolean).join('\n\n')
  return `以下是来自 logone 本机资料库的历史对话上下文（来源：${sourcePlainName(conversation.meta.channelId || '')}，时间：${formatDate(conversation.meta.lastActiveAt)}）：\n\n<conversation_context title="${title}" source="${conversation.meta.channelId || ''}" path="${conversation.meta.sourcePath || ''}">\n${turns}\n</conversation_context>\n\n请基于以上上下文继续协助我：`
}

export function safeFileName(title: unknown) {
  const base = (visibleConversationText(title) || 'conversation').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)
  return `${base || 'conversation'}.md`
}

export function downloadFile(content: string, name: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
