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

test('list route renders Control data as HTML with no-store response headers', async t => {
  let calledUrl;
  await withFetch(t, async upstream => {
    calledUrl = upstream.url;
    assert.equal(upstream.headers.get('cache-control'), 'no-store');
    assert.equal(upstream.headers.get('user-agent'), 'AyuServer-Docs/1.0');
    assert.equal(upstream.headers.get('CF-Access-Client-Id'), null);
    assert.equal(upstream.headers.get('CF-Access-Client-Secret'), null);
    return jsonResponse({items: [note()], hasMore: false});
  });

  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes'),
    params: {path: ''},
  });
  const html = await response.text();

  assert.equal(calledUrl, 'https://control.ayuserver.net/api/v1/public/patch-notes?limit=20&offset=0');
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

  assert.equal(calledUrl, 'https://control.ayuserver.net/api/v1/public/patch-notes/life-1-0-0');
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

test('invalid list parameters return 400 without calling the upstream', async t => {
  let fetchCalls = 0;
  await withFetch(t, async () => { fetchCalls += 1; return jsonResponse({items: [], hasMore: false}); });
  const response = await onRequest({
    request: new Request('https://docs.example/patch-notes?offset=500001'),
    params: {path: ''},
  });

  assert.equal(response.status, 400);
  assert.equal(fetchCalls, 0);
});

test('HTTPS endpoint overrides apply to list and detail and send both Access headers together', async t => {
  const received = [];
  await withFetch(t, async upstream => {
    received.push(upstream);
    return jsonResponse(new URL(upstream.url).pathname.endsWith('/life-1-0-0')
      ? note() : {items: [note()], hasMore: false});
  });
  const base = 'https://localhost:8443/mock/public/patch-notes';
  const token = {
    PATCH_NOTES_CF_ACCESS_CLIENT_ID: 'synthetic-client-id',
    PATCH_NOTES_CF_ACCESS_CLIENT_SECRET: 'synthetic-client-secret',
  };
  const cases = [
    ['', token],
    ['life-1-0-0', token],
    ['', {PATCH_NOTES_CF_ACCESS_CLIENT_ID: token.PATCH_NOTES_CF_ACCESS_CLIENT_ID}],
    ['', {PATCH_NOTES_CF_ACCESS_CLIENT_SECRET: token.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET}],
  ];
  for (const [index, [path, credentials]] of cases.entries()) {
    const response = await onRequest({
      request: new Request('https://docs.example/patch-notes/' + path),
      params: {path},
      env: {PATCH_NOTES_API_BASE: base + '/', ...credentials},
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('CF-Access-Client-Id'), null);
    assert.equal(response.headers.get('CF-Access-Client-Secret'), null);
    assert.doesNotMatch(await response.text(), /synthetic-client-(id|secret)/);
    assert.equal(received[index].url, base + (path ? '/' + path : '?limit=20&offset=0'));
    assert.equal(received[index].headers.get('CF-Access-Client-Id'), index < 2 ? token.PATCH_NOTES_CF_ACCESS_CLIENT_ID : null);
    assert.equal(received[index].headers.get('CF-Access-Client-Secret'), index < 2 ? token.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET : null);
  }
});

test('unsafe upstream overrides return 503 without any requests', async t => {
  let fetchCalls = 0;
  await withFetch(t, async () => { fetchCalls += 1; return jsonResponse({}); });
  for (const base of [
    'http://localhost:8443/patch-notes', '//control.example/patch-notes',
    'https:///control.example/patch-notes', 'https://user:pass@control.example/patch-notes',
    'https://control.example', 'https://control.example/patch-notes?',
    'https://control.example/patch-notes#test', 'https://control.example/api/../patch-notes',
    'https://control.example/api/%2e%2e/patch-notes', 'https://control.example\\patch-notes',
    'https://control.example/patch-notes\n',
  ]) {
    for (const path of ['', 'life-1-0-0']) {
      const response = await onRequest({
        request: new Request('https://docs.example/patch-notes/' + path), params: {path},
        env: {PATCH_NOTES_API_BASE: base},
      });
      assert.equal(response.status, 503, base);
    }
  }
  assert.equal(fetchCalls, 0);
});

test('Access credentials stay upstream on redirects and errors', async t => {
  const env = {
    PATCH_NOTES_CF_ACCESS_CLIENT_ID: 'synthetic-client-id',
    PATCH_NOTES_CF_ACCESS_CLIENT_SECRET: 'synthetic-client-secret',
  };
  let fetchCalls = 0;
  await withFetch(t, async upstream => {
    fetchCalls += 1;
    assert.equal(upstream.redirect, 'manual');
    assert.equal(upstream.headers.get('CF-Access-Client-Secret'), env.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET);
    if (fetchCalls === 1) return new Response(env.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET, {
      status: 302, headers: {location: 'https://redirect.example/' + env.PATCH_NOTES_CF_ACCESS_CLIENT_ID},
    });
    throw new Error(env.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET);
  });
  for (const source of ['http-302', 'network']) {
    const response = await onRequest({request: new Request('https://docs.example/patch-notes'), env});
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('x-ayu-patch-source'), source);
    assert.equal(response.headers.get('location'), null);
    assert.doesNotMatch(await response.text(), /synthetic-client-(id|secret)/);
  }
  assert.equal(fetchCalls, 2);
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
