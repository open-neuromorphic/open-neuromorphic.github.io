(function () {
  "use strict";

  const initOgImageModal = () => {
    const modal = document.getElementById('og-image-modal');
    const modalContent = document.getElementById('og-modal-content');
    const closeBtn = document.getElementById('og-modal-close');
    if (!modal || !modalContent || !closeBtn) return;

    let previousFocus = null;

    const showModal = () => {
      previousFocus = document.activeElement;
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };

    const hideModal = () => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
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
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        hideModal();
      }
    });

    window.openOgModal = (imageUrls) => {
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
          window.openOgModal(assets);
        } catch (error) {
          console.error("Could not parse OG assets JSON:", error);
          window.openOgModal([]);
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
