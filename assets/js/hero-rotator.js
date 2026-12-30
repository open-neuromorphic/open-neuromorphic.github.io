const ROTATE_INTERVAL_MS = 3600;
const ENTER_TOTAL_MS = 850;
const EXIT_TOTAL_MS = 280;

function initHeroRotator() {
  const rotator = document.querySelector('[data-hero-rotator]');
  if (!rotator) return;

  const words = Array.from(rotator.querySelectorAll('.hero-rotator-word'));
  if (words.length < 2) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activeIndex = 0;
  let timerId = null;
  let isHovered = false;

  const resetWords = (targetIndex) => {
    words.forEach((word, index) => {
      word.classList.remove('is-entering', 'is-exiting');
      word.classList.toggle('is-active', index === targetIndex);
    });
    activeIndex = targetIndex;
  };

  const stopTimer = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const advance = () => {
    const current = words[activeIndex];
    const nextIndex = (activeIndex + 1) % words.length;
    const next = words[nextIndex];

    current.classList.remove('is-active', 'is-entering');
    current.classList.add('is-exiting');
    window.setTimeout(() => {
      current.classList.remove('is-exiting');
    }, EXIT_TOTAL_MS);

    next.classList.remove('is-exiting', 'is-active');
    next.classList.add('is-entering');
    window.setTimeout(() => {
      if (next.classList.contains('is-entering')) {
        next.classList.remove('is-entering');
        next.classList.add('is-active');
      }
    }, ENTER_TOTAL_MS);

    activeIndex = nextIndex;
  };

  const startTimer = () => {
    stopTimer();
    if (reducedMotionQuery.matches || isHovered || document.hidden) return;
    timerId = window.setInterval(advance, ROTATE_INTERVAL_MS);
  };

  const handleMotionPreference = () => {
    if (reducedMotionQuery.matches) {
      stopTimer();
      resetWords(0);
      return;
    }
    startTimer();
  };

  rotator.addEventListener('pointerenter', () => {
    isHovered = true;
    stopTimer();
  });

  rotator.addEventListener('pointerleave', () => {
    isHovered = false;
    startTimer();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopTimer();
    } else {
      startTimer();
    }
  });

  reducedMotionQuery.addEventListener('change', handleMotionPreference);
  handleMotionPreference();
}

initHeroRotator();
