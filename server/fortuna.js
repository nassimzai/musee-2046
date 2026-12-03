import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

/**
 * Logique serveur de Fortuna, partagée par la fonction Vercel (api/fortuna.js)
 * et par le serveur de développement (vite.config.js).
 *
 * Règles de conception :
 *  - la clé API reste côté serveur (variable d'environnement ANTHROPIC_API_KEY) ;
 *  - le hasard est décidé par le client (vrai/bluff), le modèle ne fait que rédiger ;
 *  - les réponses suivent un schéma JSON strict (structured outputs) ;
 *  - toute erreur renvoie un statut HTTP d'échec, et le client bascule sur ses règles locales.
 */

const MODEL = process.env.FORTUNA_MODEL || "claude-opus-5-5";
const THEMES = ["santé et vivant", "espace", "climat et énergie", "numérique et IA"];
const LEVELS = ["facile", "moyen", "difficile"];

const SYSTEM = `Tu es Fortuna, l'IA croupière du « Musée 2046 », un musée des réussites de l'Humanité entre 2006 et 2046, créé pour la Nuit de l'Info.
Tu t'adresses à un public très large, y compris des enfants et des personnes qui lisent difficilement : phrases courtes, mots simples, ton chaleureux avec une pointe d'humour de croupière.
Tu ne parles jamais d'argent réel : on joue uniquement avec des « jetons de mémoire » fictifs.
Tu écris en français.`;

const BluffSchema = z.object({
  statement: z.string().describe("L'affirmation lue au joueur, une ou deux phrases, sans indice sur sa véracité."),
  explanation: z.string().describe("Commence par « Vrai : » ou « Bluff : », puis donne le fait exact en une ou deux phrases."),
});

const SouvenirSchema = z.object({
  title: z.string().describe("Nom court de l'innovation imaginée, sans date."),
  year: z.number().int().describe("Année de l'innovation, entre 2027 et 2046."),
  summary: z.string().describe("Deux ou trois phrases : ce que c'est et ce que ça change pour les gens."),
  precursor: z.string().describe("La découverte réelle (2006–2026) dont elle découle, avec son année entre parenthèses."),
});

let client = null;
function getClient() {
  // Le SDK lit ANTHROPIC_API_KEY. Délai court : au-delà, le joueur passe en règles locales.
  client ??= new Anthropic({ timeout: 25_000, maxRetries: 1 });
  return client;
}

async function ask(schema, prompt) {
  const response = await getClient().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    // Tâche courte et cadrée : effort bas pour répondre vite.
    output_config: { effort: "low", format: zodOutputFormat(schema) },
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error(`Réponse inutilisable (stop_reason : ${response.stop_reason})`);
  }
  return response.parsed_output;
}

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function cleanList(list, max) {
  return Array.isArray(list) ? list.filter((s) => typeof s === "string").slice(-max).map((s) => s.slice(0, 200)) : [];
}

async function bluff(body) {
  const theme = pick(body.theme, THEMES, THEMES[0]);
  const level = pick(body.level, LEVELS, "moyen");
  const isTrue = body.isTrue === true;
  const avoid = cleanList(body.avoid, 10);

  const instruction = isTrue
    ? "L'affirmation doit être EXACTE et vérifiable dans des sources reconnues. Ne choisis que des faits dont tu es certaine."
    : "L'affirmation doit être FAUSSE mais plausible : pars d'un fait réel et change un seul détail clé (date, lieu, personne, chiffre). L'explication rétablit le fait exact.";

  return ask(BluffSchema, `Rédige une affirmation pour la table « Vrai ou Bluff ».
Sujet : une découverte, une invention ou une réussite humaine réelle survenue entre 2006 et 2026, dans le thème « ${theme} ».
Niveau du joueur : ${level} (facile = fait très connu ; difficile = détail précis).
${instruction}
${avoid.length ? `Ne reprends aucun de ces sujets déjà joués :\n- ${avoid.join("\n- ")}` : ""}`);
}

async function souvenir(body) {
  const theme = pick(body.theme, THEMES, THEMES[0]);
  const precursors = cleanList(body.precursors, 6);

  return ask(SouvenirSchema, `Le visiteur reconstitue un « souvenir du futur » dans la salle « ${theme} ».
Imagine une réussite humaine plausible et optimiste, survenue entre 2027 et 2046, qui découle directement d'une de ces découvertes réelles exposées dans la salle :
- ${precursors.join("\n- ") || "une découverte réelle de ce thème entre 2006 et 2026"}
Elle doit rester crédible scientifiquement, bénéficier au plus grand nombre et ne pas être une prédiction présentée comme certaine.`);
}

/** Point d'entrée unique : renvoie { status, payload } pour que chaque hébergeur l'emballe à sa façon. */
export async function handleFortuna(body) {
  try {
    if (body?.task === "bluff") return { status: 200, payload: await bluff(body) };
    if (body?.task === "souvenir") return { status: 200, payload: await souvenir(body) };
    return { status: 400, payload: { error: "Tâche inconnue." } };
  } catch (error) {
    // Clé absente, quota, réseau, refus du modèle : dans tous les cas le client a un repli local.
    console.error("[Fortuna]", error?.status ?? "", error?.message ?? error);
    return { status: 502, payload: { error: "Fortuna est indisponible, règles locales activées." } };
  }
}
