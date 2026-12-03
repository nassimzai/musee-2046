import { ITEMS, ROOMS } from "../data/museum.js";
import { getState } from "../state.js";
import { goTo, interact } from "../router.js";
import { h, openModal } from "./dom.js";

/**
 * Plan du musée : tout le contenu, accessible sans se déplacer dans la carte.
 * C'est le chemin principal pour les visiteurs au lecteur d'écran, au clavier seul ou pressés.
 */
export function openPlan() {
  const state = getState();

  const statusOf = (item) => {
    if (item.kind !== "exhibit") return "";
    if (item.future) return state.revealed[item.id] ? "reconstitué" : "carte face cachée";
    if (item.id in state.answered) return state.answered[item.id] ? "question réussie" : "question tentée";
    return state.visited.includes(item.id) ? "lu" : "à découvrir";
  };

  const labelOf = (item) => {
    if (item.future && state.revealed[item.id]) return `${state.revealed[item.id].title} (${state.revealed[item.id].year})`;
    return item.year ? `${item.title} (${item.year})` : item.title;
  };

  const sections = ROOMS.map((room) => {
    const items = ITEMS.filter((item) => item.room === room.id);
    return h("section", { class: "plan-room", "aria-labelledby": `plan-${room.id}` },
      h("h3", { id: `plan-${room.id}` }, room.name, state.jackpots.includes(room.id) ? h("span", { class: "badge" }, "Jackpot") : null),
      h("ul", {}, items.map((item) =>
        h("li", { class: "plan-item" },
          h("span", { class: "plan-label" }, labelOf(item), statusOf(item) ? h("span", { class: "plan-status" }, ` · ${statusOf(item)}`) : null),
          h("span", { class: "row" },
            h("button", { type: "button", class: "btn btn-small", onClick: () => interact(item) }, "Ouvrir"),
            h("button", { type: "button", class: "btn btn-small btn-ghost", onClick: () => goTo(item), "aria-label": `Aller à ${item.title} sur la carte` }, "Y aller"),
          ),
        ))),
    );
  });

  openModal({
    eyebrow: "Accès direct",
    title: "Plan du musée",
    variant: "wide",
    content: [
      h("p", { class: "hint" }, "« Ouvrir » affiche le contenu ici même. « Y aller » vous place devant l'objet sur la carte."),
      h("div", { class: "plan" }, sections),
    ],
  });
}
