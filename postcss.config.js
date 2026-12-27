const tailwindcssNesting = require('tailwindcss/nesting');
const tailwindcss = require('tailwindcss');
const autoprefixer = require('autoprefixer');

const plugins = [tailwindcssNesting, tailwindcss];

if (process.env.HUGO_ENVIRONMENT === "production") {
  plugins.push(autoprefixer);
}

module.exports = { plugins };
