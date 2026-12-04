import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { GameState, Seat } from '../../game';
import { COMEBACK, comebackSeat, pickPhrase } from '../phrases';
import { seatName } from '../view';
import { playReaction, playSound, soundEvents } from '../sound';
import { t } from '../strings';
import { REACTIONS } from '../../session/online';
import { VoicePanel } from './VoicePanel';
import { HapticsContext, SoundContext } from '../view';
import { hapticFor, vibrate } from '../haptics';
import { outcome } from '../../game';
import type { GameView } from '../view';
import { Board } from './Board';
import { Categories } from './Categories';
import { Loadout } from './Loadout';
import { Question } from './Question';
import { Result } from './Result';
import { Scores } from './Scores';

export function Game({ view, onLeave }: { view: GameView; onLeave: () => void }) {
  const { state } = view;
  const soundOn = useContext(SoundContext);
  const hapticsOn = useContext(HapticsContext);
  const prev = useRef<GameState | null>(null);
  useEffect(() => {
    const events = soundEvents(prev.current, state);
    if (soundOn) events.forEach((e) => playSound(e));
    if (hapticsOn && events.length) {
      const res = state.phase === 'ended' ? outcome(state) : null;
      const kind = hapticFor(
        events,
        state.reveal?.scoredBy,
        state.reveal?.picks.map((p) => p.seat) ?? [],
        view.mySeats,
        res?.kind === 'win' && view.mySeats.includes(res.winner),
      );
      if (kind) void vibrate(kind);
    }
    prev.current = state;
  }, [state, soundOn, hapticsOn]);
  // a soft pop when a reaction appears
  // comeback message: once per match, for the trailing player, for a few seconds
  const [comeback, setComeback] = useState<Seat | null>(null);
  const comebackShown = useRef(-1);
  const trailing = comebackSeat(state);
  useEffect(() => {
    if (trailing === null || comebackShown.current === state.round) return;
    if (!view.mySeats.includes(trailing)) return;
    comebackShown.current = state.round;
    setComeback(trailing);
    const id = setTimeout(() => setComeback(null), 4500);
    return () => clearTimeout(id);
  }, [trailing, state.round]);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const lastReaction = useRef(0);
  const reactionIds = view.reactions?.shown.map((r) => r?.id ?? 0).join(',');
  useEffect(() => {
    // play the sound of the newest reaction
    const shown = view.reactions?.shown.filter((r) => r !== null) ?? [];
    if (!soundOn || !shown.length) return;
    const newest = shown.reduce((a, b) => (b!.id > a!.id ? b : a))!;
    // only new reactions: a bubble disappearing must not replay the other one
    if (newest.id <= lastReaction.current) return;
    lastReaction.current = newest.id;
    playReaction(newest.emoji, newest.icon);
  }, [reactionIds]);
  return (
    <div class="screen game">
      <div class="row spread game-top">
        <button class="btn secondary small" onClick={onLeave}>
          {view.mode === 'online' ? t.leave : t.home}
        </button>
        {view.online && (
          <span>
            {t.roomCode}: <b class="latin">{view.online.code}</b>
          </span>
        )}
      </div>
      <Scores view={view} />
      {view.reactions && state.phase !== 'ended' && (
        <div class="reactions" role="group" aria-label={t.reactions}>
          {REACTIONS.map((e) => (
            <button key={e} onClick={() => view.reactions!.send(e)} aria-label={e}>
              {e}
            </button>
          ))}
          <button
            class="voice-toggle"
            onClick={() => setVoiceOpen((o) => !o)}
            aria-label={t.voiceLines}
            aria-expanded={voiceOpen}
          >
            🎙️
          </button>
        </div>
      )}
      {voiceOpen && view.reactions && state.phase !== 'ended' && (
        <VoicePanel
          onPick={(key) => {
            view.reactions!.send(key);
            setVoiceOpen(false);
          }}
          onClose={() => setVoiceOpen(false)}
        />
      )}
      <main class="game-main">
        {view.online?.paused && <div class="banner warn">{t.paused}</div>}
        {comeback !== null && state.phase !== 'ended' && (
          <div class="banner comeback" role="status">
            {view.mode === 'local' ? `${seatName(state, comeback)}، ` : ''}
            {pickPhrase(COMEBACK, `${state.round}`)}
          </div>
        )}
        {state.phase === 'loadout' && <Loadout view={view} />}
        {(state.phase === 'categories' || state.phase === 'building') && <Categories view={view} />}
        {state.phase === 'board' && <Board view={view} />}
        {(state.phase === 'question' || state.phase === 'reveal') && <Question view={view} />}
        {state.phase === 'ended' && <Result view={view} onHome={onLeave} />}
      </main>
    </div>
  );
}
