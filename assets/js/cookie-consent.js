(function () {
  "use strict";

  const hasConsent = () =>
    document.cookie.split(';').some((part) => part.trim().startsWith('cookie-consent='));

  const setConsent = (days) => {
    const maxAge = (Number.isNaN(days) ? 60 : days) * 86400;
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `cookie-consent=true; max-age=${maxAge}; path=/; SameSite=Lax${secure}`;
  };

  const initCookieConsent = () => {
    const cookieBox = document.getElementById('cookie-box');
    const cookieButton = document.getElementById('cookie-button');
    if (!cookieBox || !cookieButton) return;

    if (!hasConsent()) {
      cookieBox.classList.remove('cookie-box-hide');
      cookieButton.addEventListener('click', () => {
        const expireDays = parseInt(cookieButton.dataset.cookieExpire, 10);
        setConsent(expireDays);
        cookieBox.classList.add('cookie-box-hide');
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieConsent);
  } else {
    initCookieConsent();
  }
})();
