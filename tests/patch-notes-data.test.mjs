import assert from 'node:assert/strict';
import test from 'node:test';
import {readPatchNote, readPatchNotesList} from '../functions/_patch-notes.mjs';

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
