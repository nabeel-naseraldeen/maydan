import { useLayoutEffect } from 'preact/hooks';

/** Smallest zoom a menu screen is shrunk to; below this it would be hard to read. */
const MIN_ZOOM = 0.62;

/**
 * The app never scrolls. Game screens are laid out to fill the screen; a menu
 * screen whose content is still taller than the screen (a small phone, an
 * extra banner) is zoomed out just enough to fit.
 */
export function useFitScreen(): void {
  useLayoutEffect(() => {
    const app = document.getElementById('app');
    if (!app) return;
    let raf = 0;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => later());
    let watched: Element | null = null;
    const fit = () => {
      raf = 0;
      const s = app.querySelector<HTMLElement>('.screen');
      // watch the parts of a new screen for size changes
      if (s !== watched) {
        ro?.disconnect();
        watched = s;
        if (s) for (const c of Array.from(s.children)) ro?.observe(c);
      }
      if (!s || s.classList.contains('game')) return;
      s.style.zoom = '';
      const cs = getComputedStyle(app);
      // a little room under the last button
      const avail =
        app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 10;
      // zooming out widens the lines, so text rewraps: measure again until it fits
      let zoom = 1;
      for (let i = 0; i < 4; i++) {
        const need = s.scrollHeight * zoom; // scrollHeight is in unzoomed pixels
        if (need <= avail + 1 || zoom <= MIN_ZOOM) break;
        zoom = Math.max(MIN_ZOOM, (zoom * avail) / need - 0.002);
        s.style.zoom = String(zoom);
      }
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    fit();
    const mo = new MutationObserver(later);
    mo.observe(app, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', later);
    // fonts and pictures arriving later make the content taller
    window.addEventListener('load', later);
    document.fonts?.ready.then(later).catch(() => {});
    document.fonts?.addEventListener?.('loadingdone', later);
    return () => {
      mo.disconnect();
      ro?.disconnect();
      window.removeEventListener('resize', later);
      window.removeEventListener('load', later);
      document.fonts?.removeEventListener?.('loadingdone', later);
      cancelAnimationFrame(raf);
    };
  }, []);
}
