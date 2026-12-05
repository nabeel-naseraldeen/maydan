import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../../../game';
import {
  emptyStage,
  HAND_RULES,
  isJoker,
  preview,
  rankOf,
  stageIsEmpty,
  stageMeld,
  stageOnto,
  suitOf,
  toPlay,
  type CardId,
  type HandView,
  type RejectReason,
  type Stage,
  type StageTarget,
} from '../../../hand';
import type { HandGameView } from '../../../session/useHand';
import { handSoundEvents } from '../../handSound';
import { vibrate } from '../../haptics';
import { playSound } from '../../sound';
import { t } from '../../strings';
import { HapticsContext, SoundContext, useDigits } from '../../view';
import { ReactionBar, ReactionBubble } from '../ReactionBar';
import { Avatar } from './Avatar';
import { Card, CardBack, Points } from './Card';
import { HandResults } from './HandResults';
import { useCardMotion } from './motion';

const ORDER_KEY = 'maydan.handOrder.';

function loadOrder(code: string): CardId[] {
  try {
    const v = JSON.parse(localStorage.getItem(ORDER_KEY + code) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : [];
  } catch {
    return [];
  }
}

/** Keep the player's own order for cards still held; new cards go at the end. */
function arrange(order: CardId[], hand: CardId[]): CardId[] {
  const held = new Set(hand);
  const out = order.filter((c) => held.has(c));
  for (const c of hand) if (!out.includes(c)) out.push(c);
  return out;
}

const bySuit = (a: CardId, b: CardId) =>
  (isJoker(a) ? 9 : suitOf(a)) - (isJoker(b) ? 9 : suitOf(b)) || rankOf(a) - rankOf(b);
const byRank = (a: CardId, b: CardId) =>
  (isJoker(a) ? 99 : rankOf(a)) - (isJoker(b) ? 99 : rankOf(b)) || suitOf(a) - suitOf(b);

function useClock(deadline: number, hostNow: () => number): number {
  const [left, setLeft] = useState(() => Math.max(0, deadline - hostNow()));
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, deadline - hostNow()));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [deadline]);
  return left;
}

/** One overlapped row of the hand; columns are narrower than a card so it always fits. */
function HandRow({
  cards,
  sel,
  onToggle,
}: {
  cards: CardId[];
  sel: CardId[];
  onToggle: (c: CardId) => void;
}) {
  return (
    <div
      class="hand-row"
      style={{
        gridTemplateColumns:
          cards.length > 1
            ? `repeat(${cards.length - 1}, minmax(0, var(--cw))) var(--cw)`
            : 'var(--cw)',
      }}
    >
      {cards.map((c) => (
        <Card key={c} id={c} selected={sel.includes(c)} onClick={() => onToggle(c)} />
      ))}
    </div>
  );
}

export function HandTable({
  g,
  code,
  onLeave,
  bot = false,
}: {
  g: HandGameView;
  code: string;
  onLeave: () => void;
  /** Playing the computer: its avatar is the robot. */
  bot?: boolean;
}) {
  const v = g.view as HandView;
  const { num } = useDigits();
  const soundOn = useContext(SoundContext);
  const hapticsOn = useContext(HapticsContext);
  const me = v.seat;
  const opp: Seat = me === 0 ? 1 : 0;
  const playing = v.phase === 'playing';
  const myTurn = playing && v.turn === me && !g.snap.paused;
  const canPlay = myTurn && v.drawn;

  const [sel, setSel] = useState<CardId[]>([]);
  const [stage, setStage] = useState<Stage>(emptyStage);
  const [order, setOrder] = useState<CardId[]>(() => loadOrder(code));
  const [msg, setMsg] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<'suit' | 'rank'>('suit');

  // a new turn or round starts clean
  useEffect(() => {
    setStage(emptyStage());
    setSel([]);
  }, [v.turn, v.round, v.phase]);

  // sounds and vibration for what just happened
  const prev = useRef<HandView | null>(null);
  useEffect(() => {
    const events = handSoundEvents(prev.current, v);
    prev.current = v;
    if (soundOn) events.forEach((e) => playSound(e));
    if (hapticsOn) {
      if (events.includes('handWin')) void vibrate('golden');
      else if (events.includes('roundWin')) void vibrate('win');
      else if (events.includes('turn')) void vibrate('correct');
    }
  }, [v]);

  const reject = g.snap.reject;
  useEffect(() => {
    if (!reject) return;
    setMsg(t.handReasons[reject.reason]);
    if (soundOn) playSound('reject');
  }, [reject?.id]);
  const fail = (reason: RejectReason) => {
    setMsg(t.handReasons[reason]);
    if (soundOn) playSound('reject');
  };

  const pv = useMemo(() => preview(v.table, stage), [v.table, stage]);
  const hand = useMemo(() => {
    const all = arrange(order, [...v.hand, ...(pv?.freed ?? [])]);
    return all.filter((c) => !pv?.used.has(c));
  }, [order, v.hand, pv]);
  useEffect(() => {
    try {
      localStorage.setItem(ORDER_KEY + code, JSON.stringify(arrange(order, v.hand)));
    } catch {
      // order is a convenience
    }
  }, [order, v.hand]);

  // where a card that just appeared comes from
  const root = useRef<HTMLDivElement>(null);
  const lastTop = useRef<CardId | null>(null);
  const inHand = new Set(v.hand);
  const takenFrom = lastTop.current;
  useCardMotion(root, (id, first) => {
    if (inHand.has(id)) {
      return id === takenFrom && !first ? '[data-pile="discard"]' : '[data-pile="stock"]';
    }
    if (first) return null;
    const e = v.event;
    // the opponent took the discard: the card under it is simply revealed
    if (id === v.discardTop && e?.kind === 'draw' && e.from === 'discard') return null;
    return '[data-pile="opp"] .pcard';
  });
  useEffect(() => {
    lastTop.current = v.discardTop;
  }, [v.discardTop]);

  const toggle = (c: CardId) => {
    setMsg(null);
    setSel((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  };
  const sortHand = () => {
    const mode = sortMode === 'suit' ? 'rank' : 'suit';
    setSortMode(mode);
    setOrder([...arrange(order, v.hand)].sort(mode === 'suit' ? bySuit : byRank));
  };
  const move = (dir: -1 | 1) => {
    if (sel.length !== 1) return;
    const cur = arrange(order, [...v.hand, ...(pv?.freed ?? [])]);
    const i = cur.indexOf(sel[0]);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= cur.length) return;
    [cur[i], cur[j]] = [cur[j], cur[i]];
    setOrder(cur);
  };

  const staged = (r: Stage) => {
    setStage(r);
    setSel([]);
    setMsg(null);
    if (soundOn) playSound('cardPlace');
  };
  const onMeld = () => {
    const r = stageMeld(v.table, stage, sel);
    if (typeof r === 'string') return fail(r);
    staged(r);
  };
  const onto = (target: StageTarget) => {
    if (!canPlay || !sel.length) return;
    const r = stageOnto(v.table, stage, target, sel, v.opened[me]);
    if (typeof r === 'string') return fail(r);
    staged(r);
  };
  const onUndo = () => {
    setMsg(null);
    if (!stageIsEmpty(stage)) {
      setStage(emptyStage());
      setSel([]);
    } else if (v.taken !== null) g.send({ type: 'undoTake' });
  };
  const onDiscard = () => {
    if (hand.length === 0) return g.send({ type: 'endTurn', ...toPlay(stage, null) });
    if (sel.length !== 1) return fail('must_discard');
    g.send({ type: 'endTurn', ...toPlay(stage, sel[0]) });
  };
  const onStock = () => {
    if (myTurn && !v.drawn) g.send({ type: 'draw', from: 'stock' });
  };
  const onDiscardPile = () => {
    if (!myTurn) return;
    if (!v.drawn) {
      if (v.discardTop !== null) g.send({ type: 'draw', from: 'discard' });
    } else if (sel.length === 1) onDiscard();
  };

  // the one main button changes with what the player can do now
  let primary: { label: string; run: () => void; disabled?: boolean } | null = null;
  if (myTurn && !v.drawn) primary = { label: t.handDraw, run: onStock };
  else if (canPlay && hand.length === 0) primary = { label: t.handFinish, run: onDiscard };
  else if (canPlay && sel.length >= 3) primary = { label: t.handMeld, run: onMeld };
  else if (canPlay && sel.length === 1) primary = { label: t.handDiscard, run: onDiscard };
  else if (canPlay) primary = { label: t.handDiscard, run: onDiscard, disabled: true };

  const leftMs = useClock(v.deadline, g.hostNow);
  const pct = playing ? Math.max(0, Math.min(1, leftMs / HAND_RULES.turnMs)) : 0;
  const secs = Math.ceil(leftMs / 1000);
  const needOpen = !v.opened[me];
  const freshPoints = pv?.points ?? 0;
  const results = v.phase === 'roundEnd' || v.phase === 'ended';
  const half = Math.ceil(hand.length / 2);
  const rows = hand.length > 8 ? [hand.slice(0, half), hand.slice(half)] : [hand];
  const fan = Math.min(v.opponentCount, 15);
  const tableMelds = pv?.table ?? v.table;

  return (
    <div class="screen game hand-screen" ref={root}>
      <div class="hand-top">
        <button class="hand-icon-btn" onClick={onLeave} aria-label={t.leave}>
          ✕
        </button>
        <div class="hand-score" aria-label={t.handTotal}>
          <span class="hand-score-round">
            {t.handRound(num(Math.max(1, v.round)), num(HAND_RULES.rounds))}
          </span>
          {([0, 1] as Seat[]).map((s) => (
            <span key={s} class="hand-score-row">
              <span class={`p-dot p${s}`} />
              <span class="hand-score-name">{v.names[s]}</span>
              <b>
                <Points n={v.totals[s]} />
              </b>
            </span>
          ))}
        </div>
        {!bot && <span class="latin muted hand-code">{code}</span>}
      </div>

      <div class="hand-opp">
        <div class="hand-fan" data-pile="opp" aria-label={t.handCards(num(v.opponentCount))}>
          {Array.from({ length: fan }, (_, i) => (
            <span
              key={i}
              class="fan-card"
              style={{ transform: `rotate(${(i - (fan - 1) / 2) * 6}deg)` }}
            >
              <CardBack small />
            </span>
          ))}
          <span class="fan-count">{num(v.opponentCount)}</span>
        </div>
        <div class="hand-seat">
          {g.reactions.shown[opp] && (
            <ReactionBubble key={g.reactions.shown[opp]!.id} reaction={g.reactions.shown[opp]!} />
          )}
          <Avatar
            name={v.names[opp]}
            seat={opp}
            robot={bot}
            ring={playing && v.turn === opp ? pct : null}
          />
          <span class={`name-chip p${opp}`}>
            {v.names[opp]}
            {v.opened[opp] && <small> · {t.handOpened}</small>}
          </span>
        </div>
      </div>

      {g.snap.paused && <div class="banner warn">{t.paused}</div>}
      {g.snap.lost && (
        <div class="banner error" role="alert">
          {t.handLost}{' '}
          {me === 0 ? (
            <button class="btn small" onClick={g.newMatch}>
              {t.handNewMatch}
            </button>
          ) : (
            t.handWaitNew
          )}
        </div>
      )}

      <section class="felt" aria-label={t.handTable}>
        <div class={`felt-melds ${canPlay && sel.length ? 'can-drop' : ''}`}>
          {!tableMelds.length && !pv?.fresh.length && <p class="felt-empty">{t.handEmptyTable}</p>}
          {tableMelds.map((m) => (
            <button
              key={m.id}
              class={`meld p${m.owner}`}
              disabled={!canPlay || !sel.length}
              onClick={() => onto({ kind: 'table', id: m.id })}
            >
              {m.cards.map((c) => (
                <Card key={c.id} id={c.id} as={c.as} small />
              ))}
            </button>
          ))}
          {pv?.fresh.map((m, i) => (
            <button
              key={`f${i}`}
              class={`meld p${me} fresh`}
              disabled={!canPlay || !sel.length}
              onClick={() => onto({ kind: 'fresh', index: i })}
            >
              <small class="meld-tag">{t.handNew}</small>
              {m.cards.map((c) => (
                <Card key={c.id} id={c.id} as={c.as} small />
              ))}
            </button>
          ))}
        </div>
        <div class="felt-piles">
          <button
            class={`pile ${myTurn && !v.drawn ? 'hint' : ''}`}
            data-pile="stock"
            onClick={onStock}
            disabled={!myTurn || v.drawn}
            aria-label={`${t.handDraw} · ${t.handStock}: ${num(v.stockCount)}`}
          >
            <CardBack />
            <span class="pile-count">{num(v.stockCount)}</span>
          </button>
          <span class="pile-arrows" aria-hidden="true">
            ‹‹
          </span>
          <button
            class={`pile ${myTurn && v.drawn && sel.length === 1 ? 'hint' : ''}`}
            data-pile="discard"
            onClick={onDiscardPile}
            disabled={
              !myTurn || (!v.drawn && v.discardTop === null) || (v.drawn && sel.length !== 1)
            }
            aria-label={v.drawn ? t.handDiscard : `${t.handTake} · ${t.handDiscardPile}`}
          >
            {v.discardTop !== null ? (
              <Card key={v.discardTop} id={v.discardTop} />
            ) : (
              <span class="pcard empty" />
            )}
          </button>
        </div>
      </section>

      <div class="hand-status" aria-live="polite">
        {msg ? (
          <span class="hand-msg">{msg}</span>
        ) : playing ? (
          <span class={myTurn ? 'mine' : ''}>
            {v.turn === me
              ? v.drawn
                ? t.handHintPlay
                : t.handHintDraw
              : t.handTheirTurn(v.names[opp])}
          </span>
        ) : null}
      </div>

      <div class="hand-cards" dir="ltr" role="group" aria-label={t.handYourHand}>
        {rows.map((r, i) => (
          <HandRow key={i} cards={r} sel={sel} onToggle={toggle} />
        ))}
      </div>

      <div class="hand-bar">
        <div class="hand-seat mine">
          {g.reactions.shown[me] && (
            <ReactionBubble key={g.reactions.shown[me]!.id} reaction={g.reactions.shown[me]!} />
          )}
          <Avatar name={v.names[me]} seat={me} ring={myTurn ? pct : null} small />
          {myTurn && <span class={`hand-secs latin ${secs <= 10 ? 'low' : ''}`}>{num(secs)}</span>}
        </div>
        <ReactionBar send={g.reactions.send} shown={g.reactions.shown} compact />
        <div
          class={`hand-sum ${needOpen && freshPoints >= HAND_RULES.openPoints ? 'good' : ''}`}
          aria-label={t.handOpening(num(freshPoints), num(HAND_RULES.openPoints))}
        >
          <small>{needOpen ? t.handSum : t.handOpened}</small>
          <b>
            {needOpen ? (
              <bdi dir="ltr">
                {num(freshPoints)}/{num(HAND_RULES.openPoints)}
              </bdi>
            ) : (
              '✓'
            )}
          </b>
        </div>
        <div class="hand-tools">
          {sel.length === 1 && (
            <>
              <button class="hand-icon-btn" onClick={() => move(-1)} aria-label={t.handMoveLeft}>
                ◀
              </button>
              <button class="hand-icon-btn" onClick={() => move(1)} aria-label={t.handMoveRight}>
                ▶
              </button>
            </>
          )}
          <button
            class="hand-icon-btn"
            onClick={sortHand}
            aria-label={sortMode === 'suit' ? t.handSortRank : t.handSortSuit}
          >
            {sortMode === 'suit' ? '٧٨' : '♠♥'}
          </button>
          {myTurn && (!stageIsEmpty(stage) || v.taken !== null) && (
            <button class="hand-icon-btn" onClick={onUndo} aria-label={t.handUndo}>
              ↶
            </button>
          )}
        </div>
        {primary && (
          <button class="btn hand-primary" disabled={primary.disabled} onClick={primary.run}>
            {primary.label}
          </button>
        )}
      </div>

      {results && (
        <HandResults view={v} onRematch={() => g.send({ type: 'rematch' })} onLeave={onLeave} />
      )}
    </div>
  );
}
