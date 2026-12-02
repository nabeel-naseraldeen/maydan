import { isNativeApp } from '../pwa';

export type HapticKind = 'correct' | 'wrong' | 'golden' | 'win';

const PATTERNS: Record<HapticKind, number | number[]> = {
  correct: 30,
  wrong: [60, 40, 60],
  golden: [20, 30, 20, 30, 40],
  win: [40, 60, 40, 60, 120],
};

type Nav = Navigator & { vibrate?: (p: number | number[]) => boolean };

/** iPhone and iPad browsers have no vibration API. */
const isIosBrowser = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Whether this device can vibrate (the Android app, or a browser with the vibration API). */
export function canVibrate(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isNativeApp()) return true;
  // desktop browsers may expose the API without being able to vibrate: require a touch device
  return (
    typeof (navigator as Nav).vibrate === 'function' &&
    navigator.maxTouchPoints > 0 &&
    !isIosBrowser()
  );
}

/** Short vibration for an outcome; does nothing where unsupported. */
export async function vibrate(kind: HapticKind): Promise<void> {
  if (!canVibrate()) return;
  if (isNativeApp()) {
    try {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'correct') await Haptics.impact({ style: ImpactStyle.Light });
      else if (kind === 'wrong') await Haptics.notification({ type: NotificationType.Error });
      else if (kind === 'golden') await Haptics.impact({ style: ImpactStyle.Heavy });
      else await Haptics.notification({ type: NotificationType.Success });
    } catch {
      // plugin unavailable: no vibration
    }
    return;
  }
  (navigator as Nav).vibrate?.(PATTERNS[kind]);
}

/** Which vibration this device should give for a state change, given the seats it plays. */
export function hapticFor(
  events: readonly string[],
  scoredBy: 0 | 1 | null | undefined,
  answeredBy: readonly (0 | 1)[],
  mySeats: readonly (0 | 1)[],
  iWon: boolean,
): HapticKind | null {
  if (events.includes('end') && iWon) return 'win';
  if (events.includes('golden')) return 'golden';
  const mine = answeredBy.some((s) => mySeats.includes(s));
  if (events.includes('correct') && scoredBy != null && mySeats.includes(scoredBy))
    return 'correct';
  if ((events.includes('wrong') || events.includes('correct')) && mine) return 'wrong';
  return null;
}
