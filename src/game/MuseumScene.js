import Phaser from "phaser";
import { ATTRACT_PATH, DECOR, ITEMS, MAP_H, MAP_W, SPAWN, TILE, roomAt } from "../data/museum.js";
import { getState, subscribe, update } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { COLLIDING_TILES, buildGrid, preloadAssets, spriteFor } from "./assets.js";

const SPEED = 80; // pixels par seconde
const REACH = 24; // distance d'interaction, en pixels
const WALK_SPEED = 46; // allure de promenade du visiteur sur l'écran titre
const ENTER_DURATION = 900; // zoom de la caméra quand la partie commence, en ms

/**
 * La scène ne gère que le monde : déplacements, collisions, détection de l'objet le plus proche.
 * Tout ce qui se lit ou se joue s'ouvre dans l'interface HTML (plus accessible qu'un canvas),
 * via les callbacks fournis par main.js.
 */
export class MuseumScene extends Phaser.Scene {
  constructor({ isBusy, onNearby, onInteract, onEnterRoom, onMove }) {
    super("museum");
    this.hooks = { isBusy, onNearby, onInteract, onEnterRoom, onMove };
    this.nearby = null;
    this.currentRoom = null;
    // Mode « vitrine » : derrière l'écran titre, le visiteur se promène seul dans le musée.
    this.attract = true;
    this.walk = { index: 1, wait: 0 };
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
    for (const decor of DECOR) {
      if (decor.solid === false) this.placeImage(decor.key, decor.tx, decor.ty, decor.w ?? 1);
      else this.placeStatic(decor.key, decor.tx, decor.ty, decor.w ?? 1);
    }
    this.physics.add.collider(this.player, this.objects);

    const camera = this.cameras.main;
    camera.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    camera.setRoundPixels(true);
    camera.startFollow(this.player, true, 0.08, 0.08);
    this.fitCamera();
    this.scale.on("resize", () => this.fitCamera());
    if (this.attract) this.startWalk();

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
    const camera = this.cameras.main;
    camera.setZoom(this.playZoom());
    camera.setFollowOffset(...this.followOffset());
  }

  /**
   * Sur l'écran titre, le menu occupe la gauche de l'écran : on décale la caméra pour que
   * le visiteur se promène dans la partie droite, bien visible. Sur un écran étroit,
   * le menu est centré et le visiteur passe sous lui.
   */
  followOffset() {
    if (!this.attract) return [0, 0];
    const { width, height } = this.scale;
    const zoom = this.cameras.main.zoom;
    return width >= 760 ? [(width * 0.22) / zoom, 0] : [0, (height * 0.22) / zoom];
  }

  /** Place le visiteur au départ de sa promenade (immobile si les animations sont réduites). */
  startWalk() {
    const start = ATTRACT_PATH[0];
    this.player.body.enable = false;
    this.player.setPosition(start.x * TILE, start.y * TILE);
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  /** Avance le visiteur vers le prochain point du parcours, en marquant les pauses. */
  stepWalk(delta) {
    if (prefersReducedMotion()) return;
    const walk = this.walk;
    if (walk.wait > 0) {
      walk.wait -= delta;
      this.player.setAngle(0);
      return;
    }
    const target = ATTRACT_PATH[walk.index];
    const tx = target.x * TILE;
    const ty = target.y * TILE;
    const dx = tx - this.player.x;
    const dy = ty - this.player.y;
    const distance = Math.hypot(dx, dy);
    const step = (WALK_SPEED * delta) / 1000;
    if (distance <= step) {
      this.player.setPosition(tx, ty);
      walk.wait = target.pause ?? 0;
      walk.index = (walk.index + 1) % ATTRACT_PATH.length;
    } else {
      this.player.setPosition(this.player.x + (dx / distance) * step, this.player.y + (dy / distance) * step);
      if (Math.abs(dx) > 0.5) this.player.setFlipX(dx < 0);
      this.player.setAngle(Math.sin(this.time.now / 70) * 6);
    }
    this.player.setDepth(this.player.y);
  }

  /** Quitte l'écran titre : le visiteur s'arrête là où il est, la caméra se recentre et zoome. */
  enterMuseum({ instant = false, onDone } = {}) {
    if (!this.player) {
      this.pendingEnter = { instant, onDone };
      return;
    }
    this.attract = false;
    this.player.setAngle(0);
    this.player.body.enable = true;
    this.player.body.reset(this.player.x, this.player.y);
    this.detectRoom();
    this.reportPosition();
    const camera = this.cameras.main;
    const finish = () => {
      this.entering = false;
      camera.startFollow(this.player, true, 0.15, 0.15);
      this.fitCamera();
      onDone?.();
    };
    if (instant || prefersReducedMotion()) {
      camera.setFollowOffset(0, 0);
      finish();
      return;
    }
    this.entering = true;
    // Le décalage du menu se résorbe en même temps que le zoom avant.
    this.tweens.add({
      targets: camera.followOffset, x: 0, y: 0, duration: ENTER_DURATION, ease: "Cubic.easeInOut",
    });
    // Petit zoom avant puis retour (un seul tween : deux zoomTo enchaînés s'annulent,
    // et la partie ne commencerait jamais).
    const zoom = this.playZoom();
    this.tweens.add({
      targets: camera,
      zoom: zoom * 1.15,
      duration: ENTER_DURATION / 2,
      ease: "Sine.easeInOut",
      yoyo: true,
      onComplete: () => {
        camera.setZoom(zoom);
        finish();
      },
    });
  }

  /** Pose une image de décor sans collision, ancrée en bas de sa tuile. */
  placeImage(key, tx, ty, width) {
    const y = (ty + 1) * TILE;
    return this.add.image((tx + width / 2) * TILE, y, key).setOrigin(0.5, 1).setDepth(y);
  }

  /** Pose un objet bloquant, ancré en bas de sa tuile ; seule sa base (8 px) fait obstacle. */
  placeStatic(key, tx, ty, width) {
    const x = (tx + width / 2) * TILE;
    const y = (ty + 1) * TILE;
    const sprite = this.objects.create(x, y, key).setOrigin(0.5, 1).setDepth(y);
    // refreshBody() aligne le corps sur l'image ancrée en bas, puis on le réduit à sa base :
    // dans cet ordre, sinon le corps garderait la taille de toute l'image.
    sprite.refreshBody();
    sprite.body.setSize(sprite.width - 4, 8, false);
    sprite.body.setOffset(2, sprite.height - 8);
    return sprite;
  }

  placeItem(item) {
    const { key, width } = spriteFor(item);
    const sprite = this.placeStatic(key, item.tx, item.ty, width);
    this.sprites.set(item.id, sprite);

    // Les œuvres sont éclairées par une flaque de lumière douce, comme sous un spot.
    if (item.kind === "exhibit") {
      this.add.image(sprite.x, sprite.y + 2, "light").setBlendMode(Phaser.BlendModes.ADD).setDepth(1);
    }

    // Petit losange doré au-dessus de ce qui reste à découvrir.
    const marker = this.add.rectangle(sprite.x, sprite.y - sprite.height - 4, 3, 3, 0xc99bff).setAngle(45).setDepth(10_000);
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
        || (item.future ? Boolean(state.revealed[item.id]) : state.visited.includes(item.id));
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
    this.reportPosition();
  }

  update(_time, delta) {
    if (this.attract) {
      // Temps réellement écoulé (Phaser lisse `delta` sur 60 i/s) : l'allure reste la même
      // sur une machine lente, plafonnée pour éviter un saut après un onglet en pause.
      const now = performance.now();
      this.stepWalk(Math.min(now - (this.lastWalk ?? now - delta), 250));
      this.lastWalk = now;
      return;
    }
    const body = this.player.body;
    if (this.entering || this.hooks.isBusy()) {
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
    this.reportPosition();
  }

  /** Prévient le plan quand le visiteur a bougé (téléportation comprise). */
  reportPosition() {
    const { x, y } = this.player;
    if (x === this.lastX && y === this.lastY) return;
    this.lastX = x;
    this.lastY = y;
    this.hooks.onMove?.(x, y);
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
    let bestDistance = Infinity;
    for (const item of ITEMS) {
      const sprite = this.sprites.get(item.id);
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
      if (distance < (item.reach ?? REACH) && distance < bestDistance) {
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
