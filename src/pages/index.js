import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import styles from './index.module.css';

const ayuserverGuides = [
  {to: '/docs/ayuserver/overview', title: 'ネットワーク概要', description: 'Proxy と Lobby から各サーバーへの移動'},
  {to: '/docs/ayuserver/services', title: 'Web サービス一覧', description: '公式サイト・ASID・PlayerPortal・Hub・Cloud の使い分け'},
  {to: '/docs/register-asid', title: 'ASID 新規登録から連携まで', description: 'まだアカウントがない方向けのステップ解説'},
  {to: '/docs/login', title: '既存 ASID の連携手順', description: '作成済みアカウントへの Minecraft / Discord 紐付け'},
  {to: '/docs/rule', title: '遊ぶときのルール', description: 'サーバー全体・アカウント保護の決まり'},
  {to: '/docs/question', title: '困ったとき・問い合わせ', description: '接続エラー・ASID 連携トラブル・運営への相談'},
];

const jackpotGuides = [
  {to: '/docs/join', title: 'Minecraft から参加する', description: 'Java Edition の接続手順とリソースパック設定'},
  {to: '/docs/jackpot/start/first-session', title: '最初のプレイ', description: 'ロビーに入ってからの進め方'},
  {to: '/docs/jackpot/play/servers', title: 'サーバー案内', description: 'Lobby・Life・Resource・Public の使い分け'},
  {to: '/docs/jackpot/play/economy', title: '財布・送金・ATM', description: '残高の確認、送金、預金の出し入れ'},
  {to: '/docs/jackpot/web/market', title: 'Market の使い方', description: 'Public での出品・取消・受取'},
  {to: '/docs/jackpot/play/commands', title: 'コマンド早見表', description: '連携や送金に使うゲーム内コマンド'},
  {to: '/docs/jackpot/web/playerportal', title: 'PlayerPortal の使い方', description: 'プロフィール・稼働状況の確認と申請・報告'},
  {to: '/docs/jackpot/web/events', title: 'お知らせとイベント', description: '開催日の確認と参加予定の記録'},
];

export default function Home() {
  return (
    <Layout title="AyuServer 公式ドキュメント" description="AyuServer の全体概要・AyuServer ID 新規登録・JackPot プレイガイド">
      <main className={styles.home}>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>AYUSERVER DOCUMENTATION</p>
          <h1>AyuServer ドキュメント</h1>
          <p>
            AyuServer ネットワークの全体案内、共通アカウント「AyuServer ID（ASID）」の作成と連携、JackPot 生活鯖のプレイガイドをまとめています。
          </p>
          <div className={styles.actions}>
            <Link className="button button--primary" to="/docs/intro">AyuServer 概要を読む</Link>
            <Link className="button button--outline button--secondary" to="/docs/register-asid">AyuServer ID を新規登録</Link>
            <Link className="button button--outline button--secondary" to="/docs/jackpot/overview">JackPot ガイドへ</Link>
          </div>
        </header>

        <section className={styles.asidBanner} aria-label="AyuServer ID 新規登録のご案内">
          <div className={styles.asidBannerBody}>
            <strong>初めての方へ · まずは AyuServer ID（ASID）を作成しよう</strong>
            <p>
              まだアカウントを持っていない状態でも、このドキュメントを横に開いたまま Minecraft（<code>/asid register</code>）→ Discord 本人確認 → アカウント作成・連携まで進められます（メール登録不要）。
            </p>
          </div>
          <div className={styles.asidBannerActions}>
            <Link className="button button--primary" to="/docs/register-asid">登録手順を見ながら進める</Link>
            <a
              className="button button--outline button--secondary"
              href="https://id.ayuserver.net/register"
              target="_blank"
              rel="noopener noreferrer"
            >
              ASID 登録画面を開く ↗
            </a>
          </div>
        </section>

        <section className={styles.section} aria-label="AyuServer 全体とアカウントのガイド">
          <h2 className={styles.sectionTitle}>AyuServer 概要・アカウント</h2>
          <ul className={styles.guides}>
            {ayuserverGuides.map(({to, title, description}) => (
              <li key={to}>
                <Link className={styles.guide} to={to}>
                  <strong>{title}</strong>
                  <span>{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-label="JackPot プレイガイド">
          <h2 className={styles.sectionTitle}>JackPot 生活鯖ガイド</h2>
          <ul className={styles.guides}>
            {jackpotGuides.map(({to, title, description}) => (
              <li key={to}>
                <Link className={styles.guide} to={to}>
                  <strong>{title}</strong>
                  <span>{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
