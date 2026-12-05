import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { Seat } from '../../../game';
import {
  checkAnswer,
  readyToStop,
  suggested,
  showLetter,
  WORDS_LETTERS,
  WORDS_RULES,
  type Answers,
  type CatId,
  type WordsRejectReason,
  type WordsView,
} from '../../../words';
import type { WordsGameView } from '../../../session/useWords';
import { vibrate } from '../../haptics';
import { playSound } from '../../sound';
import { t } from '../../strings';
import { wordsSoundEvents } from '../../wordsSound';
import { HapticsContext, SoundContext, useDigits } from '../../view';
import { useConfirmLeave } from '../ConfirmLeave';
import { ReactionBar, ReactionBubble } from '../ReactionBar';
import { Avatar, type TurnClock } from '../table/Avatar';
import { MySeat, RoomBanners, TableTop } from '../table/TableChrome';
import { AnswerMark, ReviewMark } from './marks';
import { WordsResults } from './WordsResults';

/** Seconds left on the host's clock, updated four times a second. */
function useSecondsLeft(deadline: number, now: () => number): number {
  const left = () => Math.max(0, Math.ceil((deadline - now()) / 1000));
  const [s, setS] = useState(left);
  useEffect(() => {
    setS(left());
    const id = setInterval(() => setS(left()), 250);
    return () => clearInterval(id);
  }, [deadline]);
  return s;
}

/** Letters flash by for a moment before the round's letter lands, like a draw. */
function useLetterSpin(letter: string, round: number, active: boolean): string {
  const [shown, setShown] = useState(letter);
  useEffect(() => {
    const still =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!active || still || !letter) return setShown(letter);
    let n = 0;
    const id = setInterval(() => {
      n++;
      if (n >= 12) {
        clearInterval(id);
        setShown(letter);
      } else setShown(WORDS_LETTERS[Math.floor(Math.random() * WORDS_LETTERS.length)]);
    }, 70);
    return () => clearInterval(id);
  }, [round]);
  return shown;
}

export function WordsTable({
  g,
  code,
  onLeave,
  bot = false,
}: {
  g: WordsGameView;
  code: string;
  onLeave: () => void;
  bot?: boolean;
}) {
  const v = g.view as WordsView;
  const { num } = useDigits();
  const soundOn = useContext(SoundContext);
  const hapticsOn = useContext(HapticsContext);
  const me = v.seat;
  const opp: Seat = me === 0 ? 1 : 0;
  const playing = v.phase === 'playing' && !g.snap.paused;
  const writing = playing && v.stage === 'write';
  const reviewing = playing && v.stage === 'review';
  const leave = useConfirmLeave(onLeave);
  const [msg, setMsg] = useState<string | null>(null);

  // my answers live here while I type, and go to the host a moment after each change
  const [answers, setAnswers] = useState<Answers>(() => v.answers[me] ?? {});
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(answers);
  useEffect(() => {
    const mine = v.answers[me] ?? {};
    setAnswers(mine);
    latest.current = mine;
    setMsg(null);
  }, [v.round]);
  useEffect(() => () => void (sendTimer.current && clearTimeout(sendTimer.current)), []);
  const flush = () => {
    if (sendTimer.current) clearTimeout(sendTimer.current);
    sendTimer.current = null;
    g.send({ type: 'write', answers: latest.current });
  };
  const onInput = (c: CatId, value: string) => {
    const next = { ...latest.current, [c]: value.slice(0, WORDS_RULES.maxLength) };
    latest.current = next;
    setAnswers(next);
    if (sendTimer.current) clearTimeout(sendTimer.current);
    // after «ستوب!» every letter counts: send almost at once
    sendTimer.current = setTimeout(flush, v.stopBy !== null ? 120 : 600);
  };

  // sounds and vibration for what just happened
  const prev = useRef<WordsView | null>(null);
  useEffect(() => {
    const events = wordsSoundEvents(prev.current, v);
    prev.current = v;
    if (soundOn) events.forEach((e) => playSound(e));
    if (hapticsOn) {
      if (events.includes('wStop')) void vibrate('wrong');
      else if (events.includes('roundWin')) void vibrate('win');
    }
  }, [v]);

  const reject = g.snap.reject;
  useEffect(() => {
    // a late «write» after writing ended needs no message
    if (!reject || reject.reason === 'stage') return;
    setMsg(t.wReasons[reject.reason as WordsRejectReason]);
    if (soundOn) playSound('reject');
  }, [reject?.id]);

  const secs = useSecondsLeft(v.deadline, g.hostNow);
  // spin only for a letter just dealt, not when coming back to a round in progress
  const fresh = writing && v.deadline - g.hostNow() > WORDS_RULES.writeMs - 3000;
  const shownLetter = useLetterSpin(v.letter, v.round, fresh);
  const spinning = shownLetter !== v.letter;
  // the last seconds of writing tick
  useEffect(() => {
    if (writing && secs > 0 && secs <= 5 && soundOn) playSound('tick');
  }, [secs, writing]);

  const ready = readyToStop(v.cats, v.letter, answers);
  const stop = () => {
    if (!ready) return setMsg(t.wStopHint);
    if (sendTimer.current) clearTimeout(sendTimer.current);
    sendTimer.current = null;
    g.send({ type: 'stop', answers: latest.current });
  };

  const clock: TurnClock | null = playing
    ? {
        deadline: v.deadline,
        total: v.stage === 'write' ? WORDS_RULES.writeMs : WORDS_RULES.reviewMs,
        now: g.hostNow,
      }
    : null;
  const results = v.phase === 'roundEnd' || v.phase === 'ended';

  let status: string | null = null;
  if (writing && v.stopBy !== null)
    status = v.stopBy === me ? t.wYouStopped : `${t.wStopped(v.names[opp])} ${t.wHurry}`;
  else if (reviewing)
    status = !v.done[me]
      ? t.wReviewHint(v.names[opp])
      : !v.done[opp]
        ? t.wReviewWait(v.names[opp])
        : null;

  return (
    <div class="screen game hand-screen w-screen">
      <TableTop
        onLeave={leave.ask}
        round={t.wLetterRound(num(Math.max(1, v.round)), num(v.rounds))}
        names={v.names}
        totals={v.totals}
        code={bot ? null : code}
      />

      <div class="w-head">
        <div class="w-opp">
          <div class="hand-seat">
            {g.reactions.shown[opp] && (
              <ReactionBubble key={g.reactions.shown[opp]!.id} reaction={g.reactions.shown[opp]!} />
            )}
            <Avatar
              name={v.names[opp]}
              seat={opp}
              robot={bot || !!g.snap.standIn}
              clock={null}
              small
            />
          </div>
          <span class={`name-chip p${opp}`}>{v.names[opp]}</span>
          {writing && (
            <span class="w-filled" aria-label={t.wFilled(num(v.filled[opp]), num(v.cats.length))}>
              {v.cats.map((c, i) => (
                <i key={c} class={i < v.filled[opp] ? 'on' : ''} />
              ))}
            </span>
          )}
        </div>
        <div
          class={`w-letter ${v.stopBy !== null && writing ? 'stopped' : ''} ${spinning ? 'spinning' : ''}`}
          aria-label={`${t.wLetterIs} ${showLetter(v.letter)}`}
          key={v.round}
        >
          <span class="w-letter-char">{showLetter(shownLetter)}</span>
          {playing && <span class={`w-secs latin ${secs <= 10 ? 'low' : ''}`}>{num(secs)}</span>}
        </div>
      </div>

      <RoomBanners
        paused={g.snap.paused}
        lost={g.snap.lost}
        host={me === 0}
        onNewMatch={g.newMatch}
        standInFor={g.snap.standIn ? v.names[opp] : null}
      />

      <div class="hand-status" aria-live="polite">
        {msg ? (
          <span class="hand-msg">{msg}</span>
        ) : status ? (
          <span class={v.stopBy !== null && v.stopBy !== me && writing ? 'w-hurry' : 'mine'}>
            {status}
          </span>
        ) : null}
      </div>

      {v.stage === 'write' || v.phase !== 'playing' ? (
        <div class="w-sheet" role="group" aria-label={t.wLetterIs}>
          {v.cats.map((c) => {
            const a = answers[c] ?? '';
            const check = a.trim() ? checkAnswer(c, v.letter, a.trim()) : undefined;
            return (
              <label key={c} class="w-row">
                <span class="w-cat">
                  <span aria-hidden="true">{t.wCatIcons[c]}</span>
                  {t.wCats[c]}
                </span>
                <span class="w-input">
                  <input
                    class="field"
                    value={a}
                    disabled={!writing}
                    maxLength={WORDS_RULES.maxLength}
                    placeholder={t.wPlaceholder(showLetter(v.letter))}
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck={false}
                    enterKeyHint="next"
                    onInput={(e) => onInput(c, (e.target as HTMLInputElement).value)}
                    onBlur={() => writing && flush()}
                  />
                  <AnswerMark check={check} />
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <div class="w-review" role="group" aria-label={t.wReviewTitle}>
          <div class="w-review-head">
            <span />
            <b>{t.wYou}</b>
            <b>{v.names[opp]}</b>
          </div>
          {v.cats.map((c) => {
            const check = v.checks[opp][c];
            // pressed: the player's own mark, else what the app suggests; a new word starts unmarked
            const j = v.judged[opp][c];
            const shown = !!check && check !== 'empty';
            const pick = j === 'no' ? false : j ? true : check === 'ask' ? null : suggested(check);
            const open = shown && !v.done[me];
            const mark = (ok: boolean) =>
              open && pick !== ok && g.send({ type: 'judge', cat: c, ok });
            return (
              <div key={c} class={`w-review-row ${check === 'ask' && !j ? 'asking' : ''}`}>
                <span class="w-cat">
                  <span aria-hidden="true">{t.wCatIcons[c]}</span>
                  {t.wCats[c]}
                </span>
                <span class="w-ans">
                  <span>{v.answers[me][c] || t.wEmpty}</span>
                  <ReviewMark check={v.checks[me][c]} judged={v.judged[me][c]} />
                </span>
                <span class="w-ans">
                  <span>{v.answers[opp][c] || t.wEmpty}</span>
                  {shown && (
                    <>
                      <span class="w-app" title={t.wAppSays}>
                        <AnswerMark check={check} />
                      </span>
                      <span class="w-judge">
                        <button
                          class={`w-yes ${pick === true ? 'on' : ''}`}
                          aria-pressed={pick === true}
                          disabled={!open}
                          aria-label={`${t.wAccept}: ${v.answers[opp][c]}`}
                          onClick={() => mark(true)}
                        >
                          ✓
                        </button>
                        <button
                          class={`w-no ${pick === false ? 'on' : ''}`}
                          aria-pressed={pick === false}
                          disabled={!open}
                          aria-label={`${t.wReject}: ${v.answers[opp][c]}`}
                          onClick={() => mark(false)}
                        >
                          ✗
                        </button>
                      </span>
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div class="hand-bar">
        <MySeat name={v.names[me]} seat={me} clock={clock} reaction={g.reactions.shown[me]} />
        <ReactionBar send={g.reactions.send} shown={g.reactions.shown} compact />
        <div class="u-actions">
          {writing && v.stopBy === null && (
            <button
              class={`btn hand-primary w-stop ${ready ? 'ready' : ''}`}
              aria-disabled={!ready}
              onClick={stop}
            >
              {t.wStop}
            </button>
          )}
          {reviewing && !v.done[me] && (
            <button class="btn hand-primary" onClick={() => g.send({ type: 'done' })}>
              {t.wDone}
            </button>
          )}
        </div>
      </div>

      {results && (
        <WordsResults
          view={v}
          room={bot ? null : code}
          onRematch={() => g.send({ type: 'rematch' })}
          onLeave={onLeave}
        />
      )}
      {leave.dialog}
    </div>
  );
}
