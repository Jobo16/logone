import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

/** CI and fresh checkouts do not commit public/ui. Build it before serving the workbench. */
export function ensureWorkbench(root) {
  if (existsSync(resolve(root, 'public/ui/index.html'))) return;
  console.log('workbench bundle missing; npm run build:ui');
  execFileSync('npm', ['run', 'build:ui'], {cwd: root, stdio: 'inherit'});
}
