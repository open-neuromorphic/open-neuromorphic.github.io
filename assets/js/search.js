import { onReady, createDialog } from './ui-core.js';

const initSearch = () => {
  const searchModal = document.querySelector('[data-search-modal]');
  const searchTriggers = document.querySelectorAll('[data-target="search-modal"]');
  const searchClose = document.querySelector('[data-search-close]');
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const searchFacets = document.getElementById('search-facets');
  const searchResults = document.getElementById('search-results');
  const searchPlaceholder = document.getElementById('search-placeholder');

  if (!searchModal || !searchResults) return;

  const ACTIVE_ITEM_CLASSES = [
    'bg-primary-soft/90',
    'dark:bg-darkmode-primary/15',
    'ring-1',
    'ring-inset',
    'ring-primary/30',
    'dark:ring-darkmode-primary/40',
  ];

  const FACET_CHIP_BASE = 'inline-flex items-center px-2.5 py-1 rounded-full text-xs border transition-colors cursor-pointer';
  const FACET_CHIP_ACTIVE = `${FACET_CHIP_BASE} font-semibold bg-primary-strong text-white dark:bg-darkmode-primary dark:text-darkmode-on-primary border-transparent shadow-sm`;
  const FACET_CHIP_IDLE = `${FACET_CHIP_BASE} font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-white/[0.06] border-gray-300/90 dark:border-white/[0.08] hover:border-primary/50 hover:text-primary-strong dark:hover:border-darkmode-primary/50 dark:hover:text-white`;

  function syncClearButton() {
    if (!searchClear || !searchInput) return;
    if (searchInput.value.length > 0) searchClear.classList.remove('hidden');
    else searchClear.classList.add('hidden');
  }

  const searchClientUrl = searchModal.dataset.searchClient;
  let client = null;
  let initPromise = null;
  let allFacetCounts = {};
  let activeCategory = 'all';
  let debounceTimer;
  let analyticsTimer;
  let pendingAnalytics = null;
  let lastTrackedKey = '';
  let hasPendingDebounce = false;
  let pendingQueryPromise = null;
  let inFlightSeq = 0;
  let activeResultIndex = -1;
  let requestSeq = 0;
  let lastPointerX = null;
  let lastPointerY = null;

  const ANALYTICS_DEBOUNCE_MS = 1200;

  function normalizeSearchTerm(raw) {
    return String(raw || '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function flushSearchAnalytics() {
    clearTimeout(analyticsTimer);
    if (!pendingAnalytics) return;
    const { term, category, resultsCount } = pendingAnalytics;
    pendingAnalytics = null;
    if (term.length < 2) return;
    const key = `${term}|${category}`;
    if (key === lastTrackedKey) return;
    lastTrackedKey = key;
    if (typeof gtag === 'function') {
      gtag('event', 'search', {
        search_term: term,
        search_category: category,
        search_results_count: resultsCount,
        zero_results: resultsCount === 0 ? 'true' : 'false',
      });
    }
  }

  function scheduleSearchAnalytics(query, category, resultsCount) {
    clearTimeout(analyticsTimer);
    const term = normalizeSearchTerm(query);
    if (term.length < 2) {
      pendingAnalytics = null;
      return;
    }
    pendingAnalytics = { term, category, resultsCount: Number(resultsCount) || 0 };
    analyticsTimer = setTimeout(flushSearchAnalytics, ANALYTICS_DEBOUNCE_MS);
  }

  function trackSearchResultClick(url, position, isSectionHit = false) {
    flushSearchAnalytics();
    if (typeof gtag !== 'function') return;
    const term = normalizeSearchTerm(searchInput ? searchInput.value : '');
    gtag('event', 'select_content', {
      content_type: isSectionHit ? 'search_section_result' : 'search_result',
      item_id: url,
      search_term: term,
      search_category: activeCategory,
      search_result_position: position + 1,
    });
  }

  function showStatusMessage(message) {
    searchResults.textContent = '';
    const msgDiv = document.createElement('div');
    msgDiv.setAttribute('role', 'status');
    msgDiv.setAttribute('aria-live', 'polite');
    msgDiv.className = 'text-center text-gray-600 dark:text-gray-400 py-4';
    msgDiv.textContent = message;
    searchResults.appendChild(msgDiv);
  }

  function resetResults() {
    activeResultIndex = -1;
    if (searchInput) {
      searchInput.removeAttribute('aria-activedescendant');
      searchInput.setAttribute('aria-expanded', 'false');
      searchInput.setAttribute('aria-controls', 'search-results');
    }
    searchResults.textContent = '';
    if (searchPlaceholder) searchResults.appendChild(searchPlaceholder);
  }

  function appendHighlightedText(parent, text, query) {
    if (!text) return;
    const terms = query
      .trim()
      .split(/\s+/)
      .map((t) => t.replace(/^["']+|["']+$/g, ''))
      .filter((t) => t.length >= 2);
    if (!terms.length) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(${escaped.join('|')})`, 'gi');
    const frag = document.createDocumentFragment();
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      const mark = document.createElement('mark');
      mark.className = 'bg-indigo-100 text-indigo-900 dark:bg-darkmode-primary/30 dark:text-white rounded px-0.5 font-medium';
      mark.textContent = m[0];
      frag.appendChild(mark);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    parent.appendChild(frag);
  }

  function renderFacetChips(countsMap) {
    if (!searchFacets) return;
    const entries = Object.entries(countsMap || {})
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    searchFacets.textContent = '';
    if (!entries.length && activeCategory === 'all') return;

    const makeBtn = (value, label, count) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = activeCategory === value;
      btn.className = isActive ? FACET_CHIP_ACTIVE : FACET_CHIP_IDLE;
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.appendChild(document.createTextNode(label));
      if (typeof count === 'number') {
        const countEl = document.createElement('span');
        countEl.className = 'ml-1 opacity-70 tabular-nums';
        countEl.textContent = String(count);
        btn.appendChild(countEl);
      }
      btn.addEventListener('click', () => {
        activeCategory = activeCategory === value && value !== 'all' ? 'all' : value;
        pendingQueryPromise = executeQuery();
      });
      return btn;
    };

    searchFacets.appendChild(makeBtn('all', 'All'));
    entries.forEach(([cat, count]) => {
      searchFacets.appendChild(makeBtn(cat, cat, count));
    });
    if (activeCategory !== 'all' && !entries.some(([cat]) => cat === activeCategory)) {
      searchFacets.appendChild(makeBtn(activeCategory, activeCategory, 0));
    }
  }

  function initClient() {
    if (client) return Promise.resolve(client);
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        if (!searchClientUrl) throw new Error('Search client URL not provided');
        const mod = await import(searchClientUrl);
        const instance = mod.createSearch();
        await instance.init();
        client = instance;
        try {
          const flt = await client.filters();
          allFacetCounts = (flt && flt.search_category) || {};
          renderFacetChips(allFacetCounts);
        } catch {}
        return client;
      } catch (e) {
        initPromise = null;
        console.error('Failed to initialize Hugo SearchClient:', e);
        if (dialog.isOpen()) {
          showStatusMessage('Search is temporarily unavailable. Please try again.');
        }
        return null;
      }
    })();

    return initPromise;
  }

  async function executeQuery() {
    clearTimeout(debounceTimer);
    hasPendingDebounce = false;
    const query = searchInput ? searchInput.value.trim() : '';
    const seq = ++requestSeq;
    inFlightSeq = seq;

    if (query.length < 2 && activeCategory === 'all') {
      clearTimeout(analyticsTimer);
      pendingAnalytics = null;
      renderFacetChips(allFacetCounts);
      resetResults();
      if (inFlightSeq === seq) inFlightSeq = 0;
      return;
    }

    if (!client) {
      showStatusMessage('Initializing search...');
      const ready = await initClient();
      if (!ready || seq !== requestSeq) return;
    }

    const opts = { limit: 20, groupByPage: true };
    if (activeCategory !== 'all') {
      opts.filters = { search_category: activeCategory };
    }

    try {
      let res;
      if (query.length >= 2) {
        res = await client.search(query, opts);
      } else {
        res = await client.list(opts);
      }
      if (seq !== requestSeq) return;

      if (query.length >= 2) {
        scheduleSearchAnalytics(query, activeCategory, res.total || 0);
      } else {
        clearTimeout(analyticsTimer);
        pendingAnalytics = null;
      }

      if (query.length >= 2 && activeCategory === 'all' && res.facets && res.facets.search_category) {
        renderFacetChips(res.facets.search_category);
      } else {
        renderFacetChips(allFacetCounts);
      }
      renderResults(res.results || [], query, res.total || 0);
    } catch (err) {
      if (seq !== requestSeq) return;
      console.error('Search query failed:', err);
      showStatusMessage('Search failed. Please try again.');
    } finally {
      if (inFlightSeq === seq) inFlightSeq = 0;
    }
  }

  function updateActiveResult(links, nextIndex, { scroll = true } = {}) {
    if (!links.length) return;
    links.forEach((link) => {
      link.parentElement.classList.remove(...ACTIVE_ITEM_CLASSES);
      link.setAttribute('aria-selected', 'false');
      const hint = link.querySelector('.search-enter-hint');
      if (hint) {
        hint.classList.add('opacity-0');
        hint.classList.remove('opacity-100');
      }
    });
    activeResultIndex = ((nextIndex % links.length) + links.length) % links.length;
    const activeLink = links[activeResultIndex];
    activeLink.parentElement.classList.add(...ACTIVE_ITEM_CLASSES);
    activeLink.setAttribute('aria-selected', 'true');
    const activeHint = activeLink.querySelector('.search-enter-hint');
    if (activeHint) {
      activeHint.classList.remove('opacity-0');
      activeHint.classList.add('opacity-100');
    }
    if (searchInput && activeLink.id) searchInput.setAttribute('aria-activedescendant', activeLink.id);
    if (scroll) activeLink.parentElement.scrollIntoView({ block: 'nearest' });
  }

  function activateCurrentResult(openInNewTab = false) {
    const links = Array.from(searchResults.querySelectorAll('a.search-result-link'));
    if (!links.length) return;
    const targetIndex = activeResultIndex >= 0 && activeResultIndex < links.length ? activeResultIndex : 0;
    const activeLink = links[targetIndex];
    if (!activeLink) return;
    if (openInNewTab) {
      trackSearchResultClick(activeLink.getAttribute('href') || activeLink.href, targetIndex, false);
      window.open(activeLink.href, '_blank', 'noopener');
    } else {
      activeLink.click();
    }
  }

  const dialog = createDialog({
    id: 'search',
    root: searchModal,
    initialFocus: searchInput,
    focusSelector: 'a[href], button:not([disabled]), input:not([disabled])',
    onOpen: () => { initClient(); },
    onClose: () => {
      flushSearchAnalytics();
      clearTimeout(debounceTimer);
      clearTimeout(analyticsTimer);
      pendingAnalytics = null;
      lastTrackedKey = '';
      hasPendingDebounce = false;
      pendingQueryPromise = null;
      inFlightSeq = 0;
      lastPointerX = null;
      lastPointerY = null;
      activeCategory = 'all';
      if (searchInput) searchInput.value = '';
      syncClearButton();
      renderFacetChips(allFacetCounts);
      resetResults();
    },
    onKeyDown: (e) => {
      if (e.isComposing || e.keyCode === 229) return;

      if (e.key === 'Enter') {
        const target = e.target;
        if (target && target.closest && (target.closest('button') || target.closest('a:not(.search-result-link)'))) {
          return;
        }
        e.preventDefault();
        const openInNewTab = e.metaKey || e.ctrlKey;
        if (hasPendingDebounce) {
          const expectedSeq = requestSeq + 1;
          pendingQueryPromise = executeQuery();
          pendingQueryPromise.then(() => {
            if (dialog.isOpen() && requestSeq === expectedSeq) activateCurrentResult(openInNewTab);
          });
        } else if (inFlightSeq && inFlightSeq === requestSeq && pendingQueryPromise) {
          const expectedSeq = requestSeq;
          pendingQueryPromise.then(() => {
            if (dialog.isOpen() && requestSeq === expectedSeq) activateCurrentResult(openInNewTab);
          });
        } else {
          activateCurrentResult(openInNewTab);
        }
        return;
      }

      const links = Array.from(searchResults.querySelectorAll('a.search-result-link'));
      if (!links.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (searchInput && document.activeElement !== searchInput) {
          searchInput.focus({ preventScroll: true });
        }
        updateActiveResult(links, activeResultIndex < 0 ? 0 : activeResultIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (searchInput && document.activeElement !== searchInput) {
          searchInput.focus({ preventScroll: true });
        }
        updateActiveResult(links, activeResultIndex <= 0 ? links.length - 1 : activeResultIndex - 1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        updateActiveResult(links, Math.min(links.length - 1, (activeResultIndex < 0 ? 0 : activeResultIndex) + 5));
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        updateActiveResult(links, Math.max(0, (activeResultIndex < 0 ? 0 : activeResultIndex) - 5));
      }
    },
  });

  searchTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      dialog.open();
    });
  });

  if (searchClose) searchClose.addEventListener('click', () => dialog.close());

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      flushSearchAnalytics();
      lastTrackedKey = '';
      searchInput.value = '';
      syncClearButton();
      searchInput.focus({ preventScroll: true });
      pendingQueryPromise = executeQuery();
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.isOpen()) dialog.close();
      else dialog.open();
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      syncClearButton();
      clearTimeout(debounceTimer);
      hasPendingDebounce = true;
      debounceTimer = setTimeout(() => {
        hasPendingDebounce = false;
        pendingQueryPromise = executeQuery();
      }, 150);
    });
  }

  function renderResults(results, query, total) {
    activeResultIndex = -1;
    searchResults.textContent = '';

    if (results.length === 0) {
      if (searchInput) {
        searchInput.removeAttribute('aria-activedescendant');
        searchInput.setAttribute('aria-expanded', 'false');
        searchInput.setAttribute('aria-controls', 'search-results');
      }
      const scope = activeCategory !== 'all' ? ` in ${activeCategory}` : '';
      showStatusMessage(query ? `No results found for "${query}"${scope}` : `No items found${scope}`);
      return;
    }

    const summaryBar = document.createElement('div');
    summaryBar.setAttribute('role', 'status');
    summaryBar.setAttribute('aria-live', 'polite');
    summaryBar.className = 'text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400 px-2 pb-1';
    summaryBar.textContent = total > results.length
      ? `Showing ${results.length} of ${total} matching pages`
      : `${total} matching ${total === 1 ? 'page' : 'pages'}`;
    searchResults.appendChild(summaryBar);

    const resultList = document.createElement('ul');
    resultList.id = 'search-results-list';
    resultList.setAttribute('role', 'listbox');
    resultList.setAttribute('aria-label', 'Search results');
    resultList.className = 'space-y-1';

    if (searchInput) {
      searchInput.setAttribute('aria-controls', resultList.id);
      searchInput.setAttribute('aria-expanded', 'true');
    }

    results.forEach((group, idx) => {
      const hits = Array.isArray(group.hits) ? group.hits : [group];
      const pageHit = hits.find((h) => !h.anchor) || hits[0];
      const meta = group.meta || {};
      const title = meta.title || (pageHit && pageHit.title) || (group.hierarchy && group.hierarchy[group.hierarchy.length - 1]) || group.url || '';
      const url = group.url || (pageHit && pageHit.url) || '#';
      const label = meta.label || (group.facets && group.facets.search_category && group.facets.search_category[0]) || '';
      const desc = (pageHit && pageHit.snippet) || (hits[0] && hits[0].snippet) || meta.description || '';

      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      li.className = 'rounded-xl px-3.5 py-3 transition-colors';

      const linkEl = document.createElement('a');
      linkEl.id = `search-result-${idx}`;
      linkEl.setAttribute('role', 'option');
      linkEl.setAttribute('aria-selected', 'false');
      linkEl.href = url;
      linkEl.className = 'search-result-link block no-underline';
      linkEl.addEventListener('click', () => {
        trackSearchResultClick(url, idx, false);
        dialog.close(false);
      });

      const headerRow = document.createElement('div');
      headerRow.className = 'flex items-center justify-between gap-2.5';

      const headingEl = document.createElement('h4');
      headingEl.className = 'text-[15px] sm:text-base font-semibold text-primary-strong dark:text-darkmode-primary leading-snug truncate';
      appendHighlightedText(headingEl, title, query);
      headerRow.appendChild(headingEl);

      const badgeWrap = document.createElement('div');
      badgeWrap.className = 'flex items-center gap-1.5 flex-shrink-0';
      if (typeof meta.stars === 'number' && meta.stars > 0) {
        const starsEl = document.createElement('span');
        starsEl.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100/90 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200 tabular-nums';
        starsEl.textContent = `\u2605 ${meta.stars.toLocaleString()}`;
        badgeWrap.appendChild(starsEl);
      }
      if (label) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-white/[0.08] dark:text-gray-200';
        badgeEl.textContent = label;
        badgeWrap.appendChild(badgeEl);
      }
      const enterHint = document.createElement('span');
      enterHint.setAttribute('aria-hidden', 'true');
      enterHint.className = 'search-enter-hint hidden sm:inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-mono text-primary-strong dark:text-darkmode-primary bg-white/80 dark:bg-white/[0.08] border border-primary/25 dark:border-darkmode-primary/30 opacity-0 transition-opacity';
      enterHint.textContent = '\u21b5';
      badgeWrap.appendChild(enterHint);
      headerRow.appendChild(badgeWrap);

      linkEl.appendChild(headerRow);

      if (desc) {
        const descEl = document.createElement('p');
        descEl.className = 'text-xs sm:text-sm text-gray-600 dark:text-gray-300/90 mt-1 line-clamp-2 leading-relaxed';
        appendHighlightedText(descEl, desc, query);
        linkEl.appendChild(descEl);
      }

      li.appendChild(linkEl);

      const sectionHits = hits.filter((h) => h.anchor && h.title).slice(0, 2);
      if (sectionHits.length) {
        const fragRow = document.createElement('div');
        fragRow.className = 'flex flex-wrap gap-1.5 mt-2';
        sectionHits.forEach((sh) => {
          const fragLink = document.createElement('a');
          fragLink.href = sh.url || `${url}#${sh.anchor}`;
          fragLink.className = 'text-[11px] font-medium px-2 py-0.5 rounded-md bg-gray-200/75 text-gray-700 hover:bg-primary-soft hover:text-primary-strong dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-darkmode-primary/20 dark:hover:text-white no-underline transition-colors';
          fragLink.textContent = `# ${sh.title}`;
          fragLink.addEventListener('click', () => {
            trackSearchResultClick(fragLink.getAttribute('href') || fragLink.href, idx, true);
            dialog.close(false);
          });
          fragRow.appendChild(fragLink);
        });
        li.appendChild(fragRow);
      }

      resultList.appendChild(li);
    });
    searchResults.appendChild(resultList);
    searchResults.scrollTop = 0;

    const renderedLinks = Array.from(resultList.querySelectorAll('a.search-result-link'));
    if (renderedLinks.length) {
      updateActiveResult(renderedLinks, 0, { scroll: false });
    }

    resultList.addEventListener('mousemove', (e) => {
      if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const li = e.target.closest('li');
      if (!li) return;
      const link = li.querySelector('a.search-result-link');
      if (!link) return;
      const idx = renderedLinks.indexOf(link);
      if (idx >= 0 && idx !== activeResultIndex) {
        updateActiveResult(renderedLinks, idx, { scroll: false });
      }
    });
  }
};

onReady(initSearch);
