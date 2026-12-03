# Guide jury : défi CGI « All in sur l'expérience utilisateur »

Brouillon du guide à envoyer au jury (sections a à e de l'énoncé). À compléter au fil de la nuit.

## a) Où se trouve la fonctionnalité et comment l'utiliser

La mécanique casino **est** la visite du musée (sujet national), et non une page à part.

1. Ouvrir le site. Fortuna, la croupière IA, accueille le visiteur et explique les règles.
2. Se déplacer dans le musée (flèches ou ZQSD), ou ouvrir le **plan du musée** pour tout atteindre sans se déplacer.
3. Lire les œuvres et répondre à leurs questions pour gagner des **jetons de mémoire** (fictifs).
4. Miser ces jetons pour **retourner les cartes face cachée** : les souvenirs du futur effacés.
5. Dans la **Salle des Hasards heureux** : jouer à **Vrai ou Bluff** contre Fortuna, ou lancer la **Roue du temps**.
6. Compléter une salle déclenche son **jackpot**. Compléter les quatre déclenche le **grand jackpot**.

## b) Mécaniques casino retenues et valeur pour l'utilisateur

| Mécanique | Détournement | Valeur |
|---|---|---|
| Jetons | Gagnés en lisant et en répondant, jamais achetés | Récompensent l'apprentissage |
| Cartes retournées | Souvenirs du futur à reconstituer | Font découvrir le contenu et le récit du sujet national (« vos souvenirs s'effacent ») |
| Bluff | Fortuna affirme un fait, vrai ou faux | Apprendre l'histoire récente et exercer son esprit critique face à une IA |
| Roulette | Roue du temps pondérée | Visite guidée vers ce qu'on n'a pas encore vu |
| Jackpot | Récompense de salle complétée | Motive à finir la visite |

Le message de fond est un **casino honnête**. Les probabilités sont toujours affichées. L'espérance de gain de Vrai ou Bluff est nulle, et l'interface explique qu'elle est négative dans un vrai casino. Fortuna refuse de prêter des jetons pour rejouer : le savoir rapporte plus que le hasard.

## c) Comment l'IA intervient

L'IA combine deux parties.

**Un algorithme local** (`src/ai/profile.js`) calcule le profil anonyme du visiteur :
- son taux de réussite, qui fixe le niveau (facile, moyen ou difficile) ;
- les salles les moins explorées, qui fixent le thème proposé ;
- les poids de la Roue du temps.

**Un modèle de langage**, Claude d'Anthropic, est appelé par la route serveur `server/fortuna.js`, avec des réponses au format JSON strict (structured outputs). Il :
- rédige les affirmations de Vrai ou Bluff, adaptées au niveau, au thème et aux sujets déjà joués ;
- imagine les souvenirs du futur (2027–2046), ancrés dans les découvertes réelles de la salle et toujours présentés comme de la fiction.

Choix de conception :
- **Le hasard est tiré par le code, pas par l'IA.** Le code décide si l'affirmation est vraie ou fausse avant d'appeler le modèle : la probabilité de 1 sur 2 annoncée est donc garantie.
- **La clé API reste côté serveur** (variable d'environnement).
- **Mode dégradé :** si l'IA est indisponible (pas de clé, réseau, refus), le client bascule sur des règles locales et des contenus rédigés par l'équipe. Le statut est visible en haut à droite (« IA : Fortuna en ligne » ou « IA : règles locales »).

## d) Références casino supplémentaires (bonus)

- [x] Page 404 thématisée : « Mise perdue », trois cartes dont celle du milieu est vide (`public/404.html`)
- [x] Easter egg : code Konami (↑ ↑ ↓ ↓ ← → ← → B A) qui déclenche un « 777 » à +77 jetons
- [x] Vrais jetons et vraies cartes de casino en pixel art : mises de 5, 10 et 20 jetons, portefeuille, souvenirs face cachée au dos or, pluie de jetons du jackpot (packs Kenney CC0, voir [CREDITS.md](CREDITS.md))
- [x] Cadres de fenêtres façon tapis et boutons de borne d'arcade, police pixel Pixelify Sans
- [x] Sons de casino (pièce, gain, perte, jackpot), synthétisés et coupés par défaut
- [x] Mode aléatoire : la Roue du temps choisit la prochaine visite
- [x] Pluie de jetons au jackpot (désactivée si les animations sont réduites)
- [x] Favicon en jeton de casino, tapis de jeu vert dans la Salle des Hasards heureux
- [ ] …

## e) Lancer le projet

Voir le [README](README.md) : `npm install` puis `npm run dev`. Démo en ligne : **https://musee-2046-black.vercel.app/** · Code : https://github.com/nassimzai/musee-2046
