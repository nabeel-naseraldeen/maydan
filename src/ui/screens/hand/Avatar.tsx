import type { Seat } from '../../../game';
import { Emote } from '../Emote';

/**
 * A player's round avatar: the robot picture for the computer, otherwise the
 * first letter of the name in the seat's colour. `ring` (0–1) draws the turn timer.
 */
export function Avatar({
  name,
  seat,
  robot = false,
  ring,
  small = false,
}: {
  name: string;
  seat: Seat;
  robot?: boolean;
  ring: number | null;
  small?: boolean;
}) {
  const letter = [...(name.trim() || '؟')][0];
  return (
    <span
      class={`avatar p${seat} ${small ? 'small' : ''} ${ring !== null ? 'on-turn' : ''} ${
        ring !== null && ring < 0.2 ? 'low' : ''
      }`}
      style={{ '--ring': `${Math.round((ring ?? 0) * 360)}deg` }}
      aria-hidden="true"
    >
      <span class="avatar-face">{robot ? <Emote emoji="🤖" /> : letter}</span>
    </span>
  );
}
