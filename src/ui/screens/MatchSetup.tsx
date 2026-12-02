import { useState } from 'preact/hooks';
import type { GameConfig } from '../../game';
import { categoriesFor, type Bank } from '../../content/bank';
import { t } from '../strings';
import { useDigits } from '../view';

export interface SetupResult {
  config: GameConfig;
  names: [string, string];
}

/** Settings for a new match: length, levels and (online) mode; names for local play. */
export function MatchSetup({
  online,
  bank,
  firstName,
  busy,
  onStart,
  onBack,
}: {
  online: boolean;
  bank: Bank;
  firstName: string;
  busy?: boolean;
  onStart: (r: SetupResult) => void;
  onBack: () => void;
}) {
  const { num } = useDigits();
  const [perPlayer, setPerPlayer] = useState<GameConfig['perPlayer']>(3);
  const [tiers, setTiers] = useState<GameConfig['tiers']>(3);
  const [mode, setMode] = useState<GameConfig['mode']>('classic');
  const [chooseLifelines, setChooseLifelines] = useState(true);
  const [a, setA] = useState(firstName);
  const [b, setB] = useState('');
  const available = categoriesFor(bank, tiers).length;
  const enough = available >= perPlayer * 2;

  const choice = <T,>(value: T, current: T, set: (v: T) => void, label: string) => (
    <button class="btn" aria-pressed={value === current} onClick={() => set(value)}>
      {label}
    </button>
  );

  return (
    <div class="screen center">
      <h1>{online ? t.createRoom : t.localPlay}</h1>
      <div class="stack">
        {!online && (
          <>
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
          </>
        )}
        <h2 class="setting-title">{t.matchLength}</h2>
        <div class="toggle three" role="group" aria-label={t.matchLength}>
          {choice(2, perPlayer, setPerPlayer, t.lengthShort)}
          {choice(3, perPlayer, setPerPlayer, t.lengthNormal)}
          {choice(4, perPlayer, setPerPlayer, t.lengthLong)}
        </div>
        <small class="muted">{t.lengthHint(num(perPlayer), num(perPlayer * 2 * tiers))}</small>
        <h2 class="setting-title">{t.levels}</h2>
        <div class="toggle" role="group" aria-label={t.levels}>
          {choice(3, tiers, setTiers, t.levelsTo(num(600)))}
          {choice(4, tiers, setTiers, t.levelsTo(num(800)))}
        </div>
        {online && (
          <>
            <h2 class="setting-title">{t.mode}</h2>
            <div class="toggle" role="group" aria-label={t.mode}>
              {choice('classic', mode, setMode, t.modeClassic)}
              {choice('buzzer', mode, setMode, t.modeBuzzer)}
            </div>
            <small class="muted">{mode === 'buzzer' ? t.modeBuzzerHint : t.modeClassicHint}</small>
          </>
        )}
        {mode === 'classic' && (
          <>
            <h2 class="setting-title">{t.chooseLifelines}</h2>
            <div class="toggle" role="group" aria-label={t.chooseLifelines}>
              {choice(true, chooseLifelines, setChooseLifelines, t.chooseLifelinesOn)}
              {choice(false, chooseLifelines, setChooseLifelines, t.chooseLifelinesOff)}
            </div>
          </>
        )}
        {!enough && <div class="banner warn">{t.needCategories(num(perPlayer * 2))}</div>}
        <button
          class="btn"
          disabled={!enough || busy}
          onClick={() =>
            onStart({
              config: {
                perPlayer,
                tiers,
                mode: online ? mode : 'classic',
                chooseLifelines: (online ? mode : 'classic') === 'classic' && chooseLifelines,
              },
              names: [a.trim() || t.player1, b.trim() || t.player2],
            })
          }
        >
          {busy ? t.connecting : t.start}
        </button>
        <button class="btn secondary" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </div>
  );
}
