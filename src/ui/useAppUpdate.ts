import { useEffect, useState } from 'preact/hooks';
import { checkForUpdate, type UpdateCheck } from '../appUpdate';
import { isNativeApp } from '../pwa';

let launchCheck: Promise<UpdateCheck> | null = null;

/** Android app only: check once per launch whether a newer release exists. */
export function useAppUpdate(): UpdateCheck | null {
  const [result, setResult] = useState<UpdateCheck | null>(null);
  useEffect(() => {
    if (!isNativeApp() || !navigator.onLine) return;
    launchCheck ??= checkForUpdate(__APP_VERSION__);
    let live = true;
    void launchCheck.then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, []);
  return result;
}

/** Manual check from settings (always asks GitHub again). */
export async function checkNow(): Promise<UpdateCheck> {
  launchCheck = checkForUpdate(__APP_VERSION__);
  return launchCheck;
}
