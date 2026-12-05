/**
 * The app blocks copying and pasting everywhere: no text selection, no
 * long-press menu, and copy, cut, paste and drop are cancelled (inputs too).
 * Typing still works.
 */
export function blockClipboard(doc: EventTarget = document): () => void {
  const stop = (e: Event) => e.preventDefault();
  const events = ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'drop'] as const;
  events.forEach((name) => doc.addEventListener(name, stop, { capture: true }));
  return () => events.forEach((name) => doc.removeEventListener(name, stop, { capture: true }));
}
