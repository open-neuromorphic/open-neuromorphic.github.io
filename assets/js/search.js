(function () {
  'use strict';

  const searchModal = document.querySelector('[data-search-modal]');
  const searchTriggers = document.querySelectorAll('[data-target="search-modal"]');
  const searchClose = document.querySelector('[data-search-close]');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchPlaceholder = document.getElementById('search-placeholder');

  if (!searchModal) return;

  const fuseJSSrc = searchModal.dataset.fuseJsSrc || window.fuseJSSrc;
  const searchIndexURL = searchModal.dataset.searchIndexUrl || window.searchIndexURL;

  let fuse;
  let searchData;
  let isFuseInitialized = false;
  let initPromise = null;
  let debounceTimer;

  const escapeHtml = (str) => {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function runSearch(query) {
    if (query.length < 2) {
      searchResults.innerHTML = '';
      if (searchPlaceholder) searchResults.appendChild(searchPlaceholder);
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
        if (typeof Fuse === 'undefined') {
          if (!fuseJSSrc) {
            throw new Error('Fuse.js library source URL not provided');
          }
          await loadScript(fuseJSSrc);
        }

        if (!searchIndexURL) {
          throw new Error('Search index URL not provided');
        }
        const response = await fetch(searchIndexURL);
        if (!response.ok) {
          throw new Error('Search index not found at ' + searchIndexURL);
        }
        searchData = await response.json();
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
      }
    })();

    return initPromise;
  }

  const showModal = () => {
    searchModal.classList.remove('hidden');
    searchModal.classList.add('flex');
    searchInput.focus();
    document.body.style.overflow = 'hidden';
    initFuse();
  };

  const hideModal = () => {
    searchModal.classList.add('hidden');
    searchModal.classList.remove('flex');
    searchInput.value = '';
    searchResults.innerHTML = '';
    if (searchPlaceholder) {
      searchResults.appendChild(searchPlaceholder);
    }
    document.body.style.overflow = '';
  };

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
    if (e.key === 'Escape' && !searchModal.classList.contains('hidden')) {
      hideModal();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      showModal();
    }
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const query = searchInput.value.trim();
        if (query.length < 2) {
          searchResults.innerHTML = '';
          if (searchPlaceholder) searchResults.appendChild(searchPlaceholder);
          return;
        }
        if (!isFuseInitialized) {
          searchResults.innerHTML = '<div class="text-center text-gray-500 py-4">Initializing search...</div>';
          initFuse();
          return;
        }
        runSearch(query);
      }, 150);
    });
  }

  function renderResults(results, query) {
    searchResults.innerHTML = '';
    if (results.length === 0) {
      const noResultsDiv = document.createElement('div');
      noResultsDiv.className = 'text-center text-gray-500 py-4';
      noResultsDiv.textContent = `No results found for "${query}"`;
      searchResults.appendChild(noResultsDiv);
      return;
    }

    const resultList = document.createElement('ul');
    resultList.className = 'divide-y divide-border dark:divide-darkmode-border';

    results.forEach(({ item, matches = [] }) => {
      const li = document.createElement('li');
      li.className = 'p-4 hover:bg-theme-light dark:hover:bg-darkmode-theme-dark/50 rounded-md';

      const titleMatch = matches.find(m => m.key === 'title');
      const titleHtml = titleMatch && titleMatch.indices.length > 0
        ? highlight(item.title, titleMatch.indices)
        : escapeHtml(item.title);

      const rawDescription = item.description || (item.content ? item.content.substring(0, 150) + '...' : '');
      const descriptionMatch = matches.find(m => m.key === 'description');
      let descriptionHtml;

      if (descriptionMatch && descriptionMatch.indices.length > 0) {
        descriptionHtml = highlight(rawDescription, descriptionMatch.indices);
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
          descriptionHtml = (start > 0 ? '...' : '') + highlight(snippet, adjustedIndices) + (end < item.content.length ? '...' : '');
        } else {
          descriptionHtml = escapeHtml(rawDescription);
        }
      }

      const linkEl = document.createElement('a');
      linkEl.href = item.permalink || '#';
      linkEl.className = 'block';

      const headingEl = document.createElement('h4');
      headingEl.className = 'text-lg font-semibold text-primary dark:text-darkmode-primary';
      headingEl.innerHTML = titleHtml;

      const descEl = document.createElement('p');
      descEl.className = 'text-sm text-text dark:text-darkmode-text mt-1';
      descEl.innerHTML = descriptionHtml;

      linkEl.appendChild(headingEl);
      linkEl.appendChild(descEl);
      li.appendChild(linkEl);
      resultList.appendChild(li);
    });
    searchResults.appendChild(resultList);
  }

  function highlight(text, indices) {
    if (!text) return '';
    const sortedIndices = [...indices].sort((a, b) => a[0] - b[0]);
    let result = '';
    let lastIndex = 0;
    sortedIndices.forEach(([start, end]) => {
      if (start > lastIndex) {
        result += escapeHtml(text.substring(lastIndex, start));
      }
      const matchStart = Math.max(lastIndex, start);
      if (end >= matchStart) {
        result += `<mark class="bg-fuchsia-200/75 dark:bg-fuchsia-500/50 rounded px-1 py-0.5">${escapeHtml(text.substring(matchStart, end + 1))}</mark>`;
        lastIndex = end + 1;
      }
    });
    if (lastIndex < text.length) {
      result += escapeHtml(text.substring(lastIndex));
    }
    return result;
  }
})();
