const tailwindcss = require('tailwindcss');
const autoprefixer = require('autoprefixer');
const postcssPurgecss = require('@fullhuman/postcss-purgecss');

const purgecssOptions = {
  content: ["./hugo_stats.json", "./assets/js/**/*.js"],
  extractors: [
    {
      extractor: (content) => {
        const elements = JSON.parse(content).htmlElements;
        return [
          ...(elements.tags || []),
          ...(elements.classes || []),
          ...(elements.ids || []),
        ];
      },
      extensions: ["json"],
    },
    {
      extractor: (content) => content.match(/[^<>"'`\s]*[^<>"'`\s:]/g) || [],
      extensions: ["js"],
    },
  ],
  safelist: [
    /^lb-/, /^gl/, /^go/, /^gc/, /^gs/, /^gi/, /^gz/,
    /^gprev/, /^gnext/, /^desc/, /^zoom/, /^search/, /^:is/,
    /dark/, /show/, /dragging/, /fullscreen/, /loaded/, /visible/,
    /^btn-/,
    'is-active',
    'is-highlighted',
    'is-mobile-nav-open',
    'copied',
    'localized',
    'contribution-bubble',
    'bubble-content',
    'bubble-title',
    'bubble-description',
    'bubble-separator',
    'bubble-contributions',
  ],
};

const plugins = [tailwindcss];

if (process.env.HUGO_ENVIRONMENT === "production") {
  plugins.push(postcssPurgecss(purgecssOptions));
  plugins.push(autoprefixer);
}

module.exports = { plugins };
