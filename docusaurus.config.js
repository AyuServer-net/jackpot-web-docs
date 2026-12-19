// @ts-check

import {themes as prismThemes} from 'prism-react-renderer';
import {GlobExcludeDefault} from '@docusaurus/utils';
import {legacyRedirects} from './legacy-redirects.js';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'AyuServer ドキュメント',
  tagline: 'AyuServer 全体概要・AyuServer ID 新規登録・JackPot プレイガイド',
  favicon: 'img/logo.svg',
  url: 'https://docs.ayuserver.net',
  baseUrl: '/',
  organizationName: 'AyuServer-net',
  projectName: 'jackpot-web-docs',
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',
  markdown: {hooks: {onBrokenMarkdownLinks: 'throw'}},
  i18n: {defaultLocale: 'ja', locales: ['ja']},
  plugins: [
    ['@docusaurus/plugin-client-redirects', {redirects: legacyRedirects}],
  ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          exclude: [...GlobExcludeDefault, 'jackpot/play/{jobs,phone-mail,vehicles-housing}.md'],
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/AyuServer-net/jackpot-web-docs/edit/main/',
        },
        blog: false,
        theme: {customCss: './src/css/custom.css'},
      }),
    ],
  ],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {respectPrefersColorScheme: true},
      navbar: {
        title: 'AyuServer Docs',
        logo: {alt: 'AyuServer', src: 'img/logo.svg'},
        items: [
          {type: 'docSidebar', sidebarId: 'docs', position: 'left', label: 'ドキュメント'},
          {to: '/docs/ayuserver/overview', label: 'AyuServer 概要', position: 'left'},
          {to: '/docs/register-asid', label: 'ASID 新規登録', position: 'left'},
          {to: '/docs/jackpot/overview', label: 'JackPot ガイド', position: 'left'},
          {href: 'https://docs.ayuserver.net/patch-notes', target: '_self', label: 'パッチノート', position: 'left'},
          {href: 'https://id.ayuserver.net/register', label: 'ASID 登録ページ', position: 'right'},
          {href: 'https://portal.ayuserver.net/', label: 'PlayerPortal', position: 'right'},
          {href: 'https://hub.ayuserver.net/', label: 'Hub', position: 'right'},
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {title: 'ドキュメント', items: [
            {label: 'AyuServer 全体概要', to: '/docs/ayuserver/overview'},
            {label: 'ASID 新規登録・連携', to: '/docs/register-asid'},
            {label: 'Minecraft 参加方法', to: '/docs/join'},
            {label: '困ったとき', to: '/docs/question'},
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
      prism: {theme: prismThemes.github, darkTheme: prismThemes.dracula},
    }),
};

export default config;
