import {patchPath as root, siteNavigation} from '../site/navigation.mjs';

const targets = {
  life: '生活鯖 (Life)', portal: 'PlayerPortal', hub: 'AyuServer Hub',
  asid: 'AyuServer ID', docs: 'AyuServer Docs', all: 'AyuServer 全体',
};
const kinds = {add: '追加', chg: '変更', improve: '改善', fix: '修正', del: '削除', known: '既知の問題'};
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const day = new Intl.DateTimeFormat('ja-JP', {timeZone: 'Asia/Tokyo', dateStyle: 'long'});
const date = value => `<time datetime="${escape(value)}">${day.format(new Date(value))}</time>`;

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

function metadata(item) {
  const version = item.patch.version.replace(/^v(?=\d)/i, '');
  return `<div class="meta"><strong>${targets[item.patch.target]}</strong>${version ? `<code>v${escape(version)}</code>` : ''}
  ${date(item.publishedAt)}${item.revision > 1 && Date.parse(item.updatedAt) > Date.parse(item.publishedAt)
    ? `<span>更新 ${date(item.updatedAt)}</span>` : ''}</div>`;
}
function label(kind, count = '') {
  return `<span class="tag ${kind}">${kinds[kind]}${count ? ' ' + count : ''}</span>`;
}
function teaser(item) {
  const counts = new Map();
  for (const {kind} of item.patch.items) counts.set(kind, (counts.get(kind) || 0) + 1);
  return `<article class="teaser">${metadata(item)}
  <h2><a href="${root}/${encodeURIComponent(item.slug)}">${escape(item.title)}</a></h2>
  <p>${escape(item.summary)}</p><div class="counts">${[...counts].map(([k,n]) => label(k,n)).join('')}</div></article>`;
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
  return layout('パッチノート', `<h1>パッチノート</h1>
  <form role="search" action="${root}" method="get">
    <select name="target" aria-label="更新対象"><option value="">すべての対象</option>${Object.entries(targets).map(([key, name]) =>
      `<option value="${key}"${key === target ? ' selected' : ''}>${name}</option>`).join('')}</select>
    <input name="q" type="search" aria-label="キーワード" placeholder="キーワードを入力" maxlength="80" value="${escape(q)}">
    <button>検索</button>
  </form>
  ${filters ? `<a class="clear" href="${root}">絞り込みを解除</a>` : ''}
  ${items.length ? items.map(teaser).join('') : `<div class="empty">${filters ? '' : cover}<p>${empty}</p></div>`}
  <nav aria-label="一覧のページ">${offset > 0 ? `<a href="${page(Math.max(0, offset - 20))}">← 新しい記事</a>` : ''}
  ${hasMore ? `<a class="next" href="${page(offset + 20)}">以前の記事 →</a>` : ''}</nav>`, filters ? null : page(offset), guidesVisible);
}

export function renderDetailPage({item}, guidesVisible = false) {
  const changes = item.patch.items.map(({kind, title, description}) =>
    `<li>${label(kind)}<div><h2>${escape(title)}</h2>${description ? `<p>${escape(description)}</p>` : ''}</div></li>`).join('');
  return layout(item.title, `<a class="back" href="${root}">← パッチノート一覧</a>
    <article class="entry"><div class="inside">${metadata(item)}<h1>${escape(item.title)}</h1>
    <p>${escape(item.summary)}</p><ol>${changes}</ol></div></article>
    <a class="back" href="${root}">← パッチノート一覧</a>`, root + '/' + encodeURIComponent(item.slug), guidesVisible, item.summary);
}

export function renderErrorPage({kind}, guidesVisible = false) {
  const title = kind === 'not-found' ? '記事が見つかりません' :
    kind === 'invalid-request' ? '検索条件を確認してください' : 'パッチノートを読み込めませんでした';
  return layout(title, `<h1>${title}</h1>${kind === 'unavailable' ? '<p>時間をおいて、もう一度お試しください。</p>' : ''}
    <a class="back" href="${root}">パッチノート一覧に戻る</a>`, null, guidesVisible);
}
