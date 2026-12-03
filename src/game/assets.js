import { DOORS, MAP_H, MAP_W, ROOMS, TILE } from "../data/museum.js";
import { getState } from "../state.js";

/**
 * Graphismes : packs Kenney (CC0), recolorés par tools/build-assets.py dans public/assets/.
 * Les indices ci-dessous doivent rester alignés avec build_tiles() dans ce script.
 */
export const TILES = {
  wallTop: (mask) => mask, // 0–7, masque N=1, E=2, W=4 (côtés qui donnent sur un sol)
  face: 8,
  faceEndLeft: 9,
  faceEndRight: 10,
  faceColumn: 11,
  faceBanner: 12,
  door: 13,
  floor: (roomIndex, variant) => 14 + roomIndex * 4 + variant, // 0 uni, 1 moucheté, 2 ombré, 3 ombré moucheté
};

const WALL_TOP_TILES = [0, 1, 2, 3, 4, 5, 6, 7];

/** Murs portant une bannière (positions de faces de mur, en tuiles). */
const BANNERS = new Set(["14,0", "21,0", "15,14", "20,14", "4,12", "31,12"]);

export const SPRITES = [
  "visitor", "fortuna", "table", "wheel", "plant",
  ...["sante", "espace", "climat", "numerique"].flatMap((room) => [`pedestal-${room}`, `vitrine-${room}`, `souvenir-${room}`]),
];

/** Texture et emprise au sol (en tuiles) de chaque objet : partagé par la scène et la minimap. */
export function spriteFor(item) {
  switch (item.kind) {
    case "fortuna": return { key: "fortuna", width: 1 };
    case "bluff": return { key: "table", width: 2 };
    case "wheel": return { key: "wheel", width: 1 };
    default:
      if (item.future) return { key: `${getState().revealed[item.id] ? "souvenir" : "vitrine"}-${item.room}`, width: 1 };
      return { key: `pedestal-${item.room}`, width: 1 };
  }
}

export function preloadAssets(scene) {
  scene.load.image("tiles", "/assets/tiles.png");
  for (const key of SPRITES) scene.load.image(key, `/assets/sprites/${key}.png`);
}

/**
 * Construit la grille de tuiles : salles, portes, puis habillage automatique des murs
 * (face en briques quand un sol est juste en dessous, dessus de mur sinon).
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

  const at = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? "wall" : kind[y][x]);
  const open = (x, y) => at(x, y) !== "wall";
  const isFace = (x, y) => at(x, y) === "wall" && open(x, y + 1);

  return kind.map((row, y) => row.map((cell, x) => {
    if (cell === "door") return TILES.door;
    if (cell === "floor") {
      const shaded = isFace(x, y - 1) ? 2 : 0;
      const speckled = (x * 7 + y * 13) % 9 === 0 ? 1 : 0;
      return TILES.floor(roomIndex[y][x], shaded + speckled);
    }
    if (isFace(x, y)) {
      if (BANNERS.has(`${x},${y}`)) return TILES.faceBanner;
      const left = isFace(x - 1, y);
      const right = isFace(x + 1, y);
      if (!left && !right) return TILES.faceColumn;
      if (!left) return TILES.faceEndLeft;
      if (!right) return TILES.faceEndRight;
      return TILES.face;
    }
    const mask = (open(x, y - 1) ? 1 : 0) | (open(x + 1, y) ? 2 : 0) | (open(x - 1, y) ? 4 : 0);
    return TILES.wallTop(mask);
  }));
}

export const COLLIDING_TILES = [...WALL_TOP_TILES, TILES.face, TILES.faceEndLeft, TILES.faceEndRight, TILES.faceColumn, TILES.faceBanner];
