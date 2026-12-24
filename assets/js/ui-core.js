(function () {
  "use strict";

  const DEFAULT_FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const modals = new Map();

  const onReady = (fn) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  };

  const trapFocus = (container, e, selector = DEFAULT_FOCUSABLE) => {
    if (!container || e.key !== "Tab") return;
    const focusables = Array.from(container.querySelectorAll(selector)).filter(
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

  const registerModal = (id, closeFn) => {
    if (id && typeof closeFn === "function") modals.set(id, closeFn);
  };

  const closeOtherModals = (exceptId) => {
    modals.forEach((closeFn, id) => {
      if (id !== exceptId) closeFn();
    });
  };

  window.ONM = { onReady, trapFocus, registerModal, closeOtherModals };
})();
