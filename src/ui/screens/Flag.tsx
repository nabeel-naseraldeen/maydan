import { useEffect, useState } from 'preact/hooks';

let cache: Promise<Record<string, string>> | null = null;
const loadFlags = () => (cache ??= import('virtual:flags').then((m) => m.default));

/** The flag of country `code` (ISO 3166-1 alpha-2), loaded on demand. */
export function Flag({ code }: { code: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void loadFlags().then((f) => live && setSrc(f[code] ?? null));
    return () => {
      live = false;
    };
  }, [code]);
  return src ? (
    <img class="flag" src={src} alt="علم" width={240} height={180} />
  ) : (
    <div class="flag flag-loading" aria-hidden="true" />
  );
}
