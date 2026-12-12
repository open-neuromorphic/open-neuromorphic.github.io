(function () {
  "use strict";

  window.addEventListener('load', () => {
    if (typeof GLightbox !== 'undefined' && document.querySelector('.glightbox')) {
      GLightbox();
    }
  });
})();
