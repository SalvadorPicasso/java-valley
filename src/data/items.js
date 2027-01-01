import { CROP_LIST } from './crops.js';

export const ITEMS = {
  hoe: {
    id: 'hoe',
    name: 'Cangkul',
    category: 'tool',
    icon: 'tool_hoe',
    description: 'Menggemburkan tanah sawah sebelum ditanami.',
  },
  scythe: {
    id: 'scythe',
    name: 'Arit',
    category: 'tool',
    icon: 'tool_scythe',
    description: 'Memanen tanaman siap panen & membabat rumput.',
  },
  watering_can: {
    id: 'watering_can',
    name: 'Gembor',
    category: 'tool',
    icon: 'tool_watering_can',
    description: 'Menyiram tanaman. Isi ulang di Sumur Batu.',
  },
  axe: {
    id: 'axe',
    name: 'Kapak',
    category: 'tool',
    icon: 'tool_axe',
    description: 'Alat menebang kayu & membersihkan ranting.',
  },
  pickaxe: {
    id: 'pickaxe',
    name: 'Beliung',
    category: 'tool',
    icon: 'tool_pickaxe',
    description: 'Memecah batu & menambang bijih di Merapi.',
  },
  fishing_rod: {
    id: 'fishing_rod',
    name: 'Pancingan',
    category: 'tool',
    icon: 'tool_fishing_rod',
    description: 'Memancing ikan di sungai & Dermaga Pantai.',
  },
};

for (const crop of CROP_LIST) {
  ITEMS[crop.seedId] = {
    id: crop.seedId,
    name: `Bibit ${crop.name}`,
    category: 'seed',
    cropId: crop.id,
    icon: `seed_${crop.id}`,
    buyPrice: crop.buyPrice,
    description: `${crop.description} (${crop.daysToGrow} hari).`,
  };
  ITEMS[crop.harvestId] = {
    id: crop.harvestId,
    name: crop.name,
    category: 'crop',
    cropId: crop.id,
    icon: `crop_${crop.id}`,
    sellPrice: crop.sellPrice,
    description: `Hasil panen ${crop.name} segar dari kebun.`,
  };
}

export const ALL_TOOL_IDS = [
  'hoe',
  'scythe',
  'watering_can',
  'axe',
  'pickaxe',
  'fishing_rod',
];

export const DEFAULT_EQUIPPED_TOOLS = ['hoe', 'scythe', 'watering_can'];
export const SEED_SLOT_IDS = CROP_LIST.map((crop) => crop.seedId);

export const BAG_TOTAL_SLOTS = 36; // 12 kolom x 3 baris
export const HOTBAR_SIZE = 12;

export function getHotbarSlots(equippedTools = DEFAULT_EQUIPPED_TOOLS) {
  const validTools = equippedTools.filter((id) => ALL_TOOL_IDS.includes(id));
  return [...validTools, ...SEED_SLOT_IDS].slice(0, HOTBAR_SIZE);
}

/**
 * Membangun array 36 slot untuk UI Tas Penyimpanan & sinkronisasi Hotbar 12-slot.
 * 12 slot pertama = Hotbar aktif; sisa item (hasil panen/alat di box) diletakkan rapi di baris 1–3.
 */
export function buildBagGrid(stateData) {
  const equipped = (stateData.equippedTools || DEFAULT_EQUIPPED_TOOLS).filter((id) =>
    ALL_TOOL_IDS.includes(id),
  );
  const inv = stateData.inventory || {};
  const harvestIds = CROP_LIST.map((c) => c.harvestId).filter((id) => (inv[id] || 0) > 0);
  const storedTools = ALL_TOOL_IDS.filter((id) => !equipped.includes(id));

  // Jika pemain sudah pernah mengatur urutan manual di bagSlots, sinkronkan isinya
  const baseHotbar = [...equipped, ...SEED_SLOT_IDS];
  const restItems = [...harvestIds, ...storedTools];
  const activeSet = new Set([...baseHotbar, ...restItems]);

  let grid;
  if (Array.isArray(stateData.bagSlots) && stateData.bagSlots.length === BAG_TOTAL_SLOTS) {
    grid = stateData.bagSlots.map((id) => (id && activeSet.has(id) ? id : null));
    const placed = new Set(grid.filter(Boolean));
    for (const id of [...baseHotbar, ...restItems]) {
      if (placed.has(id)) continue;
      const emptyIdx = grid.indexOf(null);
      if (emptyIdx >= 0) {
        grid[emptyIdx] = id;
        placed.add(id);
      }
    }
  } else {
    grid = Array(BAG_TOTAL_SLOTS).fill(null);
    baseHotbar.forEach((id, i) => {
      if (i < HOTBAR_SIZE) grid[i] = id;
    });
    // Letakkan hasil panen mulai dari slot 12 (baris ke-2) dan alat tersimpan di slot berikutnya
    let cursor = HOTBAR_SIZE;
    for (const id of restItems) {
      if (cursor >= BAG_TOTAL_SLOTS) break;
      grid[cursor++] = id;
    }
  }
  stateData.bagSlots = grid;
  return grid;
}

export function getDisplayHotbar(stateData) {
  const grid = buildBagGrid(stateData);
  return grid.slice(0, HOTBAR_SIZE);
}

// Kompatibilitas mundur bagi modul yang masih membaca daftar default
export const HOTBAR_SLOTS = getHotbarSlots(DEFAULT_EQUIPPED_TOOLS);
export const SHOP_BUY_IDS = SEED_SLOT_IDS;
export const SHOP_SELL_IDS = CROP_LIST.map((crop) => crop.harvestId);
