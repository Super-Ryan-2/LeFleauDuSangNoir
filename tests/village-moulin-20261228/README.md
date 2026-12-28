# Tests village, témoin et chemin du moulin

Suite créée pour la demande de Ryan du 28 décembre 2026 : retirer les Rôdeurs des maisons et de la rue, en placer trois sur le chemin du moulin, conserver les deux de l’extérieur, intégrer la scène de la témoin et synchroniser les animations procédurales avec le déplacement réel.

La baseline de comparaison est [`5681bbc18d757916dc26905c0ea8129620b222a7`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/5681bbc18d757916dc26905c0ea8129620b222a7). Les anciens rapports R3/R4/R5 et le harnais `tests/test-mere-assets.js` ne sont ni modifiés ni présentés comme rejoués.

## Commandes

Depuis la racine de la candidate :

```bash
python3 tests/r5/run_syntax.py --candidate "$PWD" --report tests/village-moulin-20261228/reports/syntax.json
node tests/village-moulin-20261228/test_village_moulin.js
python3 tests/village-moulin-20261228/countertests.py
LEFLEAU_SOUND_REPORT="$PWD/tests/village-moulin-20261228/reports/sound-design.json" node tests/sound-design-20261228/test_sound_design.js
node tests/pnj-fuyard-20261227/test_door_entry.js "$PWD" "$PWD/tests/village-moulin-20261228/reports/door-entry.json"
python3 tests/village-moulin-20261228/preservation.py --before /chemin/vers/la/baseline-5681bbc --after "$PWD" --report tests/village-moulin-20261228/reports/preservation.json
```

Remplacer `/chemin/vers/la/baseline-5681bbc` par une copie locale du commit parent. Les mutants sont copiés dans un dossier temporaire et supprimés après le contrôle. L’option `--keep /chemin/vers/copies` de `countertests.py` permet de les conserver pour inspection.

## Résultats et périmètres

- [Syntaxe](reports/syntax.json) : **12/12** scripts dans leur ordre déclaré.
- [Suite ciblée](reports/village-moulin.json) : **45/45** contrôles en `PASS_SOFTWARE_ONLY`. Elle couvre la distribution, les positions, les 45 PV des cinq rencontres principales, les deux invocations, les 450 PV du boss, le tutoriel sans kill, la timeline et les textes de la témoin, le claquement, la pause, le changement de zone, le reset, le corps sans prompt, la marche extérieure et intérieure, la respiration et les invariants d’intégration.
- [Contre-tests](reports/countertests.json) : **9/9 mutants détectés** par le contrôle attendu, avec témoin candidat **45/45** compté séparément. Les injections couvrent l’ancienne distribution, le murmure, les deux maillons du claquement, la marche par le temps, la distance intérieure supprimée, le reset du corps, le tutoriel sans garde-fou et la pause ignorée.
- [Sound design](reports/sound-design.json) : **97/97**, suite distincte rejouée sur la candidate.
- [Entrée des fuyards](reports/door-entry.json) : **28/28**, suite distincte rejouée sur la candidate. Le rapport historique `tests/pnj-fuyard-20261227/reports/door-entry.json` reste identique à la baseline.
- [Préservation](reports/preservation.json) : fichiers communs et assets comparés octet par octet, **52 blocs de cibles** comparés, quatre blocs souris/dialogue identiques, pages dynamiques comparées, couleurs uniques avant/après et ordre des 12 scripts.

Ces compteurs ne sont pas additionnés. Un contrôle de préservation ne mesure pas le même périmètre qu’un test de timeline ou qu’un mutant.

## Limites

Les tests utilisent Node, THREE r128, le vrai `buildEnvironment` et des canvas ou gestionnaires audio factices. Ils ne prouvent ni navigateur réel, ni WebGL, ni occlusion ou rendu perçu, ni console réelle, ni performances, ni écoute réelle, ni appareil tactile physique, ni playtest humain. La comparaison des fichiers ne valide pas non plus le rendu sous la lanterne. La publication Pages et les blobs distants sont vérifiés séparément sur le commit exact.
