import { useEffect } from 'preact/hooks';
import { playSound } from '../sound';
import { t } from '../strings';
import { Card } from './hand/Card';

/** A♠ K♥ Q♦ J♣ and the joker: the cards that fly in and become the logo. */
const CARDS = [0, 25, 104, 37, 49];
/** How long the intro runs before it fades away on its own. */
export const SPLASH_MS = 2400;

/**
 * The opening intro: five cards fly in, fan out, then gather into the Maydan
 * mark while the name appears. A tap skips it; with reduced motion it is a
 * short, still logo.
 */
export function Splash({ sound, onDone }: { sound: boolean; onDone: () => void }) {
  useEffect(() => {
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = [setTimeout(onDone, reduce ? 900 : SPLASH_MS)];
    if (sound && !reduce) {
      // the browser may keep audio locked until the first tap: then the intro is silent
      timers.push(setTimeout(() => playSound('cardShuffle'), 150));
      timers.push(setTimeout(() => playSound('cardPlace'), 1150));
    }
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <div class="splash" role="presentation" onClick={onDone}>
      <div class="splash-cards" aria-hidden="true">
        {CARDS.map((id, i) => (
          <span key={id} class="splash-card" style={{ '--i': i - 2 } as Record<string, number>}>
            <Card id={id} />
          </span>
        ))}
      </div>
      <div class="splash-brand">
        <img class="splash-mark" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
        <h1 class="logo display">{t.appName}</h1>
        <p class="muted">{t.tagline}</p>
      </div>
      <small class="splash-skip muted">{t.tapToSkip}</small>
    </div>
  );
}
