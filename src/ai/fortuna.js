import { LOCAL_BLUFFS } from "../data/bluffs.js";
import { LOCAL_SOUVENIRS } from "../data/souvenirs.js";
import { roomById } from "../data/museum.js";

/**
 * Client de Fortuna, l'IA croupière.
 * Chaque appel passe par la route serveur /api/fortuna (la clé API n'est jamais dans le navigateur).
 * Si la route ne répond pas, on bascule sur les règles locales : le musée reste jouable hors ligne.
 */

function setStatus(status) {
  window.dispatchEvent(new CustomEvent("fortuna-status", { detail: status }));
}

async function callFortuna(payload) {
  try {
    const response = await fetch("/api/fortuna", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    setStatus("online");
    return data;
  } catch (error) {
    console.info("[Fortuna] règles locales :", error.message);
    setStatus("local");
    return null;
  }
}

/**
 * Une affirmation pour la table Vrai ou Bluff.
 * `isTrue` est tiré au sort par le code AVANT l'appel : l'IA rédige, mais ne décide pas
 * si elle bluffe. La probabilité annoncée au joueur (1 sur 2) est donc garantie.
 */
export async function dealBluff({ theme, level, isTrue, avoid }) {
  const ai = await callFortuna({ task: "bluff", theme, level, isTrue, avoid });
  if (ai?.statement) return { ...ai, isTrue, source: "ia" };

  const pool = LOCAL_BLUFFS.filter((b) => b.isTrue === isTrue && !avoid.includes(b.statement));
  const sameTheme = pool.filter((b) => b.theme === theme);
  const candidates = sameTheme.length ? sameTheme : pool.length ? pool : LOCAL_BLUFFS.filter((b) => b.isTrue === isTrue);
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  return { ...pick, source: "local" };
}

/** Reconstitue un souvenir du futur (fiction) pour la salle donnée. */
export async function rebuildSouvenir(roomId, precursors) {
  const room = roomById(roomId);
  const ai = await callFortuna({ task: "souvenir", theme: room.theme, precursors });
  if (ai?.title) return { ...ai, source: "ia" };
  return { ...LOCAL_SOUVENIRS[roomId], source: "local" };
}
