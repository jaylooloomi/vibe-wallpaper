import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('runtime artwork has a complete, independently verifiable manifest', () => {
  const root = new URL('../../runtime/artwork/', import.meta.url);
  const { files } = JSON.parse(readFileSync(new URL('manifest.json', root)));
  const names = files.map(entry => entry.path).sort();
  assert.deepEqual(names, readdirSync(new URL('assets/', root)).map(n => 'assets/' + n).sort());
  assert.ok(names.includes('assets/FONT-LICENSE.txt'));
  assert.ok(names.filter(n => n.endsWith('.png')).length >= 7);
  for (const entry of files) {
    const data = readFileSync(new URL(entry.path, root));
    assert.equal(data.length, entry.bytes, entry.path);
    assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, entry.path);
  }
});
