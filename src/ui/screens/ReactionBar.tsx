import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { REACTIONS } from '../../session/reactions';
import { voiceLine } from '../../session/voiceLines';
import { parsePackKey } from '../../session/voicePack';
import { packClip } from '../../session/voicePackStore';
import { playReaction } from '../sound';
import { t } from '../strings';
import { SoundContext, type ShownReaction } from '../view';
import { Emote } from './Emote';
import { VoicePanel } from './VoicePanel';

/**
 * Quick emojis, the 🎙️ voice panel, and playback of the newest reaction.
 * Shared by every game.
 */
export function ReactionBar({
  send,
  shown,
  enabled = true,
  compact = false,
}: {
  send: (key: string) => void;
  shown: [ShownReaction | null, ShownReaction | null];
  /** Hide the bar (e.g. after the match); reactions still play. */
  enabled?: boolean;
  /** Only a round button that opens the panel (the card table). */
  compact?: boolean;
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
  const panel = open && (
    <VoicePanel
      onPick={(key) => {
        send(key);
        setOpen(false);
      }}
      onClose={() => setOpen(false)}
    />
  );
  if (compact) {
    return (
      <>
        <button
          class="react-fab"
          onClick={() => setOpen((o) => !o)}
          aria-label={t.reactions}
          aria-expanded={open}
        >
          <Emote emoji="🎙️" size={30} />
        </button>
        {panel}
      </>
    );
  }
  return (
    <>
      <div class="reactions" role="group" aria-label={t.reactions}>
        {REACTIONS.map((e) => (
          <button key={e} onClick={() => send(e)} aria-label={e}>
            <Emote emoji={e} size={26} />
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
      {panel}
    </>
  );
}

/** A player's current reaction: an emoji, or a voice line / pack clip with its text. */
export function ReactionBubble({ reaction }: { reaction: ShownReaction }) {
  const line = voiceLine(reaction.emoji);
  const pack = parsePackKey(reaction.emoji);
  // a pack clip carries its emoji and label; look them up if they are missing
  const clip = pack && !reaction.label ? packClip(reaction.emoji) : null;
  const icon = line?.emoji ?? reaction.icon ?? clip?.emoji ?? (pack ? '🎙️' : undefined);
  const text = line?.text ?? reaction.label ?? clip?.label;
  if (pack || line || text) {
    return (
      <span class="reaction-bubble voice" aria-live="polite">
        <Emote emoji={icon ?? reaction.emoji} size={34} />
        {text && <span class="voice-text">{text}</span>}
      </span>
    );
  }
  return (
    <span class="reaction-bubble" aria-live="polite">
      <Emote emoji={reaction.emoji} size={40} />
    </span>
  );
}
