# Tests du monde et de la simulation de mission 2

## État du périmètre

Cette suite couvre le noyau de progression, les dix zones, les collisions et les parcours simulés, les ennemis et le Chœur Écorché. À ce stade, aucun runtime Three.js n'est intégré : ces résultats ne rendent pas la mission jouable et ne valident ni le rendu, ni l'audio, ni la campagne unifiée.

## Commandes

Depuis la racine du dépôt :

```bash
node tests/mission-2-full-20261229/test_logic.js
node tests/mission-2-full-20261229/countertests.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

Les anciens points d'entrée `tests/mission-2-20261229/test_core.js` et `countertests.js` sont conservés comme compatibilité et appellent cette suite. Ils ne mesurent pas un périmètre supplémentaire.

## Résultats sur le candidat local

- `reports/logic-tests.json` : PASS, 37 tests sur 37 et 1 569 vérifications. Les tests couvrent les dialogues exacts, le relais de mission 1, les sauvegardes strictes et la migration v1, l'inventaire des reliques, le dash analogique de 7 m, le double saut canonique à 5,8 m/s, les dix zones, les rampes, les gaps, les interactions, les ennemis, les minuteurs et le boss.
- `reports/countertests.json` : PASS, 14 mutants détectés sur 14. Les mutants portent notamment sur le double saut, la géométrie finale, le bond du Traqueur et sa borne de 0,8 s, l'interruption du Choriste pendant 3 s, les résonateurs pendant 8 s puis 2,5 s et les bornes exactes des minuteurs.
- `reports/syntax.json` : PASS, 8/8 fichiers de cette suite et des modules de mission 2, 12/12 scripts de mission 1, ordre des scripts mission 1 préservé.
- `reports/sha256sums.json` : vérification des empreintes locales, sans auto-référence ni rapport généré dans `SHA256SUMS.txt`. Les fichiers absents de la copie locale sont listés et ne sont pas déclarés vérifiés.

Les compteurs mesurent des périmètres différents et ne sont pas additifs. Les mutants sont des méta-contrôles des tests, pas des tests supplémentaires du jeu. Les contre-tests créent des copies temporaires, n'écrivent aucun mutant dans le candidat et suppriment ces copies après exécution.

## Limites

Les parcours sont exécutés sous Node avec le vrai déplacement et les vraies collisions du noyau, mais sans navigateur. Aucun WebGL, DOM réel, Web Audio réel, périphérique physique, temps de chargement, FPS, frame time, mesure mémoire, écoute ou playtest humain n'est validé. Les placements, la gravité, les plateformes, la boucle de boss et les checkpoints restent des choix de travail réversibles à évaluer en jeu.
