import os
from PIL import Image, ImageDraw

OUT_DIR = r"e:\Java Valley\public\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)

OUTLINE = (43, 26, 16, 255)  # #2b1a10 crisp dark brown outline
TRANS = (0, 0, 0, 0)


def rect(draw, x, y, w, h, color):
    if w <= 0 or h <= 0:
        return
    draw.rectangle([int(x), int(y), int(x + w - 1), int(y + h - 1)], fill=color)


def box(draw, x, y, w, h, fill, outline=OUTLINE):
    rect(draw, x, y, w, h, outline)
    rect(draw, x + 1, y + 1, w - 2, h - 2, fill)


def draw_tile_roof(draw, x_left, x_right, y_top, y_bot, base=(184, 74, 50, 255), dark=(130, 44, 28, 255), light=(218, 108, 72, 255), edge_gold=False):
    # Atap trapesium/segitiga simetris menghadap LURUS ke depan seperti Stardew Valley
    total_h = y_bot - y_top
    for row in range(total_h):
        t = row / max(1, total_h - 1)
        # Lebar melebar lurus ke bawah
        xl = int(x_left[0] + (x_left[1] - x_left[0]) * t)
        xr = int(x_right[0] + (x_right[1] - x_right[0]) * t)
        y = y_top + row

        # Outline samping
        rect(draw, xl, y, xr - xl + 1, 1, OUTLINE)
        inner_l = xl + 2
        inner_r = xr - 2
        if inner_r <= inner_l:
            continue

        # Baris genteng horizontal (tiap 6px)
        tile_row = row % 6
        if tile_row == 0:
            col = dark
        elif tile_row == 1:
            col = light
        elif tile_row == 5:
            col = (108, 36, 22, 255)
        else:
            col = base
        rect(draw, inner_l, y, inner_r - inner_l + 1, 1, col)

        # Garis sambungan genteng vertikal (pola bata bergeser tiap baris)
        offset = ((row // 6) % 2) * 4
        for tx in range(inner_l + offset, inner_r, 8):
            if tile_row == 0:
                rect(draw, tx, y, 2, 1, OUTLINE)
            elif tile_row in (2, 3, 4):
                rect(draw, tx, y, 1, 1, dark)
                if tx + 2 < inner_r:
                    rect(draw, tx + 2, y, 2, 1, light if tile_row == 2 else base)

    # List kayu & cucuran atap bawah
    rect(draw, x_left[1] - 1, y_bot, x_right[1] - x_left[1] + 3, 4, OUTLINE)
    rect(draw, x_left[1], y_bot + 1, x_right[1] - x_left[1] + 1, 2, (214, 174, 110, 255) if edge_gold else (156, 98, 52, 255))
    # Bayangan lembut tepat di bawah atap
    rect(draw, x_left[1] + 4, y_bot + 4, x_right[1] - x_left[1] - 7, 3, (66, 38, 22, 180))


def draw_stone_foundation(draw, x, y, w, h):
    box(draw, x, y, w, h, (112, 118, 122, 255))
    for ry in range(y + 1, y + h - 1, 5):
        off = ((ry - y) // 5 % 2) * 5
        for rx in range(x + 1 + off, x + w - 4, 11):
            sw = min(9, x + w - 2 - rx)
            sh = min(4, y + h - 2 - ry)
            rect(draw, rx, ry, sw, sh, (152, 158, 162, 255))
            rect(draw, rx, ry, sw, 1, (192, 198, 202, 255))
            rect(draw, rx, ry + sh - 1, sw, 1, (82, 88, 92, 255))


def draw_wood_wall(draw, x, y, w, h, base=(142, 92, 50, 255), groove=(98, 60, 30, 255), hi=(176, 120, 68, 255)):
    box(draw, x, y, w, h, base)
    for px in range(x + 4, x + w - 3, 6):
        rect(draw, px, y + 2, 1, h - 4, groove)
        rect(draw, px + 1, y + 2, 1, h - 4, hi)
    # List atas & bawah dinding
    rect(draw, x + 1, y + 1, w - 2, 2, groove)
    rect(draw, x + 1, y + h - 3, w - 2, 2, groove)


def draw_glow_window(draw, x, y, w, h):
    box(draw, x, y, w, h, (74, 44, 24, 255))
    rect(draw, x + 2, y + 2, w - 4, h - 4, (245, 178, 72, 255))
    rect(draw, x + 3, y + 3, w - 6, h - 7, (255, 224, 130, 255))
    rect(draw, x + 4, y + 4, 4, 4, (255, 248, 210, 255))
    # Kisi kayu jendela
    mid_x = x + w // 2
    mid_y = y + h // 2
    rect(draw, mid_x - 1, y + 1, 2, h - 2, (92, 54, 28, 255))
    rect(draw, x + 1, mid_y - 1, w - 2, 2, (92, 54, 28, 255))
    # Daun jendela kiri & kanan
    box(draw, x - 4, y, 5, h, (112, 68, 36, 255))
    box(draw, x + w - 1, y, 5, h, (112, 68, 36, 255))
    # Ambang jendela bawah + pot bunga mungil
    box(draw, x - 2, y + h - 1, w + 4, 4, (176, 122, 68, 255))
    rect(draw, x + 3, y + h - 4, 6, 4, (176, 72, 52, 255))
    rect(draw, x + 2, y + h - 7, 8, 3, (74, 152, 56, 255))
    rect(draw, x + 4, y + h - 8, 2, 2, (240, 82, 92, 255))
    rect(draw, x + 7, y + h - 7, 2, 2, (255, 228, 92, 255))


def draw_lantern(draw, x, y):
    rect(draw, x + 2, y, 2, 3, OUTLINE)
    box(draw, x, y + 3, 6, 8, (255, 198, 76, 255))
    rect(draw, x + 2, y + 5, 2, 4, (255, 246, 192, 255))
    rect(draw, x - 1, y + 2, 8, 2, (62, 38, 22, 255))
    rect(draw, x - 1, y + 10, 8, 2, (62, 38, 22, 255))


def draw_flower_pot(draw, x, y):
    box(draw, x, y + 5, 12, 9, (186, 88, 54, 255))
    box(draw, x - 1, y + 4, 14, 3, (214, 114, 74, 255))
    rect(draw, x + 1, y, 10, 5, (62, 138, 48, 255))
    rect(draw, x + 2, y - 2, 8, 4, (108, 186, 72, 255))
    rect(draw, x + 2, y - 1, 2, 2, (238, 76, 88, 255))
    rect(draw, x + 7, y - 2, 2, 2, (255, 232, 96, 255))
    rect(draw, x + 5, y + 1, 2, 2, (255, 246, 214, 255))


def make_joglo_front():
    # Rumah Joglo Jawa tampak DEPAN LURUS (simetris seperti Farmhouse Stardew Valley!)
    img = Image.new("RGBA", (192, 160), TRANS)
    d = ImageDraw.Draw(img)

    # Cerobong/wuwungan batu kecil kanan belakang? Tidak, khas Jawa: wuwungan emas di puncak Joglo!
    # Pondasi batu kali rata bawah
    draw_stone_foundation(d, 16, 130, 160, 16)
    # Dinding kayu jati gebyok
    draw_wood_wall(d, 20, 74, 152, 58)

    # Pintu kayu jati ukir ganda simetris di tengah
    box(d, 80, 86, 32, 46, (88, 50, 26, 255))
    box(d, 84, 90, 11, 41, (132, 82, 42, 255))
    box(d, 97, 90, 11, 41, (132, 82, 42, 255))
    # Panel ukiran pintu & kenop kuningan
    box(d, 86, 94, 7, 14, (112, 68, 34, 255))
    box(d, 99, 94, 7, 14, (112, 68, 34, 255))
    rect(d, 93, 112, 2, 3, (244, 196, 68, 255))
    rect(d, 97, 112, 2, 3, (244, 196, 68, 255))

    # Jendela kisi bercahaya kiri & kanan
    draw_glow_window(d, 38, 92, 24, 22)
    draw_glow_window(d, 130, 92, 24, 22)

    # Dek / lantai beranda kayu lurus di depan
    box(d, 12, 128, 168, 10, (176, 120, 66, 255))
    for px in range(16, 178, 8):
        rect(d, px, 130, 1, 6, (108, 66, 34, 255))

    # Tangga turun lurus di tengah (sejajar pintu)
    box(d, 76, 136, 40, 8, (186, 132, 74, 255))
    box(d, 72, 143, 48, 8, (162, 108, 56, 255))
    box(d, 68, 150, 56, 7, (136, 86, 44, 255))

    # Tiang Soko Guru beranda depan
    for tx in (18, 64, 120, 166):
        box(d, tx, 74, 8, 56, (124, 74, 38, 255))
        rect(d, tx + 2, 75, 2, 54, (168, 112, 62, 255))
        # Umpak batu di kaki tiang
        box(d, tx - 1, 125, 10, 5, (148, 152, 156, 255))

    # Pagar beranda kayu kiri & kanan (celah tangga di tengah)
    for rx, rw in ((26, 38), (128, 38)):
        box(d, rx, 112, rw, 5, (182, 126, 68, 255))
        box(d, rx, 124, rw, 4, (142, 92, 48, 255))
        for bal in range(rx + 4, rx + rw - 2, 6):
            box(d, bal, 115, 3, 10, (162, 108, 56, 255))

    # Lentera teras menggantung simetris
    draw_lantern(d, 70, 76)
    draw_lantern(d, 116, 76)

    # Pot bunga hangat di beranda
    draw_flower_pot(d, 30, 114)
    draw_flower_pot(d, 150, 114)

    # Atap Joglo bawah (brunjung melebar lurus ke depan)
    draw_tile_roof(d, (46, 6), (146, 186), 34, 72, edge_gold=True)
    # Atap Joglo atas (tajug khas Jawa simetris)
    draw_tile_roof(d, (80, 44), (112, 148), 8, 36, base=(192, 78, 52, 255), dark=(132, 42, 26, 255), light=(228, 114, 74, 255))

    # Wuwungan ukir terakota & emas di puncak Joglo
    box(d, 74, 5, 44, 6, (218, 168, 86, 255))
    rect(d, 76, 6, 40, 2, (248, 214, 112, 255))
    box(d, 91, 1, 10, 5, (244, 198, 68, 255))
    box(d, 69, 2, 6, 7, (192, 78, 52, 255))
    box(d, 117, 2, 6, 7, (192, 78, 52, 255))

    img.save(os.path.join(OUT_DIR, "building_joglo.png"), "PNG")


def make_warung_front():
    # Warung Bu Sari tampak DEPAN LURUS (seperti Pierre's Store / cozy village shop)
    img = Image.new("RGBA", (176, 144), TRANS)
    d = ImageDraw.Draw(img)

    # Pondasi batu
    draw_stone_foundation(d, 14, 122, 148, 14)
    # Dinding bambu/kayu hangat
    draw_wood_wall(d, 18, 62, 140, 62, base=(196, 152, 92, 255), groove=(138, 96, 48, 255), hi=(224, 186, 124, 255))

    # Pintu kayu sisi kanan
    box(d, 118, 78, 28, 46, (108, 64, 34, 255))
    box(d, 122, 82, 20, 41, (148, 94, 50, 255))
    draw_glow_window(d, 125, 86, 14, 12)
    rect(d, 137, 106, 3, 3, (244, 196, 68, 255))

    # Jendela saji / etalase terbuka di sisi kiri-tengah
    box(d, 28, 72, 78, 36, (58, 34, 20, 255))
    rect(d, 30, 74, 74, 32, (82, 48, 28, 255))
    # Cahaya dalam warung hangat
    rect(d, 32, 76, 70, 14, (132, 78, 38, 255))
    # Toples & barang dagangan berwarna-warni
    for jx, col in ((38, (226, 66, 66, 255)), (50, (244, 198, 68, 255)), (62, (112, 186, 76, 255)), (74, (108, 198, 224, 255)), (86, (238, 122, 54, 255))):
        box(d, jx, 90, 9, 13, col)
        rect(d, jx + 1, 91, 3, 6, (255, 248, 232, 180))
        box(d, jx - 1, 88, 11, 3, (158, 108, 62, 255))

    # Rentengan cabai rawit & bawang gantung
    for cx in (34, 42, 92):
        for cy in range(74, 86, 3):
            rect(d, cx, cy, 3, 3, (224, 44, 48, 255) if cx != 42 else (240, 234, 214, 255))

    # Meja kayu saji depan etalase
    box(d, 24, 102, 86, 7, (176, 120, 64, 255))
    rect(d, 25, 103, 84, 2, (218, 168, 106, 255))
    # Karung beras & keranjang sayur di samping
    box(d, 26, 112, 18, 18, (216, 188, 132, 255))
    rect(d, 28, 110, 14, 5, (248, 244, 228, 255))
    box(d, 48, 116, 20, 14, (162, 106, 54, 255))
    rect(d, 50, 113, 7, 5, (226, 56, 56, 255))
    rect(d, 58, 113, 8, 5, (92, 178, 62, 255))

    # Kanopi kain belang merah-krem di atas etalase warung
    for sx in range(22, 112, 10):
        col = (196, 58, 48, 255) if ((sx - 22) // 10) % 2 == 0 else (248, 236, 202, 255)
        box(d, sx, 60, 11, 14, col)

    # Papan nama kayu kecil di atas atap depan
    box(d, 52, 48, 72, 12, (112, 68, 34, 255))
    box(d, 55, 50, 66, 8, (244, 228, 182, 255))
    for lx in range(60, 114, 6):
        rect(d, lx, 53, 4, 2, (108, 56, 28, 255))

    # Tangga depan pintu
    box(d, 114, 128, 36, 8, (168, 114, 60, 255))
    box(d, 110, 134, 44, 7, (142, 92, 46, 255))

    # Atap pelana genteng terakota lurus simetris
    draw_tile_roof(d, (20, 6), (156, 170), 12, 54, base=(178, 76, 48, 255), dark=(124, 44, 26, 255), light=(214, 112, 72, 255), edge_gold=False)
    box(d, 18, 9, 140, 6, (192, 86, 52, 255))
    rect(d, 20, 10, 136, 2, (228, 132, 86, 255))
    draw_lantern(d, 148, 66)

    img.save(os.path.join(OUT_DIR, "building_warung.png"), "PNG")


def make_balai_front():
    # Balai Desa / Pendopo Nusantara tampak DEPAN LURUS
    img = Image.new("RGBA", (192, 156), TRANS)
    d = ImageDraw.Draw(img)

    draw_stone_foundation(d, 14, 126, 164, 18)
    # Lantai pendopo terbuka warna krem terang
    box(d, 18, 118, 156, 12, (224, 212, 188, 255))
    draw_wood_wall(d, 36, 76, 120, 44, base=(122, 76, 44, 255), groove=(82, 48, 26, 255), hi=(158, 104, 60, 255))
    # Pintu besar balai
    box(d, 78, 82, 36, 38, (76, 44, 24, 255))
    box(d, 82, 86, 13, 33, (148, 94, 48, 255))
    box(d, 97, 86, 13, 33, (148, 94, 48, 255))
    draw_glow_window(d, 46, 86, 22, 20)
    draw_glow_window(d, 124, 86, 22, 20)

    # Tiang-tiang pendopo megah di depan
    for tx in (20, 56, 128, 164):
        box(d, tx, 72, 8, 50, (112, 66, 32, 255))
        rect(d, tx + 2, 73, 2, 48, (206, 162, 82, 255))
        box(d, tx - 2, 117, 12, 5, (186, 190, 194, 255))

    draw_lantern(d, 34, 74)
    draw_lantern(d, 152, 74)

    # Tangga lebar depan balai
    box(d, 68, 130, 56, 9, (188, 192, 196, 255))
    box(d, 62, 138, 68, 9, (158, 164, 168, 255))
    box(d, 56, 146, 80, 7, (132, 138, 142, 255))

    # Atap pendopo hijau-terakota khas keraton/balai Jawa
    draw_tile_roof(d, (44, 6), (148, 186), 34, 70, base=(58, 116, 74, 255), dark=(36, 78, 48, 255), light=(92, 156, 102, 255), edge_gold=True)
    draw_tile_roof(d, (80, 46), (112, 146), 8, 36, base=(186, 78, 48, 255), dark=(124, 42, 24, 255), light=(226, 114, 72, 255))
    box(d, 76, 4, 40, 6, (238, 188, 66, 255))
    box(d, 92, 0, 8, 5, (255, 224, 96, 255))

    img.save(os.path.join(OUT_DIR, "building_balai.png"), "PNG")


def make_npc_sprite(filename, *, skin, hair, hat_fn, top, top_hi, sash, bottom, boots, mustache=False, prop_fn=None):
    # Sprite chibi 64x96 proporsi 2.5 kepala serasi dengan player_front & npc_bu_sari
    img = Image.new("RGBA", (64, 96), TRANS)
    d = ImageDraw.Draw(img)

    # Kaki & sepatu
    box(d, 20, 78, 10, 14, boots)
    box(d, 34, 78, 10, 14, boots)
    # Celana / kain batik bawah
    box(d, 19, 62, 26, 18, bottom)
    rect(d, 31, 68, 2, 12, OUTLINE)

    # Tubuh & lengan
    box(d, 12, 42, 9, 22, top)
    box(d, 43, 42, 9, 22, top)
    box(d, 12, 58, 8, 8, skin)
    box(d, 44, 58, 8, 8, skin)
    box(d, 18, 40, 28, 25, top)
    rect(d, 20, 42, 24, 4, top_hi)
    # Selendang / sabuk / celemek
    if sash:
        box(d, 18, 58, 28, 6, sash)
        rect(d, 29, 59, 6, 4, (244, 196, 68, 255))

    # Kepala chibi hangat
    box(d, 14, 14, 36, 28, skin)
    rect(d, 16, 16, 32, 4, (min(255, skin[0] + 18), min(255, skin[1] + 14), min(255, skin[2] + 10), 255))
    # Telinga
    box(d, 11, 26, 4, 8, skin)
    box(d, 49, 26, 4, 8, skin)
    # Rambut samping
    box(d, 14, 14, 36, 9, hair)
    rect(d, 14, 21, 5, 6, hair)
    rect(d, 45, 21, 5, 6, hair)

    # Mata besar ramah + pipi merona + senyum
    box(d, 21, 26, 6, 7, OUTLINE)
    rect(d, 22, 27, 2, 2, (255, 255, 255, 255))
    box(d, 37, 26, 6, 7, OUTLINE)
    rect(d, 38, 27, 2, 2, (255, 255, 255, 255))
    rect(d, 17, 33, 5, 3, (224, 128, 108, 255))
    rect(d, 42, 33, 5, 3, (224, 128, 108, 255))
    rect(d, 29, 35, 6, 2, (112, 62, 38, 255))

    if mustache:
        box(d, 23, 33, 18, 4, (238, 234, 224, 255))
        rect(d, 25, 34, 14, 2, (255, 255, 255, 255))

    if hat_fn:
        hat_fn(d)
    if prop_fn:
        prop_fn(d)

    img.save(os.path.join(OUT_DIR, filename), "PNG")


def make_all_npcs():
    # 1. Pak Darma (sesepuh petani di tepi sawah) — blangkon/peci Jawa & baju lurik
    def blangkon(d):
        box(d, 11, 10, 42, 10, (124, 78, 38, 255))
        rect(d, 13, 12, 38, 3, (176, 124, 68, 255))
        for bx in range(15, 48, 6):
            rect(d, bx, 15, 3, 3, (88, 52, 24, 255))

    make_npc_sprite(
        "npc_pak_darma.png",
        skin=(206, 142, 92, 255),
        hair=(212, 206, 194, 255),
        hat_fn=blangkon,
        top=(128, 92, 58, 255),
        top_hi=(168, 126, 82, 255),
        sash=(78, 52, 32, 255),
        bottom=(52, 62, 74, 255),
        boots=(76, 46, 26, 255),
        mustache=True,
    )

    # 2. Mbah Tarno (pandai besi di Desa Nusantara) — ikat kepala merah & celemek kulit
    def headband_red(d):
        box(d, 13, 15, 38, 6, (192, 48, 44, 255))
        rect(d, 15, 16, 34, 2, (238, 92, 78, 255))

    def hammer(d):
        box(d, 48, 42, 4, 24, (132, 84, 42, 255))
        box(d, 44, 38, 14, 7, (136, 144, 150, 255))
        rect(d, 45, 39, 10, 2, (198, 204, 210, 255))

    make_npc_sprite(
        "npc_mbah_tarno.png",
        skin=(186, 124, 78, 255),
        hair=(72, 66, 62, 255),
        hat_fn=headband_red,
        top=(92, 58, 38, 255),
        top_hi=(128, 86, 56, 255),
        sash=(162, 114, 68, 255),
        bottom=(54, 48, 44, 255),
        boots=(58, 38, 24, 255),
        mustache=True,
        prop_fn=hammer,
    )

    # 3. Raka (nelayan di dermaga Pantai Nelayan) — ikat kepala biru laut & pancing kecil
    def headband_blue(d):
        box(d, 13, 14, 38, 6, (44, 122, 178, 255))
        rect(d, 15, 15, 34, 2, (108, 194, 232, 255))

    def rod(d):
        for i in range(18):
            rect(d, 46 + i // 2, 62 - i * 2, 2, 3, (162, 112, 58, 255))

    make_npc_sprite(
        "npc_raka.png",
        skin=(192, 128, 82, 255),
        hair=(46, 36, 30, 255),
        hat_fn=headband_blue,
        top=(52, 136, 172, 255),
        top_hi=(104, 188, 218, 255),
        sash=(218, 186, 112, 255),
        bottom=(42, 74, 98, 255),
        boots=(92, 58, 34, 255),
        prop_fn=rod,
    )

    # 4. Ayu (penjaga hutan & candi di Hutan Hujan) — kebaya hijau zamrud & bunga kamboja
    def flower_hair(d):
        box(d, 18, 6, 28, 12, (48, 34, 26, 255))
        box(d, 40, 12, 8, 8, (255, 248, 224, 255))
        rect(d, 43, 15, 3, 3, (244, 196, 68, 255))

    make_npc_sprite(
        "npc_ayu.png",
        skin=(222, 166, 118, 255),
        hair=(48, 34, 26, 255),
        hat_fn=flower_hair,
        top=(56, 146, 92, 255),
        top_hi=(108, 198, 134, 255),
        sash=(240, 196, 78, 255),
        bottom=(122, 68, 42, 255),
        boots=(76, 48, 30, 255),
    )

    # 5. Bima (penambang di Gunung Merapi) — helm tambang kuning berlampu
    def helmet(d):
        box(d, 12, 8, 40, 12, (226, 172, 48, 255))
        rect(d, 14, 10, 36, 3, (252, 222, 112, 255))
        box(d, 27, 10, 10, 8, (255, 246, 186, 255))
        rect(d, 29, 12, 6, 4, (255, 255, 255, 255))

    make_npc_sprite(
        "npc_bima.png",
        skin=(202, 138, 92, 255),
        hair=(54, 40, 32, 255),
        hat_fn=helmet,
        top=(132, 58, 44, 255),
        top_hi=(178, 86, 64, 255),
        sash=(64, 52, 48, 255),
        bottom=(62, 66, 72, 255),
        boots=(52, 36, 28, 255),
    )


if __name__ == "__main__":
    make_joglo_front()
    make_warung_front()
    make_balai_front()
    make_all_npcs()
    print("Generated straight-on Stardew-style buildings (Joglo, Warung, Balai) and 5 new NPC sprites!")
