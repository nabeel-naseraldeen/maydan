import { useDigits } from '../../view';

/** A score that may be negative, kept left-to-right so the minus sign stays in front. */
export function Points({ n }: { n: number }) {
  const { num } = useDigits();
  return <bdi dir="ltr">{n < 0 ? `−${num(-n)}` : num(n)}</bdi>;
}
