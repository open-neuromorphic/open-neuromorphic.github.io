import { onReady } from './ui-core.js';

const initAnalytics = () => {
  const playedVideos = new Set();

  document.addEventListener('liteYoutubeIframeLoaded', (event) => {
    if (typeof gtag !== 'function') return;
    const target = event.target;
    if (target && typeof target.hasAttribute === 'function' && target.hasAttribute('autoload')) {
      return;
    }
    const videoId = event.detail && event.detail.videoId ? decodeURIComponent(event.detail.videoId) : '';
    if (!videoId || playedVideos.has(videoId)) return;
    playedVideos.add(videoId);
    gtag('event', 'video_start', {
      video_id: videoId,
      video_provider: 'youtube',
      page_path: window.location.pathname,
    });
  });

  document.addEventListener('click', (event) => {
    if (typeof gtag !== 'function') return;
    const link = event.target && event.target.closest ? event.target.closest('a[data-track-surface]') : null;
    if (!link) return;

    const rawHref = link.getAttribute('href') || '';
    if (!rawHref) return;

    let parsed;
    try {
      parsed = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;
    if (parsed.hostname === window.location.hostname) return;

    gtag('event', 'ecosystem_outbound_click', {
      surface: link.dataset.trackSurface || '',
      project_slug: link.dataset.trackProject || '',
      link_domain: parsed.hostname,
      link_url: parsed.href,
      page_path: window.location.pathname,
    });
  });
};

onReady(initAnalytics);
