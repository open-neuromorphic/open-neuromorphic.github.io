(function () {
  "use strict";

  const initRedirects = () => {
    const configEl = document.getElementById('redirect-rules-config');
    if (!configEl) return;

    let rules;
    try {
      rules = JSON.parse(configEl.dataset.redirectRules || '[]');
    } catch (err) {
      console.error('Failed to parse redirect rules:', err);
      return;
    }

    const basePath = (configEl.dataset.basePath || '/').replace(/\/+$/, '');
    let currentPath = window.location.pathname;
    if (basePath && currentPath.startsWith(basePath)) {
      currentPath = currentPath.slice(basePath.length) || '/';
    }

    const wildcardMatch = (pattern, str) => {
      const regex = new RegExp(
        '^' + pattern.split('*').map((s) => s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')).join('.*') + '$'
      );
      return regex.test(str);
    };

    for (const rule of rules) {
      if (rule && rule.path && rule.target && wildcardMatch(rule.path, currentPath)) {
        window.location.href = rule.target;
        break;
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRedirects);
  } else {
    initRedirects();
  }
})();
