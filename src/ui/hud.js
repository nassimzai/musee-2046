import { getState, subscribe, update } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { play } from "../fx/sound.js";
import { announce } from "./dom.js";
import { openPlan } from "./plan.js";
import { openWelcome } from "./welcome.js";

/** HUD de jeu : jetons en haut à droite, son, plan et aide en haut à gauche. */
export function initHud() {
  const jetons = document.getElementById("jetons");
  const delta = document.getElementById("jetons-delta");
  let previous = getState().jetons;
  let hideDelta = null;

  subscribe((state) => {
    jetons.textContent = String(state.jetons);
    const change = state.jetons - previous;
    previous = state.jetons;
    if (!change) return;

    // Le gain ou la perte s'affiche un instant sous le compteur, puis s'efface.
    delta.textContent = change > 0 ? `+${change}` : `−${-change}`;
    delta.dataset.sign = change > 0 ? "plus" : "minus";
    delta.classList.remove("is-visible");
    void delta.offsetWidth;
    delta.classList.add("is-visible");
    clearTimeout(hideDelta);
    hideDelta = setTimeout(() => delta.classList.remove("is-visible"), 1800);
    if (!prefersReducedMotion()) {
      jetons.classList.remove("bump");
      void jetons.offsetWidth;
      jetons.classList.add("bump");
    }
  });

  document.getElementById("skip-to-plan").addEventListener("click", openPlan);
  document.getElementById("btn-help").addEventListener("click", openWelcome);

  const soundButton = document.getElementById("btn-sound");
  const renderSound = () => {
    const on = getState().sound;
    soundButton.setAttribute("aria-pressed", String(on));
    soundButton.title = on ? "Couper le son" : "Activer le son";
    soundButton.dataset.on = String(on);
  };
  renderSound();
  soundButton.addEventListener("click", () => {
    update((s) => (s.sound = !s.sound));
    renderSound();
    announce(getState().sound ? "Son activé." : "Son coupé.");
    play("coin");
  });
}

/** Bandeau d'aide contextuelle en bas de l'écran, quand on est près d'un objet. */
export function showPrompt(item) {
  const prompt = document.getElementById("prompt");
  if (!item) {
    prompt.hidden = true;
    return;
  }
  const label = item.future && getState().revealed[item.id] ? getState().revealed[item.id].title : item.title;
  prompt.replaceChildren(document.createElement("kbd"), ` Examiner : ${label}`);
  prompt.firstChild.textContent = "E";
  prompt.hidden = false;
}

/** Nom de la salle : annoncé aux lecteurs d'écran, affiché un instant en haut de l'écran. */
export function announceRoom(room) {
  announce(`Vous entrez dans : ${room.name}.`);
  const card = document.getElementById("room-card");
  card.textContent = room.name;
  card.classList.remove("is-visible");
  void card.offsetWidth;
  card.classList.add("is-visible");
}
