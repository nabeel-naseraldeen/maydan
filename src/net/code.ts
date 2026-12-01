/** Room-code alphabet: uppercase Latin letters and digits without look-alikes (0 O 1 I L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

export function generateCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  }
  return code;
}

/** Normalize user input (case-insensitive, ignores spaces); null if not a valid code. */
export function normalizeCode(input: string): string | null {
  const code = input.replace(/\s+/g, '').toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

/**
 * Create a room with a fresh code, retrying when the code is already in use.
 * `tryCreate` returns false when the code is taken by an active room.
 */
export async function createWithUniqueCode(
  tryCreate: (code: string) => Promise<boolean>,
  random: () => number = Math.random,
  attempts = 8,
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const code = generateCode(random);
    if (await tryCreate(code)) return code;
  }
  throw new Error('Could not find a free room code');
}
