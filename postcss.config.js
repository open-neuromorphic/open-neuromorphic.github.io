const tailwindcssNesting = require('tailwindcss/nesting');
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
    /^lb-/, /^search/, /^:is/, /^:where/, /^:has/,
    /dark/, /show/, /loaded/, /visible/,
    /^btn-/,
    'glightbox',
    'footnote-ref',
    'footnote-backref',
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

const plugins = [tailwindcssNesting, tailwindcss];

if (process.env.HUGO_ENVIRONMENT === "production") {
  plugins.push(postcssPurgecss(purgecssOptions));
  plugins.push(autoprefixer);
}

module.exports = { plugins };
