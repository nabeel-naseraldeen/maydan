import { useState } from 'preact/hooks';
import { t } from '../strings';

export function LocalSetup({
  firstName,
  onStart,
  onBack,
}: {
  firstName: string;
  onStart: (names: [string, string]) => void;
  onBack: () => void;
}) {
  const [a, setA] = useState(firstName);
  const [b, setB] = useState('');
  return (
    <div class="screen center">
      <h1>{t.localPlay}</h1>
      <div class="stack">
        <input
          class="field"
          value={a}
          maxLength={20}
          placeholder={t.player1}
          aria-label={t.player1}
          onInput={(e) => setA((e.target as HTMLInputElement).value)}
        />
        <input
          class="field"
          value={b}
          maxLength={20}
          placeholder={t.player2}
          aria-label={t.player2}
          onInput={(e) => setB((e.target as HTMLInputElement).value)}
        />
        <button class="btn" onClick={() => onStart([a.trim() || t.player1, b.trim() || t.player2])}>
          {t.start}
        </button>
        <button class="btn secondary" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </div>
  );
}
