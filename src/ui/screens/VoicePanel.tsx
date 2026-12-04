import { useEffect, useRef, useState } from 'preact/hooks';
import { VOICE_LINES, voiceKey } from '../../session/voiceLines';
import { packKey } from '../../session/voicePack';
import { t } from '../strings';
import { useVoicePack } from '../useVoicePack';

/** Bottom sheet with the voice lines; picking one sends it and closes the sheet. */
export function VoicePanel({
  onPick,
  onClose,
}: {
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const pack = useVoicePack();
  const [tab, setTab] = useState<'pack' | 'lines'>(pack ? 'pack' : 'lines');
  const showPack = tab === 'pack' && pack;
  const items = showPack
    ? pack.clips.map((c) => ({ key: packKey(pack.id, c.id), emoji: c.emoji, text: c.label }))
    : VOICE_LINES.map((l) => ({ key: voiceKey(l.id), emoji: l.emoji, text: l.text }));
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
        {pack && (
          <div class="toggle voice-tabs" role="group" aria-label={t.voiceLines}>
            <button class="btn small" aria-pressed={!!showPack} onClick={() => setTab('pack')}>
              {pack.name}
            </button>
            <button class="btn small" aria-pressed={!showPack} onClick={() => setTab('lines')}>
              {t.builtInLines}
            </button>
          </div>
        )}
        <div class="voice-grid">
          {items.map((l, i) => (
            <button
              key={l.key}
              ref={i === 0 ? first : undefined}
              class="voice-line"
              onClick={() => onPick(l.key)}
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
