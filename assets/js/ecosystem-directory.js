(function () {
  "use strict";

  const initEcosystemDirectory = () => {
    const grid = document.getElementById("ecosystem-grid");
    if (!grid) return;

    const filterForm = document.getElementById("ecosystem-filter-form");
    const cards = Array.from(grid.querySelectorAll(".ecosystem-card"));
    const searchInput = document.getElementById("ecosystem-search");
    const regionSelect = document.getElementById("ecosystem-region");
    const scopeSelect = document.getElementById("ecosystem-scope");
    const typeButtons = Array.from(document.querySelectorAll(".ecosystem-type-btn"));
    const countEl = document.getElementById("ecosystem-count");
    const resetBtn = document.getElementById("ecosystem-reset");
    const emptyState = document.getElementById("ecosystem-empty");
    const emptyResetBtn = document.getElementById("ecosystem-empty-reset");

    const ACTIVE_CLASSES = [
      "border-primary",
      "bg-primary",
      "text-white",
      "dark:border-darkmode-primary",
      "dark:bg-darkmode-primary",
      "dark:text-gray-950",
    ];
    const INACTIVE_CLASSES = [
      "border-border",
      "bg-body",
      "text-gray-700",
      "hover:border-primary/60",
      "hover:text-primary",
      "dark:border-darkmode-border",
      "dark:bg-darkmode-theme-dark",
      "dark:text-gray-200",
      "dark:hover:border-darkmode-primary/60",
      "dark:hover:text-darkmode-primary",
    ];

    let selectedType = "all";
    let selectedRegion = "all";
    let selectedScope = "all";
    let query = "";
    let countTimer = null;

    const setButtonStyles = () => {
      typeButtons.forEach((btn) => {
        const isActive = btn.dataset.ecosystemType === selectedType;
        btn.setAttribute("aria-pressed", String(isActive));
        if (isActive) {
          btn.classList.remove(...INACTIVE_CLASSES);
          btn.classList.add(...ACTIVE_CLASSES);
        } else {
          btn.classList.remove(...ACTIVE_CLASSES);
          btn.classList.add(...INACTIVE_CLASSES);
        }
      });
    };

    const syncUrlParams = () => {
      const params = new URLSearchParams();
      if (selectedType !== "all") params.set("type", selectedType);
      if (selectedRegion !== "all") params.set("region", selectedRegion);
      if (selectedScope !== "all") params.set("scope", selectedScope);
      if (query) params.set("q", query);
      const qs = params.toString();
      const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    };

    const updateCount = (visibleCount, debounce = false) => {
      if (!countEl) return;
      const text = `Showing ${visibleCount} of ${cards.length} organizations`;
      if (countTimer) {
        window.clearTimeout(countTimer);
        countTimer = null;
      }
      if (debounce) {
        countTimer = window.setTimeout(() => {
          countEl.textContent = text;
          countTimer = null;
        }, 250);
      } else {
        countEl.textContent = text;
      }
    };

    const applyFilters = (syncUrl = true, debounceCount = false) => {
      const normalizedQuery = query.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const matchType = selectedType === "all" || card.dataset.orgType === selectedType;
        const matchRegion = selectedRegion === "all" || card.dataset.region === selectedRegion;
        const hasHw = card.dataset.hasHardware === "true";
        const hasSw = card.dataset.hasSoftware === "true";
        const hasOpenHw = card.dataset.hasOpenHardware === "true";
        const isPartner = card.dataset.isPartner === "true";
        let matchScope = true;
        if (selectedScope === "hardware") matchScope = hasHw;
        else if (selectedScope === "software") matchScope = hasSw;
        else if (selectedScope === "open-hardware") matchScope = hasOpenHw;
        else if (selectedScope === "both") matchScope = hasHw && hasSw;
        else if (selectedScope === "partners") matchScope = isPartner;

        const matchQuery = !normalizedQuery || (card.dataset.search || "").includes(normalizedQuery);
        const visible = matchType && matchRegion && matchScope && matchQuery;

        card.classList.toggle("hidden", !visible);
        if (visible) visibleCount += 1;
      });

      const isFiltered =
        selectedType !== "all" ||
        selectedRegion !== "all" ||
        selectedScope !== "all" ||
        normalizedQuery.length > 0;

      updateCount(visibleCount, debounceCount);
      if (resetBtn) {
        resetBtn.classList.toggle("hidden", !isFiltered);
      }
      if (emptyState) {
        emptyState.classList.toggle("hidden", visibleCount > 0);
      }
      if (syncUrl) {
        syncUrlParams();
      }
    };

    const resetFilters = () => {
      selectedType = "all";
      selectedRegion = "all";
      selectedScope = "all";
      query = "";
      if (searchInput) searchInput.value = "";
      if (regionSelect) regionSelect.value = "all";
      if (scopeSelect) scopeSelect.value = "all";
      setButtonStyles();
      applyFilters(true, false);
    };

    if (filterForm) {
      filterForm.addEventListener("submit", (e) => {
        e.preventDefault();
        applyFilters(true, false);
      });
    }

    const initialParams = new URLSearchParams(window.location.search);
    const paramType = initialParams.get("type");
    if (paramType && typeButtons.some((b) => b.dataset.ecosystemType === paramType)) {
      selectedType = paramType;
    }
    const paramRegion = initialParams.get("region");
    if (paramRegion && regionSelect && Array.from(regionSelect.options).some((o) => o.value === paramRegion)) {
      selectedRegion = paramRegion;
      regionSelect.value = paramRegion;
    }
    const paramScope = initialParams.get("scope");
    if (paramScope && scopeSelect && Array.from(scopeSelect.options).some((o) => o.value === paramScope)) {
      selectedScope = paramScope;
      scopeSelect.value = paramScope;
    }
    const paramQ = initialParams.get("q");
    if (paramQ && searchInput) {
      query = paramQ;
      searchInput.value = paramQ;
    }

    typeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedType = btn.dataset.ecosystemType || "all";
        setButtonStyles();
        applyFilters(true, false);
      });
    });

    if (regionSelect) {
      regionSelect.addEventListener("change", () => {
        selectedRegion = regionSelect.value || "all";
        applyFilters(true, false);
      });
    }

    if (scopeSelect) {
      scopeSelect.addEventListener("change", () => {
        selectedScope = scopeSelect.value || "all";
        applyFilters(true, false);
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        query = searchInput.value || "";
        applyFilters(true, true);
      });
      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && searchInput.value) {
          e.stopPropagation();
          query = "";
          searchInput.value = "";
          applyFilters(true, false);
        }
      });
    }

    if (resetBtn) resetBtn.addEventListener("click", resetFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetFilters);

    setButtonStyles();
    applyFilters(false, false);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEcosystemDirectory);
  } else {
    initEcosystemDirectory();
  }
})();
