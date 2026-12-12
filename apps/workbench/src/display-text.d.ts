declare module '*.js' {
  export function visibleConversationText(text: unknown): string
  export function sanitizeUserMessageText(text: unknown): string
  export function pastedDocuments(text: unknown): {
    text: string
    files: { label: string; path: string; name: string }[]
  }
}
