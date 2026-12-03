import { EXHIBITS } from "../data/museum.js";
import { getState, resetState } from "../state.js";
import { play } from "../fx/sound.js";
import { announce, closeModal, h, openModal } from "./dom.js";
import { openPlan } from "./plan.js";
import { openWelcome } from "./welcome.js";

/**
 * Écran titre posé sur le musée vivant : la caméra se promène dans les salles
 * pendant que le menu est affiché, puis « Entrer » plonge directement dans la partie,
 * sans écran de chargement ni changement de scène.
 */
let scene = null;
let active = true;

export function isTitleActive() {
  return active;
}

export function initTitle(museumScene) {
  scene = museumScene;
  const screen = document.getElementById("title-screen");
  const start = document.getElementById("title-start");
  const reset = document.getElementById("title-reset");
  const save = document.getElementById("title-save");

  const state = getState();
  const seen = EXHIBITS.filter((item) => state.visited.includes(item.id)).length;
  if (state.welcomed || seen > 0) {
    start.textContent = "Continuer la visite";
    save.textContent = `Visite en cours : ${state.jetons} jetons de mémoire, ${plural(seen, "œuvre découverte", "œuvres découvertes")} sur ${EXHIBITS.length}.`;
    reset.hidden = false;
  }

  start.addEventListener("click", () => enter());
  document.getElementById("title-plan").addEventListener("click", () => enter({ instant: true, then: openPlan }));
  reset.addEventListener("click", confirmReset);

  document.body.classList.add("is-title");
  screen.hidden = false;
  start.focus();
}

function plural(count, one, many) {
  return `${count} ${count > 1 ? many : one}`;
}

function enter({ instant = false, then } = {}) {
  if (!active) return;
  active = false;
  play("coin");
  document.body.classList.remove("is-title");
  document.body.classList.add("is-entering");
  document.getElementById("title-screen").hidden = true;
  // La scène passe sous la barre du haut : Phaser ne surveille que la fenêtre, on le prévient.
  window.dispatchEvent(new Event("resize"));
  announce("Vous entrez dans le Musée 2046.");

  scene.enterMuseum({
    instant,
    onDone: () => {
      document.body.classList.remove("is-entering");
      document.getElementById("game").focus();
      if (then) then();
      else if (!getState().welcomed) openWelcome();
    },
  });
}

function confirmReset() {
  openModal({
    eyebrow: "Nouvelle visite",
    title: "Effacer votre progression ?",
    content: [
      h("p", {}, "Vos jetons de mémoire, vos réponses et vos souvenirs reconstitués seront effacés de ce navigateur. Cette action est définitive."),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onClick: closeModal, autofocus: true }, "Garder ma visite"),
        h("button", {
          type: "button",
          class: "btn btn-danger",
          onClick: () => {
            resetState();
            location.reload();
          },
        }, "Tout effacer"),
      ),
    ],
    onClose: () => {
      if (active) document.getElementById("title-reset").focus();
    },
  });
}
