import { BADGES, loadProgress } from '../progress';
import { t } from '../strings';
import { useDigits } from '../view';

export function BadgesScreen({ onBack }: { onBack: () => void }) {
  const p = loadProgress();
  const { num } = useDigits();
  const earned = BADGES.filter((b) => b.id in p.badges).length;
  return (
    <div class="screen">
      <div class="row spread">
        <h1>{t.badges}</h1>
        <button class="btn secondary small" onClick={onBack}>
          {t.back}
        </button>
      </div>
      <p class="muted">{t.badgesProgress(num(earned), num(BADGES.length))}</p>
      <ul class="badge-grid">
        {BADGES.map((b) => {
          const has = b.id in p.badges;
          return (
            <li key={b.id} class={`badge-card ${has ? 'earned' : ''}`}>
              <span class="badge-icon" aria-hidden="true">
                {b.icon}
              </span>
              <b>{b.name}</b>
              <small>{has ? t.earned : b.how}</small>
            </li>
          );
        })}
      </ul>
      <p class="muted">{t.badgesNote}</p>
    </div>
  );
}
