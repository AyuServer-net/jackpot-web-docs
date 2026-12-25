import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {siteNavigation} from '../site/navigation.mjs';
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

test('list, article and error share Docs navigation without exposing staged links publicly', async t => {
  await withFetch(t, async req => jsonResponse(new URL(req.url).pathname.endsWith('/life-1-0-0')
    ? note() : {items: [note()], hasMore: false}));
  for (const local of [false, true]) {
    const nav = siteNavigation(local);
    let expected;
    for (const [path, status] of [['', 200], ['life-1-0-0', 200], ['invalid/subpage', 404]]) {
      const response = await onRequest({
        request: new Request('https://docs.example/patch-notes/' + path + '?localGuides=true'),
        params: {path},
        data: local ? {localGuides: true} : {},
      });
      assert.equal(response.status, status);
      const html = await response.text();
      const shell = [html.match(/<header[\s\S]*?<\/header>/)?.[0], html.match(/<footer[\s\S]*?<\/footer>/)?.[0]];
      assert.ok(shell.every(Boolean));
      expected ??= shell;
      assert.deepEqual(shell, expected);
      assert.equal(html.includes('href="/docs/'), local);
      assert.equal(html.includes('ドキュメント（準備中）'), !local);
      assert.match(shell[0], /href="\/patch-notes" aria-current="page"/);
      assert.ok(shell[0].includes(nav.navbar.title));
      for (const link of nav.navbar.items) assert.ok(shell[0].includes(link.label));
      for (const group of nav.footer.links) {
        for (const link of group.items) assert.ok(shell[1].includes(link.label));
      }
      assert.doesNotMatch(html, /href="pathname:/);
      assert.match(html, /href="\/docs-theme.css"/);
      assert.match(html, /<script src="\/site-theme.js"><\/script>/);
      assert.match(response.headers.get('content-security-policy'), /script-src 'self';/);
    }
  }
});

test('dotted version URLs route cleanly and reject dot-traversal slugs', async t => {
  let fetchCalls = 0;
  await withFetch(t, async upstream => {
    fetchCalls += 1;
    assert.equal(upstream.url, 'https://control.ayuserver.net/api/v1/public/patch-notes/v2.0.0');
    return jsonResponse(note({
      slug: 'v2.0.0',
      title: '春の大型アップデート',
      patch: {
        target: 'life',
        version: '2.0.0',
        mode: 'full',
        releaseType: 'patch',
        services: ['JackPot 生活鯖', 'PlayerPortal'],
        items: [{kind: 'add', title: '新マップ', description: '詳細は https://docs.ayuserver.net/docs/join を参照してください。'}],
      },
    }));
  });

  for (const bad of ['..', '.v2', 'v2.', 'v2..0']) {
    const res = await onRequest({
      request: new Request('https://docs.example/patch-notes/' + bad),
      params: {path: bad},
    });
    assert.equal(res.status, 404, bad);
  }
  assert.equal(fetchCalls, 0);

  const ok = await onRequest({
    request: new Request('https://docs.example/patch-notes/v2.0.0'),
    params: {path: ['v2.0.0']},
  });
  const html = await ok.text();
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('x-ayu-patch-slug'), 'v2.0.0');
  assert.match(html, /data-accent="update"/);
  assert.match(html, /🚀<\/span> パッチノート <span class="heading-version">v2\.0\.0<\/span>/);
  assert.match(html, /class="entry-subtitle">春の大型アップデート</);
  assert.match(html, /class="service-chip">JackPot 生活鯖<\/span>/);
  assert.match(html, /class="service-chip">PlayerPortal<\/span>/);
  assert.doesNotMatch(html, /AyuServer パッチノート/);
  assert.doesNotMatch(html, /\sstyle=/i);
});

test('detail renders categories in canonical order, omits empty ones, and renders hotfix compact layout', async t => {
  const mixedUpdate = note({
    slug: 'v2.1.0',
    title: 'パッチノート v2.1.0',
    summary: '概要に `/spawn` と https://docs.ayuserver.net/guide を含みます。',
    updatedAt: '2026-12-20T01:00:00.000Z',
    patch: {
      target: 'life',
      version: 'v2.1.0',
      mode: 'full',
      releaseType: 'patch',
      services: [],
      items: [
        {kind: 'del', title: '旧イベント削除', description: '旧エリアを撤去しました。'},
        {kind: 'fix', title: 'ログイン不具合', description: '再接続時のエラーを解消。'},
        {kind: 'add', title: '釣り図鑑拡張', description: '`/fish` で確認できます。'},
        {kind: 'improve', title: 'チャンク読込最適化', description: '遅延を軽減。'},
      ],
    },
  });

  await withFetch(t, async () => jsonResponse(mixedUpdate));
  const updateRes = await onRequest({
    request: new Request('https://docs.example/patch-notes/v2.1.0'),
    params: {path: 'v2.1.0'},
  });
  const updateHtml = await updateRes.text();
  assert.equal(updateRes.status, 200);
  // Title matches unified heading, so no redundant subtitle.
  assert.doesNotMatch(updateHtml, /class="entry-subtitle"/);
  // Empty services falls back to target label.
  assert.match(updateHtml, /class="service-chip">JackPot 生活鯖<\/span>/);
  // Canonical category order: add -> improve -> fix -> del; chg & known omitted.
  const idxAdd = updateHtml.indexOf('data-kind="add"');
  const idxImprove = updateHtml.indexOf('data-kind="improve"');
  const idxFix = updateHtml.indexOf('data-kind="fix"');
  const idxDel = updateHtml.indexOf('data-kind="del"');
  assert.ok(idxAdd > 0 && idxAdd < idxImprove && idxImprove < idxFix && idxFix < idxDel);
  assert.equal(updateHtml.includes('変更・調整'), false);
  assert.equal(updateHtml.includes('無効化・注意'), false);
  assert.match(updateHtml, /不具合や気づいた点があれば、Discord の報告チャンネルまでお知らせください。/);
  assert.match(updateHtml, /← パッチノート一覧へ戻る/);
  assert.match(updateHtml, /2026\/12\/20<\/time> 適用/);
  assert.match(updateHtml, /更新 <time datetime="2026-12-20T01:00:00\.000Z">2026\/12\/20<\/time>/);

  const incidentHotfix = note({
    slug: 'v2.1.1',
    title: '緊急修正のお知らせ',
    patch: {
      target: 'portal',
      version: '2.1.1',
      mode: 'full',
      releaseType: 'hotfix',
      services: ['PlayerPortal', 'Status API'],
      items: [
        {kind: 'known', title: '出品機能を一時停止', description: '調査完了まで無効化しています。'},
        {kind: 'fix', title: '残高表示のズレ修正', description: '即時反映されるように修正。'},
      ],
    },
  });
  await withFetch(t, async () => jsonResponse(incidentHotfix));
  const hotfixRes = await onRequest({
    request: new Request('https://docs.example/patch-notes/v2.1.1'),
    params: {path: 'v2.1.1'},
  });
  const hotfixHtml = await hotfixRes.text();
  assert.equal(hotfixRes.status, 200);
  assert.match(hotfixHtml, /data-accent="incident"/);
  assert.match(hotfixHtml, /🩹<\/span> ホットフィックス <span class="heading-version">v2\.1\.1<\/span>/);
  assert.match(hotfixHtml, /class="hotfix-block"/);
  assert.match(hotfixHtml, /class="release-badge release-badge--incident">ホットフィックス<\/span>/);
  assert.match(hotfixHtml, /class="service-chip">PlayerPortal<\/span>/);
  assert.match(hotfixHtml, /class="service-chip">Status API<\/span>/);
  assert.ok(hotfixHtml.indexOf('data-kind="fix"') < hotfixHtml.indexOf('data-kind="known"'));

  const fixHotfix = note({
    slug: 'v2.1.2',
    title: '軽微修正',
    patch: {
      target: 'life',
      version: '',
      mode: 'hotfix',
      items: [{kind: 'fix', title: '表示崩れ修正', description: 'チャット欄を修正。'}],
    },
  });
  await withFetch(t, async () => jsonResponse(fixHotfix));
  const fixHotfixRes = await onRequest({
    request: new Request('https://docs.example/patch-notes/v2.1.2'),
    params: {path: 'v2.1.2'},
  });
  const fixHotfixHtml = await fixHotfixRes.text();
  assert.equal(fixHotfixRes.status, 200);
  assert.match(fixHotfixHtml, /data-accent="fix"/);
  assert.match(fixHotfixHtml, /🩹<\/span> ホットフィックス<\/h1>/);
});

test('rich text renders inline code and safe https links while blocking XSS and unsafe schemes', async t => {
  const hostile = note({
    slug: 'v2.2.0',
    title: '<b>XSS</b>',
    summary: [
      'コマンド `/home` と `<img src=x onerror=alert(1)>` を確認。',
      '安全リンク: (https://docs.ayuserver.net/docs/join?tab=1&lang=ja)。[公式ガイド](https://docs.ayuserver.net/guide) [`CLI`](https://docs.ayuserver.net/cli)',
      '危険: javascript:alert(1) data:text/html,<script>alert(1)</script> http://insecure.example/a javascript:https://evil.example/x http://https://nested.example non-https://prefixed.example',
    ].join('\n'),
    patch: {
      target: 'docs',
      version: '2.2.0',
      mode: 'full',
      releaseType: null,
      services: null,
      items: [{
        kind: 'fix',
        title: '`<script>bad()</script>` と https://docs.ayuserver.net/patch-notes/v2.2.0',
        description: [
          '詳細 https://portal.ayuserver.net/profile" onclick="alert(1) と `https://code-only.example` と <svg onload=alert(1)>',
          '不正: https://@evil.example/x https://:@evil.example/x https://127.0.0.1/admin https://localhost/x https://evil.example./x https://docs.ayuserver.net:0/x https://docs.ayuserver.net:/x https://bad_host.example/x',
          '偽装: [https://docs.ayuserver.net/login](https://evil.example/phish) ``https://doubletick.example``',
        ].join('\n'),
      }],
    },
  });

  await withFetch(t, async () => jsonResponse(hostile));
  const res = await onRequest({
    request: new Request('https://docs.example/patch-notes/v2.2.0'),
    params: {path: 'v2.2.0'},
  });
  const html = await res.text();
  assert.equal(res.status, 200);
  // Safe inline code and escaped HTML inside code
  assert.match(html, /<code class="inline-code">\/home<\/code>/);
  assert.match(html, /<code class="inline-code">&lt;img src=x onerror=alert\(1\)&gt;<\/code>/);
  assert.match(html, /<code class="inline-code">&lt;script&gt;bad\(\)&lt;\/script&gt;<\/code>/);
  assert.match(html, /<code class="inline-code">https:\/\/code-only\.example<\/code>/);
  // Safe https bare & markdown links (including inline code in label) with punctuation stripped
  assert.match(html, /<a class="rich-link" href="https:\/\/docs\.ayuserver\.net\/docs\/join\?tab=1&amp;lang=ja" target="_blank" rel="noopener noreferrer">https:\/\/docs\.ayuserver\.net\/docs\/join\?tab=1&amp;lang=ja<\/a>\)/);
  assert.match(html, /<a class="rich-link" href="https:\/\/docs\.ayuserver\.net\/guide" target="_blank" rel="noopener noreferrer">公式ガイド<\/a>/);
  assert.match(html, /<a class="rich-link" href="https:\/\/docs\.ayuserver\.net\/cli" target="_blank" rel="noopener noreferrer"><code class="inline-code">CLI<\/code><\/a>/);
  assert.match(html, /<a class="rich-link" href="https:\/\/portal\.ayuserver\.net\/profile" target="_blank" rel="noopener noreferrer">https:\/\/portal\.ayuserver\.net\/profile<\/a>&quot; onclick=&quot;alert\(1\)/);
  // item.title allows inline code but does not auto-link URLs
  assert.doesNotMatch(html, /class="rich-link" href="https:\/\/docs\.ayuserver\.net\/patch-notes\/v2\.2\.0"/);
  // Unsafe schemes, spoofed labels, bad hosts/ports, multi-backticks, and injected HTML tags completely neutralized
  for (const blocked of [
    /href="javascript:/i,
    /href="data:/i,
    /href="http:\/\//i,
    /href="https:\/\/evil\.example/i,
    /href="https:\/\/nested\.example/i,
    /href="https:\/\/prefixed\.example/i,
    /href="https:\/\/@evil\.example/i,
    /href="https:\/\/:@evil\.example/i,
    /href="https:\/\/127\.0\.0\.1/i,
    /href="https:\/\/localhost/i,
    /href="https:\/\/docs\.ayuserver\.net:0/i,
    /href="https:\/\/docs\.ayuserver\.net:\//i,
    /href="https:\/\/bad_host\.example/i,
    /href="https:\/\/doubletick\.example/i,
    /href="https:\/\/code-only\.example/i,
    /<img\s+src=x/i,
    /<svg\s+onload=/i,
    /<script>alert/i,
    /\sstyle=/i,
  ]) {
    assert.doesNotMatch(html, blocked);
  }
});
