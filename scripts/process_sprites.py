import glob
import os
from collections import deque
from PIL import Image

ARTIFACT_DIR = r"C:\Users\Faris\.gemini\antigravity\brain\8287167f-2a1c-43ab-95b9-1faf5633e640"
OUT_DIR = r"e:\Java Valley\public\assets\sprites"

# Ukuran target (maks sisi panjang) untuk setiap sprite agar tetap crisp bergaya 16-bit cozy
TARGET_SIZES = {
    "building_joglo": 256,
    "building_warung": 240,
    "player_front": 96,
    "player_back": 96,
    "player_right": 96,
    "npc_bu_sari": 96,
    "tree_rindang": 180,
    "tree_kelapa": 196,
    "tree_bambu": 180,
    "tree_pisang": 160,
    "prop_well": 128,
    "prop_scarecrow": 108,
    "prop_chest": 96,
    "prop_trough": 128,
    "prop_bush": 112,
    "prop_fence": 96,
    "animal_chicken_white": 72,
    "animal_chicken_brown": 72,
    "animal_chick": 56,
    "crop_padi_3": 96,
    "crop_cabai_3": 96,
    "crop_singkong_3": 96,
    "crop_jagung_3": 112,
}


def is_magenta_like(r, g, b, bg_r, bg_g, bg_b, strict=True):
    # Jarak warna ke background sampling (toleransi kompresi JPEG)
    dr = r - bg_r
    dg = g - bg_g
    db = b - bg_b
    dist_sq = dr * dr + dg * dg + db * db
    if dist_sq < (72 * 72 if strict else 108 * 108):
        return True
    # Deteksi magenta/pink neon khas chroma-key
    if r > 150 and b > 140 and g < 115 and (r - g) > 55 and (b - g) > 45:
        return True
    if not strict and r > 130 and b > 120 and g < 145 and (r - g) > 35 and (b - g) > 25:
        return True
    return False


def remove_magenta_bg(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pixels = rgba.load()

    # Ambil rata-rata warna background dari 4 sudut
    samples = []
    for sx, sy in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]:
        r, g, b, _ = pixels[sx, sy]
        samples.append((r, g, b))
    bg_r = sum(s[0] for s in samples) / len(samples)
    bg_g = sum(s[1] for s in samples) / len(samples)
    bg_b = sum(s[2] for s in samples) / len(samples)

    # Flood-fill dari tepi supaya warna merah/pink di dalam cabai/kebaya tetap aman
    visited = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            q.append((x, y))
            visited[y][x] = True
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                q.append((x, y))
                visited[y][x] = True

    while q:
        x, y = q.popleft()
        r, g, b, a = pixels[x, y]
        if is_magenta_like(r, g, b, bg_r, bg_g, bg_b, strict=True):
            pixels[x, y] = (0, 0, 0, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Bersihkan sisa celah magenta di dalam daun pohon/pagar yang terperangkap
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            if r > 175 and b > 165 and g < 95 and (r - g) > 85 and (b - g) > 75:
                pixels[x, y] = (0, 0, 0, 0)

    # Defringe tipis pada tepi yang bersentuhan dengan pixel transparan
    to_clear = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            adj_trans = (
                pixels[x - 1, y][3] == 0
                or pixels[x + 1, y][3] == 0
                or pixels[x, y - 1][3] == 0
                or pixels[x, y + 1][3] == 0
            )
            if adj_trans and is_magenta_like(r, g, b, bg_r, bg_g, bg_b, strict=False):
                to_clear.append((x, y))
            elif adj_trans and r > g + 35 and b > g + 25:
                # Netralkan pantulan ungu menjadi cokelat outline gelap
                pixels[x, y] = (min(r, 60), min(g, 40), min(b, 28), 255)

    for x, y in to_clear:
        pixels[x, y] = (0, 0, 0, 0)

    # Crop rapat ke bounding box objek non-transparan + sedikit padding 2px
    bbox = rgba.getbbox()
    if bbox:
        left, top, right, bottom = bbox
        rgba = rgba.crop((max(0, left - 2), max(0, top - 2), min(w, right + 2), min(h, bottom + 2)))
    return rgba


def process_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    processed = 0
    missing = []

    for name, max_dim in TARGET_SIZES.items():
        pattern = os.path.join(ARTIFACT_DIR, f"{name}_*.jpg")
        matches = sorted(glob.glob(pattern))
        if not matches:
            missing.append(name)
            continue

        src_path = matches[-1]
        img = Image.open(src_path)
        clean = remove_magenta_bg(img)

        w, h = clean.size
        scale = min(max_dim / w, max_dim / h, 1.0)
        nw = max(1, int(round(w * scale)))
        nh = max(1, int(round(h * scale)))
        # Gunakan LANCZOS tipis lalu kuantisize ringan? Tidak — Nearest menjaga crisp pixel edges,
        # namun karena sumber JPEG sangat besar (~1024px), BOX/NEAREST memberi hasil paling tajam.
        resized = clean.resize((nw, nh), Image.Resampling.NEAREST)

        out_path = os.path.join(OUT_DIR, f"{name}.png")
        resized.save(out_path, "PNG")
        processed += 1
        print(f"OK  {name:24s} ({w}x{h} -> {nw}x{nh}) from {os.path.basename(src_path)}")

    # Buat versi kiri untuk player dari flip horizontal player_right
    right_path = os.path.join(OUT_DIR, "player_right.png")
    if os.path.exists(right_path):
        im_r = Image.open(right_path).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        im_r.save(os.path.join(OUT_DIR, "player_left.png"), "PNG")
        print("OK  player_left (flipped from player_right)")

    print(f"\nDone: {processed} sprites processed. Missing ({len(missing)}): {missing}")


if __name__ == "__main__":
    process_all()
