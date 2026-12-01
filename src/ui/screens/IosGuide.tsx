import { t } from '../strings';

export function IosGuide({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="ios-guide-title">
      <div class="sheet">
        <h2 id="ios-guide-title">{t.iosGuideTitle}</h2>
        <div aria-hidden="true" style={{ fontSize: '40px' }}>
          ⬆️ ➕
        </div>
        <p>{t.iosGuideBody}</p>
        <button class="btn" onClick={onDismiss}>
          {t.dismiss}
        </button>
      </div>
    </div>
  );
}
