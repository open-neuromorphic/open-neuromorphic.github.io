(function () {
  "use strict";

  const renderKatex = () => {
    if (typeof renderMathInElement === 'function') {
      renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ]
      });
      return true;
    }
    return false;
  };

  const initKatex = () => {
    if (!renderKatex() && document.readyState !== 'complete') {
      window.addEventListener('load', renderKatex, { once: true });
    }
  };

  if (window.ONM) window.ONM.onReady(initKatex);
})();
