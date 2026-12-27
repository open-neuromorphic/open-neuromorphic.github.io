const DEFAULT_FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const modals = (globalThis.__onmModals ||= new Map());

const onReady = (fn) => {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fn);
  } else {
    fn();
  }
};

const getElementByHash = (hash) => {
  if (!hash || !hash.startsWith("#") || hash.length < 2) return null;
  const id = hash.slice(1);
  let el = document.getElementById(id);
  if (!el) {
    try { el = document.getElementById(decodeURIComponent(id)); }
    catch { return null; }
  }
  return el;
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

const createDialog = ({
  id,
  root,
  focusContainer = root,
  initialFocus = null,
  focusSelector = DEFAULT_FOCUSABLE,
  openClasses = ["flex"],
  closedClasses = ["hidden"],
  lockScroll = true,
  isBackdrop = (target) => target === root,
  onOpen = null,
  onClose = null,
  onKeyDown = null,
}) => {
  let open = false;
  let previousFocus = null;

  const close = (restoreFocus = true) => {
    if (!open) return;
    open = false;
    if (openClasses.length) root.classList.remove(...openClasses);
    if (closedClasses.length) root.classList.add(...closedClasses);
    root.setAttribute("aria-hidden", "true");
    if (lockScroll) document.body.style.overflow = "";
    if (onClose) onClose();
    if (restoreFocus !== false && previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus({ preventScroll: true });
    }
    previousFocus = null;
  };

  const show = () => {
    if (open) return;
    closeOtherModals(id);
    previousFocus = document.activeElement;
    open = true;
    if (closedClasses.length) root.classList.remove(...closedClasses);
    if (openClasses.length) root.classList.add(...openClasses);
    root.setAttribute("aria-hidden", "false");
    if (lockScroll) document.body.style.overflow = "hidden";
    if (onOpen) onOpen();
    const target = typeof initialFocus === "function" ? initialFocus() : initialFocus;
    if (target && typeof target.focus === "function") target.focus({ preventScroll: true });
  };

  registerModal(id, () => close(false));

  root.addEventListener("click", (e) => {
    if (isBackdrop(e.target)) close();
  });

  document.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") {
      close();
      return;
    }
    if (e.key === "Tab") {
      trapFocus(focusContainer, e, focusSelector);
      return;
    }
    if (onKeyDown) onKeyDown(e);
  });

  return { open: show, close, isOpen: () => open };
};

export { onReady, getElementByHash, trapFocus, registerModal, closeOtherModals, createDialog };
