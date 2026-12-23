(function () {
  "use strict";

  const initEndorsementSlideshow = () => {
    const slideshow = document.getElementById('endorsement-slideshow');
    if (!slideshow) return;
    const slides = slideshow.querySelectorAll('.endorsement-slide');
    if (slides.length <= 1) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let currentSlide = 0;
    let isPaused = false;

    const syncAria = () => {
      slides.forEach((slide, idx) => {
        slide.setAttribute('aria-hidden', idx === currentSlide ? 'false' : 'true');
      });
    };

    syncAria();
    slideshow.addEventListener('mouseenter', () => { isPaused = true; });
    slideshow.addEventListener('mouseleave', () => { isPaused = false; });
    slideshow.addEventListener('focusin', () => { isPaused = true; });
    slideshow.addEventListener('focusout', () => { isPaused = false; });

    setInterval(() => {
      if (document.hidden || isPaused || reducedMotion.matches) return;
      slides[currentSlide].classList.remove('visible', 'opacity-100');
      slides[currentSlide].classList.add('invisible', 'opacity-0');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.remove('invisible', 'opacity-0');
      slides[currentSlide].classList.add('visible', 'opacity-100');
      syncAria();
    }, 7000);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEndorsementSlideshow);
  } else {
    initEndorsementSlideshow();
  }
})();
