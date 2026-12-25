import { onReady } from './ui-core.js';

const DESKTOP_MQ = '(min-width: 1024px)';
const PLOTLY_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/plotly.js/2.27.0/plotly-basic.min.js';
const PLOTLY_INTEGRITY = 'sha512-TiY/d3GpuSKgQYgnqegSfdqlXp6ebBvi6A47mFTMSpZM7BMbvfkkvU/SlDzZHs9lWqF+BteevHlqgauHhLLbIA==';

let plotlyPromise = null;

const ensurePlotly = () => {
  if (typeof window.Plotly !== 'undefined') return Promise.resolve(window.Plotly);
  if (plotlyPromise) return plotlyPromise;
  plotlyPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PLOTLY_CDN;
    script.integrity = PLOTLY_INTEGRITY;
    script.crossOrigin = 'anonymous';
    script.referrerPolicy = 'no-referrer';
    script.async = true;
    script.onload = () => resolve(window.Plotly);
    script.onerror = (err) => {
      plotlyPromise = null;
      reject(err);
    };
    document.head.appendChild(script);
  });
  return plotlyPromise;
};

const renderCharts = (containers) => {
  containers.forEach((el) => {
    if (el.dataset.chartRendered === 'true') return;
    const chartId = el.dataset.chartId;
    const chartSrc = el.dataset.chartSrc;
    if (!chartId || !chartSrc) return;
    el.dataset.chartRendered = 'true';
    fetch(chartSrc)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status} loading chart data`);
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
    if (!mq.matches) return false;
    ensurePlotly()
      .then(() => renderCharts(containers))
      .catch((err) => console.error('Failed to load chart library:', err));
    return true;
  };
  if (tryRender()) return;
  const onChange = () => {
    if (tryRender() && typeof mq.removeEventListener === 'function') {
      mq.removeEventListener('change', onChange);
    }
  };
  if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange);
};

onReady(initCharts);
