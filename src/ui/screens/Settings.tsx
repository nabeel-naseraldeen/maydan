import { t } from '../strings';
import type { DigitStyle } from '../settings';
import { playSound } from '../sound';

export function SettingsScreen({
  digits,
  onDigits,
  sound,
  onSound,
  onBack,
}: {
  digits: DigitStyle;
  onDigits: (d: DigitStyle) => void;
  sound: boolean;
  onSound: (on: boolean) => void;
  onBack: () => void;
}) {
  return (
    <div class="screen center">
      <h1>{t.settings}</h1>
      <div class="stack">
        <h2 style={{ fontSize: '18px' }}>{t.digitStyle}</h2>
        <div class="toggle" role="group" aria-label={t.digitStyle}>
          <button class="btn" aria-pressed={digits === 'arabic'} onClick={() => onDigits('arabic')}>
            {t.digitsArabic}
          </button>
          <button
            class="btn"
            aria-pressed={digits === 'western'}
            onClick={() => onDigits('western')}
          >
            {t.digitsWestern}
          </button>
        </div>
        <h2 style={{ fontSize: '18px' }}>{t.sounds}</h2>
        <div class="toggle" role="group" aria-label={t.sounds}>
          <button
            class="btn"
            aria-pressed={sound}
            onClick={() => {
              onSound(true);
              playSound('correct');
            }}
          >
            {t.soundOn}
          </button>
          <button class="btn" aria-pressed={!sound} onClick={() => onSound(false)}>
            {t.soundOff}
          </button>
        </div>
        <p>
          {t.version}: <span class="latin">{__APP_VERSION__}</span>
        </p>
        <p class="muted">
          {t.licenses}:{' '}
          <a class="muted" href={`${import.meta.env.BASE_URL}licenses/Tajawal-OFL.txt`}>
            Tajawal
          </a>
          {' · '}
          <a class="muted" href={`${import.meta.env.BASE_URL}licenses/Cairo-OFL.txt`}>
            Cairo
          </a>
        </p>
        <button class="btn secondary" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </div>
  );
}
