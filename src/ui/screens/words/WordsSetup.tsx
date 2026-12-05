import { useState } from 'preact/hooks';
import {
  WORDS_CATEGORIES,
  WORDS_ROUND_CHOICES,
  WORDS_RULES,
  type CatId,
} from '../../../words/rules';
import { t } from '../../strings';
import { useDigits } from '../../view';

export interface WordsSetupChoice {
  rounds: number;
  cats: CatId[];
}

/** Before a إنسان حيوان match: how many letters, and which categories. */
export function WordsSetup({
  current,
  onPick,
  onCancel,
}: {
  current: WordsSetupChoice;
  onPick: (c: WordsSetupChoice) => void;
  onCancel: () => void;
}) {
  const { num } = useDigits();
  const [rounds, setRounds] = useState(current.rounds);
  const [cats, setCats] = useState<CatId[]>(current.cats);
  const toggle = (c: CatId) =>
    setCats((cur) =>
      cur.includes(c)
        ? cur.filter((x) => x !== c)
        : WORDS_CATEGORIES.filter((x) => x === c || cur.includes(x)),
    );
  const enough = cats.length >= WORDS_RULES.minCategories;
  return (
    <div class="overlay" role="dialog" aria-modal="true" aria-label={t.wSetupTitle}>
      <div class="u-sheet-card w-setup">
        <h2>{t.wSetupTitle}</h2>
        <div class="u-rounds w-rounds" role="group" aria-label={t.uRoundsTitle}>
          {WORDS_ROUND_CHOICES.map((n) => (
            <button
              key={n}
              class="u-round"
              aria-pressed={n === rounds}
              onClick={() => setRounds(n)}
            >
              {t.wRoundsLabel(num(n))}
            </button>
          ))}
        </div>
        <span class="home-label">{t.wCatsTitle}</span>
        <div class="w-cat-picks" role="group" aria-label={t.wCatsTitle}>
          {WORDS_CATEGORIES.map((c) => (
            <button
              key={c}
              class="w-cat-pick"
              aria-pressed={cats.includes(c)}
              onClick={() => toggle(c)}
            >
              <span aria-hidden="true">{t.wCatIcons[c]}</span> {t.wCats[c]}
            </button>
          ))}
        </div>
        <small class="muted">{t.wCatsHint}</small>
        <button class="btn" disabled={!enough} onClick={() => onPick({ rounds, cats })}>
          {t.wStart}
        </button>
        <button class="btn secondary" onClick={onCancel}>
          {t.uCancel}
        </button>
      </div>
    </div>
  );
}
