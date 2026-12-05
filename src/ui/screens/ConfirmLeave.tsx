import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../strings';

/** Asks before leaving a match: returns the leave handler and the dialog to render. */
export function useConfirmLeave(onLeave: () => void) {
  const [asking, setAsking] = useState(false);
  const dialog = asking ? (
    <ConfirmLeave
      onYes={() => {
        setAsking(false);
        onLeave();
      }}
      onNo={() => setAsking(false)}
    />
  ) : null;
  return { ask: () => setAsking(true), dialog };
}

function ConfirmLeave({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    stay.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onNo();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div
      class="overlay confirm-leave"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="leave-title"
      onClick={(e) => e.target === e.currentTarget && onNo()}
    >
      <div class="sheet">
        <h2 id="leave-title">{t.leaveTitle}</h2>
        <p>{t.leaveBody}</p>
        <div class="row confirm-actions">
          <button class="btn" ref={stay} onClick={onNo}>
            {t.leaveStay}
          </button>
          <button class="btn secondary" onClick={onYes}>
            {t.leaveYes}
          </button>
        </div>
      </div>
    </div>
  );
}
