// Filter kata terlarang / kasar (Bahasa Indonesia & Inggris) dengan normalisasi leetspeak
const BANNED_WORDS = [
  // Bahasa Indonesia (umum & slang kasar)
  'anjing', 'anjir', 'anjay', 'babi', 'bangsat', 'bgst', 'bajingan', 'kampret',
  'kontol', 'kntl', 'memek', 'mmk', 'ngentot', 'ngntt', 'entot', 'pepek', 'ppk',
  'perek', 'lonte', 'pelacur', 'jablay', 'jembut', 'jmb', 'coli', 'colmek',
  'titit', 'peler', 'pantek', 'puki', 'pukimak', 'jancok', 'jancuk', 'dancok',
  'cuk', 'asu', 'kirik', 'bedebah', 'goblok', 'gblk', 'tolol', 'tll', 'bego',
  'bodoh', 'idiot', 'dungu', 'setan', 'iblis', 'tai', 'taik', 'tahi', 'berak',
  'keparat', 'brengsek', 'laknat', 'sundal', 'bencong', 'banci', 'sialan',
  'kafir', 'bokep', 'porno', 'mesum', 'cabul', 'ngewe', 'bugil', 'telanjang',
  // Bahasa Inggris
  'fuck', 'fck', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'cock', 'pussy',
  'cunt', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'retard', 'penis',
  'vagina', 'porn', 'sex', 'nude', 'rape', 'hitler', 'nazi',
];

const SHORT_EXACT_ONLY = new Set(['cuk', 'asu', 'tai', 'sex', 'jmb', 'mmk', 'ppk', 'tll']);

const LEET_MAP = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '6': 'g',
  '7': 't',
  '8': 'b',
  '9': 'g',
};

export function normalizeForFilter(text) {
  let s = String(text || '').toLowerCase();
  let mapped = '';
  for (const ch of s) {
    mapped += LEET_MAP[ch] || ch;
  }
  // Hapus karakter non-huruf & kompres huruf berulang >2 (mis. "aaaaanjing" -> "aanjing")
  const alphaOnly = mapped.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const collapsed = alphaOnly.replace(/(.)\1{2,}/g, '$1$1');
  const squashed = alphaOnly.replace(/\s+/g, '').replace(/(.)\1+/g, '$1');
  return { alphaOnly, collapsed, squashed };
}

export function containsProfanity(text) {
  const { alphaOnly, collapsed, squashed } = normalizeForFilter(text);
  if (!alphaOnly) return false;

  const tokens = new Set([
    ...alphaOnly.split(' '),
    ...collapsed.split(' '),
  ]);

  for (const bad of BANNED_WORDS) {
    const badSquashed = bad.replace(/(.)\1+/g, '$1');
    if (SHORT_EXACT_ONLY.has(bad)) {
      if (tokens.has(bad)) return true;
      continue;
    }
    if (tokens.has(bad)) return true;
    if (collapsed.includes(bad)) return true;
    if (bad.length >= 4 && squashed.includes(badSquashed)) return true;
  }
  return false;
}

export function validatePlayerName(raw) {
  const trimmed = String(raw || '').trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) {
    return { valid: false, error: 'Nama karakter wajib diisi.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Nama karakter minimal 2 huruf.' };
  }
  if (trimmed.length > 16) {
    return { valid: false, error: 'Nama karakter maksimal 16 karakter.' };
  }
  if (!/^[a-zA-Z0-9\s._-]+$/.test(trimmed)) {
    return { valid: false, error: 'Gunakan hanya huruf, angka, spasi, titik, atau strip.' };
  }
  if (containsProfanity(trimmed)) {
    return { valid: false, error: 'Nama mengandung kata terlarang atau tidak sopan!' };
  }
  return { valid: true, value: trimmed };
}

export function validateUsername(raw) {
  const trimmed = String(raw || '').trim().toLowerCase();
  if (trimmed.length < 3 || trimmed.length > 16) {
    return { valid: false, error: 'Username harus 3–16 karakter.' };
  }
  if (!/^[a-z0-9_]+$/.test(trimmed)) {
    return { valid: false, error: 'Username hanya boleh huruf kecil, angka, dan garis bawah (_).' };
  }
  if (containsProfanity(trimmed)) {
    return { valid: false, error: 'Username mengandung kata terlarang atau tidak sopan!' };
  }
  return { valid: true, value: trimmed };
}
