(function () {
  "use strict";

  const renderCharts = (containers) => {
    containers.forEach((el) => {
      const chartId = el.dataset.chartId;
      const chartSrc = el.dataset.chartSrc;
      if (!chartId || !chartSrc) return;
      fetch(chartSrc)
        .then((response) => response.json())
        .then((chartData) => {
          window.Plotly.newPlot(chartId, chartData.data, chartData.layout, {
            responsive: true,
            displaylogo: false
          });
        })
        .catch((err) => {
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

    let attempts = 0;
    const maxAttempts = 100;
    const timer = setInterval(() => {
      attempts += 1;
      if (typeof window.Plotly !== 'undefined') {
        clearInterval(timer);
        renderCharts(containers);
      } else if (attempts >= maxAttempts) {
        clearInterval(timer);
      }
    }, 100);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharts);
  } else {
    initCharts();
  }
})();
