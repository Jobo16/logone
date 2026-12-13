export const localNames: Record<string, string> = {
  workbuddy: 'WorkBuddy',
  cursor: 'Cursor',
  'claude-code': 'Claude Code',
  codex: 'Codex',
  'grok-bot': 'Grok Bot',
  antigravity: 'Antigravity',
  demo: '演示数据',
  'other-local': '其他本机 AI',
  preview: '沙盒测试',
}

export const browserNames: Record<string, string> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
  deepseek: 'DeepSeek',
  yuanbao: '腾讯元宝',
  doubao: '豆包',
  kimi: 'Kimi',
  qianwen: '千问',
  grok: 'Grok',
}

const abbrev: Record<string, string> = {
  workbuddy: 'WB',
  cursor: 'Cu',
  codex: 'Cx',
  'claude-code': 'CC',
  'grok-bot': 'Gk',
  antigravity: 'Ag',
  'browser-chatgpt': 'GP',
  'browser-claude': 'Cl',
  'browser-gemini': 'Ge',
  'browser-deepseek': 'DS',
  'browser-yuanbao': '元',
  'browser-doubao': '豆',
  'browser-kimi': 'Ki',
  'browser-qianwen': '千',
  'browser-grok': 'Xk',
}

export const canonicalOrder = [
  'workbuddy', 'cursor', 'codex', 'claude-code', 'grok-bot', 'antigravity', 'demo',
  ...Object.keys(browserNames).map((key) => 'browser-' + key),
]

export const interopScopeIds = [
  'codex', 'claude-code', 'grok-bot', 'antigravity',
  ...Object.keys(browserNames).map((key) => 'browser-' + key),
]

export const isBrowserSource = (source: string) => source.startsWith('browser-')

export function sourcePlainName(source: string) {
  if (isBrowserSource(source)) return browserNames[source.slice(8)] || source.slice(8)
  return localNames[source] || source
}

export function optionSourceLabel(source: string) {
  return isBrowserSource(source) ? `${sourcePlainName(source)} 🌐` : sourcePlainName(source)
}

export function sourceAbbrev(source: string) {
  if (abbrev[source]) return abbrev[source]
  const plain = sourcePlainName(source)
  return plain.length <= 2 ? plain : plain.slice(0, 2)
}

export function rankSource(source: string) {
  const index = canonicalOrder.indexOf(source)
  return index >= 0 ? index : canonicalOrder.length
}
