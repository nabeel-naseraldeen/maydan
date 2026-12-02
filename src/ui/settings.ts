export type DigitStyle = 'arabic' | 'western';

export interface Settings {
  digits: DigitStyle;
  name: string;
  iosGuideDismissed: boolean;
  sound: boolean;
  /** Background music (off by default). */
  music: boolean;
  musicTrack: 'upbeat' | 'calm';
  /** Vibration feedback where supported. */
  haptics: boolean;
}

const KEY = 'maydan.settings';
const DEFAULTS: Settings = {
  digits: 'arabic',
  name: '',
  iosGuideDismissed: false,
  sound: true,
  music: false,
  musicTrack: 'upbeat',
  haptics: true,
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
      music: parsed.music === true,
      musicTrack: parsed.musicTrack === 'calm' ? 'calm' : 'upbeat',
      haptics: parsed.haptics !== false,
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
