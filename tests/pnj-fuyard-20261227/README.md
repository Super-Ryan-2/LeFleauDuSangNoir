# Test du quatrième fuyard, mission 1

Ce chantier corrige uniquement le PNJ `arrival-villager-3` qui restait visible devant la maison associée au repère F3 `#door-man`. Le repère `#door-man` identifie une interaction, pas le nom du sprite. Le quatrième fuyard franchit maintenant la façade en `0,65 s`, termine `0,45 m` derrière elle, puis se masque. Il n’est pas téléporté dans un intérieur et aucun intérieur jouable n’est ajouté. Les trois autres fuyards conservent leurs relais intérieurs `idle/entering/inside`.

## Commandes

Depuis la racine du dépôt, avec un export complet du parent initial dans un dossier externe :

```bash
node tests/pnj-fuyard-20261227/test_door_entry.js . tests/pnj-fuyard-20261227/reports/door-entry.json
python3 tests/pnj-fuyard-20261227/run_countertests.py --baseline /chemin/baseline-parent --candidate . --work /chemin/jetable-pnj --report tests/pnj-fuyard-20261227/reports/countertests.json
python3 tests/r5/run_syntax.py --candidate . --report tests/pnj-fuyard-20261227/reports/syntax.json
node tests/r3/test_runtime.js . tests/r3/reports/runtime-tests.json
node tests/r4/test_runtime.js . tests/r4/reports/runtime-tests.json
node tests/r5/test_runtime.js . tests/r5/reports/runtime-tests.json
node tests/r5/test_hit_feedback.js . tests/pnj-fuyard-20261227/reports/feedback-tests.json /chemin/baseline-parent
node tests/boss-carcasse-20261227/test_dead_rotation.js . tests/pnj-fuyard-20261227/reports/dead-rotation.json
python3 tests/pnj-fuyard-20261227/test_preservation.py --baseline /chemin/baseline-parent --candidate . --report /chemin/hors-candidate/preservation-tests.json
```

Le dossier `--work` est supprimé puis recréé et doit être hors du candidate. Le rapport de préservation est également hors du candidate afin que son propre fichier ne soit pas ajouté au calcul de `SHA256SUMS.txt`. Les entrées de l’export partiel absentes localement sont préservées, sans être présentées comme revérifiées.

Dans les rapports modifiés par ce suivi, les chemins absolus, PID Node et UUID THREE aléatoires sont remplacés par des marqueurs stables lorsqu’ils sont présents. Ce nettoyage est déclaré dans `reportSanitization` et ne change ni les statuts, ni les compteurs, ni les mesures.

## Résultats exécutés

- `test_door_entry.js` : **28/28** contrôles en `PASS_SOFTWARE_ONLY`, avec le vrai `buildEnvironment` et le vrai THREE r128. Le départ mesuré est `(3.678, -6.2)`, à `0,678 m` de `#door-man`. La porte réelle est à `x=4.673`, la façade à `x=4.708` et le point final à `(5.158, -6.2)`, soit `0,45 m` derrière la façade.
- Le centre du sprite est encore visible après avoir franchi la façade. À 60 FPS : 39 frames, déplacement maximal par frame `0,0569106020 m`. À 20 FPS : 13 frames, maximum `0,1704324078 m`. La position logique et le sprite restent synchronisés, la progression est monotone et les valeurs sont finies.
- Pause, reset, mort pendant la traversée, mort après franchissement, hors écran, persistance après changement de zone et préservation des trois relais sont couverts. Après une mort tardive, la résolution de collision replace le corps à `0,22 m` devant la façade et synchronise sa position logique. La porte du quatrième est suivie séparément du total agrégé des quatre portes.
- `run_countertests.py` : **9/9** cas PASS, comprenant le témoin candidate PASS, la baseline détectée et **7/7 mutations détectées**. Les mutations sont `enterAndHide: false`, déplacement nul, masquage supprimé, porte laissée ouverte, avance pendant la pause, masquage redevenu extérieur à la façade et suppression de la résolution de collision après une mort tardive.
- Non-régressions rejouées sur la candidate : syntaxe **12/12**, runtime **341/341** pour chacun des harnais R3, R4 et R5, feedback **90/90** avec baseline et rotation du cadavre **65/65**. Ces compteurs sont distincts et non additifs.
- `test_preservation.py` contrôle le périmètre du diff, les invariants, les couleurs, le manifeste, les dialogues, les 12 scripts et les empreintes SHA-256. Son rapport d’exécution est conservé hors du candidate.

## Alignement des anciens harnais

Les premières exécutions R3 et R4 après le changement de comportement s’arrêtaient à **239/240** sur `fourth-stays-visible` : cette assertion historique attendait précisément l’ancien PNJ visible que Ryan a demandé à faire entrer. Les harnais R3, R4 et R5 utilisent maintenant les mêmes attentes de traversée et de masquage, avec un compteur qui suit la seule porte du quatrième au lieu d’additionner les quatre portes. Les trois exécutions finales passent **341/341**. Les autres assertions historiques ne sont pas réécrites.

## Limites

Il s’agit de simulations Node/Python avec DOM, canvas et renderer factices. Elles ne prouvent ni le rendu WebGL, ni le GPU, ni les performances, ni la console réelle, ni le JavaScript effectivement servi par GitHub Pages, ni la continuité perçue ou l’acceptation artistique. Aucun vrai navigateur ni playtest humain n’est remplacé par ces résultats. L’ancien harnais `tests/test-mere-assets.js` et son échec de schéma connu ne sont ni modifiés ni présentés comme une régression de ce correctif.
