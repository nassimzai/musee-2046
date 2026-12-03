import Phaser from "phaser";
import { DECOR, ITEMS, MAP_H, MAP_W, ROOMS, SPAWN, TILE, roomAt } from "../data/museum.js";
import { getState, subscribe, update } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { COLLIDING_TILES, buildGrid, preloadAssets } from "./assets.js";

const SPEED = 80; // pixels par seconde
const REACH = 24; // distance d'interaction, en pixels
const TOUR_STEP = 5200; // durée de chaque travelling de l'écran titre, en ms
const ENTER_DURATION = 1100; // plongée de la caméra vers le visiteur, en ms

/** Itinéraire de la caméra pendant l'écran titre : le hall, puis chaque salle. */
const TOUR = ["hall", "sante", "espace", "hasard", "numerique", "climat"].map((id) => {
  const room = ROOMS.find((r) => r.id === id);
  return { x: (room.x + room.w / 2) * TILE, y: (room.y + room.h / 2) * TILE };
});

/** Texture et emprise au sol (en tuiles) de chaque type d'objet. */
function spriteFor(item) {
  switch (item.kind) {
    case "fortuna": return { key: "fortuna", width: 1 };
    case "bluff": return { key: "table", width: 2 };
    case "wheel": return { key: "wheel", width: 1 };
    default:
      if (item.future) return { key: `${getState().revealed[item.id] ? "souvenir" : "vitrine"}-${item.room}`, width: 1 };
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
    // Mode « vitrine » : la caméra visite seule le musée derrière l'écran titre.
    this.attract = true;
    this.pendingEnter = null;
  }

  preload() {
    preloadAssets(this);
  }

  create() {
    const map = this.make.tilemap({ data: buildGrid(), tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage("tiles");
    const layer = map.createLayer(0, tiles, 0, 0);
    layer.setCollision(COLLIDING_TILES);

    this.player = this.physics.add.sprite(SPAWN.x * TILE, SPAWN.y * TILE, "visitor").setOrigin(0.5, 1);
    this.player.body.setSize(8, 5).setOffset(4, 11);
    this.physics.add.collider(this.player, layer);

    this.objects = this.physics.add.staticGroup();
    this.sprites = new Map();
    this.markers = new Map();
    for (const item of ITEMS) this.placeItem(item);
    for (const decor of DECOR) this.placeStatic(decor.key, decor.tx, decor.ty, 1);
    this.physics.add.collider(this.player, this.objects);

    const camera = this.cameras.main;
    camera.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    camera.setRoundPixels(true);
    this.fitCamera();
    this.scale.on("resize", () => this.fitCamera());
    this.startTour();

    // Pas de capture : les touches restent utilisables dans les boutons et la fenêtre de dialogue.
    this.keys = this.input.keyboard.addKeys("UP,DOWN,LEFT,RIGHT,Z,Q,S,D,W,A", false);
    this.input.keyboard.on("keydown", (event) => this.handleKey(event));

    this.unsubscribe = subscribe(() => this.refreshItems());
    this.events.once("shutdown", () => this.unsubscribe());
    if (this.pendingEnter) this.enterMuseum(this.pendingEnter);
  }

  /** Zoom de jeu : des pixels entiers, une quinzaine de tuiles visibles en largeur. */
  playZoom() {
    const { width, height } = this.scale;
    return Phaser.Math.Clamp(Math.floor(Math.min(width / (TILE * 15), height / (TILE * 10))), 2, 4);
  }

  fitCamera() {
    if (this.entering) return;
    const zoom = this.playZoom();
    // Sur l'écran titre, on recule d'un cran pour montrer davantage du musée,
    // sans jamais laisser voir le vide autour de la carte.
    const { width, height } = this.scale;
    const cover = Math.ceil(Math.max(width / (MAP_W * TILE), height / (MAP_H * TILE)));
    this.cameras.main.setZoom(this.attract ? Math.max(zoom - 1, cover) : zoom);
  }

  /** Travelling en boucle d'une salle à l'autre (plan fixe si les animations sont réduites). */
  startTour() {
    const camera = this.cameras.main;
    camera.centerOn(TOUR[0].x, TOUR[0].y);
    if (prefersReducedMotion()) return;
    let index = 0;
    const next = () => {
      if (!this.attract) return;
      index = (index + 1) % TOUR.length;
      camera.pan(TOUR[index].x, TOUR[index].y, TOUR_STEP, "Sine.easeInOut", true, (_cam, progress) => {
        if (progress === 1) next();
      });
    };
    next();
  }

  /** Quitte l'écran titre : la caméra plonge sur le visiteur, puis le rend jouable. */
  enterMuseum({ instant = false, onDone } = {}) {
    if (!this.player) {
      this.pendingEnter = { instant, onDone };
      return;
    }
    this.attract = false;
    const camera = this.cameras.main;
    const finish = () => {
      this.entering = false;
      camera.startFollow(this.player, true, 0.15, 0.15);
      this.fitCamera();
      onDone?.();
    };
    if (instant || prefersReducedMotion()) {
      camera.panEffect.reset();
      camera.centerOn(this.player.x, this.player.y);
      finish();
      return;
    }
    this.entering = true;
    camera.pan(this.player.x, this.player.y - 8, ENTER_DURATION, "Cubic.easeInOut", true);
    camera.zoomTo(this.playZoom(), ENTER_DURATION, "Cubic.easeInOut", true, (_cam, progress) => {
      if (progress === 1) finish();
    });
  }

  /** Pose un objet bloquant, ancré en bas de sa tuile ; seule sa base (8 px) fait obstacle. */
  placeStatic(key, tx, ty, width) {
    const x = (tx + width / 2) * TILE;
    const y = (ty + 1) * TILE;
    const sprite = this.objects.create(x, y, key).setOrigin(0.5, 1).setDepth(y);
    sprite.body.setSize(sprite.width - 4, 8, false);
    sprite.body.setOffset(2, sprite.height - 8);
    sprite.refreshBody();
    return sprite;
  }

  placeItem(item) {
    const { key, width } = spriteFor(item);
    const sprite = this.placeStatic(key, item.tx, item.ty, width);
    this.sprites.set(item.id, sprite);

    // Petit losange doré au-dessus de ce qui reste à découvrir.
    const marker = this.add.rectangle(sprite.x, sprite.y - sprite.height - 4, 3, 3, 0xfecd3c).setAngle(45).setDepth(10_000);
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
      if (item.future) sprite.setTexture(spriteFor(item).key);
      const done = item.kind !== "exhibit"
        || (item.future ? Boolean(state.revealed[item.id]) : item.id in state.answered);
      this.markers.get(item.id).setVisible(!done);
    }
  }

  handleKey(event) {
    if (this.attract || this.entering || this.hooks.isBusy()) return;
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
    if (this.attract || this.entering || this.hooks.isBusy()) {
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

    // Petit rebond de marche : les personnages Kenney n'ont qu'une image.
    const moving = dx !== 0 || dy !== 0;
    this.player.setAngle(moving && !prefersReducedMotion() ? Math.sin(this.time.now / 70) * 6 : 0);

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
