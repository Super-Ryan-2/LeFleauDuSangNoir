# Tests R5 de la candidate mission 1

Ces scripts couvrent le décalage des yeux R5 demandé par Ryan : un pixel natif vers la gauche et un vers le haut (`x-1`, `y-1`) sur les frames front/side et leurs variantes de Sang Noir. La peau R4, les 33 frames gelées, les 45 masques de sang, la palette de 100 couleurs, les dialogues et les mécaniques sont préservés. Les cinq autres missions ne sont pas couvertes.

## Prérequis et baseline

- Node.js pour la syntaxe et les tests runtime, avec le `three.r128.min.js` local au dépôt.
- Python 3, bibliothèque standard seulement, pour les assets, les contre-tests et la planche.
- Un export du commit R4 `a8c08cfd041eda07cda45de7c9a841b90ca219d2` dans un dossier `baseline-r4` externe. Ne pas utiliser une ancienne copie Desktop.

Depuis la racine du dépôt, adapter les chemins du baseline et des dossiers jetables :

```bash
python3 tests/r5/run_syntax.py --candidate . --report tests/r5/reports/syntax.json
python3 tests/r5/test_assets.py --baseline /chemin/baseline-r4 --candidate . --report tests/r5/reports/asset-tests.json
node tests/r5/test_runtime.js . tests/r5/reports/runtime-tests.json
python3 tests/r5/run_countertests.py --baseline /chemin/baseline-r4 --candidate . --work /chemin/dossier-jetable-r5 --report tests/r5/reports/countertests.json
node tests/r5/test_hit_feedback.js . tests/r5/reports/feedback-tests.json /chemin/baseline-r4
python3 tests/r5/run_feedback_countertests.py --baseline /chemin/baseline-r4 --candidate . --work /chemin/dossier-jetable-feedback-r5 --report tests/r5/reports/feedback-countertests.json
python3 tests/r5/render_rodeur_r5.py --baseline /chemin/baseline-r4 --candidate . --output-dir /chemin/planches-r5 --svg assets/images/Jeu/planche-rodeurs-r5.svg --report tests/r5/reports/native-sheet.json
```

Le dossier `--work` est obligatoirement hors du candidate. Il est supprimé puis recréé. Les mutations ne sont jamais injectées dans le build.

## Preuves et limites

- `run_syntax.py` vérifie les 12 scripts classiques dans leur ordre du HTML : **12/12**.
- `test_assets.py` vérifie les 33 frames gelées, les 100 couleurs, les 15 bases R5, les 45 variantes, le RLE, les coordonnées exactes des yeux, le rejet de l’ancienne position R4, les masques de sang, les dialogues inchangés et les empreintes du manifeste documenté et embarqué : **752/752** en `PASS_LOGICIEL_SEULEMENT_AVEC_3_AVERTISSEMENTS`.
- Les trois avertissements sont les supports `#493833` sous le nouvel iris gauche `[22,8]` de `rodeur-front-0`, `rodeur-front-2` et `rodeur-front-attack`. Ce brun de visage R4 existe déjà dans la palette. Il est autorisé explicitement et documenté, sans nouvelle couleur, mais ne constitue pas une validation artistique.
- `test_runtime.js` utilise Node `vm`, THREE et des canvas factices : **341/341** contrôles en `PASS_SOFTWARE_ONLY` sur la candidate avec le correctif du quatrième fuyard. Les trois contrôles supplémentaires couvrent le départ de la traversée, son avance et son masquage au seuil. Ce compteur runtime est distinct des autres compteurs R5, qui ne sont pas tous rejoués dans ce chantier.
- `run_countertests.py` vérifie **12/12** mutations R5 détectées : frame gelée, variante supprimée, sang aplati, œil déplacé, ancienne position R4, ancienne couleur verte, masque déplacé, manifeste désynchronisé et quatre mutations runtime.
- Le correctif du quatrième fuyard possède son propre [guide de test](../pnj-fuyard-20261227/README.md) : **28/28** contrôles ciblés et **7/7** mutations détectées, avec témoin candidate PASS et baseline détectée. Les harnais R3 et R4 alignés sur ce comportement passent également **341/341** chacun. Ces résultats ne sont pas ajoutés au compteur R5 ci-dessus.
- `test_hit_feedback.js` rejoue **90/90** contrôles logiciels du feedback R4. Le helper R5, volontairement modifié, est contrôlé par son empreinte déclarée plutôt que par une comparaison d’identité avec R4. `run_feedback_countertests.py` détecte **21/21** mutations.
- `render_rodeur_r5.py` décode directement `GENERATED_CHARACTER_FRAMES` du candidate. Le SVG incorpore les quatre PNG et valide leur XML et leurs limites. La régénération est identique et `reports/visual-inspection.json` consigne l’inspection logicielle séparée : 60 frames, décalage visible sur la planche, aucun œil de dos et stage 3 toujours très massif.

Les compteurs syntaxe, assets, runtime, feedback et contre-tests sont distincts et non additifs. Aucun de ces scripts ne prouve WebGL, le GPU, le multi-touch physique, les performances, le déploiement Pages ou l’acceptation artistique. Le harnais historique `tests/test-mere-assets.js` n’est ni inclus ni modifié. Son échec de schéma connu demeure et aucun playtest humain n’est demandé tant qu’il n’est pas corrigé ou arbitré.
