/**
 * Voiced reactions: short lines spoken by Maydan's original characters
 * (designed voices, not imitations of real people). Each has a clip in
 * public/sounds (`file`) and is sent over the reaction channel as `v:<id>`.
 */
export interface VoiceLine {
  id: string;
  emoji: string;
  /** What is said, shown in the panel and in the bubble. */
  text: string;
  /** Clip path relative to public/sounds, without extension. */
  file: string;
}

export const VOICE_LINES: readonly VoiceLine[] = [
  { id: 'love', emoji: '😍', text: 'يا حياتي إنت!', file: 'voice/love' },
  { id: 'yalla', emoji: '🙌', text: 'يلا يلا يا بطل!', file: 'voice/yalla' },
  { id: 'goal', emoji: '⚽', text: 'يا سلام على هالإجابة!', file: 'voice/goal' },
  { id: 'wow', emoji: '📣', text: 'يا سلااام!', file: 'voice/wow' },
  { id: 'sweets', emoji: '🍫', text: 'وزّع حلو يا معلّم!', file: 'voice/sweets' },
  { id: 'drum', emoji: '🥁', text: 'طبلة الفرح', file: 'voice/drum' },
  { id: 'laugh', emoji: '😂', text: 'ضحكة', file: 'laugh' },
  { id: 'eyes', emoji: '👀', text: 'فتّح عينك يا عم!', file: 'voice/eyes' },
  { id: 'scold', emoji: '😤', text: 'ولك شو هالحركة؟!', file: 'voice/scold' },
  { id: 'whatdoing', emoji: '🤯', text: 'ماذا تفعل يا رجل؟!', file: 'voice/whatdoing' },
  { id: 'whatisthis', emoji: '😱', text: 'شنو هذا؟! شنو هذا؟!', file: 'voice/whatisthis' },
  { id: 'nonono', emoji: '🙅', text: 'لا لا لا لا!', file: 'voice/nonono' },
  { id: 'notangry', emoji: '😠', text: 'أنا مش معصّب!', file: 'voice/notangry' },
  { id: 'shrug', emoji: '🤷', text: 'شو بإيدي أعمل يعني؟', file: 'voice/shrug' },
  { id: 'giveup', emoji: '😩', text: 'خلص… استسلمت!', file: 'voice/giveup' },
  { id: 'bye', emoji: '👋', text: 'مع السلامة… باي باي!', file: 'voice/bye' },
];

const PREFIX = 'v:';

/** The reaction key sent for a voice line. */
export const voiceKey = (id: string): string => PREFIX + id;

/** The voice line behind a reaction key, or null for an emoji reaction. */
export function voiceLine(key: string): VoiceLine | null {
  if (!key.startsWith(PREFIX)) return null;
  return VOICE_LINES.find((l) => l.id === key.slice(PREFIX.length)) ?? null;
}
