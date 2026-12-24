(function () {
  "use strict";

  const closeTimers = new WeakMap();
  const openTimers = new WeakMap();

  const clearTimers = (menu) => {
    const ct = closeTimers.get(menu);
    if (ct !== undefined) {
      clearTimeout(ct);
      closeTimers.delete(menu);
    }
    const ot = openTimers.get(menu);
    if (ot !== undefined) {
      clearTimeout(ot);
      openTimers.delete(menu);
    }
  };

  const getMenuItems = (container) =>
    Array.from(container.querySelectorAll('.calendar-dropdown-menu [role="menuitem"]'));

  const closeMenu = (container, restoreFocus = false) => {
    const toggleBtn = container.querySelector('.calendar-dropdown-toggle');
    const menu = container.querySelector('.calendar-dropdown-menu');
    if (!menu) return;
    clearTimers(menu);
    const wasOpen = toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true';
    if (!wasOpen && menu.classList.contains('hidden')) return;
    const focusInside = menu.contains(document.activeElement);
    menu.classList.remove('opacity-100', 'scale-100');
    menu.classList.add('opacity-0', 'scale-95');
    closeTimers.set(menu, setTimeout(() => {
      menu.classList.add('hidden');
      closeTimers.delete(menu);
    }, 200));
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'false');
      if (restoreFocus && focusInside) toggleBtn.focus();
    }
  };

  const openMenu = (container, focusIndex = -1) => {
    const toggleBtn = container.querySelector('.calendar-dropdown-toggle');
    const menu = container.querySelector('.calendar-dropdown-menu');
    if (!menu) return;
    clearTimers(menu);
    menu.classList.remove('hidden');
    openTimers.set(menu, setTimeout(() => {
      menu.classList.remove('opacity-0', 'scale-95');
      menu.classList.add('opacity-100', 'scale-100');
      openTimers.delete(menu);
    }, 10));
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
    if (focusIndex >= 0) {
      const items = getMenuItems(container);
      if (items[focusIndex]) items[focusIndex].focus();
    }
  };

  const initCalendarDropdowns = () => {
    document.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('.calendar-dropdown-toggle');
      if (toggleBtn) {
        e.stopPropagation();
        const container = toggleBtn.closest('.calendar-dropdown-container');
        if (!container) return;
        const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';

        document.querySelectorAll('.calendar-dropdown-container').forEach((other) => {
          if (other !== container) closeMenu(other);
        });

        if (isOpen) {
          closeMenu(container);
        } else {
          openMenu(container);
        }
        return;
      }

      document.querySelectorAll('.calendar-dropdown-container').forEach((container) => {
        if (!container.contains(e.target)) closeMenu(container);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.calendar-dropdown-container').forEach((c) => closeMenu(c, true));
        return;
      }

      const container = e.target && e.target.closest ? e.target.closest('.calendar-dropdown-container') : null;
      if (!container) return;
      const toggleBtn = container.querySelector('.calendar-dropdown-toggle');
      const items = getMenuItems(container);
      if (!items.length) return;
      const isOpen = toggleBtn && toggleBtn.getAttribute('aria-expanded') === 'true';

      if (e.target === toggleBtn && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        document.querySelectorAll('.calendar-dropdown-container').forEach((other) => {
          if (other !== container) closeMenu(other);
        });
        openMenu(container, e.key === 'ArrowUp' ? items.length - 1 : 0);
        return;
      }

      if (!isOpen) return;
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCalendarDropdowns);
  } else {
    initCalendarDropdowns();
  }
})();
