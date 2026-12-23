(function () {
  "use strict";

  const initThemeSwitcher = () => {
    const btn = document.getElementById('theme-switcher-btn');
    if (!btn) return;

    const syncAria = () => {
      const isDark = document.documentElement.classList.contains('dark');
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    };

    syncAria();
    btn.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      syncAria();
      try {
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
      } catch (e) {}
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeSwitcher);
  } else {
    initThemeSwitcher();
  }
})();
