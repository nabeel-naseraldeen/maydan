import { useState } from 'preact/hooks';
import { normalizeCode } from '../../net/code';
import { t } from '../strings';

export function Join({
  busy,
  error,
  onJoin,
  onBack,
}: {
  busy: boolean;
  error?: string;
  onJoin: (code: string) => void;
  onBack: () => void;
}) {
  const [value, setValue] = useState('');
  const [local, setLocal] = useState<string | undefined>();
  const submit = (e: Event) => {
    e.preventDefault();
    const code = normalizeCode(value);
    if (!code) return setLocal(t.badCode);
    setLocal(undefined);
    onJoin(code);
  };
  const shown = local ?? error;
  return (
    <div class="screen center">
      <h1>{t.joinRoom}</h1>
      <form class="stack" onSubmit={submit}>
        <label for="code">{t.enterCode}</label>
        <input
          id="code"
          class="field code-input latin"
          value={value}
          maxLength={6}
          autoComplete="off"
          autoCapitalize="characters"
          spellcheck={false}
          inputMode="text"
          onInput={(e) => setValue((e.target as HTMLInputElement).value)}
        />
        {shown && (
          <div class="banner error" role="alert">
            {shown}
          </div>
        )}
        <button class="btn" type="submit" disabled={busy}>
          {busy ? t.connecting : t.join}
        </button>
        <button class="btn secondary" type="button" onClick={onBack}>
          {t.back}
        </button>
      </form>
    </div>
  );
}
