# Crédits graphiques

Le logo (`public/brand/logo.webp`, repris pour le favicon) a été fourni par l'équipe.

Tous les autres visuels viennent de ressources libres de droit, ou sont dessinés par notre propre script (voir plus bas).

## Images : Kenney (CC0, domaine public)

Packs créés par Kenney Vleugels ([kenney.nl](https://kenney.nl)), sous licence [Creative Commons Zero](https://creativecommons.org/publicdomain/zero/1.0/) : utilisation libre, y compris commerciale, sans attribution obligatoire. On les crédite quand même.

| Pack | Utilisé pour | Source |
|---|---|---|
| Tiny Dungeon | Dessus des murs, visiteur, Fortuna, table de jeu | [kenney.nl/assets/tiny-dungeon](https://kenney.nl/assets/tiny-dungeon) |
| Pixel UI Pack | Cadres des fenêtres, boutons, tapis de jeu | [kenney.nl/assets/pixel-ui-pack](https://kenney.nl/assets/pixel-ui-pack) |
| Playing Cards Pack | Cartes face cachée et cartes révélées | [kenney.nl/assets/playing-cards-pack](https://kenney.nl/assets/playing-cards-pack) |
| Boardgame Pack | Jetons de casino (mises, portefeuille, pluie du jackpot) | [kenney.nl/assets/boardgame-pack](https://kenney.nl/assets/boardgame-pack) |
| 1-Bit Pack | Objets qui tournent dans la vitrine de chaque œuvre (cellule, comète, soleil, téléphone…) | [kenney.nl/assets/1-bit-pack](https://kenney.nl/assets/1-bit-pack) |

Les packs ont été téléchargés depuis les pages de Kenney sur [OpenGameArt](https://opengameart.org/users/kenney), avec le fichier `License.txt` de chacun.

Les couleurs ont été adaptées à la palette violette du logo (pierre lavande, boutons et dos de carte violets, objets en blanc lavande) par le script `tools/build-assets.py`, qui régénère `public/assets/`.

Ce même script dessine, pixel par pixel, tout le reste du musée : sols (marbre, parquet, moquette de casino, tapis rouge), murs peints avec leurs tableaux et appliques, vitrines sur socle, colonnes, bustes, bancs, cordons, banque d'accueil, sculpture du jeton, cimaises, machines à sous, plantes et Roue du temps. Ces images sont produites par notre code : elles suivent la licence du projet.

```bash
python tools/build-assets.py <dossier des packs Kenney décompressés>
```

## Polices (SIL Open Font License 1.1)

### Pixelify Sans

Créée par Stefie Justprince, distribuée par [Google Fonts](https://fonts.google.com/specimen/Pixelify+Sans) et installée via le paquet npm `@fontsource/pixelify-sans`. Elle sert aux titres, boutons et étiquettes.

### Bricolage Grotesque

Créée par Mathieu Triay ([Atelier Triay](https://github.com/ateliertriay/bricolage)), distribuée par [Google Fonts](https://fonts.google.com/specimen/Bricolage+Grotesque) et installée via `@fontsource-variable/bricolage-grotesque`. Elle sert au texte courant (fiches des œuvres, règles, explications) : une grotesque expressive, lisible en petit corps grâce à son axe de taille optique.

## Sons

Synthétisés dans le navigateur (Web Audio API), aucun fichier audio externe.
