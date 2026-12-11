(function () {
  "use strict";

  const initCookieConsent = () => {
    const cookieBox = document.getElementById('cookie-box');
    const cookieButton = document.getElementById('cookie-button');
    if (!cookieBox || !cookieButton) return;

    if (typeof Cookies === 'function' || typeof Cookies === 'object') {
      if (!Cookies.get('cookie-consent')) {
        cookieBox.classList.remove('cookie-box-hide');
        cookieButton.addEventListener('click', () => {
          const expireDays = parseInt(cookieButton.dataset.cookieExpire, 10);
          Cookies.set('cookie-consent', true, {
            expires: Number.isNaN(expireDays) ? 60 : expireDays
          });
          cookieBox.classList.add('cookie-box-hide');
        });
      }
    } else {
      console.error('Cookies library (js-cookie) is not defined. Cookie consent functionality will not work.');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieConsent);
  } else {
    initCookieConsent();
  }
})();
