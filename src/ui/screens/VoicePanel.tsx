import { useEffect, useRef, useState } from 'preact/hooks';
import { REACTIONS, STICKERS } from '../../session/reactions';
import { VOICE_LINES, voiceKey } from '../../session/voiceLines';
import { packKey } from '../../session/voicePack';
import { t } from '../strings';
import { useVoicePack } from '../useVoicePack';
import { Emote } from './Emote';

type Tab = 'pack' | 'lines' | 'faces';

/**
 * Bottom sheet of picture reactions: the voice pack, Maydan's voice lines and
 * silent faces. Picking one sends it and closes the sheet.
 */
export function VoicePanel({
  onPick,
  onClose,
}: {
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const pack = useVoicePack();
  const [tab, setTab] = useState<Tab>(pack ? 'pack' : 'lines');
  const cur: Tab = tab === 'pack' && !pack ? 'lines' : tab;
  const items =
    cur === 'pack' && pack
      ? pack.clips.map((c) => ({ key: packKey(pack.id, c.id), emoji: c.emoji, text: c.label }))
      : cur === 'lines'
        ? VOICE_LINES.map((l) => ({ key: voiceKey(l.id), emoji: l.emoji, text: l.text }))
        : [...REACTIONS, ...STICKERS].map((e) => ({ key: e, emoji: e, text: '' }));
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const tabs: { id: Tab; label: string }[] = [
    ...(pack ? [{ id: 'pack' as Tab, label: pack.name }] : []),
    { id: 'lines', label: t.builtInLines },
    { id: 'faces', label: t.faces },
  ];
  return (
    <>
      <div class="voice-backdrop" onClick={onClose} />
      <div class="voice-panel" role="dialog" aria-label={t.voiceLines}>
        <div class="voice-grip" aria-hidden="true" />
        <div class="voice-head">
          <div class="voice-tabs" role="tablist" aria-label={t.voiceLines}>
            {tabs.map((x) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={cur === x.id}
                class="voice-tab"
                onClick={() => setTab(x.id)}
              >
                {x.label}
              </button>
            ))}
          </div>
          <button class="voice-close" onClick={onClose} aria-label={t.close}>
            ✕
          </button>
        </div>
        <div class={`voice-grid ${cur === 'faces' ? 'faces' : ''}`} role="tabpanel">
          {items.map((l, i) => (
            <button
              key={l.key}
              ref={i === 0 ? first : undefined}
              class="voice-line"
              aria-label={l.text || l.emoji}
              onClick={() => onPick(l.key)}
            >
              <Emote emoji={l.emoji} />
              {l.text && <span class="voice-label">{l.text}</span>}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
