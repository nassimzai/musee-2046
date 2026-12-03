# Musée 2046 — Faites vos jeux

Projet de l'équipe 9 (IUT de Bayonne et du Pays Basque) pour la **Nuit de l'Info 2026**.

**Démo en ligne : https://musee-2046-black.vercel.app/**

Le sujet national demande un **musée des réussites de l'Humanité entre 2006 et 2046**. Le nôtre se visite comme un petit jeu vidéo en vue de dessus. On peut aussi tout parcourir depuis un plan accessible, sans se déplacer. Fortuna, une croupière IA, transforme la visite en partie de casino avec de faux jetons (défi CGI « All in sur l'expérience utilisateur », voir [CASINO.md](CASINO.md)).

## Lancer le projet

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée (par défaut http://localhost:5173).

### L'IA Fortuna

Fortuna tourne **entièrement dans le navigateur** (`src/ai/profile.js` et `src/ai/fortuna.js`) : aucune clé, aucun coût, aucune donnée envoyée. Elle suit la visite, recommande un thème et un niveau, choisit les affirmations adaptées et pondère la Roue du temps, en affichant toujours ses raisons.

**Option non activée :** un modèle de langage (Claude) peut rédiger des affirmations et des souvenirs inédits. L'API étant payante, l'équipe ne l'utilise pas. Pour l'activer quand même, renseigner `VITE_FORTUNA_LLM=1` et `ANTHROPIC_API_KEY` dans `.env` (voir `.env.example`) ou dans les variables d'environnement Vercel. La clé n'est lue que par le code serveur (`server/fortuna.js`).

### Build et déploiement

```bash
npm run build     # génère dist/
npm run preview   # sert dist/ en local (sans la route IA)
```

Sur Vercel, importer le dépôt et ajouter `ANTHROPIC_API_KEY` dans les variables d'environnement. Le dossier `api/` devient automatiquement la fonction `/api/fortuna`.

## Organisation du code

| Dossier | Rôle |
|---|---|
| `src/data/` | Contenu du musée : salles, œuvres, affirmations de « Vrai ou Bluff », souvenirs du futur |
| `src/game/` | Monde Phaser : carte, déplacements, collisions, placement des sprites |
| `public/assets/` | Tuiles, sprites et éléments d'interface (Kenney, CC0), générés par `tools/build-assets.py` |
| `src/ui/` | Interface HTML accessible : écran titre, vitrine des œuvres, jeux, plan, barre du haut |
| `src/ai/` | Client IA et profil du visiteur (niveau, thème, probabilités de la roue) |
| `src/fx/` | Sons, jackpots, easter egg, préférences d'animation |
| `src/router.js` | Lien unique entre la carte et l'interface |
| `server/fortuna.js` | Appels au modèle (Claude), avec schémas JSON stricts |
| `api/fortuna.js` | Fonction serverless Vercel |

## Graphismes

Pixel art libre de droit : packs Kenney (CC0) recolorés dans la palette du musée, polices Pixelify Sans et Bricolage Grotesque (OFL). Détail des sources, licences et de la commande de régénération dans [CREDITS.md](CREDITS.md).

## Ajouter une œuvre

Ajouter un objet dans `ITEMS` (`src/data/museum.js`), avec une position libre dans la salle (`tx`, `ty`). Il apparaît automatiquement sur la carte et dans le plan.

## Accessibilité

- Tout le contenu est accessible depuis le **plan du musée**, sans se déplacer. C'est aussi le premier élément au clavier (lien d'évitement).
- Déplacements au clavier : flèches, ZQSD (AZERTY) ou WASD (QWERTY). Interaction avec E, Entrée ou Espace.
- Fenêtres `<dialog>` natives : focus piégé, fermeture avec Échap, retour du focus au jeu.
- Annonces pour lecteurs d'écran : changement de salle, gains de jetons, résultats.
- `prefers-reduced-motion` respecté : roue sans rotation, pas de pluie de jetons ni d'oscillation des repères.
- Sons coupés par défaut.
- Contrastes AA, focus visible, boutons d'au moins 36 px de haut (44 px pour les boutons principaux).
- Police pixel réservée aux titres et boutons : les textes longs sont en Bricolage Grotesque, plus lisible.
- Écran titre : le bouton « Plan du musée » y donne aussi accès à tout le contenu sans se déplacer ; le travelling de la caméra est désactivé si les animations sont réduites.
