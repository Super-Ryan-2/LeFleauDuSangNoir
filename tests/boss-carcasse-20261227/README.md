# Contrôles du cadavre de la Mère des Cendres

Ces scripts couvrent uniquement la rotation world-space du cadavre de la mission 1. Le correctif explicite l’ordre Euler `YXZ` dans `mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ")`, afin que `deathYaw` n’incline plus le plan avec l’ordre `XYZ` par défaut.

Les pieds coupés des frames vivantes, l’animation idle et la refonte des déplacements et attaques sont hors périmètre. Aucun sprite, asset, palette, timing, dégât ou mécanique n’est modifié par ce correctif.

## Baseline et commandes

La baseline est un export du parent exact `77258e6be2fa47899ac7080597f3b2bb1c7cacd9`, placé hors du candidate. Node.js et Python 3 sont nécessaires. Depuis la racine du dépôt, adapter les chemins externes :

```bash
node tests/boss-carcasse-20261227/test_dead_rotation.js . tests/boss-carcasse-20261227/reports/dead-rotation.json
python3 tests/boss-carcasse-20261227/run_countertests.py --candidate . --baseline /chemin/baseline-77258e6 --work /chemin/jetable-carcasse --report tests/boss-carcasse-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/boss-carcasse-20261227/reports/syntax.json
node tests/r5/test_runtime.js . tests/boss-carcasse-20261227/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/boss-carcasse-20261227/reports/feedback-tests.json
```

Le dossier `--work` est strictement extérieur au candidate et à la baseline. Il est supprimé puis recréé. Les mutations ne sont jamais injectées dans le build.

Après recalcul de `SHA256SUMS.txt` pour les fichiers modifiés et tous les nouveaux fichiers, sans auto-référence et en préservant les entrées absentes de l’export partiel, exécuter :

```bash
python3 tests/boss-carcasse-20261227/test_preservation.py --baseline /chemin/baseline-77258e6 --candidate . --report /chemin/hors-candidate/preservation-tests.json
```

Le rapport de preservation est volontairement écrit hors du candidate. Cela évite qu’un rapport contenant les empreintes du dépôt devienne lui-même un fichier non listé ou une auto-référence SHA.

## Résultats sur la candidate

- `test_dead_rotation.js` : **65/65** en `PASS_SOFTWARE_ONLY`. Le test exécute le vrai `createMission1System` et `updateVisuals` avec le vrai `three.r128.min.js`, sur huit yaw. Il vérifie l’ordre `YXZ`, la normale verticale, les quatre coins à `y=0.08`, le centre opaque aligné sur le boss, les valeurs finies, la frame `dead`, la persistance et le retour à l’état vivant.
- Sur la baseline ancienne, le même test obtient **45/65**, donc **20 échecs**. Les anciens coins atteignent `y=-1.92` et `y=2.08` au lieu de `0.08`.
- `run_countertests.py` : témoin candidate PASS, baseline détectée et **4/4 mutations détectées** : ancien `XYZ`, cadavre vertical, cadavre surélevé de `0.25` et offset opaque supprimé.
- Syntaxe des 12 scripts classiques : **12/12**.
- Runtime Node avec THREE et canvas factices : **338/338** en `PASS_SOFTWARE_ONLY`.
- Feedback logiciel : **84/84** en `PASS_SOFTWARE_ONLY`, sans baseline. La préservation exacte est couverte séparément, pas par les comparaisons historiques optionnelles de ce script.
- `test_preservation.py` : **26/26** en `PASS_SOFTWARE_ONLY`. Il compare toute l’arborescence à la baseline, limite le diff aux fichiers autorisés, vérifie la seule ligne runtime, le HTML exact, les 12 scripts, les couleurs, le manifeste documenté et embarqué, les 33 frames, les 100 couleurs, le Sang Noir `#000000` et les empreintes SHA-256.

Ces compteurs mesurent des périmètres différents et ne s’additionnent pas.

## Limites

Les frames `idle` et `windup` ont chacune 17 pixels opaques sur leur dernière ligne native `y=79`. Ce constat explique les pieds coupés, mais leur correction nécessite un arbitrage DA et n’est pas masquée par un offset dans ce commit.

Le `test_assets.py` R5 n’est pas présenté comme rejoué sur ce correctif : ses assertions « dialogues/runtime inchangés » ne correspondent plus au parent éditorial. Le harnais historique `tests/test-mere-assets.js` est absent de l’export et du HEAD ; son échec de schéma connu à `tests/test-mere-assets.js:172:66` après 34 contrôles demeure une dette d’outillage, pas une régression confirmée du jeu.

Aucun résultat ici ne prouve WebGL, un vrai navigateur, le rendu GPU, le JavaScript effectivement servi par Pages, les performances, le feedback perceptible ou l’acceptation artistique.
