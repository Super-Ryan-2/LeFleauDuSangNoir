# Tests R4 de la candidate mission 1

Ces scripts couvrent uniquement le correctif visuel R4 : peau gris-brun et recentrage des yeux des Rôdeurs, avec préservation des 45 masques de Sang Noir R3. Le feedback des coups est un chantier séparé. Les cinq autres missions ne sont pas couvertes.

## Prérequis et baseline

- Node.js pour la syntaxe et les tests runtime, avec le `three.r128.min.js` local au dépôt.
- Python 3, bibliothèque standard seulement, pour les assets, les contre-tests et la planche.
- Un export du commit R3 dans un dossier `baseline` externe, avec la même arborescence. Ne pas utiliser une ancienne copie Desktop.

Depuis la racine du dépôt, adapter le chemin du baseline et des dossiers jetables :

```bash
python3 tests/r4/run_syntax.py --candidate . --report tests/r4/reports/syntax.json
python3 tests/r4/test_assets.py --baseline /chemin/baseline --candidate . --report tests/r4/reports/asset-tests.json
node tests/r4/test_runtime.js . tests/r4/reports/runtime-tests.json
python3 tests/r4/run_countertests.py --baseline /chemin/baseline --candidate . --work /tmp/lefleau-r4-countertests --report tests/r4/reports/countertests.json
python3 tests/r4/render_rodeur_r4.py --baseline /chemin/baseline --candidate . --output-dir /tmp/lefleau-r4-planches --svg assets/images/Jeu/planche-rodeurs-r4.svg --report tests/r4/reports/native-sheet.json
```

Le dossier `--work` est obligatoirement hors du candidate. Il est supprimé puis recréé. Les mutations ne sont jamais injectées dans le build.

## Preuves et limites

- `run_syntax.py` vérifie les 12 scripts classiques dans leur ordre du HTML.
- `test_assets.py` vérifie les 33 frames gelées, les 100 couleurs, les 15 bases R4, les 45 variantes, le RLE, les correspondances de peau, les coordonnées exactes des yeux, les masques de sang et les empreintes du manifeste documenté et embarqué.
- `test_runtime.js` utilise Node `vm`, THREE et des canvas factices. Il rejoue les 338 contrôles R3 de combat, de PNJ, de fuite et de continuité pour détecter les régressions. Il ne teste pas encore le feedback R4.
- `run_countertests.py` vérifie que onze mutations précises sont détectées : frame gelée, variante supprimée, sang aplati, œil déplacé, ancienne couleur verte, masque déplacé, manifeste désynchronisé et quatre mutations runtime.
- `render_rodeur_r4.py` décode directement `GENERATED_CHARACTER_FRAMES` du candidate. Le SVG incorpore les quatre PNG et valide leur XML et leurs limites. `reports/visual-inspection.json` consigne l'inspection logicielle séparée de ces PNG.

Les compteurs syntaxe, assets, runtime et contre-tests sont distincts et non additifs. Aucun de ces scripts ne prouve WebGL, le GPU, le multi-touch physique, les performances, le déploiement Pages ou l'acceptation artistique. Le stage 3 de sang reste très massif et provisoire. Le harnais historique `tests/test-mere-assets.js` n'est ni inclus ni modifié. Son échec de schéma connu demeure et aucun playtest humain n'est demandé tant qu'il n'est pas corrigé ou arbitré.
