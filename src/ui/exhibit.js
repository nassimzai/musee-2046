import { ECONOMY, EXHIBITS, roomById } from "../data/museum.js";
import { rebuildSouvenir } from "../ai/fortuna.js";
import { getState, spendJetons, update } from "../state.js";
import { checkJackpots } from "../fx/jackpot.js";
import { play } from "../fx/sound.js";
import { h, openModal } from "./dom.js";
import { openViewer } from "./viewer.js";

/** Ouvre une œuvre : réelle (vitrine qui tourne) ou souvenir du futur (carte à retourner). */
export function openExhibit(item) {
  if (item.future) openSouvenir(item);
  else openViewer(item);
}

/** Œuvres réelles de la salle, envoyées à l'IA comme ancrage du souvenir imaginé. */
function precursorsOf(roomId) {
  return EXHIBITS.filter((e) => e.room === roomId && !e.future).map((e) => `${e.title} (${e.year})`);
}

function openSouvenir(item) {
  const room = roomById(item.room);
  const saved = getState().revealed[item.id];
  if (saved) {
    openModal({ eyebrow: `${room.name} · souvenir du futur`, title: saved.title, content: souvenirCard(saved) });
    return;
  }

  const canPay = getState().jetons >= ECONOMY.reveal;
  const status = h("p", { class: "result", role: "status" });
  const button = h("button", { type: "button", class: "btn btn-primary", disabled: !canPay }, `Miser ${ECONOMY.reveal} jetons pour retourner la carte`);

  button.addEventListener("click", async () => {
    if (!spendJetons(ECONOMY.reveal)) return;
    play("flip");
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    status.textContent = "Fortuna rassemble vos souvenirs…";
    const souvenir = await rebuildSouvenir(item.room, precursorsOf(item.room));
    update((s) => (s.revealed[item.id] = souvenir));
    openModal({ eyebrow: `${room.name} · souvenir du futur`, title: souvenir.title, content: souvenirCard(souvenir, true) });
    checkJackpots(item.room);
  });

  openModal({
    eyebrow: `${room.name} · ${item.title}`,
    title: "Une carte face cachée",
    variant: "card",
    content: [
      h("div", { class: "card3d", "aria-hidden": "true" }, h("div", { class: "card-face card-back" })),
      h("p", { class: "lead" }, "Ce souvenir de votre voyage en 2046 s'est effacé. Fortuna peut le reconstituer à partir des œuvres de cette salle."),
      button,
      canPay ? null : h("p", { class: "hint" }, `Il vous faut ${ECONOMY.reveal} jetons. Gagnez-en en découvrant les œuvres du musée.`),
      status,
    ],
  });
}

function souvenirCard(souvenir, justRevealed = false) {
  return [
    h("div", { class: `card3d ${justRevealed ? "is-flipping" : ""}`, "aria-hidden": "true" },
      h("div", { class: "card-face card-front" }, h("span", {}, String(souvenir.year)))),
    h("p", { class: "eyebrow" }, `Année ${souvenir.year} · fiction`),
    h("p", { class: "lead" }, souvenir.summary),
    h("p", { class: "fact" }, h("strong", {}, "Ancré dans le réel : "), souvenir.precursor),
    h("p", { class: "disclaimer" },
      souvenir.source === "llm"
        ? "Souvenir imaginé par un modèle de langage. C'est une fiction plausible, pas une prédiction."
        : "Souvenir imaginé par l'équipe à partir de découvertes réelles. C'est une fiction, pas une prédiction."),
  ];
}
