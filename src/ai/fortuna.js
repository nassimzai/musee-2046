import { LOCAL_BLUFFS } from "../data/bluffs.js";
import { LOCAL_SOUVENIRS } from "../data/souvenirs.js";
import { roomById } from "../data/museum.js";
import { targetDifficulty } from "./profile.js";

/**
 * Fortuna, l'IA croupière.
 * Par défaut, tout tourne dans le navigateur : le moteur de profil (profile.js) décide du thème
 * et du niveau, puis Fortuna choisit dans les fiches vérifiées par l'équipe l'affirmation
 * la mieux adaptée. Gratuit, instantané, sans aucune donnée envoyée.
 *
 * En option, un modèle de langage (Claude) peut rédiger des affirmations inédites :
 * il suffit de construire le site avec VITE_FORTUNA_LLM=1 et une clé ANTHROPIC_API_KEY côté serveur.
 */
export const LLM_ENABLED = import.meta.env.VITE_FORTUNA_LLM === "1";

function setStatus(status) {
  window.dispatchEvent(new CustomEvent("fortuna-status", { detail: status }));
}

async function callLanguageModel(payload) {
  if (!LLM_ENABLED) return null;
  try {
    const response = await fetch("/api/fortuna", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    setStatus("llm");
    return data;
  } catch (error) {
    console.info("[Fortuna] modèle de langage indisponible, moteur local :", error.message);
    setStatus("local");
    return null;
  }
}

/**
 * Note chaque affirmation candidate : bon thème, difficulté proche du niveau visé,
 * jamais déjà jouée. Un léger aléa départage les ex æquo pour varier les parties.
 */
function chooseLocalBluff({ theme, level, isTrue, avoid }) {
  const target = targetDifficulty(level);
  const scored = LOCAL_BLUFFS.filter((b) => b.isTrue === isTrue).map((b) => ({
    bluff: b,
    score: (b.theme === theme ? 3 : 0)
      - 1.5 * Math.abs(b.difficulty - target)
      - (avoid.includes(b.statement) ? 10 : 0)
      + Math.random() * 0.5,
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].bluff;
}

/**
 * Une affirmation pour la table Vrai ou Bluff.
 * `isTrue` est tiré au sort par le code AVANT tout choix : Fortuna adapte le thème et la
 * difficulté, mais ne décide jamais si elle bluffe. La probabilité annoncée (1 sur 2) est garantie.
 */
export async function dealBluff({ theme, level, isTrue, avoid }) {
  const llm = await callLanguageModel({ task: "bluff", theme, level, isTrue, avoid });
  if (llm?.statement) return { ...llm, theme, isTrue, source: "llm" };
  return { ...chooseLocalBluff({ theme, level, isTrue, avoid }), source: "local" };
}

/** Reconstitue un souvenir du futur (fiction) pour la salle donnée. */
export async function rebuildSouvenir(roomId, precursors) {
  const room = roomById(roomId);
  const llm = await callLanguageModel({ task: "souvenir", theme: room.theme, precursors });
  if (llm?.title) return { ...llm, source: "llm" };
  return { ...LOCAL_SOUVENIRS[roomId], source: "local" };
}
