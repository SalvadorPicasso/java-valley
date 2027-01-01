import os
from PIL import Image, ImageDraw

SPRITE_DIR = r"e:\Java Valley\public\assets\sprites"


def shift_palette(src: Image.Image, mapper) -> Image.Image:
    out = src.convert("RGBA").copy()
    w, h = out.size
    px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 20:
                continue
            px[x, y] = mapper(x, y, w, h, r, g, b, a)
    return out


def clamp(v):
    return max(0, min(255, int(round(v))))


def tint_shirt_and_pants(shirt_rgb, pants_rgb, hat_rgb=None):
    def map_fn(x, y, w, h, r, g, b, a):
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        # Pertahankan outline gelap & mata
        if lum < 62:
            return (r, g, b, a)
        # 1. Area topi caping saja (berhenti di y <= 23 agar dahi murni)
        if y <= 23 and hat_rgb:
            if r > 110 and g > 75 and b < 135:
                f = lum / 172.0
                return (clamp(hat_rgb[0] * f), clamp(hat_rgb[1] * f), clamp(hat_rgb[2] * f), a)
        # 2. Wajah asli (y=24..50): biarkan murni
        if 24 <= y <= 50:
            return (r, g, b, a)
        # 3. Area overall / celana biru (player_front: b >= r + 10)
        if y >= 51 and y <= 84 and b > r + 10:
            f = lum / 96.0
            return (clamp(pants_rgb[0] * f), clamp(pants_rgb[1] * f), clamp(pants_rgb[2] * f), a)
        # 4. Area kemeja merah-kotak (berhenti di y <= 63 agar tangan tetap kulit asli)
        if 51 <= y <= 63 and r > g + 42 and r > b + 48:
            f = lum / 108.0
            return (clamp(shirt_rgb[0] * f), clamp(shirt_rgb[1] * f), clamp(shirt_rgb[2] * f), a)
        # 5. Kancing kuningan overall
        if 56 <= y <= 63 and r > 190 and g > 140 and b < 90:
            return (r, g, b, a)
        return (r, g, b, a)

    return map_fn


def make_female_variant(src: Image.Image, kebaya_rgb, sash_rgb, skirt_rgb):
    def map_fn(x, y, w, h, r, g, b, a):
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        if lum < 60:
            return (r, g, b, a)
        # Biarkan kepala, wajah, dagu, leher & bunga melati murni
        if y < 39:
            return (r, g, b, a)
        # Biarkan tangan terlipat di tengah pinggang murni (kulit hangat cerah)
        if 56 <= y <= 69 and 9 <= x <= 29 and r > 165 and g > 110 and b > 70 and (r - g) < 75:
            return (r, g, b, a)
        # Kebaya merah saja (y=39..62 dengan r jauh lebih tinggi dari g & b)
        if 39 <= y <= 64 and r > g + 40 and r > b + 42:
            f = lum / 118.0
            return (clamp(kebaya_rgb[0] * f), clamp(kebaya_rgb[1] * f), clamp(kebaya_rgb[2] * f), a)
        # Aksen selendang kuning-emas kecil di bahu
        if 39 <= y <= 58 and r > 190 and g > 150 and b < 95:
            f = lum / 185.0
            return (clamp(sash_rgb[0] * f), clamp(sash_rgb[1] * f), clamp(sash_rgb[2] * f), a)
        # Rok batik cokelat bawah
        if y >= 65 and y <= 88 and r > b + 8 and lum < 165:
            f = lum / 108.0
            return (clamp(skirt_rgb[0] * f), clamp(skirt_rgb[1] * f), clamp(skirt_rgb[2] * f), a)
        return (r, g, b, a)

    return shift_palette(src, map_fn)


def run():
    male_base = Image.open(os.path.join(SPRITE_DIR, "player_front.png")).convert("RGBA")
    female_base = Image.open(os.path.join(SPRITE_DIR, "npc_bu_sari.png")).convert("RGBA")

    # 1. Pak Darma (sesepuh petani): caping tua cokelat hangat, baju hijau sawah, celana gelap + kumis putih rapi
    pak_darma = shift_palette(
        male_base,
        tint_shirt_and_pants(
            shirt_rgb=(92, 152, 68),
            pants_rgb=(66, 56, 48),
            hat_rgb=(156, 114, 68),
        ),
    )
    dd = ImageDraw.Draw(pak_darma)
    # Kumis putih melengkung tipis tepat di bawah hidung (y=41..42)
    dd.rectangle([26, 41, 30, 42], fill=(244, 240, 232, 255))
    dd.rectangle([33, 41, 37, 42], fill=(244, 240, 232, 255))
    dd.point([(25, 42), (38, 42)], fill=(214, 208, 198, 255))
    pak_darma.save(os.path.join(SPRITE_DIR, "npc_pak_darma.png"), "PNG")

    # 2. Mbah Tarno (pandai besi): caping gelap/abu besi, kemeja merah marun, celemek/celana cokelat kulit
    mbah_tarno = shift_palette(
        male_base,
        tint_shirt_and_pants(
            shirt_rgb=(172, 62, 48),
            pants_rgb=(122, 86, 54),
            hat_rgb=(102, 98, 102),
        ),
    )
    mt = ImageDraw.Draw(mbah_tarno)
    mt.rectangle([26, 41, 30, 42], fill=(218, 214, 206, 255))
    mt.rectangle([33, 41, 37, 42], fill=(218, 214, 206, 255))
    mbah_tarno.save(os.path.join(SPRITE_DIR, "npc_mbah_tarno.png"), "PNG")

    # 3. Raka (nelayan Pantai Nelayan): caping jerami cerah, baju biru laut, celana nila tua
    raka = shift_palette(
        male_base,
        tint_shirt_and_pants(
            shirt_rgb=(54, 158, 198),
            pants_rgb=(36, 72, 112),
            hat_rgb=(228, 204, 134),
        ),
    )
    raka.save(os.path.join(SPRITE_DIR, "npc_raka.png"), "PNG")

    # 4. Bima (penambang Gunung Merapi): helm kuning terang berlampu, baju oranye-cokelat, celana arang
    bima = shift_palette(
        male_base,
        tint_shirt_and_pants(
            shirt_rgb=(196, 98, 48),
            pants_rgb=(66, 72, 80),
            hat_rgb=(238, 192, 56),
        ),
    )
    bd = ImageDraw.Draw(bima)
    bd.rectangle([28, 12, 35, 19], fill=(43, 26, 16, 255))
    bd.rectangle([29, 13, 34, 18], fill=(255, 248, 184, 255))
    bd.rectangle([30, 14, 33, 17], fill=(255, 255, 255, 255))
    bima.save(os.path.join(SPRITE_DIR, "npc_bima.png"), "PNG")

    # 5. Ayu (penjaga Hutan Hujan & Candi): kebaya hijau zamrud, selendang emas, rok batik cokelat kemerahan
    ayu = make_female_variant(
        female_base,
        kebaya_rgb=(56, 152, 92),
        sash_rgb=(242, 206, 92),
        skirt_rgb=(118, 64, 48),
    )
    ayu.save(os.path.join(SPRITE_DIR, "npc_ayu.png"), "PNG")

    print("Recolored 5 cohesive Stardew-style chibi NPCs successfully!")


if __name__ == "__main__":
    run()
