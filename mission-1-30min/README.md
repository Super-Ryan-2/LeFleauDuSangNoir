# Mission 1 : sources techniques

## Statut et lancement

M1 est IMPLÉMENTÉE dans la campagne unifiée avec des choix PROVISOIRES documentés dans `docs/GDD.md`. Utiliser uniquement `../LeFleauDuSangNoir.html`. Ne pas recréer l’ancien alias autonome. Le canon, les dialogues, les valeurs d’équilibrage et les validations restantes sont dans le GDD, pas dans ce guide.

## Fichiers

- `css/pixel-font.css` et `css/menu-prologue-style.css` : polices, menus, HUD et styles communs.
- `js/three.r128.min.js` : Three.js r128, avec `THREE-LICENSE.txt`.
- `js/standalone-helpers.js` : constantes, manifestes DA, textures, frames et fabriquants partagés.
- `js/prologue-frames.js` : rasters du prologue.
- `js/standalone-app-prefix.js` : socle applicatif et rendu commun.
- `js/audio-system.js` : chargement des SFX Base64, spatialisation et replis procéduraux.
- `js/rodeur-system.js`, `arrival-system.js`, `village-interactions.js` : ennemis, PNJ et interactions du village.
- `js/prologue-draw.js` : dessin du prologue.
- `js/mission-1-content.js` : zones, cibles, dialogues de prototype et constantes M1.
- `js/mission-1-system.js` : monde, collisions, combat, boss, progression et API M1.
- `js/menu-prologue-init.js` : menus et initialisation, chargés après les scripts M2.

## Ordre de chargement

Dans le HTML racine, les 12 scripts M1 conservent leur ordre relatif : Three.js, helpers, frames, app-prefix, audio, Rôdeurs, arrivées, interactions, prologue-draw, contenu M1, système M1, puis menu-init. Les huit scripts M2 sont insérés entre système M1 et menu-init. Ne pas modifier cet ordre sans analyser toutes les dépendances.

## Modifier

1. Lire le GDD intégral et les sections M1 concernées. Toute information absente ou tout point ouvert retourne à Ryan.
2. Inspecter le fichier réel et ses appelants. Préserver les 33 frames, les palettes, le Sang Noir `#000000`, les dialogues, les cinq Rôdeurs principaux de 45 PV, les deux invocations et la Mère de 450 PV.
3. Conserver le retour à pied après le boss, `embrace` et `groundSlam`, la poursuite, `mill-hide`, la note facultative, les murmurs et la réflexion finale. Ne pas réintroduire la clef de chapelle, `#exit-path` ou l’ancien tutoriel de sortie.
4. Pour la DA, appliquer GDD IV.1 et IV.2. Pour l’audio, appliquer GDD IV.4 et le guide SFX. Ne pas modifier les assets gelés.
5. Exécuter GDD IV.5, régénérer `SHA256SUMS.txt` seulement si Ryan l’a explicitement autorisé, puis vérifier le vrai navigateur séparément. L’ancien dossier `tests/` est supprimé et ses commandes ne sont plus disponibles.
