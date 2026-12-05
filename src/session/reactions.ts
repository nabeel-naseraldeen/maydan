import type { Seat } from '../game';
import type { NetMessage } from '../net/types';
import { cleanText, MAX_EMOJI, MAX_LABEL, parsePackKey } from './voicePack';
import { packClip } from './voicePackStore';
import { voiceLine } from './voiceLines';

/** Quick reactions a player can send, and how often. */
export const REACTIONS = ['👏', '😂', '😮', '🔥', '😢', '🤔'] as const;
/** Silent picture stickers in the reactions panel. */
export const STICKERS = [
  '😭',
  '🥳',
  '🤲',
  '🙄',
  '💃',
  '🚀',
  '😳',
  '👌',
  '😡',
  '🧐',
  '🫤',
  '😏',
  '🧠',
  '😵',
  '🤨',
  '🙏',
  '🎶',
  '📢',
] as const;
export const REACTION_GAP_MS = 1000;
/** Voice lines last up to ~3 s, so they are spaced further apart. */
export const VOICE_GAP_MS = 2500;

/** An emoji reaction, a voice line key (`v:<id>`) or a voice pack key (`p:<pack>/<clip>`). */
export function isReaction(key: string): boolean {
  return (
    (REACTIONS as readonly string[]).includes(key) ||
    (STICKERS as readonly string[]).includes(key) ||
    voiceLine(key) !== null ||
    parsePackKey(key) !== null
  );
}

export interface Reaction {
  seat: Seat;
  emoji: string;
  id: number;
  /** Pack clips only: what the bubble shows, so players without the pack see it too. */
  icon?: string;
  label?: string;
}

/**
 * Reactions over a room channel, shared by every game: rate limits, pack
 * clip metadata, and checking what arrives from the other player.
 */
export class ReactionHub {
  private listeners = new Set<(r: Reaction) => void>();
  private last = 0;
  private nextId = 0;

  constructor(
    private readonly seat: () => Seat,
    private readonly send: (m: NetMessage) => void,
  ) {}

  subscribe(fn: (r: Reaction) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Send a reaction (rate-limited); returns false if it was not sent. */
  react(emoji: string): boolean {
    if (!isReaction(emoji)) return false;
    const clip = parsePackKey(emoji) ? packClip(emoji) : null;
    if (parsePackKey(emoji) && !clip) return false;
    const now = Date.now();
    const gap = voiceLine(emoji) || clip ? VOICE_GAP_MS : REACTION_GAP_MS;
    if (now - this.last < gap) return false;
    this.last = now;
    const meta = clip ? { icon: clip.emoji, label: clip.label } : {};
    this.send({ t: 'react', seat: this.seat(), emoji, ...meta });
    this.show(this.seat(), emoji, meta);
    return true;
  }

  /** Handle a reaction message from the other player. */
  receive(m: Extract<NetMessage, { t: 'react' }>): void {
    const other: Seat = this.seat() === 0 ? 1 : 0;
    if (typeof m.emoji !== 'string' || !isReaction(m.emoji)) return;
    if (parsePackKey(m.emoji)) {
      const icon = cleanText(m.icon, MAX_EMOJI);
      const label = cleanText(m.label, MAX_LABEL);
      if (!icon || !label) return;
      this.show(other, m.emoji, { icon, label });
    } else this.show(other, m.emoji);
  }

  clear(): void {
    this.listeners.clear();
  }

  private show(seat: Seat, emoji: string, meta: { icon?: string; label?: string } = {}) {
    const r: Reaction = { seat, emoji, id: ++this.nextId, ...meta };
    for (const fn of this.listeners) fn(r);
  }
}
