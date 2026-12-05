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
  type MeldCard,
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
import { Card, CardBack, Points } from './Card';
import { HandResults } from './HandResults';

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
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [deadline]);
  return Math.ceil(left / 1000);
}

export function HandTable({
  g,
  code,
  onLeave,
}: {
  g: HandGameView;
  code: string;
  onLeave: () => void;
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
  const [picking, setPicking] = useState(false);

  // a new turn or round starts clean
  useEffect(() => {
    setStage(emptyStage());
    setSel([]);
    setPicking(false);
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

  const toggle = (c: CardId) => {
    setMsg(null);
    setSel((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  };
  const sortBy = (cmp: (a: CardId, b: CardId) => number) =>
    setOrder([...arrange(order, v.hand)].sort(cmp));
  const move = (dir: -1 | 1) => {
    if (sel.length !== 1) return;
    const cur = arrange(order, [...v.hand, ...(pv?.freed ?? [])]);
    const i = cur.indexOf(sel[0]);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= cur.length) return;
    [cur[i], cur[j]] = [cur[j], cur[i]];
    setOrder(cur);
  };

  const onMeld = () => {
    const r = stageMeld(v.table, stage, sel);
    if (typeof r === 'string') return fail(r);
    setStage(r);
    setSel([]);
    setMsg(null);
  };
  const onto = (target: StageTarget) => {
    if (!canPlay || !sel.length) return;
    const r = stageOnto(v.table, stage, target, sel, v.opened[me]);
    if (typeof r === 'string') return fail(r);
    setStage(r);
    setSel([]);
    setPicking(false);
    setMsg(null);
  };
  const onUndo = () => {
    setMsg(null);
    setPicking(false);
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

  const secs = useClock(v.deadline, g.hostNow);
  const needOpen = !v.opened[me];
  const freshPoints = pv?.points ?? 0;
  const results = v.phase === 'roundEnd' || v.phase === 'ended';
  const meldCards = (cards: MeldCard[]) =>
    cards.map((c) => <Card key={c.id} id={c.id} as={c.as} small />);

  return (
    <div class="screen game hand-screen">
      <div class="row spread game-top">
        <button class="btn secondary small" onClick={onLeave}>
          {t.leave}
        </button>
        <span class="hand-round">
          {t.handRound(num(Math.max(1, v.round)), num(HAND_RULES.rounds))}
        </span>
        <span class="latin muted">{code}</span>
      </div>

      <div class={`hand-player p${opp} ${v.turn === opp && playing ? 'on-turn' : ''}`}>
        {g.reactions.shown[opp] && (
          <ReactionBubble key={g.reactions.shown[opp]!.id} reaction={g.reactions.shown[opp]!} />
        )}
        <span class="name">
          <span class="dot" />
          {v.names[opp]}
          {v.opened[opp] && <small class="hand-opened"> · {t.handOpened}</small>}
        </span>
        <span class="hand-count">
          <CardBack small /> {t.handCards(num(v.opponentCount))}
        </span>
        <b class="hand-total">
          <Points n={v.totals[opp]} />
        </b>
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

      <section class={`hand-table ${picking ? 'picking' : ''}`} aria-label={t.handTable}>
        {!v.table.length && !pv?.fresh.length && <p class="muted">{t.handEmptyTable}</p>}
        {(pv?.table ?? v.table).map((m) => (
          <button
            key={m.id}
            class={`meld p${m.owner}`}
            disabled={!canPlay || !sel.length}
            onClick={() => onto({ kind: 'table', id: m.id })}
          >
            {meldCards(m.cards)}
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
            {meldCards(m.cards)}
          </button>
        ))}
      </section>

      <div class="hand-middle">
        <div class="pile" aria-label={`${t.handStock}: ${num(v.stockCount)}`}>
          <CardBack />
          <small>{num(v.stockCount)}</small>
        </div>
        <div class="pile" aria-label={t.handDiscardPile}>
          {v.discardTop !== null ? <Card id={v.discardTop} /> : <span class="pcard empty" />}
          <small>{t.handDiscardPile}</small>
        </div>
        <div class={`hand-turn ${myTurn ? 'mine' : ''}`} role="status">
          <b>{playing ? (v.turn === me ? t.handYourTurn : t.handTheirTurn(v.names[opp])) : ''}</b>
          {playing && <span class={`latin ${secs <= 10 ? 'low' : ''}`}>{num(secs)}</span>}
        </div>
      </div>

      <div class="hand-status" aria-live="polite">
        {msg ? (
          <span class="hand-msg">{msg}</span>
        ) : picking ? (
          <span>{t.handPickMeld}</span>
        ) : needOpen && myTurn ? (
          <span class={freshPoints >= HAND_RULES.openPoints ? 'good' : ''}>
            {t.handOpening(num(freshPoints), num(HAND_RULES.openPoints))}
          </span>
        ) : null}
      </div>

      <div class={`hand-player mine p${me} ${myTurn ? 'on-turn' : ''}`}>
        {g.reactions.shown[me] && (
          <ReactionBubble key={g.reactions.shown[me]!.id} reaction={g.reactions.shown[me]!} />
        )}
        <span class="name">
          <span class="dot" />
          {v.names[me]} (أنت)
          {v.opened[me] && <small class="hand-opened"> · {t.handOpened}</small>}
        </span>
        <span class="hand-sort">
          {sel.length === 1 && (
            <>
              <button class="icon-btn" onClick={() => move(-1)} aria-label={t.handMoveLeft}>
                ◀
              </button>
              <button class="icon-btn" onClick={() => move(1)} aria-label={t.handMoveRight}>
                ▶
              </button>
            </>
          )}
          <button class="icon-btn" onClick={() => sortBy(bySuit)} aria-label={t.handSortSuit}>
            ♠♥
          </button>
          <button class="icon-btn" onClick={() => sortBy(byRank)} aria-label={t.handSortRank}>
            ٧٨
          </button>
        </span>
        <b class="hand-total">
          <Points n={v.totals[me]} />
        </b>
      </div>

      <div
        class="hand-strip"
        dir="ltr"
        role="group"
        aria-label={t.handYourHand}
        style={{
          gridTemplateColumns:
            hand.length > 1
              ? `repeat(${hand.length - 1}, minmax(0, var(--cw))) var(--cw)`
              : 'var(--cw)',
        }}
      >
        {hand.map((c) => (
          <Card key={c} id={c} selected={sel.includes(c)} onClick={() => toggle(c)} />
        ))}
      </div>

      <div class="hand-actions">
        <button
          class="btn small"
          disabled={!myTurn || v.drawn}
          onClick={() => g.send({ type: 'draw', from: 'stock' })}
        >
          {t.handDraw}
        </button>
        <button
          class="btn small secondary"
          disabled={!myTurn || v.drawn || v.discardTop === null}
          onClick={() => g.send({ type: 'draw', from: 'discard' })}
        >
          {t.handTake}
        </button>
        <button class="btn small secondary" disabled={!canPlay || sel.length < 3} onClick={onMeld}>
          {t.handMeld}
        </button>
        <button
          class="btn small secondary"
          disabled={!canPlay || !sel.length || (needOpen && !pv?.fresh.length)}
          aria-pressed={picking}
          onClick={() => setPicking((p) => !p)}
        >
          {t.handLayoff}
        </button>
        <button
          class="btn small"
          disabled={!canPlay || (hand.length > 0 && sel.length !== 1)}
          onClick={onDiscard}
        >
          {hand.length === 0 ? t.handFinish : t.handDiscard}
        </button>
        <button
          class="btn small secondary"
          disabled={!myTurn || (stageIsEmpty(stage) && v.taken === null)}
          onClick={onUndo}
        >
          {t.handUndo}
        </button>
      </div>

      <ReactionBar send={g.reactions.send} shown={g.reactions.shown} />

      {results && (
        <HandResults view={v} onRematch={() => g.send({ type: 'rematch' })} onLeave={onLeave} />
      )}
    </div>
  );
}
