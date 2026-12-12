(function () {
  "use strict";

  const renderCharts = (containers) => {
    containers.forEach((el) => {
      if (el.dataset.chartRendered === 'true') return;
      const chartId = el.dataset.chartId;
      const chartSrc = el.dataset.chartSrc;
      if (!chartId || !chartSrc) return;
      el.dataset.chartRendered = 'true';
      fetch(chartSrc)
        .then((response) => response.json())
        .then((chartData) => {
          window.Plotly.newPlot(chartId, chartData.data, chartData.layout, {
            responsive: true,
            displaylogo: false
          });
        })
        .catch((err) => {
          el.dataset.chartRendered = 'false';
          console.error('Failed to render chart:', err);
        });
    });
  };

  const initCharts = () => {
    const containers = document.querySelectorAll('[data-chart-id][data-chart-src]');
    if (!containers.length) return;

    if (typeof window.Plotly !== 'undefined') {
      renderCharts(containers);
      return;
    }

    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => {
        if (typeof window.Plotly !== 'undefined') {
          renderCharts(containers);
        }
      }, { once: true });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharts);
  } else {
    initCharts();
  }
})();
