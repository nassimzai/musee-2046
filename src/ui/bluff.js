import { ECONOMY } from "../data/museum.js";
import { dealBluff } from "../ai/fortuna.js";
import { recommendBluff } from "../ai/profile.js";
import { addJetons, getState, update } from "../state.js";
import { play } from "../fx/sound.js";
import { h, openModal } from "./dom.js";

/**
 * Table « Vrai ou Bluff » : Fortuna énonce un fait sur une réussite 2006–2026,
 * le visiteur mise des jetons fictifs et dit s'il la croit.
 * Le code tire vrai/bluff à 50/50 ; l'IA rédige l'affirmation et l'explication.
 */
export function openBluffTable() {
  const state = getState();
  const advice = recommendBluff(state);
  const affordable = ECONOMY.bets.filter((bet) => bet <= state.jetons);

  const stats = state.bluff.played
    ? `Vous avez gagné ${state.bluff.won} main${state.bluff.won > 1 ? "s" : ""} sur ${state.bluff.played}.`
    : "Première partie à cette table.";

  if (!affordable.length) {
    openModal({
      eyebrow: "Salle des Hasards heureux",
      title: "Vrai ou Bluff",
      content: [
        h("p", { class: "lead" }, "Fortuna range vos derniers jetons : « Ici, on ne prête pas pour rejouer. »"),
        h("p", {}, "Retournez lire les œuvres et répondre à leurs questions pour regagner des jetons de mémoire. Le savoir rapporte plus que le hasard."),
      ],
    });
    return;
  }

  const form = h("form", { class: "bet-form" },
    h("fieldset", {},
      h("legend", {}, "Votre mise"),
      h("div", { class: "bets" },
        ECONOMY.bets.map((bet, i) =>
          h("label", { class: "bet" },
            h("input", { type: "radio", name: "bet", value: String(bet), disabled: bet > state.jetons, checked: i === 0 }),
            h("img", { src: `/assets/ui/chip-${bet}.png`, alt: "" }),
            h("span", { class: "chip-label" }, `${bet} jetons`))),
      ),
    ),
    h("button", { type: "submit", class: "btn btn-primary" }, "Distribuer"),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const bet = Number(new FormData(form).get("bet"));
    playHand({ bet, theme: advice.theme, level: advice.level });
  });

  openModal({
    eyebrow: "Salle des Hasards heureux",
    title: "Vrai ou Bluff",
    content: [
      h("p", { class: "lead" }, "Fortuna énonce un fait sur une réussite de l'Humanité entre 2006 et 2026. Vrai, ou bluff ?"),
      h("ul", { class: "odds" },
        h("li", {}, h("strong", {}, "Probabilité de bluff : 1 sur 2. "), "C'est le code qui tire au sort, pas l'IA : la probabilité annoncée est garantie."),
        h("li", {}, h("strong", {}, "Gain : "), "votre mise si vous avez raison, perdue sinon. Espérance de gain : 0 jeton, le jeu est équitable."),
        h("li", {}, "Dans un vrai casino, l'espérance est toujours négative : la maison gagne sur la durée."),
      ),
      h("section", { class: "why", "aria-labelledby": "why-title" },
        h("h3", { id: "why-title" }, `Fortuna vous propose : ${advice.theme}, niveau ${advice.level}`),
        h("ul", {}, advice.why.map((reason) => h("li", {}, reason))),
      ),
      h("p", { class: "hint" }, stats),
      form,
    ],
  });
}

async function playHand({ bet, theme, level }) {
  const isTrue = crypto.getRandomValues(new Uint8Array(1))[0] < 128;
  openModal({
    eyebrow: `Mise : ${bet} jetons`,
    title: "Fortuna mélange les cartes…",
    content: h("p", { class: "lead", role: "status", "aria-busy": "true" }, "Fortuna prépare son affirmation."),
  });

  const hand = await dealBluff({ theme, level, isTrue, avoid: getState().bluff.seen.slice(-10) });
  update((s) => s.bluff.seen.push(hand.statement));

  const answer = (saysTrue) => {
    const won = saysTrue === hand.isTrue;
    addJetons(won ? bet : -bet);
    update((s) => {
      s.bluff.played += 1;
      if (won) s.bluff.won += 1;
      s.bluff.byTheme ??= {};
      const record = (s.bluff.byTheme[hand.theme] ??= { played: 0, won: 0 });
      record.played += 1;
      if (won) record.won += 1;
    });
    play(won ? "win" : "lose");
    openModal({
      eyebrow: won ? `Gagné : +${bet} jetons` : `Perdu : −${bet} jetons`,
      title: hand.isTrue ? "C'était vrai." : "C'était un bluff !",
      content: [
        h("blockquote", { class: "statement" }, hand.statement),
        h("p", { class: `result ${won ? "is-win" : "is-loss"}` }, hand.explanation),
        h("p", { class: "disclaimer" },
          hand.source === "llm"
            ? "Affirmation rédigée par un modèle de langage. Une IA peut se tromper : vérifiez vos sources, c'est aussi ça, l'esprit critique."
            : "Affirmation vérifiée par l'équipe, choisie par Fortuna pour votre niveau. Fortuna retient votre résultat pour ajuster les prochaines mains."),
        h("div", { class: "row" },
          h("button", { type: "button", class: "btn btn-primary", onClick: openBluffTable }, "Rejouer"),
        ),
      ],
    });
  };

  openModal({
    eyebrow: `Mise : ${bet} jetons · thème : ${theme}`,
    title: "Vrai ou Bluff ?",
    content: [
      h("blockquote", { class: "statement" }, hand.statement),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn btn-primary", onClick: () => answer(true) }, "C'est vrai"),
        h("button", { type: "button", class: "btn btn-danger", onClick: () => answer(false) }, "C'est du bluff"),
      ),
    ],
  });
}
