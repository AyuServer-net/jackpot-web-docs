import assert from 'node:assert/strict';
import test from 'node:test';
import {isValidPatchNoteSlug, readPatchNote, readPatchNotesList} from '../functions/_patch-notes.mjs';

const note = (overrides = {}) => ({
  slug: 'life-1-0-0',
  title: 'Life 1.0.0',
  summary: '生活鯖の更新',
  publishedAt: '2026-12-19T15:30:00.000Z',
  updatedAt: null,
  revision: 7,
  patch: {
    target: 'life',
    version: '1.0.0',
    mode: 'full',
    items: [{kind: 'add', title: '新しい機能', description: '説明です。'}],
  },
  ...overrides,
});

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {'content-type': 'application/json'},
});

test('default list request leaves target open and pins page size and offset to the Control API', async () => {
  let calledUrl;
  const result = await readPatchNotesList(new Request('https://docs.example/patch-notes'), async url => {
    calledUrl = new URL(url).toString();
    return jsonResponse({items: [note()], hasMore: true});
  });

  assert.equal(calledUrl, 'https://control.ayuserver.net/api/v1/public/patch-notes?limit=20&offset=0');
  assert.deepEqual(result, {
    kind: 'ok', target: '', offset: 0, q: '', items: [note()], hasMore: true,
  });
});

test('target, offset, and trimmed search are passed through after validation', async () => {
  let calledUrl;
  const result = await readPatchNotesList(
    new Request('https://docs.example/patch-notes?target=docs&offset=20&q=%20%E8%A8%98%E4%BA%8B%20'),
    async url => {
      calledUrl = new URL(url).toString();
      return jsonResponse({items: [], hasMore: false});
    },
  );

  assert.equal(calledUrl, 'https://control.ayuserver.net/api/v1/public/patch-notes?limit=20&offset=20&target=docs&q=%E8%A8%98%E4%BA%8B');
  assert.equal(result.kind, 'ok');
  assert.equal(result.target, 'docs');
  assert.equal(result.offset, 20);
  assert.equal(result.q, '記事');
});

test('invalid target, offset, and overlong search are rejected without fetching', async t => {
  let fetchCalls = 0;
  const fetchImpl = async () => { fetchCalls += 1; return jsonResponse({items: [], hasMore: false}); };

  for (const query of [
    '?target=unknown',
    '?offset=-1',
    '?offset=500001',
    `?q=${'a'.repeat(81)}`,
  ]) {
    const result = await readPatchNotesList(new Request(`https://docs.example/patch-notes${query}`), fetchImpl);
    assert.deepEqual(result, {kind: 'invalid-request'}, query);
  }

  assert.equal(fetchCalls, 0);
});

test('malformed Control responses and fetch failures become an unavailable result', async () => {
  const malformed = await readPatchNotesList(
    new Request('https://docs.example/patch-notes'),
    async () => jsonResponse({items: [note({slug: '<script>'})], hasMore: false}),
  );
  assert.deepEqual(malformed, {kind: 'unavailable'});

  const rejected = await readPatchNotesList(
    new Request('https://docs.example/patch-notes'),
    async () => { throw new Error('offline'); },
  );
  assert.deepEqual(rejected, {kind: 'unavailable'});
});

test('detail is returned only when the upstream slug, revision, and patch schema are valid', async () => {
  let calledUrl;
  let requestOptions;
  const result = await readPatchNote('life-1-0-0', async (url, options) => {
    calledUrl = String(url);
    requestOptions = options;
    return jsonResponse(note());
  });

  assert.equal(calledUrl, 'https://control.ayuserver.net/api/v1/public/patch-notes/life-1-0-0');
  assert.equal(requestOptions.headers['cache-control'], 'no-store');
  assert.equal('cache' in requestOptions, false);
  assert.equal(requestOptions.redirect, 'manual');
  assert.deepEqual(result, {kind: 'ok', item: note()});

  const wrongSlug = await readPatchNote('life-1-0-0', async () => jsonResponse(note({slug: 'somebody-elses-note'})));
  assert.deepEqual(wrongSlug, {kind: 'unavailable'});

  const wrongRevision = await readPatchNote('life-1-0-0', async () => jsonResponse(note({revision: '7'})));
  assert.deepEqual(wrongRevision, {kind: 'unavailable'});
});

test('invalid and missing details are distinguished from upstream failures', async () => {
  let fetchCalls = 0;
  const invalidSlug = await readPatchNote('bad/slug', async () => {
    fetchCalls += 1;
    return jsonResponse(note());
  });
  assert.deepEqual(invalidSlug, {kind: 'not-found'});
  assert.equal(fetchCalls, 0);

  const notFound = await readPatchNote('unknown-slug', async () => jsonResponse({}, 404));
  assert.deepEqual(notFound, {kind: 'not-found'});

  const moved = await readPatchNote('unknown-slug', async (url, options) => {
    assert.equal(options.redirect, 'manual');
    return Response.redirect('https://docs.example/other', 302);
  });
  assert.deepEqual(moved, {kind: 'unavailable'});

  const unavailable = await readPatchNote('unknown-slug', async () => jsonResponse({}, 503));
  assert.deepEqual(unavailable, {kind: 'unavailable'});
});

test('dotted version slugs are accepted while dot-traversal and leading/trailing dots are rejected', async () => {
  for (const slug of ['v2.0.0', '2.0.0', 'life-v2.4.1', 'ab']) {
    assert.equal(isValidPatchNoteSlug(slug), true, slug);
    let calledUrl;
    const result = await readPatchNote(slug, async url => {
      calledUrl = String(url);
      return jsonResponse(note({slug}));
    });
    assert.equal(calledUrl, `https://control.ayuserver.net/api/v1/public/patch-notes/${slug}`);
    assert.equal(result.kind, 'ok', slug);
    assert.equal(result.item.slug, slug);
  }

  let fetchCalls = 0;
  for (const slug of ['..', '.v2', 'v2.', 'v2..0', 'a', 'V2.0.0', 'a/b']) {
    assert.equal(isValidPatchNoteSlug(slug), false, slug);
    const result = await readPatchNote(slug, async () => {
      fetchCalls += 1;
      return jsonResponse(note({slug}));
    });
    assert.deepEqual(result, {kind: 'not-found'}, slug);
  }
  assert.equal(fetchCalls, 0);
});

test('hotfix mode, releaseType, services, and optional discordTitle are validated and preserved', async () => {
  const hotfixFromReleaseType = note({
    slug: 'v2.0.1',
    patch: {
      target: 'life',
      version: '2.0.1',
      mode: 'full',
      releaseType: 'hotfix',
      services: ['JackPot 生活鯖', 'PlayerPortal'],
      items: [{kind: 'fix', title: '取引同期の修正', description: '説明'}],
    },
  });
  const res1 = await readPatchNote('v2.0.1', async () => jsonResponse(hotfixFromReleaseType));
  assert.deepEqual(res1, {kind: 'ok', item: hotfixFromReleaseType});

  const hotfixFromMode = note({
    slug: 'v2.0.2',
    patch: {
      target: 'all',
      version: '2.0.2',
      mode: 'hotfix',
      services: [],
      discordTitle: 'カスタム見出し',
      items: [{kind: 'known', title: '一時無効化', description: '調査中です。'}],
    },
  });
  const res2 = await readPatchNote('v2.0.2', async () => jsonResponse(hotfixFromMode));
  assert.deepEqual(res2, {kind: 'ok', item: hotfixFromMode});

  const invalidPatches = [
    {releaseType: 'emergency'},
    {services: 'JackPot 生活鯖'},
    {services: Array.from({length: 13}, (_, i) => `Service ${i}`)},
    {services: ['']},
    {services: ['   ']},
    {services: ['a'.repeat(41)]},
    {services: ['Bad\nService']},
    {discordTitle: 'Line1\nLine2'},
    {discordTitle: 'a'.repeat(121)},
  ];
  for (const badFields of invalidPatches) {
    const candidate = note({patch: {...note().patch, ...badFields}});
    const result = await readPatchNote(candidate.slug, async () => jsonResponse(candidate));
    assert.deepEqual(result, {kind: 'unavailable'}, JSON.stringify(badFields));
  }
});
