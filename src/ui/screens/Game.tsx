import { t } from '../strings';
import type { GameView } from '../view';
import { Board } from './Board';
import { Categories } from './Categories';
import { Question } from './Question';
import { Result } from './Result';
import { Scores } from './Scores';

export function Game({ view, onLeave }: { view: GameView; onLeave: () => void }) {
  const { state } = view;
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
      {(state.phase === 'categories' || state.phase === 'building') && <Categories view={view} />}
      {state.phase === 'board' && <Board view={view} />}
      {(state.phase === 'question' || state.phase === 'reveal') && <Question view={view} />}
      {state.phase === 'ended' && <Result view={view} onHome={onLeave} />}
    </div>
  );
}
