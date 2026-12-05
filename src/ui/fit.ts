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
    const fit = () => {
      raf = 0;
      const s = app.querySelector<HTMLElement>('.screen');
      if (!s || s.classList.contains('game')) return;
      s.style.zoom = '';
      const cs = getComputedStyle(app);
      const avail = app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const need = s.scrollHeight;
      if (need > avail + 1) s.style.zoom = String(Math.max(MIN_ZOOM, avail / need));
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    fit();
    const mo = new MutationObserver(later);
    mo.observe(app, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', later);
    return () => {
      mo.disconnect();
      window.removeEventListener('resize', later);
      cancelAnimationFrame(raf);
    };
  }, []);
}
