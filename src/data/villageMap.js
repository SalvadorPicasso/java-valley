// Peta Desa Java Valley (28 x 22 tile)
// Legenda:
// g = rumput desa (bersemanggi & bunga)
// f = lahan sawah/kebun subur (dikelilingi batu kali rapi otomatis)
// p = jalan setapak tanah hangat
// w = sungai/kali (tidak bisa dilewati)
// b = jembatan kayu/bambu
// ~ = tepi batu sungai

export const MAP_WIDTH = 28;
export const MAP_HEIGHT = 22;

const RAW_ROWS = [
  'gggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggg',
  'gggggggggggggggggggggggggggg',
  'gggggggggggppggggggggggggggg',
  'gggggggggggppggggggggggggggg',
  'gggggggggggppggggggggggggggg',
  'gggppppppppppppppppppppppggg',
  'gggppggggggppggggggggggppggg',
  'gggppggggggppggggggggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppgffffffffffffgggggppggg',
  'gggppggggggppggggggggggppggg',
  '~~~pp~~~~~~bb~~~~~~~~~~pp~~~',
  'wwwwwwwwwwwbbwwwwwwwwwwwwwww',
  'wwwwwwwwwwwbbwwwwwwwwwwwwwww',
  '~~~~~~~~~~~bb~~~~~~~~~~~~~~~',
  'gggggggggggppggggggggggggggg',
  'gggggggggggppggggggggggggggg',
];

export const MAP_TILES = RAW_ROWS.map((row) => row.split(''));

// Objek statis & zona interaksi desa (koordinat grid tile)
export const WORLD_OBJECTS = [
  // Rumah Joglo di kiri atas
  {
    id: 'joglo',
    type: 'building',
    sprite: 'building_joglo',
    x: 6.6,
    z: 5.0,
    width: 5.3,
    height: 4.8,
    shadowRadius: 2.3,
    collider: { minX: 4, maxX: 8, minZ: 2, maxZ: 4 },
    interact: {
      kind: 'joglo_door',
      label: 'Tidur di Joglo',
      tiles: [
        { x: 6, z: 5 },
        { x: 7, z: 5 },
        { x: 6, z: 4 },
        { x: 7, z: 4 },
      ],
    },
  },
  // Warung Bu Sari di kanan atas
  {
    id: 'warung',
    type: 'building',
    sprite: 'building_warung',
    x: 18.5,
    z: 4.9,
    width: 4.8,
    height: 4.4,
    shadowRadius: 2.0,
    collider: { minX: 16, maxX: 20, minZ: 2, maxZ: 4 },
    interact: {
      kind: 'shop',
      npcId: 'bu_sari',
      label: 'Warung Bu Sari',
      tiles: [
        { x: 17, z: 5 },
        { x: 18, z: 5 },
        { x: 19, z: 5 },
        { x: 18, z: 4 },
      ],
    },
  },
  // NPC Bu Sari berdiri ramah di depan warung
  {
    id: 'npc_bu_sari',
    type: 'npc',
    sprite: 'npc_bu_sari',
    x: 18.5,
    z: 5.75,
    width: 1.05,
    height: 1.38,
    shadowRadius: 0.42,
    collider: { minX: 18, maxX: 18, minZ: 5, maxZ: 5 },
    interact: {
      kind: 'shop',
      npcId: 'bu_sari',
      label: 'Bicara: Bu Sari',
      tiles: [
        { x: 18, z: 5 },
        { x: 18, z: 6 },
      ],
    },
  },
  // Sumur Batu di tepi kanan kebun untuk isi ulang air gembor
  {
    id: 'well',
    type: 'prop',
    sprite: 'prop_well',
    x: 20.5,
    z: 11.4,
    width: 2.1,
    height: 2.2,
    shadowRadius: 0.9,
    collider: { minX: 20, maxX: 20, minZ: 11, maxZ: 11 },
    interact: {
      kind: 'well',
      label: 'Isi Air Gembor',
      tiles: [{ x: 20, z: 11 }],
    },
  },
  // Memedi Sawah (orang-orangan sawah bertopi caping) di tepi sawah kiri
  {
    id: 'scarecrow_1',
    type: 'prop',
    sprite: 'prop_scarecrow',
    x: 5.3,
    z: 10.6,
    width: 1.35,
    height: 1.75,
    shadowRadius: 0.45,
    collider: { minX: 5, maxX: 5, minZ: 10, maxZ: 10 },
  },
  // Peti Kayu Panen di samping halaman Joglo & dekat kebun
  {
    id: 'chest_1',
    type: 'prop',
    sprite: 'prop_chest',
    x: 9.7,
    z: 5.4,
    width: 1.15,
    height: 1.05,
    shadowRadius: 0.55,
    collider: { minX: 9, maxX: 9, minZ: 5, maxZ: 5 },
  },
  {
    id: 'chest_2',
    type: 'prop',
    sprite: 'prop_chest',
    x: 19.6,
    z: 13.0,
    width: 1.1,
    height: 1.0,
    shadowRadius: 0.5,
    collider: { minX: 19, maxX: 19, minZ: 13, maxZ: 13 },
  },
  // Obor bambu penerang malam
  { id: 'torch_1', type: 'torch', sprite: 'prop_torch', x: 10.5, z: 5.7, width: 0.65, height: 1.15, collider: null },
  { id: 'torch_2', type: 'torch', sprite: 'prop_torch', x: 15.5, z: 5.7, width: 0.65, height: 1.15, collider: null },
  { id: 'torch_3', type: 'torch', sprite: 'prop_torch', x: 10.5, z: 15.4, width: 0.65, height: 1.15, collider: null },
  { id: 'torch_4', type: 'torch', sprite: 'prop_torch', x: 12.5, z: 15.4, width: 0.65, height: 1.15, collider: null },

  // Pohon Rindang (beringin / mangga) di sekitar desa untuk kesan rimbun cozy
  { id: 'shade_1', type: 'tree', sprite: 'tree_rindang', x: 12.2, z: 3.1, width: 3.1, height: 3.7, shadowRadius: 1.25, collider: { minX: 12, maxX: 12, minZ: 2, maxZ: 2 } },
  { id: 'shade_2', type: 'tree', sprite: 'tree_rindang', x: 2.2, z: 6.4, width: 3.0, height: 3.5, shadowRadius: 1.2, collider: { minX: 1, maxX: 2, minZ: 6, maxZ: 6 } },
  { id: 'shade_3', type: 'tree', sprite: 'tree_rindang', x: 24.4, z: 7.0, width: 3.2, height: 3.8, shadowRadius: 1.3, collider: { minX: 24, maxX: 24, minZ: 6, maxZ: 6 } },
  { id: 'shade_4', type: 'tree', sprite: 'tree_rindang', x: 2.8, z: 14.8, width: 2.9, height: 3.4, shadowRadius: 1.15, collider: { minX: 2, maxX: 2, minZ: 14, maxZ: 14 } },

  // Pohon Kelapa
  { id: 'palm_1', type: 'tree', sprite: 'tree_kelapa', x: 2.0, z: 3.0, width: 3.0, height: 4.1, shadowRadius: 1.0, collider: { minX: 1, maxX: 2, minZ: 3, maxZ: 3 } },
  { id: 'palm_2', type: 'tree', sprite: 'tree_kelapa', x: 24.6, z: 3.2, width: 3.0, height: 4.1, shadowRadius: 1.0, collider: { minX: 24, maxX: 24, minZ: 3, maxZ: 3 } },
  { id: 'palm_3', type: 'tree', sprite: 'tree_kelapa', x: 25.4, z: 14.4, width: 3.0, height: 4.1, shadowRadius: 1.0, collider: { minX: 25, maxX: 25, minZ: 14, maxZ: 14 } },
  { id: 'palm_4', type: 'tree', sprite: 'tree_kelapa', x: 5.5, z: 20.8, width: 3.0, height: 4.1, shadowRadius: 1.0, collider: { minX: 5, maxX: 5, minZ: 20, maxZ: 20 } },
  { id: 'palm_5', type: 'tree', sprite: 'tree_kelapa', x: 21.5, z: 20.8, width: 3.0, height: 4.1, shadowRadius: 1.0, collider: { minX: 21, maxX: 21, minZ: 20, maxZ: 20 } },

  // Pohon Pisang
  { id: 'banana_1', type: 'tree', sprite: 'tree_pisang', x: 1.9, z: 10.6, width: 2.4, height: 2.9, shadowRadius: 0.9, collider: { minX: 1, maxX: 1, minZ: 10, maxZ: 10 } },
  { id: 'banana_2', type: 'tree', sprite: 'tree_pisang', x: 23.4, z: 10.0, width: 2.4, height: 2.9, shadowRadius: 0.9, collider: { minX: 23, maxX: 23, minZ: 9, maxZ: 9 } },
  { id: 'banana_3', type: 'tree', sprite: 'tree_pisang', x: 19.6, z: 15.1, width: 2.4, height: 2.9, shadowRadius: 0.9, collider: { minX: 19, maxX: 19, minZ: 14, maxZ: 14 } },

  // Rumpun Bambu di tepi desa
  { id: 'bamboo_1', type: 'tree', sprite: 'tree_bambu', x: 14.3, z: 2.6, width: 2.5, height: 3.5, shadowRadius: 0.95, collider: { minX: 14, maxX: 14, minZ: 1, maxZ: 2 } },
  { id: 'bamboo_2', type: 'tree', sprite: 'tree_bambu', x: 22.8, z: 2.5, width: 2.5, height: 3.5, shadowRadius: 0.95, collider: { minX: 22, maxX: 22, minZ: 1, maxZ: 2 } },
  { id: 'bamboo_3', type: 'tree', sprite: 'tree_bambu', x: 25.0, z: 10.8, width: 2.5, height: 3.5, shadowRadius: 0.95, collider: { minX: 25, maxX: 25, minZ: 10, maxZ: 10 } },
  { id: 'bamboo_4', type: 'tree', sprite: 'tree_bambu', x: 1.5, z: 13.0, width: 2.4, height: 3.3, shadowRadius: 0.9, collider: { minX: 1, maxX: 1, minZ: 13, maxZ: 13 } },

  // Pagar kayu pedesaan pembatas kebun atas & samping
  { id: 'fence_1', type: 'decor', sprite: 'prop_fence', x: 6.5, z: 8.65, width: 1.05, height: 0.85, collider: null },
  { id: 'fence_2', type: 'decor', sprite: 'prop_fence', x: 7.5, z: 8.65, width: 1.05, height: 0.85, collider: null },
  { id: 'fence_3', type: 'decor', sprite: 'prop_fence', x: 8.5, z: 8.65, width: 1.05, height: 0.85, collider: null },
  { id: 'fence_4', type: 'decor', sprite: 'prop_fence', x: 15.5, z: 8.65, width: 1.05, height: 0.85, collider: null },
  { id: 'fence_5', type: 'decor', sprite: 'prop_fence', x: 16.5, z: 8.65, width: 1.05, height: 0.85, collider: null },
  { id: 'fence_6', type: 'decor', sprite: 'prop_fence', x: 17.5, z: 8.65, width: 1.05, height: 0.85, collider: null },

  // Semak bunga tropis / kamboja (tanpa kolisi)
  { id: 'flower_1', type: 'decor', sprite: 'prop_flower', x: 4.2, z: 5.5, width: 0.95, height: 0.85, collider: null },
  { id: 'flower_2', type: 'decor', sprite: 'prop_flower', x: 9.1, z: 5.8, width: 0.95, height: 0.85, collider: null },
  { id: 'flower_3', type: 'decor', sprite: 'prop_flower', x: 14.2, z: 14.9, width: 0.95, height: 0.85, collider: null },
  { id: 'flower_4', type: 'decor', sprite: 'prop_flower', x: 19.6, z: 9.5, width: 0.95, height: 0.85, collider: null },
  { id: 'flower_5', type: 'decor', sprite: 'prop_flower', x: 8.5, z: 20.5, width: 0.95, height: 0.85, collider: null },
  { id: 'flower_6', type: 'decor', sprite: 'prop_flower', x: 15.5, z: 20.5, width: 0.95, height: 0.85, collider: null },
];

// Ayam kampung & anak ayam yang berjalan santai di sekitar halaman desa
export const AMBIENT_ANIMALS = [
  { id: 'chk_1', sprite: 'animal_chicken_brown', x: 15.2, z: 7.4, width: 0.78, height: 0.78, homeX: 15.5, homeZ: 7.5, radius: 1.9 },
  { id: 'chk_2', sprite: 'animal_chicken_white', x: 20.4, z: 7.8, width: 0.78, height: 0.78, homeX: 20.2, homeZ: 7.8, radius: 1.7 },
  { id: 'chk_3', sprite: 'animal_chick', x: 19.4, z: 8.3, width: 0.48, height: 0.48, homeX: 19.6, homeZ: 8.2, radius: 1.4 },
  { id: 'chk_4', sprite: 'animal_chicken_white', x: 4.5, z: 13.8, width: 0.78, height: 0.78, homeX: 4.6, homeZ: 13.8, radius: 1.5 },
  { id: 'chk_5', sprite: 'animal_chick', x: 5.4, z: 14.2, width: 0.48, height: 0.48, homeX: 5.2, homeZ: 14.2, radius: 1.3 },
];
