import {patchPath as root, siteNavigation} from '../site/navigation.mjs';

const targets = {
  life: 'JackPot 生活鯖',
  portal: 'PlayerPortal',
  hub: 'AyuServer Hub',
  asid: 'AyuServer ID',
  docs: 'AyuServer Docs',
  all: 'AyuServer 全体',
};

const KIND_ORDER = Object.freeze(['add', 'chg', 'improve', 'fix', 'known', 'del']);

const kinds = {
  add: {emoji: '✨', label: '追加'},
  chg: {emoji: '🔧', label: '変更・調整'},
  improve: {emoji: '⚡', label: '最適化・改善'},
  fix: {emoji: '🐛', label: '修正'},
  known: {emoji: '⛔', label: '無効化・注意'},
  del: {emoji: '🗑️', label: '削除'},
};

const FOOTER_NOTE = '不具合や気づいた点があれば、Discord の報告チャンネルまでお知らせください。';

const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

const jstParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
});

function formatJstDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  const map = Object.fromEntries(jstParts.formatToParts(parsed).map(part => [part.type, part.value]));
  return `${map.year}/${map.month}/${map.day}`;
}

function dateTag(value) {
  const formatted = formatJstDate(value);
  return formatted ? `<time datetime="${escape(value)}">${formatted}</time>` : '';
}

function isHotfixPatch(patch) {
  return patch.mode === 'hotfix' || patch.releaseType === 'hotfix';
}

function normalizeVersion(version = '') {
  return String(version ?? '').trim().replace(/^[vV](?=\d)/, '');
}

function resolveServices(patch) {
  const seen = new Set();
  const list = [];
  if (Array.isArray(patch.services)) {
    for (const entry of patch.services) {
      if (typeof entry !== 'string') continue;
      const trimmed = entry.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      list.push(trimmed);
    }
  }
  if (list.length) return list;
  const fallback = targets[patch.target];
  return fallback ? [fallback] : [];
}

function patchAccent(items = [], isHotfix = false) {
  const kindSet = new Set(items.map(item => item.kind));
  const onlyIncident = kindSet.size > 0 && [...kindSet].every(kind => kind === 'known' || kind === 'del');
  if (isHotfix) {
    if (kindSet.has('known') || onlyIncident) return 'incident';
    return 'fix';
  }
  if (kindSet.size > 0) {
    if (onlyIncident) return 'incident';
    if (kindSet.size === 1 && kindSet.has('fix')) return 'fix';
  }
  return 'update';
}

function unifiedHeading(patch, isHotfix) {
  const normalized = normalizeVersion(patch.version);
  const emoji = isHotfix ? '🩹' : '🚀';
  const base = isHotfix ? 'ホットフィックス' : 'パッチノート';
  const versionText = normalized ? `v${normalized}` : '';
  const plain = versionText ? `${base} ${versionText}` : base;
  const full = `${emoji} ${plain}`;
  const html = `<span class="heading-emoji" aria-hidden="true">${emoji}</span> ${base}${versionText ? ` <span class="heading-version">${escape(versionText)}</span>` : ''}`;
  return {emoji, base, versionText, plain, full, html};
}

function subtitleFor(item, heading) {
  const stripped = String(item.title ?? '').trim();
  if (!stripped) return '';
  if (stripped === heading.full || stripped === heading.plain) return '';
  return stripped;
}

function countChar(str, char) {
  let count = 0;
  for (let i = 0; i < str.length; i += 1) {
    if (str[i] === char) count += 1;
  }
  return count;
}

const SAFE_URL_RE = /^https:\/\/[A-Za-z0-9._~:/?#!$&'()*+,;=%-]+$/;
const SAFE_HOST_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const SCHEME_IN_LABEL_RE = /\b(?:javascript|vbscript|data):/i;
const HOST_PATH_IN_LABEL_RE = /(?<![A-Za-z0-9_.-])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)\//gi;

function parseSafeHttpsUrl(raw) {
  if (typeof raw !== 'string' || !SAFE_URL_RE.test(raw)) return null;
  const authority = raw.slice('https://'.length).split(/[/?#]/, 1)[0];
  if (!authority || authority.includes('@')) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username !== '' || parsed.password !== '') return null;
  const host = parsed.hostname.toLowerCase();
  if (!host || !SAFE_HOST_RE.test(host)) return null;
  const tld = host.slice(host.lastIndexOf('.') + 1);
  if (tld.length < 2 || !/^[a-z]+$/.test(tld)) return null;
  const colonIdx = authority.indexOf(':');
  if (colonIdx !== -1) {
    const rawPort = authority.slice(colonIdx + 1);
    if (!/^[1-9]\d{0,4}$/.test(rawPort)) return null;
    const portNum = Number(rawPort);
    if (portNum < 1 || portNum > 65535) return null;
    if (authority.toLowerCase() !== `${host}:${portNum}`) return null;
  } else if (authority.toLowerCase() !== host) {
    return null;
  }
  return raw;
}

function isSpoofedLinkLabel(label, safeUrl) {
  if (label.includes('://') || SCHEME_IN_LABEL_RE.test(label)) {
    return label.trim() !== safeUrl;
  }
  let targetHost = '';
  try {
    targetHost = new URL(safeUrl).hostname.toLowerCase();
  } catch {
    return true;
  }
  HOST_PATH_IN_LABEL_RE.lastIndex = 0;
  for (const match of label.matchAll(HOST_PATH_IN_LABEL_RE)) {
    const host = match[1].toLowerCase();
    const tld = host.slice(host.lastIndexOf('.') + 1);
    if (tld.length >= 2 && /^[a-z]+$/.test(tld) && host !== targetHost) {
      return true;
    }
  }
  return false;
}

function splitSafeHttpsUrl(raw) {
  let url = raw;
  let trailing = '';
  while (url.length > 8) {
    const last = url[url.length - 1];
    if (/[.,;:!?~]/.test(last)) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    if (last === ')' && countChar(url, '(') < countChar(url, ')')) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    if (last === ']' && countChar(url, '[') < countChar(url, ']')) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    break;
  }
  const safe = parseSafeHttpsUrl(url);
  return safe ? {url: safe, trailing} : null;
}

const INLINE_CODE_ONLY_RE = /`{2,}|`([^`\r\n]+)`/g;
const RICH_TOKEN_RE = /`{3,}[\s\S]*?`{3,}|`{2,}[^`\r\n]*`{2,}|`{2,}|`([^`\r\n]+)`|\[([^\[\]\r\n]+)\]\((https:\/\/[^\s<>()'"\r\n]+)\)|(https:\/\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]+)/g;

function renderLinkLabel(label) {
  const parts = [];
  let cursor = 0;
  for (const match of label.matchAll(INLINE_CODE_ONLY_RE)) {
    if (match.index > cursor) parts.push(escape(label.slice(cursor, match.index)));
    if (match[1] !== undefined) parts.push(`<code class="inline-code">${escape(match[1])}</code>`);
    else parts.push(escape(match[0]));
    cursor = match.index + match[0].length;
  }
  if (cursor < label.length) parts.push(escape(label.slice(cursor)));
  return parts.join('');
}

export function renderRichText(text, {allowLinks = true} = {}) {
  const source = String(text ?? '');
  if (!source) return '';
  const parts = [];
  let cursor = 0;
  for (const match of source.matchAll(RICH_TOKEN_RE)) {
    const index = match.index;
    const [full, inlineCode, mdLabel, mdUrl, bareUrl] = match;
    if (index > cursor) {
      parts.push(escape(source.slice(cursor, index)));
    }
    if (inlineCode !== undefined) {
      parts.push(`<code class="inline-code">${escape(inlineCode)}</code>`);
    } else if (mdLabel !== undefined && mdUrl !== undefined) {
      const safeUrl = allowLinks ? parseSafeHttpsUrl(mdUrl) : null;
      if (safeUrl && !isSpoofedLinkLabel(mdLabel, safeUrl)) {
        parts.push(`<a class="rich-link" href="${escape(safeUrl)}" target="_blank" rel="noopener noreferrer">${renderLinkLabel(mdLabel)}</a>`);
      } else {
        parts.push(escape(full));
      }
    } else if (bareUrl !== undefined && allowLinks && (index === 0 || !/[A-Za-z0-9_:/+-]/.test(source[index - 1]))) {
      const safe = splitSafeHttpsUrl(bareUrl);
      if (safe) {
        const escapedUrl = escape(safe.url);
        parts.push(`<a class="rich-link" href="${escapedUrl}" target="_blank" rel="noopener noreferrer">${escapedUrl}</a>`);
        if (safe.trailing) parts.push(escape(safe.trailing));
      } else {
        parts.push(escape(full));
      }
    } else {
      parts.push(escape(full));
    }
    cursor = index + full.length;
  }
  if (cursor < source.length) {
    parts.push(escape(source.slice(cursor)));
  }
  return parts.join('');
}

const externalIcon = '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 3H2v11h11v-4M8 2h6v6M14 2 7 9"/></svg>';
const themeButton = `<button id="theme-toggle" class="icon" type="button" hidden aria-label="表示テーマを変更">
  <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round">
    <g class="system"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/></g>
    <g class="light"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
    <path class="dark" d="M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z"/>
  </svg>
</button>`;

function siteLink(item, inNavbar = false) {
  const href = item.type === 'docSidebar' ? '/docs/intro' : (item.to ?? item.href.replace(/^pathname:\/\//, ''));
  const external = href.startsWith('https://');
  const active = inNavbar && href === root;
  return `<a href="${escape(href)}"${active ? ' aria-current="page"' : ''}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(item.label)}${external ? externalIcon : ''}</a>`;
}

function layout(title, body, path, guidesVisible, description = 'AyuServer の新機能、変更、修正をまとめて確認できます。') {
  const {navbar, footer} = siteNavigation(guidesVisible);
  const links = side => navbar.items.filter(item => item.position === side).map(item => siteLink(item, true)).join('');
  const columns = footer.links.map(group => `<div><h2>${escape(group.title)}</h2>
    ${group.items.map(item => siteLink(item)).join('')}</div>`).join('');
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | ${escape(navbar.title)}</title>
<meta name="description" content="${escape(description)}">
${path ? `<link rel="canonical" href="https://docs.ayuserver.net${escape(path)}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/${escape(navbar.logo.src)}">
<script src="/site-theme.js"></script>
<link rel="stylesheet" href="/docs-theme.css"><link rel="stylesheet" href="/patch-notes.css"></head>
<body><a class="skip" href="#main">本文へ</a>
<header class="navbar">
  <button class="icon menu-toggle" type="button" popovertarget="site-links" aria-label="ナビゲーションを開く">
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5h18M3 12h18M3 19h18"/></svg>
  </button>
  <a class="brand navbar__brand" href="/"><img src="/${escape(navbar.logo.src)}" alt="" width="32" height="32">${escape(navbar.title)}</a>
  <nav id="site-links" aria-label="メイン" popover>
    <div>${links('left')}</div><div>${links('right')}</div>
  </nav>
  ${themeButton}
</header>
<main id="main">${body}</main>
<footer class="footer--dark"><div class="columns">${columns}</div>
<div class="copyright">${escape(footer.copyright)}</div></footer></body></html>`;
}

function kindTag(kind, count = '') {
  const meta = kinds[kind];
  return `<span class="tag ${kind}"><span class="tag-emoji" aria-hidden="true">${meta.emoji}</span>${meta.label}${count ? ` <span class="tag-count">${count}</span>` : ''}</span>`;
}

function metadataBar(item, isHotfix, accent) {
  const published = dateTag(item.publishedAt);
  const hasUpdate = item.revision > 1 && item.updatedAt && Date.parse(item.updatedAt) > Date.parse(item.publishedAt);
  const updated = hasUpdate ? dateTag(item.updatedAt) : '';
  const services = resolveServices(item.patch);
  const hotfixBadge = isHotfix
    ? `<span class="release-badge release-badge--${accent}">ホットフィックス</span>`
    : '';
  const serviceChips = services.map(name => `<span class="service-chip">${escape(name)}</span>`).join('');
  return `<div class="meta">
    ${published ? `<span class="meta-date">${published} 適用</span>` : ''}
    ${updated ? `<span class="meta-updated">更新 ${updated}</span>` : ''}
    ${hotfixBadge}
    ${serviceChips ? `<div class="service-list" aria-label="対象サービス">${serviceChips}</div>` : ''}
  </div>`;
}

function summaryBox(summary, compact = false) {
  const trimmed = String(summary ?? '').trim();
  if (!trimmed) return '';
  return `<blockquote class="summary-quote${compact ? ' summary-quote--compact' : ''}"><p>${renderRichText(trimmed)}</p></blockquote>`;
}

function teaser(item) {
  const isHotfix = isHotfixPatch(item.patch);
  const accent = patchAccent(item.patch.items, isHotfix);
  const heading = unifiedHeading(item.patch, isHotfix);
  const subtitle = subtitleFor(item, heading);
  const counts = new Map();
  for (const {kind} of item.patch.items) counts.set(kind, (counts.get(kind) || 0) + 1);
  const countChips = KIND_ORDER
    .filter(kind => counts.has(kind))
    .map(kind => kindTag(kind, counts.get(kind)))
    .join('');

  return `<article class="teaser" data-accent="${accent}">
    <div class="teaser-head">
      <h2 class="teaser-title"><a href="${root}/${encodeURIComponent(item.slug)}">${heading.html}</a></h2>
      ${subtitle ? `<p class="teaser-subtitle">${escape(subtitle)}</p>` : ''}
      ${metadataBar(item, isHotfix, accent)}
    </div>
    ${summaryBox(item.summary, true)}
    ${countChips ? `<div class="counts">${countChips}</div>` : ''}
  </article>`;
}

function renderNormalSections(items) {
  const sections = [];
  for (const kind of KIND_ORDER) {
    const group = items.filter(entry => entry.kind === kind);
    if (!group.length) continue;
    const rows = group.map(entry => {
      const desc = String(entry.description ?? '').trim();
      return `<li class="change-item" data-kind="${kind}">
        <div class="change-item__body">
          <strong class="change-item__title">${renderRichText(entry.title.trim(), {allowLinks: false})}</strong>
          ${desc ? `<p class="change-item__desc">${renderRichText(desc)}</p>` : ''}
        </div>
      </li>`;
    }).join('');
    sections.push(`<section class="change-group" data-kind="${kind}">
      <h2 class="change-group__heading">${kindTag(kind)}<span class="change-group__count">${group.length}件</span></h2>
      <ul class="change-list">${rows}</ul>
    </section>`);
  }
  return `<div class="change-groups">${sections.join('')}</div>`;
}

function renderHotfixBlock(items) {
  const ordered = [...items].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
  const rows = ordered.map(entry => {
    const desc = String(entry.description ?? '').trim();
    return `<li class="hotfix-item" data-kind="${entry.kind}">
      ${kindTag(entry.kind)}
      <div class="hotfix-item__content">
        <strong class="hotfix-item__title">${renderRichText(entry.title.trim(), {allowLinks: false})}</strong>
        ${desc ? `<p class="hotfix-item__desc">${renderRichText(desc)}</p>` : ''}
      </div>
    </li>`;
  }).join('');
  return `<section class="hotfix-block" aria-label="変更内容">
    <h2 class="hotfix-block__heading">変更内容</h2>
    <ul class="hotfix-list">${rows}</ul>
  </section>`;
}

const cover = '<img class="landscape" src="/img/patch-landscape.svg" width="960" height="260" alt="">';

export function renderListPage({items, target, q = '', offset = 0, hasMore}, guidesVisible = false) {
  function page(start) {
    const params = new URLSearchParams();
    if (target) params.set('target', target);
    if (q) params.set('q', q);
    if (start) params.set('offset', String(start));
    return root + (params.size ? '?' + escape(params.toString()) : '');
  }
  const filters = target || q;
  const empty = filters ? '条件に合う記事はありません。' : '公開されたパッチノートはまだありません。';
  return layout('パッチノート', `<div class="list-hero">
    <h1>パッチノート</h1>
    <p class="list-lead">AyuServer のアップデート・仕様変更・不具合修正の履歴です。</p>
  </div>
  <form class="filter-bar" role="search" action="${root}" method="get">
    <select name="target" aria-label="更新対象"><option value="">すべての対象</option>${Object.entries(targets).map(([key, name]) =>
      `<option value="${key}"${key === target ? ' selected' : ''}>${name}</option>`).join('')}</select>
    <input name="q" type="search" aria-label="キーワード" placeholder="キーワードを入力" maxlength="80" value="${escape(q)}">
    <button>検索</button>
  </form>
  ${filters ? `<div class="filter-actions"><a class="clear" href="${root}">絞り込みを解除</a></div>` : ''}
  <div class="teaser-list">${items.length ? items.map(teaser).join('') : `<div class="empty">${filters ? '' : cover}<p>${empty}</p></div>`}</div>
  <nav class="pagination" aria-label="一覧のページ">${offset > 0 ? `<a class="page-link" href="${page(Math.max(0, offset - 20))}">← 新しい記事</a>` : ''}
  ${hasMore ? `<a class="page-link next" href="${page(offset + 20)}">以前の記事 →</a>` : ''}</nav>`, filters ? null : page(offset), guidesVisible);
}

export function renderDetailPage({item}, guidesVisible = false) {
  const isHotfix = isHotfixPatch(item.patch);
  const accent = patchAccent(item.patch.items, isHotfix);
  const heading = unifiedHeading(item.patch, isHotfix);
  const subtitle = subtitleFor(item, heading);
  const pageTitle = subtitle ? `${heading.plain} — ${subtitle}` : heading.plain;
  const changelog = isHotfix ? renderHotfixBlock(item.patch.items) : renderNormalSections(item.patch.items);

  return layout(pageTitle, `<a class="back back--top" href="${root}">← パッチノート一覧へ戻る</a>
    <article class="entry${isHotfix ? ' entry--hotfix' : ''}" data-accent="${accent}">
      <div class="inside">
        <div class="entry-head">
          <h1 class="entry-title">${heading.html}</h1>
          ${subtitle ? `<p class="entry-subtitle">${escape(subtitle)}</p>` : ''}
          ${metadataBar(item, isHotfix, accent)}
        </div>
        ${summaryBox(item.summary)}
        ${changelog}
        <div class="entry-note">
          <p>${FOOTER_NOTE}</p>
        </div>
      </div>
    </article>
    <a class="back back--bottom" href="${root}">← パッチノート一覧へ戻る</a>`,
  root + '/' + encodeURIComponent(item.slug), guidesVisible, item.summary);
}

export function renderErrorPage({kind}, guidesVisible = false) {
  const title = kind === 'not-found' ? '記事が見つかりません' :
    kind === 'invalid-request' ? '検索条件を確認してください' : 'パッチノートを読み込めませんでした';
  return layout(title, `<div class="error-card"><h1>${title}</h1>${kind === 'unavailable' ? '<p>時間をおいて、もう一度お試しください。</p>' : ''}
    <a class="back" href="${root}">← パッチノート一覧へ戻る</a></div>`, null, guidesVisible);
}
