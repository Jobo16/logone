import test from 'node:test';
import assert from 'node:assert/strict';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {
  appDataDir,
  defaultSourcePath,
  isAbsoluteUserPath,
  isForeignPath,
  rebaseHome,
  sourcePathCandidates,
} from '../src/platform.mjs';
import {defaultSources, ensureDefaultSources} from '../src/source-defaults.js';
import {projectKeyFromPath} from '../src/library-shelf.mjs';
import {buildWindowsAgent, buildWindowsLauncher} from '../scripts/service.mjs';

const WIN = {platform: 'win32', home: 'C:\\Users\\ann', env: {}};

test('app data root follows the platform convention', () => {
  assert.equal(appDataDir({platform: 'darwin', home: '/Users/ann', env: {}}), '/Users/ann/Library/Application Support');
  assert.equal(appDataDir({platform: 'win32', home: 'C:\\Users\\ann', env: {}}), 'C:\\Users\\ann\\AppData\\Roaming');
  assert.equal(appDataDir({platform: 'win32', home: 'C:\\Users\\ann', env: {APPDATA: 'D:\\roam'}}), 'D:\\roam');
  assert.equal(appDataDir({platform: 'linux', home: '/home/ann', env: {}}), '/home/ann/.config');
});

test('dot-directory tools resolve under the same home on every OS', () => {
  assert.deepEqual(sourcePathCandidates('cursor', {platform: 'darwin', home: '/Users/ann'}), ['/Users/ann/.cursor']);
  assert.deepEqual(sourcePathCandidates('cursor', WIN), ['C:\\Users\\ann\\.cursor']);
  assert.deepEqual(sourcePathCandidates('claude-code', WIN), ['C:\\Users\\ann\\.claude\\projects']);
  assert.deepEqual(sourcePathCandidates('antigravity', WIN), ['C:\\Users\\ann\\.gemini\\antigravity']);
});

test('desktop apps follow the roaming profile instead of ~/Library on Windows', () => {
  const candidates = sourcePathCandidates('grok-bot', WIN);
  assert.equal(candidates[0], 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot');
  assert.ok(candidates.includes('C:\\Users\\ann\\AppData\\Local\\Grok Bot'));
  assert.ok(!candidates.some((path) => path.includes('Library')));
  assert.deepEqual(
    sourcePathCandidates('grok-bot', {platform: 'darwin', home: '/Users/ann'}),
    ['/Users/ann/Library/Application Support/Grok Bot'],
  );
});

test('default path prefers an existing directory but still suggests one', () => {
  const ctx = {...WIN, exists: () => false};
  assert.equal(defaultSourcePath('grok-bot', ctx), 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot');
  const local = 'C:\\Users\\ann\\AppData\\Local\\Grok Bot';
  assert.equal(defaultSourcePath('grok-bot', {...WIN, exists: (path) => path === local}), local);
  assert.equal(defaultSourcePath('unknown-source', WIN), '');
});

test('absolute-path validation follows the target platform', () => {
  assert.equal(isAbsoluteUserPath('/Users/ann', {platform: 'darwin'}), true);
  assert.equal(isAbsoluteUserPath('C:\\Users\\ann', {platform: 'darwin'}), false);
  assert.equal(isAbsoluteUserPath('C:\\Users\\ann', {platform: 'win32'}), true);
  assert.equal(isAbsoluteUserPath('C:/Users/ann', {platform: 'win32'}), true);
  assert.equal(isAbsoluteUserPath('\\\\nas\\share', {platform: 'win32'}), true);
  assert.equal(isAbsoluteUserPath('/Users/ann', {platform: 'win32'}), false);
  assert.equal(isAbsoluteUserPath('', {platform: 'win32'}), false);
  assert.equal(isAbsoluteUserPath('C:\\a\0b', {platform: 'win32'}), false);
});

test('paths written by the other OS are recognised as foreign', () => {
  const macPath = '/Users/ann/Library/Application Support/Grok Bot';
  assert.equal(isForeignPath(macPath, {platform: 'win32'}), true);
  assert.equal(isForeignPath(macPath, {platform: 'darwin'}), false);
  assert.equal(isForeignPath('C:\\Users\\ann\\AppData\\Roaming\\Grok Bot', {platform: 'win32'}), false);
  assert.equal(isForeignPath('C:\\Users\\ann\\AppData\\Roaming\\Grok Bot', {platform: 'darwin'}), true);
  assert.equal(isForeignPath('\\\\nas\\share', {platform: 'darwin'}), true);
});

test('a library moved between machines regroups projects by the new home', () => {
  assert.equal(rebaseHome('C:\\Users\\ann\\projects\\x', {platform: 'darwin', home: '/Users/bob'}), '/Users/bob/projects/x');
  assert.equal(rebaseHome('/home/ann/projects/x', {platform: 'darwin', home: '/Users/bob'}), '/Users/bob/projects/x');
  assert.equal(rebaseHome('D:\\work\\x', {platform: 'win32', home: 'C:\\Users\\bob'}), 'D:\\work\\x');
});

test('windows cwd logs shelf by project, not by the drive path', () => {
  assert.equal(projectKeyFromPath('codex', 'C:\\Users\\ann\\.codex\\sessions\\rollout-2026-11-19T17-24-37-u.jsonl', 'C:\\Users\\ann\\projects\\demo'), 'cwd:projects/demo');
  assert.equal(projectKeyFromPath('codex', 'C:\\Users\\ann\\.codex\\sessions\\rollout-2026-11-19T17-24-37-u.jsonl', 'D:\\work\\app'), 'cwd:work/app');
});

test('the running platform resolves the real home directory', () => {
  assert.deepEqual(sourcePathCandidates('workbuddy'), [join(homedir(), '.workbuddy')]);
  assert.equal(projectKeyFromPath('codex', 'x.jsonl', join(homedir(), 'projects', 'demo')), 'cwd:projects/demo');
});

test('a macOS source path is re-pointed after moving the library to Windows', () => {
  const store = fakeStore([{id: 'grok-bot', path: 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot', enabled: true}]);
  ensureDefaultSources(store, {...WIN, exists: (path) => path.endsWith('Grok Bot') && path.startsWith('C:')});
  assert.equal(store.setting.find((s) => s.id === 'grok-bot').path, 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot');
});

test('a foreign path is rewritten and the original kept for audit', () => {
  const macPath = '/Users/ann/Library/Application Support/Grok Bot';
  const store = fakeStore([{id: 'grok-bot', path: macPath, enabled: true}]);
  ensureDefaultSources(store, {...WIN, exists: (path) => path === 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot'});
  const grok = store.setting.find((s) => s.id === 'grok-bot');
  assert.equal(grok.path, 'C:\\Users\\ann\\AppData\\Roaming\\Grok Bot');
  assert.equal(grok.previousPath, macPath);
  assert.equal(grok.enabled, true, 'enablement survives the rewrite');
});

test('a path the user chose on this machine is never rewritten', () => {
  const store = fakeStore([{id: 'cursor', path: 'E:\\my\\cursor-backup', enabled: true}]);
  ensureDefaultSources(store, {...WIN, exists: (path) => path.endsWith('.cursor')});
  assert.equal(store.setting.find((s) => s.id === 'cursor').path, 'E:\\my\\cursor-backup');
});

test('upgrades register new source slots without enabling them', () => {
  const store = fakeStore([{id: 'workbuddy', path: 'C:\\Users\\ann\\.workbuddy', enabled: true}]);
  ensureDefaultSources(store, {...WIN, exists: (path) => path.startsWith('C:')});
  const added = store.setting.filter((s) => s.id !== 'workbuddy');
  assert.ok(added.length >= 4);
  assert.ok(added.every((s) => s.enabled === false));
  assert.equal(store.writes, 1, 'one write, not one per slot');
});

test('empty settings get the full default set', () => {
  const store = fakeStore([]);
  ensureDefaultSources(store, {...WIN, exists: () => false});
  assert.deepEqual(defaultSources({...WIN, exists: () => false}).map((s) => s.id), store.setting.map((s) => s.id));
  assert.equal(store.setting.find((s) => s.id === 'workbuddy').enabled, true);
  assert.equal(store.setting.find((s) => s.id === 'codex').enabled, false);
});

test('the windows watchdog restarts after a crash and stops after a clean exit', () => {
  const cmd = buildWindowsAgent({node: 'C:\\Program Files\\nodejs\\node.exe', script: 'C:\\app\\src\\server.js', cwd: 'C:\\app', log: 'C:\\logs\\server.log', port: 47821});
  assert.ok(cmd.includes('\r\n'), 'batch files need CRLF');
  assert.ok(cmd.includes('set "KB_ARCHIVE_PORT=47821"'));
  assert.ok(cmd.includes('cd /d "C:\\app"'));
  assert.ok(cmd.includes('"C:\\Program Files\\nodejs\\node.exe" "C:\\app\\src\\server.js" >> "C:\\logs\\server.log" 2>&1'));
  assert.ok(cmd.includes('if not "%ERRORLEVEL%"=="0" goto logone-retry'));
  assert.ok(cmd.includes('exit /b 0'), 'a clean exit must end the loop');
  assert.ok(cmd.includes('ping -n 11 127.0.0.1'), 'timeout needs a console; ping does not');
  assert.ok(!cmd.includes('\n\n'), 'no blank CRLF pairs');
});

test('the startup-folder fallback launches hidden', () => {
  const vbs = buildWindowsLauncher({cmd: 'C:\\Users\\ann\\AppData\\Local\\logone\\agent\\logone-agent.cmd'});
  assert.ok(vbs.includes('CreateObject("WScript.Shell")'));
  assert.ok(vbs.includes('sh.Run """C:\\Users\\ann'), 'path is quoted for spaces');
  assert.ok(vbs.includes(', 0, False'), 'window style 0 hides the console');
});

function fakeStore(initial) {
  let value = initial;
  return {
    writes: 0,
    get setting() {
      return value;
    },
    getSetting(_key, fallback) {
      return value.length ? value : fallback;
    },
    setSetting(_key, next) {
      value = next;
      this.writes += 1;
    },
  };
}
