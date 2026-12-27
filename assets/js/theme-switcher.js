import { onReady } from './ui-core.js';

const initThemeSwitcher = () => {
  const buttons = Array.from(document.querySelectorAll('[data-theme-toggle]'));
  if (!buttons.length) return;

  const syncAria = () => {
    const isDark = document.documentElement.classList.contains('dark');
    const value = isDark ? 'true' : 'false';
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', value));
  };

  syncAria();
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      syncAria();
      try {
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    });
  });

  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', (e) => {
      let stored = null;
      try { stored = localStorage.getItem('theme'); } catch (err) {}
      if (!stored) {
        document.documentElement.classList.toggle('dark', e.matches);
        syncAria();
      }
    });
  }
};

onReady(initThemeSwitcher);
