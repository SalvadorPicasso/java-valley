import os
from collections import deque
from PIL import Image

SRC = r"C:\Users\Faris\.gemini\antigravity\brain\8287167f-2a1c-43ab-95b9-1faf5633e640\.user_uploaded\media_1798770750553_f57ce6a2.jpg"
OUT_DIR = r"e:\Java Valley\public\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)


def is_bg_gray(r, g, b):
    sat = max(r, g, b) - min(r, g, b)
    lum = (r + g + b) / 3.0
    # Background kartu abu-abu terang (~220-240)
    return lum > 192 and sat < 20


def extract_panel(img: Image.Image, box):
    rgba = img.crop(box).convert("RGBA")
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
        if is_bg_gray(r, g, b):
            px[x, y] = (0, 0, 0, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Trim pinggiran putih tipis yang masih menempel di tepi outline
    to_clear = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            adj = (
                px[x - 1, y][3] == 0
                or px[x + 1, y][3] == 0
                or px[x, y - 1][3] == 0
                or px[x, y + 1][3] == 0
            )
            if adj and (r + g + b) / 3.0 > 188 and (max(r, g, b) - min(r, g, b)) < 24:
                to_clear.append((x, y))
    for x, y in to_clear:
        px[x, y] = (0, 0, 0, 0)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def main():
    img = Image.open(SRC).convert("RGB")
    panels = [
        (88, 92, 358, 666),
        (387, 92, 656, 666),
        (686, 92, 955, 666),
        (985, 92, 1254, 666),
    ]
    # Letakkan semua 4 frame pada kanvas seragam 64x96, kaki rata di y=94
    for i, box in enumerate(panels):
        cropped = extract_panel(img, box)
        cw, ch = cropped.size
        scale = min(58 / cw, 92 / ch)
        nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
        # Gunakan NEAREST untuk menjaga blok piksel tajam persis gambar referensi!
        resized = cropped.resize((nw, nh), Image.Resampling.NEAREST)
        canvas = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
        canvas.paste(resized, ((64 - nw) // 2, 94 - nh), resized)
        out_path = os.path.join(OUT_DIR, f"char_side_{i}.png")
        canvas.save(out_path, "PNG")
        print(f"OK char_side_{i}.png cropped={cropped.size} -> placed=({nw}x{nh})")


if __name__ == "__main__":
    main()
