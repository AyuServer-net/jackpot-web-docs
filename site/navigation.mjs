export const patchPath = '/patch-notes';

// The reader is rendered on the server. Docusaurus must leave its SPA router for this link.
const patchLink = {href: 'pathname://' + patchPath, target: '_self', label: 'パッチノート'};
const holding = {to: '/', label: 'ドキュメント（準備中）'};

export function siteNavigation(guidesVisible = false) {
  const guides = guidesVisible ? [
    {type: 'docSidebar', sidebarId: 'docs', label: '目次'},
    {to: '/docs/ayuserver/overview', label: '全体概要'},
    {to: '/docs/register-asid', label: 'ASID 登録ガイド'},
    {to: '/docs/jackpot/overview', label: 'JackPot ガイド'},
  ] : [holding];

  return {
    navbar: {
      title: 'AyuServer Docs',
      logo: {alt: 'AyuServer', src: 'img/logo.svg'},
      items: [
        ...[...guides, patchLink].map(item => ({...item, position: 'left'})),
        {href: 'https://id.ayuserver.net/register', label: 'ASID 登録', position: 'right'},
        {href: 'https://portal.ayuserver.net/', label: 'PlayerPortal', position: 'right'},
        {href: 'https://hub.ayuserver.net/', label: 'Hub', position: 'right'},
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {title: 'ドキュメント', items: [
          ...(guidesVisible ? [
            {label: 'AyuServer 全体概要', to: '/docs/ayuserver/overview'},
            {label: 'ASID 新規登録・連携', to: '/docs/register-asid'},
            {label: 'Minecraft 参加方法', to: '/docs/join'},
            {label: '困ったとき', to: '/docs/question'},
          ] : [holding]),
          {...patchLink},
        ]},
        {title: 'AyuServer', items: [
          {label: '公式サイト', href: 'https://web-dev.ayuserver.net/'},
          {label: 'AyuServer ID', href: 'https://id.ayuserver.net/'},
          {label: 'PlayerPortal', href: 'https://portal.ayuserver.net/'},
          {label: 'AyuServer Hub', href: 'https://hub.ayuserver.net/'},
          {label: 'Discord', href: 'https://dc.ayuserver.net/'},
        ]},
      ],
      copyright: 'AyuServer',
    },
  };
}
