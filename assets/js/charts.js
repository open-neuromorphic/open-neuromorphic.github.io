(function () {
  "use strict";

  const DESKTOP_MQ = "(min-width: 1024px)";

  const renderCharts = (containers) => {
    containers.forEach((el) => {
      if (el.dataset.chartRendered === 'true') return;
      const chartId = el.dataset.chartId;
      const chartSrc = el.dataset.chartSrc;
      if (!chartId || !chartSrc) return;
      el.dataset.chartRendered = 'true';
      fetch(chartSrc)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} loading chart data`);
          }
          return response.json();
        })
        .then((chartData) => {
          window.Plotly.newPlot(chartId, chartData.data, chartData.layout, {
            responsive: true,
            displaylogo: false
          });
        })
        .catch((err) => {
          el.dataset.chartRendered = 'error';
          el.textContent = 'Unable to load chart visualization.';
          console.error('Failed to render chart:', err);
        });
    });
  };

  const initCharts = () => {
    const containers = document.querySelectorAll('[data-chart-id][data-chart-src]');
    if (!containers.length) return;

    const mq = window.matchMedia(DESKTOP_MQ);

    const tryRender = () => {
      if (!mq.matches || typeof window.Plotly === 'undefined') return false;
      renderCharts(containers);
      return true;
    };

    if (tryRender()) return;

    const onReady = () => {
      if (tryRender() && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', onReady);
      }
    };

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onReady);
    }
    if (document.readyState !== 'complete') {
      window.addEventListener('load', onReady, { once: true });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharts);
  } else {
    initCharts();
  }
})();
