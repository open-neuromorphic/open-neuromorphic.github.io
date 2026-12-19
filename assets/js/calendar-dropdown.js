(function () {
  "use strict";

  const closeMenu = (container) => {
    const toggleBtn = container.querySelector('.calendar-dropdown-toggle');
    const menu = container.querySelector('.calendar-dropdown-menu');
    if (!menu || menu.classList.contains('hidden')) return;
    menu.classList.remove('opacity-100', 'scale-100');
    menu.classList.add('opacity-0', 'scale-95');
    setTimeout(() => {
      menu.classList.add('hidden');
    }, 200);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
  };

  const openMenu = (container) => {
    const toggleBtn = container.querySelector('.calendar-dropdown-toggle');
    const menu = container.querySelector('.calendar-dropdown-menu');
    if (!menu) return;
    menu.classList.remove('hidden');
    setTimeout(() => {
      menu.classList.remove('opacity-0', 'scale-95');
      menu.classList.add('opacity-100', 'scale-100');
    }, 10);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
  };

  const initCalendarDropdowns = () => {
    document.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('.calendar-dropdown-toggle');
      if (toggleBtn) {
        e.stopPropagation();
        const container = toggleBtn.closest('.calendar-dropdown-container');
        if (!container) return;
        const menu = container.querySelector('.calendar-dropdown-menu');
        const isHidden = menu && menu.classList.contains('hidden');

        document.querySelectorAll('.calendar-dropdown-container').forEach((other) => {
          if (other !== container) closeMenu(other);
        });

        if (isHidden) {
          openMenu(container);
        } else {
          closeMenu(container);
        }
        return;
      }

      document.querySelectorAll('.calendar-dropdown-container').forEach((container) => {
        if (!container.contains(e.target)) closeMenu(container);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.calendar-dropdown-container').forEach(closeMenu);
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCalendarDropdowns);
  } else {
    initCalendarDropdowns();
  }
})();
