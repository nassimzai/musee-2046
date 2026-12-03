import { EXHIBITS } from "../data/museum.js";
import { wheelOdds } from "../ai/profile.js";
import { getState } from "../state.js";
import { prefersReducedMotion } from "../fx/motion.js";
import { play } from "../fx/sound.js";
import { goTo } from "../router.js";
import { h, openModal } from "./dom.js";

/** Mêmes couleurs que les pierres des socles de chaque salle (voir tools/build-assets.py). */
const ROOM_COLORS = { sante: "#5fe0c0", espace: "#8ea2ff", climat: "#e6d65a", numerique: "#d58bff" };

/**
 * La Roue du temps propose une visite guidée : elle tire une salle, en favorisant
 * celles que le visiteur connaît le moins, puis l'y emmène. Les probabilités sont affichées.
 */
export function openWheel() {
  const odds = wheelOdds(getState());

  // Secteurs proportionnels aux probabilités, dessinés avec un conic-gradient.
  let angle = 0;
  const stops = odds.map((o) => {
    const start = angle;
    angle += o.probability * 360;
    return `${ROOM_COLORS[o.room.id]} ${start}deg ${angle}deg`;
  });
  const disc = h("div", { class: "wheel-disc", style: `background: conic-gradient(${stops.join(", ")})` });

  const result = h("div", { class: "wheel-result", role: "status" });
  const spin = h("button", { type: "button", class: "btn btn-primary" }, "Lancer la roue");

  spin.addEventListener("click", () => {
    spin.disabled = true;
    const { room, sectorStart, sectorEnd } = draw(odds);
    // On vise le milieu du secteur tiré ; le repère est en haut de la roue.
    const target = 360 * 5 + (360 - (sectorStart + sectorEnd) / 2);
    const reduced = prefersReducedMotion();
    disc.style.transition = reduced ? "none" : "transform 2.6s cubic-bezier(0.15, 0.8, 0.2, 1)";
    disc.style.transform = `rotate(${target}deg)`;
    play("flip");
    setTimeout(() => showResult(room), reduced ? 0 : 2700);
  });

  function showResult(room) {
    const unseen = EXHIBITS.filter((e) => e.room === room.id && !getState().visited.includes(e.id) && !e.future);
    const pool = unseen.length ? unseen : EXHIBITS.filter((e) => e.room === room.id);
    const destination = pool[Math.floor(Math.random() * pool.length)];
    play("win");
    result.replaceChildren(
      h("p", { class: "lead" }, `La roue s'arrête sur la ${room.name}.`),
      h("p", {}, `Visite proposée : « ${destination.title} ».`),
      h("button", { type: "button", class: "btn btn-primary", onClick: () => goTo(destination) }, "Y aller"),
    );
    result.querySelector("button").focus();
  }

  openModal({
    eyebrow: "Salle des Hasards heureux",
    title: "La Roue du temps",
    content: [
      h("p", { class: "lead" }, "Laissez le hasard choisir votre prochaine salle. La roue penche vers ce que vous n'avez pas encore vu."),
      h("div", { class: "wheel" }, h("div", { class: "wheel-pointer", "aria-hidden": "true" }), disc),
      h("table", { class: "odds-table" },
        h("caption", {}, "Probabilités actuelles (calculées d'après votre visite)"),
        h("tbody", {}, odds.map((o) =>
          h("tr", {},
            h("th", { scope: "row" },
              h("span", { class: "swatch", style: `background:${ROOM_COLORS[o.room.id]}`, "aria-hidden": "true" }), o.room.name,
              h("span", { class: "odds-why" }, ` · ${o.why}`)),
            h("td", {}, `${Math.round(o.probability * 100)} %`)))),
      ),
      spin,
      result,
    ],
  });
}

/** Tirage pondéré : renvoie la salle et la position de son secteur, en degrés. */
function draw(odds) {
  let roll = Math.random();
  let start = 0;
  for (const o of odds) {
    const size = o.probability * 360;
    if (roll < o.probability) return { room: o.room, sectorStart: start, sectorEnd: start + size };
    roll -= o.probability;
    start += size;
  }
  const last = odds[odds.length - 1];
  return { room: last.room, sectorStart: 360 - last.probability * 360, sectorEnd: 360 };
}
