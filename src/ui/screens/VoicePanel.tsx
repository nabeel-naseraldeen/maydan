import { useEffect, useRef } from 'preact/hooks';
import { VOICE_LINES, voiceKey } from '../../session/voiceLines';
import { t } from '../strings';

/** Bottom sheet with the voice lines; picking one sends it and closes the sheet. */
export function VoicePanel({
  onPick,
  onClose,
}: {
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <div class="voice-backdrop" onClick={onClose} />
      <div class="voice-panel" role="dialog" aria-label={t.voiceLines}>
        <div class="voice-head">
          <b>{t.voiceLines}</b>
          <button class="btn secondary small" onClick={onClose}>
            {t.close}
          </button>
        </div>
        <div class="voice-grid">
          {VOICE_LINES.map((l, i) => (
            <button
              key={l.id}
              ref={i === 0 ? first : undefined}
              class="voice-line"
              onClick={() => onPick(voiceKey(l.id))}
            >
              <span class="voice-emoji" aria-hidden="true">
                {l.emoji}
              </span>
              <span class="voice-label">{l.text}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
