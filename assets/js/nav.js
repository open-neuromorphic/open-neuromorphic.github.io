(function () {
  "use strict";

  const initNav = () => {
    const body = document.body;
    const navToggler = document.getElementById("nav-toggler");
    const navOverlay = document.getElementById("mobile-nav-overlay");
    const navCloseBtn = document.getElementById("mobile-nav-close");

    const setNavOpen = (open) => {
      const wasOpen = body.classList.contains("is-mobile-nav-open");
      if (wasOpen === open) return;
      body.classList.toggle("is-mobile-nav-open", open);
      if (navToggler) {
        navToggler.setAttribute("aria-expanded", open ? "true" : "false");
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

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && body.classList.contains('is-mobile-nav-open')) {
        setNavOpen(false);
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
