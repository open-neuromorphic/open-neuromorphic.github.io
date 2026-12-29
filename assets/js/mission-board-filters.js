import { onReady, getElementByHash } from './ui-core.js';

const trackFilter = (filterType, filterValue) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'mission_board_filter', {
      filter_type: filterType,
      filter_value: filterValue,
      page_path: window.location.pathname,
    });
  }
};

const initMissionBoardFilters = () => {
  const root = document.getElementById('mission-board-directory');
  if (!root) return;

  const cards = Array.from(root.querySelectorAll('[data-project-card]'));
  if (!cards.length) return;

  const scopeButtons = Array.from(root.querySelectorAll('[data-mission-scope]'));
  const tagButtons = Array.from(root.querySelectorAll('[data-mission-tag]'));
  const searchInput = document.getElementById('mission-search');
  const projectSelect = document.getElementById('mission-project-select');
  const langSelect = document.getElementById('mission-lang-select');
  const sortSelect = document.getElementById('mission-sort-select');
  const clearBtn = document.getElementById('mission-clear-btn');
  const statusCount = document.getElementById('mission-status-count');
  const emptyState = document.getElementById('mission-empty-state');
  const emptyResetBtn = document.getElementById('mission-empty-reset');
  const activeSection = document.getElementById('active-issues-section');
  const activeGrid = document.getElementById('mission-project-grid');
  const caughtUpSection = document.getElementById('caught-up-partners-section');
  const caughtUpGrid = document.getElementById('caught-up-project-grid');
  const toc = document.getElementById('TableOfContents');

  const cardRecords = cards.map((card) => {
    const issueItems = Array.from(card.querySelectorAll('.issue-item')).map((el) => ({
      el,
      tags: Array.from(el.querySelectorAll('[data-issue-tag]')).map(
        (tagEl) => (tagEl.dataset.issueTag || '').toLowerCase()
      ),
      search: (el.dataset.issueSearch || '').toLowerCase(),
      inOverflow: Boolean(el.closest('details.mission-more-issues')),
    }));
    return {
      el: card,
      group: card.dataset.projectGroup || 'active',
      slug: card.dataset.projectSlug || '',
      collab: card.dataset.collab === 'true',
      starter: card.dataset.starter === 'true',
      language: (card.dataset.language || '').toLowerCase(),
      stars: parseInt(card.dataset.stars || '0', 10) || 0,
      activity: card.dataset.activity || '',
      order: parseInt(card.dataset.order || '0', 10) || 0,
      title: (card.dataset.title || '').toLowerCase(),
      metaSearch: (card.dataset.metaSearch || card.dataset.search || '').toLowerCase(),
      moreDetails: card.querySelector('details.mission-more-issues'),
      autoOpened: false,
      issueItems,
    };
  });

  const totalIssuesAll = cardRecords.reduce((sum, rec) => sum + rec.issueItems.length, 0);

  let activeScope = 'all';
  let activeTag = null;
  let activeProject = 'all';
  let activeLang = 'all';
  let activeSort = 'recommended';
  let searchQuery = '';

  const hasOption = (selectEl, val) =>
    Boolean(selectEl) && Array.from(selectEl.options).some((opt) => opt.value === val);

  const readUrlParams = () => {
    const params = new URLSearchParams(window.location.search);

    const paramScope = (params.get('scope') || '').trim().toLowerCase();
    if (paramScope && scopeButtons.some((btn) => btn.dataset.missionScope === paramScope && !btn.disabled)) {
      activeScope = paramScope;
    }

    const paramTag = (params.get('tag') || '').trim().toLowerCase();
    if (paramTag && tagButtons.some((btn) => (btn.dataset.missionTag || '').toLowerCase() === paramTag)) {
      activeTag = paramTag;
    }

    const paramProject = (params.get('project') || '').trim();
    if (paramProject && hasOption(projectSelect, paramProject)) {
      activeProject = paramProject;
      projectSelect.value = paramProject;
    }

    const paramLang = (params.get('lang') || '').trim().toLowerCase();
    if (paramLang && hasOption(langSelect, paramLang)) {
      activeLang = paramLang;
      langSelect.value = paramLang;
    }

    const paramSort = (params.get('sort') || '').trim().toLowerCase();
    if (paramSort && hasOption(sortSelect, paramSort)) {
      activeSort = paramSort;
      sortSelect.value = paramSort;
    }

    const paramQuery = params.get('q');
    if (paramQuery && searchInput) {
      searchQuery = paramQuery;
      searchInput.value = paramQuery;
    }
  };

  const syncUrl = () => {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    const params = new URLSearchParams(window.location.search);
    if (activeScope !== 'all') params.set('scope', activeScope);
    else params.delete('scope');
    if (activeTag) params.set('tag', activeTag);
    else params.delete('tag');
    if (activeProject !== 'all') params.set('project', activeProject);
    else params.delete('project');
    if (activeLang !== 'all') params.set('lang', activeLang);
    else params.delete('lang');
    if (activeSort !== 'recommended') params.set('sort', activeSort);
    else params.delete('sort');
    const trimmed = searchQuery.trim();
    if (trimmed !== '') params.set('q', trimmed);
    else params.delete('q');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
    window.history.replaceState(null, '', nextUrl);
  };

  const updateButtonStates = () => {
    scopeButtons.forEach((btn) => {
      const isActive = btn.dataset.missionScope === activeScope;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    tagButtons.forEach((btn) => {
      const isActive = Boolean(activeTag) && (btn.dataset.missionTag || '').toLowerCase() === activeTag;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const compareRecords = (a, b) => {
    if (activeSort === 'alpha') {
      return a.title.localeCompare(b.title);
    }
    if (activeSort === 'stars') {
      const diff = b.stars - a.stars;
      return diff !== 0 ? diff : a.order - b.order;
    }
    if (activeSort === 'recent') {
      const cmp = b.activity.localeCompare(a.activity);
      return cmp !== 0 ? cmp : a.order - b.order;
    }
    return a.order - b.order;
  };

  const reorderGrid = (gridEl, groupName) => {
    if (!gridEl) return;
    const subset = cardRecords.filter((rec) => rec.group === groupName).sort(compareRecords);
    const frag = document.createDocumentFragment();
    subset.forEach((rec) => frag.appendChild(rec.el));
    gridEl.appendChild(frag);
  };

  const applySort = () => {
    reorderGrid(activeGrid, 'active');
    reorderGrid(caughtUpGrid, 'caught-up');
  };

  const applyFilters = () => {
    const query = searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const hasIssueNarrowing = Boolean(activeTag) || tokens.length > 0;

    let visibleActiveCards = 0;
    let visibleCaughtUpCards = 0;
    let visibleIssuesTotal = 0;

    cardRecords.forEach((rec) => {
      const matchScope =
        activeScope === 'all' ||
        (activeScope === 'collab' && rec.collab) ||
        (activeScope === 'starter' && rec.starter);
      const matchProject = activeProject === 'all' || rec.slug === activeProject;
      const matchLang = activeLang === 'all' || rec.language === activeLang;
      const cardMetaMatches = tokens.length === 0 || tokens.every((tok) => rec.metaSearch.includes(tok));

      let cardVisible = false;

      if (rec.issueItems.length > 0) {
        let visibleInCard = 0;
        let visibleInOverflow = 0;

        rec.issueItems.forEach((item) => {
          const matchTag = !activeTag || item.tags.includes(activeTag);
          const matchSearch =
            cardMetaMatches ||
            tokens.every((tok) => rec.metaSearch.includes(tok) || item.search.includes(tok));
          const visible = matchTag && matchSearch;
          item.el.classList.toggle('hidden', !visible);
          if (visible) {
            visibleInCard += 1;
            if (item.inOverflow) visibleInOverflow += 1;
          }
        });

        if (rec.moreDetails) {
          if (hasIssueNarrowing) {
            rec.moreDetails.classList.toggle('hidden', visibleInOverflow === 0);
            if (visibleInOverflow > 0) {
              rec.moreDetails.open = true;
              rec.autoOpened = true;
            } else if (rec.autoOpened) {
              rec.moreDetails.open = false;
              rec.autoOpened = false;
            }
          } else {
            rec.moreDetails.classList.remove('hidden');
            if (rec.autoOpened) {
              rec.moreDetails.open = false;
              rec.autoOpened = false;
            }
          }
        }

        cardVisible = matchScope && matchProject && matchLang && visibleInCard > 0;
        if (cardVisible) {
          visibleActiveCards += 1;
          visibleIssuesTotal += visibleInCard;
        }
      } else {
        cardVisible = matchScope && matchProject && matchLang && !activeTag && cardMetaMatches;
        if (cardVisible) {
          visibleCaughtUpCards += 1;
        }
      }

      rec.el.classList.toggle('hidden', !cardVisible);
    });

    const visibleProjectsTotal = visibleActiveCards + visibleCaughtUpCards;
    if (activeSection) {
      activeSection.classList.toggle('hidden', visibleActiveCards === 0);
    }
    if (caughtUpSection) {
      caughtUpSection.classList.toggle('hidden', visibleCaughtUpCards === 0);
    }
    if (emptyState) {
      emptyState.classList.toggle('hidden', visibleProjectsTotal > 0);
    }

    const hasFilters =
      activeScope !== 'all' ||
      Boolean(activeTag) ||
      activeProject !== 'all' ||
      activeLang !== 'all' ||
      query !== '' ||
      activeSort !== 'recommended';

    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !hasFilters);
    }

    if (statusCount) {
      if (totalIssuesAll > 0 && visibleIssuesTotal > 0) {
        const issueWord = visibleIssuesTotal === 1 ? 'issue' : 'issues';
        const projWord = visibleProjectsTotal === 1 ? 'project' : 'projects';
        statusCount.textContent = `Showing ${visibleIssuesTotal} ${issueWord} across ${visibleProjectsTotal} ${projWord}`;
      } else if (visibleProjectsTotal > 0) {
        const repoWord = visibleProjectsTotal === 1 ? 'repository' : 'repositories';
        statusCount.textContent = `Showing ${visibleProjectsTotal} of ${cardRecords.length} tracked ${repoWord}`;
      } else {
        statusCount.textContent = 'Showing 0 matching projects';
      }
    }
  };

  const resetAll = () => {
    activeScope = 'all';
    activeTag = null;
    activeProject = 'all';
    activeLang = 'all';
    activeSort = 'recommended';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    if (projectSelect) projectSelect.value = 'all';
    if (langSelect) langSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'recommended';
    cardRecords.forEach((rec) => {
      if (rec.moreDetails) {
        rec.moreDetails.open = false;
        rec.autoOpened = false;
      }
    });
    applySort();
    updateButtonStates();
    applyFilters();
    syncUrl();
  };

  const resolveHashTarget = (hash) => {
    const byId = getElementByHash(hash);
    if (byId) return byId;
    if (!hash || !hash.startsWith('#') || hash.length < 2) return null;
    const slug = decodeURIComponent(hash.slice(1)).toLowerCase();
    const match = cardRecords.find((rec) => rec.slug.toLowerCase() === slug);
    return match ? match.el : null;
  };

  const scrollToTarget = (element) => {
    if (!element) return;
    const header = document.querySelector('header');
    const offset = (header ? header.getBoundingClientRect().height : 80) + 24;
    const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  };

  scopeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const nextScope = btn.dataset.missionScope || 'all';
      activeScope = activeScope === nextScope && nextScope !== 'all' ? 'all' : nextScope;
      updateButtonStates();
      applyFilters();
      syncUrl();
      trackFilter('scope', activeScope);
    });
  });

  tagButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTag = (btn.dataset.missionTag || '').toLowerCase();
      activeTag = activeTag === nextTag ? null : nextTag;
      updateButtonStates();
      applyFilters();
      syncUrl();
      trackFilter('tag', activeTag || 'clear');
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value || '';
      applyFilters();
      syncUrl();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        searchInput.value = '';
        searchQuery = '';
        applyFilters();
        syncUrl();
      }
    });
  }

  if (projectSelect) {
    projectSelect.addEventListener('change', () => {
      activeProject = projectSelect.value || 'all';
      applyFilters();
      syncUrl();
      trackFilter('project', activeProject);
    });
  }

  if (langSelect) {
    langSelect.addEventListener('change', () => {
      activeLang = langSelect.value || 'all';
      applyFilters();
      syncUrl();
      trackFilter('language', activeLang);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      activeSort = sortSelect.value || 'recommended';
      applySort();
      applyFilters();
      syncUrl();
      trackFilter('sort', activeSort);
    });
  }

  if (clearBtn) clearBtn.addEventListener('click', resetAll);
  if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);

  if (toc) {
    toc.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      const target = resolveHashTarget(hash);
      if (!target) return;
      e.preventDefault();
      if (target.classList.contains('hidden') || target.closest('.hidden')) {
        resetAll();
      }
      scrollToTarget(target);
      if (window.history && typeof window.history.pushState === 'function') {
        window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
      }
    });
  }

  readUrlParams();
  applySort();
  updateButtonStates();
  applyFilters();

  if (window.location.hash) {
    const target = resolveHashTarget(window.location.hash);
    if (target) {
      if (target.classList.contains('hidden') || target.closest('.hidden')) resetAll();
      setTimeout(() => scrollToTarget(target), 60);
    }
  }
};

onReady(initMissionBoardFilters);
