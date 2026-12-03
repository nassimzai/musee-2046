import { EXHIBITS, THEMED_ROOMS } from "../data/museum.js";

/**
 * Profil anonyme du visiteur, calculé localement à partir de sa visite.
 * C'est la partie « algorithme » de l'IA : elle décide du niveau et du thème,
 * puis le modèle de langage ne fait que rédiger dans ce cadre.
 */
export function visitorProfile(state) {
  // Un taux n'est pris en compte qu'à partir de 3 essais, pour ne pas juger sur une seule réponse.
  const MIN_TRIES = 3;
  const quizAnswers = Object.values(state.answered);
  const quizRate = quizAnswers.length >= MIN_TRIES ? quizAnswers.filter(Boolean).length / quizAnswers.length : null;
  const bluffRate = state.bluff.played >= MIN_TRIES ? state.bluff.won / state.bluff.played : null;

  // Niveau : on combine les deux taux de réussite disponibles (moyen par défaut).
  const rates = [quizRate, bluffRate].filter((rate) => rate !== null);
  const average = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0.5;
  const level = average < 0.4 ? "facile" : average > 0.75 ? "difficile" : "moyen";

  return { level, quizRate, bluffRate, coverage: roomCoverage(state) };
}

/** Part des œuvres déjà vues dans chaque salle thématique. */
export function roomCoverage(state) {
  return THEMED_ROOMS.map((room) => {
    const items = EXHIBITS.filter((item) => item.room === room.id);
    const seen = items.filter((item) => state.visited.includes(item.id)).length;
    return { room, seen, total: items.length, entered: state.roomsEntered.includes(room.id) };
  });
}

/**
 * Probabilités de la Roue du temps : chaque salle pèse 1 + ses œuvres non vues,
 * doublé si le visiteur n'y est jamais entré. La roue pousse donc vers ce qu'on ne connaît pas,
 * et les pourcentages sont affichés tels quels : une roue honnête.
 */
export function wheelOdds(state) {
  const weights = roomCoverage(state).map(({ room, seen, total, entered }) => ({
    room,
    weight: (1 + (total - seen)) * (entered ? 1 : 2),
  }));
  const sum = weights.reduce((acc, w) => acc + w.weight, 0);
  return weights.map((w) => ({ ...w, probability: w.weight / sum }));
}

/** Thème suggéré pour la table Vrai ou Bluff : la salle la moins explorée. */
export function suggestedTheme(state) {
  const sorted = [...roomCoverage(state)].sort((a, b) => a.seen / a.total - b.seen / b.total);
  return sorted[0].room.theme;
}
