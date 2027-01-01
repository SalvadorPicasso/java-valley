import { validatePlayerName, validateUsername } from '../utils/profanityFilter.js';

const ACCOUNTS_KEY = 'java_valley_accounts_v1';
const SESSION_KEY = 'java_valley_session_v1';

export const DEFAULT_APPEARANCE = {
  name: '',
  hairStyle: 'caping', // 'caping' | 'blangkon' | 'headband' | 'short' | 'long' | 'bun'
  hairColor: '#4a2e1d',
  eyeColor: '#3c2114',
  shirtColor: '#262533',
  pantsColor: '#21202c',
  sashColor: '#c23a32',
};

// Hash kata sandi menggunakan Web Crypto SHA-256 (dengan fallback bila non-secure context)
async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (window.crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(input);
      const buf = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // fall through ke fallback
    }
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

function makeSalt() {
  const arr = new Uint8Array(8);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class AuthSystem {
  constructor() {
    this.accounts = this._loadAccounts();
    this.sessionUsername = this._loadSession();
  }

  _loadAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveAccounts() {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(this.accounts));
    } catch {
      // ignore storage quota errors
    }
  }

  _loadSession() {
    try {
      const u = localStorage.getItem(SESSION_KEY);
      return u && this.accounts[u] ? u : null;
    } catch {
      return null;
    }
  }

  _saveSession(username) {
    this.sessionUsername = username;
    try {
      if (username) localStorage.setItem(SESSION_KEY, username);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }

  getCurrentUser() {
    if (!this.sessionUsername) return null;
    return this.accounts[this.sessionUsername] || null;
  }

  async register({ username, password, confirmPassword }) {
    const check = validateUsername(username);
    if (!check.valid) return { ok: false, error: check.error };
    const u = check.value;

    if (this.accounts[u]) {
      return { ok: false, error: 'Username sudah terdaftar. Silakan Login!' };
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'Kata sandi minimal 4 karakter.' };
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
    }

    const salt = makeSalt();
    const passwordHash = await hashPassword(password, salt);
    this.accounts[u] = {
      username: u,
      salt,
      passwordHash,
      createdAt: Date.now(),
      characterReady: false,
      appearance: { ...DEFAULT_APPEARANCE },
    };
    this._saveAccounts();
    this._saveSession(u);
    return { ok: true, user: this.accounts[u], isNew: true };
  }

  async login({ username, password }) {
    const u = String(username || '').trim().toLowerCase();
    if (!u || !password) {
      return { ok: false, error: 'Masukkan username dan kata sandi.' };
    }
    const acct = this.accounts[u];
    if (!acct) {
      return { ok: false, error: 'Akun tidak ditemukan. Silakan Registrasi dulu!' };
    }
    const hashed = await hashPassword(password, acct.salt);
    if (hashed !== acct.passwordHash) {
      return { ok: false, error: 'Kata sandi salah.' };
    }
    this._saveSession(u);
    return { ok: true, user: acct, isNew: false };
  }

  logout() {
    this._saveSession(null);
  }

  updateAppearance(appearance) {
    const user = this.getCurrentUser();
    if (!user) return { ok: false, error: 'Belum login.' };

    const nameCheck = validatePlayerName(appearance.name);
    if (!nameCheck.valid) return { ok: false, error: nameCheck.error };

    user.appearance = {
      name: nameCheck.value,
      hairStyle: appearance.hairStyle || DEFAULT_APPEARANCE.hairStyle,
      hairColor: appearance.hairColor || DEFAULT_APPEARANCE.hairColor,
      eyeColor: appearance.eyeColor || DEFAULT_APPEARANCE.eyeColor,
      shirtColor: appearance.shirtColor || DEFAULT_APPEARANCE.shirtColor,
      pantsColor: appearance.pantsColor || DEFAULT_APPEARANCE.pantsColor,
    };
    user.characterReady = true;
    this._saveAccounts();
    return { ok: true, appearance: user.appearance };
  }
}
