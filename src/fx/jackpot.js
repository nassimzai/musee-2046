import { ECONOMY, EXHIBITS, THEMED_ROOMS, roomById } from "../data/museum.js";
import { addJetons, getState, update } from "../state.js";
import { announce } from "../ui/dom.js";
import { prefersReducedMotion } from "./motion.js";
import { play } from "./sound.js";

/** Affiche le bandeau JACKPOT (pluie de jetons sauf si les animations sont réduites). */
export function celebrate(title, subtitle) {
  play("jackpot");
  announce(`${title}. ${subtitle}`);
  const overlay = document.createElement("div");
  overlay.className = "jackpot";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `<div class="jackpot-card frame"><p class="jackpot-title"></p><p class="jackpot-sub"></p></div>`;
  overlay.querySelector(".jackpot-title").textContent = title;
  overlay.querySelector(".jackpot-sub").textContent = subtitle;
  if (!prefersReducedMotion()) {
    for (let i = 0; i < 24; i++) {
      const coin = document.createElement("span");
      coin.className = "coin";
      coin.style.left = `${Math.random() * 100}%`;
      coin.style.animationDelay = `${Math.random() * 0.8}s`;
      overlay.append(coin);
    }
  }
  document.body.append(overlay);
  setTimeout(() => overlay.remove(), 2800);
}

/** Une salle est complète quand chaque question a reçu une réponse et chaque souvenir est reconstitué. */
function isRoomComplete(roomId, state) {
  return EXHIBITS.filter((item) => item.room === roomId).every((item) =>
    item.future ? Boolean(state.revealed[item.id]) : item.id in state.answered,
  );
}

/** À appeler après chaque progression : verse le jackpot de salle, puis le grand jackpot. */
export function checkJackpots(roomId) {
  const state = getState();
  if (!roomId || state.jackpots.includes(roomId) || !isRoomComplete(roomId, state)) return;
  update((s) => s.jackpots.push(roomId));
  addJetons(ECONOMY.roomJackpot);
  const room = roomById(roomId);

  const allDone = THEMED_ROOMS.every((r) => getState().jackpots.includes(r.id));
  if (allDone) {
    celebrate("GRAND JACKPOT", "Vous avez restauré toute la mémoire du futur. Merci, Nuitdiant·e !");
  } else {
    celebrate("JACKPOT", `${room.name} complétée : +${ECONOMY.roomJackpot} jetons de mémoire`);
  }
}
