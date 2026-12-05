import { t } from '../strings';

/** A room for a game this version does not know (made by a newer Maydan). */
export function NeedsUpdate({ onHome }: { onHome: () => void }) {
  return (
    <div class="screen center">
      <div class="stack">
        <h2>{t.needsUpdate}</h2>
        <p class="muted">{t.needsUpdateHint}</p>
        <button class="btn" onClick={onHome}>
          {t.home}
        </button>
      </div>
    </div>
  );
}
