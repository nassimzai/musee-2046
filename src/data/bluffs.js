/**
 * Affirmations de secours pour la table « Vrai ou Bluff », utilisées quand l'IA est injoignable.
 * Chaque thème a autant de vraies que de fausses affirmations, pour que le tirage reste équitable.
 */
export const LOCAL_BLUFFS = [
  // Santé & Vivant
  { theme: "santé et vivant", isTrue: true, statement: "En 2020, Emmanuelle Charpentier et Jennifer Doudna ont reçu le prix Nobel de chimie pour les « ciseaux génétiques » CRISPR-Cas9.", explanation: "Vrai : c'est la première fois qu'un Nobel scientifique est partagé par deux femmes seules." },
  { theme: "santé et vivant", isTrue: false, statement: "Le premier vaccin à ARN messager contre le Covid-19 a été autorisé en 2015.", explanation: "Bluff : le Covid-19 est apparu fin 2019, et les premiers vaccins à ARN messager ont été autorisés en décembre 2020." },
  { theme: "santé et vivant", isTrue: true, statement: "Les cellules iPS permettent de transformer une cellule de peau adulte en cellule souche capable de devenir presque n'importe quel tissu.", explanation: "Vrai : c'est la découverte de Shinya Yamanaka en 2006, récompensée par le Nobel de médecine 2012." },
  { theme: "santé et vivant", isTrue: false, statement: "Shinya Yamanaka a obtenu les premières cellules iPS en greffant des cellules de grenouille sur des souris.", explanation: "Bluff : il a reprogrammé des cellules de souris en activant quatre gènes. Les grenouilles, ce sont les travaux de John Gurdon dans les années 1960." },

  // Espace
  { theme: "espace", isTrue: true, statement: "En 2014, le robot Philae est devenu le premier engin à se poser sur une comète.", explanation: "Vrai : il s'est posé sur la comète 67P après dix ans de voyage à bord de la sonde Rosetta." },
  { theme: "espace", isTrue: false, statement: "La première image d'un trou noir, publiée en 2019, a été prise par un télescope géant installé sur la Lune.", explanation: "Bluff : elle vient de l'Event Horizon Telescope, un réseau de radiotélescopes répartis sur Terre." },
  { theme: "espace", isTrue: true, statement: "Les ondes gravitationnelles, prédites par Einstein, ont été détectées pour la première fois en 2015.", explanation: "Vrai : par les détecteurs LIGO, le 14 septembre 2015. Nobel de physique 2017." },
  { theme: "espace", isTrue: false, statement: "Le télescope spatial James Webb observe surtout l'Univers en lumière ultraviolette.", explanation: "Bluff : il observe en infrarouge, ce qui lui permet de voir les galaxies les plus lointaines et de traverser les nuages de poussière." },

  // Climat & Énergie
  { theme: "climat et énergie", isTrue: true, statement: "L'Accord de Paris, adopté en 2015 lors de la COP21, vise à limiter le réchauffement bien en dessous de 2 °C.", explanation: "Vrai : avec l'objectif de poursuivre les efforts pour rester à 1,5 °C." },
  { theme: "climat et énergie", isTrue: false, statement: "En 2022, une centrale à fusion nucléaire a commencé à alimenter des foyers en électricité aux États-Unis.", explanation: "Bluff : en 2022, la fusion a produit plus d'énergie que celle reçue par la cible lors d'une expérience. Aucune centrale à fusion ne produit encore d'électricité." },
  { theme: "climat et énergie", isTrue: true, statement: "Entre 2010 et 2020, le coût de l'électricité des grandes centrales solaires a baissé de plus de 80 %.", explanation: "Vrai : environ 85 % selon l'IRENA." },
  { theme: "climat et énergie", isTrue: false, statement: "Le trou de la couche d'ozone ne cesse de s'agrandir depuis le protocole de Montréal.", explanation: "Bluff : grâce à l'interdiction des CFC (1987), la couche d'ozone se reconstitue. L'ONU prévoit un retour au niveau de 1980 vers 2066 au-dessus de l'Antarctique." },

  // Numérique & IA
  { theme: "numérique et IA", isTrue: true, statement: "En 2016, le programme AlphaGo a battu le champion Lee Sedol au jeu de go, 4 parties à 1.", explanation: "Vrai : une victoire que beaucoup d'experts n'attendaient pas avant une dizaine d'années." },
  { theme: "numérique et IA", isTrue: false, statement: "Le World Wide Web a été inventé en 2009.", explanation: "Bluff : Tim Berners-Lee l'a proposé au CERN en 1989." },
  { theme: "numérique et IA", isTrue: true, statement: "Les créateurs d'AlphaFold, qui prédit la forme des protéines, ont reçu le prix Nobel de chimie 2024.", explanation: "Vrai : Demis Hassabis et John Jumper, prix partagé avec David Baker." },
  { theme: "numérique et IA", isTrue: false, statement: "Le smartphone tactile présenté en 2007 qui a lancé la vague des écrans tactiles avait un clavier physique coulissant.", explanation: "Bluff : il misait justement tout sur l'écran tactile multipoint, sans clavier physique." },
];
