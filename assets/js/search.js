(function () {
  'use strict';

  const initSearch = () => {
  const searchModal = document.querySelector('[data-search-modal]');
  const searchTriggers = document.querySelectorAll('[data-target="search-modal"]');
  const searchClose = document.querySelector('[data-search-close]');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchPlaceholder = document.getElementById('search-placeholder');

  if (!searchModal || !searchResults) return;

  const fuseJSSrc = searchModal.dataset.fuseJsSrc;
  const searchIndexURL = searchModal.dataset.searchIndexUrl;

  let fuse;
  let searchData;
  let isFuseInitialized = false;
  let initPromise = null;
  let debounceTimer;
  let previousFocus = null;
  let activeResultIndex = -1;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(script);
    });
  }

  function showStatusMessage(message) {
    searchResults.textContent = '';
    const msgDiv = document.createElement('div');
    msgDiv.className = 'text-center text-gray-500 py-4';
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

  function appendHighlightedText(parent, text, indices) {
    if (!text) return;
    if (!indices || indices.length === 0) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    const sortedIndices = [...indices].sort((a, b) => a[0] - b[0]);
    const frag = document.createDocumentFragment();
    let lastIndex = 0;
    sortedIndices.forEach(([start, end]) => {
      if (start > lastIndex) {
        frag.appendChild(document.createTextNode(text.substring(lastIndex, start)));
      }
      const matchStart = Math.max(lastIndex, start);
      if (end >= matchStart) {
        const mark = document.createElement('mark');
        mark.className = 'bg-fuchsia-200/75 dark:bg-fuchsia-500/50 rounded px-1 py-0.5';
        mark.textContent = text.substring(matchStart, end + 1);
        frag.appendChild(mark);
        lastIndex = end + 1;
      }
    });
    if (lastIndex < text.length) {
      frag.appendChild(document.createTextNode(text.substring(lastIndex)));
    }
    parent.appendChild(frag);
  }

  function runSearch(query) {
    if (query.length < 2) {
      resetResults();
      return;
    }

    if (typeof gtag === 'function') {
      gtag('event', 'search', { search_term: query });
    }

    const results = fuse.search(query, { limit: 20 });
    renderResults(results, query);
  }

  function initFuse() {
    if (isFuseInitialized) return Promise.resolve();
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        if (!searchIndexURL) {
          throw new Error('Search index URL not provided');
        }
        const tasks = [
          fetch(searchIndexURL).then((response) => {
            if (!response.ok) {
              throw new Error('Search index not found at ' + searchIndexURL);
            }
            return response.json();
          })
        ];
        if (typeof Fuse === 'undefined') {
          if (!fuseJSSrc) {
            throw new Error('Fuse.js library source URL not provided');
          }
          tasks.push(loadScript(fuseJSSrc));
        }

        const [loadedData] = await Promise.all(tasks);
        searchData = loadedData;
        const options = {
          keys: [
            { name: 'title', weight: 1.0 },
            { name: 'description', weight: 0.4 },
            { name: 'content', weight: 0.2 },
            { name: 'tags', weight: 0.4 },
            { name: 'categories', weight: 0.4 }
          ],
          includeMatches: true,
          minMatchCharLength: 2,
          threshold: 0.2,
          sortFn: (a, b) => {
            if (a.score !== b.score) {
              return a.score - b.score;
            }
            if (a.item.priority !== b.item.priority) {
              return a.item.priority - b.item.priority;
            }
            return a.refIndex - b.refIndex;
          }
        };
        fuse = new Fuse(searchData, options);
        isFuseInitialized = true;

        if (!searchModal.classList.contains('hidden') && searchInput) {
          const pendingQuery = searchInput.value.trim();
          if (pendingQuery.length >= 2) {
            runSearch(pendingQuery);
          }
        }
      } catch (e) {
        initPromise = null;
        console.error('Failed to initialize Fuse.js:', e);
        if (!searchModal.classList.contains('hidden')) {
          showStatusMessage('Search is temporarily unavailable. Please try again.');
        }
      }
    })();

    return initPromise;
  }

  const showModal = () => {
    if (!searchModal.classList.contains('hidden')) return;
    const ogModal = document.getElementById('og-image-modal');
    const ogClose = document.getElementById('og-modal-close');
    if (ogModal && !ogModal.classList.contains('hidden') && ogClose) ogClose.click();
    const lbClose = document.getElementById('lb-close');
    const lbOverlay = document.getElementById('lb-overlay');
    if (lbOverlay && lbOverlay.classList.contains('lb-open') && lbClose) lbClose.click();
    previousFocus = document.activeElement;
    searchModal.classList.remove('hidden');
    searchModal.classList.add('flex');
    searchModal.setAttribute('aria-hidden', 'false');
    if (searchInput) searchInput.focus();
    document.body.style.overflow = 'hidden';
    initFuse();
  };

  const hideModal = () => {
    if (searchModal.classList.contains('hidden')) return;
    clearTimeout(debounceTimer);
    searchModal.classList.add('hidden');
    searchModal.classList.remove('flex');
    searchModal.setAttribute('aria-hidden', 'true');
    if (searchInput) searchInput.value = '';
    resetResults();
    document.body.style.overflow = '';
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
    previousFocus = null;
  };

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

  searchTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      showModal();
    });
  });

  if (searchClose) searchClose.addEventListener('click', hideModal);

  searchModal.addEventListener('click', (e) => {
    if (e.target === searchModal) {
      hideModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    const isOpen = !searchModal.classList.contains('hidden');
    if (e.key === 'Escape' && isOpen) {
      hideModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isOpen) {
        hideModal();
      } else {
        showModal();
      }
      return;
    }
    if (!isOpen) return;
    if (e.key === 'Tab') {
      const fs = Array.from(searchModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')).filter(
        (el) => el.offsetParent !== null
      );
      if (fs.length) {
        const first = fs[0], last = fs[fs.length - 1];
        if (!searchModal.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    const links = Array.from(searchResults.querySelectorAll('a[href]'));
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
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const query = searchInput.value.trim();
        if (query.length < 2) {
          resetResults();
          return;
        }
        if (!isFuseInitialized) {
          showStatusMessage('Initializing search...');
          initFuse();
          return;
        }
        runSearch(query);
      }, 150);
    });
  }

  function renderResults(results, query) {
    activeResultIndex = -1;
    searchResults.textContent = '';
    if (results.length === 0) {
      if (searchInput) searchInput.setAttribute('aria-expanded', 'false');
      showStatusMessage(`No results found for "${query}"`);
      return;
    }
    if (searchInput) searchInput.setAttribute('aria-expanded', 'true');

    const resultList = document.createElement('ul');
    resultList.setAttribute('role', 'listbox');
    resultList.className = 'divide-y divide-border dark:divide-darkmode-border';

    results.forEach(({ item, matches = [] }, idx) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      li.className = 'p-4 hover:bg-theme-light dark:hover:bg-darkmode-theme-dark/50 rounded-md';

      const linkEl = document.createElement('a');
      linkEl.id = `search-result-${idx}`;
      linkEl.setAttribute('role', 'option');
      linkEl.setAttribute('aria-selected', 'false');
      linkEl.href = item.permalink || '#';
      linkEl.className = 'block';

      const headingEl = document.createElement('h4');
      headingEl.className = 'text-lg font-semibold text-primary dark:text-darkmode-primary';
      const titleMatch = matches.find(m => m.key === 'title');
      appendHighlightedText(headingEl, item.title || '', titleMatch ? titleMatch.indices : []);

      const descEl = document.createElement('p');
      descEl.className = 'text-sm text-text dark:text-darkmode-text mt-1';
      const rawDescription = item.description || (item.content ? item.content.substring(0, 150) + '...' : '');
      const descriptionMatch = matches.find(m => m.key === 'description');

      if (descriptionMatch && descriptionMatch.indices.length > 0) {
        appendHighlightedText(descEl, rawDescription, descriptionMatch.indices);
      } else {
        const contentMatch = matches.find(m => m.key === 'content');
        if (contentMatch && contentMatch.indices.length > 0 && item.content) {
          const firstStart = contentMatch.indices.reduce((min, [i]) => Math.min(min, i), contentMatch.indices[0][0]);
          const firstEnd = contentMatch.indices.reduce((min, [i, j]) => (i === firstStart ? j : min), contentMatch.indices[0][1]);
          const start = Math.max(0, firstStart - 30);
          const end = Math.min(item.content.length, firstEnd + 30);
          const snippet = item.content.substring(start, end);
          const adjustedIndices = contentMatch.indices
            .map(([i, j]) => [i - start, j - start])
            .filter(([i, j]) => j >= 0 && i < snippet.length)
            .map(([i, j]) => [Math.max(0, i), Math.min(snippet.length - 1, j)]);
          if (start > 0) descEl.appendChild(document.createTextNode('...'));
          appendHighlightedText(descEl, snippet, adjustedIndices);
          if (end < item.content.length) descEl.appendChild(document.createTextNode('...'));
        } else {
          descEl.textContent = rawDescription;
        }
      }

      linkEl.appendChild(headingEl);
      linkEl.appendChild(descEl);
      li.appendChild(linkEl);
      resultList.appendChild(li);
    });
    searchResults.appendChild(resultList);
  }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch);
  } else {
    initSearch();
  }
})();
