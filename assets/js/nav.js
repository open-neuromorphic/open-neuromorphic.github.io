(function () {
  "use strict";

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

    let previousFocus = null;

    const setNavOpen = (open, restoreFocus = true) => {
      const wasOpen = body.classList.contains("is-mobile-nav-open");
      if (wasOpen === open) return;
      if (open) {
        previousFocus = document.activeElement;
        if (window.ONM) window.ONM.closeOtherModals("mobile-nav");
      }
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
      } else if (!open) {
        const target = previousFocus && typeof previousFocus.focus === "function" ? previousFocus : navToggler;
        if (restoreFocus !== false && target) target.focus();
        previousFocus = null;
      }
    };
    if (window.ONM) window.ONM.registerModal("mobile-nav", () => setNavOpen(false, false));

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
        if (mobilePanel && window.ONM) window.ONM.trapFocus(mobilePanel, e);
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

  if (window.ONM) window.ONM.onReady(initNav);
})();
