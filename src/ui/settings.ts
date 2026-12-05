import { uRounds } from '../u/rules';
import { wordsCats, wordsRounds, type CatId } from '../words/rules';
export type DigitStyle = 'arabic' | 'western';
export type GameKind = 'quiz' | 'hand' | 'u' | 'words';

export interface Settings {
  digits: DigitStyle;
  name: string;
  iosGuideDismissed: boolean;
  sound: boolean;
  /** Vibration feedback where supported. */
  haptics: boolean;
  /** The game the home screen creates rooms for. */
  game: GameKind;
  /** The last U match length chosen (rounds, or 0 for first to 500). */
  uRounds: number;
  /** The last إنسان حيوان settings: letters per match and categories. */
  wordsRounds: number;
  wordsCats: CatId[];
}

const KEY = 'maydan.settings';
const DEFAULTS: Settings = {
  digits: 'arabic',
  name: '',
  iosGuideDismissed: false,
  sound: true,
  haptics: true,
  game: 'quiz',
  uRounds: 3,
  wordsRounds: 5,
  wordsCats: wordsCats(null),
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
      game: (['hand', 'u', 'words'] as const).includes(parsed.game as never)
        ? (parsed.game as GameKind)
        : 'quiz',
      uRounds: parsed.uRounds === undefined ? DEFAULTS.uRounds : uRounds(parsed.uRounds),
      wordsRounds: wordsRounds(parsed.wordsRounds),
      wordsCats: wordsCats(parsed.wordsCats),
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
