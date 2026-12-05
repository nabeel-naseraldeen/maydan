export type DigitStyle = 'arabic' | 'western';
export type GameKind = 'quiz' | 'hand' | 'u';

export interface Settings {
  digits: DigitStyle;
  name: string;
  iosGuideDismissed: boolean;
  sound: boolean;
  /** Vibration feedback where supported. */
  haptics: boolean;
  /** The game the home screen creates rooms for. */
  game: GameKind;
}

const KEY = 'maydan.settings';
const DEFAULTS: Settings = {
  digits: 'arabic',
  name: '',
  iosGuideDismissed: false,
  sound: true,
  haptics: true,
  game: 'quiz',
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      digits: parsed.digits === 'western' ? 'western' : 'arabic',
      name: typeof parsed.name === 'string' ? parsed.name : '',
      iosGuideDismissed: parsed.iosGuideDismissed === true,
      sound: parsed.sound !== false,
      haptics: parsed.haptics !== false,
      game: parsed.game === 'hand' || parsed.game === 'u' ? parsed.game : 'quiz',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // storage unavailable (private mode): settings last for this session only
  }
}
