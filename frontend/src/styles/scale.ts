/** Template px → signed-in UI size that follows the screen (0.9–1×, see `--s` in GlobalStyles). */
export const s = (px: number) => `calc(${px} * var(--s, 1px))`;

/** Template px → public page size (0.78–1×, see `--p` in GlobalStyles). */
export const p = (px: number) => `calc(${px} * var(--p, 1px))`;

/** Viewport height / width that ignores the display zoom (`--zoom`, lib/displayZoom): `dvh(100)` still fills the
 *  screen while the page is zoomed out. Use these instead of raw dvh / vw everywhere. */
export const dvh = (n: number) => `calc(${n}dvh / var(--zoom, 1))`;
export const vw = (n: number) => `calc(${n}vw / var(--zoom, 1))`;
