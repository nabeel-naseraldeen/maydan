import { useEffect, useState } from 'preact/hooks';
import type { VoicePack } from '../session/voicePack';
import { currentPack, subscribePack } from '../session/voicePackStore';

/** The voice pack imported on this device, kept up to date. */
export function useVoicePack(): VoicePack | null {
  const [pack, setPack] = useState(currentPack);
  useEffect(() => subscribePack(setPack), []);
  return pack;
}
