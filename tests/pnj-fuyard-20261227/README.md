# Test du quatrième fuyard, mission 1

Ce chantier corrige uniquement le PNJ `arrival-villager-3` qui restait visible devant la maison associée au repère F3 `#door-man`. Le repère `#door-man` identifie une interaction, pas le nom du sprite. Le quatrième fuyard franchit maintenant le vrai seuil en `0,45 s`, puis se masque. Il n’est pas téléporté et aucun intérieur jouable n’est ajouté. Les trois autres fuyards conservent leurs relais intérieurs `idle/entering/inside`.

## Commandes

Depuis la racine du dépôt, avec un export complet du parent dans un dossier externe :

```bash
node tests/pnj-fuyard-20261227/test_door_entry.js . tests/pnj-fuyard-20261227/reports/door-entry.json
python3 tests/pnj-fuyard-20261227/run_countertests.py --baseline /chemin/baseline-parent --candidate . --work /chemin/jetable-pnj --report tests/pnj-fuyard-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/pnj-fuyard-20261227/reports/syntax.json
node tests/r5/test_runtime.js . tests/r5/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/pnj-fuyard-20261227/reports/feedback-tests.json /chemin/baseline-parent
node tests/boss-carcasse-20261227/test_dead_rotation.js . tests/pnj-fuyard-20261227/reports/dead-rotation.json
python3 tests/pnj-fuyard-20261227/test_preservation.py --baseline /chemin/baseline-parent --candidate . --report /chemin/hors-candidate/preservation-tests.json
```

Le dossier `--work` est supprimé puis recréé et doit être hors du candidate. Le rapport de préservation est également hors du candidate afin que son propre fichier ne soit pas ajouté au calcul de `SHA256SUMS.txt`. Les entrées de l’export partiel absentes localement sont préservées, sans être présentées comme revérifiées.

## Résultats exécutés

- `test_door_entry.js` : **23/23** contrôles en `PASS_SOFTWARE_ONLY`, avec le vrai `buildEnvironment` et le vrai THREE r128. Le départ mesuré est `(3.678, -6.2)`, à `0,678 m` de `#door-man`, et l’arrivée au seuil est `(4.628, -6.2)`.
- À 60 FPS : 28 frames, déplacement maximal par frame `0,0527536453 m`. À 20 FPS : 10 frames, maximum `0,1576817558 m`. La position logique et le sprite restent synchronisés, la progression est monotone et les valeurs sont finies.
- Pause, reset, mort pendant la traversée, hors écran, persistance après changement de zone et préservation des trois relais sont couverts. La porte du quatrième est suivie séparément du total agrégé des quatre portes.
- `run_countertests.py` : **7/7** cas PASS, comprenant le témoin candidate PASS, la baseline détectée et **5/5 mutations détectées**. Les mutations sont `enterAndHide: false`, déplacement nul, masquage supprimé, porte laissée ouverte et avance pendant la pause.
- Non-régressions rejouées sur la candidate : syntaxe **12/12**, runtime **341/341**, feedback **90/90** avec baseline et rotation du cadavre **65/65**. Ces compteurs sont distincts et non additifs.
- `test_preservation.py` contrôle le périmètre du diff, les invariants, les couleurs, le manifeste, les dialogues, les 12 scripts et les empreintes SHA-256. Son rapport d’exécution est conservé hors du candidate.

## Limites

Il s’agit de simulations Node/Python avec DOM, canvas et renderer factices. Elles ne prouvent ni le rendu WebGL, ni le GPU, ni les performances, ni la console réelle, ni le JavaScript effectivement servi par GitHub Pages, ni la continuité perçue ou l’acceptation artistique. Aucun vrai navigateur ni playtest humain n’est remplacé par ces résultats. L’ancien harnais `tests/test-mere-assets.js` et son échec de schéma connu ne sont ni modifiés ni présentés comme une régression de ce correctif.
