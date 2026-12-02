import { useEffect } from 'preact/hooks';
import type { Badge } from '../progress';
import { t } from '../strings';

/** Celebration shown once when a badge is first earned. */
export function BadgeToast({ badge, onDone }: { badge: Badge; onDone: () => void }) {
  useEffect(() => {
    const id = setTimeout(onDone, 3500);
    return () => clearTimeout(id);
  }, [badge.id]);
  return (
    <button class="badge-toast" key={badge.id} onClick={onDone} aria-live="polite">
      <span class="badge-icon" aria-hidden="true">
        {badge.icon}
      </span>
      <span>
        <small>{t.newBadge}</small>
        <b>{badge.name}</b>
      </span>
    </button>
  );
}
