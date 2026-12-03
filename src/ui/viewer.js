import { ECONOMY, EXHIBITS, roomById } from "../data/museum.js";
import { addJetons, getState, update } from "../state.js";
import { checkJackpots } from "../fx/jackpot.js";
import { play } from "../fx/sound.js";
import { announce, closeModal, isModalOpen } from "./dom.js";

/**
 * Vitrine d'une œuvre : un calque transparent posé sur le musée, sans fenêtre ni cadre.
 * L'objet de l'œuvre tourne sur lui-même au-dessus de son socle, le texte flotte à côté.
 * Flèches gauche/droite : œuvre voisine de la même salle. E ou Échap : retour au musée.
 */
const el = {
  root: document.getElementById("viewer"),
  stage: document.getElementById("viewer-stage"),
  icon: document.getElementById("viewer-icon"),
  podium: document.getElementById("viewer-podium"),
  eyebrow: document.getElementById("viewer-eyebrow"),
  year: document.getElementById("viewer-year"),
  title: document.getElementById("viewer-title"),
  summary: document.getElementById("viewer-summary"),
  fact: document.getElementById("viewer-fact"),
  count: document.getElementById("viewer-count"),
  prev: document.getElementById("viewer-prev"),
  next: document.getElementById("viewer-next"),
  close: document.getElementById("viewer-close"),
};

let current = null;

export function isViewerOpen() {
  return current !== null;
}

function roomPieces(item) {
  return EXHIBITS.filter((e) => e.room === item.room && !e.future);
}

function markVisited(item) {
  if (getState().visited.includes(item.id)) return;
  update((s) => s.visited.push(item.id));
  addJetons(ECONOMY.visit);
  checkJackpots(item.room);
}

function render(item) {
  const room = roomById(item.room);
  const pieces = roomPieces(item);
  el.icon.src = `/assets/icons/${item.id}.png`;
  el.podium.src = `/assets/sprites/pedestal-${item.room}.png`;
  el.eyebrow.textContent = room.name;
  el.year.textContent = item.year;
  el.title.textContent = item.title;
  el.summary.textContent = item.summary;
  el.fact.textContent = item.fact;
  el.count.textContent = `${pieces.indexOf(item) + 1} / ${pieces.length}`;
  el.root.dataset.room = item.room;
  // Relance l'animation d'apparition à chaque changement d'œuvre.
  el.stage.classList.remove("is-entering");
  void el.stage.offsetWidth;
  el.stage.classList.add("is-entering");
}

export function openViewer(item) {
  if (isModalOpen()) closeModal();
  current = item;
  render(item);
  markVisited(item);
  el.root.hidden = false;
  requestAnimationFrame(() => el.root.classList.add("is-open"));
  play("flip");
  el.root.focus();
}

export function closeViewer() {
  if (!current) return;
  current = null;
  el.root.classList.remove("is-open");
  el.root.hidden = true;
  document.getElementById("game").focus();
}

function step(direction) {
  const pieces = roomPieces(current);
  const next = pieces[(pieces.indexOf(current) + direction + pieces.length) % pieces.length];
  current = next;
  render(next);
  markVisited(next);
  announce(`${next.title}, ${next.year}.`);
}

el.prev.addEventListener("click", () => step(-1));
el.next.addEventListener("click", () => step(1));
el.close.addEventListener("click", closeViewer);

document.addEventListener("keydown", (event) => {
  if (!current || event.repeat) return;
  const handled = ["Escape", "KeyE", "ArrowLeft", "KeyQ", "KeyA", "ArrowRight", "KeyD"].includes(event.code);
  // La touche ne doit pas atteindre le jeu : sinon E rouvrirait aussitôt la vitrine fermée.
  if (handled) event.stopPropagation();
  if (event.code === "Escape" || event.code === "KeyE") {
    event.preventDefault();
    closeViewer();
  } else if (["ArrowLeft", "KeyQ", "KeyA"].includes(event.code)) {
    event.preventDefault();
    step(-1);
  } else if (["ArrowRight", "KeyD"].includes(event.code)) {
    event.preventDefault();
    step(1);
  }
});
