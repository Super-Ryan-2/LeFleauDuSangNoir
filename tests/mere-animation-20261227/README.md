# Tests R6 de l’animation de la Mère des Cendres

Cette suite couvre l’intégration de la planche validée par Ryan : cinq frames 64 × 80 (`idle`, `walk`, `ashRain`, `groundSlam`, `dead`), bras intégrés, ancres de cœur par frame, déplacement réel mesuré et mains 3D logiquement conservées mais visuellement masquées.

## Périmètre et limites

- Les tests exécutent les vrais scripts du candidate avec THREE r128, mais des DOM, canvas, renderer et entrées factices. Les rendus PNG/SVG sont des extractions logicielles du RLE réel, **pas des captures navigateur ou WebGL**.
- La planche source attendue a pour SHA-256 `226e501fc52f5eed6be42cd9aa16d09a863f81b8e4cd8a8d087b97ae7d0be77e`. Le SVG source du repository incorpore ce PNG exact ; `run_countertests.py` peut l’en extraire automatiquement.
- Les contacts des bords sources sont divulgués dans le manifeste : doigts d’`ashRain` au bord haut, griffes du pied gauche de `groundSlam` au bord gauche et trois petites composantes isolées de un à deux pixels dans `ashRain`. Aucun pixel manquant n’est inventé.
- Aucun vrai navigateur automatisé, GPU, appareil physique, mesure de performance ou playtest humain n’est fourni par cette suite.

## Commandes

À exécuter depuis la racine du repository. `--baseline` doit désigner un snapshot du commit parent `0704541a7fc50f9199f11fc82832681a328e1ebe`.

```bash
python3 tests/r5/run_syntax.py \
  --candidate . \
  --report tests/mere-animation-20261227/reports/syntax.json

node tests/mere-animation-20261227/test_mere_animation.js \
  . tests/mere-animation-20261227/reports/animation-tests.json /chemin/vers/baseline

python3 tests/mere-animation-20261227/test_assets_and_render.py \
  --candidate . --baseline /chemin/vers/baseline \
  --source-board /chemin/vers/mere-poses-ciblees-assemblee.png \
  --report tests/mere-animation-20261227/reports/assets-and-render.json \
  --proof-dir /tmp/mere-r6-proof

# Régénération séparée des SVG et PNG de preuve, sans lanceur de tests :
python3 tests/mere-animation-20261227/test_assets_and_render.py \
  --candidate . --render-only \
  --source-board /chemin/vers/mere-poses-ciblees-assemblee.png \
  --proof-dir /tmp/mere-r6-proof

node tests/r5/test_runtime.js \
  . tests/mere-animation-20261227/reports/runtime-r5.json

node tests/boss-carcasse-20261227/test_dead_rotation.js \
  . tests/mere-animation-20261227/reports/dead-rotation.json

node tests/r5/test_hit_feedback.js \
  . tests/mere-animation-20261227/reports/feedback-tests.json

python3 tests/mere-animation-20261227/run_countertests.py \
  --candidate . --baseline /chemin/vers/baseline \
  --report tests/mere-animation-20261227/reports/countertests.json
```

Le mode contrôle lit les SVG sans les réécrire ; seule la commande `--render-only` régénère les SVG et les PNG de preuve.

Les rapports versionnés sont des copies portables : après exécution, seuls les chemins locaux sont remplacés par des repères relatifs, sans changer les résultats ni les compteurs. Les commandes ci-dessus régénèrent des rapports bruts avec les chemins propres à la machine utilisée.

Le test de feedback est volontairement lancé **sans baseline** : son mode avec baseline attend encore le hash du helper R5 et sa préservation stricte, qui ne peut pas s’appliquer à cette modification autorisée. Le test ciblé R6, lui, reçoit la baseline et vérifie séparément les mécaniques et les assets préservés.

## Contre-tests jetables

`run_countertests.py` exige d’abord un témoin candidate PASS : **69/69** contrôles ciblés avec baseline et le contrôle complet des assets. Il applique ensuite dix mutations dans des copies temporaires, jamais dans le candidate :

1. marche sans déplacement réel ;
2. ancre de cœur fixe au lieu d’être par frame ;
3. mapping de pluie supprimé ;
4. pose d’impact `groundSlam` supprimée ;
5. mains 3D rendues visibles ;
6. pixel de la frame `dead` modifié ;
7. pixel de la relique modifié ;
8. manifeste embarqué désynchronisé ;
9. PNG de preuve native modifié ;
10. nearest-neighbor désactivé.

Chaque mutation doit échouer sur le contrôle précis attendu. Le rapport distingue le témoin, les dix mutations et la vérification que les fichiers protégés du candidate sont restés inchangés. Les compteurs ne sont pas additionnés.

## Anciens harnais non arbitrés

Les tests statiques R3/R4/R5 imposent encore selon leur révision un helper seul modifié, un système inchangé, le manifeste `1.4.0`/R5 et l’ancien hash du helper. Ils sont **non applicables** à ce changement intentionnel et ne sont ni réécrits ni présentés comme des preuves R6. L’erreur de schéma historique de `tests/test-mere-assets.js` après 34 contrôles reste également non arbitrée. Aucun playtest humain n’est demandé tant que ces harnais n’ont pas été traités ou explicitement arbitrés.

`AGENTS.md` et plusieurs guides mentionnent encore 18 contrôles de fin de travail, alors que la checklist validée du skill en compte 19. Cette contradiction est signalée dans l’audit sans correction silencieuse des documents historiques.
