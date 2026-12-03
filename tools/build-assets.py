"""
Génère public/assets/ à partir des packs Kenney (CC0), en les recolorant
dans la palette « néon violet » du logo du Musée 2046,
et dessine le mobilier du musée (sols, murs, vitrines, colonnes…).

Usage :
    python tools/build-assets.py <dossier-des-packs>

Le dossier doit contenir les archives Kenney extraites :
    tiny-dungeon/   (Tiny Dungeon 1.0)
    tiny-town/      (Tiny Town 1.1)
    playing-cards/  (Playing Cards Pack)
    boardgame/      (Boardgame Pack v2)
    pixel-ui/       (Pixel UI Pack)
    onebit/         (1-Bit Pack 1.1)
Chaque dossier peut contenir directement les fichiers, ou un sous-dossier « x ».

Les indices de tuiles produits ici doivent rester alignés avec src/game/assets.js.
"""

import math
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets"
T = 16

# ---------------------------------------------------------------- couleurs des packs Kenney

SAND = [(189, 108, 74), (207, 130, 84), (225, 154, 101), (234, 165, 108), (247, 194, 130)]
VOID = (118, 59, 54)
INK = (63, 38, 49)
STONE_LIGHT = (192, 203, 220)
STONE_MID = (139, 155, 180)

NIGHT = {VOID: (12, 8, 22), INK: (6, 4, 12)}

# Pierre des murs et des socles : gris bleuté → gris lavande, accordé au logo.
LAVENDER = {(192, 203, 220): (222, 212, 242), (139, 155, 180): (152, 138, 186), (38, 43, 68): (38, 26, 62),
            (82, 96, 124): (86, 72, 120)}


def recolor(img, mapping):
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in mapping:
                px[x, y] = (*mapping[(r, g, b)], a)
    return out


def find_pack(base, name):
    folder = base / name
    return folder / "x" if (folder / "x").is_dir() else folder


class Sheet:
    def __init__(self, path):
        self.img = Image.open(path).convert("RGBA")

    def tile(self, i):
        x, y = (i % 12) * T, (i // 12) * T
        return self.img.crop((x, y, x + T, y + T))


def overlay_diff(base, src, ref, replace=None):
    """Colle sur `base` les pixels de `src` qui diffèrent de `ref` (rebords de murs)."""
    out = base.copy()
    bp, sp, rp = out.load(), src.load(), ref.load()
    for y in range(T):
        for x in range(T):
            if sp[x, y] != rp[x, y]:
                color = sp[x, y]
                if replace and color[:3] in replace:
                    color = (*replace[color[:3]], 255)
                bp[x, y] = color
    return out


# ---------------------------------------------------------------- musée : dessin procédural
#
# Les sols, les murs et le mobilier du musée sont dessinés ici, pixel par pixel, dans le style
# des packs Kenney (contour sombre, trois ou quatre tons par matière). Rien n'est importé :
# ces images sont produites par ce script et suivent la licence du projet.

OUT_C = (20, 13, 34)
MARBLE = [(98, 86, 136), (150, 138, 186), (196, 186, 226), (232, 226, 248)]  # ombre, moyen, clair, reflet
GOLD = [(132, 86, 30), (196, 140, 52), (240, 196, 96), (255, 236, 170)]
VELVET = [(92, 16, 38), (140, 28, 56), (186, 52, 76)]
NEON = [(122, 70, 214), (166, 107, 255), (201, 155, 255)]
LEATHER = [(56, 34, 86), (82, 54, 120), (112, 80, 156)]
WOOD = [(74, 48, 52), (110, 74, 70), (126, 86, 78), (146, 104, 90)]

# Ordre identique à ROOMS dans src/data/museum.js (styles de murs et indices des tuiles).
ROOM_IDS = ["hall", "galerie", "hasard", "espace", "sante", "numerique", "climat"]
FLOOR_TYPES = ["marble", "parquet", "casino"]

# Couleur des murs de chaque salle, comme les cimaises peintes d'un vrai musée.
WALLS = {
    "hall": (120, 104, 164),
    "galerie": (118, 40, 66),
    "hasard": (66, 34, 100),
    "espace": (40, 50, 112),
    "sante": (30, 92, 94),
    "numerique": (96, 52, 138),
    "climat": (118, 98, 44),
}

# Trois couleurs par salle pour les petits tableaux accrochés aux murs.
ART = {
    "hall": [(201, 155, 255), (84, 52, 150), (255, 230, 160)],
    "galerie": [(214, 160, 90), (70, 104, 70), (170, 200, 230)],
    "hasard": [(232, 69, 55), (40, 30, 50), (240, 236, 250)],
    "espace": [(250, 240, 180), (20, 24, 64), (120, 160, 255)],
    "sante": [(67, 225, 179), (24, 74, 70), (240, 240, 250)],
    "numerique": [(209, 118, 208), (36, 20, 60), (117, 227, 255)],
    "climat": [(244, 180, 27), (70, 120, 56), (130, 196, 240)],
}


def rgba(c, a=255):
    return c if len(c) == 4 else (*c, a)


def shade(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c[:3])


def new(w, h):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def fill(img, x0, y0, x1, y1, c):
    """Rectangle plein, bornes incluses."""
    for y in range(max(0, y0), min(img.height, y1 + 1)):
        for x in range(max(0, x0), min(img.width, x1 + 1)):
            img.putpixel((x, y), rgba(c))


def dot(img, x, y, c):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), rgba(c))


def disc(img, cx, cy, r, color_at):
    for y in range(img.height):
        for x in range(img.width):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                c = color_at(x, y, d)
                if c:
                    img.putpixel((x, y), rgba(c))


def outline(img, color=OUT_C):
    """Ajoute le contour sombre des sprites Kenney autour de tout pixel opaque."""
    src = img.copy().load()
    out = img.load()
    for y in range(img.height):
        for x in range(img.width):
            if src[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < img.width and 0 <= ny < img.height and src[nx, ny][3] >= 128:
                    out[x, y] = rgba(color)
                    break
    return img


def from_ascii(rows, palette):
    img = new(len(rows[0]), len(rows))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in palette:
                img.putpixel((x, y), rgba(palette[ch]))
    return img


# ---------------------------------------------------------------- sols

def floor_tile(kind, variant):
    """variant : 0 uni, 1 détail, 2 ombré (sous un mur), 3 ombré + détail."""
    t = new(T, T)
    detail = variant in (1, 3)
    for y in range(T):
        for x in range(T):
            if kind == "marble":
                # Damier de grandes dalles, joints fins, quelques veines.
                light = ((x // 8) + (y // 8)) % 2 == 0
                c = (78, 66, 114) if light else (60, 50, 92)
                if x % 8 == 7 or y % 8 == 7:
                    c = (50, 40, 78)
                if detail and light and (x - y) % 8 == 0 and x % 8 < 6:
                    c = (98, 86, 134)
            elif kind == "parquet":
                # Parquet en damier (« à l'anglaise ») : carrés de 8 px, deux lames chacun,
                # posées une fois à l'horizontale, une fois à la verticale.
                horizontal = ((x // 8) + (y // 8)) % 2 == 0
                along, across = (x % 8, y % 8) if horizontal else (y % 8, x % 8)
                plank = across // 4
                c = WOOD[2] if plank == 0 else WOOD[1]
                if across % 4 == 3:
                    c = WOOD[0]
                elif (along + plank * 3 + across) % 7 == 0:
                    c = WOOD[3] if plank == 0 else (102, 68, 68)
                if detail and along == 4 and across % 4 == 1:
                    c = WOOD[0]
            else:
                # Moquette de casino : losanges violets, clous dorés.
                c = (40, 18, 56)
                if (x + y) % 8 == 0 or (x - y) % 8 == 0:
                    c = (70, 34, 94)
                if x % 8 == 4 and y % 8 == 0:
                    c = (176, 128, 56)
                if detail and x % 8 == 0 and y % 8 == 4:
                    c = (120, 70, 150)
            t.putpixel((x, y), rgba(c))
    if variant >= 2:
        for y, f in ((0, 0.5), (1, 0.62), (2, 0.78), (3, 0.9)):
            for x in range(T):
                t.putpixel((x, y), rgba(shade(t.getpixel((x, y)), f)))
    return t


def rug_tile(ex, ey):
    """Tapis rouge à liseré doré, découpé en 9 morceaux (ex, ey ∈ {-1, 0, 1})."""
    t = new(T, T)
    for y in range(T):
        for x in range(T):
            d = 99
            if ex == -1: d = min(d, x)
            if ex == 1: d = min(d, 15 - x)
            if ey == -1: d = min(d, y)
            if ey == 1: d = min(d, 15 - y)
            if d == 0:
                c = (54, 12, 30)
            elif d == 1:
                c = GOLD[1]
            elif d == 2:
                c = VELVET[0]
            else:
                c = VELVET[1]
                if (x % 4 == 1 and y % 4 == 1) or (x % 4 == 3 and y % 4 == 3):
                    c = (124, 24, 50)
            t.putpixel((x, y), rgba(c))
    return t


def door_tile():
    t = new(T, T)
    for y in range(T):
        for x in range(T):
            c = (70, 60, 104) if y % 5 else (52, 44, 82)
            if x in (0, 15):
                c = (44, 36, 70)
            t.putpixel((x, y), rgba(c))
    return t


# ---------------------------------------------------------------- murs

def painting(room, variant):
    """Petit tableau de 8 × 5 pixels."""
    a, b, c = ART[room]
    img = new(8, 5)
    for y in range(5):
        for x in range(8):
            if variant == 0:  # paysage
                col = c if y < 2 else b
                if y == 2 and x in (2, 3, 4):
                    col = b
                if y == 1 and x in (3, 4):
                    col = b
                if (x, y) == (6, 0):
                    col = a
            elif variant == 1:  # portrait
                col = shade(b, 0.7)
                if x in (3, 4) and y in (1, 2):
                    col = (236, 204, 178)
                if y >= 3 and 2 <= x <= 5:
                    col = a
                if y == 0 and x in (3, 4):
                    col = shade(a, 0.6)
            else:  # composition abstraite
                col = a if x < 4 else (c if y < 2 else b)
                if x == 4 or (y == 2 and x > 4):
                    col = OUT_C
            img.putpixel((x, y), rgba(col))
    return img


def face_tile(room, variant):
    """Mur vu de face : corniche, enduit coloré, cimaise, lambris, plinthe.
    variant : 0 uni, 1 bout gauche, 2 bout droit, 3 isolé, 4–6 tableau, 7 applique lumineuse."""
    c = WALLS[room]
    t = new(T, T)
    for y in range(T):
        for x in range(T):
            if y == 0:
                col = shade(c, 1.45)
            elif y == 1:
                col = shade(c, 0.62)
            elif y <= 10:
                col = c
            elif y == 11:
                col = shade(c, 1.35)
            elif y <= 14:
                col = shade(c, 0.75 if y == 12 else 0.6)
                if x % 8 == 0:
                    col = shade(c, 0.45)
            else:
                col = (24, 16, 38)
            t.putpixel((x, y), rgba(col))
    if variant in (1, 3):
        for y in range(T):
            dot(t, 0, y, shade(c, 0.4))
            dot(t, 1, y, shade(t.getpixel((1, y)), 0.8))
    if variant in (2, 3):
        for y in range(T):
            dot(t, 15, y, shade(c, 0.4))
            dot(t, 14, y, shade(t.getpixel((14, y)), 0.8))
    if 4 <= variant <= 6:
        # Ombre portée, cadre doré, toile.
        for y in range(4, 11):
            dot(t, 13, y, shade(c, 0.72))
        for x in range(4, 14):
            dot(t, x, 10, shade(c, 0.72))
        fill(t, 3, 3, 12, 9, GOLD[1])
        for x in range(3, 13):
            dot(t, x, 3, GOLD[2])
        for y in range(3, 10):
            dot(t, 12, y, GOLD[0])
        for x in range(3, 13):
            dot(t, x, 9, GOLD[0])
        t.paste(painting(room, variant - 4), (4, 4))
    if variant == 7:
        # Applique : halo de lumière sur l'enduit, puis la lampe dorée.
        for y in range(2, 11):
            spread = (y - 2) // 2 + 1
            for x in range(8 - spread, 8 + spread):
                if 0 <= x < T:
                    dot(t, x, y, shade(c, 1.22 if y < 7 else 1.1))
        fill(t, 7, 3, 8, 4, GOLD[3])
        fill(t, 6, 5, 9, 5, GOLD[1])
        dot(t, 7, 6, GOLD[0])
        dot(t, 8, 6, GOLD[0])
    return t


def build_tiles(td):
    """Bande de tuiles. Indices : voir src/game/assets.js (TILES)."""
    void = td.tile(0)
    sand_as_void = {c: VOID for c in SAND}
    ledge_n = td.tile(26)   # rebord en haut (sol au nord)
    rim_e = td.tile(13)     # rebord à droite (sol à l'est)
    rim_w = td.tile(15)     # rebord à gauche (sol à l'ouest)

    tops = []
    # 0–7 : dessus de mur, masque N=1, E=2, W=4 (côtés qui donnent sur un sol)
    for mask in range(8):
        t = void
        if mask & 1:
            t = overlay_diff(t, ledge_n, void, sand_as_void)
        if mask & 2:
            t = overlay_diff(t, rim_e, void)
        if mask & 4:
            t = overlay_diff(t, rim_w, void)
        tops.append(recolor(recolor(t, NIGHT), LAVENDER))

    tiles = list(tops)
    tiles.append(door_tile())                                                   # 8 : seuil
    tiles += [floor_tile(kind, v) for kind in FLOOR_TYPES for v in range(4)]   # 9–20 : sols
    tiles += [rug_tile(ex, ey) for ey in (-1, 0, 1) for ex in (-1, 0, 1)]      # 21–29 : tapis
    tiles += [face_tile(room, v) for room in ROOM_IDS for v in range(8)]       # 30+ : murs

    strip = Image.new("RGBA", (T * len(tiles), T))
    for i, t in enumerate(tiles):
        strip.paste(t, (i * T, 0))
    return strip


# ---------------------------------------------------------------- mobilier

def plinth(w=16, h=10):
    """Socle en marbre avec sa plaque dorée (sans contour)."""
    img = new(w, h)
    fill(img, 0, 0, w - 1, 1, MARBLE[3])
    fill(img, 0, 2, w - 1, h - 2, MARBLE[1])
    fill(img, 0, 2, 1, h - 2, MARBLE[2])
    fill(img, w - 2, 2, w - 1, h - 2, MARBLE[0])
    fill(img, 0, h - 1, w - 1, h - 1, MARBLE[0])
    fill(img, w // 2 - 3, 4, w // 2 + 2, 5, GOLD[1])
    fill(img, w // 2 - 3, 4, w // 2 + 2, 4, GOLD[2])
    return img


def glass_case(content):
    """Vitrine en verre sur socle : `content` (16 × 16) est posé derrière la vitre."""
    img = new(22, 31)
    img.paste(plinth(18, 10), (2, 20))
    # Caisson de verre : montants, base métallique, verre teinté.
    fill(img, 2, 2, 19, 19, (150, 140, 220, 40))
    if content is not None:
        img.alpha_composite(content, (3, 3))
    for x in range(2, 20):
        dot(img, x, 1, MARBLE[3])
        dot(img, x, 19, MARBLE[0])
    for y in range(2, 19):
        dot(img, 2, y, MARBLE[2])
        dot(img, 19, y, MARBLE[1])
    # Reflets sur la vitre.
    for x, y in ((4, 4), (5, 4), (4, 5), (15, 4), (16, 5), (17, 6), (16, 4), (17, 5)):
        dot(img, x, y, (255, 255, 255, 150))
    return outline(img)


def icon_content(icon):
    tile = icon.copy()
    px = tile.load()
    for j in range(T):
        for i in range(T):
            if px[i, j][3]:
                px[i, j] = rgba(ICON_COLOR)
    return tile


def veiled_content():
    """Vitrine voilée d'un drap de velours : le souvenir du futur reste à révéler."""
    img = new(16, 16)
    for y in range(16):
        for x in range(16):
            col = (96, 48, 150)
            if x in (3, 8, 13):
                col = (70, 32, 116)
            elif x in (5, 10):
                col = (132, 86, 196)
            if y == 15 and x % 3 == 0:
                continue
            img.putpixel((x, y), rgba(col))
    q = ["#####", "#...#", "...##", "..##.", "..#..", ".....", "..#.."]
    for y, row in enumerate(q):
        for x, ch in enumerate(row):
            if ch == "#":
                dot(img, 6 + x, 4 + y, GOLD[2])
    return img


def souvenir_content():
    """Le souvenir reconstitué : une carte dorée exposée."""
    img = new(16, 16)
    fill(img, 4, 1, 11, 14, GOLD[1])
    fill(img, 5, 2, 10, 13, GOLD[2])
    for x, y in ((7, 5), (8, 5), (6, 7), (7, 7), (8, 7), (9, 7), (7, 8), (8, 8), (7, 9), (8, 9), (6, 10), (9, 10)):
        dot(img, x, y, GOLD[0])
    for x, y in ((2, 3), (13, 2), (1, 9), (14, 11)):
        dot(img, x, y, GOLD[3])
    return img


def column():
    img = new(16, 42)
    fill(img, 1, 1, 14, 2, MARBLE[3])
    fill(img, 2, 3, 13, 4, MARBLE[2])
    fill(img, 3, 5, 12, 5, MARBLE[0])
    for y in range(6, 36):
        for x in range(3, 13):
            col = MARBLE[1]
            if x in (3, 4):
                col = MARBLE[2]
            elif x in (6, 9):
                col = MARBLE[0]
            elif x == 12:
                col = MARBLE[0]
            dot(img, x, y, col)
    fill(img, 2, 36, 13, 37, MARBLE[2])
    fill(img, 1, 38, 14, 39, MARBLE[1])
    fill(img, 1, 40, 14, 40, MARBLE[0])
    return outline(img)


def bench():
    img = new(34, 18)
    fill(img, 2, 3, 31, 8, LEATHER[1])
    fill(img, 2, 3, 31, 3, LEATHER[2])
    for x in range(5, 31, 5):
        dot(img, x, 5, LEATHER[0])
        dot(img, x + 2, 7, LEATHER[0])
    fill(img, 2, 9, 31, 10, WOOD[2])
    fill(img, 2, 11, 31, 11, WOOD[0])
    fill(img, 4, 12, 6, 15, WOOD[0])
    fill(img, 27, 12, 29, 15, WOOD[0])
    return outline(img)


def bust():
    img = new(18, 33)
    disc(img, 8.5, 5, 3.6, lambda x, y, d: MARBLE[3] if x < 8 else MARBLE[2])
    fill(img, 7, 8, 10, 10, MARBLE[1])
    for y in range(10, 14):
        spread = 2 + (y - 10)
        fill(img, 8 - spread, y, 9 + spread, y, MARBLE[2] if y < 12 else MARBLE[1])
    p = plinth(14, 17)
    img.paste(p, (2, 14))
    return outline(img)


def chip_statue():
    """Sculpture du hall : un jeton géant posé sur un piédestal, emblème du musée-casino."""
    img = new(34, 46)
    disc(img, 18, 15, 12, lambda x, y, d: (60, 30, 104))  # tranche du jeton
    def face(x, y, d):
        if d > 8.5:
            seg = int(((math.atan2(y - 14, x - 16.5) + math.pi) / (2 * math.pi)) * 8) % 2
            return (240, 236, 255) if seg else NEON[1]
        if d > 7.2:
            return GOLD[0]
        return GOLD[2] if (x + y) % 7 else GOLD[3]
    disc(img, 16.5, 14, 12, face)
    for x, y in ((14, 11), (15, 11), (13, 12), (16, 13), (17, 14), (13, 16), (14, 16), (15, 16), (16, 16)):
        dot(img, x, y, GOLD[0])
    fill(img, 14, 26, 19, 29, GOLD[0])
    p = plinth(26, 15)
    img.paste(p, (4, 30))
    return outline(img)


def desk():
    """Banque d'accueil de Fortuna, liseré néon."""
    img = new(50, 26)
    fill(img, 1, 4, 48, 8, MARBLE[2])
    fill(img, 1, 4, 48, 4, MARBLE[3])
    fill(img, 1, 9, 48, 22, (48, 32, 80))
    fill(img, 1, 11, 48, 11, NEON[1])
    fill(img, 1, 12, 48, 12, NEON[0])
    for x in range(8, 48, 10):
        fill(img, x, 14, x, 21, (36, 24, 62))
    fill(img, 1, 22, 48, 22, (30, 20, 50))
    # Écran, sonnette, documents.
    fill(img, 20, 0, 28, 5, (30, 20, 50))
    fill(img, 21, 1, 27, 4, NEON[2])
    fill(img, 24, 6, 24, 6, (30, 20, 50))
    fill(img, 37, 3, 39, 4, GOLD[2])
    dot(img, 38, 2, GOLD[3])
    fill(img, 8, 5, 12, 6, (236, 230, 250))
    return outline(img)


def panel(variant):
    """Cimaise mobile de la grande galerie, avec une grande toile."""
    img = new(34, 34)
    wall = WALLS["galerie"]
    fill(img, 2, 2, 31, 25, shade(wall, 1.15))
    fill(img, 2, 2, 31, 3, shade(wall, 1.5))
    fill(img, 2, 24, 31, 25, shade(wall, 0.7))
    fill(img, 5, 26, 7, 31, (40, 28, 52))
    fill(img, 26, 26, 28, 31, (40, 28, 52))
    fill(img, 6, 5, 27, 21, GOLD[1])
    fill(img, 6, 5, 27, 5, GOLD[2])
    fill(img, 6, 21, 27, 21, GOLD[0])
    for y in range(6, 21):
        for x in range(7, 27):
            if variant == 0:  # paysage de montagnes au soleil couchant
                col = (236, 150, 110) if y < 9 else (200, 110, 140) if y < 12 else (90, 60, 120)
                if y >= 12 - max(0, 4 - abs(x - 13) // 2) and y < 16:
                    col = (70, 50, 100)
                if y >= 16:
                    col = (50, 80, 130) if (x + y) % 5 else (120, 160, 210)
                if math.hypot(x - 21, y - 9) < 2.2:
                    col = (255, 230, 160)
            else:  # nuit étoilée
                col = (24, 30, 80) if y < 15 else (20, 50, 40)
                if (x * 7 + y * 13) % 17 == 0 and y < 14:
                    col = (250, 240, 180)
                if math.hypot(x - 20, y - 9) < 2.5:
                    col = (250, 230, 140)
                if y >= 15 and (x - 9) ** 2 < (21 - y) * 3:
                    col = (14, 30, 24)
            dot(img, x, y, col)
    return outline(img)


def slot_machine():
    img = new(18, 29)
    fill(img, 3, 1, 13, 4, VELVET[2])
    fill(img, 5, 1, 11, 2, GOLD[3])
    fill(img, 2, 5, 14, 27, (84, 46, 140))
    fill(img, 2, 5, 3, 27, (110, 70, 170))
    fill(img, 4, 8, 12, 13, (24, 16, 38))
    for i, col in enumerate(((232, 69, 55), GOLD[2], (67, 225, 179))):
        fill(img, 5 + i * 3, 9, 6 + i * 3, 12, col)
    fill(img, 4, 15, 12, 16, (50, 28, 84))
    dot(img, 5, 15, (232, 69, 55))
    dot(img, 8, 15, GOLD[2])
    fill(img, 4, 22, 12, 24, GOLD[1])
    fill(img, 15, 7, 15, 14, (190, 190, 210))
    fill(img, 15, 5, 16, 6, (232, 69, 55))
    return outline(img)


def rope(post_only=False):
    """Poteau doré et cordon de velours (une tuile ; on les aligne pour former une barrière)."""
    img = new(T, T)
    if not post_only:
        for x in range(3, T):
            y = 7 + round(2.5 * math.sin(math.pi * (x - 3) / 13))
            dot(img, x, y, VELVET[2])
            dot(img, x, y + 1, VELVET[0])
    fill(img, 0, 13, 4, 15, (52, 38, 72))
    fill(img, 1, 6, 1, 13, GOLD[2])
    fill(img, 2, 6, 2, 13, GOLD[1])
    fill(img, 3, 6, 3, 13, GOLD[0])
    fill(img, 1, 4, 3, 5, GOLD[3])
    return img


def potted_plant():
    art = [
        "........g.......",
        "....g..gg..g....",
        "...gLg.gL.gLg...",
        "..gLLg.gLggLLg..",
        "..gLg.gLLg.gLg..",
        ".gLg.gLggLg.gLg.",
        ".gg.gLg..gLg.gg.",
        "...gLgg..ggLg...",
        "..gLg.gLLg.gLg..",
        "..gg.gLggLg.gg..",
        "....gLg..gLg....",
        "...gLg.DD.gLg...",
        "...gg..DD..gg...",
        ".......DD.......",
        "...PPPPPPPPPP...",
        "...ppppppppppp..",
        "....pPPPPPPPp...",
        "....pPPPPPPPp...",
        "....pPPPPPPPp...",
        ".....pPPPPPp....",
        ".....ppppppp....",
    ]
    img = from_ascii(art, {"g": (34, 96, 70), "L": (72, 168, 112), "D": (70, 44, 50),
                           "P": (150, 86, 116), "p": (104, 56, 84)})
    framed = new(18, 23)
    framed.paste(img, (1, 1))
    return outline(framed)


def entrance():
    """Portes vitrées de l'entrée, vues du dessus, posées sur le mur du bas."""
    img = new(32, T)
    fill(img, 0, 0, 31, 15, (24, 16, 38))
    fill(img, 2, 0, 29, 3, MARBLE[1])
    fill(img, 2, 0, 29, 0, MARBLE[3])
    fill(img, 3, 4, 28, 15, (44, 34, 80))
    for x in (3, 15, 16, 28):
        fill(img, x, 4, x, 15, GOLD[1])
    for x, y in ((6, 6), (7, 7), (8, 8), (20, 6), (21, 7), (22, 8)):
        dot(img, x, y, (170, 160, 230))
    return img


def light_pool():
    """Flaque de lumière douce sous les œuvres (ajoutée en mode additif par Phaser)."""
    img = new(40, 16)
    for y in range(16):
        for x in range(40):
            d = ((x - 19.5) / 19.5) ** 2 + ((y - 7.5) / 7.5) ** 2
            if d <= 1:
                img.putpixel((x, y), (190, 150, 255, 70 if d < 0.45 else 36))
    return img


def build_sprites(td, tt, icons_sheet):
    sprites = {}
    # Visiteur : t-shirt aux couleurs des jetons
    sprites["visitor"] = recolor(recolor(td.tile(85), {STONE_LIGHT: (67, 225, 179), STONE_MID: (37, 149, 106)}), LAVENDER)
    # Fortuna, la croupière
    sprites["fortuna"] = recolor(td.tile(99), LAVENDER)

    for name, icon in icons_sheet.items():
        sprites[f"case-{name}"] = glass_case(icon_content(icon))
    sprites["case-veiled"] = glass_case(veiled_content())
    sprites["case-souvenir"] = glass_case(souvenir_content())
    sprites["plinth"] = outline(_pad(plinth(18, 10)))

    # Table de jeu sur deux tuiles, plateau en tapis vert
    base = td.tile(72)
    table = Image.new("RGBA", (2 * T, T))
    table.paste(base.crop((0, 0, 8, T)), (0, 0))
    for x in range(8, 24):
        table.paste(base.crop((7, 0, 8, T)), (x, 0))
    table.paste(base.crop((8, 0, T, T)), (24, 0))
    felt = {SAND[3]: (26, 104, 70), SAND[4]: (44, 132, 92), SAND[2]: (22, 88, 60)}
    table = recolor(table, felt)
    for (x, y), c in {(9, 5): (232, 69, 55), (10, 5): (232, 69, 55), (21, 6): (254, 205, 60),
                      (22, 6): (254, 205, 60), (23, 4): (228, 237, 249)}.items():
        table.putpixel((x, y), (*c, 255))
    sprites["table"] = recolor(table, {**NIGHT, **LAVENDER})
    sprites["wheel"] = recolor(draw_wheel(), LAVENDER)

    sprites["plant"] = potted_plant()
    sprites["column"] = column()
    sprites["bench"] = bench()
    sprites["bust"] = bust()
    sprites["statue"] = chip_statue()
    sprites["desk"] = desk()
    sprites["panel-a"] = panel(0)
    sprites["panel-b"] = panel(1)
    sprites["slot"] = slot_machine()
    sprites["rope"] = rope()
    sprites["post"] = rope(post_only=True)
    sprites["entrance"] = entrance()
    sprites["light"] = light_pool()
    return sprites


def _pad(img):
    out = new(img.width + 2, img.height + 2)
    out.paste(img, (1, 1))
    return out


def draw_wheel():
    """Roue du temps dans le style des tuiles : contour sombre, 8 secteurs, pied en pierre."""
    img = Image.new("RGBA", (T, 24), (0, 0, 0, 0))
    px = img.load()
    colors = [(232, 69, 55), (38, 43, 68), (67, 225, 179), (38, 43, 68),
              (232, 69, 55), (38, 43, 68), (254, 205, 60), (38, 43, 68)]
    cx, cy = 7.5, 7.5
    for y in range(T):
        for x in range(T):
            d = math.hypot(x - cx, y - cy)
            if d > 7.6:
                continue
            if d > 6.6:
                px[x, y] = (38, 43, 68, 255)
            elif d > 5.6:
                px[x, y] = (254, 205, 60, 255)
            elif d < 1.6:
                px[x, y] = (228, 237, 249, 255)
            else:
                sector = int(((math.atan2(y - cy, x - cx) + math.pi) / (2 * math.pi)) * 8) % 8
                px[x, y] = (*colors[sector], 255)
    for y in range(16, 22):
        for x in range(6, 10):
            px[x, y] = (38, 43, 68, 255) if x in (6, 9) else (139, 155, 180, 255)
    for x in range(3, 13):
        px[x, 22] = (38, 43, 68, 255)
        px[x, 23] = (38, 43, 68, 255)
    for x in range(4, 12):
        px[x, 22] = (139, 155, 180, 255)
    for x in (7, 8):
        px[x, 0] = (228, 237, 249, 255)
    return img


# Objet exposé sur chaque socle : index de tuile dans le 1-Bit Pack (48 tuiles par ligne).
ICONS = {
    "ips": 695, "crispr": 558, "arnm": 479,            # santé : cellule, ciseaux, flacon
    "philae": 556, "ondes": 607, "trou-noir": 1001,     # espace : comète, ondes, spirale
    "paris": 401, "solaire": 555, "fusion": 605,        # climat : drapeau, soleil, étoile
    "smartphone": 1021, "alphago": 1035, "alphafold": 683,  # numérique : téléphone, pierre de go, protéine
}
ICON_COLOR = (244, 236, 255)  # blanc lavande, le halo violet est ajouté en CSS


def build_icons(packs):
    sheet = Image.open(find_pack(packs, "onebit") / "Tilesheet" / "colored_transparent_packed.png").convert("RGBA")
    icons = {}
    for name, index in ICONS.items():
        x, y = (index % 48) * T, (index // 48) * T
        tile = sheet.crop((x, y, x + T, y + T))
        px = tile.load()
        for j in range(T):
            for i in range(T):
                if px[i, j][3]:
                    px[i, j] = (*ICON_COLOR, 255)
        icons[name] = tile
    return icons


def build_ui(packs):
    ui = {}
    nine = find_pack(packs, "pixel-ui") / "9-Slice"
    panel = Image.open(nine / "Ancient" / "grey.png").convert("RGBA")
    ui["panel"] = recolor(panel, {
        (131, 135, 150): (22, 15, 36), (155, 157, 173): (96, 74, 140),
        (114, 118, 133): (14, 9, 24), (97, 99, 116): (7, 5, 12),
    })
    ui["inlay"] = recolor(Image.open(nine / "Ancient" / "grey_inlay.png").convert("RGBA"), {
        (131, 135, 150): (16, 11, 28), (114, 118, 133): (7, 5, 12),
    })
    for color in ("green", "red"):
        for suffix in ("", "_pressed"):
            ui[f"btn-{color}{suffix}"] = Image.open(nine / "Colored" / f"{color}{suffix}.png").convert("RGBA")
    # Bouton principal : le violet néon du logo (à la place du jaune).
    violet = {(255, 204, 0): (166, 107, 255), (255, 217, 72): (198, 152, 255),
              (205, 164, 0): (122, 70, 214), (168, 134, 0): (84, 44, 160)}
    for suffix in ("", "_pressed"):
        yellow = Image.open(nine / "Colored" / f"yellow{suffix}.png").convert("RGBA")
        ui[f"btn-violet{suffix}"] = recolor(yellow, violet)
    slate = {(238, 238, 238): (52, 38, 82), (255, 255, 255): (78, 60, 118),
             (213, 213, 213): (36, 26, 60), (170, 170, 170): (20, 14, 36)}
    for suffix in ("", "_pressed"):
        grey = Image.open(nine / "Colored" / f"grey{suffix}.png").convert("RGBA")
        ui[f"btn-slate{suffix}"] = recolor(grey, slate)
    green = Image.open(nine / "Colored" / "green.png").convert("RGBA")
    ui["felt"] = recolor(green, {
        (115, 205, 75): (22, 96, 64), (136, 224, 96): (44, 132, 92),
        (95, 177, 58): (14, 66, 44), (71, 131, 44): (8, 40, 26),
    })

    cards = find_pack(packs, "playing-cards") / "PNG" / "Cards (large)"
    for name in ("card_back", "card_empty", "card_hearts_A", "card_spades_A"):
        img = Image.open(cards / f"{name}.png").convert("RGBA")
        img = img.crop(img.getbbox())
        if name == "card_back":
            # Dos de carte « casino de nuit » : fond bleu nuit, motif or, liseré ardoise.
            img = recolor(img, {(199, 215, 236): (40, 24, 70), (255, 255, 255): (198, 152, 255),
                                (77, 87, 102): (7, 5, 12)})
        ui[name.replace("_", "-")] = img

    chips = find_pack(packs, "boardgame") / "PNG" / "Chips"
    for src, dst in (("chipWhiteBlue_border", "chip-5"), ("chipRedWhite_border", "chip-10"),
                     ("chipGreenWhite_border", "chip-20")):
        ui[dst] = Image.open(chips / f"{src}.png").convert("RGBA")
    return ui


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    packs = Path(sys.argv[1])
    td = Sheet(find_pack(packs, "tiny-dungeon") / "Tilemap" / "tilemap_packed.png")
    tt = Sheet(find_pack(packs, "tiny-town") / "Tilemap" / "tilemap_packed.png")

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "sprites").mkdir(parents=True)
    (OUT / "ui").mkdir(parents=True)
    (OUT / "icons").mkdir(parents=True)

    build_tiles(td).save(OUT / "tiles.png")
    icons = build_icons(packs)
    for name, img in icons.items():
        img.save(OUT / "icons" / f"{name}.png")
    for name, img in build_sprites(td, tt, icons).items():
        img.save(OUT / "sprites" / f"{name}.png")
    ui = build_ui(packs)
    for name, img in ui.items():
        img.save(OUT / "ui" / f"{name}.png")
    print(f"Assets écrits dans {OUT}")


if __name__ == "__main__":
    main()
