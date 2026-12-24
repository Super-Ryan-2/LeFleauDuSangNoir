# Audit technique de la mission 1, candidate `37511de4`

## Périmètre et commits

Six demandes de Ryan du 24 décembre 2026 : sol devant `#mill-door`, note remplaçant `#mill-hide` et vannes texturées, arène plus haute et frappe des deux mains, cadavre au sol et `#heart-relic` colorée, bouton F3 Appliquer, fondu après le rite sans sortie ni mini-tutoriel.

Baseline documentaire : `1d74805d6a54f58a5711e27b5423c8e0efcdcbbc`. Candidate runtime : `37511de4d6a9c2a6d3495613852e628c8b235b26`.

- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.

Le lot documentaire est séparé et ne contient pas le SHA de son propre commit. Les statistiques GitHub ci-dessus sont autoritaires ; les diffs locaux utilisent un autre algorithme.

## Constats, causes et actions

| Demande | Constat et cause confirmée par le code | Action dans la candidate |
| --- | --- | --- |
| Sol | Deux plans se chevauchaient sur 6,12 m² à `y=-0,02`, avec risque de z-fighting devant `#mill-door`. | Trois segments, union 105,48 m², recouvrement 0, précision 0,001 m ; second segment 22,2 m et bande `x=[6 ; 6,2]`. |
| Note et vannes | `#mill-hide` imposait une cachette et les vannes étaient blanches. | `#mill-puzzle-note` facultative avec œil, main, cœur et réinitialisation ; erreur sans poursuite ni dégât ; trois matières texturées et symboles colorés. `#house1-hide` reste. |
| Arène et frappe | La hauteur de 4,2 m plaçait la tête dans le plafond ; `embrace` ne produisait pas la frappe demandée. | `interiorHeight: 7`, boss vivant 4 × 5 m inchangé ; `groundSlam`, deux mains et télégraphes, 25 dégâts même en saut, pose 0,22 s, rayon 0,88 m. |
| Mort et relique | L’ancien billboard restait vertical à `height/2`, disparaissait après 2,5 s et gardait temporairement le halo. | Frame `dead` horizontale persistante à `y=0.08`, sans double rotation, halo masqué. Relique séparée `digitizedRelic`, 17 × 27, 222 pixels opaques, sept couleurs, ancrages `[34,31]` et `[8,10]`. |
| F3 Appliquer | Le rafraîchissement réécrivait le champ depuis `playerHealth` dès la perte de focus ; le clic lisait alors la valeur réinitialisée. | `devHealthDraft` survit au focus/rafraîchissement ; Appliquer et Entrée appellent `setDevHealth`, borné à `mission.getMaxHp()`. Vide/invalide sans effet, 0 PV tue, HTML `max="125"`. |
| Rite | La candidate précédente enchaînait sur une sortie et un tutoriel. | Récompense puis fondu 2,4 s, noir 0,8 s et retour au menu. Zone `exit`, `exit-path`/`exit-finish` et tutoriel supprimés ; neuf objectifs requis au lieu de onze ; dash et 125 PV conservés. Retour au menu = choix d’implémentation. |

## Régression détectée et corrigée

`resetRiteFade()` utilisait temporairement `blackout.style.opacity = "0"`, ce qui rendait aussi transparents les noirs de mort et de prologue. Le contre-test `normal-blackout-transparent` détecte ce défaut. La version courante réinitialise le style inline avec `blackout.style.opacity = ""`. Le rapport `stage4-blackout-opacity-regression.json` conserve la reproduction, le correctif et le rejeu.

## Preuves logicielles

Runtime feedback **26/26**, menu feedback **24/24** avec 107 rendus factices, supplément final **91/91** avec 44 rendus factices, ces deux derniers avec `finalMode: "playing"`. Assets Mère/relique **43/43**, préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests boss **20/20 + 3/3**, moulin **16/16 + 3/3**, finaux **10/10 + 5/5**. Invariants documentaires **95**, catégorie séparée. Tous ces compteurs sont distincts et non additifs.

Commandes principales rejouées : `node tests/test-feedback-runtime.js`, `node tests/test-feedback-menu.js`, `node tests/test-final-runtime-supplement.js`, `node tests/test-mere-assets.js`, `node tests/audit-candidate-preservation.js`, `node tests/test-final-continuity.js`, `node tests/test-final-paths.js`, `node tests/test-mill-interactions.js`, `node tests/test-mill-paths.js`, `node tests/inspect_mill_scene.js`, puis `python3 tests/run_boss_countertests.py`, `python3 tests/run_mill_countertests.py` et `python3 tests/run_final_countertests.py`. Les rapports `stage4-*` sont les preuves de ce candidat ; les anciens rapports homonymes ne sont pas réutilisés.

Vérification locale du diff : six fichiers runtime changent entre `1d74805` et `37511de4`, guide exclu. Les ensembles de littéraux hexadécimaux comptent 445 couleurs uniques avant et après, sans couleur unique ajoutée ou supprimée. Les occurrences peuvent être déplacées ou réutilisées. Le manifeste documenté hors `mission1Candidate` est égal au `DA_MANIFEST` embarqué ; les deux nouvelles clés d’assets embarquées sont `mission1-boss-hand-charred` et `mission1-heart-relic`.

Ces catégories sont distinctes et non additives. Les rendus factices ne sont pas des captures GPU.

## Contrôles bloqués et Pages

Aucun vrai navigateur, WebGL interactif, console réelle, capture GPU, écoute réelle ou mesure de performance n’est disponible. Les contrôles 7, 8, 9, 12 et 13 du journal final restent bloqués. Les simulations ne valident ni le rendu, ni le confort, ni l’acceptation artistique.

Pages avant ce lot documentaire : `PASS_PARTIAL`. Cinq textes intégraux exacts et préfixe `pixel-font.css` de 32 768 octets exact. HTML seulement extrait, zéro JavaScript comparé ou tenté, suite CSS et assets non tous comparés, `runtimeDeploymentProven: false`. La troncature `open_url` à 32 768 octets puis marqueur de 25 octets est un incident d’outillage, pas un défaut du jeu confirmé. Le message « Error creating WebGL context » dans le texte extrait est un signal environnemental non reproduit, pas un bug confirmé.

## Reste à tester par Ryan

Faire **Ctrl+F5** sur la candidate puis limiter le test aux six points du guide. Recueillir le rendu du sol, la lisibilité de la note et des vannes, la hauteur et la frappe de la Mère, le cadavre et la relique, le bouton F3, le fondu et la continuité perçue. Ne pas étendre au village/refuge, à une sortie, à un mini-tutoriel ou à toute la mission.