import { useContext, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Seat } from '../../../game';
import {
  bestPlan,
  canUseDiscard,
  emptyStage,
  HAND_RULES,
  isJoker,
  preview,
  rankOf,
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
import { useConfirmLeave } from '../ConfirmLeave';
import { ReactionBar } from '../ReactionBar';
import type { TurnClock } from '../table/Avatar';
import { arrange, rowColumns, useHandStrip } from '../table/handStrip';
import { useCardMotion } from '../table/motion';
import { MySeat, OppSeat, RoomBanners, TableTop } from '../table/TableChrome';
import { Card, CardBack } from './Card';
import { HandResults } from './HandResults';

const ORDER_KEY = 'maydan.handOrder.';

const bySuit = (a: CardId, b: CardId) =>
  (isJoker(a) ? 9 : suitOf(a)) - (isJoker(b) ? 9 : suitOf(b)) || rankOf(a) - rankOf(b);
const byRank = (a: CardId, b: CardId) =>
  (isJoker(a) ? 99 : rankOf(a)) - (isJoker(b) ? 99 : rankOf(b)) || suitOf(a) - suitOf(b);

/** One overlapped row of the hand; columns are narrower than a card so it always fits. */
function HandRow({
  cards,
  sel,
  hints,
  onToggle,
}: {
  cards: CardId[];
  sel: CardId[];
  hints: Map<CardId, number>;
  onToggle: (c: CardId) => void;
}) {
  return (
    <div
      class="hand-row"
      style={{
        gridTemplateColumns: rowColumns(cards.length),
      }}
    >
      {cards.map((c) => (
        <Card
          key={c}
          id={c}
          selected={sel.includes(c)}
          hint={hints.get(c)}
          onClick={() => onToggle(c)}
        />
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
  const [msg, setMsg] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<'suit' | 'rank'>('suit');
  const leave = useConfirmLeave(onLeave);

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
    // a refused turn starts its plan again (nothing can be taken back once played)
    setStage(emptyStage());
    setSel([]);
    setMsg(t.handReasons[reject.reason]);
    if (soundOn) playSound('reject');
  }, [reject?.id]);
  const fail = (reason: RejectReason) => {
    setMsg(t.handReasons[reason]);
    if (soundOn) playSound('reject');
  };

  const pv = useMemo(() => preview(v.table, stage), [v.table, stage]);
  const strip = useHandStrip({
    storageKey: ORDER_KEY + code,
    held: v.hand,
    all: () => [...v.hand, ...(pv?.freed ?? [])],
    shown: () => hand,
    remember: (id, rect) => remember(id, rect),
    onDrop: () => soundOn && playSound('cardPlace'),
  });
  const order = strip.order;
  const hand = useMemo(() => {
    const all = arrange(order, [...v.hand, ...(pv?.freed ?? [])]);
    return all.filter((c) => !pv?.used.has(c));
  }, [order, v.hand, pv]);

  // hint: the melds the player could lay from their hand, each in its own colour
  const hints = useMemo(() => {
    const m = new Map<CardId, number>();
    if (!playing) return m;
    bestPlan(hand).melds.forEach((cards, i) => cards.forEach((c) => m.set(c, i)));
    return m;
  }, [hand, playing]);

  // where a card that just appeared comes from
  const root = useRef<HTMLDivElement>(null);
  const lastTop = useRef<CardId | null>(null);
  const inHand = new Set(v.hand);
  const takenFrom = lastTop.current;
  const { remember } = useCardMotion(
    root,
    (id, first) => {
      if (inHand.has(id)) {
        return id === takenFrom && !first ? '[data-pile="discard"]' : '[data-pile="stock"]';
      }
      if (first) return null;
      const e = v.event;
      // the opponent took the discard: the card under it is simply revealed
      if (id === v.discardTop && e?.kind === 'draw' && e.from === 'discard') return null;
      return '[data-pile="opp"] .pcard';
    },
    [v, hand, pv],
  );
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
    strip.setOrder([...arrange(order, v.hand)].sort(mode === 'suit' ? bySuit : byRank));
  };

  // tap selects, a quick second tap discards the card, dragging reorders the hand
  const onCardTap = (c: CardId) => {
    const kind = strip.tap(c);
    if (!kind) return;
    if (kind === 'double' && canPlay) {
      setSel([]);
      return g.send({ type: 'endTurn', ...toPlay(stage, c) });
    }
    toggle(c);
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
      if (v.discardTop === null) return;
      // taking the ground card is final: only when it can be laid this turn
      if (!canUseDiscard(v.hand, v.discardTop, v.table, v.opened[me])) return fail('take_useless');
      g.send({ type: 'draw', from: 'discard' });
    } else if (sel.length === 1) onDiscard();
  };

  // the one main button changes with what the player can do now
  let primary: { label: string; run: () => void; disabled?: boolean } | null = null;
  if (myTurn && !v.drawn) primary = { label: t.handDraw, run: onStock };
  else if (canPlay && hand.length === 0) primary = { label: t.handFinish, run: onDiscard };
  else if (canPlay && sel.length >= 3) primary = { label: t.handMeld, run: onMeld };
  else if (canPlay && sel.length === 1) primary = { label: t.handDiscard, run: onDiscard };
  else if (canPlay) primary = { label: t.handDiscard, run: onDiscard, disabled: true };

  const clock: TurnClock | null = playing
    ? { deadline: v.deadline, total: HAND_RULES.turnMs, now: g.hostNow }
    : null;
  const needOpen = !v.opened[me];
  const freshPoints = pv?.points ?? 0;
  const results = v.phase === 'roundEnd' || v.phase === 'ended';
  const half = Math.ceil(hand.length / 2);
  const rows = hand.length > 8 ? [hand.slice(0, half), hand.slice(half)] : [hand];
  const tableMelds = pv?.table ?? v.table;
  const drop = canPlay && sel.length ? 'can-drop' : '';
  // each player's melds sit on their own side of the felt
  const meldBtn = (m: (typeof tableMelds)[number]) => (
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
  );

  return (
    <div class="screen game hand-screen" ref={root}>
      <TableTop
        onLeave={leave.ask}
        round={t.handRound(num(Math.max(1, v.round)), num(HAND_RULES.rounds))}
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
        back={<CardBack small />}
        extra={v.opened[opp] && <small> · {t.handOpened}</small>}
      />

      <RoomBanners
        paused={g.snap.paused}
        lost={g.snap.lost}
        host={me === 0}
        onNewMatch={g.newMatch}
        standInFor={g.snap.standIn ? v.names[opp] : null}
      />

      <section class="felt" aria-label={t.handTable}>
        <div class={`felt-melds opp ${drop}`} aria-label={t.handTheirMelds(v.names[opp])}>
          {tableMelds.filter((m) => m.owner === opp).map(meldBtn)}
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
        <div class={`felt-melds mine ${drop}`} aria-label={t.handMyMelds}>
          {!tableMelds.length && !pv?.fresh.length && <p class="felt-empty">{t.handEmptyTable}</p>}
          {tableMelds.filter((m) => m.owner === me).map(meldBtn)}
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

      <div
        class="hand-cards"
        dir="ltr"
        role="group"
        aria-label={t.handYourHand}
        ref={strip.box}
        {...strip.handlers}
      >
        {rows.map((r, i) => (
          <HandRow key={i} cards={r} sel={sel} hints={hints} onToggle={onCardTap} />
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
          <button
            class="hand-icon-btn hand-sort-btn"
            onClick={sortHand}
            aria-label={sortMode === 'suit' ? t.handSortRank : t.handSortSuit}
          >
            <span aria-hidden="true">⇅</span>
            <small>{sortMode === 'suit' ? t.handSortByRank : t.handSortBySuit}</small>
          </button>
        </div>
        {primary && (
          <button class="btn hand-primary" disabled={primary.disabled} onClick={primary.run}>
            {primary.label}
          </button>
        )}
      </div>

      {results && (
        <HandResults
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
