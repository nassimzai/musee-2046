/**
 * Plan et contenu du Musée 2046.
 *
 * La carte est une grille de tuiles de 16 px. Chaque salle est un rectangle (intérieur inclus),
 * séparé des autres par des murs d'une tuile percés de portes. Les vitrines occupent deux tuiles.
 * Les œuvres réelles couvrent 2006–2026 et sont vérifiables ; les « souvenirs du futur »
 * (2027–2046) sont de la fiction, générée par l'IA Fortuna ou, à défaut, par data/souvenirs.js.
 */

export const TILE = 16;
export const MAP_W = 40;
export const MAP_H = 33;

/**
 * Le plan suit celui d'un musée classique : on entre par le hall (accueil, vestiaire de Fortuna),
 * une grande galerie à colonnes mène au salon de jeux, et deux ailes accueillent les collections,
 * reliées en enfilade. `floor` choisit le revêtement ; la couleur des murs dépend de la salle.
 * L'ordre des salles doit rester aligné avec ROOM_IDS dans tools/build-assets.py.
 */
export const ROOMS = [
  { id: "hall", name: "Hall d'entrée", x: 14, y: 23, w: 12, h: 9, floor: "marble" },
  { id: "galerie", name: "Grande Galerie", x: 14, y: 9, w: 12, h: 13, floor: "parquet" },
  { id: "hasard", name: "Salle des Hasards heureux", x: 14, y: 1, w: 12, h: 7, floor: "casino" },
  { id: "espace", name: "Salle Espace", theme: "espace", x: 1, y: 1, w: 12, h: 15, floor: "parquet" },
  { id: "sante", name: "Salle Santé & Vivant", theme: "santé et vivant", x: 1, y: 17, w: 12, h: 15, floor: "parquet" },
  { id: "numerique", name: "Salle Numérique & IA", theme: "numérique et IA", x: 27, y: 1, w: 12, h: 15, floor: "parquet" },
  { id: "climat", name: "Salle Climat & Énergie", theme: "climat et énergie", x: 27, y: 17, w: 12, h: 15, floor: "parquet" },
];

/** Salles qui exposent des œuvres (les autres accueillent le public ou les jeux). */
export const THEMED_ROOMS = ROOMS.filter((room) => room.theme);

/** Ouvertures dans les murs, en coordonnées de tuiles. */
export const DOORS = [
  { x: 19, y: 22 }, { x: 20, y: 22 }, // hall ↔ grande galerie
  { x: 19, y: 8 }, { x: 20, y: 8 },   // grande galerie ↔ hasards heureux
  { x: 13, y: 11 }, { x: 13, y: 12 }, // espace ↔ grande galerie
  { x: 26, y: 11 }, { x: 26, y: 12 }, // grande galerie ↔ numérique
  { x: 13, y: 26 }, { x: 13, y: 27 }, // santé ↔ hall
  { x: 26, y: 26 }, { x: 26, y: 27 }, // hall ↔ climat
  { x: 6, y: 16 }, { x: 7, y: 16 },   // espace ↔ santé (enfilade)
  { x: 32, y: 16 }, { x: 33, y: 16 }, // numérique ↔ climat (enfilade)
];

/** Tapis posés sur le sol (rectangles en tuiles) : l'allée rouge de l'entrée à la galerie. */
export const RUGS = [
  { x: 19, y: 23, w: 2, h: 9 },
  { x: 18, y: 9, w: 4, h: 13 },
];

export const SPAWN = { x: 20, y: 31 };

/** Une barrière de cordons devant les tableaux du mur du fond, en sautant les portes. */
function ropes(x0, y, skip = []) {
  const line = [];
  const cells = Array.from({ length: 10 }, (_, i) => x0 + 1 + i).filter((x) => !skip.includes(x));
  cells.forEach((x, i) => {
    const last = i === cells.length - 1 || cells[i + 1] !== x + 1;
    line.push({ key: last ? "post" : "rope", tx: x, ty: y });
  });
  return line;
}

/** Mobilier commun aux quatre salles d'exposition (12 × 15 tuiles). */
function wing(room, { topDoor }) {
  const { x, y } = room;
  return [
    ...ropes(x, y, topDoor ? [x + 5, x + 6] : []),
    { key: "bench", tx: x + 5, ty: y + 7, w: 2 },
    { key: "bust", tx: x, ty: y + 5 }, { key: "bust", tx: x + 11, ty: y + 5 },
    { key: "plant", tx: x, ty: y + 14 }, { key: "plant", tx: x + 11, ty: y + 14 },
  ];
}

const room = (id) => ROOMS.find((r) => r.id === id);

/**
 * Décor sans interaction, en tuiles (`w` : largeur en tuiles). Il bloque le passage comme
 * les autres objets, sauf `solid: false` (posé sur un mur, par exemple).
 */
export const DECOR = [
  // Hall : banque d'accueil, sculpture du jeton, colonnes, plantes, portes vitrées.
  { key: "desk", tx: 15, ty: 24, w: 3 },
  { key: "statue", tx: 22, ty: 25, w: 2 },
  { key: "column", tx: 17, ty: 29 }, { key: "column", tx: 22, ty: 29 },
  { key: "plant", tx: 14, ty: 31 }, { key: "plant", tx: 25, ty: 31 },
  { key: "plant", tx: 25, ty: 23 },
  { key: "entrance", tx: 19, ty: 32, w: 2, solid: false },
  // Grande galerie : colonnade le long du tapis, cimaises, bustes.
  ...[10, 14, 18].flatMap((ty) => [{ key: "column", tx: 17, ty }, { key: "column", tx: 22, ty }]),
  { key: "panel-a", tx: 14, ty: 15, w: 2 }, { key: "panel-b", tx: 24, ty: 15, w: 2 },
  { key: "bust", tx: 14, ty: 20 }, { key: "bust", tx: 25, ty: 20 },
  { key: "plant", tx: 14, ty: 9 }, { key: "plant", tx: 25, ty: 9 },
  // Salle des Hasards heureux : machines à sous et plantes.
  { key: "slot", tx: 15, ty: 1 }, { key: "slot", tx: 16, ty: 1 },
  { key: "slot", tx: 23, ty: 1 }, { key: "slot", tx: 24, ty: 1 },
  { key: "plant", tx: 14, ty: 7 }, { key: "plant", tx: 25, ty: 7 },
  // Ailes des collections.
  ...wing(room("espace"), { topDoor: false }),
  ...wing(room("numerique"), { topDoor: false }),
  ...wing(room("sante"), { topDoor: true }),
  ...wing(room("climat"), { topDoor: true }),
];

/**
 * Parcours du visiteur sur l'écran titre : il fait le tour de tous les pôles en boucle,
 * en s'arrêtant devant quelques œuvres. Coordonnées en tuiles (pieds du visiteur),
 * `pause` en millisecondes. Chaque segment est en ligne droite et sans obstacle.
 */
export const ATTRACT_PATH = [
  { x: 20, y: 30.5 }, { x: 20, y: 27.9 },
  { x: 16.5, y: 27.9, pause: 1400 },                                    // hall : Fortuna
  { x: 11, y: 27.9 },                                                    // salle Santé
  { x: 11, y: 21.9, pause: 1400 }, { x: 7, y: 21.9, pause: 1400 }, { x: 3, y: 21.9, pause: 1400 },
  { x: 5, y: 21.9 }, { x: 5, y: 18.9 }, { x: 7, y: 18.9 },
  { x: 7, y: 13.9, pause: 1200 },                                        // enfilade → Espace
  { x: 9, y: 13.9 }, { x: 9, y: 5.9 },
  { x: 3, y: 5.9, pause: 1400 }, { x: 7, y: 5.9, pause: 1400 }, { x: 11, y: 5.9, pause: 1400 },
  { x: 11, y: 12.9 }, { x: 20, y: 12.9 },                                // grande galerie
  { x: 20, y: 5.9 }, { x: 17, y: 5.9, pause: 1400 }, { x: 23.5, y: 5.9, pause: 1400 }, // salon de jeux
  { x: 20, y: 5.9 }, { x: 20, y: 12.9 }, { x: 29, y: 12.9 },             // aile Numérique
  { x: 29, y: 5.9, pause: 1400 }, { x: 33, y: 5.9, pause: 1400 }, { x: 37, y: 5.9, pause: 1400 },
  { x: 35, y: 5.9 }, { x: 35, y: 13.9 }, { x: 33, y: 13.9, pause: 1200 },
  { x: 33, y: 18.9 }, { x: 35, y: 18.9 }, { x: 35, y: 21.9 },             // enfilade → Climat
  { x: 37, y: 21.9, pause: 1400 }, { x: 33, y: 21.9, pause: 1400 }, { x: 29, y: 21.9, pause: 1400 },
  { x: 29, y: 27.9 }, { x: 20, y: 27.9 },                                // retour au hall
];

/**
 * Tous les objets avec lesquels on interagit. `kind` décide de ce qui s'ouvre (voir router.js).
 * Pour les œuvres réelles, `answer` est l'index de la bonne réponse dans `choices`.
 */
export const ITEMS = [
  // ── Hall ──────────────────────────────────────────────────────────────
  { id: "fortuna", kind: "fortuna", room: "hall", tx: 16, ty: 25, title: "Fortuna, la croupière IA" },

  // ── Salle des Hasards heureux ─────────────────────────────────────────
  { id: "table-bluff", kind: "bluff", room: "hasard", tx: 16, ty: 4, title: "Table « Vrai ou Bluff »" },
  { id: "roue-temps", kind: "wheel", room: "hasard", tx: 23, ty: 4, title: "La Roue du temps" },

  // ── Santé & Vivant ────────────────────────────────────────────────────
  {
    id: "ips", kind: "exhibit", room: "sante", tx: 2, ty: 20, year: "2006",
    title: "Les cellules iPS",
    summary: "Shinya Yamanaka montre qu'en activant quatre gènes, une cellule de peau adulte redevient une cellule souche, capable de former n'importe quel tissu du corps.",
    fact: "Prix Nobel de médecine 2012, partagé avec John Gurdon.",
    question: "Combien de gènes Yamanaka a-t-il activés ?",
    choices: ["Un seul", "Quatre", "Un millier"], answer: 1,
  },
  {
    id: "crispr", kind: "exhibit", room: "sante", tx: 6, ty: 20, year: "2012",
    title: "CRISPR-Cas9, les ciseaux génétiques",
    summary: "Emmanuelle Charpentier et Jennifer Doudna montrent qu'un mécanisme de défense des bactéries peut couper l'ADN à un endroit précis. Corriger un gène devient presque aussi simple que corriger une faute de frappe.",
    fact: "Prix Nobel de chimie 2020, le premier partagé par deux femmes seules.",
    question: "À l'origine, CRISPR est…",
    choices: ["un médicament contre le rhume", "un microscope électronique", "un système de défense des bactéries"], answer: 2,
  },
  {
    id: "arnm", kind: "exhibit", room: "sante", tx: 10, ty: 20, year: "2020",
    title: "Les vaccins à ARN messager",
    summary: "Fin 2020, moins d'un an après l'apparition du Covid-19, les premiers vaccins à ARN messager sont autorisés. Ils reposent sur trente ans de recherche, notamment celle de Katalin Karikó et Drew Weissman.",
    fact: "Prix Nobel de médecine 2023.",
    question: "Un vaccin à ARN messager donne à nos cellules…",
    choices: ["le virus entier affaibli", "la recette d'une protéine du virus", "des anticorps tout prêts"], answer: 1,
  },
  { id: "futur-sante", kind: "exhibit", future: true, room: "sante", tx: 6, ty: 28, title: "Souvenir effacé" },

  // ── Espace ────────────────────────────────────────────────────────────
  {
    id: "philae", kind: "exhibit", room: "espace", tx: 2, ty: 4, year: "2014",
    title: "Philae se pose sur une comète",
    summary: "Après dix ans de voyage à bord de la sonde européenne Rosetta, le petit robot Philae se pose sur la comète 67P/Tchourioumov-Guérassimenko, à plus de 500 millions de kilomètres de la Terre.",
    fact: "Il a rebondi deux fois avant de s'immobiliser à l'ombre d'une falaise.",
    question: "Philae voyageait à bord de quelle sonde ?",
    choices: ["Rosetta", "Apollo 11", "Voyager 2"], answer: 0,
  },
  {
    id: "ondes", kind: "exhibit", room: "espace", tx: 6, ty: 4, year: "2015",
    title: "Les ondes gravitationnelles",
    summary: "Le 14 septembre 2015, les détecteurs LIGO captent une minuscule vibration de l'espace-temps, produite par la fusion de deux trous noirs il y a plus d'un milliard d'années.",
    fact: "Prédites par Einstein en 1916. Prix Nobel de physique 2017.",
    question: "Qui avait prédit ces ondes un siècle plus tôt ?",
    choices: ["Marie Curie", "Isaac Newton", "Albert Einstein"], answer: 2,
  },
  {
    id: "trou-noir", kind: "exhibit", room: "espace", tx: 10, ty: 4, year: "2019",
    title: "La première image d'un trou noir",
    summary: "En reliant huit radiotélescopes répartis sur la planète, la collaboration Event Horizon Telescope obtient l'image de l'ombre du trou noir au cœur de la galaxie M87.",
    fact: "Ce trou noir pèse environ 6,5 milliards de fois la masse du Soleil.",
    question: "Comment cette image a-t-elle été obtenue ?",
    choices: ["Avec une sonde envoyée sur place", "En combinant des radiotélescopes du monde entier", "Avec le télescope Hubble seul"], answer: 1,
  },
  { id: "futur-espace", kind: "exhibit", future: true, room: "espace", tx: 6, ty: 12, title: "Souvenir effacé" },

  // ── Climat & Énergie ──────────────────────────────────────────────────
  {
    id: "paris", kind: "exhibit", room: "climat", tx: 28, ty: 20, year: "2015",
    title: "L'Accord de Paris",
    summary: "Lors de la COP21, près de 200 pays s'engagent à contenir le réchauffement nettement en dessous de 2 °C et à poursuivre leurs efforts pour le limiter à 1,5 °C.",
    fact: "C'est le premier accord universel sur le climat.",
    question: "Quel objectif fixe l'Accord de Paris ?",
    choices: ["Rester bien en dessous de 2 °C de réchauffement", "Arrêter le pétrole dès 2016", "Refroidir la planète de 5 °C"], answer: 0,
  },
  {
    id: "solaire", kind: "exhibit", room: "climat", tx: 32, ty: 20, year: "2010–2020",
    title: "Le solaire devient bon marché",
    summary: "En dix ans, le coût de l'électricité produite par les grandes centrales solaires baisse d'environ 85 %. Dans beaucoup de pays, c'est devenu l'une des façons les moins chères de produire de l'électricité.",
    fact: "Source : IRENA, l'Agence internationale pour les énergies renouvelables.",
    question: "De combien ce coût a-t-il baissé entre 2010 et 2020 ?",
    choices: ["D'environ 15 %", "D'environ 85 %", "Il a doublé"], answer: 1,
  },
  {
    id: "fusion", kind: "exhibit", room: "climat", tx: 36, ty: 20, year: "2022",
    title: "L'ignition de la fusion",
    summary: "Au laboratoire Lawrence Livermore, 192 lasers compriment une bille d'hydrogène : pour la première fois, la fusion libère plus d'énergie que celle apportée à la cible par les lasers.",
    fact: "3,15 mégajoules produits pour 2,05 apportés. Une centrale à fusion reste un défi de plusieurs décennies.",
    question: "La fusion nucléaire consiste à…",
    choices: ["casser des noyaux lourds d'uranium", "brûler de l'hydrogène dans l'air", "assembler des noyaux légers, comme dans le Soleil"], answer: 2,
  },
  { id: "futur-climat", kind: "exhibit", future: true, room: "climat", tx: 32, ty: 28, title: "Souvenir effacé" },

  // ── Numérique & IA ────────────────────────────────────────────────────
  {
    id: "smartphone", kind: "exhibit", room: "numerique", tx: 28, ty: 4, year: "2007",
    title: "Le smartphone tactile",
    summary: "Le smartphone à grand écran tactile arrive dans le grand public. En une décennie, Internet, les cartes et l'appareil photo tiennent dans une poche pour des milliards de personnes.",
    fact: "Plus de la moitié de l'humanité utilise aujourd'hui l'Internet mobile.",
    question: "Quelle innovation d'interface a popularisé ces appareils ?",
    choices: ["Le clavier à cent touches", "L'écran tactile multipoint", "La disquette"], answer: 1,
  },
  {
    id: "alphago", kind: "exhibit", room: "numerique", tx: 32, ty: 4, year: "2016",
    title: "AlphaGo bat Lee Sedol",
    summary: "Le programme AlphaGo bat le champion Lee Sedol au go, un jeu longtemps jugé trop intuitif pour une machine. Son « coup 37 » surprend les meilleurs joueurs du monde.",
    fact: "Score final : 4 victoires à 1.",
    question: "À quel jeu AlphaGo a-t-il battu un champion du monde ?",
    choices: ["Le go", "Les échecs", "Le poker"], answer: 0,
  },
  {
    id: "alphafold", kind: "exhibit", room: "numerique", tx: 36, ty: 4, year: "2020",
    title: "AlphaFold et la forme des protéines",
    summary: "AlphaFold 2 prédit la forme 3D d'une protéine à partir de sa séquence, avec une précision proche des mesures en laboratoire. Plus de 200 millions de structures sont ensuite publiées en accès libre.",
    fact: "Prix Nobel de chimie 2024 pour Demis Hassabis et John Jumper, partagé avec David Baker.",
    question: "Pourquoi connaître la forme d'une protéine est-il utile ?",
    choices: ["Pour la rendre plus lourde", "Pour comprendre son rôle et concevoir des médicaments", "Pour la colorier"], answer: 1,
  },
  { id: "futur-numerique", kind: "exhibit", future: true, room: "numerique", tx: 32, ty: 12, title: "Souvenir effacé" },
];

export const EXHIBITS = ITEMS.filter((item) => item.kind === "exhibit");

export function roomById(id) {
  return ROOMS.find((room) => room.id === id);
}

export function itemById(id) {
  return ITEMS.find((item) => item.id === id);
}

/** Salle contenant la tuile (tx, ty), ou null si c'est un mur ou une porte. */
export function roomAt(tx, ty) {
  return ROOMS.find((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) ?? null;
}

/** Prix en jetons, en un seul endroit pour pouvoir équilibrer le jeu facilement. */
export const ECONOMY = {
  start: 20,
  visit: 2,          // première ouverture d'une fiche
  quiz: 10,          // réservé au futur système de casino (les questions des œuvres ne sont plus affichées)
  reveal: 15,        // reconstituer un souvenir du futur
  roomJackpot: 30,   // salle complétée
  konami: 77,        // easter egg
  bets: [5, 10, 20], // mises possibles à la table Vrai ou Bluff
};
