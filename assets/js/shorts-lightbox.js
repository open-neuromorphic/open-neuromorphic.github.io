import { onReady, registerModal, closeOtherModals } from './ui-core.js';

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{6,20}$/;

const initShortsLightbox = () => {
  const dialog = document.getElementById('shorts-lightbox');
  const stage = document.getElementById('shorts-lightbox-stage');
  const titleEl = document.getElementById('shorts-lightbox-title');
  const ytLink = document.getElementById('shorts-lightbox-yt');
  const navWrap = document.getElementById('shorts-lightbox-nav');
  const prevBtn = document.getElementById('shorts-lightbox-prev');
  const nextBtn = document.getElementById('shorts-lightbox-next');
  const counterEl = document.getElementById('shorts-lightbox-counter');
  const prevCard = document.getElementById('shorts-lightbox-prev-card');
  const prevImg = document.getElementById('shorts-lightbox-prev-img');
  const prevTitle = document.getElementById('shorts-lightbox-prev-title');
  const nextCard = document.getElementById('shorts-lightbox-next-card');
  const nextImg = document.getElementById('shorts-lightbox-next-img');
  const nextTitle = document.getElementById('shorts-lightbox-next-title');

  if (!dialog || !stage || !titleEl || !ytLink || typeof dialog.showModal !== 'function') return;

  const triggers = Array.from(document.querySelectorAll('[data-short-trigger]'));
  const items = triggers
    .map((trigger) => {
      const videoId = (trigger.dataset.videoId || '').trim();
      if (!VIDEO_ID_RE.test(videoId)) return null;
      const thumbImg = trigger.querySelector('img');
      return {
        trigger,
        videoId,
        title: (trigger.dataset.videoTitle || 'Weekly 60-Second Briefing').trim(),
        videoUrl: (trigger.dataset.videoUrl || `https://www.youtube.com/shorts/${videoId}`).trim(),
        thumb: (trigger.dataset.videoThumb || (thumbImg ? thumbImg.src : '')).trim(),
        tag: (trigger.dataset.videoTag || '').trim(),
        date: (trigger.dataset.videoDate || '').trim(),
      };
    })
    .filter(Boolean);

  if (!items.length) return;

  let currentIndex = 0;
  let activeIframe = null;
  let volumeApplied = false;

  const YT_ORIGIN = 'https://www.youtube-nocookie.com';

  const sendYtCommand = (iframe, func, args = []) => {
    if (!iframe || !iframe.contentWindow) return;
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      YT_ORIGIN
    );
  };

  const applyInitialVolume = (iframe) => {
    if (!iframe || iframe !== activeIframe || volumeApplied) return;
    volumeApplied = true;
    sendYtCommand(iframe, 'unMute');
    sendYtCommand(iframe, 'setVolume', [20]);
  };

  window.addEventListener('message', (e) => {
    if (e.origin !== YT_ORIGIN || !activeIframe || e.source !== activeIframe.contentWindow) return;
    if (volumeApplied) return;
    try {
      const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (data && (data.event === 'onReady' || data.event === 'initialDelivery')) {
        applyInitialVolume(activeIframe);
      }
    } catch {
      // Ignore non-JSON messages from the embed.
    }
  });

  const clearPlayer = () => {
    activeIframe = null;
    volumeApplied = false;
    stage.textContent = '';
    dialog.returnValue = '';
  };

  dialog.addEventListener('close', clearPlayer);

  // Dismiss when clicking the transparent dialog frame outside the cards (all browsers)
  // and provide Safari fallback when closedby="any" is unsupported.
  let pressedOnBackdrop = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOnBackdrop = e.target === dialog;
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOnBackdrop && e.target === dialog) dialog.close();
    pressedOnBackdrop = false;
  });

  registerModal('shorts-lightbox', () => {
    if (dialog.open) dialog.close();
  });

  const updateGhostCard = (card, img, labelEl, item, direction) => {
    if (!card || !img || !labelEl) return;
    if (!item || items.length < 2) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    card.setAttribute('aria-label', `${direction} briefing: ${item.title}`);
    if (item.thumb) {
      img.src = item.thumb;
      img.alt = item.title;
    } else {
      img.removeAttribute('src');
      img.alt = '';
    }
    labelEl.textContent = item.title;
  };

  const renderIndex = (index) => {
    const total = items.length;
    currentIndex = ((index % total) + total) % total;
    const active = items[currentIndex];
    const prevItem = items[(currentIndex - 1 + total) % total];
    const nextItem = items[(currentIndex + 1) % total];

    titleEl.textContent = active.title;
    ytLink.href = active.videoUrl;

    if (navWrap) {
      navWrap.hidden = total < 2;
    }
    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${total}`;
    }

    updateGhostCard(prevCard, prevImg, prevTitle, prevItem, 'Previous');
    updateGhostCard(nextCard, nextImg, nextTitle, nextItem, 'Next');

    stage.textContent = '';
    volumeApplied = false;
    const params = new URLSearchParams({
      autoplay: '1',
      rel: '0',
      playsinline: '1',
      iv_load_policy: '3',
      enablejsapi: '1',
    });
    if (window.location.origin && window.location.origin.startsWith('http')) {
      params.set('origin', window.location.origin);
    }
    const iframe = document.createElement('iframe');
    iframe.src = `${YT_ORIGIN}/embed/${encodeURIComponent(active.videoId)}?${params.toString()}`;
    iframe.title = active.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.className = 'w-full h-full border-0';
    iframe.addEventListener('load', () => {
      if (iframe !== activeIframe || !iframe.contentWindow) return;
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
        YT_ORIGIN
      );
    });
    activeIframe = iframe;
    stage.appendChild(iframe);
  };

  const step = (delta) => {
    if (!dialog.open || items.length < 2) return;
    renderIndex(currentIndex + delta);
  };

  if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => step(1));
  if (prevCard) prevCard.addEventListener('click', () => step(-1));
  if (nextCard) nextCard.addEventListener('click', () => step(1));

  dialog.addEventListener('keydown', (e) => {
    if (!dialog.open || items.length < 2) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
  });

  items.forEach((item, idx) => {
    item.trigger.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      renderIndex(idx);
      closeOtherModals('shorts-lightbox');
      if (!dialog.open) dialog.showModal();
    });
  });
};

onReady(initShortsLightbox);
