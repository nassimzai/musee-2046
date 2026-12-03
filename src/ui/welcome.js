import { ECONOMY } from "../data/museum.js";
import { update } from "../state.js";
import { closeModal, h, openModal } from "./dom.js";
import { openPlan } from "./plan.js";

/** Accueil par Fortuna : le récit, les commandes, le rôle de l'IA et l'absence d'argent réel. */
export function openWelcome() {
  update((s) => (s.welcomed = true));
  openModal({
    eyebrow: "Hall d'entrée",
    title: "Bienvenue au Musée 2046",
    content: [
      h("p", { class: "lead" },
        "Je suis Fortuna, l'IA dont le prompt vous a projeté·e en 2046. Vous y avez vu les plus belles réussites de l'Humanité… mais vos souvenirs du futur s'effacent déjà. Faites vos jeux pour les sauver !"),
      h("h3", {}, "Comment jouer"),
      h("ul", { class: "rules" },
        h("li", {}, h("kbd", {}, "Flèches"), " ou ", h("kbd", {}, "Z Q S D"), " pour se déplacer, ", h("kbd", {}, "E"), " ou ", h("kbd", {}, "Entrée"), " pour examiner."),
        h("li", {}, `Lisez une œuvre (+${ECONOMY.visit}) et répondez à sa question (+${ECONOMY.quiz}) pour gagner des jetons de mémoire.`),
        h("li", {}, `Misez ${ECONOMY.reveal} jetons pour retourner une carte face cachée et reconstituer un souvenir du futur.`),
        h("li", {}, "Salle des Hasards heureux : défiez-moi à « Vrai ou Bluff », ou laissez la Roue du temps choisir votre visite."),
        h("li", {}, `Complétez une salle pour décrocher son jackpot (+${ECONOMY.roomJackpot}).`),
      ),
      h("h3", {}, "Ce que fait l'IA"),
      h("p", {},
        "J'adapte le niveau et le thème à votre visite, je rédige les affirmations de « Vrai ou Bluff » et j'imagine les souvenirs du futur à partir de découvertes réelles. Le hasard, lui, est tiré par le code, et les probabilités sont toujours affichées. Si je suis injoignable, le musée passe en « règles locales »."),
      h("p", { class: "disclaimer" }, "Aucun argent réel : les jetons de mémoire sont fictifs et ne s'achètent pas."),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn btn-primary", onClick: closeModal, autofocus: true }, "Commencer la visite"),
        h("button", { type: "button", class: "btn btn-ghost", onClick: openPlan }, "Ouvrir le plan (sans se déplacer)"),
      ),
    ],
  });
}
