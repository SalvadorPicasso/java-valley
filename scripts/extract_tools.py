import os
from collections import deque
from PIL import Image

SRC = r"C:\Users\Faris\.gemini\antigravity\brain\8287167f-2a1c-43ab-95b9-1faf5633e640\.user_uploaded\media_1798769703918_c3c8ea31.jpg"
OUT_DIR = r"e:\Java Valley\public\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)


def find_frame_bounds(img: Image.Image, approx_x0, approx_x1, approx_y0, approx_y1):
    # Cari garis bingkai kotak terpanjang di dalam rentang pencarian yang cukup lebar
    px = img.load()
    sub_w = approx_x1 - approx_x0
    sub_h = approx_y1 - approx_y0

    def is_border(r, g, b):
        return (r + g + b) / 3.0 < 175

    # Horizontal edges
    top_cand = []
    for y in range(approx_y0, approx_y0 + 70):
        cnt = sum(1 for x in range(approx_x0, approx_x1) if is_border(*px[x, y]))
        if cnt > sub_w * 0.72:
            top_cand.append(y)
    bot_cand = []
    for y in range(approx_y1 - 70, approx_y1):
        cnt = sum(1 for x in range(approx_x0, approx_x1) if is_border(*px[x, y]))
        if cnt > sub_w * 0.72:
            bot_cand.append(y)

    # Vertical edges
    left_cand = []
    for x in range(approx_x0, approx_x0 + 70):
        cnt = sum(1 for y in range(approx_y0, approx_y1) if is_border(*px[x, y]))
        if cnt > sub_h * 0.72:
            left_cand.append(x)
    right_cand = []
    for x in range(approx_x1 - 70, approx_x1):
        cnt = sum(1 for y in range(approx_y0, approx_y1) if is_border(*px[x, y]))
        if cnt > sub_h * 0.72:
            right_cand.append(x)

    y0 = (top_cand[-1] + 2) if top_cand else approx_y0 + 18
    y1 = (bot_cand[0] - 2) if bot_cand else approx_y1 - 18
    x0 = (left_cand[-1] + 2) if left_cand else approx_x0 + 18
    x1 = (right_cand[0] - 2) if right_cand else approx_x1 - 18
    return (x0, y0, x1, y1)


def is_bg_or_grid(r, g, b):
    sat = max(r, g, b) - min(r, g, b)
    lum = (r + g + b) / 3.0
    # Background kotak ~220-240, garis grid ~175-205
    return lum > 168 and sat < 22


def clean_tool_sprite(crop: Image.Image) -> Image.Image:
    rgba = crop.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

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
        r, g, b, _ = px[x, y]
        if is_bg_or_grid(r, g, b):
            px[x, y] = (0, 0, 0, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Hapus sisa piksel abu terang terperangkap di lubang pegangan Gembor & lengkungan Arit
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            sat = max(r, g, b) - min(r, g, b)
            lum = (r + g + b) / 3.0
            if lum > 205 and sat < 14:
                px[x, y] = (0, 0, 0, 0)

    # Hapus bintik noise terisolasi (< 4 tetangga solid)
    to_clear = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if px[x, y][3] == 0:
                continue
            n = 0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dx == 0 and dy == 0:
                        continue
                    if px[x + dx, y + dy][3] > 0:
                        n += 1
            if n <= 1:
                to_clear.append((x, y))
    for x, y in to_clear:
        px[x, y] = (0, 0, 0, 0)

    bbox = rgba.getbbox()
    if bbox:
        l, t, r, b = bbox
        rgba = rgba.crop((max(0, l - 4), max(0, t - 4), min(w, r + 4), min(h, b + 4)))

    cw, ch = rgba.size
    scale = min(56 / cw, 56 / ch)
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    # BOX resampling untuk mengecilkan foto grid 230px -> 56px agar garis logam/gagang tetap mulus
    resized = rgba.resize((nw, nh), Image.Resampling.BOX)
    # Tajamkan alpha (pixel crisp)
    rpx = resized.load()
    for y in range(nh):
        for x in range(nw):
            r, g, b, a = rpx[x, y]
            rpx[x, y] = (r, g, b, 255 if a > 110 else 0)

    canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    canvas.paste(resized, ((64 - nw) // 2, (64 - nh) // 2), resized)
    return canvas


def main():
    img = Image.open(SRC).convert("RGB")
    # Koordinat tepat bingkai 3x2 pada gambar 1344x756 (dengan inset 6px agar garis bingkai luar terbuang)
    cols = [(222, 449), (558, 784), (894, 1120)]
    rows = [(82, 307), (424, 650)]
    mapping = [
        ("tool_hoe", 0, 0),
        ("tool_scythe", 1, 0),
        ("tool_watering_can", 2, 0),
        ("tool_axe", 0, 1),
        ("tool_pickaxe", 1, 1),
        ("tool_fishing_rod", 2, 1),
    ]
    for name, c, r in mapping:
        box = (cols[c][0], rows[r][0], cols[c][1], rows[r][1])
        crop = img.crop(box)
        out = clean_tool_sprite(crop)
        out_path = os.path.join(OUT_DIR, f"{name}.png")
        out.save(out_path, "PNG")
        print(f"OK {name:20s} box={box} crop={crop.size}")


if __name__ == "__main__":
    main()
