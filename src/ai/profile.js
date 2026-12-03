import { EXHIBITS, THEMED_ROOMS } from "../data/museum.js";

/**
 * Le moteur de Fortuna, entièrement local : il observe la visite (œuvres vues,
 * réponses aux questions, mains de « Vrai ou Bluff ») et en déduit, salle par salle,
 * ce que le visiteur connaît et où il a le plus à découvrir.
 * Chaque décision est accompagnée de ses raisons, affichées au joueur : une IA explicable.
 * Aucune donnée ne quitte le navigateur.
 */

// Un taux n'est pris en compte qu'à partir de 3 essais, pour ne pas juger sur une seule réponse.
const MIN_TRIES = 3;
const LEVELS = ["facile", "moyen", "difficile"];

function rate(won, tries) {
  return tries >= MIN_TRIES ? won / tries : null;
}

function levelOf(value) {
  if (value === null) return "moyen";
  return value < 0.4 ? "facile" : value > 0.75 ? "difficile" : "moyen";
}

function percent(value) {
  return `${Math.round(value * 100)} %`;
}

/** Tout ce que Fortuna sait de la visite, salle par salle. */
export function themeStats(state) {
  return THEMED_ROOMS.map((room) => {
    const items = EXHIBITS.filter((item) => item.room === room.id);
    const quizItems = items.filter((item) => item.id in state.answered);
    const quizWon = quizItems.filter((item) => state.answered[item.id]).length;
    const bluff = state.bluff.byTheme?.[room.theme] ?? { played: 0, won: 0 };
    const tries = quizItems.length + bluff.played;
    const won = quizWon + bluff.won;
    return {
      room,
      theme: room.theme,
      seen: items.filter((item) => state.visited.includes(item.id)).length,
      total: items.length,
      entered: state.roomsEntered.includes(room.id),
      tries,
      won,
      rate: rate(won, tries),
    };
  });
}

/** Niveau global, à partir de toutes les réponses (moyen par défaut). */
export function visitorProfile(state) {
  const quizAnswers = Object.values(state.answered);
  const tries = quizAnswers.length + state.bluff.played;
  const won = quizAnswers.filter(Boolean).length + state.bluff.won;
  const value = rate(won, tries);
  const level = levelOf(value);
  const reason = value === null
    ? `Niveau ${level} : il faut au moins ${MIN_TRIES} réponses pour vous situer (vous en avez ${tries}).`
    : `Niveau ${level} : ${percent(value)} de bonnes réponses sur ${tries}.`;
  return { level, rate: value, tries, reason };
}

/**
 * Thème recommandé pour la table « Vrai ou Bluff » : on mélange ce qui reste à découvrir
 * (60 %) et les thèmes où le visiteur se trompe le plus (40 %).
 * Le niveau est celui du thème s'il y a assez de réponses, sinon le niveau global.
 */
export function recommendBluff(state) {
  const profile = visitorProfile(state);
  const scored = themeStats(state).map((s) => {
    const unexplored = 1 - s.seen / s.total;
    const weakness = s.rate === null ? 0.5 : 1 - s.rate;
    return { ...s, score: 0.6 * unexplored + 0.4 * weakness };
  });
  scored.sort((a, b) => b.score - a.score);
  const pick = scored[0];

  const why = [];
  if (pick.seen < pick.total) why.push(`${pick.room.name} : ${pick.seen} œuvre${pick.seen > 1 ? "s" : ""} vue${pick.seen > 1 ? "s" : ""} sur ${pick.total}, il vous reste à la découvrir.`);
  if (pick.rate !== null && pick.rate < 0.75) why.push(`C'est le thème où vous vous trompez le plus (${percent(pick.rate)} de réussite).`);
  if (!why.length) why.push(`${pick.room.name} : c'est le thème que vous avez le moins pratiqué.`);

  const level = pick.rate !== null ? levelOf(pick.rate) : profile.level;
  why.push(pick.rate !== null
    ? `Niveau ${level} : ${percent(pick.rate)} de bonnes réponses sur ce thème.`
    : profile.reason);

  return { theme: pick.theme, room: pick.room, level, why };
}

/**
 * Probabilités de la Roue du temps : chaque salle pèse 1 + ses œuvres non vues,
 * doublé si le visiteur n'y est jamais entré. La roue pousse donc vers ce qu'on ne connaît pas,
 * et les pourcentages sont affichés tels quels : une roue honnête.
 */
export function wheelOdds(state) {
  const weights = themeStats(state).map(({ room, seen, total, entered }) => {
    const unseen = total - seen;
    const why = [unseen ? `${unseen} œuvre${unseen > 1 ? "s" : ""} à découvrir` : "tout vu"];
    if (!entered) why.push("jamais visitée (×2)");
    return { room, weight: (1 + unseen) * (entered ? 1 : 2), why: why.join(", ") };
  });
  const sum = weights.reduce((acc, w) => acc + w.weight, 0);
  return weights.map((w) => ({ ...w, probability: w.weight / sum }));
}

/** Difficulté visée pour chaque niveau (les affirmations sont notées de 1 à 3). */
export function targetDifficulty(level) {
  return LEVELS.indexOf(level) + 1;
}
