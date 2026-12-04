import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LOCAL_SOURCES} from '../src/adapters.js';
import {defaultSources} from '../src/source-defaults.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('LOCAL_SOURCES matches source-defaults and server API pattern', async () => {
  const defaults = defaultSources().map((s) => s.id);
  for (const id of LOCAL_SOURCES) {
    assert(defaults.includes(id), `missing defaultSources entry: ${id}`);
  }
  const server = await readFile(join(root, 'src/server.js'), 'utf8');
  const match = server.match(/\\\/api\\\/sources\\\/\(([\w-]+(?:\|[\w-]+)+)\)/);
  assert(match, 'server sources route regex not found');
  const allowed = match[1].split('|');
  for (const id of LOCAL_SOURCES) {
    assert(allowed.includes(id), `add ${id} to server.js /api/sources/ regex`);
  }
});

test('adapter contract doc references typedef module', async () => {
  const doc = await readFile(join(root, 'docs/ADAPTER-CONTRACT.md'), 'utf8');
  assert(doc.includes('adapters.typedef.js'));
  assert(doc.includes('LOCAL_SOURCES'));
});