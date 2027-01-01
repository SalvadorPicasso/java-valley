// Generator karakter chibi custom real-time dari template player_front.png (63x96)
export const HAIR_STYLES = [
  { id: 'caping', label: 'Caping' },
  { id: 'blangkon', label: 'Blangkon' },
  { id: 'headband', label: 'Udeng' },
  { id: 'short', label: 'Pendek' },
  { id: 'long', label: 'Panjang' },
  { id: 'bun', label: 'Sanggul' },
];

export const HAIR_COLORS = [
  { id: '#3a261a', label: 'Cokelat Tua' },
  { id: '#1d1b1e', label: 'Hitam' },
  { id: '#7c4c28', label: 'Jati' },
  { id: '#d8aa4a', label: 'Emas' },
  { id: '#a83c2c', label: 'Merah' },
  { id: '#2d5885', label: 'Biru' },
  { id: '#457c42', label: 'Hijau' },
  { id: '#b7bdc2', label: 'Perak' },
];

export const EYE_COLORS = [
  { id: '#2d1c12', label: 'Cokelat' },
  { id: '#141418', label: 'Hitam' },
  { id: '#2c8a4b', label: 'Zamrud' },
  { id: '#2b70b8', label: 'Biru Laut' },
  { id: '#b87f1f', label: 'Madu' },
  { id: '#73449e', label: 'Ungu' },
];

export const SHIRT_COLORS = [
  { id: '#b94432', label: 'Merah Lurik' },
  { id: '#3a7cb8', label: 'Biru Langit' },
  { id: '#4c9a45', label: 'Hijau Sawah' },
  { id: '#d8a62a', label: 'Kunyit' },
  { id: '#d46b2c', label: 'Senja' },
  { id: '#dfd6c2', label: 'Putih Tulang' },
  { id: '#7d4b94', label: 'Ungu Batik' },
  { id: '#3c3c44', label: 'Hitam' },
];

export const PANTS_COLORS = [
  { id: '#345a8a', label: 'Denim' },
  { id: '#6e492e', label: 'Tanah' },
  { id: '#4c6e3b', label: 'Lumut' },
  { id: '#2e2f36', label: 'Pangsi' },
  { id: '#6e767d', label: 'Batu' },
  { id: '#823438', label: 'Marun' },
  { id: '#bfa372', label: 'Bambu' },
  { id: '#223659', label: 'Nila Tua' },
];

function hexToRgb(hex) {
  const clean = String(hex || '#000000').replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function tintColor(target, lum, baseLum) {
  const factor = Math.max(0.32, Math.min(1.55, lum / baseLum));
  return {
    r: clamp(target.r * factor),
    g: clamp(target.g * factor),
    b: clamp(target.b * factor),
  };
}

function clearCapingBrim(ctx) {
  // Bersihkan seluruh bagian atas caping (y <= 21) serta sayap tepi kiri & kanan (y <= 34)
  // agar gaya Blangkon, Udeng, Pendek, Panjang, dan Sanggul tidak menyisakan ujung caping!
  ctx.clearRect(0, 0, 63, 22);
  ctx.clearRect(0, 22, 13, 14);
  ctx.clearRect(50, 22, 14, 14);
  ctx.clearRect(0, 32, 10, 5);
  ctx.clearRect(53, 32, 11, 5);
}

function drawRoundedCap(ctx, hairRgb, shadeRgb, highlightRgb, outline) {
  clearCapingBrim(ctx);
  // Bentuk rambut bulat rapi di atas kepala (x=13..49, y=8..24)
  for (let y = 7; y <= 24; y++) {
    for (let x = 12; x <= 50; x++) {
      const dx = (x - 31) / 17.5;
      const dy = (y - 20) / 12.2;
      const d = dx * dx + dy * dy;
      if (d > 1.0) continue;
      if (d > 0.84 || y === 7) {
        ctx.fillStyle = outline;
      } else if (y < 14 && Math.abs(x - 27) < 11) {
        ctx.fillStyle = highlightRgb;
      } else if (y > 20 || x < 18 || x > 44) {
        ctx.fillStyle = shadeRgb;
      } else {
        ctx.fillStyle = hairRgb;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Sedikit poni manis di dahi
  ctx.fillStyle = shadeRgb;
  ctx.fillRect(21, 22, 6, 3);
  ctx.fillRect(36, 22, 5, 3);
  ctx.fillStyle = hairRgb;
  ctx.fillRect(27, 21, 9, 4);
}

export function renderCustomPlayerCanvas(baseCanvas, appearance = {}) {
  const w = baseCanvas.width || 63;
  const h = baseCanvas.height || 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseCanvas, 0, 0);

  const hairRgb = hexToRgb(appearance.hairColor || '#3a261a');
  const eyeRgb = hexToRgb(appearance.eyeColor || '#2d1c12');
  const shirtRgb = hexToRgb(appearance.shirtColor || '#b94432');
  const pantsRgb = hexToRgb(appearance.pantsColor || '#345a8a');
  const style = appearance.hairStyle || 'caping';

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 20) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // 1. Warna mata (dua pupil gelap di area wajah, pertahankan kilau putih mata!)
      const inLeftEye = x >= 20 && x <= 26 && y >= 31 && y <= 38;
      const inRightEye = x >= 36 && x <= 42 && y >= 31 && y <= 38;
      if ((inLeftEye || inRightEye) && lum < 85 && lum > 15) {
        const isGlint = r > 180 && g > 180 && b > 180;
        if (!isGlint) {
          d[i] = clamp(eyeRgb.r * (0.75 + lum / 120));
          d[i + 1] = clamp(eyeRgb.g * (0.75 + lum / 120));
          d[i + 2] = clamp(eyeRgb.b * (0.75 + lum / 120));
          continue;
        }
      }

      // 2. Warna rambut gelap asli di sisi dahi / pelipis
      if (y >= 21 && y <= 34 && lum < 72 && lum > 18 && (x < 21 || x > 41 || y < 27)) {
        const c = tintColor(hairRgb, Math.max(48, lum * 1.45), 62);
        d[i] = c.r;
        d[i + 1] = c.g;
        d[i + 2] = c.b;
        continue;
      }

      // Pertahankan outline cokelat gelap di area tubuh
      if (lum < 60) continue;

      // 3. Celana / Overall biru (y=51..84, dominan biru)
      if (y >= 51 && y <= 84 && b > r + 10) {
        const c = tintColor(pantsRgb, lum, 96);
        d[i] = c.r;
        d[i + 1] = c.g;
        d[i + 2] = c.b;
        continue;
      }

      // 4. Baju / Kemeja (y=51..64, merah kotak asli — jangan mengenai tangan/kulit!)
      if (y >= 51 && y <= 65 && r > g + 38 && r > b + 44) {
        const c = tintColor(shirtRgb, lum, 108);
        d[i] = c.r;
        d[i + 1] = c.g;
        d[i + 2] = c.b;
        continue;
      }

      // 5. Sedikit tint warna caping jika style === 'caping' dan warna bukan hitam/cokelat gelap?
      // Biarkan warna caping alami bambu agar tetap autentik, tapi kasih pita warna rambut di pinggirnya.
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const hairCss = `rgb(${hairRgb.r},${hairRgb.g},${hairRgb.b})`;
  const shadeCss = `rgb(${clamp(hairRgb.r * 0.72)},${clamp(hairRgb.g * 0.72)},${clamp(hairRgb.b * 0.72)})`;
  const hiCss = `rgb(${clamp(hairRgb.r * 1.28 + 20)},${clamp(hairRgb.g * 1.28 + 20)},${clamp(hairRgb.b * 1.28 + 20)})`;
  const outline = '#2b1a10';

  if (style === 'short') {
    drawRoundedCap(ctx, hairCss, shadeCss, hiCss, outline);
  } else if (style === 'long') {
    // Rambut panjang terurai di kiri & kanan bahu
    ctx.fillStyle = outline;
    ctx.fillRect(10, 26, 9, 31);
    ctx.fillRect(44, 26, 9, 31);
    ctx.fillStyle = shadeCss;
    ctx.fillRect(11, 27, 7, 29);
    ctx.fillRect(45, 27, 7, 29);
    ctx.fillStyle = hairCss;
    ctx.fillRect(12, 27, 5, 27);
    ctx.fillRect(46, 27, 5, 27);
    ctx.fillStyle = hiCss;
    ctx.fillRect(13, 30, 2, 10);
    ctx.fillRect(47, 30, 2, 10);
    drawRoundedCap(ctx, hairCss, shadeCss, hiCss, outline);
  } else if (style === 'bun') {
    drawRoundedCap(ctx, hairCss, shadeCss, hiCss, outline);
    // Sanggul kecil di atas kepala + bunga melati
    for (let y = 0; y <= 11; y++) {
      for (let x = 23; x <= 39; x++) {
        const dx = (x - 31) / 7.5;
        const dy = (y - 6) / 5.5;
        const dist = dx * dx + dy * dy;
        if (dist > 1) continue;
        ctx.fillStyle = dist > 0.72 ? outline : dist < 0.35 ? hiCss : hairCss;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Bunga melati mungil
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(38, 10, 4, 4);
    ctx.fillStyle = '#f4c430';
    ctx.fillRect(39, 11, 2, 2);
  } else if (style === 'blangkon') {
    clearCapingBrim(ctx);
    // Blangkon / peci adat Jawa rapi di atas dahi
    ctx.fillStyle = outline;
    ctx.fillRect(12, 11, 39, 13);
    ctx.fillStyle = '#6c4324';
    ctx.fillRect(13, 12, 37, 11);
    ctx.fillStyle = '#9c6638';
    ctx.fillRect(14, 13, 35, 3);
    // Motif batik titik diagonal
    ctx.fillStyle = '#e0bc78';
    for (let bx = 16; bx < 47; bx += 6) {
      ctx.fillRect(bx, 18, 2, 2);
      ctx.fillRect(bx + 3, 16, 1, 1);
    }
    // Aksen mondolan kecil & pita warna pilihan
    ctx.fillStyle = hairCss;
    ctx.fillRect(13, 21, 37, 2);
  } else if (style === 'headband') {
    drawRoundedCap(ctx, hairCss, shadeCss, hiCss, outline);
    // Udeng / ikat kepala Nusantara berwarna baju
    const bandCss = `rgb(${shirtRgb.r},${shirtRgb.g},${shirtRgb.b})`;
    ctx.fillStyle = outline;
    ctx.fillRect(13, 18, 37, 5);
    ctx.fillStyle = bandCss;
    ctx.fillRect(14, 19, 35, 3);
    ctx.fillStyle = '#f4c430';
    ctx.fillRect(29, 19, 5, 3);
  } else {
    // Caping Bambu asli dengan pita tipis di bagian bawah mahkota sesuai warna baju/rambut
    ctx.fillStyle = hairCss;
    ctx.fillRect(16, 20, 31, 2);
  }

  return canvas;
}
