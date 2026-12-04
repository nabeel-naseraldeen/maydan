import { t } from '../strings';
import type { DigitStyle } from '../settings';
import { playSound } from '../sound';
import { canVibrate, vibrate } from '../haptics';
import { useState } from 'preact/hooks';
import { isNativeApp } from '../../pwa';
import { checkNow } from '../useAppUpdate';
import type { UpdateCheck } from '../../appUpdate';
import { useVoicePack } from '../useVoicePack';
import { importPack, removePack } from '../../session/voicePackStore';
import { VoicePackError } from '../../session/voicePack';
import { useDigits } from '../view';

export function SettingsScreen({
  digits,
  onDigits,
  sound,
  onSound,
  haptics,
  onHaptics,
  onBack,
}: {
  digits: DigitStyle;
  onDigits: (d: DigitStyle) => void;
  sound: boolean;
  onSound: (on: boolean) => void;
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
        <VoicePackSection />
        {isNativeApp() && <UpdateChecker />}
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

function UpdateChecker() {
  const [state, setState] = useState<'idle' | 'checking' | UpdateCheck>('idle');
  return (
    <div class="stack" style={{ gap: '8px' }}>
      <button
        class="btn secondary"
        disabled={state === 'checking'}
        onClick={async () => {
          setState('checking');
          setState(await checkNow());
        }}
      >
        {state === 'checking' ? t.checking : t.checkUpdates}
      </button>
      {typeof state === 'object' && state.status === 'current' && <p role="status">{t.upToDate}</p>}
      {typeof state === 'object' && state.status === 'error' && (
        <p class="banner error" role="alert">
          {t.updateError}
        </p>
      )}
      {typeof state === 'object' && state.status === 'available' && (
        <a class="btn" href={state.update.apkUrl}>
          {t.updateTo(state.update.version)}
        </a>
      )}
    </div>
  );
}

/** Import or remove the voice pack kept on this device. */
function VoicePackSection() {
  const pack = useVoicePack();
  const { num } = useDigits();
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error' | 'too_big'>('idle');
  return (
    <div class="stack" style={{ gap: '8px' }}>
      <h2 style={{ fontSize: '18px' }}>{t.voicePack}</h2>
      <p class="muted">
        {pack ? t.voicePackInfo(pack.name, num(pack.clips.length)) : t.voicePackNone}
      </p>
      <label class={`btn secondary ${status === 'busy' ? 'disabled' : ''}`}>
        {status === 'busy' ? t.importingPack : t.importPack}
        <input
          type="file"
          accept=".zip,application/zip"
          class="visually-hidden"
          disabled={status === 'busy'}
          onChange={async (e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            input.value = '';
            if (!file) return;
            setStatus('busy');
            try {
              await importPack(file);
              setStatus('done');
            } catch (err) {
              setStatus(
                err instanceof VoicePackError && err.code === 'too_big' ? 'too_big' : 'error',
              );
            }
          }}
        />
      </label>
      {pack && (
        <button
          class="btn secondary"
          onClick={async () => {
            await removePack();
            setStatus('idle');
          }}
        >
          {t.removePack}
        </button>
      )}
      {status === 'done' && <p role="status">{t.packImported}</p>}
      {(status === 'error' || status === 'too_big') && (
        <p class="banner error" role="alert">
          {status === 'too_big' ? t.packTooBig : t.packError}
        </p>
      )}
    </div>
  );
}
