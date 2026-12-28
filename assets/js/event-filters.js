import { onReady } from './ui-core.js';

const trackFilter = (filterType, filterValue) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'event_catalog_filter', {
      filter_type: filterType,
      filter_value: filterValue,
      page_path: window.location.pathname,
    });
  }
};

const initEventDirectory = () => {
  const root = document.getElementById("event-directory");
  const grid = document.getElementById("event-grid");
  if (!root || !grid) return;

  const cards = Array.from(grid.querySelectorAll("[data-event-card]"));
  if (!cards.length) return;

  const layerButtons = Array.from(root.querySelectorAll("[data-event-layer-btn]"));
  const searchInput = document.getElementById("event-search");
  const levelSelect = document.getElementById("event-level-select");
  const resourceSelect = document.getElementById("event-resource-select");
  const sortSelect = document.getElementById("event-sort-select");
  const clearBtn = document.getElementById("event-clear-btn");
  const emptyState = document.getElementById("event-empty-state");
  const emptyResetBtn = document.getElementById("event-empty-reset");
  const statusCount = document.getElementById("event-status-count");
  const featuredStrip = document.getElementById("event-featured-strip");

  let activeLayer = "all";
  let activeLevel = "all";
  let activeResource = "all";
  let activeSort = "recent";
  let searchQuery = "";

  const hasOption = (selectEl, val) =>
    Boolean(selectEl) && Array.from(selectEl.options).some((opt) => opt.value === val);

  const readUrlParams = () => {
    const params = new URLSearchParams(window.location.search);
    const paramLayer = (params.get("layer") || "").trim().toLowerCase();
    if (
      paramLayer &&
      layerButtons.some((btn) => btn.dataset.eventLayerBtn === paramLayer && !btn.disabled)
    ) {
      activeLayer = paramLayer;
    }
    const paramLevel = (params.get("level") || "").trim().toLowerCase();
    if (paramLevel && hasOption(levelSelect, paramLevel)) {
      activeLevel = paramLevel;
      levelSelect.value = paramLevel;
    }
    const paramRes = (params.get("res") || "").trim().toLowerCase();
    if (paramRes && hasOption(resourceSelect, paramRes)) {
      activeResource = paramRes;
      resourceSelect.value = paramRes;
    }
    const paramSort = (params.get("sort") || "").trim().toLowerCase();
    if (paramSort && hasOption(sortSelect, paramSort)) {
      activeSort = paramSort;
      sortSelect.value = paramSort;
    }
    const paramQuery = params.get("q");
    if (paramQuery && searchInput) {
      searchQuery = paramQuery;
      searchInput.value = paramQuery;
    }
  };

  const syncUrl = () => {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    const params = new URLSearchParams(window.location.search);
    if (activeLayer !== "all") params.set("layer", activeLayer);
    else params.delete("layer");
    if (activeLevel !== "all") params.set("level", activeLevel);
    else params.delete("level");
    if (activeResource !== "all") params.set("res", activeResource);
    else params.delete("res");
    if (activeSort !== "recent") params.set("sort", activeSort);
    else params.delete("sort");
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery !== "") params.set("q", trimmedQuery);
    else params.delete("q");
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash || ""}`;
    window.history.replaceState(null, "", nextUrl);
  };

  const updateLayerButtons = () => {
    layerButtons.forEach((btn) => {
      const isActive = btn.dataset.eventLayerBtn === activeLayer;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
  };

  const applySort = () => {
    const sorted = [...cards].sort((a, b) => {
      if (activeSort === "alpha") {
        return (a.dataset.title || "").localeCompare(b.dataset.title || "");
      }
      if (activeSort === "featured") {
        const fDiff =
          (parseInt(a.dataset.featured || "999", 10) || 999) -
          (parseInt(b.dataset.featured || "999", 10) || 999);
        if (fDiff !== 0) return fDiff;
      }
      return (parseInt(a.dataset.order || "0", 10) || 0) - (parseInt(b.dataset.order || "0", 10) || 0);
    });
    const frag = document.createDocumentFragment();
    sorted.forEach((card) => frag.appendChild(card));
    grid.appendChild(frag);
  };

  const applyFilters = () => {
    const query = searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    let visibleCount = 0;

    cards.forEach((card) => {
      const layers = (card.dataset.layers || "").split(",").filter(Boolean);
      const levels = (card.dataset.levels || "").split(",").filter(Boolean);
      const resources = (card.dataset.resources || "").split(",").filter(Boolean);
      const haystack = card.dataset.search || "";

      const matchLayer = activeLayer === "all" || layers.includes(activeLayer);
      const matchLevel = activeLevel === "all" || levels.includes(activeLevel);
      const matchResource = activeResource === "all" || resources.includes(activeResource);
      const matchSearch = tokens.length === 0 || tokens.every((tok) => haystack.includes(tok));

      const visible = matchLayer && matchLevel && matchResource && matchSearch;
      card.classList.toggle("hidden", !visible);
      if (visible) visibleCount += 1;
    });

    const hasFilters =
      activeLayer !== "all" ||
      activeLevel !== "all" ||
      activeResource !== "all" ||
      query !== "";
    const hideFeatured = hasFilters || activeSort !== "recent";

    if (featuredStrip) {
      featuredStrip.classList.toggle("hidden", hideFeatured);
    }
    if (clearBtn) {
      clearBtn.classList.toggle("hidden", !hasFilters && activeSort === "recent");
    }
    if (emptyState) {
      emptyState.classList.toggle("hidden", visibleCount > 0);
    }
    if (statusCount) {
      const unit = cards.length === 1 ? "session" : "sessions";
      statusCount.textContent = `Showing ${visibleCount} of ${cards.length} ${unit}`;
    }
  };

  const resetAll = () => {
    activeLayer = "all";
    activeLevel = "all";
    activeResource = "all";
    activeSort = "recent";
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    if (levelSelect) levelSelect.value = "all";
    if (resourceSelect) resourceSelect.value = "all";
    if (sortSelect) sortSelect.value = "recent";
    applySort();
    updateLayerButtons();
    applyFilters();
    syncUrl();
  };

  layerButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      const nextLayer = btn.dataset.eventLayerBtn || "all";
      activeLayer = activeLayer === nextLayer && nextLayer !== "all" ? "all" : nextLayer;
      updateLayerButtons();
      applyFilters();
      syncUrl();
      trackFilter("stack_layer", activeLayer);
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value || "";
      applyFilters();
      syncUrl();
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && searchInput.value) {
        e.preventDefault();
        searchInput.value = "";
        searchQuery = "";
        applyFilters();
        syncUrl();
      }
    });
  }

  if (levelSelect) {
    levelSelect.addEventListener("change", () => {
      activeLevel = levelSelect.value || "all";
      applyFilters();
      syncUrl();
      trackFilter("level", activeLevel);
    });
  }

  if (resourceSelect) {
    resourceSelect.addEventListener("change", () => {
      activeResource = resourceSelect.value || "all";
      applyFilters();
      syncUrl();
      trackFilter("resource", activeResource);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      activeSort = sortSelect.value || "recent";
      applySort();
      applyFilters();
      syncUrl();
      trackFilter("sort", activeSort);
    });
  }

  if (clearBtn) clearBtn.addEventListener("click", resetAll);
  if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAll);

  readUrlParams();
  applySort();
  updateLayerButtons();
  applyFilters();
};

onReady(initEventDirectory);
