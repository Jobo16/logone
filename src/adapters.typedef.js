/**
 * Disk importer contracts for `src/adapters.js`.
 * Import types in JS via: `/** @typedef {import('./adapters.typedef.js').ParsedConversation} ParsedConversation *\/`
 *
 * @module
 */

/**
 * @typedef {'workbuddy' | 'cursor' | 'codex' | 'claude-code' | 'grok-bot' | 'antigravity'} LocalSourceId
 */

/**
 * Metadata stored in `conversations.source` (= channelId) and `conversations.thread`.
 * @typedef {Object} ConversationMeta
 * @property {LocalSourceId | string} channelId
 * @property {string} threadId
 * @property {string} title
 * @property {string} createdAt ISO 8601
 * @property {string} lastActiveAt ISO 8601
 * @property {string} [sourcePath]
 * @property {string} [cwd] working directory recorded in the session log (shelf key source)
 * @property {string} [projectKey] set by `library-shelf.mjs` on `Store.save`
 */

/**
 * @typedef {Object} ConversationRecord
 * @property {string} id stable within thread
 * @property {number} [seq] 0-based order
 * @property {'user' | 'assistant'} role
 * @property {string} text display + FTS text (sanitized)
 * @property {string} ts ISO 8601
 * @property {string} sourceRef e.g. `/path/file.jsonl:42`
 * @property {string[]} [images] local attachment paths
 */

/**
 * @typedef {Object} ParsedConversation
 * @property {ConversationMeta} meta
 * @property {ConversationRecord[]} records at least one user or assistant line with text/images
 */

/**
 * @typedef {Object} ReadSourceResult
 * @property {ParsedConversation | null} conversation `null` when parser skips (subagent, empty)
 * @property {string} stamp `size:mtimeMs` for change detection
 * @property {number} modified mtime ms
 * @property {string} version sha256 hex of file bytes
 */

/**
 * Optional sidecar indexes (titles, skip lists, WorkBuddy times).
 * @typedef {Object} SourceIndex
 * @property {Map<string, string>} titles threadId → title
 * @property {Set<string>} skipped thread ids to ignore
 * @property {Map<string, {created: number, updated: number}>} sessionTimes WorkBuddy only
 */

export {};