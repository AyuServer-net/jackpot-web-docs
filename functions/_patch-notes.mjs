const CONTROL_API = 'https://control.ayuserver.net/api/v1/public/patch-notes';
const API_BASE_PATTERN = /^https:\/\/[^/?#@%\\\s]+(\/[a-z0-9._~-]+(?:\/[a-z0-9._~-]+)*\/?)$/i;
const PAGE_SIZE = 20;
const MAX_OFFSET = 500_000;

export const TARGETS = Object.freeze(['life', 'portal', 'hub', 'asid', 'docs', 'all']);

const KINDS = new Set(['add', 'chg', 'fix', 'del', 'improve', 'known']);
const MODES = new Set(['compact', 'full', 'link', 'hotfix']);
const RELEASE_TYPES = new Set(['patch', 'hotfix']);
const SLUG_PATTERN = /^(?!.*\.\.)[a-z0-9][a-z0-9.-]{0,118}[a-z0-9]$/;

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value, maxLength = 20_000) => typeof value === 'string' && value.length <= maxLength;
const singleLineControlPattern = /[\u0000-\u001f\u007f]/;
const multiLineControlPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const isSingleLineText = (value, maxLength) => isText(value, maxLength) && !singleLineControlPattern.test(value);
const isMultiLineText = (value, maxLength) => isText(value, maxLength) && !multiLineControlPattern.test(value);
const isDate = value => typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));

function isServices(value) {
  return value === undefined || value === null || (
    Array.isArray(value) &&
    value.length <= 12 &&
    value.every(service => isSingleLineText(service, 40) && service.trim().length > 0)
  );
}

function isPatch(value) {
  return isRecord(value) &&
    TARGETS.includes(value.target) &&
    isSingleLineText(value.version, 24) &&
    MODES.has(value.mode) &&
    (value.releaseType === undefined || value.releaseType === null || RELEASE_TYPES.has(value.releaseType)) &&
    isServices(value.services) &&
    (value.discordTitle === undefined || value.discordTitle === null || isSingleLineText(value.discordTitle, 120)) &&
    Array.isArray(value.items) && value.items.length >= 1 && value.items.length <= 60 &&
    value.items.every(item => isRecord(item) && KINDS.has(item.kind) &&
      isSingleLineText(item.title, 80) && item.title.length > 0 &&
      isMultiLineText(item.description, 1_200));
}

function isPatchNote(value, {requireRevision = false} = {}) {
  return isRecord(value) &&
    typeof value.slug === 'string' && SLUG_PATTERN.test(value.slug) &&
    isSingleLineText(value.title, 120) && value.title.length > 0 &&
    isMultiLineText(value.summary, 500) &&
    isDate(value.publishedAt) &&
    (value.updatedAt === null || value.updatedAt === undefined || isDate(value.updatedAt)) &&
    isPatch(value.patch) &&
    (!requireRevision || (Number.isSafeInteger(value.revision) && value.revision > 0));
}

function parseListOptions(request) {
  const url = new URL(request.url);
  const target = url.searchParams.get('target') ?? '';
  const rawOffset = url.searchParams.get('offset') ?? '0';
  const q = (url.searchParams.get('q') ?? '').trim();
  const offset = Number(rawOffset);

  if ((target !== '' && !TARGETS.includes(target)) || !/^(?:0|[1-9]\d*)$/.test(rawOffset) ||
      !Number.isSafeInteger(offset) || offset > MAX_OFFSET || q.length > 80) {
    return null;
  }

  return {target, offset, q};
}

function patchApiUrl(env) {
  const base = env?.PATCH_NOTES_API_BASE ?? CONTROL_API;
  const match = typeof base === 'string' && API_BASE_PATTERN.exec(base);
  if (!match || match[0] !== base) return null;
  const url = new URL(base);
  // Reject path traversal before using the endpoint for both list and detail requests.
  if (url.pathname !== match[1]) return null;
  url.pathname = url.pathname.replace(/\/$/, '');
  return url;
}

async function getJson(url, fetchImpl, env) {
  const headers = {accept: 'application/json', 'cache-control': 'no-store'};
  const clientId = env?.PATCH_NOTES_CF_ACCESS_CLIENT_ID;
  const clientSecret = env?.PATCH_NOTES_CF_ACCESS_CLIENT_SECRET;
  if (typeof clientId === 'string' && clientId.trim() &&
      typeof clientSecret === 'string' && clientSecret.trim()) {
    headers['CF-Access-Client-Id'] = clientId;
    headers['CF-Access-Client-Secret'] = clientSecret;
  }
  // Some Pages runtimes reject RequestInit.cache. Both public endpoints
  // and this page also set Cache-Control: no-store on their responses.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetchImpl.call(globalThis, String(url), {
      method: 'GET',
      headers,
      // Return redirects to the status check below without following them.
      redirect: 'manual',
      signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      return {ok: false, status: response.status};
    }
    return {ok: true, data: await response.json()};
  } catch {
    return {ok: false};
  } finally {
    clearTimeout(timer);
  }
}

export async function readPatchNotesList(request, fetchImpl = globalThis.fetch, env) {
  const options = parseListOptions(request);
  if (!options) return {kind: 'invalid-request'};

  try {
    const url = patchApiUrl(env);
    if (!url) return {kind: 'unavailable'};
    url.searchParams.set('limit', String(PAGE_SIZE));
    url.searchParams.set('offset', String(options.offset));
    if (options.target) url.searchParams.set('target', options.target);
    if (options.q) url.searchParams.set('q', options.q);
    const result = await getJson(url, fetchImpl, env);
    if (!result.ok || !isRecord(result.data) || !Array.isArray(result.data.items) ||
        result.data.items.length > PAGE_SIZE || !result.data.items.every(item => isPatchNote(item) &&
          (!options.target || item.patch.target === options.target)) ||
        typeof result.data.hasMore !== 'boolean') {
      return {kind: 'unavailable'};
    }

    return {
      kind: 'ok',
      ...options,
      items: result.data.items,
      hasMore: result.data.hasMore && options.offset + PAGE_SIZE <= MAX_OFFSET,
    };
  } catch {
    return {kind: 'unavailable'};
  }
}

export async function readPatchNote(slug, fetchImpl = globalThis.fetch, env) {
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) {
    return {kind: 'not-found'};
  }

  try {
    const url = patchApiUrl(env);
    if (!url) return {kind: 'unavailable'};
    url.pathname += '/' + encodeURIComponent(slug);
    const result = await getJson(url, fetchImpl, env);
    if (!result.ok) return result.status === 404 ? {kind: 'not-found'} : {kind: 'unavailable'};
    if (!isPatchNote(result.data, {requireRevision: true}) || result.data.slug !== slug) {
      return {kind: 'unavailable'};
    }

    return {kind: 'ok', item: result.data};
  } catch {
    return {kind: 'unavailable'};
  }
}

export function isValidPatchNoteSlug(value) {
  return typeof value === 'string' && SLUG_PATTERN.test(value);
}

export const PATCH_NOTE_PAGE_SIZE = PAGE_SIZE;
