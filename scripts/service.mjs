#!/usr/bin/env node
/**
 * Keep `node src/server.js` alive across logins on macOS.
 *
 * The packaged app has a login item (`src/desktop.cjs`), but it is gated on
 * `app.isPackaged` — so running from source, which is how this project is used
 * day to day, has no autostart at all. A LaunchAgent fills that gap and does not
 * need a signed .app bundle.
 */
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const LABEL = 'win.logone.agent';
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const uid = process.getuid?.() ?? 501;
const domain = `gui/${uid}`;
const plistPath = join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`);
const logDir = join(homedir(), 'Library/Logs/logone');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * @param {{node?: string, script?: string, cwd?: string, log?: string, port?: string|number}} [options]
 * @returns {string} plist XML
 */
export function buildPlist({node = process.execPath, script = join(repo, 'src/server.js'), cwd = repo, log = logDir, port} = {}) {
  const env = [
    '    <key>PATH</key>',
    `    <string>${esc(`${dirname(node)}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin`)}</string>`,
  ];
  if (port) env.push('    <key>KB_ARCHIVE_PORT</key>', `    <string>${esc(port)}</string>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${esc(node)}</string>
    <string>${esc(script)}</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${esc(cwd)}</string>
  <key>EnvironmentVariables</key>
  <dict>
${env.join('\n')}
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <dict>
    <key>SuccessfulExit</key>
    <false/>
  </dict>
  <key>ThrottleInterval</key>
  <integer>10</integer>
  <key>StandardOutPath</key>
  <string>${esc(join(log, 'server.log'))}</string>
  <key>StandardErrorPath</key>
  <string>${esc(join(log, 'server.err.log'))}</string>
</dict>
</plist>
`;
}

function launchctl(args, {allowFail = false} = {}) {  try {
    return execFileSync('launchctl', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
  } catch (error) {
    if (allowFail) return '';
    throw new Error(`launchctl ${args.join(' ')} 失败：${error.stderr?.toString().trim() || error.message}`);
  }
}

function loaded() {
  return Boolean(launchctl(['print', `${domain}/${LABEL}`], {allowFail: true}));
}

function nodeMajor(binary) {
  try {
    return Number(execFileSync(binary, ['-v'], {encoding: 'utf8'}).trim().replace(/^v/, '').split('.')[0]) || 0;
  } catch {
    return 0;
  }
}

/**
 * `package.json` requires Node >= 24, but the shell that ran this script may be
 * an older bundled runtime (IDEs ship their own). Bind the agent to a binary that
 * actually satisfies engines, otherwise the service works today and breaks after
 * an IDE upgrade.
 */
export function resolveNode(explicit) {
  const candidates = [explicit, process.env.LOGONE_NODE, process.execPath].filter(Boolean);
  try {
    candidates.push(...execFileSync('which', ['-a', 'node'], {encoding: 'utf8'}).split('\n').filter(Boolean));
  } catch {
    /* no node on PATH beyond process.execPath */
  }
  const seen = new Set();
  for (const candidate of candidates) {
    const path = String(candidate).trim();
    if (!path || seen.has(path) || !existsSync(path)) continue;
    seen.add(path);
    const major = nodeMajor(path);
    if (major >= 24) return {path, major};
  }
  return {path: process.execPath, major: nodeMajor(process.execPath)};
}

function pid() {
  const out = launchctl(['print', `${domain}/${LABEL}`], {allowFail: true});
  return out.match(/^\s*pid = (\d+)$/m)?.[1] || null;
}

async function probe(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/state`, {signal: AbortSignal.timeout(1500)});
    return response.ok;
  } catch {
    return false;
  }
}

function install({port, force, node}) {
  if (process.platform !== 'darwin') throw new Error('LaunchAgent 只适用于 macOS');
  if (existsSync(plistPath) && !force) throw new Error(`已存在 ${plistPath}，要覆盖请加 --force`);
  // The agent runs the server directly; it does not go through `npm start`, so
  // nothing builds public/ui for it.
  if (!existsSync(join(repo, 'public/ui/index.html'))) throw new Error('工作台尚未构建，先跑 npm run build:ui');
  const runtime = resolveNode(node);
  mkdirSync(logDir, {recursive: true});
  mkdirSync(dirname(plistPath), {recursive: true});
  writeFileSync(plistPath, buildPlist({port, node: runtime.path}), {mode: 0o644});
  launchctl(['bootout', `${domain}/${LABEL}`], {allowFail: true});
  launchctl(['bootstrap', domain, plistPath]);
  launchctl(['enable', `${domain}/${LABEL}`], {allowFail: true});
  return {plistPath, logDir, port, node: runtime.path, major: runtime.major};
}

async function main(argv) {
  const cmd = argv[0] || 'status';
  const force = argv.includes('--force');
  const portArg = argv.includes('--port') ? argv[argv.indexOf('--port') + 1] : process.env.KB_ARCHIVE_PORT || 47821;
  const nodeArg = argv.includes('--node') ? argv[argv.indexOf('--node') + 1] : '';

  if (cmd === 'install') {
    // A manually started server already holding the port would leave the agent
    // in a KeepAlive restart loop, so say that out loud instead of hiding it.
    if (await probe(portArg) && !loaded()) {
      throw new Error(`端口 ${portArg} 已被占用（可能是 npm start / 桌面版）。先停掉它，或换 --port。`);
    }
    const result = install({port: portArg, force, node: nodeArg});
    console.log(`已安装 LaunchAgent · ${LABEL}`);
    console.log(`  plist: ${result.plistPath}`);
    console.log(`  node:  ${result.node} (v${result.major})`);
    console.log(`  日志:  ${result.logDir}/server.log`);
    console.log(`  地址:  http://127.0.0.1:${result.port}`);
    if (result.major < 24) console.log('  ! 没有找到 Node 24+，服务可能启动失败：package.json 要求 >=24');
    console.log('登录后自动启动，崩溃后自动拉起。停止用 npm run service:uninstall。');
    return 0;
  }
  if (cmd === 'uninstall') {
    launchctl(['bootout', `${domain}/${LABEL}`], {allowFail: true});
    if (existsSync(plistPath)) rmSync(plistPath);
    console.log('已停止并移除 LaunchAgent。数据库与日志保留。');
    return 0;
  }
  if (cmd === 'restart') {
    if (!loaded()) throw new Error('未安装或不处于运行状态，先跑 npm run service:install');
    launchctl(['kickstart', '-k', `${domain}/${LABEL}`]);
    console.log('已重启服务。');
    return 0;
  }
  if (cmd === 'status') {
    const running = loaded();
    const processId = running ? pid() : null;
    console.log(JSON.stringify({
      platform: process.platform,
      installed: existsSync(plistPath),
      loaded: running,
      pid: processId,
      answering: await probe(portArg),
      plistPath,
      node: resolveNode().path,
    }, null, 2));
    return 0;
  }
  console.log('用法: node scripts/service.mjs <install|uninstall|restart|status> [--port 47821] [--node /path/to/node] [--force]');
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
    .then((code) => { process.exitCode = code; })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
