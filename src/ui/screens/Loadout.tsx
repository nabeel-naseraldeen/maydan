import { useState } from 'preact/hooks';
import {
  CLASSIC_LOADOUT,
  LIFELINE_KINDS,
  LOADOUT_SIZE,
  type LifelineKind,
  type Seat,
} from '../../game';
import { t } from '../strings';
import { seatName, useDigits, type GameView } from '../view';
import { LIFELINE_INFO } from './Lifelines';

/** Each player picks 3 of the 9 help options before category selection. */
export function Loadout({ view }: { view: GameView }) {
  const { state } = view;
  const { num } = useDigits();
  // the first seat on this device that still has to choose
  const seat: Seat | undefined = view.mySeats.find((s) => !state.loadout?.[s]);
  const [picked, setPicked] = useState<LifelineKind[]>([...CLASSIC_LOADOUT]);

  if (seat === undefined) {
    const other = ([0, 1] as Seat[]).find((s) => !state.loadout?.[s]);
    return (
      <div class="banner" role="status">
        {other === undefined ? t.connecting : t.waitLoadout(seatName(state, other))}
      </div>
    );
  }

  const toggle = (k: LifelineKind) =>
    setPicked((p) =>
      p.includes(k) ? p.filter((x) => x !== k) : p.length < LOADOUT_SIZE ? [...p, k] : p,
    );

  return (
    <>
      <h2>{t.loadoutTitle}</h2>
      <div class="banner" role="status">
        {view.mode === 'local' ? t.loadoutFor(seatName(state, seat)) : t.loadoutPrompt}
        {' - '}
        {t.loadoutCount(num(picked.length), num(LOADOUT_SIZE))}
      </div>
      <ul class="loadout-grid">
        {LIFELINE_KINDS.map((k) => {
          const on = picked.includes(k);
          const info = LIFELINE_INFO[k];
          return (
            <li key={k}>
              <button
                class={`loadout-card ${on ? 'on' : ''}`}
                aria-pressed={on}
                disabled={!on && picked.length >= LOADOUT_SIZE}
                onClick={() => toggle(k)}
              >
                <span class="loadout-icon" aria-hidden="true">
                  {info.icon}
                </span>
                <b>{info.name}</b>
                <small>{info.desc}</small>
              </button>
            </li>
          );
        })}
      </ul>
      <button
        class="btn"
        disabled={picked.length !== LOADOUT_SIZE}
        onClick={() => {
          view.send(seat, { type: 'chooseLifelines', kinds: picked });
          setPicked([...CLASSIC_LOADOUT]);
        }}
      >
        {t.confirm}
      </button>
    </>
  );
}
