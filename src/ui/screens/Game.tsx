import { useContext, useEffect, useRef } from 'preact/hooks';
import type { GameState } from '../../game';
import { playSound, soundEvents } from '../sound';
import { t } from '../strings';
import { REACTIONS } from '../../session/online';
import { SoundContext } from '../view';
import type { GameView } from '../view';
import { Board } from './Board';
import { Categories } from './Categories';
import { Question } from './Question';
import { Result } from './Result';
import { Scores } from './Scores';

export function Game({ view, onLeave }: { view: GameView; onLeave: () => void }) {
  const { state } = view;
  const soundOn = useContext(SoundContext);
  const prev = useRef<GameState | null>(null);
  useEffect(() => {
    if (soundOn) soundEvents(prev.current, state).forEach(playSound);
    prev.current = state;
  }, [state, soundOn]);
  return (
    <div class="screen">
      <div class="row spread">
        <button class="btn secondary small" onClick={onLeave}>
          {view.mode === 'online' ? t.leave : t.home}
        </button>
        {view.online && (
          <span>
            {t.roomCode}: <b class="latin">{view.online.code}</b>
          </span>
        )}
      </div>
      {view.online?.paused && <div class="banner warn">{t.paused}</div>}
      <Scores view={view} />
      {view.reactions && state.phase !== 'ended' && (
        <div class="reactions" role="group" aria-label={t.reactions}>
          {REACTIONS.map((e) => (
            <button key={e} onClick={() => view.reactions!.send(e)} aria-label={e}>
              {e}
            </button>
          ))}
        </div>
      )}
      {(state.phase === 'categories' || state.phase === 'building') && <Categories view={view} />}
      {state.phase === 'board' && <Board view={view} />}
      {(state.phase === 'question' || state.phase === 'reveal') && <Question view={view} />}
      {state.phase === 'ended' && <Result view={view} onHome={onLeave} />}
    </div>
  );
}
