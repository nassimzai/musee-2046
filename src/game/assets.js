import { DOORS, EXHIBITS, MAP_H, MAP_W, ROOMS, RUGS } from "../data/museum.js";
import { getState } from "../state.js";

/**
 * Graphismes : tuiles et mobilier produits par tools/build-assets.py (packs Kenney CC0 recolorés,
 * et dessin procédural pour le musée). Les indices ci-dessous doivent rester alignés avec
 * build_tiles() dans ce script.
 */
const FLOOR_TYPES = ["marble", "parquet", "casino"];
const FACE_VARIANTS = 8;

export const TILES = {
  wallTop: (mask) => mask, // 0–7, masque N=1, E=2, W=4 (côtés qui donnent sur un sol)
  door: 8,
  floor: (type, variant) => 9 + FLOOR_TYPES.indexOf(type) * 4 + variant, // 0 uni, 1 détail, 2 ombré, 3 ombré + détail
  rug: (ex, ey) => 21 + (ey + 1) * 3 + (ex + 1), // morceau de tapis, ex et ey dans {-1, 0, 1}
  // Mur vu de face, à la couleur de la salle : 0 uni, 1–3 bouts, 4–6 tableaux, 7 applique.
  face: (roomIndex, variant) => 30 + roomIndex * FACE_VARIANTS + variant,
};

const WALL_TOP_TILES = [0, 1, 2, 3, 4, 5, 6, 7];

export const SPRITES = [
  "visitor", "fortuna", "table", "wheel", "plant", "column", "bench", "bust", "statue", "desk",
  "panel-a", "panel-b", "slot", "rope", "post", "entrance", "light", "case-veiled", "case-souvenir",
  ...EXHIBITS.filter((item) => !item.future).map((item) => `case-${item.id}`),
];

/** Texture et emprise au sol (en tuiles) de chaque objet : partagé par la scène et le plan. */
export function spriteFor(item) {
  switch (item.kind) {
    case "fortuna": return { key: "fortuna", width: 1 };
    case "bluff": return { key: "table", width: 2 };
    case "wheel": return { key: "wheel", width: 1 };
    default:
      if (item.future) return { key: getState().revealed[item.id] ? "case-souvenir" : "case-veiled", width: 2 };
      return { key: `case-${item.id}`, width: 2 };
  }
}

export function preloadAssets(scene) {
  scene.load.image("tiles", "/assets/tiles.png");
  for (const key of SPRITES) scene.load.image(key, `/assets/sprites/${key}.png`);
}

/**
 * Construit la grille de tuiles : salles, portes et tapis, puis habillage automatique des murs
 * (mur vu de face quand un sol est juste en dessous, dessus de mur sinon).
 */
export function buildGrid() {
  const kind = Array.from({ length: MAP_H }, () => Array(MAP_W).fill("wall"));
  const roomIndex = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(-1));
  ROOMS.forEach((room, i) => {
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) {
        kind[y][x] = "floor";
        roomIndex[y][x] = i;
      }
    }
  });
  for (const door of DOORS) kind[door.y][door.x] = "door";

  const rug = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(null));
  for (const r of RUGS) {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        rug[y][x] = [x === r.x ? -1 : x === r.x + r.w - 1 ? 1 : 0, y === r.y ? -1 : y === r.y + r.h - 1 ? 1 : 0];
      }
    }
  }

  const at = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? "wall" : kind[y][x]);
  const open = (x, y) => at(x, y) !== "wall";
  const isFace = (x, y) => at(x, y) === "wall" && open(x, y + 1);
  // Salle dont on voit le mur : celle du dessous, ou celle d'à côté pour le linteau d'une porte.
  const faceRoom = (x, y) => [roomIndex[y + 1]?.[x], roomIndex[y + 1]?.[x - 1], roomIndex[y + 1]?.[x + 1]]
    .find((i) => i !== undefined && i >= 0) ?? 0;

  return kind.map((row, y) => row.map((cell, x) => {
    if (cell === "door") return TILES.door;
    if (cell === "floor") {
      if (rug[y][x]) return TILES.rug(...rug[y][x]);
      const shaded = isFace(x, y - 1) ? 2 : 0;
      const detail = (x * 7 + y * 13) % 9 === 0 ? 1 : 0;
      return TILES.floor(ROOMS[roomIndex[y][x]].floor, shaded + detail);
    }
    if (isFace(x, y)) {
      const room = faceRoom(x, y);
      const left = isFace(x - 1, y);
      const right = isFace(x + 1, y);
      if (!left && !right) return TILES.face(room, 3);
      if (!left) return TILES.face(room, 1);
      if (!right) return TILES.face(room, 2);
      // Un tableau toutes les quatre tuiles, une applique entre deux tableaux.
      if (x % 4 === 1) return TILES.face(room, 4 + ((x * 5 + y * 3) % 3));
      if (x % 4 === 3) return TILES.face(room, 7);
      return TILES.face(room, 0);
    }
    const mask = (open(x, y - 1) ? 1 : 0) | (open(x + 1, y) ? 2 : 0) | (open(x - 1, y) ? 4 : 0);
    return TILES.wallTop(mask);
  }));
}

/** Tout ce qui n'est pas un sol, une porte ou un tapis arrête le visiteur. */
export const COLLIDING_TILES = [
  ...WALL_TOP_TILES,
  ...Array.from({ length: ROOMS.length * FACE_VARIANTS }, (_, i) => TILES.face(0, 0) + i),
];
