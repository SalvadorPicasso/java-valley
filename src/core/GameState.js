const SAVE_KEY = 'java_valley_save_v1';

export const SEASONS = ['Kemarau', 'Hujan'];
export const MAX_WATER = 12;

export function createInitialState() {
  return {
    version: 2,
    started: false,
    paused: false,
    modalOpen: null,
    currentZone: 'rumah',
    day: 1,
    seasonIndex: 0,
    minute: 6 * 60, // 06:00
    weather: 'sunny', // 'sunny' | 'rain'
    money: 50000,
    water: MAX_WATER,
    maxWater: MAX_WATER,
    xp: 0,
    level: 1,
    selectedSlot: 0,
    // Alat yang sedang dibawa di hotbar (bisa diubah kapan saja di Box Alat sebelah Rumah Joglo)
    equippedTools: ['hoe', 'scythe', 'watering_can'],
    // Urutan 36 slot (12x3) Tas Penyimpanan; 12 slot pertama = Hotbar bawah layar
    bagSlots: null,
    player: {
      x: 11.5,
      z: 7.5,
      facing: 'down', // 'down' | 'up' | 'left' | 'right'
      moving: false,
      animTime: 0,
      targetTile: { x: 11, z: 8 },
    },
    inventory: {
      hoe: 1,
      watering_can: 1,
      seed_padi: 6,
      seed_cabai: 4,
      seed_singkong: 3,
      seed_jagung: 2,
      crop_padi: 0,
      crop_cabai: 0,
      crop_singkong: 0,
      crop_jagung: 0,
    },
    // Key: "x,z" -> { tilled: boolean, watered: boolean, crop: { id, daysGrown } | null }
    // Starter garden di zona 'rumah' agar langsung hidup & siap dipanen
    farmTiles: {
      '5,6': { tilled: true, watered: true, crop: { id: 'padi', daysGrown: 2 } },
      '6,6': { tilled: true, watered: true, crop: { id: 'padi', daysGrown: 2 } },
      '7,6': { tilled: true, watered: true, crop: { id: 'padi', daysGrown: 1 } },
      '5,7': { tilled: true, watered: true, crop: { id: 'cabai', daysGrown: 3 } },
      '6,7': { tilled: true, watered: true, crop: { id: 'cabai', daysGrown: 3 } },
      '7,7': { tilled: true, watered: true, crop: { id: 'cabai', daysGrown: 2 } },
      '13,6': { tilled: true, watered: true, crop: { id: 'jagung', daysGrown: 4 } },
      '14,6': { tilled: true, watered: true, crop: { id: 'jagung', daysGrown: 4 } },
      '13,7': { tilled: true, watered: false, crop: { id: 'singkong', daysGrown: 3 } },
      '14,7': { tilled: true, watered: false, crop: { id: 'singkong', daysGrown: 1 } },
      '8,9': { tilled: true, watered: false, crop: null },
      '9,9': { tilled: true, watered: true, crop: null },
      '12,9': { tilled: true, watered: false, crop: null },
    },
    stats: {
      harvested: 0,
      earned: 0,
      planted: 0,
    },
    // Sistem Persahabatan ala Stardew Valley (250 poin = 1 hati, maks 10 hati)
    relationships: {},
  };
}

export const POINTS_PER_HEART = 250;
export const MAX_HEARTS = 10;

export class GameState {
  constructor(accountId = 'guest') {
    this.accountId = accountId;
    this.data = createInitialState();
  }

  get saveKey() {
    return `${SAVE_KEY}_${this.accountId || 'guest'}`;
  }

  setAccount(accountId) {
    this.accountId = accountId || 'guest';
  }

  get season() {
    return SEASONS[this.data.seasonIndex % SEASONS.length];
  }

  getTileKey(x, z) {
    return `${x},${z}`;
  }

  getFarmTile(x, z) {
    return this.data.farmTiles[this.getTileKey(x, z)] || null;
  }

  setFarmTile(x, z, value) {
    const key = this.getTileKey(x, z);
    if (!value) {
      delete this.data.farmTiles[key];
      return;
    }
    this.data.farmTiles[key] = value;
  }

  getRelationship(npcId) {
    if (!this.data.relationships) this.data.relationships = {};
    if (!this.data.relationships[npcId]) {
      this.data.relationships[npcId] = { points: 0, talkedToday: false };
    }
    return this.data.relationships[npcId];
  }

  getNpcHearts(npcId) {
    const rel = this.getRelationship(npcId);
    return Math.min(MAX_HEARTS, Math.floor(rel.points / POINTS_PER_HEART));
  }

  talkToNpc(npcId) {
    const rel = this.getRelationship(npcId);
    if (rel.talkedToday) return { gained: 0, hearts: this.getNpcHearts(npcId) };
    rel.talkedToday = true;
    rel.points = Math.min(POINTS_PER_HEART * MAX_HEARTS, rel.points + 50);
    return { gained: 50, hearts: this.getNpcHearts(npcId), points: rel.points };
  }

  resetDailySocial() {
    if (!this.data.relationships) return;
    for (const rel of Object.values(this.data.relationships)) {
      rel.talkedToday = false;
    }
  }

  addXp(amount) {
    this.data.xp = (this.data.xp || 0) + amount;
    const prevLevel = this.data.level || 1;
    const needed = prevLevel * 60;
    if (this.data.xp >= needed) {
      this.data.xp -= needed;
      this.data.level = prevLevel + 1;
      return { leveledUp: true, level: this.data.level };
    }
    return { leveledUp: false, level: prevLevel };
  }

  hasSave() {
    try {
      return Boolean(localStorage.getItem(this.saveKey));
    } catch {
      return false;
    }
  }

  save() {
    try {
      const payload = {
        ...this.data,
        started: true,
        paused: false,
        modalOpen: null,
      };
      localStorage.setItem(this.saveKey, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      this.data = {
        ...base,
        ...parsed,
        player: { ...base.player, ...(parsed.player || {}) },
        inventory: { ...base.inventory, ...(parsed.inventory || {}) },
        farmTiles: parsed.farmTiles || {},
        stats: { ...base.stats, ...(parsed.stats || {}) },
        relationships: parsed.relationships || {},
        equippedTools: Array.isArray(parsed.equippedTools)
          ? parsed.equippedTools
          : [...base.equippedTools],
        paused: false,
        modalOpen: null,
        started: false,
      };
      return true;
    } catch {
      return false;
    }
  }

  reset({ clearSave = true } = {}) {
    if (clearSave) {
      try {
        localStorage.removeItem(this.saveKey);
      } catch {
        // ignore storage errors
      }
    }
    this.data = createInitialState();
  }
}

export function formatRupiah(amount) {
  return `Rp ${Math.floor(amount).toLocaleString('id-ID')}`;
}

export function formatClock(totalMinutes) {
  const clamped = Math.floor(totalMinutes) % (24 * 60);
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(Math.floor(clamped / 10) * 10 % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
