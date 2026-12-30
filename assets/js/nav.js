import { onReady, registerModal, closeOtherModals } from './ui-core.js';

const initNav = () => {
  document.body.classList.add("nav-js-ready");

  const navToggler = document.getElementById("nav-toggler");
  const navCloseBtn = document.getElementById("mobile-nav-close");
  const mobilePanel = document.getElementById("mobile-nav-panel");
  const desktopQuery = window.matchMedia("(min-width: 1024px)");

  const closeMobileNav = () => {
    if (mobilePanel && mobilePanel.open) {
      mobilePanel.close();
    }
  };

  const openMobileNav = () => {
    if (!mobilePanel || mobilePanel.open) return;
    closeOtherModals("mobile-nav");
    mobilePanel.showModal();
    if (navToggler) navToggler.setAttribute("aria-expanded", "true");
  };

  if (mobilePanel) {
    registerModal("mobile-nav", closeMobileNav);

    mobilePanel.addEventListener("close", () => {
      if (navToggler) navToggler.setAttribute("aria-expanded", "false");
    });

    mobilePanel.addEventListener("click", (e) => {
      if (e.target.closest("a[href]")) {
        closeMobileNav();
      }
    });
  }

  if (navToggler) {
    navToggler.setAttribute("aria-expanded", "false");
    navToggler.addEventListener("click", () => {
      if (mobilePanel && mobilePanel.open) closeMobileNav();
      else openMobileNav();
    });
  }

  if (navCloseBtn) {
    navCloseBtn.addEventListener("click", closeMobileNav);
  }

  if (typeof desktopQuery.addEventListener === "function") {
    desktopQuery.addEventListener("change", (e) => {
      if (e.matches) closeMobileNav();
    });
  }

  const dropdowns = Array.from(document.querySelectorAll(".nav-dropdown"));
  const dropdownState = new Map();

  const getState = (dd) => {
    if (!dropdownState.has(dd)) {
      dropdownState.set(dd, { pinned: false, closeTimer: null });
    }
    return dropdownState.get(dd);
  };

  const clearCloseTimer = (dd) => {
    const state = getState(dd);
    if (state.closeTimer) {
      clearTimeout(state.closeTimer);
      state.closeTimer = null;
    }
  };

  const closeDropdown = (dd) => {
    const state = getState(dd);
    clearCloseTimer(dd);
    state.pinned = false;
    dd.classList.remove("is-dropdown-open");
    const btn = dd.querySelector(":scope > button");
    if (btn) btn.setAttribute("aria-expanded", "false");
  };

  const closeAllDropdowns = (except = null) => {
    dropdowns.forEach((dd) => {
      if (dd !== except) closeDropdown(dd);
    });
  };

  const openDropdown = (dd, { pinned = false } = {}) => {
    const state = getState(dd);
    clearCloseTimer(dd);
    closeAllDropdowns(dd);
    state.pinned = pinned;
    dd.classList.add("is-dropdown-open");
    const btn = dd.querySelector(":scope > button");
    if (btn) btn.setAttribute("aria-expanded", "true");
  };

  dropdowns.forEach((dd) => {
    const btn = dd.querySelector(":scope > button");
    if (!btn) return;
    btn.setAttribute("aria-expanded", "false");

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const state = getState(dd);
      const isOpen = dd.classList.contains("is-dropdown-open");
      if (isOpen && !state.pinned) {
        clearCloseTimer(dd);
        state.pinned = true;
      } else if (isOpen) {
        closeDropdown(dd);
      } else {
        openDropdown(dd, { pinned: true });
      }
    });

    dd.addEventListener("pointerenter", (e) => {
      if (!desktopQuery.matches || !window.matchMedia("(hover: hover)").matches || e.pointerType === "touch") return;
      clearCloseTimer(dd);
      if (!dd.classList.contains("is-dropdown-open")) {
        openDropdown(dd, { pinned: false });
      }
    });

    dd.addEventListener("pointerleave", (e) => {
      if (!desktopQuery.matches || !window.matchMedia("(hover: hover)").matches || e.pointerType === "touch") return;
      const state = getState(dd);
      if (state.pinned) return;
      clearCloseTimer(dd);
      state.closeTimer = setTimeout(() => {
        closeDropdown(dd);
      }, 180);
    });

    dd.addEventListener("focusout", (e) => {
      if (e.relatedTarget !== null && !dd.contains(e.relatedTarget)) {
        closeDropdown(dd);
      }
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".nav-dropdown")) {
      closeAllDropdowns();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (mobilePanel && mobilePanel.open) return;

    const activeDd = dropdowns.find(
      (dd) => dd.classList.contains("is-dropdown-open") || dd.contains(document.activeElement)
    );
    if (activeDd) {
      const btn = activeDd.querySelector(":scope > button");
      closeDropdown(activeDd);
      if (btn) btn.focus({ preventScroll: true });
    }
  });
};

onReady(initNav);
