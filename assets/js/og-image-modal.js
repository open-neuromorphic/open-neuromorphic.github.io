(function () {
  "use strict";

  const initOgImageModal = () => {
    const modal = document.getElementById('og-image-modal');
    const modalContent = document.getElementById('og-modal-content');
    const closeBtn = document.getElementById('og-modal-close');
    if (!modal || !modalContent || !closeBtn || !window.ONM) return;

    const dialog = window.ONM.createDialog({
      id: 'og-image',
      root: modal,
      initialFocus: closeBtn,
      focusSelector: 'a[href], button:not([disabled])',
    });

    closeBtn.addEventListener('click', () => dialog.close());

    const openOgModal = (imageUrls) => {
      modalContent.textContent = '';
      if (!imageUrls || imageUrls.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.className = 'text-center col-span-full';
        emptyMsg.textContent = 'No social media assets found for this page.';
        modalContent.appendChild(emptyMsg);
      } else {
        imageUrls.forEach((img) => {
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
          downloadLink.className = 'btn btn-sm btn-primary';
          downloadLink.textContent = 'Download';
          btnWrap.appendChild(downloadLink);

          card.appendChild(heading);
          card.appendChild(previewLink);
          card.appendChild(btnWrap);
          modalContent.appendChild(card);
        });
      }
      dialog.open();
    };

    document.querySelectorAll('[data-og-assets]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        try {
          openOgModal(JSON.parse(trigger.dataset.ogAssets));
        } catch (error) {
          console.error('Could not parse OG assets JSON:', error);
          openOgModal([]);
        }
      });
    });
  };

  if (window.ONM) window.ONM.onReady(initOgImageModal);
})();
