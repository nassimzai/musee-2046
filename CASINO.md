# Guide jury : défi CGI « All in sur l'expérience utilisateur »

Brouillon du guide à envoyer au jury (sections a à e de l'énoncé). À compléter au fil de la nuit.

## a) Où se trouve la fonctionnalité et comment l'utiliser

La mécanique casino **est** la visite du musée (sujet national), et non une page à part.

1. Ouvrir le site et entrer dans le musée depuis l'écran titre. Fortuna, la croupière IA, accueille le visiteur et explique les règles.
2. Se déplacer dans le musée (flèches ou ZQSD), ou ouvrir le **plan du musée** pour tout atteindre sans se déplacer.
3. S'approcher d'une vitrine et appuyer sur E : l'objet de l'œuvre tourne sur lui-même et sa fiche s'affiche. Chaque première découverte rapporte des **jetons de mémoire** (fictifs).
4. Miser ces jetons pour **retourner les cartes face cachée** : les souvenirs du futur effacés.
5. Dans la **Salle des Hasards heureux** : jouer à **Vrai ou Bluff** contre Fortuna, ou lancer la **Roue du temps**.
6. Compléter une salle déclenche son **jackpot**. Compléter les quatre déclenche le **grand jackpot**.

## b) Mécaniques casino retenues et valeur pour l'utilisateur

| Mécanique | Détournement | Valeur |
|---|---|---|
| Jetons | Gagnés en découvrant les œuvres, jamais achetés | Récompensent la curiosité |
| Cartes retournées | Souvenirs du futur à reconstituer | Font découvrir le contenu et le récit du sujet national (« vos souvenirs s'effacent ») |
| Bluff | Fortuna affirme un fait, vrai ou faux | Apprendre l'histoire récente et exercer son esprit critique face à une IA |
| Roulette | Roue du temps pondérée | Visite guidée vers ce qu'on n'a pas encore vu |
| Jackpot | Récompense de salle complétée | Motive à finir la visite |

Le message de fond est un **casino honnête**. Les probabilités sont toujours affichées. L'espérance de gain de Vrai ou Bluff est nulle, et l'interface explique qu'elle est négative dans un vrai casino. Fortuna refuse de prêter des jetons pour rejouer : le savoir rapporte plus que le hasard.

## c) Comment l'IA intervient

Fortuna est un **moteur adaptatif qui tourne entièrement dans le navigateur** (`src/ai/profile.js`, `src/ai/fortuna.js`). Il apprend de la visite et prend trois décisions :

1. **Quel thème vous proposer à « Vrai ou Bluff ».** Chaque salle reçoit un score qui mélange ce qu'il reste à y découvrir (60 %) et le taux d'erreur du visiteur sur ce thème (40 %). Fortuna propose le thème au score le plus haut : là où vous avez le plus à apprendre.
2. **À quel niveau.** Le taux de bonnes réponses aux mains de bluff fixe le niveau : facile, moyen ou difficile. Il est calculé par thème dès qu'il y a 3 réponses, sinon sur l'ensemble de la visite. Fortuna choisit ensuite, parmi 24 affirmations vérifiées par l'équipe et notées de 1 à 3, celle dont la difficulté colle le mieux, sans jamais resservir une affirmation déjà jouée.
3. **Où vous envoyer avec la Roue du temps.** Chaque salle pèse 1 + ses œuvres non vues, ×2 si vous n'y êtes jamais entré.

Ce qui la rend utile, et pas décorative :
- **Elle explique toujours ses choix.** La table de bluff affiche « Fortuna vous propose : thème, niveau » avec ses raisons (« 0 œuvre vue sur 4 », « 33 % de réussite sur ce thème »). La roue affiche, pour chaque salle, sa probabilité et pourquoi.
- **Elle respecte la vie privée.** Le profil reste dans le navigateur (localStorage). Aucune donnée n'est envoyée, il n'y a ni compte ni traceur.
- **Le hasard est tiré par le code, pas par l'IA.** Le code décide si l'affirmation est vraie ou fausse avant que Fortuna ne choisisse laquelle montrer : la probabilité de 1 sur 2 annoncée est garantie.
- **Gratuite et instantanée.** Elle marche hors ligne et sur des machines modestes.

Extension prévue mais non activée : un modèle de langage (Claude, route serveur `server/fortuna.js`, réponses JSON strictes) pour rédiger des affirmations et des souvenirs inédits. Le code est prêt, mais l'API est payante et nous avons choisi de ne pas l'utiliser.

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
