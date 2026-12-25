(function () {
  "use strict";

  const DESKTOP_MQ = "(min-width: 1024px)";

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

  const isVisible = (el) => Boolean(el && el.getClientRects().length > 0);

  const initTocScrollspy = () => {
    const navs = Array.from(document.querySelectorAll("aside nav#TableOfContents"));
    if (!navs.length) return;

    const mq = window.matchMedia(DESKTOP_MQ);
    const spies = navs
      .map((nav) => {
        const aside = nav.closest("aside");
        const scrollContainer = nav.closest("#tableOfContentContainer") || nav;
        const items = [];
        nav.querySelectorAll('a[href^="#"]').forEach((link) => {
          const target = getTargetElement(link.getAttribute("href"));
          if (target) items.push({ link, target });
        });
        return { aside, scrollContainer, items, activeLink: null };
      })
      .filter((spy) => spy.items.length > 0);

    if (!spies.length) return;

    const setActive = (spy, nextLink) => {
      if (spy.activeLink === nextLink) return;
      if (spy.activeLink) {
        spy.activeLink.classList.remove("is-active");
        spy.activeLink.removeAttribute("aria-current");
      }
      spy.activeLink = nextLink;
      if (!nextLink) return;

      nextLink.classList.add("is-active");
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
    };

    const headerEl = document.querySelector("header");
    const filterPanelEl = document.querySelector(".filter-panel-glow");
    const filterTop = filterPanelEl
      ? (parseFloat(window.getComputedStyle(filterPanelEl).top) || 96) : 96;

    const getTriggerY = () => {
      const h = headerEl ? headerEl.getBoundingClientRect().height : 80;
      if (filterPanelEl && isVisible(filterPanelEl)) {
        return Math.max(h + 48, filterTop + filterPanelEl.offsetHeight + 40);
      }
      return h + 48;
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
            if (item.target.getBoundingClientRect().top <= triggerY) nextItem = item;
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
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", scheduleUpdate);

    updateAll();
  };

  if (window.ONM) window.ONM.onReady(initTocScrollspy);
})();
