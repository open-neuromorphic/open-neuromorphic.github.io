(function () {
  "use strict";

  const escapeRegex = (s) => s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

  const matchRule = (pattern, str) => {
    if (!pattern.includes('*') && pattern.length > 1 && pattern.endsWith('/')) {
      return str.match(new RegExp('^' + escapeRegex(pattern.slice(0, -1)) + '/?$'));
    }
    const regex = new RegExp('^' + pattern.split('*').map(escapeRegex).join('(.*)') + '$');
    return str.match(regex);
  };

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
    if (basePath && (currentPath === basePath || currentPath.startsWith(basePath + '/'))) {
      currentPath = currentPath.slice(basePath.length) || '/';
    }

    for (const rule of rules) {
      if (!rule || !rule.path || !rule.target) continue;
      const match = matchRule(rule.path, currentPath);
      if (!match) continue;
      let target = rule.target;
      if (target.includes(':splat')) {
        const splat = (match[1] || '').replace(/^\/+/, '');
        target = target.replace(':splat', splat);
      }
      if (target.startsWith('/') && basePath && target !== basePath && !target.startsWith(basePath + '/')) {
        target = `${basePath}${target}`;
      }
      window.location.replace(target);
      break;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRedirects);
  } else {
    initRedirects();
  }
})();
