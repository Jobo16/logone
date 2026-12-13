import {mkdirSync, existsSync, statSync} from 'node:fs';
import {join} from 'node:path';

/** `20261213-184500`, local time — sortable, no spaces. */
export function backupStamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`;
}

/**
 * Consistent snapshot via `VACUUM INTO`.
 * Copying the file with `cp` is wrong under WAL: it can capture a half-applied
 * transaction, and the -wal sidecar holds committed pages.
 *
 * @param {{exec: (sql: string) => unknown}} db
 * @param {{dir: string, now?: Date}} options
 * @returns {{path: string, bytes: number}}
 */
export function backupDatabase(db, {dir, now = new Date()}) {
  if (!dir) throw new Error('备份目录不能为空');
  mkdirSync(dir, {recursive: true, mode: 0o700});
  const stamp = backupStamp(now);
  let target = join(dir, `library-${stamp}.sqlite`);
  for (let i = 2; existsSync(target); i += 1) target = join(dir, `library-${stamp}-${i}.sqlite`);
  // VACUUM INTO takes a string literal; double the quotes instead of binding.
  db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  return {path: target, bytes: statSync(target).size};
}
