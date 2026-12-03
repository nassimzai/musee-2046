import Phaser from "phaser";
import { DOORS, ITEMS, MAP_H, MAP_W, ROOMS, SPAWN, TILE, roomAt } from "../data/museum.js";
import { getState, subscribe, update } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { createTextures, TILE_DOOR, TILE_WALL, floorTile } from "./textures.js";

const SPEED = 80; // pixels par seconde
const REACH = 24; // distance d'interaction, en pixels

/** Grille de tuiles : murs partout, puis on creuse les salles et les portes. */
function buildGrid() {
  const grid = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(TILE_WALL));
  ROOMS.forEach((room, i) => {
    for (let y = room.y; y < room.y + room.h; y++) {
      for (let x = room.x; x < room.x + room.w; x++) grid[y][x] = floorTile(i);
    }
  });
  for (const door of DOORS) grid[door.y][door.x] = TILE_DOOR;
  return grid;
}

/** Texture et emprise au sol de chaque type d'objet. */
function spriteFor(item) {
  switch (item.kind) {
    case "fortuna": return { key: "fortuna", width: 1 };
    case "bluff": return { key: "table", width: 2 };
    case "wheel": return { key: "wheel", width: 1 };
    default:
      if (item.future) return { key: getState().revealed[item.id] ? "card-front" : "card-back", width: 1 };
      return { key: `pedestal-${item.room}`, width: 1 };
  }
}

/**
 * La scène ne gère que le monde : déplacements, collisions, détection de l'objet le plus proche.
 * Tout ce qui se lit ou se joue s'ouvre dans l'interface HTML (plus accessible qu'un canvas),
 * via les callbacks fournis par main.js.
 */
export class MuseumScene extends Phaser.Scene {
  constructor({ isBusy, onNearby, onInteract, onEnterRoom }) {
    super("museum");
    this.hooks = { isBusy, onNearby, onInteract, onEnterRoom };
    this.nearby = null;
    this.currentRoom = null;
  }

  create() {
    createTextures(this);

    const map = this.make.tilemap({ data: buildGrid(), tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage("tiles");
    const layer = map.createLayer(0, tiles, 0, 0);
    layer.setCollision(TILE_WALL);

    this.player = this.physics.add.sprite(SPAWN.x * TILE, SPAWN.y * TILE, "visitor").setOrigin(0.5, 1);
    this.player.body.setSize(8, 5).setOffset(2, 11);
    this.physics.add.collider(this.player, layer);

    this.objects = this.physics.add.staticGroup();
    this.sprites = new Map();
    this.markers = new Map();
    for (const item of ITEMS) this.placeItem(item);
    this.physics.add.collider(this.player, this.objects);

    const camera = this.cameras.main;
    camera.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    camera.setRoundPixels(true);
    camera.startFollow(this.player, true, 0.15, 0.15);
    this.fitCamera();
    this.scale.on("resize", () => this.fitCamera());

    // Pas de capture : les touches restent utilisables dans les boutons et la fenêtre de dialogue.
    this.keys = this.input.keyboard.addKeys("UP,DOWN,LEFT,RIGHT,Z,Q,S,D,W,A", false);
    this.input.keyboard.on("keydown", (event) => this.handleKey(event));

    this.unsubscribe = subscribe(() => this.refreshItems());
    this.events.once("shutdown", () => this.unsubscribe());
  }

  fitCamera() {
    const { width, height } = this.scale;
    const zoom = Phaser.Math.Clamp(Math.floor(Math.min(width / (TILE * 15), height / (TILE * 10))), 2, 4);
    this.cameras.main.setZoom(zoom);
  }

  placeItem(item) {
    const { key, width } = spriteFor(item);
    const x = (item.tx + width / 2) * TILE;
    const y = (item.ty + 1) * TILE;
    const sprite = this.objects.create(x, y, key).setOrigin(0.5, 1).setDepth(y);
    sprite.body.setSize(sprite.width - 4, 8, false);
    sprite.body.setOffset(2, sprite.height - 8);
    sprite.refreshBody();
    this.sprites.set(item.id, sprite);

    // Petit losange doré au-dessus de ce qui reste à découvrir.
    const marker = this.add.rectangle(x, y - sprite.height - 4, 3, 3, 0xf5c84c).setAngle(45).setDepth(10_000);
    if (!prefersReducedMotion()) {
      this.tweens.add({ targets: marker, y: marker.y - 2, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    this.markers.set(item.id, marker);
  }

  refreshItems() {
    const state = getState();
    for (const item of ITEMS) {
      const sprite = this.sprites.get(item.id);
      if (!sprite) continue;
      if (item.future) sprite.setTexture(state.revealed[item.id] ? "card-front" : "card-back");
      const done = item.kind !== "exhibit"
        || (item.future ? Boolean(state.revealed[item.id]) : item.id in state.answered);
      this.markers.get(item.id).setVisible(!done);
    }
  }

  handleKey(event) {
    if (this.hooks.isBusy()) return;
    // Entrée ou Espace sur un bouton de l'interface ne doivent pas déclencher le jeu en plus.
    if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, dialog")) return;
    if (["KeyE", "Enter", "Space"].includes(event.code) && this.nearby) {
      event.preventDefault();
      this.hooks.onInteract(this.nearby);
    }
  }

  /** Place le visiteur juste devant un objet (utilisé par le plan et la Roue du temps). */
  teleportTo(item) {
    const { width } = spriteFor(item);
    this.player.setPosition((item.tx + width / 2) * TILE, (item.ty + 2) * TILE - 2);
    this.player.body.reset(this.player.x, this.player.y);
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  update() {
    const body = this.player.body;
    if (this.hooks.isBusy()) {
      body.setVelocity(0, 0);
      return;
    }

    // ZQSD (AZERTY) et WASD (QWERTY) sont tous deux acceptés, en plus des flèches.
    const k = this.keys;
    const dx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.Q.isDown || k.A.isDown ? 1 : 0);
    const dy = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.Z.isDown || k.W.isDown ? 1 : 0);
    const velocity = new Phaser.Math.Vector2(dx, dy).normalize().scale(SPEED);
    body.setVelocity(velocity.x, velocity.y);
    if (dx !== 0) this.player.setFlipX(dx < 0);
    this.player.setDepth(this.player.y);

    this.detectRoom();
    this.detectNearby();
  }

  detectRoom() {
    const room = roomAt(Math.floor(this.player.x / TILE), Math.floor((this.player.y - 2) / TILE));
    if (room && room.id !== this.currentRoom) {
      this.currentRoom = room.id;
      if (!getState().roomsEntered.includes(room.id)) update((s) => s.roomsEntered.push(room.id));
      this.hooks.onEnterRoom(room);
    }
  }

  detectNearby() {
    let best = null;
    let bestDistance = REACH;
    for (const item of ITEMS) {
      const sprite = this.sprites.get(item.id);
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
      if (distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    if (best !== this.nearby) {
      this.nearby = best;
      this.hooks.onNearby(best);
    }
  }
}
