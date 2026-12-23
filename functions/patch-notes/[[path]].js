import {renderDetailPage, renderErrorPage, renderListPage} from '../../patch-notes/html.mjs';
import {isValidPatchNoteSlug, readPatchNote, readPatchNotesList} from '../_patch-notes.mjs';

const RESPONSE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'referrer-policy': 'strict-origin-when-cross-origin',
};

const FALLBACK_HTML = '<!doctype html><html lang="ja"><meta charset="utf-8"><title>パッチノート</title><h1>パッチノートを表示できません</h1><a href="/patch-notes">一覧に戻る</a></html>';

function respond(html, status = 200, extraHeaders = {}) {
  return new Response(typeof html === 'string' ? html : FALLBACK_HTML, {
    status,
    headers: {...RESPONSE_HEADERS, ...extraHeaders},
  });
}

export async function onRequest({request, params = {}, data, env}) {
  // Only the loopback staging server sets this internal flag.
  const guidesVisible = data?.localGuides === true;
  function respondWithError(result, status, source) {
    try {
      return respond(renderErrorPage(result, guidesVisible), status, status === 503 && source
        ? {'x-ayu-patch-source': source} : {});
    } catch {
      return respond(FALLBACK_HTML, status);
    }
  }


  if (request.method !== 'GET') {
    return respondWithError({kind: 'invalid-request'}, 405);
  }

  // Keep failure diagnostics local to this request. Never forward upstream bodies or errors.
  let source = 'request';
  async function fetchPublished(url, init) {
    source = 'init';
    const upstream = new Request(url, {...init, headers: {
      ...init.headers, 'user-agent': 'AyuServer-Docs/1.0',
    }});
    source = 'network';
    const response = await fetch(upstream);
    source = response.ok ? 'content' : 'http-' + response.status;
    return response;
  }

  // Catch-all routes can supply an array of matched path segments.
  const path = Array.isArray(params.path) ? params.path.join('/') : (params.path ?? '');
  if (typeof path !== 'string') return respondWithError({kind: 'not-found'}, 404);
  if (!path) {
    try {
      const result = await readPatchNotesList(request, fetchPublished, env);
      if (result.kind === 'ok') return respond(renderListPage(result, guidesVisible));
      return respondWithError(result, result.kind === 'invalid-request' ? 400 : 503, source);
    } catch {
      return respondWithError({kind: 'unavailable'}, 503, 'render');
    }
  }

  if (path.includes('/') || !isValidPatchNoteSlug(path)) {
    return respondWithError({kind: 'not-found'}, 404);
  }

  try {
    const result = await readPatchNote(path, fetchPublished, env);
    if (result.kind === 'not-found') return respondWithError(result, 404);
    if (result.kind !== 'ok') return respondWithError(result, 503, source);

    const {item} = result;
    const response = respond(renderDetailPage(result, guidesVisible), 200, {
      'x-ayu-patch-revision': String(item.revision),
      'x-ayu-patch-slug': item.slug,
    });
    return response;
  } catch {
    return respondWithError({kind: 'unavailable'}, 503, 'render');
  }
}
