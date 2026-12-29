import { onReady } from './ui-core.js';

const trackEvent = (eventName, params) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, {
      ...params,
      page_path: window.location.pathname,
    });
  }
};

const trackFilter = (filterType, filterValue) => {
  trackEvent('hardware_directory_filter', {
    filter_type: filterType,
    filter_value: filterValue,
  });
};

const initHardwareDirectory = () => {
  const root = document.getElementById('hardware-directory');
  const grid = document.getElementById('hardware-grid');
  if (!root || !grid) return;

  const cards = Array.from(grid.querySelectorAll('[data-hardware-card]'));
  if (!cards.length) return;

  const layout = document.getElementById('hardware-layout');
  const tableWrap = document.getElementById('hardware-table-wrap');
  const tableBody = document.getElementById('hardware-table-body');
  const rows = tableBody ? Array.from(tableBody.querySelectorAll('[data-hardware-row]')) : [];
  const viewButtons = Array.from(root.querySelectorAll('[data-hardware-view]'));
  const statusButtons = Array.from(root.querySelectorAll('[data-hardware-status]'));
  const featureButtons = Array.from(root.querySelectorAll('[data-hardware-feature]'));
  const searchInput = document.getElementById('hardware-search');
  const availSelect = document.getElementById('hardware-avail-select');
  const archSelect = document.getElementById('hardware-arch-select');
  const orgSelect = document.getElementById('hardware-org-select');
  const sortSelect = document.getElementById('hardware-sort-select');
  const clearBtn = document.getElementById('hardware-clear-btn');
  const emptyState = document.getElementById('hardware-empty-state');
  const emptyResetBtn = document.getElementById('hardware-empty-reset');
  const statusCount = document.getElementById('hardware-status-count');

  const toRecord = (el) => ({
    el,
    order: parseInt(el.dataset.order || '0', 10) || 0,
    status: (el.dataset.status || '').toLowerCase(),
    availability: (el.dataset.availability || '').toLowerCase(),
    arch: (el.dataset.arch || '').toLowerCase(),
    org: (el.dataset.org || '').toLowerCase(),
    features: (el.dataset.features || '').split(',').filter(Boolean).map((f) => f.toLowerCase()),
    year: parseInt(el.dataset.year || '0', 10) || 0,
    title: (el.dataset.title || '').toLowerCase(),
    search: (el.dataset.search || '').toLowerCase(),
  });

  const cardRecords = cards.map(toRecord);
  const rowRecords = rows.map(toRecord);

  let activeView = 'cards';
  let activeStatus = 'all';
  let activeAvail = 'all';
  let activeArch = 'all';
  let activeOrg = 'all';
  let activeSort = 'recommended';
  let searchQuery = '';
  const activeFeatures = new Set();

  const hasOption = (selectEl, val) =>
    Boolean(selectEl) && Array.from(selectEl.options).some((opt) => opt.value === val);

  const readUrlParams = () => {
    const params = new URLSearchParams(window.location.search);

    const paramView = (params.get('view') || '').trim().toLowerCase();
    if (paramView === 'table' && tableWrap) {
      activeView = 'table';
    }

    const paramStatus = (params.get('status') || '').trim().toLowerCase();
    if (
      paramStatus &&
      statusButtons.some((btn) => btn.dataset.hardwareStatus === paramStatus && !btn.disabled)
    ) {
      activeStatus = paramStatus;
    }

    const paramAvail = (params.get('availability') || '').trim().toLowerCase();
    if (paramAvail && hasOption(availSelect, paramAvail)) {
      activeAvail = paramAvail;
      availSelect.value = paramAvail;
    }

    const paramArch = (params.get('arch') || '').trim().toLowerCase();
    if (paramArch && hasOption(archSelect, paramArch)) {
      activeArch = paramArch;
      archSelect.value = paramArch;
    }

    const paramOrg = (params.get('org') || '').trim().toLowerCase();
    if (paramOrg && hasOption(orgSelect, paramOrg)) {
      activeOrg = paramOrg;
      orgSelect.value = paramOrg;
    }

    const paramSort = (params.get('sort') || '').trim().toLowerCase();
    if (paramSort && hasOption(sortSelect, paramSort)) {
      activeSort = paramSort;
      sortSelect.value = paramSort;
    }

    const paramFeatures = (params.get('feature') || '').trim().toLowerCase();
    if (paramFeatures) {
      const validFeatures = new Set(featureButtons.map((btn) => (btn.dataset.hardwareFeature || '').toLowerCase()));
      paramFeatures
        .split(',')
        .map((f) => f.trim())
        .filter((f) => validFeatures.has(f))
        .forEach((f) => activeFeatures.add(f));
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
    if (activeView !== 'cards') params.set('view', activeView);
    else params.delete('view');
    if (activeStatus !== 'all') params.set('status', activeStatus);
    else params.delete('status');
    if (activeAvail !== 'all') params.set('availability', activeAvail);
    else params.delete('availability');
    if (activeArch !== 'all') params.set('arch', activeArch);
    else params.delete('arch');
    if (activeOrg !== 'all') params.set('org', activeOrg);
    else params.delete('org');
    if (activeSort !== 'recommended') params.set('sort', activeSort);
    else params.delete('sort');
    if (activeFeatures.size > 0) params.set('feature', Array.from(activeFeatures).sort().join(','));
    else params.delete('feature');
    const trimmed = searchQuery.trim();
    if (trimmed !== '') params.set('q', trimmed);
    else params.delete('q');
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
    window.history.replaceState(null, '', nextUrl);
  };

  const updateView = (visibleCount) => {
    const showTable = activeView === 'table' && Boolean(tableWrap);
    if (layout) {
      layout.classList.toggle('is-table-view', showTable);
    }
    viewButtons.forEach((btn) => {
      const isActive = btn.dataset.hardwareView === activeView;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    grid.classList.toggle('hidden', showTable || visibleCount === 0);
    if (tableWrap) {
      tableWrap.classList.toggle('hidden', !showTable || visibleCount === 0);
    }
  };

  const updateButtonStates = () => {
    statusButtons.forEach((btn) => {
      const isActive = btn.dataset.hardwareStatus === activeStatus;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    featureButtons.forEach((btn) => {
      const feat = (btn.dataset.hardwareFeature || '').toLowerCase();
      const isActive = activeFeatures.has(feat);
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const compareRecords = (a, b) => {
    if (activeSort === 'alpha') {
      return a.title.localeCompare(b.title);
    }
    if (activeSort === 'newest') {
      const diff = b.year - a.year;
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    if (activeSort === 'oldest') {
      const aYr = a.year || 9999;
      const bYr = b.year || 9999;
      const diff = aYr - bYr;
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    return a.order - b.order;
  };

  const applySort = () => {
    const cardFrag = document.createDocumentFragment();
    [...cardRecords].sort(compareRecords).forEach((rec) => cardFrag.appendChild(rec.el));
    grid.appendChild(cardFrag);

    if (tableBody && rowRecords.length) {
      const rowFrag = document.createDocumentFragment();
      [...rowRecords].sort(compareRecords).forEach((rec) => rowFrag.appendChild(rec.el));
      tableBody.appendChild(rowFrag);
    }
  };

  const applyFilters = () => {
    const query = searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    let visibleCount = 0;

    const matches = (rec) => {
      const matchStatus = activeStatus === 'all' || rec.status === activeStatus;
      const matchAvail = activeAvail === 'all' || rec.availability === activeAvail;
      const matchArch = activeArch === 'all' || rec.arch === activeArch;
      const matchOrg = activeOrg === 'all' || rec.org === activeOrg;
      let matchFeatures = true;
      for (const feat of activeFeatures) {
        if (!rec.features.includes(feat)) {
          matchFeatures = false;
          break;
        }
      }
      const matchSearch = tokens.length === 0 || tokens.every((tok) => rec.search.includes(tok));
      return matchStatus && matchAvail && matchArch && matchOrg && matchFeatures && matchSearch;
    };

    cardRecords.forEach((rec) => {
      const visible = matches(rec);
      rec.el.classList.toggle('hidden', !visible);
      if (visible) visibleCount += 1;
    });

    rowRecords.forEach((rec) => {
      rec.el.classList.toggle('hidden', !matches(rec));
    });

    const hasFilters =
      activeStatus !== 'all' ||
      activeAvail !== 'all' ||
      activeArch !== 'all' ||
      activeOrg !== 'all' ||
      activeFeatures.size > 0 ||
      query !== '' ||
      activeSort !== 'recommended';

    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !hasFilters);
    }
    if (emptyState) {
      emptyState.classList.toggle('hidden', visibleCount > 0);
    }
    updateView(visibleCount);
    if (statusCount) {
      const unit = cardRecords.length === 1 ? 'hardware system' : 'hardware systems';
      statusCount.textContent = `Showing ${visibleCount} of ${cardRecords.length} ${unit}`;
    }
  };

  const resetAll = () => {
    activeStatus = 'all';
    activeAvail = 'all';
    activeArch = 'all';
    activeOrg = 'all';
    activeSort = 'recommended';
    searchQuery = '';
    activeFeatures.clear();
    if (searchInput) searchInput.value = '';
    if (availSelect) availSelect.value = 'all';
    if (archSelect) archSelect.value = 'all';
    if (orgSelect) orgSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'recommended';
    applySort();
    updateButtonStates();
    applyFilters();
    syncUrl();
  };

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextView = btn.dataset.hardwareView === 'table' ? 'table' : 'cards';
      if (nextView === activeView) return;
      activeView = nextView;
      applyFilters();
      syncUrl();
      trackEvent('hardware_view_toggle', { view: activeView });
    });
  });

  statusButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const nextStatus = btn.dataset.hardwareStatus || 'all';
      activeStatus = activeStatus === nextStatus && nextStatus !== 'all' ? 'all' : nextStatus;
      updateButtonStates();
      applyFilters();
      syncUrl();
      trackFilter('status', activeStatus);
    });
  });

  featureButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const feat = (btn.dataset.hardwareFeature || '').toLowerCase();
      if (!feat) return;
      if (activeFeatures.has(feat)) activeFeatures.delete(feat);
      else activeFeatures.add(feat);
      updateButtonStates();
      applyFilters();
      syncUrl();
      trackFilter('feature', activeFeatures.has(feat) ? feat : `clear:${feat}`);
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

  if (availSelect) {
    availSelect.addEventListener('change', () => {
      activeAvail = availSelect.value || 'all';
      applyFilters();
      syncUrl();
      trackFilter('availability', activeAvail);
    });
  }

  if (archSelect) {
    archSelect.addEventListener('change', () => {
      activeArch = archSelect.value || 'all';
      applyFilters();
      syncUrl();
      trackFilter('architecture', activeArch);
    });
  }

  if (orgSelect) {
    orgSelect.addEventListener('change', () => {
      activeOrg = orgSelect.value || 'all';
      applyFilters();
      syncUrl();
      trackFilter('organization', activeOrg);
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

  readUrlParams();
  applySort();
  updateButtonStates();
  applyFilters();
};

onReady(initHardwareDirectory);