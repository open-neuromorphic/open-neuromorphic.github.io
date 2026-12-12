(function () {
  "use strict";

  const DESKTOP_MQ = "(min-width: 1024px)";
  const ACTIVE_LINK_CLASSES = [
    "is-active",
    "!text-indigo-700",
    "dark:!text-darkmode-primary",
    "!font-semibold",
    "!bg-indigo-50/90",
    "dark:!bg-darkmode-primary/15",
    "!shadow-[inset_3px_0_0_currentColor]",
  ];
  const BASE_LINK_CLASSES = [
    "!no-underline",
    "rounded-r-md",
    "transition-colors",
    "duration-150",
  ];

  const getTargetElement = (href) => {
    if (!href || !href.startsWith("#") || href.length < 2) return null;
    const rawId = href.slice(1);
    let el = document.getElementById(rawId);
    if (!el) {
      try {
        el = document.getElementById(decodeURIComponent(rawId));
      } catch (e) {
        return null;
      }
    }
    return el;
  };

  const isVisible = (el) => {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      el.getClientRects().length > 0
    );
  };

  const initTocScrollspy = () => {
    const navs = Array.from(document.querySelectorAll("aside nav#TableOfContents"));
    if (!navs.length) return;

    const mq = window.matchMedia(DESKTOP_MQ);

    const spies = navs
      .map((nav) => {
        const aside = nav.closest("aside");
        const scrollContainer = nav.closest("#tableOfContentContainer") || nav;
        const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
        const items = [];

        links.forEach((link) => {
          const target = getTargetElement(link.getAttribute("href"));
          if (target) {
            items.push({ link, target });
          }
        });

        return {
          nav,
          aside,
          scrollContainer,
          items,
          styled: false,
          activeLink: null,
        };
      })
      .filter((spy) => spy.items.length > 0);

    if (!spies.length) return;

    const ensureBaseStyles = (spy) => {
      if (spy.styled) return;
      spy.styled = true;
      spy.items.forEach(({ link }) => {
        link.classList.add(...BASE_LINK_CLASSES);
        const cs = window.getComputedStyle(link);
        if (cs.display === "inline") {
          link.classList.add("block");
        }
        if ((parseFloat(cs.paddingLeft) || 0) < 8) {
          link.classList.add("!pl-3", "pr-2");
        }
        if ((parseFloat(cs.paddingTop) || 0) < 2) {
          link.classList.add("py-1");
        }
      });
    };

    const setActive = (spy, nextLink) => {
      if (spy.activeLink === nextLink) return;

      if (spy.activeLink) {
        spy.activeLink.classList.remove(...ACTIVE_LINK_CLASSES);
        spy.activeLink.removeAttribute("aria-current");
      }

      spy.activeLink = nextLink;

      if (nextLink) {
        nextLink.classList.add(...ACTIVE_LINK_CLASSES);
        nextLink.setAttribute("aria-current", "location");

        const container = spy.scrollContainer;
        if (container && container.scrollHeight > container.clientHeight) {
          const linkRect = nextLink.getBoundingClientRect();
          const containerRect = container.getBoundingClientRect();
          const pad = 16;
          if (linkRect.top < containerRect.top + pad) {
            container.scrollTop -= containerRect.top + pad - linkRect.top;
          } else if (linkRect.bottom > containerRect.bottom - pad) {
            container.scrollTop += linkRect.bottom - (containerRect.bottom - pad);
          }
        }
      }
    };

    const getTriggerY = () => {
      const header = document.querySelector("header");
      const headerHeight = header ? header.getBoundingClientRect().height : 80;
      const filterPanel = document.querySelector(".filter-panel-glow");
      if (filterPanel && isVisible(filterPanel)) {
        const stickyTop = parseFloat(window.getComputedStyle(filterPanel).top) || 96;
        return Math.max(headerHeight + 48, stickyTop + filterPanel.offsetHeight + 40);
      }
      return headerHeight + 48;
    };

    const updateAll = () => {
      const isDesktop = mq.matches;
      const triggerY = getTriggerY();
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

      spies.forEach((spy) => {
        if (!isDesktop || (spy.aside && !isVisible(spy.aside))) {
          setActive(spy, null);
          return;
        }

        ensureBaseStyles(spy);

        const visibleItems = spy.items.filter((item) => isVisible(item.target));
        if (!visibleItems.length) {
          setActive(spy, null);
          return;
        }

        let nextItem = null;
        if (atBottom) {
          nextItem = visibleItems[visibleItems.length - 1];
        } else {
          for (const item of visibleItems) {
            if (item.target.getBoundingClientRect().top <= triggerY) {
              nextItem = item;
            }
          }
        }

        setActive(spy, nextItem ? nextItem.link : null);
      });
    };

    let ticking = false;
    const scheduleUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        updateAll();
      });
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", scheduleUpdate);
    }

    updateAll();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTocScrollspy);
  } else {
    initTocScrollspy();
  }
})();
