import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../../../game';
import {
  canPlay,
  colourOf,
  isWild,
  kindOf,
  matches,
  numberOf,
  U_COLOURS,
  U_RULES,
  type UCardId,
  type UColour,
  type URejectReason,
  type UView,
} from '../../../u';
import type { UGameView } from '../../../session/useBotU';
import { vibrate } from '../../haptics';
import { playSound } from '../../sound';
import { t } from '../../strings';
import { uSoundEvents } from '../../uSound';
import { HapticsContext, SoundContext, useDigits } from '../../view';
import { useConfirmLeave } from '../ConfirmLeave';
import { ReactionBar } from '../ReactionBar';
import type { TurnClock } from '../table/Avatar';
import { arrange, rowColumns, useHandStrip } from '../table/handStrip';
import { useCardMotion } from '../table/motion';
import { MySeat, OppSeat, RoomBanners, TableTop } from '../table/TableChrome';
import { COLOUR_GLYPH, UCard, UCardBack } from './UCard';
import { UResults } from './UResults';

const ORDER_KEY = 'maydan.uOrder.';
const KIND_ORDER = { number: 0, skip: 1, reverse: 2, draw2: 3, wild: 4, wild4: 5 } as const;
const rankKey = (c: UCardId) => (numberOf(c) ?? 10) * 10 + KIND_ORDER[kindOf(c)];
const byColour = (a: UCardId, b: UCardId) =>
  (colourOf(a) ?? 9) - (colourOf(b) ?? 9) || rankKey(a) - rankKey(b);
const byNumber = (a: UCardId, b: UCardId) =>
  rankKey(a) - rankKey(b) || (colourOf(a) ?? 9) - (colourOf(b) ?? 9);

/** Rows for the hand: one row up to 10 cards, then two, then three overlapping rows. */
export function handRows(hand: UCardId[]): UCardId[][] {
  const n = hand.length <= 10 ? 1 : hand.length <= 20 ? 2 : 3;
  const size = Math.ceil(hand.length / n);
  return Array.from({ length: n }, (_, i) => hand.slice(i * size, (i + 1) * size)).filter(
    (r) => r.length,
  );
}

export function UTable({
  g,
  code,
  onLeave,
  bot = false,
}: {
  g: UGameView;
  code: string;
  onLeave: () => void;
  bot?: boolean;
}) {
  const v = g.view as UView;
  const { num } = useDigits();
  const soundOn = useContext(SoundContext);
  const hapticsOn = useContext(HapticsContext);
  const me = v.seat;
  const opp: Seat = me === 0 ? 1 : 0;
  const playing = v.phase === 'playing';
  const myTurn = playing && v.turn === me && !g.snap.paused;
  const top = v.discardTop;

  const [msg, setMsg] = useState<string | null>(null);
  const [wildCard, setWildCard] = useState<UCardId | null>(null);
  const [sortMode, setSortMode] = useState<'colour' | 'number'>('colour');
  const leave = useConfirmLeave(onLeave);

  useEffect(() => {
    setWildCard(null);
    setMsg(null);
  }, [v.turn, v.round, v.phase]);

  // sounds and vibration for what just happened
  const prev = useRef<UView | null>(null);
  useEffect(() => {
    const events = uSoundEvents(prev.current, v);
    prev.current = v;
    if (soundOn) events.forEach((e) => playSound(e));
    if (hapticsOn) {
      if (events.includes('uHit')) void vibrate('wrong');
      else if (events.includes('roundWin')) void vibrate('win');
      else if (events.includes('turn')) void vibrate('correct');
    }
  }, [v]);

  const fail = (reason: URejectReason) => {
    setMsg(t.uReasons[reason]);
    if (soundOn) playSound('reject');
  };
  const reject = g.snap.reject;
  useEffect(() => {
    if (reject) fail(reject.reason);
  }, [reject?.id]);

  const strip = useHandStrip({
    storageKey: ORDER_KEY + code,
    held: v.hand,
    all: () => v.hand,
    shown: () => hand,
    remember: (id, rect) => remember(id, rect),
    onDrop: () => soundOn && playSound('cardPlace'),
  });
  const hand = useMemo(() => arrange(strip.order, v.hand), [strip.order, v.hand]);

  // the cards that can be played now, with the same check as the rules
  const playable = useMemo(() => {
    const s = new Set<UCardId>();
    if (!myTurn || v.needColour || top === null) return s;
    const pool = v.hasDrawn ? (v.drawn !== null ? [v.drawn] : []) : v.hand;
    for (const c of pool) if (canPlay(c, v.hand, top, v.colour)) s.add(c);
    return s;
  }, [myTurn, v.needColour, v.hasDrawn, v.drawn, v.hand, top, v.colour]);

  // where a card that just appeared comes from
  const root = useRef<HTMLDivElement>(null);
  const inHand = new Set(v.hand);
  const { remember } = useCardMotion(
    root,
    (id, first) => {
      if (inHand.has(id)) return '[data-pile="stock"]';
      if (first) return null;
      const e = v.event;
      if (id === top && e?.kind === 'play' && e.seat === opp) return '[data-pile="opp"] .pcard';
      return null;
    },
    [v, hand],
  );

  const why = (c: UCardId): URejectReason | null => {
    if (!myTurn) return 'not_your_turn';
    if (v.needColour) return 'choose_colour';
    if (v.hasDrawn && c !== v.drawn) return 'only_drawn';
    if (top === null || !matches(c, top, v.colour)) return 'no_match';
    if (!canPlay(c, v.hand, top, v.colour)) return 'wild4_has_colour';
    return null;
  };
  const play = (c: UCardId) => {
    const r = why(c);
    if (r) return fail(r);
    setMsg(null);
    if (isWild(c)) return setWildCard(c);
    g.send({ type: 'play', card: c });
  };
  const onCardTap = (c: UCardId) => {
    if (strip.tap(c)) play(c);
  };
  const onColour = (colour: UColour) => {
    if (wildCard !== null) g.send({ type: 'play', card: wildCard, colour });
    else g.send({ type: 'colour', colour });
    setWildCard(null);
  };
  const onStock = () => {
    if (!myTurn || v.hasDrawn || v.needColour) return;
    setMsg(null);
    g.send({ type: 'draw' });
  };
  const sortHand = () => {
    const mode = sortMode === 'colour' ? 'number' : 'colour';
    setSortMode(mode);
    strip.setOrder([...hand].sort(mode === 'colour' ? byColour : byNumber));
  };

  const canCatch = playing && v.catchable === opp;
  const canCall = myTurn && !v.needColour && v.hand.length === 2 && !v.called[me];
  const sheet = myTurn && (wildCard !== null || v.needColour);
  const drawnFits = myTurn && v.hasDrawn && v.drawn !== null && playable.has(v.drawn);

  const clock: TurnClock | null = playing
    ? { deadline: v.deadline, total: U_RULES.turnMs, now: g.hostNow }
    : null;
  const results = v.phase === 'roundEnd' || v.phase === 'ended';
  const rows = handRows(hand);
  const oneLeft = (s: Seat) => (s === me ? v.hand.length : v.opponentCount) === 1 && v.called[s];

  let hint: string | null = null;
  if (playing) {
    if (v.turn !== me) hint = t.handTheirTurn(v.names[opp]);
    else if (v.needColour) hint = t.uHintColour;
    else if (drawnFits) hint = t.uHintDrawn;
    else hint = t.uHintPlay;
  }

  return (
    <div class="screen game hand-screen u-screen" ref={root}>
      <TableTop
        onLeave={leave.ask}
        round={
          v.rounds
            ? t.handRound(num(Math.max(1, v.round)), num(v.rounds))
            : `${t.handRoundCol} ${num(Math.max(1, v.round))}، ${t.uRoundOf(num(U_RULES.target))}`
        }
        names={v.names}
        totals={v.totals}
        code={bot ? null : code}
      />

      <OppSeat
        name={v.names[opp]}
        seat={opp}
        count={v.opponentCount}
        robot={bot || !!g.snap.standIn}
        clock={v.turn === opp ? clock : null}
        reaction={g.reactions.shown[opp]}
        back={<UCardBack small />}
        extra={oneLeft(opp) && <small class="u-called"> · {t.uCalled}</small>}
      />

      <RoomBanners
        paused={g.snap.paused}
        lost={g.snap.lost}
        host={me === 0}
        onNewMatch={g.newMatch}
        standInFor={g.snap.standIn ? v.names[opp] : null}
      />

      <section class="felt u-felt" aria-label={t.handTable}>
        <div class="felt-piles">
          <button
            class={`pile ${myTurn && !v.hasDrawn && !v.needColour && !playable.size ? 'hint' : ''}`}
            data-pile="stock"
            onClick={onStock}
            disabled={!myTurn || v.hasDrawn || v.needColour}
            aria-label={`${t.uDraw} · ${t.handStock}: ${num(v.stockCount)}`}
          >
            <UCardBack />
            <span class="pile-count">{num(v.stockCount)}</span>
          </button>
          <div class={`u-discard k${v.colour}`} data-pile="discard">
            {top !== null ? <UCard key={top} id={top} /> : <span class="pcard empty" />}
          </div>
        </div>
        <div class={`u-colour k${v.colour}`} aria-live="polite">
          <span aria-hidden="true">{COLOUR_GLYPH[v.colour]}</span>{' '}
          {t.uColourNow(t.uColours[v.colour])}
        </div>
      </section>

      <div class="hand-status" aria-live="polite">
        {msg ? (
          <span class="hand-msg">{msg}</span>
        ) : hint ? (
          <span class={myTurn ? 'mine' : ''}>{hint}</span>
        ) : null}
      </div>

      <div
        class={`hand-cards u-cards ${rows.length === 3 ? 'many' : ''}`}
        dir="ltr"
        role="group"
        aria-label={t.handYourHand}
        ref={strip.box}
        {...strip.handlers}
      >
        {rows.map((r, i) => (
          <div key={i} class="hand-row" style={{ gridTemplateColumns: rowColumns(r.length) }}>
            {r.map((c) => (
              <UCard
                key={c}
                id={c}
                playable={playable.has(c)}
                dim={myTurn && !v.needColour && !playable.has(c)}
                onClick={() => onCardTap(c)}
              />
            ))}
          </div>
        ))}
      </div>

      <div class="hand-bar">
        <MySeat
          name={v.names[me]}
          seat={me}
          clock={myTurn ? clock : null}
          reaction={g.reactions.shown[me]}
        />
        <ReactionBar send={g.reactions.send} shown={g.reactions.shown} compact />
        <div class="hand-tools">
          <button
            class="hand-icon-btn hand-sort-btn"
            onClick={sortHand}
            aria-label={sortMode === 'colour' ? t.uSortNumber : t.uSortColour}
          >
            <span aria-hidden="true">⇅</span>
            <small>{sortMode === 'colour' ? t.uSortByNumber : t.uSortByColour}</small>
          </button>
        </div>
        <div class="u-actions">
          {canCatch && (
            <button class="btn hand-primary u-catch" onClick={() => g.send({ type: 'catch' })}>
              {t.uCatch}
            </button>
          )}
          {canCall && (
            <button class="btn hand-primary u-call" onClick={() => g.send({ type: 'call' })}>
              {t.uCall}
            </button>
          )}
          {drawnFits && !canCall && (
            <>
              <button class="btn hand-primary" onClick={() => play(v.drawn!)}>
                {t.uPlayIt}
              </button>
              <button class="btn secondary u-keep" onClick={() => g.send({ type: 'pass' })}>
                {t.uKeep}
              </button>
            </>
          )}
          {myTurn && !v.hasDrawn && !v.needColour && !canCatch && !canCall && (
            <button class="btn hand-primary" onClick={onStock}>
              {t.uDraw}
            </button>
          )}
        </div>
      </div>

      {sheet && (
        <div class="overlay u-sheet" role="dialog" aria-label={t.uChooseColour}>
          <div class="u-sheet-card">
            <h2>{t.uChooseColour}</h2>
            <div class="u-sheet-grid">
              {U_COLOURS.map((c) => (
                <button key={c} class={`u-swatch k${c}`} onClick={() => onColour(c)}>
                  <span aria-hidden="true">{COLOUR_GLYPH[c]}</span>
                  {t.uColours[c]}
                </button>
              ))}
            </div>
            {wildCard !== null && !v.needColour && (
              <button class="btn secondary" onClick={() => setWildCard(null)}>
                {t.uCancel}
              </button>
            )}
          </div>
        </div>
      )}

      {results && (
        <UResults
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
