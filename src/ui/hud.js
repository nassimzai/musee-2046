import { getState, subscribe, update } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { play } from "../fx/sound.js";
import { announce } from "./dom.js";
import { openPlan } from "./plan.js";
import { openWelcome } from "./welcome.js";

const AI_LABELS = {
  unknown: "IA : en attente",
  online: "IA : Fortuna en ligne",
  local: "IA : règles locales",
};

/** Barre du haut : solde de jetons, plan, aide, son, statut de l'IA. */
export function initHud() {
  const jetons = document.getElementById("jetons");
  let previous = getState().jetons;
  subscribe((state) => {
    jetons.textContent = String(state.jetons);
    if (state.jetons !== previous && !prefersReducedMotion()) {
      jetons.classList.remove("bump");
      void jetons.offsetWidth; // relance l'animation
      jetons.classList.add("bump");
    }
    previous = state.jetons;
  });

  document.getElementById("btn-plan").addEventListener("click", openPlan);
  document.getElementById("skip-to-plan").addEventListener("click", openPlan);
  document.getElementById("btn-help").addEventListener("click", openWelcome);

  const soundButton = document.getElementById("btn-sound");
  const renderSound = () => {
    const on = getState().sound;
    soundButton.setAttribute("aria-pressed", String(on));
    soundButton.textContent = on ? "Son : activé" : "Son : coupé";
  };
  renderSound();
  soundButton.addEventListener("click", () => {
    update((s) => (s.sound = !s.sound));
    renderSound();
    play("coin");
  });

  const pill = document.getElementById("ai-status");
  window.addEventListener("fortuna-status", ({ detail }) => {
    pill.dataset.status = detail;
    pill.textContent = AI_LABELS[detail] ?? AI_LABELS.unknown;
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

export function announceRoom(room) {
  announce(`Vous entrez dans : ${room.name}.`);
}
