import { t } from '../strings';
import type { DigitStyle } from '../settings';
import { playSound } from '../sound';
import { canVibrate, vibrate } from '../haptics';

export function SettingsScreen({
  digits,
  onDigits,
  sound,
  onSound,
  music,
  onMusic,
  haptics,
  onHaptics,
  onBack,
}: {
  digits: DigitStyle;
  onDigits: (d: DigitStyle) => void;
  sound: boolean;
  onSound: (on: boolean) => void;
  music: boolean;
  onMusic: (on: boolean) => void;
  haptics: boolean;
  onHaptics: (on: boolean) => void;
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
        <OnOff label={t.music} value={music} onChange={onMusic} />
        {canVibrate() && (
          <OnOff
            label={t.vibration}
            value={haptics}
            onChange={(on) => {
              onHaptics(on);
              if (on) void vibrate('correct');
            }}
          />
        )}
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

function OnOff({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <>
      <h2 style={{ fontSize: '18px' }}>{label}</h2>
      <div class="toggle" role="group" aria-label={label}>
        <button class="btn" aria-pressed={value} onClick={() => onChange(true)}>
          {t.soundOn}
        </button>
        <button class="btn" aria-pressed={!value} onClick={() => onChange(false)}>
          {t.soundOff}
        </button>
      </div>
    </>
  );
}
