import { useContext, useEffect, useState } from 'preact/hooks';
import { canUseLifeline, type Seat } from '../../game';
import { playSound } from '../sound';
import { SoundContext } from '../view';
import { t } from '../strings';
import { seatName, useCategory, useDigits, useTicker, type GameView } from '../view';
import { LifelineBar } from './Lifelines';
import { CountryMap } from './CountryMap';
import { Flag } from './Flag';
import { revealPhrase } from '../phrases';

export function Question({ view }: { view: GameView }) {
  const { state } = view;
  const { num, text } = useDigits();
  const category = useCategory();
  const a = state.active;
  const rv = state.reveal;
  const pos = a ?? rv;
  useTicker(!!a);
  // two answers: the first tap marks an option, the second submits both
  const [firstPick, setFirstPick] = useState<number | null>(null);
  const pickKey = a ? `${a.col}:${a.row}:${a.stage}:${a.twoAnswers}` : '';
  useEffect(() => setFirstPick(null), [pickKey]);
  const soundOn = useContext(SoundContext);
  const tickSecs = a ? Math.ceil(Math.max(0, a.deadline - view.hostNow()) / 1000) : 0;
  useEffect(() => {
    if (soundOn && a && tickSecs > 0 && tickSecs <= 5) playSound('tick', tickSecs);
  }, [tickSecs]);
  if (!pos) return null;

  const tile = state.columns[pos.col].tiles[pos.row];
  const q = tile.question;
  const buzz = a?.stage === 'buzz';
  // the seat this device answers for right now (null if it may not answer)
  const answerer: Seat | null = !a
    ? null
    : buzz
      ? (view.mySeats.find((s) => !a.locked.includes(s)) ?? null)
      : a.answerer !== null && view.mySeats.includes(a.answerer)
        ? a.answerer
        : null;
  const iAnswer = answerer !== null;
  const twoMode = !!a && a.stage === 'answer' && !!a.twoAnswers && iAnswer;
  const paused = view.online?.paused ?? false;
  const remainingMs = a ? Math.max(0, a.deadline - view.hostNow()) : 0;
  const secs = Math.ceil(remainingMs / 1000);
  const hidden = a && iAnswer ? a.hidden : [];
  const wrongShown = new Set<number>();
  if (a?.stage === 'steal' && a.wrongPick !== null) wrongShown.add(a.wrongPick);
  if (buzz) for (const p of a.attempts) if (p.option !== null) wrongShown.add(p.option);
  if (rv)
    for (const p of rv.picks)
      if (p.option !== null && p.option !== rv.correct) wrongShown.add(p.option);

  let status = '';
  let statusClass = 'status';
  if (a?.stage === 'steal') {
    statusClass += ' steal';
    status =
      iAnswer && view.mode === 'online' ? t.stealYou : t.stealBanner(seatName(state, a.answerer!));
  } else if (buzz) {
    statusClass += ' steal';
    status = a.locked.length ? t.buzzLocked(seatName(state, a.locked[0])) : t.buzzOpen;
  } else if (a) {
    status = t.answering(seatName(state, a.answerer!));
  } else if (rv) {
    const phrase = revealPhrase(state);
    status =
      rv.scoredBy === null
        ? `${phrase} - ${t.nobody}`
        : `${phrase} ${t.gained(seatName(state, rv.scoredBy), num(rv.gained))}`;
  }

  return (
    <div class="qcard" role="dialog" aria-live="polite">
      <div class="qmeta">
        <span>
          {category(q.category).icon} {category(q.category).name}
        </span>
        <span>
          {num(tile.points)} {t.points}
        </span>
      </div>
      {tile.golden && (a || rv) && <div class="banner golden">{t.goldenTile}</div>}
      {a?.double && <div class="banner warn">{t.doubleActive}</div>}
      {twoMode && <div class="banner warn">{t.pickTwo}</div>}
      {a && a.stage === 'answer' && state.frozen === a.answerer && iAnswer && (
        <div class="banner frozen">{t.frozen}</div>
      )}
      {a && a.stage === 'answer' && a.limit < 30_000 && (
        <div class="banner warn">{t.timeCutActive}</div>
      )}
      <div class="qtext">{text(q.question)}</div>
      {q.map && <CountryMap id={q.map} />}
      {q.flag && <Flag code={q.flag} />}
      {a && (
        <div
          class={`timer ${secs <= 5 ? 'low' : ''}`}
          key={`${a.stage}`}
          role="timer"
          aria-label={`${num(secs)} ${t.seconds}`}
        >
          <div style={{ width: `${(remainingMs / a.limit) * 100}%` }} />
        </div>
      )}
      <div class={statusClass} role="status">
        {status}
        {a ? ` - ${num(secs)} ${t.seconds}` : ''}
      </div>
      <div class="options">
        {q.options.map((opt, i) => {
          const cls = [
            'option',
            twoMode && firstPick === i ? 'picked' : '',
            hidden.includes(i) ? 'hidden' : '',
            rv && i === rv.correct ? 'correct' : '',
            wrongShown.has(i) ? 'wrong' : '',
          ].join(' ');
          return (
            <button
              key={i}
              class={cls}
              disabled={!iAnswer || paused || hidden.includes(i) || wrongShown.has(i)}
              onClick={() => {
                if (answerer === null) return;
                if (twoMode) {
                  if (firstPick === null || firstPick === i) {
                    setFirstPick(firstPick === i ? null : i);
                    return;
                  }
                  view.send(answerer, { type: 'answer', option: firstPick, option2: i });
                  return;
                }
                view.send(answerer, { type: 'answer', option: i });
              }}
            >
              {text(opt)}
            </button>
          );
        })}
      </div>
      {rv && rv.scoredBy === null && (
        <div class="status">
          {t.correctWas}: {text(q.options[rv.correct])}
        </div>
      )}
      {a && answerer !== null && !buzz && !paused && (
        <LifelineBar view={view} seat={answerer} avail={canUseLifeline(state, answerer)} />
      )}
    </div>
  );
}
