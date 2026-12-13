import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync, rmSync, existsSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {backupDatabase, backupStamp} from '../src/backup.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'logone-backup-'));

// Windows refuses to unlink a file that still has an open handle, and SQLite
// closes lazily, so a leaked `DatabaseSync` shows up as EPERM here rather than
// at the leak. maxRetries absorbs the short window the OS needs to release one.
const cleanup = (root) => rmSync(root, {recursive: true, force: true, maxRetries: 10, retryDelay: 50});

function seeded(root) {
  const db = new DatabaseSync(join(root, 'library.sqlite'));
  db.exec("CREATE TABLE conversations(id INTEGER PRIMARY KEY, title TEXT NOT NULL); INSERT INTO conversations(title) VALUES ('alpha'),('beta');");
  return db;
}

test('backup writes a consistent, openable copy with a timestamped name', () => {
  const root = temp();
  try {
    const db = seeded(root);
    const now = new Date(2026, 11, 13, 18, 45, 7);
    const result = backupDatabase(db, {dir: join(root, 'backups'), now});
    assert.equal(result.path, join(root, 'backups', 'library-20261213-184507.sqlite'));
    assert.ok(result.bytes > 0);
    db.close();
    const copy = new DatabaseSync(result.path, {readOnly: true});
    assert.equal(copy.prepare('SELECT count(*) AS n FROM conversations').get().n, 2);
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    copy.close();
  } finally {
    cleanup(root);
  }
});

test('two backups in the same second do not overwrite each other', () => {
  const root = temp();
  try {
    const db = seeded(root);
    const now = new Date(2026, 11, 13, 18, 45, 7);
    const first = backupDatabase(db, {dir: join(root, 'backups'), now});
    const second = backupDatabase(db, {dir: join(root, 'backups'), now});
    assert.notEqual(first.path, second.path);
    assert.ok(existsSync(first.path) && existsSync(second.path));
    assert.match(second.path, /-2\.sqlite$/);
    db.close();
  } finally {
    cleanup(root);
  }
});

test('stamp is sortable and backup refuses an empty directory', () => {
  assert.equal(backupStamp(new Date(2026, 0, 2, 3, 4, 5)), '20260102-030405');
  const root = temp();
  const db = seeded(root);
  try {
    assert.throws(() => backupDatabase(db, {dir: ''}), /备份目录/);
  } finally {
    db.close();
    cleanup(root);
  }
});

test('backup leaves the source database writable', () => {
  const root = temp();
  try {
    const db = seeded(root);
    backupDatabase(db, {dir: join(root, 'backups')});
    db.exec("INSERT INTO conversations(title) VALUES ('gamma')");
    assert.equal(db.prepare('SELECT count(*) AS n FROM conversations').get().n, 3);
    db.close();
    assert.ok(readFileSync(join(root, 'library.sqlite')).length > 0);
  } finally {
    cleanup(root);
  }
});
