import { onReady, createDialog } from './ui-core.js';

const initSearch = () => {
  const searchModal = document.querySelector('[data-search-modal]');
  const searchTriggers = document.querySelectorAll('[data-target="search-modal"]');
  const searchClose = document.querySelector('[data-search-close]');
  const searchInput = document.getElementById('search-input');
  const searchFacets = document.getElementById('search-facets');
  const searchResults = document.getElementById('search-results');
  const searchPlaceholder = document.getElementById('search-placeholder');

  if (!searchModal || !searchResults) return;

  const searchClientUrl = searchModal.dataset.searchClient;
  let client = null;
  let initPromise = null;
  let allFacetCounts = {};
  let activeCategory = 'all';
  let debounceTimer;
  let activeResultIndex = -1;
  let requestSeq = 0;

  function showStatusMessage(message) {
    searchResults.textContent = '';
    const msgDiv = document.createElement('div');
    msgDiv.className = 'text-center text-gray-600 dark:text-gray-400 py-4';
    msgDiv.textContent = message;
    searchResults.appendChild(msgDiv);
  }

  function resetResults() {
    activeResultIndex = -1;
    if (searchInput) {
      searchInput.removeAttribute('aria-activedescendant');
      searchInput.setAttribute('aria-expanded', 'false');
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
      mark.className = 'bg-fuchsia-200/75 dark:bg-fuchsia-500/50 rounded px-1 py-0.5';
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

    const makeBtn = (value, label) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = activeCategory === value;
      btn.className = isActive
        ? 'contrib-filter-btn is-active'
        : 'contrib-filter-btn';
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        activeCategory = activeCategory === value && value !== 'all' ? 'all' : value;
        executeQuery();
      });
      return btn;
    };

    searchFacets.appendChild(makeBtn('all', 'All'));
    entries.forEach(([cat, count]) => {
      searchFacets.appendChild(makeBtn(cat, `${cat} (${count})`));
    });
    if (activeCategory !== 'all' && !entries.some(([cat]) => cat === activeCategory)) {
      searchFacets.appendChild(makeBtn(activeCategory, `${activeCategory} (0)`));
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
    const query = searchInput ? searchInput.value.trim() : '';
    const seq = ++requestSeq;

    if (query.length < 2 && activeCategory === 'all') {
      renderFacetChips(allFacetCounts);
      resetResults();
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
        if (typeof gtag === 'function') {
          gtag('event', 'search', { search_term: query });
        }
        res = await client.search(query, opts);
      } else {
        res = await client.list(opts);
      }
      if (seq !== requestSeq) return;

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
    }
  }

  function updateActiveResult(links, nextIndex) {
    if (!links.length) return;
    links.forEach((link) => {
      link.parentElement.classList.remove('bg-theme-light', 'dark:bg-darkmode-theme-dark/50');
      link.setAttribute('aria-selected', 'false');
    });
    activeResultIndex = (nextIndex + links.length) % links.length;
    const activeLink = links[activeResultIndex];
    activeLink.parentElement.classList.add('bg-theme-light', 'dark:bg-darkmode-theme-dark/50');
    activeLink.setAttribute('aria-selected', 'true');
    if (searchInput && activeLink.id) searchInput.setAttribute('aria-activedescendant', activeLink.id);
    activeLink.scrollIntoView({ block: 'nearest' });
  }

  const dialog = createDialog({
    id: 'search',
    root: searchModal,
    initialFocus: searchInput,
    focusSelector: 'a[href], button:not([disabled]), input:not([disabled])',
    onOpen: () => { initClient(); },
    onClose: () => {
      clearTimeout(debounceTimer);
      activeCategory = 'all';
      if (searchInput) searchInput.value = '';
      renderFacetChips(allFacetCounts);
      resetResults();
    },
    onKeyDown: (e) => {
      const links = Array.from(searchResults.querySelectorAll('a.search-result-link'));
      if (!links.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateActiveResult(links, activeResultIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateActiveResult(links, activeResultIndex <= 0 ? links.length - 1 : activeResultIndex - 1);
      } else if (e.key === 'Enter' && activeResultIndex >= 0 && links[activeResultIndex]) {
        e.preventDefault();
        links[activeResultIndex].click();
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

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.isOpen()) dialog.close();
      else dialog.open();
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => { executeQuery(); }, 150);
    });
  }

  function renderResults(results, query, total) {
    activeResultIndex = -1;
    searchResults.textContent = '';

    if (results.length === 0) {
      if (searchInput) searchInput.setAttribute('aria-expanded', 'false');
      const scope = activeCategory !== 'all' ? ` in ${activeCategory}` : '';
      showStatusMessage(query ? `No results found for "${query}"${scope}` : `No items found${scope}`);
      return;
    }
    if (searchInput) searchInput.setAttribute('aria-expanded', 'true');

    const summaryBar = document.createElement('div');
    summaryBar.className = 'text-xs text-gray-600 dark:text-gray-400 px-1 pb-1';
    summaryBar.textContent = total > results.length
      ? `Showing ${results.length} of ${total} matching pages`
      : `${total} matching ${total === 1 ? 'page' : 'pages'}`;
    searchResults.appendChild(summaryBar);

    const resultList = document.createElement('ul');
    resultList.setAttribute('role', 'listbox');
    resultList.className = 'divide-y divide-border dark:divide-darkmode-border';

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
      li.className = 'p-4 hover:bg-theme-light dark:hover:bg-darkmode-theme-dark/50 rounded-md';

      const linkEl = document.createElement('a');
      linkEl.id = `search-result-${idx}`;
      linkEl.setAttribute('role', 'option');
      linkEl.setAttribute('aria-selected', 'false');
      linkEl.href = url;
      linkEl.className = 'search-result-link block';
      linkEl.addEventListener('click', () => dialog.close(false));

      const headerRow = document.createElement('div');
      headerRow.className = 'flex items-center justify-between gap-3';

      const headingEl = document.createElement('h4');
      headingEl.className = 'text-lg font-semibold text-primary-strong dark:text-darkmode-primary';
      appendHighlightedText(headingEl, title, query);
      headerRow.appendChild(headingEl);

      const badgeWrap = document.createElement('div');
      badgeWrap.className = 'flex items-center gap-1.5 flex-shrink-0';
      if (typeof meta.stars === 'number' && meta.stars > 0) {
        const starsEl = document.createElement('span');
        starsEl.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200';
        starsEl.textContent = `\u2605 ${meta.stars.toLocaleString()}`;
        badgeWrap.appendChild(starsEl);
      }
      if (label) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200';
        badgeEl.textContent = label;
        badgeWrap.appendChild(badgeEl);
      }
      if (badgeWrap.childNodes.length) headerRow.appendChild(badgeWrap);

      linkEl.appendChild(headerRow);

      if (desc) {
        const descEl = document.createElement('p');
        descEl.className = 'text-sm text-text dark:text-darkmode-text mt-1';
        appendHighlightedText(descEl, desc, query);
        linkEl.appendChild(descEl);
      }

      li.appendChild(linkEl);

      const sectionHits = hits.filter((h) => h.anchor && h.title).slice(0, 2);
      if (sectionHits.length) {
        const fragRow = document.createElement('div');
        fragRow.className = 'flex flex-wrap gap-2 mt-2';
        sectionHits.forEach((sh) => {
          const fragLink = document.createElement('a');
          fragLink.href = sh.url || `${url}#${sh.anchor}`;
          fragLink.className = 'text-xs font-medium px-2 py-0.5 rounded bg-gray-100 text-gray-700 hover:text-primary-strong dark:bg-white/[0.08] dark:text-gray-300 dark:hover:text-darkmode-primary no-underline';
          fragLink.textContent = `# ${sh.title}`;
          fragLink.addEventListener('click', () => dialog.close(false));
          fragRow.appendChild(fragLink);
        });
        li.appendChild(fragRow);
      }

      resultList.appendChild(li);
    });
    searchResults.appendChild(resultList);
  }
};

onReady(initSearch);
