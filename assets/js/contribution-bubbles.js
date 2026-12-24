(function () {
  "use strict";

  const initContributionBubbles = () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const section = document.querySelector('.community-partners-section');
    const bubbleContainer = document.querySelector('.bubbles-container');
    if (!section || !bubbleContainer) return;

    const partnersWithContributions = Array.from(section.querySelectorAll('.partner-logo-link[data-contributions]'));
    if (partnersWithContributions.length === 0) return;

    const MAX_BUBBLES = 3;
    const BUBBLE_LIFETIME = 4000;
    const BUBBLE_INTERVAL = 2000;

    const bubblePool = [];
    for (let i = 0; i < MAX_BUBBLES; i++) {
      const bubble = document.createElement('div');
      bubble.className = 'contribution-bubble';
      bubble.dataset.busy = 'false';
      bubble.setAttribute('aria-hidden', 'true');
      bubbleContainer.appendChild(bubble);
      bubblePool.push(bubble);
    }
    const activeBubbles = new Map();
    const recentlyHidden = new Set();
    const hideTimers = new WeakMap();
    const releaseTimers = new WeakMap();
    const cooldownTimers = new WeakMap();
    const COOLDOWN_PERIOD = BUBBLE_INTERVAL;
    let rafId = null;
    let isSectionInView = false;

    const updateBubblePositions = () => {
      if (activeBubbles.size === 0) {
        rafId = null;
        return;
      }
      const containerRect = bubbleContainer.getBoundingClientRect();
      const leftFadeThreshold = containerRect.left + Math.max(containerRect.width * 0.12, 120);
      const toHide = [];
      activeBubbles.forEach((bubble, partner) => {
        const partnerRect = partner.getBoundingClientRect();
        const partnerCenter = partnerRect.left + (partnerRect.width / 2);
        if (partnerCenter < leftFadeThreshold) {
          toHide.push([partner, bubble]);
          return;
        }
        const left = partnerCenter - containerRect.left - (bubble.offsetWidth / 2);
        const top = partnerRect.top - containerRect.top - bubble.offsetHeight - 10;
        bubble.style.transform = `translate(${left}px, ${top}px)`;
      });
      toHide.forEach(([partner, bubble]) => hideBubble(partner, bubble));
      if (activeBubbles.size === 0) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(updateBubblePositions);
    };

    const ensurePositionLoop = () => {
      if (rafId === null && activeBubbles.size > 0) {
        rafId = requestAnimationFrame(updateBubblePositions);
      }
    };

    const renderBubbleContent = (bubble, partner) => {
      const name = partner.dataset.projectName || '';
      const description = partner.dataset.projectDescription || '';
      const contributions = partner.dataset.contributions || '';

      bubble.textContent = '';
      const content = document.createElement('div');
      content.className = 'bubble-content';

      const titleEl = document.createElement('h4');
      titleEl.className = 'bubble-title';
      titleEl.textContent = name;
      content.appendChild(titleEl);

      const descEl = document.createElement('p');
      descEl.className = 'bubble-description';
      descEl.textContent = description;
      content.appendChild(descEl);

      if (contributions) {
        const sep = document.createElement('div');
        sep.className = 'bubble-separator';
        content.appendChild(sep);

        const contribEl = document.createElement('div');
        contribEl.className = 'bubble-contributions';
        const lines = contributions.split(/<br\s*\/?>/i);
        lines.forEach((line, idx) => {
          if (idx > 0) contribEl.appendChild(document.createElement('br'));
          contribEl.appendChild(document.createTextNode(line));
        });
        content.appendChild(contribEl);
      }

      bubble.appendChild(content);
    };

    const hideBubble = (partner, bubble) => {
      const pendingHide = hideTimers.get(bubble);
      if (pendingHide !== undefined) {
        clearTimeout(pendingHide);
        hideTimers.delete(bubble);
      }
      const pendingRelease = releaseTimers.get(bubble);
      if (pendingRelease !== undefined) {
        clearTimeout(pendingRelease);
      }
      partner.classList.remove('is-highlighted');
      bubble.classList.remove('visible');
      activeBubbles.delete(partner);
      recentlyHidden.add(partner);
      releaseTimers.set(bubble, setTimeout(() => {
        bubble.dataset.busy = 'false';
        releaseTimers.delete(bubble);
      }, 400));
      const prevCd = cooldownTimers.get(partner);
      if (prevCd !== undefined) clearTimeout(prevCd);
      cooldownTimers.set(partner, setTimeout(() => {
        recentlyHidden.delete(partner);
        cooldownTimers.delete(partner);
      }, COOLDOWN_PERIOD));
    };

    const showBubble = (partner) => {
      const bubble = bubblePool.find(b => b.dataset.busy === 'false');
      if (!bubble) return;
      partner.classList.add('is-highlighted');
      bubble.dataset.busy = 'true';
      activeBubbles.set(partner, bubble);
      renderBubbleContent(bubble, partner);
      bubble.classList.add('visible');
      ensurePositionLoop();
      hideTimers.set(bubble, setTimeout(() => hideBubble(partner, bubble), BUBBLE_LIFETIME));
    };

    const hoverBubble = document.createElement('div');
    hoverBubble.id = 'partner-contribution-tooltip';
    hoverBubble.className = 'contribution-bubble pointer-events-none';
    hoverBubble.setAttribute('role', 'tooltip');
    hoverBubble.setAttribute('aria-hidden', 'true');
    section.appendChild(hoverBubble);
    let isHovering = false;
    let hoveredPartner = null;

    const showHoverBubble = (partner) => {
      if (window.innerWidth <= 768) return;
      isHovering = true;
      if (hoveredPartner && hoveredPartner !== partner) {
        hoveredPartner.removeAttribute('aria-describedby');
      }
      hoveredPartner = partner;
      partner.setAttribute('aria-describedby', hoverBubble.id);
      Array.from(activeBubbles.entries()).forEach(([p, bubble]) => hideBubble(p, bubble));

      renderBubbleContent(hoverBubble, partner);

      const partnerRect = partner.getBoundingClientRect();
      const sectionRect = section.getBoundingClientRect();
      const bubbleWidth = hoverBubble.offsetWidth;
      const partnerCenterX = partnerRect.left - sectionRect.left + (partnerRect.width / 2);
      const padding = 12;
      const rawLeft = partnerCenterX - (bubbleWidth / 2);
      const clampedLeft = Math.max(padding, Math.min(rawLeft, sectionRect.width - bubbleWidth - padding));
      const arrowLeft = Math.max(18, Math.min(partnerCenterX - clampedLeft, bubbleWidth - 18));
      const top = partnerRect.top - sectionRect.top - hoverBubble.offsetHeight - 10;

      hoverBubble.style.setProperty('--arrow-left', `${arrowLeft}px`);
      hoverBubble.style.transform = `translate(${clampedLeft}px, ${top}px)`;
      hoverBubble.setAttribute('aria-hidden', 'false');
      hoverBubble.classList.add('visible');
    };

    const hideHoverBubble = () => {
      isHovering = false;
      if (hoveredPartner) {
        hoveredPartner.removeAttribute('aria-describedby');
        hoveredPartner = null;
      }
      hoverBubble.setAttribute('aria-hidden', 'true');
      hoverBubble.classList.remove('visible');
    };

    partnersWithContributions.forEach(partner => {
      partner.addEventListener('mouseenter', () => showHoverBubble(partner));
      partner.addEventListener('mouseleave', hideHoverBubble);
      partner.addEventListener('focus', () => showHoverBubble(partner));
      partner.addEventListener('blur', hideHoverBubble);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isHovering) {
        hideHoverBubble();
      }
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        isSectionInView = entries.some((entry) => entry.isIntersecting);
      });
      observer.observe(section);
    } else {
      isSectionInView = true;
    }

    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768) {
        Array.from(activeBubbles.entries()).forEach(([p, b]) => hideBubble(p, b));
        hideHoverBubble();
      }
    }, { passive: true });

    setInterval(() => {
      if (window.innerWidth <= 768 || reducedMotion.matches || document.hidden ||
          !isSectionInView || isHovering || activeBubbles.size >= MAX_BUBBLES) return;

      const containerRect = bubbleContainer.getBoundingClientRect();
      const safeMargin = Math.max(containerRect.width * 0.2, 160);
      const availablePartners = partnersWithContributions.filter(p => {
        if (activeBubbles.has(p) || recentlyHidden.has(p)) return false;
        const r = p.getBoundingClientRect();
        return r.left > containerRect.left + safeMargin && r.right < containerRect.right - safeMargin;
      });

      if (availablePartners.length > 0) {
        const randomIndex = Math.floor(Math.random() * availablePartners.length);
        showBubble(availablePartners[randomIndex]);
      }
    }, BUBBLE_INTERVAL);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initContributionBubbles);
  } else {
    initContributionBubbles();
  }
})();
