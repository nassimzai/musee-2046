import { ECONOMY } from "./data/museum.js";

/**
 * État du visiteur, sauvegardé dans le navigateur (localStorage).
 * Aucune donnée ne quitte la machine, hormis le profil anonyme envoyé à l'IA (voir ai/profile.js).
 */
const STORAGE_KEY = "musee2046:v1";

function defaults() {
  return {
    jetons: ECONOMY.start,
    visited: [],      // fiches ouvertes
    answered: {},     // id de l'œuvre → true (bonne réponse) / false
    revealed: {},     // id du souvenir → { title, year, summary, precursor, source }
    roomsEntered: [],
    jackpots: [],     // salles déjà récompensées
    bluff: { played: 0, won: 0, seen: [], byTheme: {} }, // byTheme : thème → { played, won }
    sound: false,     // sons coupés par défaut (accessibilité)
    welcomed: false,
    konami: false,
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaults(), ...saved } : defaults();
  } catch {
    return defaults();
  }
}

let state = load();
const listeners = new Set();

export function getState() {
  return state;
}

/** Modifie l'état via une fonction, sauvegarde, puis prévient les abonnés. */
export function update(mutate) {
  mutate(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Navigation privée ou stockage plein : le jeu continue sans sauvegarde.
  }
  listeners.forEach((listener) => listener(state));
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export function addJetons(amount) {
  update((s) => {
    s.jetons = Math.max(0, s.jetons + amount);
  });
}

/** Retire des jetons si le solde le permet. Renvoie false sinon. */
export function spendJetons(amount) {
  if (state.jetons < amount) return false;
  addJetons(-amount);
  return true;
}

export function resetState() {
  state = defaults();
  update(() => {});
}
