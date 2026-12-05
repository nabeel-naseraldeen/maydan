import { outcome, playerSummary, type Seat } from '../../game';
import { AddFriendButton } from './InviteFriends';
import { t } from '../strings';
import { seatName, useCategory, useDigits, type GameView } from '../view';

export function Result({
  view,
  onHome,
  room = null,
}: {
  view: GameView;
  onHome: () => void;
  room?: string | null;
}) {
  const { state } = view;
  const { num } = useDigits();
  const res = outcome(state);
  const category = useCategory();
  const sums = ([0, 1] as Seat[]).map((s) => playerSummary(state, s));
  const fastest = (ms: number | null) =>
    ms === null ? '-' : `${num(Math.round(ms / 100) / 10)} ${t.secondsShort}`;
  const rows: [string, (i: number) => string][] = [
    [t.sumCorrect, (i) => `${num(sums[i].correct)}/${num(sums[i].answered)}`],
    [t.sumSteals, (i) => num(sums[i].steals)],
    [t.sumFastest, (i) => fastest(sums[i].fastestMs)],
    [t.sumBest, (i) => (sums[i].bestCategory ? category(sums[i].bestCategory!).name : '-')],
    [t.sumStreak, (i) => num(sums[i].longestStreak)],
  ];
  const opponent: Seat = view.mySeats.length === 1 && view.mySeats[0] === 0 ? 1 : 0;
  const h2h = view.progress?.h2h;
  return (
    <>
      {res.kind === 'win' && <Confetti />}
      <div class="stack" style={{ marginInline: 'auto', textAlign: 'center' }}>
        <h1 class="result-title stage" style={{ '--d': 0 }} aria-live="polite">
          {res.kind === 'draw' ? t.draw : t.winner(seatName(state, res.winner))}
        </h1>
        <p class="display stage" style={{ fontSize: '24px', '--d': 1 }}>
          {seatName(state, 0)} {num(state.scores[0])} - {num(state.scores[1])} {seatName(state, 1)}
        </p>
        <section class="summary stage" style={{ '--d': 2 }} aria-label={t.summary}>
          <h2>{t.summary}</h2>
          <table>
            <thead>
              <tr>
                <th />
                <th>{seatName(state, 0)}</th>
                <th>{seatName(state, 1)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{cell(0)}</td>
                  <td>{cell(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {h2h && (
          <p class="banner stage" style={{ '--d': 3 }}>
            {t.vsRecord(seatName(state, opponent), num(h2h.w), num(h2h.l), num(h2h.d))}
          </p>
        )}
        {!!view.progress?.earned.length && (
          <div class="stage" style={{ '--d': 3 }}>
            <h2 class="setting-title">{t.earnedThisMatch}</h2>
            <div class="row" style={{ justifyContent: 'center' }}>
              {view.progress.earned.map((b) => (
                <span key={b.id} class="badge-chip">
                  {b.icon} {b.name}
                </span>
              ))}
            </div>
          </div>
        )}
        <div class="result-actions">
          <button class="btn" onClick={() => view.send(view.mySeats[0], { type: 'rematch' })}>
            {t.rematch}
          </button>
          <button class="btn secondary" onClick={onHome}>
            {t.home}
          </button>
          <AddFriendButton room={room} />
        </div>
      </div>
    </>
  );
}

const COLORS = ['#e8b64c', '#2bb3a3', '#f0794a', '#ffffff'];

function Confetti() {
  return (
    <div class="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          style={{
            insetInlineStart: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 7) * 0.15}s`,
            animationDuration: `${2.2 + (i % 5) * 0.3}s`,
          }}
        />
      ))}
    </div>
  );
}
