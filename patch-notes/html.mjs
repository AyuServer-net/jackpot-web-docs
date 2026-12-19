const root = '/patch-notes';
const targets = {
  life: 'JackPot 生活鯖', portal: 'PlayerPortal', hub: 'AyuServer Hub',
  asid: 'AyuServer ID', docs: 'AyuServer Docs', all: 'AyuServer 全体',
};
const kinds = {add: '追加', chg: '変更', improve: '改善', fix: '修正', del: '削除', known: '既知の問題'};
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const day = new Intl.DateTimeFormat('ja-JP', {timeZone: 'Asia/Tokyo', dateStyle: 'long'});
const date = value => `<time datetime="${escape(value)}">${day.format(new Date(value))}</time>`;

function layout(title, body, path, description = 'AyuServer の新機能、変更、修正をまとめて確認できます。') {
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | AyuServer Docs</title>
<meta name="description" content="${escape(description)}">
${path ? `<link rel="canonical" href="https://docs.ayuserver.net${escape(path)}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/img/logo.svg"><link rel="stylesheet" href="/patch-notes.css"></head>
<body><a class="skip" href="#main">本文へ</a>
<header><nav aria-label="メイン"><a class="brand" href="/"><img src="/img/logo.svg" alt="" width="30" height="30">AyuServer Docs</a>
<a href="/docs/intro/">ドキュメント</a><a href="${root}" aria-current="location">パッチノート</a></nav></header>
<main id="main">${body}</main>
<footer><a href="/docs/intro/">AyuServer Docs</a><a href="https://portal.ayuserver.net/">PlayerPortal ↗</a></footer></body></html>`;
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

export function renderListPage({items, target, q = '', offset = 0, hasMore}) {
  function page(start) {
    const params = new URLSearchParams();
    if (target) params.set('target', target);
    if (q) params.set('q', q);
    if (start) params.set('offset', String(start));
    return root + (params.size ? '?' + escape(params.toString()) : '');
  }
  const filters = target || q;
  const empty = filters ? '条件に合う記事はありません。' : '公開されたパッチノートはまだありません。';
  return layout('パッチノート', `<div class="banner">${cover}<h1>パッチノート</h1></div>
  <form role="search" action="${root}" method="get">
    <select name="target" aria-label="更新対象"><option value="">すべての対象</option>${Object.entries(targets).map(([key, name]) =>
      `<option value="${key}"${key === target ? ' selected' : ''}>${name}</option>`).join('')}</select>
    <input name="q" type="search" aria-label="キーワード" placeholder="タイトルや変更内容を検索" maxlength="80" value="${escape(q)}">
    <button>検索</button>
  </form>
  ${filters ? `<a class="clear" href="${root}">絞り込みを解除</a>` : ''}
  ${items.length ? items.map(teaser).join('') : `<p class="empty">${empty}</p>`}
  <nav aria-label="一覧のページ">${offset > 0 ? `<a href="${page(Math.max(0, offset - 20))}">← 新しい記事</a>` : ''}
  ${hasMore ? `<a class="next" href="${page(offset + 20)}">以前の記事 →</a>` : ''}</nav>`, filters ? null : page(offset));
}

export function renderDetailPage({item}) {
  const changes = item.patch.items.map(({kind, title, description}) =>
    `<li>${label(kind)}<div><h2>${escape(title)}</h2>${description ? `<p>${escape(description)}</p>` : ''}</div></li>`).join('');
  return layout(item.title, `<a class="back" href="${root}">← パッチノート一覧</a>
    <article class="entry">${cover}<div class="inside">${metadata(item)}<h1>${escape(item.title)}</h1>
    <p>${escape(item.summary)}</p><ol>${changes}</ol></div></article>
    <a class="back" href="${root}">← パッチノート一覧</a>`, root + '/' + encodeURIComponent(item.slug), item.summary);
}

export function renderErrorPage({kind}) {
  const title = kind === 'not-found' ? '記事が見つかりません' :
    kind === 'invalid-request' ? '検索条件を確認してください' : 'パッチノートを読み込めませんでした';
  return layout(title, `<h1>${title}</h1>${kind === 'unavailable' ? '<p>時間をおいて、もう一度お試しください。</p>' : ''}
    <a class="back" href="${root}">パッチノート一覧に戻る</a>`, null);
}
