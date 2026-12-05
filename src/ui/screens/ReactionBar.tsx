import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { REACTIONS } from '../../session/reactions';
import { voiceLine } from '../../session/voiceLines';
import { playReaction } from '../sound';
import { t } from '../strings';
import { SoundContext, type ShownReaction } from '../view';
import { VoicePanel } from './VoicePanel';

/**
 * Quick emojis, the 🎙️ voice panel, and playback of the newest reaction.
 * Shared by every game.
 */
export function ReactionBar({
  send,
  shown,
  enabled = true,
}: {
  send: (key: string) => void;
  shown: [ShownReaction | null, ShownReaction | null];
  /** Hide the bar (e.g. after the match); reactions still play. */
  enabled?: boolean;
}) {
  const soundOn = useContext(SoundContext);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const ids = shown.map((r) => r?.id ?? 0).join(',');
  useEffect(() => {
    // play the sound of the newest reaction
    const live = shown.filter((r): r is ShownReaction => r !== null);
    if (!soundOn || !live.length) return;
    const newest = live.reduce((a, b) => (b.id > a.id ? b : a));
    // only new reactions: a bubble disappearing must not replay the other one
    if (newest.id <= last.current) return;
    last.current = newest.id;
    playReaction(newest.emoji, newest.icon);
  }, [ids]);
  if (!enabled) return null;
  return (
    <>
      <div class="reactions" role="group" aria-label={t.reactions}>
        {REACTIONS.map((e) => (
          <button key={e} onClick={() => send(e)} aria-label={e}>
            {e}
          </button>
        ))}
        <button
          class="voice-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label={t.voiceLines}
          aria-expanded={open}
        >
          🎙️
        </button>
      </div>
      {open && (
        <VoicePanel
          onPick={(key) => {
            send(key);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** A player's current reaction: an emoji, or a voice line / pack clip with its text. */
export function ReactionBubble({ reaction }: { reaction: ShownReaction }) {
  const line = voiceLine(reaction.emoji);
  const icon = line?.emoji ?? reaction.icon;
  const text = line?.text ?? reaction.label;
  return (
    <span class={`reaction-bubble ${text ? 'voice' : ''}`} aria-live="polite">
      {text ? icon : reaction.emoji}
      {text && <span class="voice-text">{text}</span>}
    </span>
  );
}
