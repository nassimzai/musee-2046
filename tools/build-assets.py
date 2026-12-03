"""
Génère public/assets/ à partir des packs Kenney (CC0), en les recolorant
dans la palette « néon violet » du logo du Musée 2046.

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

import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets"
T = 16

# Ordre identique à ROOMS dans src/data/museum.js
ROOM_IDS = ["hall", "sante", "climat", "espace", "numerique", "hasard"]

# ---------------------------------------------------------------- couleurs

SAND = [(189, 108, 74), (207, 130, 84), (225, 154, 101), (234, 165, 108), (247, 194, 130)]
SAND_SPECK = (254, 201, 156)  # petits cailloux clairs des sols
VOID = (118, 59, 54)
INK = (63, 38, 49)
CRYSTAL = [(37, 149, 106), (67, 225, 179), (105, 255, 212)]  # foncé, moyen, clair
STONE_LIGHT = (192, 203, 220)
STONE_MID = (139, 155, 180)

# Sols : rampe de 4 teintes (ombre → clair), valeurs moyennes pour garder les contours lisibles.
FLOORS = {
    "hall": [(40, 32, 66), (48, 38, 78), (56, 44, 90), (80, 64, 118)],
    "sante": [(30, 76, 78), (36, 90, 90), (44, 104, 102), (66, 132, 124)],
    "climat": [(86, 74, 38), (100, 86, 44), (114, 98, 52), (146, 128, 76)],
    "espace": [(44, 46, 94), (54, 56, 110), (64, 66, 126), (88, 90, 156)],
    "numerique": [(70, 46, 96), (84, 56, 112), (98, 66, 128), (124, 90, 156)],
    "hasard": [(18, 74, 50), (22, 88, 60), (26, 104, 70), (44, 132, 92)],
}

# Joyaux exposés sur les socles, une couleur par salle.
GEMS = {
    "sante": CRYSTAL,
    "espace": [(0, 96, 170), (0, 153, 219), (117, 227, 255)],
    "climat": [(190, 112, 16), (244, 180, 27), (255, 230, 120)],
    "numerique": [(120, 50, 140), (209, 118, 208), (255, 180, 250)],
    "gold": [(190, 112, 16), (254, 205, 60), (255, 240, 170)],
}

NIGHT = {VOID: (12, 8, 22), INK: (6, 4, 12)}

# Pierre des murs et des socles : gris bleuté → gris lavande, accordé au logo.
LAVENDER = {(192, 203, 220): (222, 212, 242), (139, 155, 180): (152, 138, 186), (38, 43, 68): (38, 26, 62),
            (82, 96, 124): (86, 72, 120)}


def sand_to(ramp):
    """Associe les 5 tons de sable aux 4 tons de sol d'une salle."""
    return {SAND[0]: ramp[0], SAND[1]: ramp[1], SAND[2]: ramp[2], SAND[3]: ramp[2], SAND[4]: ramp[3], SAND_SPECK: ramp[3]}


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


def build_tiles(td):
    """Bande de tuiles. Indices : voir src/game/assets.js (TILES)."""
    void = td.tile(0)
    sand_as_void = {c: VOID for c in SAND}
    ledge_n = td.tile(26)   # rebord en haut (sol au nord)
    rim_e = td.tile(13)     # rebord à droite (sol à l'est)
    rim_w = td.tile(15)     # rebord à gauche (sol à l'ouest)

    tiles = []
    # 0–7 : dessus de mur, masque N=1, E=2, W=4 (côtés qui donnent sur un sol)
    for mask in range(8):
        t = void
        if mask & 1:
            t = overlay_diff(t, ledge_n, void, sand_as_void)
        if mask & 2:
            t = overlay_diff(t, rim_e, void)
        if mask & 4:
            t = overlay_diff(t, rim_w, void)
        tiles.append(t)
    # 8–12 : faces de mur (briques), extrémités, bannière
    tiles += [td.tile(40), td.tile(57), td.tile(59), td.tile(58), td.tile(29)]
    # 13 : seuil de porte (sol du hall)
    tiles.append(recolor(td.tile(48), sand_to(FLOORS["hall"])))
    # 14 + 4 × salle : sol uni, sol moucheté, sol ombré (sous un mur), ombré moucheté
    for room in ROOM_IDS:
        m = sand_to(FLOORS[room])
        tiles += [recolor(td.tile(i), m) for i in (48, 49, 50, 51)]

    strip = Image.new("RGBA", (T * len(tiles), T))
    for i, t in enumerate(tiles):
        strip.paste(recolor(t, NIGHT), (i * T, 0))
    return strip


def gem_map(gem):
    return dict(zip(CRYSTAL, gem))


def build_sprites(td, tt):
    sprites = {}
    # Visiteur : t-shirt aux couleurs des jetons
    sprites["visitor"] = recolor(td.tile(85), {STONE_LIGHT: (67, 225, 179), STONE_MID: (37, 149, 106)})
    # Fortuna, la croupière
    sprites["fortuna"] = td.tile(99)
    for room in ("sante", "espace", "climat", "numerique"):
        floor = sand_to(FLOORS[room])
        sprites[f"pedestal-{room}"] = recolor(td.tile(32), {**floor, **gem_map(GEMS[room])})
        sprites[f"vitrine-{room}"] = recolor(td.tile(31), floor)
        sprites[f"souvenir-{room}"] = recolor(td.tile(32), {**floor, **gem_map(GEMS["gold"])})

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
    sprites["table"] = table

    sprites["plant"] = tt.tile(16)
    sprites["wheel"] = draw_wheel()
    return sprites


def draw_wheel():
    """Roue du temps dans le style des tuiles : contour sombre, 8 secteurs, pied en pierre."""
    img = Image.new("RGBA", (T, 24), (0, 0, 0, 0))
    px = img.load()
    import math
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

    recolor(build_tiles(td), LAVENDER).save(OUT / "tiles.png")
    for name, img in build_sprites(td, tt).items():
        mapping = {**NIGHT, **LAVENDER} if name.startswith(("vitrine", "pedestal", "souvenir")) else LAVENDER
        recolor(img, mapping).save(OUT / "sprites" / f"{name}.png")
    for name, img in build_icons(packs).items():
        img.save(OUT / "icons" / f"{name}.png")
    ui = build_ui(packs)
    for name, img in ui.items():
        img.save(OUT / "ui" / f"{name}.png")
    print(f"Assets écrits dans {OUT}")


if __name__ == "__main__":
    main()
