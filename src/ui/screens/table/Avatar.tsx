import { useEffect, useState } from 'preact/hooks';
import type { Seat } from '../../../game';
import { useDigits } from '../../view';

/** The running turn: when it ends (host clock) and how long a full turn is. */
export interface TurnClock {
  deadline: number;
  total: number;
  now: () => number;
}

/** Seconds left, re-rendering only itself once a second. */
function Secs({ clock }: { clock: TurnClock }) {
  const { num } = useDigits();
  const left = () => Math.max(0, Math.ceil((clock.deadline - clock.now()) / 1000));
  const [s, setS] = useState(left);
  useEffect(() => {
    setS(left());
    const id = setInterval(() => setS(left()), 1000);
    return () => clearInterval(id);
  }, [clock.deadline]);
  return <span class={`hand-secs latin ${s <= 10 ? 'low' : ''}`}>{num(s)}</span>;
}

/**
 * A player's round avatar: the robot picture for the computer, otherwise the
 * first letter of the name in the seat's colour. While it is their turn a ring
 * runs down with the time left (one CSS animation, no re-renders).
 */
export function Avatar({
  name,
  seat,
  robot = false,
  clock,
  small = false,
  showSecs = false,
}: {
  name: string;
  seat: Seat;
  robot?: boolean;
  clock: TurnClock | null;
  small?: boolean;
  showSecs?: boolean;
}) {
  const letter = [...(name.trim() || '؟')][0];
  const elapsed = clock ? Math.max(0, clock.total - (clock.deadline - clock.now())) : 0;
  return (
    <span class={`avatar p${seat} ${small ? 'small' : ''}`} aria-hidden="true">
      {clock && (
        <svg class="avatar-ring" viewBox="0 0 40 40" key={clock.deadline}>
          <circle class="ring-track" cx="20" cy="20" r="18.5" />
          <circle
            class="ring-run"
            cx="20"
            cy="20"
            r="18.5"
            pathLength={100}
            style={{
              animationDuration: `${clock.total}ms`,
              animationDelay: `-${Math.min(elapsed, clock.total)}ms`,
            }}
          />
        </svg>
      )}
      <span class="avatar-face">
        {robot ? (
          <img
            class="avatar-img"
            src={`${import.meta.env.BASE_URL}avatars/abu-maydan.webp`}
            alt=""
          />
        ) : (
          letter
        )}
      </span>
      {clock && showSecs && <Secs clock={clock} />}
    </span>
  );
}
