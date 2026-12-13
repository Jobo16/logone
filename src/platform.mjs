/**
 * Platform facts in one place.
 *
 * logone runs from source on macOS and Windows. Everything OS-specific that the
 * server or CLI needs — where another AI tool keeps its dot directory, where the
 * roaming config lives, whether a stored path belongs to a different OS — is
 * resolved here so callers never branch on `process.platform` themselves.
 *
 * Every function takes an optional context so tests can assert Windows behaviour
 * from macOS CI without pretending to be on Windows.
 */
import {homedir} from 'node:os';
import {posix, win32} from 'node:path';
import {existsSync} from 'node:fs';

/** @typedef {'darwin'|'win32'|'linux'|string} PlatformName */
/** @typedef {{platform?: PlatformName, home?: string, env?: Record<string, string|undefined>}} Ctx */

/**
 * Join with the separator of the *target* platform, not the running one, so a
 * Windows path built from macOS CI (or the other way round) stays well formed.
 * On the real OS this is identical to `path.join`.
 * @param {PlatformName} platform
 */
function joiner(platform) {
  return platform === 'win32' ? win32.join : posix.join;
}

/**
 * @param {Ctx} [ctx]
 * @returns {{platform: PlatformName, home: string, env: Record<string, string|undefined>}}
 */
function context(ctx = {}) {
  return {
    platform: ctx.platform || process.platform,
    home: ctx.home || homedir(),
    env: ctx.env || process.env,
  };
}

export const PLATFORMS = {mac: 'darwin', windows: 'win32', linux: 'linux'};

/** @param {Ctx} [ctx] */
export function isMac(ctx) {
  return context(ctx).platform === 'darwin';
}
/** @param {Ctx} [ctx] */
export function isWindows(ctx) {
  return context(ctx).platform === 'win32';
}

/**
 * Per-user roaming configuration root.
 * Windows uses `%APPDATA%`, macOS `~/Library/Application Support`, Linux XDG.
 * @param {Ctx} [ctx]
 */
export function appDataDir(ctx) {
  const {platform, home, env} = context(ctx);
  const j = joiner(platform);
  if (platform === 'win32') return env.APPDATA || j(home, 'AppData', 'Roaming');
  if (platform === 'darwin') return j(home, 'Library', 'Application Support');
  return env.XDG_CONFIG_HOME || j(home, '.config');
}

/**
 * Per-user local (non-roaming) data root. Same place as `appDataDir` off Windows.
 * @param {Ctx} [ctx]
 */
export function localAppDataDir(ctx) {
  const {platform, home, env} = context(ctx);
  if (platform === 'win32') return env.LOCALAPPDATA || joiner(platform)(home, 'AppData', 'Local');
  return appDataDir(ctx);
}

/**
 * Directory an AI tool stores its per-user state in, per platform.
 *
 * The dot directories are genuinely shared across platforms: Cursor, Codex and
 * Claude Code all write `%USERPROFILE%\.cursor` etc. on Windows. Only desktop
 * apps that follow the OS convention (Grok Bot) move under AppData.
 *
 * @param {string} id source id, see `LOCAL_SOURCES`
 * @param {Ctx} [ctx]
 * @returns {string[]} candidates, most likely first
 */
export function sourcePathCandidates(id, ctx) {
  const {platform, home} = context(ctx);
  const j = joiner(platform);
  switch (id) {
    case 'workbuddy':
      return [j(home, '.workbuddy')];
    case 'cursor':
      return [j(home, '.cursor')];
    case 'codex':
      return [j(home, '.codex')];
    case 'claude-code':
      return [j(home, '.claude', 'projects')];
    case 'antigravity':
      return [j(home, '.gemini', 'antigravity')];
    case 'grok-bot':
      return [
        j(appDataDir(ctx), 'Grok Bot'),
        // Some Electron builds keep a local-only profile instead of roaming.
        ...(platform === 'win32' ? [j(localAppDataDir(ctx), 'Grok Bot')] : []),
      ];
    default:
      return [];
  }
}

/**
 * Best path to offer as a default: the first candidate that exists, else the
 * first candidate so the UI still shows where the tool *would* store data.
 * @param {string} id
 * @param {Ctx & {exists?: (path: string) => boolean}} [ctx]
 */
export function defaultSourcePath(id, ctx = {}) {
  const candidates = sourcePathCandidates(id, ctx);
  if (!candidates.length) return '';
  const exists = ctx.exists || existsSync;
  return candidates.find((path) => exists(path)) || candidates[0];
}

/**
 * True when a stored path was written on a different OS, e.g. a macOS library
 * copied to a Windows machine still points at `~/Library/Application Support`.
 *
 * Used to re-point source directories after moving a library between machines
 * without clobbering a path the user deliberately chose on this machine.
 *
 * @param {string} path
 * @param {Ctx} [ctx]
 */
export function isForeignPath(path, ctx) {
  if (!path || typeof path !== 'string') return false;
  const {platform} = context(ctx);
  const hasDrive = /^[A-Za-z]:[\\/]/.test(path);
  const isPosixRoot = path.startsWith('/');
  if (platform === 'win32') {
    return isPosixRoot && !hasDrive;
  }
  return hasDrive || /\\AppData\\(?:Roaming|Local)\\/i.test(path) || /^\\\\/.test(path);
}

/**
 * Whether a user-entered source directory is a fully qualified path on *this*
 * platform. `path.isAbsolute()` cannot be used from the server: it answers for
 * the running OS, which is exactly the assumption being removed here.
 *
 * @param {string} path
 * @param {Ctx} [ctx]
 */
export function isAbsoluteUserPath(path, ctx) {
  if (!path || typeof path !== 'string' || path.includes('\0')) return false;
  const {platform} = context(ctx);
  if (platform === 'win32') return /^[A-Za-z]:[\\/]/.test(path) || /^\\\\[^\\]+\\/.test(path);
  return path.startsWith('/');
}

/**
 * Rewrite the home prefix of a path so a library moved between machines keeps
 * its project grouping. `C:\Users\ann\projects\x` on a machine whose home is
 * `/Users/bob` yields `/Users/bob/projects/x`.
 *
 * @param {string} path
 * @param {Ctx} [ctx]
 */
export function rebaseHome(path, ctx) {
  const {home, platform} = context(ctx);
  if (!path || typeof path !== 'string') return path;
  const normalized = path.replace(/\\/g, '/');
  const homePatterns = [
    /^[A-Za-z]:\/Users\/[^/]+/i,
    /^\/Users\/[^/]+/,
    /^\/home\/[^/]+/,
    /^[A-Za-z]:\/Documents and Settings\/[^/]+/i,
  ];
  const matched = homePatterns.find((re) => re.test(normalized));
  if (!matched) return path;
  const rest = normalized.replace(matched, '');
  const rebased = home.replace(/\\/g, '/') + rest;
  return platform === 'win32' ? rebased.replace(/\//g, '\\') : rebased;
}
