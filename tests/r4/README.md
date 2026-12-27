# Tests R4 de la candidate mission 1

Ces scripts couvrent le correctif visuel R4 (peau gris-brun et recentrage des yeux des Rôdeurs), la préservation des 45 masques de Sang Noir R3 et le feedback visuel des coups confirmés. Les cinq autres missions ne sont pas couvertes.

## Prérequis et baseline

- Node.js pour la syntaxe et les tests runtime, avec le `three.r128.min.js` local au dépôt.
- Python 3, bibliothèque standard seulement, pour les assets, les contre-tests et la planche.
- Un export du commit R3 dans un dossier `baseline-r3` externe pour les assets, et un export du commit R4 dans `baseline-r4` pour les comparaisons de préservation du feedback. Ne pas utiliser une ancienne copie Desktop.

Depuis la racine du dépôt, adapter le chemin du baseline et des dossiers jetables :

```bash
python3 tests/r4/run_syntax.py --candidate . --report tests/r4/reports/syntax.json
python3 tests/r4/test_assets.py --baseline /chemin/baseline-r3 --candidate . --report tests/r4/reports/asset-tests.json
node tests/r4/test_runtime.js . tests/r4/reports/runtime-tests.json
python3 tests/r4/run_countertests.py --baseline /chemin/baseline-r3 --candidate . --work /chemin/dossier-jetable-r4 --report tests/r4/reports/countertests.json
node tests/r4/test_hit_feedback.js . tests/r4/reports/feedback-tests.json /chemin/baseline-r4
python3 tests/r4/run_feedback_countertests.py --baseline /chemin/baseline-r4 --candidate . --work /chemin/dossier-jetable-feedback --report tests/r4/reports/feedback-countertests.json
python3 tests/r4/render_rodeur_r4.py --baseline /chemin/baseline-r3 --candidate . --output-dir /chemin/planches-r4 --svg assets/images/Jeu/planche-rodeurs-r4.svg --report tests/r4/reports/native-sheet.json
```

Le dossier `--work` est obligatoirement hors du candidate. Il est supprimé puis recréé. Les mutations ne sont jamais injectées dans le build.

## Preuves et limites

- `run_syntax.py` vérifie les 12 scripts classiques dans leur ordre du HTML.
- `test_assets.py` vérifie les 33 frames gelées, les 100 couleurs, les 15 bases R4, les 45 variantes, le RLE, les correspondances de peau, les coordonnées exactes des yeux, les masques de sang et les empreintes du manifeste documenté et embarqué.
- `test_runtime.js` utilise Node `vm`, THREE et des canvas factices. Il rejoue les contrôles R3 de combat, de PNJ, de fuite et de continuité pour détecter les régressions : **341/341** en `PASS_SOFTWARE_ONLY` sur la candidate corrigée. Les attentes du quatrième fuyard suivent le nouvel arbitrage, avec le détail dans [le guide PNJ](../pnj-fuyard-20261227/README.md).
- `test_hit_feedback.js` ajoute 90 contrôles logiciels : coup contre coup manqué, cinq éclats, pool de 40, durées, recyclage, purges, positions logiques, Rôdeurs, PNJ extérieurs et intérieurs, Mael, boss et préservation des fichiers non concernés. Les Rôdeurs et le boss produisent des éclats de Sang Noir `#000000` ; les PNJ, y compris l’Aveugle non infecté, produisent un éclat neutre `#d2d0d0` déjà présent, sans sang noir ajouté. Un contrôle mixte vérifie que les deux matériaux ne se recolorent pas mutuellement et qu’une couleur arbitraire est refusée. Un contrôle exécute aussi le vrai Three.js r128 et sérialise `Color.getHexString()` dans le détail JSON.
- `run_countertests.py` vérifie que onze mutations R4 précises sont détectées : frame gelée, variante supprimée, sang aplati, œil déplacé, ancienne couleur verte, masque déplacé, manifeste désynchronisé et quatre mutations runtime.
- `run_feedback_countertests.py` vérifie séparément 21 mutations du feedback, sans écraser le rapport R4 : particules, couleurs et matériau neutre, flash, durées, pool, recul logique ou boss, purges, coup manqué, mesh intérieur, Mael, flashs de mort et fichiers préservés.
- `render_rodeur_r4.py` décode directement `GENERATED_CHARACTER_FRAMES` du candidate. Le SVG incorpore les quatre PNG et valide leur XML et leurs limites. `reports/visual-inspection.json` consigne l'inspection logicielle séparée de ces PNG.

Les compteurs syntaxe, assets, runtime et contre-tests sont distincts et non additifs. Aucun de ces scripts ne prouve WebGL, le GPU, le multi-touch physique, les performances, le déploiement Pages ou l'acceptation artistique. Le stage 3 de sang reste très massif et provisoire. Le harnais historique `tests/test-mere-assets.js` n'est ni inclus ni modifié. Son échec de schéma connu demeure et aucun playtest humain n'est demandé tant qu'il n'est pas corrigé ou arbitré.
