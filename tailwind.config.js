const fs = require("fs");
const path = require("path");
const theme = JSON.parse(fs.readFileSync(path.join(__dirname, "data/theme.json"), "utf8"));

const fontBase = Number(String(theme.fonts.font_size.base).replace("px", ""));
const fontScale = Number(theme.fonts.font_size.scale);
const h6 = 1;
const h5 = h6 * fontScale;
const h4 = h5 * fontScale;
const h3 = h4 * fontScale;
const h2 = h3 * fontScale;
const h1 = h2;

function parseFontFamily(family, fallbackType) {
  if (!family) return undefined;
  const cleaned = family.replace(/\+/g, " ").replace(/:[ital,]*[ital@]*[wght@]*[0-9,;]+/gi, "");
  return [cleaned, fallbackType];
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./hugo_stats.json",
    "./layouts/**/*.html",
    "./assets/js/**/*.js",
    "./content/**/*.md",
  ],
  darkMode: "class",
  theme: {
    screens: {
      sm: "540px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    container: {
      center: true,
      padding: "2rem",
    },
    extend: {
      colors: {
        text: theme.colors.default.text_color.default,
        light: theme.colors.default.text_color.light,
        dark: theme.colors.default.text_color.dark,
        primary: theme.colors.default.theme_color.primary,
        "primary-strong": theme.colors.default.theme_color.primary_strong,
        "primary-hover": theme.colors.default.theme_color.primary_hover,
        "primary-soft": theme.colors.default.theme_color.primary_soft,
        "on-primary": theme.colors.default.theme_color.on_primary,
        secondary: theme.colors.default.theme_color.secondary,
        accent: theme.colors.default.theme_color.accent,
        body: theme.colors.default.theme_color.body,
        border: theme.colors.default.theme_color.border,
        "theme-light": theme.colors.default.theme_color.theme_light,
        "theme-dark": theme.colors.default.theme_color.theme_dark,
        darkmode: {
          text: theme.colors.darkmode.text_color.default,
          light: theme.colors.darkmode.text_color.light,
          dark: theme.colors.darkmode.text_color.dark,
          primary: theme.colors.darkmode.theme_color.primary,
          "primary-strong": theme.colors.darkmode.theme_color.primary_strong,
          "primary-hover": theme.colors.darkmode.theme_color.primary_hover,
          "primary-soft": theme.colors.darkmode.theme_color.primary_soft,
          "on-primary": theme.colors.darkmode.theme_color.on_primary,
          secondary: theme.colors.darkmode.theme_color.secondary,
          accent: theme.colors.darkmode.theme_color.accent,
          body: theme.colors.darkmode.theme_color.body,
          border: theme.colors.darkmode.theme_color.border,
          "theme-light": theme.colors.darkmode.theme_color.theme_light,
          "theme-dark": theme.colors.darkmode.theme_color.theme_dark,
        },
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        lg: "12px",
        xl: "16px",
      },
      boxShadow: {
        DEFAULT: "0px 4px 40px rgba(0, 0, 0, 0.05)",
      },
      fontSize: {
        base: `${fontBase}px`,
        h1: `${h1}rem`,
        "h1-sm": `${h1 * 0.8}rem`,
        h2: `${h2}rem`,
        "h2-sm": `${h2 * 0.8}rem`,
        h3: `${h3}rem`,
        "h3-sm": `${h3 * 0.8}rem`,
        h4: `${h4}rem`,
        h5: `${h5}rem`,
        h6: `${h6}rem`,
      },
      fontFamily: {
        primary: parseFontFamily(theme.fonts.font_family.primary, theme.fonts.font_family.primary_type),
        secondary: parseFontFamily(theme.fonts.font_family.secondary, theme.fonts.font_family.secondary_type),
      },
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
    require("@tailwindcss/forms"),
  ],
};
