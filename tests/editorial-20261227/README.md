# Contrôles éditoriaux du 27 décembre 2026

Ces scripts couvrent le correctif groupé après R5 : `door-man` devient exactement « Nous attendions le chevalier du roi. », la bible et l’audit sont synchronisés, et sept coquilles de la candidate sont corrigées. La cachette `house1-hide`, l’indice `house2-table`, le prototype Mael, le prologue, l’affichage initial `PROGRESSION 0/11`, les assets et les mécaniques sont conservés.

## Baseline et commandes

La baseline est un export du parent exact `d83cf3fcbcfba6fd8e335ba5f230f6a5102865fd`, placé hors du candidate dans `baseline-d83cf3`. Depuis la racine du dépôt :

```bash
python3 tests/editorial-20261227/test_editorial.py --baseline /chemin/baseline-d83cf3 --candidate . --report tests/editorial-20261227/reports/editorial-tests.json
python3 tests/editorial-20261227/run_countertests.py --baseline /chemin/baseline-d83cf3 --candidate . --work /chemin/jetable-editorial --report tests/editorial-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/editorial-20261227/reports/syntax.json
node tests/r5/test_runtime.js . tests/editorial-20261227/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/editorial-20261227/reports/feedback-tests.json
```

Le dossier `--work` est obligatoirement hors du candidate. Il est supprimé puis recréé ; les mutations ne sont jamais injectées dans le build.

## Résultats sur la candidate

- `test_editorial.py` : **47/47** en `PASS_SOFTWARE_ONLY`. Chaque fichier runtime modifié est réversible exactement aux remplacements arbitrés ; tout autre changement de dialogue, de cachette, de Mael, de progression, de helper ou de canon fait échouer le contrôle.
- `run_countertests.py` : témoin candidate PASS et **8/8 mutations détectées** : ancienne réplique, coquille, cachette, Mael, progression, dialogue non arbitré, ancien canon et helper.
- Syntaxe des 12 scripts classiques : **12/12**.
- Runtime Node avec THREE et canvas factices : **338/338** en `PASS_SOFTWARE_ONLY`.
- Feedback logiciel : **84/84** en `PASS_SOFTWARE_ONLY`. La commande ne passe volontairement pas de baseline au script R5 ; ses comparaisons historiques de fichiers ne sont donc pas comptées. La préservation exacte est couverte par les 47 contrôles éditoriaux.

Ces compteurs mesurent des périmètres différents et ne s’additionnent pas.

## Limites

Le `test_assets.py` R5 n’est pas présenté comme rejoué : ses assertions « dialogues inchangés » et « runtime inchangé » ne correspondent plus à ce correctif arbitré. Le helper R5 et le manifeste sont strictement inchangés, avec empreinte vérifiée par le contrôle éditorial.

Aucun de ces résultats ne prouve WebGL, un vrai navigateur, la lisibilité humaine, le déploiement Pages ou les performances. Le harnais historique `tests/test-mere-assets.js` n’est ni inclus ni modifié ; son échec de schéma connu demeure.
