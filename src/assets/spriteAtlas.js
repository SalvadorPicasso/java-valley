import * as THREE from 'three';
import {
  createCustomPixelCanvas,
  createPixelTexture,
  flipCanvasHorizontal,
} from './pixelArt.js';
import { renderCustomPlayerCanvas } from './playerCustomizer.js';
import {
  NPC_APPEARANCES,
  recolorSideWalkCanvas,
  renderPixelCharacter,
} from './characterModel.js';

function makeSeededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Palet hangat bergaya cozy pixel-art (seperti referensi)
const C = {
  outline: '#2b1a10',
  grassA: '#6ab444',
  grassB: '#5ea63b',
  grassLight: '#85cc54',
  grassDark: '#47842c',
  grassLeaf: '#9be062',
  farmBase: '#72b84a',
  farmDark: '#559437',
  clover: '#3e7726',
  pathBase: '#d6ae72',
  pathMid: '#c4975a',
  pathLight: '#e6c68f',
  pathEdge: '#a67b46',
  stoneLight: '#b9c0c4',
  stoneMid: '#8f989e',
  stoneDark: '#626a70',
  soilDry: '#9c6639',
  soilDryHi: '#b57b47',
  soilDryDark: '#6e4220',
  soilWet: '#59371e',
  soilWetHi: '#6f482b',
  soilWetDark: '#3b2211',
  waterDeep: '#246d91',
  waterMid: '#3792bd',
  waterLight: '#6ad0e6',
  waterHi: '#cbf6f8',
  woodLight: '#b57c45',
  woodMid: '#8a572c',
  woodDark: '#5c3618',
};

function buildTiles() {
  const grass = (seed, isFarm) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      const rand = makeSeededRandom(seed);
      px(0, 0, 32, 32, isFarm ? C.farmBase : seed % 2 === 0 ? C.grassA : C.grassB);
      // Bercak tekstur rumput halus
      for (let i = 0; i < 42; i++) {
        const x = Math.floor(rand() * 31);
        const y = Math.floor(rand() * 31);
        const r = rand();
        px(x, y, r > 0.7 ? 2 : 1, r > 0.6 ? 2 : 1, r > 0.5 ? C.grassLight : isFarm ? C.farmDark : C.grassDark);
      }
      // Helai rumput bergaya cozy
      for (let i = 0; i < 5; i++) {
        const x = 2 + Math.floor(rand() * 27);
        const y = 3 + Math.floor(rand() * 26);
        px(x, y, 1, 2, C.grassDark);
        px(x + 1, y - 1, 1, 2, C.grassLeaf);
        px(x + 2, y, 1, 2, C.grassDark);
      }
      // Sesekali semanggi atau bunga liar mungil
      if (!isFarm && seed % 3 === 0) {
        const fx = 6 + Math.floor(rand() * 20);
        const fy = 6 + Math.floor(rand() * 20);
        px(fx, fy - 1, 1, 1, '#fff8e2');
        px(fx - 1, fy, 1, 1, '#fff8e2');
        px(fx + 1, fy, 1, 1, '#fff8e2');
        px(fx, fy + 1, 1, 1, '#fff8e2');
        px(fx, fy, 1, 1, '#f4c430');
      } else if (!isFarm && seed % 5 === 0) {
        const cx = 8 + Math.floor(rand() * 16);
        const cy = 8 + Math.floor(rand() * 16);
        px(cx, cy, 2, 2, C.clover);
        px(cx + 2, cy - 1, 2, 2, C.grassDark);
        px(cx + 1, cy + 2, 2, 2, C.clover);
      }
    });

  const path = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    const rand = makeSeededRandom(101);
    px(0, 0, 32, 32, C.pathBase);
    for (let i = 0; i < 55; i++) {
      const x = Math.floor(rand() * 30);
      const y = Math.floor(rand() * 30);
      const r = rand();
      px(x, y, r > 0.6 ? 2 : 1, 1, r > 0.65 ? C.pathLight : r > 0.3 ? C.pathMid : C.pathEdge);
    }
    // Kerikil halus
    px(6, 9, 3, 2, C.stoneMid); px(6, 9, 2, 1, C.stoneLight);
    px(22, 20, 3, 2, C.stoneMid); px(22, 20, 2, 1, C.stoneLight);
    px(13, 25, 2, 1, C.stoneDark);
  });

  // Tanah cangkul rapi bergaris seperti ilustrasi referensi!
  const soil = (wet) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      const base = wet ? C.soilWet : C.soilDry;
      const hi = wet ? C.soilWetHi : C.soilDryHi;
      const dark = wet ? C.soilWetDark : C.soilDryDark;
      // Bingkai rumput & batu kecil lembut di sudut
      px(0, 0, 32, 32, C.grassDark);
      px(1, 1, 30, 30, C.outline);
      px(2, 2, 28, 28, base);
      // 4 alur tanah membujur rapi dengan highlight atas
      for (let ry = 4; ry <= 24; ry += 6) {
        px(3, ry, 26, 2, dark);
        px(3, ry + 2, 26, 2, hi);
        px(4, ry + 2, 8, 1, wet ? '#845938' : '#c78c56');
        px(16, ry + 2, 10, 1, wet ? '#845938' : '#c78c56');
      }
      if (wet) {
        // Kilau air halus di alur basah
        px(6, 5, 5, 1, C.waterLight);
        px(19, 17, 6, 1, C.waterLight);
        px(9, 23, 4, 1, C.waterMid);
      }
    });

  // Tepi batu kali (cobblestone)
  const bank = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, C.grassB);
    px(0, 5, 32, 22, C.outline);
    px(0, 6, 32, 20, C.stoneDark);
    const stones = [
      [1, 7, 9, 8], [11, 7, 10, 8], [22, 7, 9, 8],
      [0, 16, 7, 9], [8, 16, 11, 9], [20, 16, 11, 9],
    ];
    for (const [sx, sy, sw, sh] of stones) {
      px(sx, sy, sw, sh, C.stoneMid);
      px(sx + 1, sy, sw - 2, 2, C.stoneLight);
      px(sx, sy + sh - 2, sw, 1, C.stoneDark);
    }
  });

  // Cobblestone tepi kebun (border batu bundar kecil persis seperti referensi!)
  const cobbleEdge = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, C.grassA);
    const pebbles = [
      [2, 2, 6, 4], [10, 1, 6, 5], [18, 2, 7, 4], [26, 2, 5, 4],
      [1, 26, 7, 4], [10, 26, 6, 5], [18, 26, 7, 4], [26, 26, 5, 4],
    ];
    for (const [x, y, w, h] of pebbles) {
      px(x, y, w, h, C.outline);
      px(x + 1, y + 1, w - 2, h - 2, C.stoneMid);
      px(x + 1, y + 1, w - 3, 1, C.stoneLight);
    }
  });

  const water = (frame) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      px(0, 0, 32, 32, C.waterMid);
      const off = frame * 6;
      for (let y = 3; y < 30; y += 7) {
        const x1 = (off + y * 2) % 24;
        px(x1, y, 7, 2, C.waterLight);
        px((x1 + 12) % 25, y + 3, 6, 2, C.waterDeep);
      }
      px((4 + off) % 26, 9, 4, 1, C.waterHi);
      px((18 + off) % 26, 22, 5, 1, C.waterHi);
    });

  const bridge = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, C.waterMid);
    px(1, 0, 30, 32, C.outline);
    px(2, 0, 28, 32, C.woodMid);
    for (let y = 0; y < 32; y += 6) {
      px(2, y, 28, 1, C.woodDark);
      px(3, y + 1, 26, 2, C.woodLight);
    }
    // Pagar kayu samping jembatan
    px(0, 0, 4, 32, C.outline);
    px(1, 0, 2, 32, C.woodLight);
    px(28, 0, 4, 32, C.outline);
    px(29, 0, 2, 32, C.woodLight);
    px(0, 6, 4, 2, C.woodDark); px(28, 6, 4, 2, C.woodDark);
    px(0, 20, 4, 2, C.woodDark); px(28, 20, 4, 2, C.woodDark);
  });

  // Tile biome tambahan untuk 5 zona Kepulauan Nusantara
  const sand = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    const rand = makeSeededRandom(202);
    px(0, 0, 32, 32, '#f0d48f');
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(rand() * 31);
      const y = Math.floor(rand() * 31);
      px(x, y, 2, 1, rand() > 0.5 ? '#f8e5b4' : '#d8b66c');
    }
    // Kerang/bintang kecil
    px(7, 12, 2, 2, '#f4a28c');
    px(21, 22, 2, 1, '#fff8e2');
  });

  const ocean = (frame) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      px(0, 0, 32, 32, '#2295b8');
      const off = frame * 6;
      for (let y = 3; y < 30; y += 7) {
        const x1 = (off + y * 2) % 24;
        px(x1, y, 8, 2, '#4cc3de');
        px((x1 + 14) % 24, y + 3, 6, 2, '#1a7091');
      }
      px((3 + off) % 25, 8, 6, 1, '#d8f9fc');
      px((16 + off) % 24, 21, 7, 1, '#d8f9fc');
    });

  const dock = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, C.woodMid);
    for (let y = 0; y < 32; y += 6) {
      px(0, y, 32, 1, C.outline);
      px(0, y + 1, 32, 2, C.woodLight);
      px(0, y + 4, 32, 1, C.woodDark);
    }
    // Paku besi kecil
    for (let y = 2; y < 30; y += 6) {
      px(3, y, 2, 2, '#3a3430');
      px(27, y, 2, 2, '#3a3430');
    }
  });

  const volcanic = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    const rand = makeSeededRandom(309);
    px(0, 0, 32, 32, '#7d685c');
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(rand() * 30);
      const y = Math.floor(rand() * 30);
      const r = rand();
      px(x, y, r > 0.7 ? 2 : 1, 1, r > 0.6 ? '#998273' : '#57463e');
    }
    px(8, 10, 3, 2, '#433834'); px(8, 10, 2, 1, '#66574f');
    px(21, 22, 4, 2, '#433834'); px(21, 22, 3, 1, '#8c776b');
  });

  const candiFloor = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, '#777e80');
    px(0, 0, 32, 1, '#4c5254'); px(0, 16, 32, 1, '#4c5254');
    px(0, 0, 1, 32, '#4c5254'); px(16, 0, 1, 32, '#4c5254');
    px(2, 2, 12, 2, '#9ba3a6'); px(18, 18, 12, 2, '#9ba3a6');
    // Lumut hijau tua di sudut batu
    px(1, 13, 5, 3, '#4c7a38'); px(25, 1, 5, 3, '#588c3e');
  });

  const cobblePath = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, '#c7b08a');
    const blocks = [
      [1, 1, 13, 9], [16, 1, 15, 9],
      [1, 12, 9, 9], [12, 12, 11, 9], [25, 12, 6, 9],
      [1, 23, 14, 8], [17, 23, 14, 8],
    ];
    for (const [x, y, w, h] of blocks) {
      px(x, y, w, h, '#7f786e');
      px(x + 1, y + 1, w - 2, h - 2, '#bdb4a4');
      px(x + 1, y + 1, w - 3, 2, '#dad2c2');
    }
  });

  const onsen = (frame) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      px(0, 0, 32, 32, '#78c9d4');
      const off = frame * 5;
      px((3 + off) % 24, 7, 9, 2, '#c4f2f7');
      px((14 + off) % 22, 19, 8, 2, '#e6fcff');
      px((6 + off) % 24, 25, 6, 2, '#51a9ba');
    });

  const rail = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    px(0, 0, 32, 32, '#6d5b51');
    for (let y = 2; y < 32; y += 6) {
      px(4, y, 24, 3, C.outline);
      px(5, y + 1, 22, 1, C.woodLight);
    }
    px(7, 0, 3, 32, '#404448'); px(8, 0, 1, 32, '#b9c2c7');
    px(22, 0, 3, 32, '#404448'); px(23, 0, 1, 32, '#b9c2c7');
  });

  return {
    tile_grass_0: grass(12, false),
    tile_grass_1: grass(29, false),
    tile_grass_2: grass(36, false),
    tile_farm_grass: grass(42, true),
    tile_path: path,
    tile_cobble: cobblePath,
    tile_bank: bank,
    tile_cobble_edge: cobbleEdge,
    tile_water_0: water(0),
    tile_water_1: water(1),
    tile_bridge: bridge,
    tile_soil_dry: soil(false),
    tile_soil_wet: soil(true),
    tile_sand: sand,
    tile_ocean_0: ocean(0),
    tile_ocean_1: ocean(1),
    tile_dock: dock,
    tile_volcanic: volcanic,
    tile_candi: candiFloor,
    tile_onsen_0: onsen(0),
    tile_onsen_1: onsen(1),
    tile_rail: rail,
  };
}

function buildFallbackSprites() {
  // Fallback tajam 32x32 bila ada sprite yang belum ter-generate (mis. singkong, fence, bush, torch)
  const seedBag = (accent, labelTint) =>
    createCustomPixelCanvas(24, 24, (_ctx, px) => {
      px(6, 3, 12, 4, C.outline);
      px(7, 4, 10, 2, '#e8cb84');
      px(4, 6, 16, 15, C.outline);
      px(5, 7, 14, 13, '#d1a862');
      px(6, 8, 12, 2, '#ecd192');
      px(6, 10, 12, 8, '#fbf3dd');
      px(8, 11, 8, 6, accent);
      px(10, 12, 4, 2, labelTint);
    });

  const singkong = createCustomPixelCanvas(32, 32, (_ctx, px) => {
    // Umbi singkong bulat gemuk di pangkal tanah
    px(10, 24, 12, 6, C.outline);
    px(11, 25, 10, 4, '#a66b3c');
    px(12, 25, 6, 2, '#d19866');
    // Batang kayu
    px(14, 13, 4, 12, C.outline);
    px(15, 13, 2, 12, '#8b5a2b');
    // Daun menjari organik melingkar (bukan balok)
    const leaf = (x, y, rx, ry, col) => {
      for (let dy = -ry; dy <= ry; dy++) {
        for (let dx = -rx; dx <= rx; dx++) {
          if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
            px(x + dx, y + dy, 1, 1, col);
          }
        }
      }
    };
    leaf(16, 10, 10, 6, C.outline);
    leaf(10, 12, 6, 4, C.outline);
    leaf(22, 12, 6, 4, C.outline);
    leaf(16, 10, 9, 5, C.grassDark);
    leaf(10, 12, 5, 3, C.grassA);
    leaf(22, 12, 5, 3, C.grassA);
    leaf(16, 9, 7, 4, C.grassA);
    leaf(15, 7, 4, 2, C.grassLight);
  });

  const makeSprout = (stage, accent) =>
    createCustomPixelCanvas(32, 32, (_ctx, px) => {
      const leaf = (x, y, rx, ry, col) => {
        for (let dy = -ry; dy <= ry; dy++) {
          for (let dx = -rx; dx <= rx; dx++) {
            if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
              px(x + dx, y + dy, 1, 1, col);
            }
          }
        }
      };
      if (stage === 0) {
        // Bibit baru tumbuh mungil
        px(15, 24, 2, 4, C.outline);
        leaf(12, 23, 3, 2, C.outline); leaf(12, 23, 2, 1, C.grassLight);
        leaf(19, 23, 3, 2, C.outline); leaf(19, 23, 2, 1, C.grassA);
      } else if (stage === 1) {
        // Tunas hijau segar organik
        px(15, 19, 2, 9, C.outline);
        px(15, 19, 2, 8, C.grassDark);
        leaf(11, 18, 5, 3, C.outline); leaf(11, 18, 4, 2, C.grassA);
        leaf(20, 17, 5, 3, C.outline); leaf(20, 17, 4, 2, C.grassLight);
        leaf(16, 14, 4, 3, C.outline); leaf(16, 14, 3, 2, C.grassLight);
      } else {
        // Tanaman muda berbunga/berbuah kecil organik
        px(14, 15, 4, 13, C.outline);
        px(15, 15, 2, 12, C.grassDark);
        leaf(16, 13, 9, 6, C.outline);
        leaf(10, 15, 5, 4, C.outline);
        leaf(22, 15, 5, 4, C.outline);
        leaf(16, 13, 8, 5, C.grassDark);
        leaf(10, 15, 4, 3, C.grassA);
        leaf(22, 15, 4, 3, C.grassA);
        leaf(16, 11, 6, 4, C.grassA);
        leaf(15, 9, 4, 2, C.grassLight);
        px(10, 14, 2, 2, accent);
        px(19, 13, 2, 2, accent);
        px(15, 16, 2, 2, accent);
      }
    });

  const fence = createCustomPixelCanvas(32, 24, (_ctx, px) => {
    // Dua tiang pagar kayu pedesaan hangat dengan outline cokelat rapi
    px(2, 5, 6, 18, C.outline);
    px(3, 6, 4, 16, C.woodMid);
    px(3, 6, 2, 15, C.woodLight);
    px(24, 5, 6, 18, C.outline);
    px(25, 6, 4, 16, C.woodMid);
    px(25, 6, 2, 15, C.woodLight);
    // Palang horizontal atas & bawah
    px(0, 8, 32, 4, C.outline);
    px(1, 9, 30, 2, C.woodLight);
    px(0, 15, 32, 4, C.outline);
    px(1, 16, 30, 2, C.woodMid);
    px(1, 16, 30, 1, C.woodLight);
  });

  const flower = createCustomPixelCanvas(32, 26, (_ctx, px) => {
    // Semak bulat tropis organik berbunga merah & putih-kuning (bukan kotak)
    const blob = (cx, cy, rx, ry, col) => {
      for (let dy = -ry; dy <= ry; dy++) {
        for (let dx = -rx; dx <= rx; dx++) {
          if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
            px(cx + dx, cy + dy, 1, 1, col);
          }
        }
      }
    };
    blob(16, 16, 11, 8, C.outline);
    blob(9, 18, 6, 5, C.outline);
    blob(23, 18, 6, 5, C.outline);
    blob(16, 10, 7, 5, C.outline);

    blob(16, 16, 10, 7, C.grassDark);
    blob(9, 18, 5, 4, C.grassDark);
    blob(23, 18, 5, 4, C.grassDark);
    blob(16, 10, 6, 4, C.grassA);

    blob(15, 14, 8, 5, C.grassA);
    blob(9, 16, 4, 3, C.grassA);
    blob(22, 16, 4, 3, C.grassA);
    blob(14, 9, 4, 2, C.grassLight);
    blob(19, 12, 3, 2, C.grassLight);

    const blossoms = [
      [10, 15, '#e63946', '#ff9b8f'],
      [18, 11, '#fff7dc', '#f4c430'],
      [22, 17, '#e63946', '#ff9b8f'],
      [14, 18, '#fff7dc', '#f4c430'],
      [12, 10, '#e63946', '#ff9b8f'],
    ];
    for (const [bx, by, c1, c2] of blossoms) {
      px(bx, by, 3, 3, c1);
      px(bx + 1, by + 1, 1, 1, c2);
    }
  });

  const makeTorch = (frame) =>
    createCustomPixelCanvas(16, 28, (_ctx, px) => {
      px(6, 12, 4, 14, C.outline);
      px(7, 13, 2, 12, C.woodLight);
      px(5, 11, 6, 3, C.outline);
      px(6, 12, 4, 1, C.woodDark);
      const shift = frame === 0 ? 0 : 1;
      px(5, 5 + shift, 6, 6, '#e66c22');
      px(6, 3 + (1 - shift), 4, 7, '#f4c430');
      px(7, 6, 2, 3, '#fff6a6');
    });

  const hoe = createCustomPixelCanvas(24, 24, (_ctx, px) => {
    for (let i = 0; i < 14; i++) {
      px(4 + i, 18 - i, 3, 3, C.outline);
      px(5 + i, 18 - i, 2, 2, C.woodLight);
    }
    px(13, 3, 8, 5, C.outline);
    px(14, 4, 6, 3, C.stoneLight);
    px(16, 7, 4, 4, C.outline);
    px(17, 7, 2, 3, C.stoneMid);
  });

  const can = createCustomPixelCanvas(24, 24, (_ctx, px) => {
    px(5, 9, 12, 10, C.outline);
    px(6, 10, 10, 8, '#3f8c4e');
    px(6, 10, 10, 2, '#64ba6f');
    px(4, 7, 3, 6, C.outline);
    px(7, 6, 7, 3, C.outline);
    px(16, 8, 5, 3, C.outline);
    px(17, 9, 4, 2, '#64ba6f');
    px(20, 7, 2, 4, C.stoneLight);
  });

  const cropIcon = (primary, hi, dark) =>
    createCustomPixelCanvas(24, 24, (_ctx, px) => {
      // Umbi singkong / ikon panen bergaya cozy (bukan kotak kaku)
      px(3, 11, 14, 7, C.outline);
      px(4, 12, 12, 5, primary);
      px(5, 13, 10, 2, hi);
      px(4, 16, 12, 1, dark);
      px(8, 6, 13, 7, C.outline);
      px(9, 7, 11, 5, primary);
      px(10, 8, 9, 2, hi);
      px(10, 11, 9, 1, dark);
    });

  return {
    tool_hoe: hoe,
    tool_watering_can: can,
    seed_padi: seedBag('#f4c430', '#fff08a'),
    seed_cabai: seedBag('#e63946', '#ff9b8f'),
    seed_singkong: seedBag('#a56f42', '#e0b084'),
    seed_jagung: seedBag('#ffd84d', '#fff6a8'),

    crop_padi_0: makeSprout(0, '#f4c430'),
    crop_padi_1: makeSprout(1, '#f4c430'),
    crop_padi_2: makeSprout(2, '#f4c430'),
    crop_padi_3: cropIcon('#f4c430', '#fff08a', '#c98c1c'),
    crop_padi: cropIcon('#f4c430', '#fff08a', '#c98c1c'),

    crop_cabai_0: makeSprout(0, '#e63946'),
    crop_cabai_1: makeSprout(1, '#e63946'),
    crop_cabai_2: makeSprout(2, '#fff8e2'),
    crop_cabai_3: cropIcon('#e63946', '#ff8c7a', '#9c1c26'),
    crop_cabai: cropIcon('#e63946', '#ff8c7a', '#9c1c26'),

    crop_singkong_0: makeSprout(0, '#c89262'),
    crop_singkong_1: makeSprout(1, '#c89262'),
    crop_singkong_2: makeSprout(2, '#c89262'),
    crop_singkong_3: singkong,
    crop_singkong: cropIcon('#a56f42', '#d7a170', '#6d4525'),

    crop_jagung_0: makeSprout(0, '#ffd84d'),
    crop_jagung_1: makeSprout(1, '#ffd84d'),
    crop_jagung_2: makeSprout(2, '#ffd84d'),
    crop_jagung_3: cropIcon('#ffd84d', '#fff7a8', '#cf931d'),
    crop_jagung: cropIcon('#ffd84d', '#fff7a8', '#cf931d'),

    prop_fence: fence,
    prop_flower: flower,
    prop_torch_0: makeTorch(0),
    prop_torch_1: makeTorch(1),

    // Placeholder awal sebelum PNG high-detail selesai dimuat
    building_joglo: createCustomPixelCanvas(32, 32, (_ctx, px) => px(4, 10, 24, 18, '#b84a32')),
    building_warung: createCustomPixelCanvas(32, 32, (_ctx, px) => px(4, 10, 24, 18, '#8a572c')),
    player_down_0: makeSprout(2, '#2f5d8a'),
    player_down_1: makeSprout(2, '#2f5d8a'),
    player_up_0: makeSprout(2, '#2f5d8a'),
    player_up_1: makeSprout(2, '#2f5d8a'),
    player_left_0: makeSprout(2, '#2f5d8a'),
    player_left_1: makeSprout(2, '#2f5d8a'),
    player_right_0: makeSprout(2, '#2f5d8a'),
    player_right_1: makeSprout(2, '#2f5d8a'),
    npc_bu_sari: makeSprout(2, '#e63946'),
    tree_rindang: makeSprout(2, '#47842c'),
    tree_kelapa: makeSprout(2, '#47842c'),
    tree_pisang: makeSprout(2, '#6ab444'),
    tree_bambu: makeSprout(2, '#6ab444'),
    prop_well: cropIcon('#8f989e', '#6ad0e6', '#535b61'),
    prop_scarecrow: cropIcon('#c89b54', '#e6c97a', '#8a572c'),
    prop_chest: cropIcon('#8a572c', '#b57c45', '#5c3618'),
    animal_chicken_brown: cropIcon('#a85d34', '#d88855', '#6e3a1f'),
    animal_chicken_white: cropIcon('#f7f2e7', '#ffffff', '#d0c4ad'),
    animal_chick: cropIcon('#f4c430', '#fff08a', '#d6971c'),
  };
}

// Daftar sprite PNG high-detail yang dimuat dari public/assets/sprites/
const HD_SPRITES = [
  'building_joglo',
  'building_warung',
  'building_balai',
  'player_front',
  'npc_bu_sari',
  'npc_pak_darma',
  'npc_mbah_tarno',
  'npc_raka',
  'npc_ayu',
  'npc_bima',
  'tree_rindang',
  'tree_kelapa',
  'tree_pisang',
  'tree_bambu',
  'prop_well',
  'prop_scarecrow',
  'prop_chest',
  'animal_chicken_brown',
  'animal_chick',
  'crop_padi_3',
  'crop_cabai_3',
  'crop_jagung_3',
  'tool_hoe',
  'tool_scythe',
  'tool_watering_can',
  'tool_axe',
  'tool_pickaxe',
  'tool_fishing_rod',
  'char_side_0',
  'char_side_1',
  'char_side_2',
  'char_side_3',
];

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function imageToCanvas(img, flipX = false) {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, 0, 0);
  return canvas;
}

// Buat varian ayam kampung putih dari sprite ayam cokelat HD supaya art-style 100% seragam!
function recolorToWhiteChicken(sourceCanvas) {
  const canvas = document.createElement('canvas');
  canvas.width = sourceCanvas.width;
  canvas.height = sourceCanvas.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  const w = canvas.width;
  const h = canvas.height;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 20) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isOutline = lum < 68;
      const isRedComb = y < h * 0.42 && r > 155 && g < 85 && b < 85;
      const isFeet = y > h * 0.78;
      if (isOutline || isRedComb || isFeet) continue;
      // Ubah seluruh bulu cokelat menjadi putih krem bersih dengan shading lembut
      const shade = Math.min(254, Math.max(195, lum * 1.15 + 98));
      d[i] = Math.round(shade);
      d[i + 1] = Math.round(shade * 0.985);
      d[i + 2] = Math.round(shade * 0.94);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export class SpriteAtlas {
  constructor() {
    this.canvases = {};
    this.textures = {};
    this.dataUrls = {};
    this._buildProceduralBase();
  }

  _buildProceduralBase() {
    const base = { ...buildTiles(), ...buildFallbackSprites() };
    for (const [name, canvas] of Object.entries(base)) {
      this.canvases[name] = canvas;
      this.textures[name] = createPixelTexture(canvas);
      this.dataUrls[name] = canvas.toDataURL('image/png');
    }
  }

  _registerCanvas(name, canvas) {
    this.canvases[name] = canvas;
    if (this.textures[name]) {
      this.textures[name].dispose();
    }
    this.textures[name] = createPixelTexture(canvas);
    this.dataUrls[name] = canvas.toDataURL('image/png');
  }

  async loadHighDetailSprites() {
    const loaded = new Map();
    await Promise.all(
      HD_SPRITES.map(async (name) => {
        try {
          const img = await loadImage(`./assets/sprites/${name}.png`);
          loaded.set(name, img);
        } catch {
          // Gunakan fallback prosedural jika file belum tersedia
        }
      }),
    );

    for (const [name, img] of loaded.entries()) {
      const canvas = imageToCanvas(img);
      this._registerCanvas(name, canvas);
    }

    // Simpan 4 frame jalan menyamping asli dari gambar user (`char_side_0..3.png`)
    this.baseSideFrames = [];
    for (let i = 0; i < 4; i++) {
      if (loaded.has(`char_side_${i}`)) {
        this.baseSideFrames.push(imageToCanvas(loaded.get(`char_side_${i}`)));
      }
    }

    // Terapkan model 16x30 Nusantara yang seragam ke seluruh 6 NPC!
    for (const [npcId, appearance] of Object.entries(NPC_APPEARANCES)) {
      this._registerCanvas(`npc_${npcId}`, renderPixelCharacter('down', 0, appearance));
    }

    // Terapkan model karakter awal ke pemain (menggunakan 4 arah & 4 frame jalan samping)
    this.basePlayerCanvas = loaded.has('player_front') ? imageToCanvas(loaded.get('player_front')) : null;
    this.applyPlayerAppearance({});

    // Buat varian ayam kampung putih seragam dari sprite ayam cokelat HD
    if (loaded.has('animal_chicken_brown')) {
      const brown = imageToCanvas(loaded.get('animal_chicken_brown'));
      const white = recolorToWhiteChicken(brown);
      this._registerCanvas('animal_chicken_white', flipCanvasHorizontal(white));
    }

    // Gunakan icon crop HD di menu Warung Bu Sari bila tersedia
    for (const cropId of ['padi', 'cabai', 'jagung']) {
      if (loaded.has(`crop_${cropId}_3`)) {
        this._registerCanvas(`crop_${cropId}`, imageToCanvas(loaded.get(`crop_${cropId}_3`)));
      }
    }
  }

  getCustomPlayerCanvas(appearance, direction = 'down', frame = 0) {
    if (direction === 'right' || direction === 'left') {
      if (this.baseSideFrames && this.baseSideFrames.length > 0) {
        const src = this.baseSideFrames[frame % this.baseSideFrames.length];
        const rightCanvas = recolorSideWalkCanvas(src, appearance || {});
        return direction === 'left' ? flipCanvasHorizontal(rightCanvas) : rightCanvas;
      }
    }
    return renderPixelCharacter(direction, frame, appearance || {});
  }

  applyPlayerAppearance(appearance = {}) {
    // Depan & belakang (2 frame) menggunakan model 16x30 Nusantara yang seragam
    this._registerCanvas('player_down_0', renderPixelCharacter('down', 0, appearance));
    this._registerCanvas('player_down_1', renderPixelCharacter('down', 1, appearance));
    this._registerCanvas('player_up_0', renderPixelCharacter('up', 0, appearance));
    this._registerCanvas('player_up_1', renderPixelCharacter('up', 1, appearance));

    // Kiri & kanan (4 frame jalan menyamping asli dari gambar user!)
    if (this.baseSideFrames && this.baseSideFrames.length === 4) {
      for (let i = 0; i < 4; i++) {
        const rightCanvas = recolorSideWalkCanvas(this.baseSideFrames[i], appearance);
        const leftCanvas = flipCanvasHorizontal(rightCanvas);
        this._registerCanvas(`player_right_${i}`, rightCanvas);
        this._registerCanvas(`player_left_${i}`, leftCanvas);
      }
    } else {
      const fb = renderCustomPlayerCanvas(this.basePlayerCanvas, appearance);
      const fbFlip = flipCanvasHorizontal(fb);
      for (let i = 0; i < 4; i++) {
        this._registerCanvas(`player_right_${i}`, fb);
        this._registerCanvas(`player_left_${i}`, fbFlip);
      }
    }
  }

  getTexture(name) {
    return this.textures[name] || this.textures.tile_grass_0;
  }

  getDataUrl(name) {
    return this.dataUrls[name] || '';
  }

  dispose() {
    for (const texture of Object.values(this.textures)) {
      texture.dispose();
    }
  }
}
