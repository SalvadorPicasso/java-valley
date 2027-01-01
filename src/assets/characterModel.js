// Model karakter 16x30 bergaya Stardew Valley / Pangsi Nusantara (100% serasi dengan char_side_0..3.png user)
// Kode karakter matriks:
// '.' = transparan
// 'o' = outline cokelat-merah hangat (#3d1d18)
// 'C' = caping terang (#f0cb6c) | 'c' = caping sedang (#cf9d49) | 'a' = caping gelap (#8e6026)
// 'h' = rambut utama (hairColor) | 'H' = bayangan rambut
// 's' = kulit terang (#f4be94) | 'S' = kulit bayangan (#d4936b)
// 'w' = putih mata | 'e' = iris mata (eyeColor)
// 't' = baju / pangsi utama (shirtColor) | 'T' = bayangan baju
// 'l' = selendang / sabuk lurik utama (sashColor) | 'L' = selendang gelap
// 'p' = celana / rok (pantsColor) | 'P' = bayangan celana
// 'f' = sandal / sepatu (#4f2d1a)
// 'M' = kumis putih/abu (opsional) | 'B' = bunga melati (opsional)

const FRONT_IDLE = [
  '.......oo.......',
  '......oCCo......',
  '.....oCCCCo.....',
  '....oCCCcCCo....',
  '...oCCcCCCcCo...',
  '..oCcCCCCcCCCo..',
  '.oCCcCCcCCCcCCo.',
  'oCccccCCcCCcccCo',
  'ooaaoohhhhooaaoo',
  '...ohhhhhhhho...',
  '...ohssssssho...',
  '...oSweSSewSo...',
  '...oSweSSewSo...',
  '...oSssssssSo...',
  '....oSssssSo....',
  '.....oSSSSo.....',
  '....otttllto....',
  '...ottTTllTto...',
  '..otttTllTTtto..',
  '..osttllTTttso..',
  '..ostTlTTtTtso..',
  '..ooTTlTTTTToo..',
  '...opppPPpppo...',
  '...oppP..Pppo...',
  '...oppP..Pppo...',
  '...oSSo..oSSo...',
  '...offo..offo...',
  '...oooo..oooo...',
];

const FRONT_WALK = [
  '.......oo.......',
  '......oCCo......',
  '.....oCCCCo.....',
  '....oCCCcCCo....',
  '...oCCcCCCcCo...',
  '..oCcCCCCcCCCo..',
  '.oCCcCCcCCCcCCo.',
  'oCccccCCcCCcccCo',
  'ooaaoohhhhooaaoo',
  '...ohhhhhhhho...',
  '...ohssssssho...',
  '...oSweSSewSo...',
  '...oSweSSewSo...',
  '...oSssssssSo...',
  '....oSssssSo....',
  '.....oSSSSo.....',
  '....otttllto....',
  '...ottTTllTto...',
  '..otttTllTTtto..',
  '..osttllTTttso..',
  '...oTTlTTTTTo...',
  '...opppPPpppo...',
  '..opppP..Ppppo..',
  '..oppP....Pppo..',
  '..oSSo....oSSo..',
  '..offo....offo..',
  '..oooo....oooo..',
  '................',
];

const BACK_IDLE = [
  '.......oo.......',
  '......oCCo......',
  '.....oCCCCo.....',
  '....oCCCcCCo....',
  '...oCCcCCCcCo...',
  '..oCcCCCCcCCCo..',
  '.oCCcCCcCCCcCCo.',
  'oCccccCCcCCcccCo',
  'ooaaoohhhhooaaoo',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...oHHHHHHHHo...',
  '...ohhhhhhhho...',
  '....oHHHHHHo....',
  '.....oSSSSo.....',
  '....otttllto....',
  '...ottTTllTto...',
  '..otttTllTTtto..',
  '..osttllTTttso..',
  '..ostTlTTtTtso..',
  '..ooTTlTTTTToo..',
  '...opppPPpppo...',
  '...oppP..Pppo...',
  '...oppP..Pppo...',
  '...oSSo..oSSo...',
  '...offo..offo...',
  '...oooo..oooo...',
];

const BACK_WALK = [
  '.......oo.......',
  '......oCCo......',
  '.....oCCCCo.....',
  '....oCCCcCCo....',
  '...oCCcCCCcCo...',
  '..oCcCCCCcCCCo..',
  '.oCCcCCcCCCcCCo.',
  'oCccccCCcCCcccCo',
  'ooaaoohhhhooaaoo',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...ohhhhhhhho...',
  '...oHHHHHHHHo...',
  '...ohhhhhhhho...',
  '....oHHHHHHo....',
  '.....oSSSSo.....',
  '....otttllto....',
  '...ottTTllTto...',
  '..otttTllTTtto..',
  '..osttllTTttso..',
  '...oTTlTTTTTo...',
  '...opppPPpppo...',
  '..opppP..Ppppo..',
  '..oppP....Pppo..',
  '..oSSo....oSSo..',
  '..offo....offo..',
  '..oooo....oooo..',
  '................',
];

function hexToRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function shade(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${c(r * factor)},${c(g * factor)},${c(b * factor)})`;
}

function buildPalette(cfg) {
  const hair = cfg.hairColor || '#4a2e1d';
  const eye = cfg.eyeColor || '#3c2114';
  const shirt = cfg.shirtColor || '#262533';
  const pants = cfg.pantsColor || '#21202c';
  const sash = cfg.sashColor || '#c23a32';
  const hatBase = cfg.hatColor || '#e2b55c';
  const skin = cfg.skinColor || '#f4be94';

  return {
    '.': null,
    o: '#3b1c17',
    C: shade(hatBase, 1.08),
    c: shade(hatBase, 0.88),
    a: shade(hatBase, 0.62),
    h: hair,
    H: shade(hair, 0.72),
    s: skin,
    S: shade(skin, 0.82),
    w: '#fffcf4',
    e: eye,
    t: shirt,
    T: shade(shirt, 0.74),
    l: sash,
    L: shade(sash, 0.68),
    p: pants,
    P: shade(pants, 0.72),
    f: '#4f2c1b',
  };
}

/**
 * Menggambar matriks karakter 16x28 ke kanvas 64x96 (skala piksel ~3.2x, kaki rata di y=94)
 * sehingga proporsi & ketajaman 100% seragam dengan char_side_0..3.png user!
 */
export function renderPixelCharacter(direction, frame, appearance = {}) {
  const style = appearance.hairStyle || 'caping';
  let rows;
  if (direction === 'up') {
    rows = frame % 2 === 1 ? BACK_WALK : BACK_IDLE;
  } else {
    rows = frame % 2 === 1 ? FRONT_WALK : FRONT_IDLE;
  }

  const pal = buildPalette(appearance);
  const scale = 3;
  const gridW = 16;
  const gridH = rows.length;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const offX = Math.floor((64 - gridW * scale) / 2);
  const offY = 94 - gridH * scale;

  const putPx = (gx, gy, color) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(offX + gx * scale, offY + gy * scale, scale, scale);
  };

  for (let y = 0; y < gridH; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      let ch = row[x];
      // Jika gaya bukan caping, sembunyikan baris caping atas (y <= 8)
      if (style !== 'caping' && y <= 7) continue;
      if (style !== 'caping' && y === 8 && (x < 4 || x > 11)) continue;
      putPx(x, y, pal[ch]);
    }
  }

  // Gambar gaya rambut / topi tambahan di atas kepala (x=4..11, y=3..9)
  const hairCol = pal.h;
  const hairDark = pal.H;
  const outline = pal.o;
  const bandCol = pal.l;

  if (style === 'short' || style === 'long' || style === 'bun' || style === 'headband') {
    // Mahkota rambut bulat
    for (let gx = 4; gx <= 11; gx++) putPx(gx, 4, outline);
    for (let gx = 3; gx <= 12; gx++) {
      putPx(gx, 5, gx === 3 || gx === 12 ? outline : hairCol);
      putPx(gx, 6, gx === 3 || gx === 12 ? outline : hairCol);
      putPx(gx, 7, gx === 3 || gx === 12 ? outline : hairCol);
      putPx(gx, 8, gx === 3 || gx === 12 ? outline : hairDark);
    }
    if (style === 'long') {
      // Rambut panjang di samping bahu
      for (let gy = 9; gy <= 16; gy++) {
        putPx(2, gy, outline); putPx(3, gy, hairCol);
        putPx(12, gy, hairCol); putPx(13, gy, outline);
      }
    } else if (style === 'bun') {
      // Sanggul kecil + bunga melati
      for (let gx = 6; gx <= 9; gx++) putPx(gx, 2, outline);
      putPx(5, 3, outline); putPx(6, 3, hairCol); putPx(7, 3, hairCol); putPx(8, 3, hairCol); putPx(9, 3, hairCol); putPx(10, 3, outline);
      putPx(11, 6, '#fffcf0'); putPx(11, 7, '#f4c430');
    } else if (style === 'headband') {
      // Udeng / ikat kepala Nusantara
      for (let gx = 3; gx <= 12; gx++) {
        putPx(gx, 7, gx === 3 || gx === 12 ? outline : bandCol);
      }
      putPx(7, 7, '#f4c430'); putPx(8, 7, '#f4c430');
    }
  } else if (style === 'blangkon') {
    for (let gx = 4; gx <= 11; gx++) putPx(gx, 4, outline);
    for (let gx = 3; gx <= 12; gx++) {
      putPx(gx, 5, gx === 3 || gx === 12 ? outline : '#6e4325');
      putPx(gx, 6, gx === 3 || gx === 12 ? outline : (gx % 2 === 0 ? '#8c5a32' : '#d8b46c'));
      putPx(gx, 7, gx === 3 || gx === 12 ? outline : '#59341b');
      putPx(gx, 8, gx === 3 || gx === 12 ? outline : hairDark);
    }
  } else if (style === 'helmet') {
    // Helm tambang kuning Bima berlampu
    for (let gx = 4; gx <= 11; gx++) putPx(gx, 3, outline);
    for (let gx = 3; gx <= 12; gx++) {
      putPx(gx, 4, gx === 3 || gx === 12 ? outline : '#f0be3c');
      putPx(gx, 5, gx === 3 || gx === 12 ? outline : '#f5d05a');
      putPx(gx, 6, gx === 3 || gx === 12 ? outline : '#d49d28');
      putPx(gx, 7, outline);
    }
    putPx(7, 5, '#fffce0'); putPx(8, 5, '#fffce0');
  }

  // Detail opsional: kumis ramah (Pak Darma & Mbah Tarno)
  if (direction === 'down' && appearance.mustache) {
    putPx(6, 13, appearance.mustacheColor || '#f2eee4');
    putPx(7, 13, appearance.mustacheColor || '#f2eee4');
    putPx(8, 13, appearance.mustacheColor || '#f2eee4');
    putPx(9, 13, appearance.mustacheColor || '#f2eee4');
  }

  return canvas;
}

/**
 * Recolor 4 frame sprite jalan menyamping asli dari gambar user (`char_side_0..3.png`)
 * agar warna baju (pangsi), celana, selendang merah, rambut, dan mata mengikuti kustomisasi!
 */
export function recolorSideWalkCanvas(sourceCanvas, appearance = {}) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0);

  const hairRgb = hexToRgb(appearance.hairColor || '#4a2e1d');
  const eyeRgb = hexToRgb(appearance.eyeColor || '#3c2114');
  const shirtRgb = hexToRgb(appearance.shirtColor || '#262533');
  const pantsRgb = hexToRgb(appearance.pantsColor || '#21202c');
  const sashRgb = hexToRgb(appearance.sashColor || '#c23a32');
  const style = appearance.hairStyle || 'caping';

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 20) continue;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Deteksi selendang merah diagonal (r jauh lebih tinggi dari g & b di area torso y=44..72)
      const isRedSash = y >= 42 && y <= 76 && r > g + 35 && r > b + 35;
      if (isRedSash) {
        const f = lum / 95.0;
        d[i] = clamp(sashRgb.r * f);
        d[i + 1] = clamp(sashRgb.g * f);
        d[i + 2] = clamp(sashRgb.b * f);
        continue;
      }

      // Deteksi baju pangsi biru-hitam gelap (torso atas y=42..68, biru gelap/abu dingin)
      const isDarkGarment = b >= r - 2 && b >= g - 2 && r < 72 && g < 72 && b < 90;
      if (y >= 42 && y <= 67 && isDarkGarment && lum > 22) {
        const f = Math.max(0.55, lum / 40.0);
        d[i] = clamp(shirtRgb.r * f);
        d[i + 1] = clamp(shirtRgb.g * f);
        d[i + 2] = clamp(shirtRgb.b * f);
        continue;
      }
      // Deteksi celana pangsi bawah (y=68..86)
      if (y >= 68 && y <= 86 && isDarkGarment && lum > 22) {
        const f = Math.max(0.55, lum / 40.0);
        d[i] = clamp(pantsRgb.r * f);
        d[i + 1] = clamp(pantsRgb.g * f);
        d[i + 2] = clamp(pantsRgb.b * f);
        continue;
      }

      // Mata (bagian kecil gelap di wajah kanan depan y=27..35)
      if (y >= 27 && y <= 36 && x >= 35 && x <= 42 && lum < 85 && r > g) {
        d[i] = clamp(eyeRgb.r);
        d[i + 1] = clamp(eyeRgb.g);
        d[i + 2] = clamp(eyeRgb.b);
        continue;
      }

      // Rambut samping cokelat tua di bawah topi (y=23..40)
      if (y >= 23 && y <= 40 && r > 45 && r < 140 && g < 95 && b < 68 && lum > 30) {
        const f = lum / 75.0;
        d[i] = clamp(hairRgb.r * f);
        d[i + 1] = clamp(hairRgb.g * f);
        d[i + 2] = clamp(hairRgb.b * f);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Bila gaya bukan caping, tutup seluruh puncak & sayap caping dengan gaya topi/rambut yang dipilih
  if (style !== 'caping') {
    const hairCss = `rgb(${hairRgb.r},${hairRgb.g},${hairRgb.b})`;
    const darkCss = shade(appearance.hairColor || '#4a2e1d', 0.7);
    const bandCss = appearance.sashColor || '#c23a32';
    ctx.clearRect(0, 0, w, 25);
    ctx.clearRect(0, 25, 16, 10);
    ctx.clearRect(46, 25, 18, 10);
    if (style === 'blangkon') {
      ctx.fillStyle = '#3b1c17'; ctx.fillRect(19, 13, 27, 13);
      ctx.fillStyle = '#6e4325'; ctx.fillRect(21, 15, 23, 9);
      ctx.fillStyle = '#d8b46c'; ctx.fillRect(23, 18, 19, 3);
    } else if (style === 'helmet') {
      ctx.fillStyle = '#3b1c17'; ctx.fillRect(18, 11, 28, 14);
      ctx.fillStyle = '#f0be3c'; ctx.fillRect(20, 13, 24, 10);
      ctx.fillStyle = '#fffce0'; ctx.fillRect(39, 15, 5, 5);
    } else {
      ctx.fillStyle = '#3b1c17'; ctx.fillRect(18, 13, 27, 13);
      ctx.fillStyle = hairCss; ctx.fillRect(20, 15, 23, 9);
      ctx.fillStyle = darkCss; ctx.fillRect(20, 22, 23, 2);
      if (style === 'headband') {
        ctx.fillStyle = bandCss; ctx.fillRect(19, 20, 26, 4);
      } else if (style === 'bun') {
        ctx.fillStyle = '#3b1c17'; ctx.fillRect(15, 10, 12, 11);
        ctx.fillStyle = hairCss; ctx.fillRect(17, 12, 8, 7);
        ctx.fillStyle = '#fffcf0'; ctx.fillRect(19, 18, 4, 4);
      } else if (style === 'long') {
        ctx.fillStyle = '#3b1c17'; ctx.fillRect(17, 25, 9, 26);
        ctx.fillStyle = hairCss; ctx.fillRect(19, 26, 5, 23);
      }
    }
  }

  return canvas;
}

// Konfigurasi tampilan 6 NPC bergaya 16x30 pangsi/kebaya Nusantara yang seragam
export const NPC_APPEARANCES = {
  bu_sari: {
    hairStyle: 'bun',
    hairColor: '#362118',
    eyeColor: '#2d1c12',
    shirtColor: '#b53a32',
    sashColor: '#e8b946',
    pantsColor: '#693d28',
    skinColor: '#f4c69c',
  },
  pak_darma: {
    hairStyle: 'caping',
    hairColor: '#6e6a62',
    eyeColor: '#2d1c12',
    shirtColor: '#3a6e38',
    sashColor: '#d9b56c',
    pantsColor: '#3a342e',
    hatColor: '#c9984c',
    mustache: true,
    mustacheColor: '#f2eee4',
  },
  mbah_tarno: {
    hairStyle: 'headband',
    hairColor: '#4c4642',
    eyeColor: '#2d1c12',
    shirtColor: '#7a2c26',
    sashColor: '#d4483a',
    pantsColor: '#4e3b2e',
    mustache: true,
    mustacheColor: '#d8d4ca',
  },
  raka: {
    hairStyle: 'headband',
    hairColor: '#2a221c',
    eyeColor: '#203b54',
    shirtColor: '#2c7ea8',
    sashColor: '#f2d980',
    pantsColor: '#1f3e5e',
  },
  ayu: {
    hairStyle: 'bun',
    hairColor: '#2e1c14',
    eyeColor: '#2b4728',
    shirtColor: '#3b8c52',
    sashColor: '#f0c446',
    pantsColor: '#73402c',
    skinColor: '#f7cca6',
  },
  bima: {
    hairStyle: 'helmet',
    hairColor: '#2b201a',
    eyeColor: '#2d1c12',
    shirtColor: '#a84e2c',
    sashColor: '#e8a832',
    pantsColor: '#383d44',
  },
};
