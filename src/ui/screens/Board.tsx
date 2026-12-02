import { canUseLifeline, type Lifelines } from '../../game';
import { t } from '../strings';
import { seatName, useCategory, useDigits, type GameView } from '../view';
import { LifelineBar } from './Lifelines';

export function Board({ view }: { view: GameView }) {
  const { state } = view;
  const { num } = useDigits();
  const category = useCategory();
  const mine = view.mySeats.includes(state.turn);
  const paused = view.online?.paused ?? false;
  const canAct = mine && state.phase === 'board' && !paused;
  // the entrance cascade plays only on a new board
  const fresh = state.columns.every((c) => c.tiles.every((x) => !x.closed));
  return (
    <>
      <div class="banner" role="status">
        {mine
          ? `${view.mode === 'online' ? t.yourTurn : t.turnOf(seatName(state, state.turn))} - ${t.chooseTile}`
          : t.waitTile(seatName(state, state.turn))}
      </div>
      {state.doublePending && <div class="banner warn">{t.doubleArmed}</div>}
      {state.timeCutOn !== null && (
        <div class="banner warn">{t.timeCutArmed(seatName(state, state.timeCutOn))}</div>
      )}
      {(state.log?.length ?? 0) > 0 && (
        <div class={`turn-sweep p${state.turn}`} aria-hidden="true">
          {mine && view.mode === 'online' ? t.yourTurnNow : t.turnOf(seatName(state, state.turn))}
        </div>
      )}
      <div
        class={`board ${fresh ? 'fresh' : ''}`}
        style={{
          '--cols': state.columns.length,
          '--cols-narrow':
            state.columns.length > 6 ? Math.ceil(state.columns.length / 2) : state.columns.length,
        }}
      >
        {state.columns.map((col, ci) => {
          const c = category(col.categoryId);
          return (
            <div class="col" key={col.categoryId}>
              <div class="head">
                <span aria-hidden="true">{c.icon}</span>
                {c.name}
              </div>
              {col.tiles.map((tile, ri) => (
                <button
                  key={ri}
                  style={{ '--i': ri * state.columns.length + ci }}
                  class={`tile ${tile.closed ? 'closed' : ''} ${tile.wonBy !== null ? `p${tile.wonBy}` : ''}`}
                  disabled={!canAct || tile.closed}
                  aria-label={`${c.name} ${num(tile.points)} ${t.points}`}
                  onClick={() => view.send(state.turn, { type: 'openTile', col: ci, row: ri })}
                >
                  <span>{num(tile.points)}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      {state.frozen === state.turn && mine && <div class="banner frozen">{t.frozen}</div>}
      {canAct && (
        <LifelineBar view={view} seat={state.turn} avail={canUseLifeline(state, state.turn)} />
      )}
      {!paused &&
        view.mySeats
          .filter((s) => s !== state.turn && canUseLifeline(state, s).stealTurn)
          .map((s) => (
            <LifelineBar
              key={s}
              view={view}
              seat={s}
              avail={{ ...noLifelines, stealTurn: true }}
              label={view.mode === 'local' ? seatName(state, s) : undefined}
            />
          ))}
    </>
  );
}

const noLifelines: Lifelines = {
  removeTwo: false,
  double: false,
  timeCut: false,
  swap: false,
  extraTime: false,
  blockSteal: false,
  twoAnswers: false,
  freeze: false,
  stealTurn: false,
};
