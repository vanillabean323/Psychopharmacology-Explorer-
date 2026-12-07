import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
test('runtime data excludes every unreviewed medication', async () => {
  const { medications } = JSON.parse(await read('data/medications.json'));
  assert.ok(Array.isArray(medications));
  assert.ok(medications.every((item) => item.reviewStatus === 'reviewed'));
});
test('runtime entry points never load the private evidence draft', async () => {
  for (const path of ['index.html','app/app.mjs','manifest.webmanifest']) {
    assert.doesNotMatch(await read(path), /evidence-draft\.json/i);
  }
});
