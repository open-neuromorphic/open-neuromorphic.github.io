(function() {
  "use strict";

  const localizeTimes = () => {
    const timeElements = document.querySelectorAll('.event-local-time');
    if (!timeElements.length) return;

    const formatter = new Intl.DateTimeFormat(navigator.language, {
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short'
    });

    timeElements.forEach(el => {
      const startStr = el.getAttribute('data-start');
      const endStr = el.getAttribute('data-end');
      if (!startStr || !endStr) return;

      try {
        const startDate = new Date(startStr);
        const endDate = new Date(endStr);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return;

        const originalText = el.textContent.trim();
        let localizedText;

        if (startDate.getTime() === endDate.getTime()) {
          localizedText = formatter.format(startDate);
        } else {
          try {
            localizedText = formatter.formatRange(startDate, endDate);
          } catch (rangeErr) {
            const s = formatter.format(startDate);
            const e = formatter.format(endDate);
            const tzMatch = s.match(/[A-Z]{3,4}$/i);
            const tz = tzMatch ? tzMatch[0] : '';
            localizedText = `${s.replace(tz, '').trim()} - ${e}`;
          }
        }

        el.setAttribute('title', `Original host time: ${originalText}`);
        el.textContent = localizedText;
        el.classList.add('localized');
      } catch (e) {
        console.warn("Failed to localize event time:", e);
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', localizeTimes);
  } else {
    localizeTimes();
  }
})();
