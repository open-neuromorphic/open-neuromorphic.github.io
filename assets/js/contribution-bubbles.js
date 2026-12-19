(function () {
  "use strict";

  const initContributionBubbles = () => {
    if (window.innerWidth <= 768) return;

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
      bubbleContainer.appendChild(bubble);
      bubblePool.push(bubble);
    }
    const activeBubbles = new Map();
    const recentlyHidden = new Set();
    const hideTimers = new WeakMap();
    const releaseTimers = new WeakMap();
    const COOLDOWN_PERIOD = BUBBLE_INTERVAL;
    let rafId = null;
    let isSectionInView = false;

    const updateBubblePositions = () => {
      if (activeBubbles.size === 0) {
        rafId = null;
        return;
      }
      const containerRect = bubbleContainer.getBoundingClientRect();
      activeBubbles.forEach((bubble, partner) => {
        const partnerRect = partner.getBoundingClientRect();
        const left = partnerRect.left - containerRect.left + (partnerRect.width / 2) - (bubble.offsetWidth / 2);
        const top = partnerRect.top - containerRect.top - bubble.offsetHeight - 10;
        bubble.style.transform = `translate(${left}px, ${top}px)`;
      });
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
      setTimeout(() => { recentlyHidden.delete(partner); }, COOLDOWN_PERIOD);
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
    hoverBubble.className = 'contribution-bubble';
    bubbleContainer.appendChild(hoverBubble);
    let isHovering = false;

    partnersWithContributions.forEach(partner => {
      partner.addEventListener('mouseenter', () => {
        isHovering = true;
        Array.from(activeBubbles.entries()).forEach(([p, bubble]) => hideBubble(p, bubble));

        renderBubbleContent(hoverBubble, partner);

        const partnerRect = partner.getBoundingClientRect();
        const containerRect = bubbleContainer.getBoundingClientRect();
        const left = partnerRect.left - containerRect.left + (partnerRect.width / 2) - (hoverBubble.offsetWidth / 2);
        const top = partnerRect.top - containerRect.top - hoverBubble.offsetHeight - 10;

        hoverBubble.style.transform = `translate(${left}px, ${top}px)`;
        hoverBubble.classList.add('visible');
      });

      partner.addEventListener('mouseleave', () => {
        isHovering = false;
        hoverBubble.classList.remove('visible');
      });
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        isSectionInView = entries.some((entry) => entry.isIntersecting);
      });
      observer.observe(section);
    } else {
      isSectionInView = true;
    }

    setInterval(() => {
      if (document.hidden || !isSectionInView || isHovering || activeBubbles.size >= MAX_BUBBLES) return;

      const availablePartners = partnersWithContributions.filter(p => {
        if (activeBubbles.has(p) || recentlyHidden.has(p)) return false;
        const r = p.getBoundingClientRect();
        return r.left > 50 && r.right < window.innerWidth - 50;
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
