(function () {
  "use strict";

  const initOgImageModal = () => {
    const modal = document.getElementById('og-image-modal');
    const modalContent = document.getElementById('og-modal-content');
    const closeBtn = document.getElementById('og-modal-close');
    if (!modal || !modalContent || !closeBtn) return;

    let previousFocus = null;

    const showModal = () => {
      const searchModal = document.querySelector('[data-search-modal]');
      const searchClose = document.querySelector('[data-search-close]');
      if (searchModal && !searchModal.classList.contains('hidden') && searchClose) searchClose.click();
      const lbClose = document.getElementById('lb-close');
      const lbOverlay = document.getElementById('lb-overlay');
      if (lbOverlay && lbOverlay.classList.contains('lb-open') && lbClose) lbClose.click();
      if (modal.classList.contains('hidden')) previousFocus = document.activeElement;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };

    const hideModal = () => {
      if (modal.classList.contains('hidden')) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
      previousFocus = null;
    };

    closeBtn.addEventListener('click', hideModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        hideModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') { hideModal(); return; }
      if (e.key === 'Tab') {
        const fs = Array.from(modal.querySelectorAll('a[href], button:not([disabled])')).filter(
          (el) => el.offsetParent !== null
        );
        if (fs.length) {
          const first = fs[0], last = fs[fs.length - 1];
          if (!modal.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
          else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
    });

    const openOgModal = (imageUrls) => {
      modalContent.textContent = '';
      if (!imageUrls || imageUrls.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.className = 'text-center col-span-full';
        emptyMsg.textContent = 'No social media assets found for this page.';
        modalContent.appendChild(emptyMsg);
      } else {
        imageUrls.forEach(img => {
          const card = document.createElement('div');
          card.className = 'og-image-card text-center';

          const heading = document.createElement('h4');
          heading.className = 'font-semibold mb-2 text-sm';
          heading.textContent = img.label || '';

          const previewLink = document.createElement('a');
          previewLink.href = img.url || '#';
          previewLink.download = img.filename || '';
          previewLink.title = 'Download this image';

          const imgEl = document.createElement('img');
          imgEl.src = img.url || '';
          imgEl.alt = `OG Image Preview for ${img.label || 'page'}`;
          imgEl.className = 'w-full rounded-md border border-border dark:border-darkmode-border shadow-md hover:shadow-lg transition-shadow';
          previewLink.appendChild(imgEl);

          const btnWrap = document.createElement('div');
          btnWrap.className = 'mt-3';

          const downloadLink = document.createElement('a');
          downloadLink.href = img.url || '#';
          downloadLink.download = img.filename || '';
          downloadLink.className = 'btn btn-sm btn-new-primary';
          downloadLink.textContent = 'Download';
          btnWrap.appendChild(downloadLink);

          card.appendChild(heading);
          card.appendChild(previewLink);
          card.appendChild(btnWrap);
          modalContent.appendChild(card);
        });
      }
      showModal();
    };

    document.querySelectorAll('[data-og-assets]').forEach(trigger => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const assetsJson = trigger.dataset.ogAssets;
        try {
          const assets = JSON.parse(assetsJson);
          openOgModal(assets);
        } catch (error) {
          console.error("Could not parse OG assets JSON:", error);
          openOgModal([]);
        }
      });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOgImageModal);
  } else {
    initOgImageModal();
  }
})();
