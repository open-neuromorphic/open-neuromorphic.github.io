(function () {
  "use strict";

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const trapFocus = (container, e) => {
    if (e.key !== "Tab") return;
    const focusables = Array.from(container.querySelectorAll(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!container.contains(document.activeElement)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const initNav = () => {
    const body = document.body;
    const navToggler = document.getElementById("nav-toggler");
    const navOverlay = document.getElementById("mobile-nav-overlay");
    const navCloseBtn = document.getElementById("mobile-nav-close");
    const mobilePanel = document.getElementById("mobile-nav-panel");

    if (mobilePanel) {
      const initOpen = body.classList.contains("is-mobile-nav-open");
      mobilePanel.inert = !initOpen;
      mobilePanel.setAttribute("aria-hidden", initOpen ? "false" : "true");
    }

    const setNavOpen = (open) => {
      const wasOpen = body.classList.contains("is-mobile-nav-open");
      if (wasOpen === open) return;
      body.classList.toggle("is-mobile-nav-open", open);
      if (navToggler) {
        navToggler.setAttribute("aria-expanded", open ? "true" : "false");
      }
      if (mobilePanel) {
        mobilePanel.inert = !open;
        mobilePanel.setAttribute("aria-hidden", open ? "false" : "true");
      }
      if (open && navCloseBtn) {
        navCloseBtn.focus();
      } else if (!open && navToggler) {
        navToggler.focus();
      }
    };

    const toggleNav = () => setNavOpen(!body.classList.contains("is-mobile-nav-open"));

    if (navToggler) {
      navToggler.setAttribute("aria-expanded", "false");
      navToggler.addEventListener("click", toggleNav);
    }
    if (navOverlay) {
      navOverlay.addEventListener("click", () => setNavOpen(false));
    }
    if (navCloseBtn) {
      navCloseBtn.addEventListener("click", () => setNavOpen(false));
    }

    const dropdowns = Array.from(document.querySelectorAll(".nav-dropdown"));

    const setDropdownState = (dd, open, dismiss = false) => {
      const btn = dd.querySelector(":scope > button");
      dd.classList.toggle("is-dropdown-open", open);
      dd.classList.toggle("is-dropdown-dismissed", dismiss);
      if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    };

    const closeAllDropdowns = (except = null) => {
      dropdowns.forEach((dd) => {
        if (dd !== except) setDropdownState(dd, false, false);
      });
    };

    dropdowns.forEach((dd) => {
      const btn = dd.querySelector(":scope > button");
      if (!btn) return;
      btn.setAttribute("aria-expanded", "false");

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dd.classList.contains("is-dropdown-open");
        closeAllDropdowns(dd);
        setDropdownState(dd, !isOpen, isOpen);
      });

      dd.addEventListener("mouseenter", () => {
        dd.classList.remove("is-dropdown-dismissed");
        btn.setAttribute("aria-expanded", "true");
      });

      dd.addEventListener("mouseleave", () => {
        dd.classList.remove("is-dropdown-dismissed");
        if (!dd.classList.contains("is-dropdown-open")) {
          btn.setAttribute("aria-expanded", "false");
        }
      });

      dd.addEventListener("focusin", () => {
        if (!dd.classList.contains("is-dropdown-dismissed")) {
          btn.setAttribute("aria-expanded", "true");
        }
      });

      dd.addEventListener("focusout", (e) => {
        if (!dd.contains(e.relatedTarget)) {
          setDropdownState(dd, false, false);
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".nav-dropdown")) {
        closeAllDropdowns();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (body.classList.contains("is-mobile-nav-open")) {
        if (e.key === "Escape") {
          setNavOpen(false);
          return;
        }
        if (mobilePanel) trapFocus(mobilePanel, e);
        return;
      }

      if (e.key === "Escape") {
        const activeDd = dropdowns.find(
          (dd) => dd.classList.contains("is-dropdown-open") || dd.contains(document.activeElement)
        );
        if (activeDd) {
          const btn = activeDd.querySelector(":scope > button");
          setDropdownState(activeDd, false, true);
          if (btn) btn.focus();
        }
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initNav);
  } else {
    initNav();
  }
})();
