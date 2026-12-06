/**
 * Runs in <head> before the first paint (like THEME_INIT_SCRIPT) and on every resize: sets `--zoom` on <html>,
 * which GlobalStyles applies as CSS `zoom`. Templates are 1440 wide, but a laptop at 150% Windows scaling is only
 * ~1280 wide and the app looked oversized there (user: 80% was too small, 90% is right). So from 1024 px up the whole
 * app zooms out: 1024–1440 → 0.9, then up to 1 at 1600+. Phones and tablets keep 1.
 * Viewport units zoom too, so layouts use `dvh()` / `vw()` from styles/scale to cancel it.
 */
export const ZOOM_INIT_SCRIPT = `(function(){var d=document.documentElement;function f(){var w=window.innerWidth;var z=w<1024?1:Math.min(1,Math.max(0.9,w/1600));d.style.setProperty("--zoom",String(Math.round(z*1000)/1000));}f();window.addEventListener("resize",f);})();`;
