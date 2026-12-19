import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {onRequest} from '../functions/patch-notes/[[path]].js';

const note = (overrides = {}) => ({
  slug: 'life-1-0-0',
  title: 'Life <1.0.0>',
  summary: '追加機能 & 修正\n変更点のお知らせ',
  publishedAt: '2026-12-19T15:30:00.000Z',
  updatedAt: null,
  revision: 42,
  patch: {
    target: 'life',
    version: '1.0.0',
    mode: 'full',
    items: [{kind: 'add', title: '<script>alert(1)</script>', description: '説明 & 詳細'}],
  },
  ...overrides,
});

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {'content-type': 'application/json'},
});

async function withFetch(t, fetchImpl) {
  const previous = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  t.after(() => { globalThis.fetch = previous; });
}

test('list route renders Hub data as HTML with no-store response headers', async t => {
  let calledUrl;
  await withFetch(t, async upstream => {
    calledUrl = upstream.url;
    assert.equal(upstream.headers.get('cache-control'), 'no-store');
    assert.equal(upstream.headers.get('user-agent'), 'AyuServer-Docs/1.0');
    return jsonResponse({items: [note()], hasMore: false});
  });

  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes'),
    params: {path: ''},
  });
  const html = await response.text();

  assert.equal(calledUrl, 'https://hub.ayuserver.net/api/v1/public/patch-notes?limit=20&offset=0');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html; charset=utf-8$/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(html, /パッチノート/);
  assert.match(html, /Life &lt;1\.0\.0&gt;/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
});

test('successful detail returns the revision and slug headers with escaped plain text', async t => {
  let calledUrl;
  await withFetch(t, async upstream => {
    calledUrl = upstream.url;
    assert.equal(upstream.redirect, 'manual');
    return jsonResponse(note());
  });

  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes/life-1-0-0'),
    params: {path: ['life-1-0-0']},
  });
  const html = await response.text();

  assert.equal(calledUrl, 'https://hub.ayuserver.net/api/v1/public/patch-notes/life-1-0-0');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-ayu-patch-revision'), '42');
  assert.equal(response.headers.get('x-ayu-patch-slug'), 'life-1-0-0');
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /説明 &amp; 詳細/);
});

test('missing details return a real 404 without publication headers or redirects', async t => {
  await withFetch(t, async () => jsonResponse({}, 404));
  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes/unknown-slug'),
    params: {path: 'unknown-slug'},
  });

  assert.equal(response.status, 404);
  assert.equal(response.headers.get('location'), null);
  assert.equal(response.headers.get('x-ayu-patch-revision'), null);
  assert.equal(response.headers.get('x-ayu-patch-slug'), null);
  assert.match(await response.text(), /記事が見つかりません/);
});

test('invalid nested slugs and upstream outages fail closed', async t => {
  let fetchCalls = 0;
  await withFetch(t, async () => { fetchCalls += 1; return jsonResponse({}, 503); });

  const invalid = await onRequest({
    request: new Request('https://docs.example/patch-notes/a/b'),
    params: {path: 'a/b'},
  });
  assert.equal(invalid.status, 404);
  assert.equal(fetchCalls, 0);

  const unavailable = await onRequest({
    request: new Request('https://docs.example/patch-notes/life-1-0-0'),
    params: {path: 'life-1-0-0'},
  });
  assert.equal(unavailable.status, 503);
  assert.equal(unavailable.headers.get('x-ayu-patch-source'), 'http-503');
  assert.equal(unavailable.headers.get('x-ayu-patch-revision'), null);
});

test('invalid list parameters return 400 without calling Hub', async t => {
  let fetchCalls = 0;
  await withFetch(t, async () => { fetchCalls += 1; return jsonResponse({items: [], hasMore: false}); });
  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes?offset=500001'),
    params: {path: ''},
  });

  assert.equal(response.status, 400);
  assert.equal(fetchCalls, 0);
});

test('Cloudflare applies Functions only to patch-note routes and redirects legacy URLs to the list', () => {
  const routes = JSON.parse(readFileSync(new URL('../static/_routes.json', import.meta.url), 'utf8'));
  const redirects = readFileSync(new URL('../static/_redirects', import.meta.url), 'utf8').trim().split(/\r?\n/);

  assert.deepEqual(routes, {version: 1, include: ['/patch-notes', '/patch-notes/*'], exclude: []});
  assert.deepEqual(redirects, [
    '/blog /patch-notes 301',
    '/blog/ /patch-notes 301',
    '/blog/patch/1.0.0 /patch-notes 301',
    '/blog/patch/1.0.0/ /patch-notes 301',
    '/blog/patch/1.0.1 /patch-notes 301',
    '/blog/patch/1.0.1/ /patch-notes 301',
  ]);
});
