// Use the same storage key and three choices as the Docs color mode provider.
(() => {
  const html = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const modes = {system: '端末の設定', light: 'ライト', dark: 'ダーク'};
  let choice;
  let button;

  function apply(value) {
    choice = value === 'light' || value === 'dark' ? value : 'system';
    html.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
    html.dataset.themeChoice = choice;
    if (button) {
      button.title = '表示テーマを変更（現在は' + modes[choice] + '）';
      button.setAttribute('aria-label', button.title);
    }
  }

  try { apply(localStorage.getItem('theme')); } catch { apply(null); }
  system.addEventListener('change', () => apply(choice));
  window.addEventListener('storage', event => {
    if (event.key === 'theme' || event.key === null) apply(event.newValue);
  });
  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('#theme-toggle');
    if (!button) return;
    apply(choice);
    button.hidden = false;
    button.addEventListener('click', () => {
      apply({system: 'light', light: 'dark', dark: 'system'}[choice]);
      try {
        if (choice === 'system') localStorage.removeItem('theme');
        else localStorage.setItem('theme', choice);
      } catch { /* A blocked store still permits switching on this page. */ }
    });
    const menu = document.querySelector('#site-links');
    matchMedia('(min-width: 997px)').addEventListener('change', () => menu?.hidePopover?.());
  });
})();
