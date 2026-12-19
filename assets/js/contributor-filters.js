(function () {
  "use strict";

  const initDirectoryFilters = () => {
    const root = document.getElementById("contributor-directory");
    const grid = document.getElementById("contrib-grid");
    if (!root || !grid) return;

    const cards = Array.from(grid.querySelectorAll("[data-contrib-card]"));
    const tabButtons = Array.from(root.querySelectorAll("[data-contrib-tab]"));
    const searchInput = document.getElementById("contrib-search");
    const yearSelect = document.getElementById("contrib-year-select");
    const sortSelect = document.getElementById("contrib-sort-select");
    const clearBtn = document.getElementById("contrib-clear-btn");
    const emptyState = document.getElementById("contrib-empty-state");
    const emptyResetBtn = document.getElementById("contrib-empty-reset");
    const statusCount = document.getElementById("contrib-status-count");

    let activeGroup = "all";
    let activeYear = "all";
    let searchQuery = "";
    let activeSort = "featured";

    const readUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      const paramRole = (params.get("role") || "").trim().toLowerCase();
      if (paramRole && tabButtons.some((btn) => btn.dataset.contribTab === paramRole)) {
        activeGroup = paramRole;
      }
      const paramYear = (params.get("year") || "").trim();
      if (paramYear && yearSelect && Array.from(yearSelect.options).some((opt) => opt.value === paramYear)) {
        activeYear = paramYear;
        yearSelect.value = paramYear;
      }
      const paramSort = (params.get("sort") || "").trim().toLowerCase();
      if (paramSort && sortSelect && Array.from(sortSelect.options).some((opt) => opt.value === paramSort)) {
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
      if (activeGroup !== "all") params.set("role", activeGroup);
      else params.delete("role");
      if (activeYear !== "all") params.set("year", activeYear);
      else params.delete("year");
      if (activeSort !== "featured") params.set("sort", activeSort);
      else params.delete("sort");
      const trimmedQuery = searchQuery.trim();
      if (trimmedQuery !== "") params.set("q", trimmedQuery);
      else params.delete("q");
      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash || ""}`;
      window.history.replaceState(null, "", nextUrl);
    };

    const updateTabs = () => {
      tabButtons.forEach((btn) => {
        const isActive = btn.dataset.contribTab === activeGroup;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    };

    const applySort = () => {
      const sorted = [...cards].sort((a, b) => {
        if (activeSort === "alpha") {
          return (a.dataset.name || "").localeCompare(b.dataset.name || "");
        }
        if (activeSort === "recent") {
          const yDiff = (parseInt(b.dataset.latestYear || "0", 10) || 0) - (parseInt(a.dataset.latestYear || "0", 10) || 0);
          if (yDiff !== 0) return yDiff;
          return (parseInt(a.dataset.order || "0", 10) || 0) - (parseInt(b.dataset.order || "0", 10) || 0);
        }
        if (activeSort === "count") {
          const cDiff = (parseInt(b.dataset.total || "0", 10) || 0) - (parseInt(a.dataset.total || "0", 10) || 0);
          if (cDiff !== 0) return cDiff;
          return (a.dataset.name || "").localeCompare(b.dataset.name || "");
        }
        if (activeGroup === "foundational") {
          const fDiff = (parseInt(b.dataset.founder || "0", 10) || 0) - (parseInt(a.dataset.founder || "0", 10) || 0);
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
        const groups = (card.dataset.groups || "").split(",").filter(Boolean);
        const years = (card.dataset.years || "").split(",").filter(Boolean);
        const haystack = card.dataset.search || "";

        const matchGroup = activeGroup === "all" || groups.includes(activeGroup);
        const matchYear = activeYear === "all" || years.includes(activeYear);
        const matchSearch = tokens.length === 0 || tokens.every((tok) => haystack.includes(tok));

        const visible = matchGroup && matchYear && matchSearch;
        card.classList.toggle("hidden", !visible);
        if (visible) visibleCount += 1;
      });

      const hasFilters = activeGroup !== "all" || activeYear !== "all" || query !== "";
      if (clearBtn) {
        clearBtn.classList.toggle("hidden", !hasFilters);
      }
      if (emptyState) {
        emptyState.classList.toggle("hidden", visibleCount > 0);
      }
      if (statusCount) {
        statusCount.textContent = `Showing ${visibleCount} of ${cards.length} contributors`;
      }
    };

    const resetAll = () => {
      activeGroup = "all";
      activeYear = "all";
      searchQuery = "";
      if (searchInput) searchInput.value = "";
      if (yearSelect) yearSelect.value = "all";
      if (activeSort === "featured") {
        applySort();
      }
      updateTabs();
      applyFilters();
      syncUrl();
    };

    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextGroup = btn.dataset.contribTab || "all";
        activeGroup = activeGroup === nextGroup && nextGroup !== "all" ? "all" : nextGroup;
        if (activeSort === "featured") {
          applySort();
        }
        updateTabs();
        applyFilters();
        syncUrl();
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

    if (yearSelect) {
      yearSelect.addEventListener("change", () => {
        activeYear = yearSelect.value || "all";
        applyFilters();
        syncUrl();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        activeSort = sortSelect.value || "featured";
        applySort();
        syncUrl();
      });
    }

    if (clearBtn) clearBtn.addEventListener("click", resetAll);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAll);

    readUrlParams();
    applySort();
    updateTabs();
    applyFilters();
  };

  const initProfileFeedFilters = () => {
    const feedSection = document.getElementById("contrib-feed-section");
    if (!feedSection) return;

    const filterBtns = Array.from(feedSection.querySelectorAll("[data-contrib-feed-filter]"));
    const items = Array.from(feedSection.querySelectorAll(".timeline-item[data-contrib-type]"));
    const yearHeaders = Array.from(feedSection.querySelectorAll(".timeline-year[data-timeline-year]"));
    const yearJumps = Array.from(feedSection.querySelectorAll("[data-jump-year]"));
    const countLabel = document.getElementById("contrib-feed-count");

    if (!filterBtns.length || !items.length) return;

    let activeType = "all";

    const applyFeedFilter = () => {
      let visibleItems = 0;
      const visibleYears = new Set();

      items.forEach((item) => {
        const match = activeType === "all" || item.dataset.contribType === activeType;
        item.classList.toggle("hidden", !match);
        if (match) {
          visibleItems += 1;
          if (item.dataset.contribYear) {
            visibleYears.add(item.dataset.contribYear);
          }
        }
      });

      yearHeaders.forEach((header) => {
        const yr = header.dataset.timelineYear;
        header.classList.toggle("hidden", !visibleYears.has(yr));
      });

      yearJumps.forEach((jump) => {
        const hasVisible = visibleYears.has(jump.dataset.jumpYear);
        jump.classList.toggle("opacity-40", !hasVisible);
        jump.classList.toggle("pointer-events-none", !hasVisible);
        jump.setAttribute("aria-disabled", hasVisible ? "false" : "true");
        if (hasVisible) {
          jump.removeAttribute("tabindex");
        } else {
          jump.setAttribute("tabindex", "-1");
        }
      });

      filterBtns.forEach((btn) => {
        const isActive = btn.dataset.contribFeedFilter === activeType;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      });

      if (countLabel) {
        countLabel.textContent = activeType === "all"
          ? `${items.length} entries`
          : `Showing ${visibleItems} of ${items.length} entries`;
      }
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextType = btn.dataset.contribFeedFilter || "all";
        activeType = activeType === nextType && nextType !== "all" ? "all" : nextType;
        applyFeedFilter();
      });
    });

    applyFeedFilter();
  };

  const init = () => {
    initDirectoryFilters();
    initProfileFeedFilters();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
