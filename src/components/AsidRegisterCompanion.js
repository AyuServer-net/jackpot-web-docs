import {useEffect, useState} from 'react';
import {copyCommand, readProgress, saveProgress} from './asid-register.mjs';
import styles from './AsidRegisterCompanion.module.css';

const STEPS = [
  {
    id: 'mc-code',
    title: 'Step 1 · Minecraft 内で登録コードを発行',
    detail: 'Java Edition でサーバーに入り、チャット欄で /asid register を実行して登録コードを控えます。',
  },
  {
    id: 'discord-panel',
    title: 'Step 2 · Discord の登録パネルへコードを入力',
    detail: 'AyuServer Discord の案内チャンネルにある登録ボタンからコードを入力し、専用の登録リンクを受け取ります。',
  },
  {
    id: 'discord-verify',
    title: 'Step 3 · 登録ページで Discord 本人確認',
    detail: '受け取った専用リンクを開き、「Discord で本人確認して登録へ進む」から認証を完了します。',
  },
  {
    id: 'create-account',
    title: 'Step 4 · ログインID・表示名・パスワードを設定',
    detail: '表示された MC 名と Discord を確認し、固定ログインID・パスワード（8文字以上）・規約同意で作成します。',
  },
  {
    id: 'first-login',
    title: 'Step 5 · 各サービスへログインして連携を確認',
    detail: '作成と同時に Minecraft と Discord が連携されます。PlayerPortal 等でログインできるか確認します。',
  },
];

function CopyCommandButton({command, label}) {
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = setTimeout(() => setStatus('idle'), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    setStatus('copying');
    setStatus(await copyCommand(window, command) ? 'copied' : 'failed');
  }

  return (
    <button type="button" className={styles.cmdButton} onClick={handleCopy} disabled={status === 'copying'} title="クリックしてコピー">
      <code>{command}</code>
      <span className={styles.cmdBadge} role="status">
        {status === 'copied' ? 'コピー済み' : status === 'failed' ? 'コピーできません。手動でコピーしてください' : label}
      </span>
    </button>
  );
}

export default function AsidRegisterCompanion() {
  const [checked, setChecked] = useState({});

  useEffect(() => {
    setChecked(readProgress(window, STEPS));
  }, []);

  function toggleStep(id) {
    const next = {...checked, [id]: !checked[id]};
    setChecked(next);
    saveProgress(window, next);
  }

  const completedCount = STEPS.filter((step) => checked[step.id]).length;

  return (
    <section className={styles.companion} aria-label="AyuServer ID 新規登録コンパニオン">
      <div className={styles.head}>
        <div>
          <strong>ドキュメントを見ながら登録・連携を進める</strong>
          <p className={styles.sub}>
            登録ページや Discord を別タブで開き、このチェックリストで進捗を確認できます（メールアドレス不要）。
          </p>
        </div>
        <span className={styles.progressBadge}>{completedCount} / {STEPS.length} 完了</span>
      </div>

      <div className={styles.actionRow}>
        <a
          className="button button--primary"
          href="https://id.ayuserver.net/register"
          target="_blank"
          rel="noopener noreferrer"
        >
          新規登録ページを開く ↗
        </a>
        <a
          className="button button--outline button--secondary"
          href="https://dc.ayuserver.net/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Discord を開く ↗
        </a>
        <a
          className="button button--outline button--secondary"
          href="https://id.ayuserver.net/login"
          target="_blank"
          rel="noopener noreferrer"
        >
          ログイン画面 ↗
        </a>
        <a
          className="button button--outline button--secondary"
          href="https://id.ayuserver.net/connections"
          target="_blank"
          rel="noopener noreferrer"
        >
          連携管理 ↗
        </a>
        <a
          className="button button--outline button--secondary"
          href="https://portal.ayuserver.net/"
          target="_blank"
          rel="noopener noreferrer"
        >
          PlayerPortal ↗
        </a>
      </div>

      <div className={styles.commands}>
        <CopyCommandButton command="/asid register" label="新規コード発行用をコピー" />
        <CopyCommandButton command="/asid link " label="既存連携用コマンドをコピー" />
      </div>

      <ul className={styles.checklist}>
        {STEPS.map((step) => (
          <li key={step.id} className={checked[step.id] ? styles.stepDone : undefined}>
            <label className={styles.stepLabel}>
              <input
                type="checkbox"
                checked={Boolean(checked[step.id])}
                onChange={() => toggleStep(step.id)}
              />
              <div>
                <div className={styles.stepTitle}>{step.title}</div>
                <div className={styles.stepDetail}>{step.detail}</div>
              </div>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
