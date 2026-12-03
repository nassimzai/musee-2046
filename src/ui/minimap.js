import { DECOR, ITEMS, MAP_H, MAP_W, ROOMS, TILE } from "../data/museum.js";
import { SPRITES, buildGrid, spriteFor } from "../game/assets.js";
import { getState, subscribe } from "../state.js";
import { goTo } from "../router.js";
import { h, isModalOpen } from "./dom.js";
import { openPlan } from "./plan.js";
import { isTitleActive } from "./title.js";
import { isViewerOpen } from "./viewer.js";

/**
 * Le musée vu du ciel : une minimap en haut à gauche (comme le radar d'un jeu en monde ouvert),
 * qui s'agrandit en plan complet avec M ou d'un clic. Sur le plan, chaque objet est un bouton :
 * le choisir y emmène directement le visiteur.
 * La vue est dessinée dans un canvas à partir des mêmes tuiles et sprites que le jeu.
 */
const WIDTH = MAP_W * TILE;
const HEIGHT = MAP_H * TILE;

const mini = {
  button: document.getElementById("minimap"),
  canvas: document.getElementById("minimap-canvas"),
  player: document.getElementById("minimap-player"),
};
const big = {
  root: document.getElementById("bigmap"),
  canvas: document.getElementById("bigmap-canvas"),
  frame: document.getElementById("bigmap-frame"),
  player: document.getElementById("bigmap-player"),
  list: document.getElementById("bigmap-list"),
  close: document.getElementById("bigmap-close"),
};

let open = false;
let images = null;

export function isBigmapOpen() {
  return open;
}

function load(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function loadImages() {
  const entries = await Promise.all([
    load("/assets/tiles.png").then((img) => ["tiles", img]),
    ...SPRITES.map((key) => load(`/assets/sprites/${key}.png`).then((img) => [key, img])),
  ]);
  return Object.fromEntries(entries);
}

/** Dessine tout le musée à l'échelle 1 : sols, murs, objets, décor. */
function draw(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  buildGrid().forEach((row, y) => row.forEach((tile, x) => {
    ctx.drawImage(images.tiles, tile * TILE, 0, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
  }));
  const place = (key, tx, ty, width) => {
    const img = images[key];
    ctx.drawImage(img, (tx + width / 2) * TILE - img.width / 2, (ty + 1) * TILE - img.height);
  };
  for (const item of ITEMS) {
    const { key, width } = spriteFor(item);
    place(key, item.tx, item.ty, width);
  }
  for (const decor of DECOR) place(decor.key, decor.tx, decor.ty, 1);
}

function redraw() {
  if (!images) return;
  draw(mini.canvas);
  draw(big.canvas);
}

function isDone(item, state) {
  if (item.kind !== "exhibit") return true;
  return item.future ? Boolean(state.revealed[item.id]) : state.visited.includes(item.id);
}

function labelOf(item, state) {
  if (item.future && state.revealed[item.id]) return state.revealed[item.id].title;
  return item.title;
}

/** Noms des salles et boutons des objets, posés en pourcentage sur le plan. */
function renderOverlay() {
  const state = getState();
  big.frame.querySelectorAll(".map-room, .map-marker").forEach((node) => node.remove());
  for (const room of ROOMS) {
    big.frame.append(h("span", {
      class: "map-room",
      "aria-hidden": "true",
      style: `left:${((room.x + room.w / 2) / MAP_W) * 100}%; top:${((room.y + room.h - 0.95) / MAP_H) * 100}%`,
    }, room.name.replace(/^Salle (des |de la |du )?/, "")));
  }
  for (const item of ITEMS) {
    const { width } = spriteFor(item);
    const done = isDone(item, state);
    const label = labelOf(item, state);
    const status = item.kind === "exhibit" ? (done ? " (déjà vu)" : " (à découvrir)") : "";
    big.frame.append(h("button", {
      type: "button",
      class: `map-marker ${done ? "is-done" : ""}`,
      style: `left:${((item.tx + width / 2) / MAP_W) * 100}%; top:${((item.ty - 0.25) / MAP_H) * 100}%`,
      "aria-label": `Aller à : ${label}${status}`,
      onClick: () => {
        closeBigmap();
        goTo(item);
      },
    }, h("span", { class: "map-marker-label", "aria-hidden": "true" }, label)));
  }
}

/** Place le point du visiteur sur la minimap et sur le plan. */
export function updatePlayerOnMap(x, y) {
  const left = `${(x / WIDTH) * 100}%`;
  const top = `${((y - 4) / HEIGHT) * 100}%`;
  for (const dot of [mini.player, big.player]) {
    dot.style.left = left;
    dot.style.top = top;
  }
}

export function openBigmap() {
  if (open) return;
  open = true;
  renderOverlay();
  big.root.hidden = false;
  requestAnimationFrame(() => big.root.classList.add("is-open"));
  big.root.focus();
}

export function closeBigmap() {
  if (!open) return;
  open = false;
  big.root.classList.remove("is-open");
  big.root.hidden = true;
  document.getElementById("game").focus();
}

export async function initMinimap() {
  for (const canvas of [mini.canvas, big.canvas]) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
  }
  mini.button.addEventListener("click", openBigmap);
  big.close.addEventListener("click", closeBigmap);
  big.list.addEventListener("click", () => {
    closeBigmap();
    openPlan();
  });

  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.code !== "KeyM" && !(open && event.code === "Escape")) return;
    if (event.target instanceof Element && event.target.closest("input, textarea")) return;
    if (open) {
      event.stopPropagation();
      closeBigmap();
    } else if (!isTitleActive() && !isModalOpen() && !isViewerOpen()) {
      openBigmap();
    }
  });

  images = await loadImages();
  redraw();
  // Seul un souvenir reconstitué change le décor : on ne redessine qu'à ce moment-là.
  let revealed = Object.keys(getState().revealed).length;
  subscribe((state) => {
    const count = Object.keys(state.revealed).length;
    if (count !== revealed) {
      revealed = count;
      redraw();
    }
  });
}
