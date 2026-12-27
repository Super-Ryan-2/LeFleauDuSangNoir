# Tests R3 de la candidate mission 1

Ces scripts couvrent uniquement la demande R3 : PNJ tuables, fuite dans les maisons, correction ciblée des yeux et Sang Noir progressif des Rôdeurs. Ils ne couvrent pas les cinq autres missions.

## Prérequis et baseline

- Node.js pour les tests runtime, avec le `three.r128.min.js` local au dépôt.
- Python 3, bibliothèque standard seulement, pour les assets, les contre-tests et la planche.
- Un export du commit parent R3 dans un dossier `baseline` externe, avec la même arborescence. Ne pas utiliser une ancienne copie Desktop.

Depuis la racine du dépôt, adapter le chemin du baseline et des dossiers jetables :

```bash
python3 tests/r3/test_assets.py --baseline /chemin/baseline --candidate . --report tests/r3/reports/asset-tests.json
node tests/r3/test_runtime.js . tests/r3/reports/runtime-tests.json
python3 tests/r3/run_countertests.py --baseline /chemin/baseline --candidate . --work /tmp/lefleau-r3-countertests --report tests/r3/reports/countertests.json
python3 tests/r3/render_rodeur_r3.py --baseline /chemin/baseline --candidate . --output-dir /tmp/lefleau-r3-planches --svg assets/images/Jeu/planche-rodeurs-r3.svg --report tests/r3/reports/native-sheet.json
```

Le dossier `--work` est obligatoirement hors du candidate. Il est supprimé puis recréé. Les mutations ne sont jamais injectées dans le build.

## Preuves et limites

- `test_assets.py` vérifie les 33 frames gelées, les 100 couleurs, les 12 scripts, les 15 frames R3, les 45 variantes, le RLE, les yeux, la monotonie du sang et les empreintes du manifeste documenté et embarqué.
- `test_runtime.js` utilise Node `vm`, THREE et des canvas factices. Il simule les coups, les stages, les morts, les cibles PNJ, la fuite dans les trois maisons avec contact mobilier, les collisions, les pauses, les relais et les réentrées. Sur la candidate avec le quatrième fuyard corrigé, il passe **341/341** en `PASS_SOFTWARE_ONLY`. L’ancienne assertion `fourth-stays-visible` est remplacée par les contrôles de traversée et de masquage documentés dans [le guide PNJ](../pnj-fuyard-20261227/README.md).
- `run_countertests.py` vérifie que neuf mutations précises sont bien détectées, y compris une désynchronisation du manifeste embarqué. Les compteurs assets, runtime et contre-tests sont distincts et non additifs.
- `render_rodeur_r3.py` décode directement `GENERATED_CHARACTER_FRAMES` du candidate. Le SVG incorpore les quatre PNG et valide leur XML et leurs limites. Les PNG restent des planches logicielles inspectées, pas des captures navigateur.

Aucun de ces scripts ne prouve WebGL, le GPU, le multi-touch physique, les performances, le déploiement Pages ou l’acceptation artistique. Le harnais historique `tests/test-mere-assets.js` n’est ni inclus ni modifié. Son échec de schéma connu demeure et aucun playtest humain n’est demandé tant qu’il n’est pas corrigé ou arbitré.
