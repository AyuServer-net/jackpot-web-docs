import assert from 'node:assert/strict';
import test from 'node:test';
import {copyCommand, readProgress, saveProgress} from '../src/components/asid-register.mjs';

const steps = [{id: 'mc-code'}, {id: 'discord-panel'}];

test('only known, explicitly completed steps are restored', () => {
  const values = new Map();
  const browser = {sessionStorage: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }};
  assert.deepEqual(readProgress(browser, steps), {});
  saveProgress(browser, {'mc-code': true, 'discord-panel': 'false', old: true});
  assert.deepEqual(readProgress(browser, steps), {'mc-code': true});
  saveProgress(browser, {'mc-code': false});
  assert.deepEqual(readProgress(browser, steps), {});
});

test('corrupt and inaccessible storage do not block the checklist', () => {
  for (const raw of ['{', 'null', '[]', 'true', '{"mc-code":1}', '{"mc-code":{}}']) {
    assert.deepEqual(readProgress({sessionStorage: {getItem: () => raw}}, steps), {});
  }
  const denied = {get sessionStorage() { throw new Error('denied'); }};
  assert.deepEqual(readProgress(denied, steps), {});
  assert.doesNotThrow(() => saveProgress(denied, {'mc-code': true}));
});

test('copy preserves the link command separator and reports unavailable or denied access', async () => {
  let written;
  const clipboard = {async writeText(text) { written = text; }};
  assert.equal(await copyCommand({navigator: {clipboard}}, '/asid link '), true);
  assert.equal(written, '/asid link ');
  clipboard.writeText = async () => { throw new Error('denied'); };
  assert.equal(await copyCommand({navigator: {clipboard}}, '/asid register'), false);
  assert.equal(await copyCommand({navigator: {}}, '/asid register'), false);
});
