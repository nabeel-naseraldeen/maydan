import { useState } from 'preact/hooks';

/** File name of an emoji's picture in public/emotes (code points, without FE0F). */
export function emoteFile(emoji: string): string {
  return [...emoji]
    .map((c) => c.codePointAt(0)!)
    .filter((cp) => cp !== 0xfe0f)
    .map((cp) => cp.toString(16))
    .join('-');
}

/** An emoji drawn as a picture (Fluent Emoji); falls back to the text emoji. */
export function Emote({ emoji, size }: { emoji: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const style = size ? { width: `${size}px`, height: `${size}px` } : undefined;
  if (failed) {
    return (
      <span class="emote text" style={size ? { fontSize: `${size * 0.8}px` } : undefined}>
        {emoji}
      </span>
    );
  }
  const base = import.meta.env.BASE_URL ?? '/';
  return (
    <img
      class="emote"
      src={`${base}emotes/${emoteFile(emoji)}.webp`}
      alt={emoji}
      style={style}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
