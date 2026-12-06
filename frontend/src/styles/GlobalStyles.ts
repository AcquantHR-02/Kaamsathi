"use client";

import { createGlobalStyle } from "styled-components";
import { dvh, vw } from "./scale";
import { brand, control, font, motion, palette, radius, space } from "./tokens";

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const toVars = (values: Record<string, string | number>, prefix = "") =>
  Object.entries(values)
    .map(([key, value]) => `--${prefix}${kebab(key)}: ${typeof value === "number" ? `${value}px` : value};`)
    .join("\n");

/*
 * Theme colours live on <html data-theme="dark|light"> (set before first paint by the inline script
 * in the root layout), so switching theme is one attribute change: no React re-render of every component.
 */
export const GlobalStyles = createGlobalStyle`
  :root {
    ${toVars(palette.dark)}
    ${toVars(brand, "brand-")}
    ${toVars(space, "space-")}
    ${toVars(radius, "radius-")}
    ${toVars(control, "control-")}
    --font-sans: ${font.sans};
    --font-mono: ${font.mono};
    --motion-fast: ${motion.fast};
    --motion-base: ${motion.base};
    --motion-slow: ${motion.slow};
    --motion-ease: ${motion.ease};
    color-scheme: dark;
    /* Signed-in UI scale (use s(px)): templates are 1440 wide; laptops at 150% Windows scaling are
       ~1280 wide, where 1× looks oversized. 0.9× there, 1× from 1440 up. Phones keep 1× (readability). */
    --s: 1px;
    /* Public pages scale (use p(px)): same feel as --s on the user's 1280-wide laptop (0.9×), 1× from
       1440 up and on phones. Side margins come from PublicParts.pageColumn. */
    --p: 1px;
  }

  @media (min-width: 1024px) {
    :root {
      --s: clamp(0.9px, calc(${vw(100)} / 1440), 1px);
      --p: clamp(0.9px, calc(${vw(100)} / 1440), 1px);
    }
  }

  :root[data-theme="light"] {
    ${toVars(palette.light)}
    color-scheme: light;
  }

  *, *::before, *::after { box-sizing: border-box; }

  html, body { margin: 0; padding: 0; }

  /* Display zoom (lib/displayZoom): the whole app zooms out on 1024–1600 px screens, like browser zoom. */
  html {
    zoom: var(--zoom, 1);
    /* No blue flash on tap (phones): every control already shows its own pressed / focus state. */
    -webkit-tap-highlight-color: transparent;
  }

  /* Side drawers (add / edit / details): never wider than a phone screen. */
  .ant-drawer-right .ant-drawer-content-wrapper { max-width: ${vw(100)}; }

  /* Close (✕) on every drawer and popup (user): square outline badge, red border + red ✕, no fill;
     hover adds a light red fill. Class doubled to win over AntD's own rules. */
  .ant-drawer-close.ant-drawer-close,
  .ant-modal-close.ant-modal-close {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 8px;
    border: 1px solid var(--bad);
    background: transparent;
    color: var(--bad);
    transition:
      background var(--motion-fast) var(--motion-ease),
      transform var(--motion-fast) var(--motion-ease);
  }

  .ant-drawer-close.ant-drawer-close:hover,
  .ant-modal-close.ant-modal-close:hover {
    background: var(--badt);
    border-color: var(--bad);
    color: var(--bad);
  }

  .ant-drawer-close.ant-drawer-close:active,
  .ant-modal-close.ant-modal-close:active {
    transform: scale(0.96);
  }

  .ant-drawer-close.ant-drawer-close:focus-visible,
  .ant-modal-close.ant-modal-close:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .ant-modal-close.ant-modal-close .ant-modal-close-x {
    display: inline-grid;
    place-items: center;
    width: auto;
    height: auto;
    color: inherit;
  }

  body {
    min-height: ${dvh(100)};
    background: var(--bg);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 24px;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    transition: background-color var(--motion-base) var(--motion-ease), color var(--motion-base) var(--motion-ease);
  }

  h1, h2, h3, h4, p { margin: 0; }

  a {
    color: var(--av);
    text-decoration: none;
    transition: color var(--motion-fast) var(--motion-ease);
  }

  a:hover { color: var(--ink); }

  ::selection { background: var(--vt); }

  :focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  /*
   * Scrollbars: a slim thumb shown only while the pointer is over the scrolling area, on a transparent
   * track that keeps its width, so showing it never shifts the layout.
   */
  * { --scrollbar-thumb: transparent; }
  *:hover { --scrollbar-thumb: var(--line2); }

  ::-webkit-scrollbar { width: 8px; height: 8px; background: transparent; }
  ::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }

  ::-webkit-scrollbar-thumb {
    border: 2px solid transparent;
    border-radius: 999px;
    background-color: var(--scrollbar-thumb);
    background-clip: padding-box;
  }

  ::-webkit-scrollbar-thumb:hover { background-color: var(--faint); }

  @supports (-moz-appearance: none) {
    * { scrollbar-width: thin; scrollbar-color: transparent transparent; }
    *:hover { scrollbar-color: var(--line2) transparent; }
  }

  /*
   * The page's own scrollbar (public pages scroll the window) is always shown, slim and quiet: a bar that
   * appears / vanishes with the pointer looked broken on long pages (user 2026-12-06). Its gutter is reserved
   * so nothing shifts when a page becomes scrollable.
   */
  html {
    scrollbar-gutter: stable;
    --scrollbar-thumb: var(--line2);
  }
  html::-webkit-scrollbar { width: 10px; }
  html::-webkit-scrollbar-thumb { border-width: 3px; }
  @supports (-moz-appearance: none) {
    html, html:hover { scrollbar-color: var(--line2) transparent; }
  }

  /*
   * AntD tokens can't express gradients: the templates' primary button (pastel sheen in dark,
   * deep purple → rose in light). Doubled class beats AntD's runtime CSS. Danger keeps its red.
   */
  .ant-btn.ant-btn-primary:not(:disabled):not(.ant-btn-dangerous) {
    background: var(--btn-primary);
    color: var(--btn-primary-ink);
    border-color: transparent;
    box-shadow: var(--btn-primary-shadow);
    transition: filter var(--motion-fast) var(--motion-ease), transform var(--motion-fast) var(--motion-ease);
  }

  .ant-btn.ant-btn-primary:not(:disabled):not(.ant-btn-dangerous):hover {
    background: var(--btn-primary);
    color: var(--btn-primary-ink);
    filter: brightness(1.06);
  }

  /* Press feedback on every button (user: clicks should feel smooth): a small squeeze that springs back. */
  .ant-btn {
    transition-property: color, background-color, border-color, box-shadow, filter, transform;
  }
  .ant-btn:not(:disabled):active {
    transform: scale(0.97);
  }

  /* Calendars: days that can't be picked (the future, in date filters) are just faint, not a heavy grey band. */
  .ant-picker-dropdown .ant-picker-cell-disabled::before {
    background: transparent;
  }
  .ant-picker-dropdown .ant-picker-cell-disabled .ant-picker-cell-inner {
    color: var(--faint);
    opacity: 0.55;
  }

  /* Popups and dialogs own their scroll: reaching the end never scrolls the page behind them. */
  .ant-select-dropdown-list-holder,
  .ant-picker-dropdown,
  .ant-dropdown-menu,
  .ant-popover-inner,
  .ant-modal-wrap,
  .ant-drawer-body {
    overscroll-behavior: contain;
  }

  @media (prefers-reduced-motion: no-preference) {
    html { scroll-behavior: smooth; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`;
