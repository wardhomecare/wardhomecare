/** Decides whether a website note looks like the automated junk the office has been receiving. */

const MIN_MS = 3_000;

export type NoteGuardInput = {
  subject: string;
  name: string;
  email: string;
  message: string;
  company?: string;
  openedAt?: number;
  now?: number;
};

export type NoteGuard = 'send' | 'drop' | 'rewrite';

function lettersOnly(token: string) {
  return token.replace(/[^A-Za-z]/g, '');
}

function looksRandom(token: string) {
  const letters = lettersOnly(token);
  if (letters.length < 8 || letters.length / token.length < 0.75) return false;

  let vowels = 0;
  let run = 0;
  let longest = 0;
  for (const char of letters) {
    if (/[aeiou]/i.test(char)) {
      vowels += 1;
      run = 0;
    } else {
      run += 1;
      if (run > longest) longest = run;
    }
  }

  let caseChanges = 0;
  for (let index = 2; index < letters.length; index += 1) {
    const previous = letters[index - 1] <= 'Z' && letters[index - 1] >= 'A';
    const current = letters[index] <= 'Z' && letters[index] >= 'A';
    if (previous !== current) caseChanges += 1;
  }

  return caseChanges >= 3 || longest >= 5 || (letters.length >= 12 && vowels / letters.length < 0.2);
}

function fieldIsJunk(value: string) {
  const tokens = value.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  if (tokens.length === 1) return looksRandom(tokens[0]);
  const long = tokens.filter((token) => lettersOnly(token).length >= 8);
  return long.length === tokens.length && long.every(looksRandom);
}

function dottedAddress(email: string) {
  const local = email.split('@')[0] ?? '';
  const parts = local.split('.').filter(Boolean);
  const singles = parts.filter((part) => part.length === 1).length;
  return singles >= 4 || parts.length >= 6;
}

export function guardWebsiteNote(input: NoteGuardInput): NoteGuard {
  if (input.company?.trim()) return 'drop';

  const now = input.now ?? Date.now();
  if (typeof input.openedAt === 'number' && Number.isFinite(input.openedAt)) {
    const elapsed = now - input.openedAt;
    if (elapsed >= 0 && elapsed < MIN_MS) return 'drop';
  }

  let score = 0;
  if (fieldIsJunk(input.subject)) score += 2;
  if (fieldIsJunk(input.name)) score += 2;
  if (fieldIsJunk(input.message)) score += 2;
  if (dottedAddress(input.email)) score += 2;
  if (fieldIsJunk(input.message) && !input.message.includes(' ')) return 'rewrite';
  if (score >= 4) return 'rewrite';
  return 'send';
}
