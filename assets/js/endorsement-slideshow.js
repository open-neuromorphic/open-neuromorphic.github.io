(function () {
  "use strict";

  const initEndorsementSlideshow = () => {
    const slideshow = document.getElementById('endorsement-slideshow');
    if (!slideshow) return;
    const slides = slideshow.querySelectorAll('.endorsement-slide');
    if (slides.length <= 1) return;
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove('visible', 'opacity-100');
      slides[currentSlide].classList.add('invisible', 'opacity-0');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.remove('invisible', 'opacity-0');
      slides[currentSlide].classList.add('visible', 'opacity-100');
    }, 7000);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEndorsementSlideshow);
  } else {
    initEndorsementSlideshow();
  }
})();
