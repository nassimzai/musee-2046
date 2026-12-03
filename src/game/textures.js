import { ROOMS, TILE } from "../data/museum.js";

/**
 * Tous les graphismes sont dessinés en code, pixel par pixel : aucun asset externe à charger
 * ni à licencier. Pour passer à de vrais sprites (ex. packs CC0 de Kenney), il suffit de charger
 * des images portant les mêmes clés dans MuseumScene.preload().
 */

export const TILE_WALL = 0;
export const TILE_DOOR = 1;
export const floorTile = (roomIndex) => 2 + roomIndex;

const C = {
  wall: "#132535",
  wallTop: "#1f3a52",
  wallLine: "#0c1a26",
  neon: "#1fe07a",
  gold: "#f5c84c",
  goldDark: "#b8892a",
  skin: "#f1c27d",
  ink: "#0b1620",
  white: "#eef5fb",
  felt: "#0f7a46",
  feltDark: "#0a5a33",
  red: "#e0445a",
  stone: "#5d7a92",
  stoneDark: "#3d5569",
};

function canvasTexture(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  const ctx = texture.getContext();
  const px = (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  draw(px, ctx);
  texture.refresh();
}

function disc(px, cx, cy, r, color) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) px(color, cx + x, cy + y);
    }
  }
}

function tileset(scene) {
  const count = 2 + ROOMS.length;
  canvasTexture(scene, "tiles", TILE * count, TILE, (px) => {
    // 0 : mur, liseré néon en bas comme les salles de jeu la nuit
    px(C.wall, 0, 0, TILE, TILE);
    px(C.wallTop, 0, 0, TILE, 3);
    for (let y = 5; y < TILE; y += 5) px(C.wallLine, 0, y, TILE, 1);
    for (let y = 5; y < TILE; y += 10) px(C.wallLine, 8, y, 1, 5);
    for (let y = 10; y < TILE; y += 10) px(C.wallLine, 3, y, 1, 5);
    px(C.neon, 0, TILE - 1, TILE, 1);

    // 1 : porte, seuil doré
    const d = TILE;
    px("#22384b", d, 0, TILE, TILE);
    for (let x = 0; x < TILE; x += 4) px(C.goldDark, d + x, 0, 2, TILE);

    // 2+ : sol en damier, une teinte par salle
    ROOMS.forEach((room, i) => {
      const ox = TILE * floorTile(i);
      const [a, b] = room.floor;
      px(a, ox, 0, TILE, TILE);
      px(b, ox, 0, 8, 8);
      px(b, ox + 8, 8, 8, 8);
      px("rgba(255,255,255,0.04)", ox + 3, 3, 1, 1);
      px("rgba(255,255,255,0.04)", ox + 12, 11, 1, 1);
    });
  });
}

function visitor(scene) {
  canvasTexture(scene, "visitor", 12, 16, (px) => {
    px("#3b2a20", 2, 0, 8, 4); // cheveux
    px(C.skin, 3, 3, 6, 5); // visage
    px(C.ink, 4, 5, 1, 1);
    px(C.ink, 7, 5, 1, 1);
    px(C.neon, 1, 8, 10, 5); // veste
    px(C.gold, 5, 9, 2, 2); // badge jeton
    px(C.skin, 0, 9, 1, 3);
    px(C.skin, 11, 9, 1, 3);
    px("#24364a", 2, 13, 8, 2); // pantalon
    px(C.ink, 2, 15, 3, 1);
    px(C.ink, 7, 15, 3, 1);
  });
}

function fortuna(scene) {
  canvasTexture(scene, "fortuna", 12, 18, (px) => {
    px(C.gold, 2, 0, 8, 2); // visière de croupière
    px("#6b3fa0", 2, 2, 8, 3); // cheveux
    px(C.skin, 3, 4, 6, 5);
    px(C.neon, 4, 6, 1, 1); // yeux d'IA
    px(C.neon, 7, 6, 1, 1);
    px(C.ink, 2, 9, 8, 8); // gilet
    px(C.white, 5, 9, 2, 5); // chemise
    px(C.red, 5, 9, 2, 1); // nœud papillon
    px(C.gold, 3, 11, 1, 1);
    px(C.gold, 8, 11, 1, 1);
    px(C.ink, 3, 17, 2, 1);
    px(C.ink, 7, 17, 2, 1);
  });
}

function pedestals(scene) {
  const gems = { sante: "#5fe0c0", espace: "#8ea2ff", climat: "#e6d65a", numerique: "#d58bff", hasard: C.gold, hall: C.white };
  for (const [roomId, gem] of Object.entries(gems)) {
    canvasTexture(scene, `pedestal-${roomId}`, 16, 22, (px) => {
      disc(px, 8, 6, 4, gem); // objet exposé
      px("rgba(255,255,255,0.7)", 6, 4, 2, 2);
      px(C.stone, 2, 11, 12, 2); // plateau
      px(C.stoneDark, 4, 13, 8, 7); // colonne
      px(C.stone, 5, 13, 2, 7);
      px(C.stone, 2, 20, 12, 2); // socle
    });
  }
}

function cards(scene) {
  // Souvenir effacé : carte retournée, dos vert et or
  canvasTexture(scene, "card-back", 16, 22, (px) => {
    px(C.white, 2, 0, 12, 16);
    px(C.felt, 3, 1, 10, 14);
    for (let i = 0; i < 4; i++) {
      px(C.gold, 7, 3 + i * 3, 2, 1);
      px(C.gold, 6 + (i % 2) * 3, 4 + i * 3, 1, 1);
    }
    px(C.stoneDark, 4, 16, 8, 4);
    px(C.stone, 2, 20, 12, 2);
  });
  // Souvenir reconstitué : carte face visible, liseré doré
  canvasTexture(scene, "card-front", 16, 22, (px) => {
    px(C.gold, 2, 0, 12, 16);
    px(C.white, 3, 1, 10, 14);
    px(C.neon, 7, 4, 2, 7);
    px(C.neon, 5, 6, 6, 2);
    px(C.stoneDark, 4, 16, 8, 4);
    px(C.stone, 2, 20, 12, 2);
  });
}

function table(scene) {
  canvasTexture(scene, "table", 32, 20, (px) => {
    for (let y = 0; y < 14; y++) {
      const inset = Math.max(0, 4 - y, y - 9);
      px(C.goldDark, inset, y, 32 - inset * 2, 1);
      if (y > 0 && y < 13) px(C.felt, inset + 1, y, 30 - inset * 2, 1);
    }
    px(C.feltDark, 8, 6, 16, 1);
    disc(px, 10, 4, 1, C.red); // jetons sur le tapis
    disc(px, 22, 9, 1, C.gold);
    disc(px, 25, 9, 1, C.white);
    px(C.ink, 6, 14, 3, 6); // pieds
    px(C.ink, 23, 14, 3, 6);
  });
}

function wheel(scene) {
  canvasTexture(scene, "wheel", 20, 26, (px) => {
    const colors = [C.red, C.ink, C.neon, C.ink, C.red, C.ink, C.gold, C.ink];
    for (let y = -9; y <= 9; y++) {
      for (let x = -9; x <= 9; x++) {
        const d2 = x * x + y * y;
        if (d2 > 81) continue;
        if (d2 > 64) px(C.gold, 10 + x, 10 + y);
        else {
          const sector = Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * colors.length) % colors.length;
          px(colors[sector], 10 + x, 10 + y);
        }
      }
    }
    disc(px, 10, 10, 2, C.white);
    px(C.white, 9, 0, 2, 2); // repère
    px(C.stoneDark, 8, 19, 4, 5);
    px(C.stone, 4, 24, 12, 2);
  });
}

export function createTextures(scene) {
  tileset(scene);
  visitor(scene);
  fortuna(scene);
  pedestals(scene);
  cards(scene);
  table(scene);
  wheel(scene);
}
