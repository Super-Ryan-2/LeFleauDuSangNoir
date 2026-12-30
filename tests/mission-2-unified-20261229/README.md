# Campagne unifiée mission 1 et mission 2

## Périmètre

Cette suite vérifie le point d’entrée unique `LeFleauDuSangNoir.html`, la suppression de l’ancien alias `LeFleauDuSangNoir-Mission1-30min.html`, la restauration arbitrée de la mission 1, le relais vers la mission 2 et les parcours du menu avec les vrais noyaux et runtimes. Elle couvre la transition avec PV et fioles, les Archives, les catacombes, le clocher, le boss et ses résonateurs, la relique, le rite, la récompense, le double saut, Elianor finale, les choix répétables, la sauvegarde et le chargement, la mort et la chute.

Les fixtures placent certains états et positions de départ. Les interactions, déplacements, attaques, dialogues, transitions et événements testés passent par le vrai menu et les vrais runtimes. DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio sont simulés.

Les sept sources PNG du retour M1 sont stockées dans des wrappers SVG texte avec data URI Base64. Les tests DA et visuels décodent ces data URI puis vérifient la signature PNG, les dimensions et le SHA-256 des octets décodés. Les empreintes du manifeste ne sont pas celles des wrappers SVG. Ce conteneur texte ne change ni les pixels ni le runtime.

## Commandes

Depuis la racine du dépôt :

```bash
node tests/mission-2-full-20261229/test_logic.js
node tests/mission-2-full-20261229/countertests.js
node tests/mission-2-campaign-20261229/test_campaign.js
node tests/mission-2-unified-20261229/test_handoff_envelope.js
node tests/mission-2-unified-20261229/countertests_handoff.js
node tests/mission-2-unified-20261229/test_mission1_restoration.js
node tests/mission-2-unified-20261229/test_menu_integration.js
node tests/mission-2-unified-20261229/countertests_menu.js
node tests/mission-2-unified-20261229/countertests_legacy_scripts.js
GALLIA_FEEDBACK_BASELINE="/chemin/vers/HEAD" node tests/mission-2-unified-20261229/countertests_entrypoint_20261230.js
node tests/mission-2-unified-20261229/test_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/test_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/test_da_manifest.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

Pour les comparaisons avant/après, utiliser une copie exacte du HEAD de référence et le candidat, sans les confondre avec l’ancien répertoire de travail :

```bash
node tests/mission-2-unified-20261229/test_color_scope.js --before "/chemin/vers/HEAD" --after "$PWD"
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/HEAD" --after "$PWD"
GALLIA_FEEDBACK_BASELINE="/chemin/vers/HEAD" GALLIA_FEEDBACK_ALLOWLIST="$PWD/tests/mission-2-unified-20261229/candidate-paths.txt" node tests/mission-2-unified-20261229/countertests_feedback_scope_20261230.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

`GALLIA_FEEDBACK_BASELINE` désigne la copie exacte du HEAD de référence pour les contre-tests de couleur et de manifeste. `GALLIA_FEEDBACK_ALLOWLIST` peut désigner une allowlist externe ; à défaut, le script utilise `candidate-paths.txt`. Les allowances de couleurs sont dans `color-feedback-scope.json`.

`candidate-paths.txt` est la liste explicite des chemins autorisés à différer ou à être ajoutés. Les suppressions sont refusées sauf si elles sont explicitement listées dans `deleted-paths.txt` et réellement effectuées ; pour ce chantier, ce fichier ne contient que l’ancien alias HTML. Les rapports générés sous `tests/mission-2-.../reports/` sont exclus de la comparaison de préservation et de `SHA256SUMS.txt`. Les cinq gros WAV listés dans les scripts peuvent être absents des deux copies locales ; le statut reste alors partiel et leurs blobs distants doivent être vérifiés séparément.

## Compteurs distincts

Les rapports JSON du candidat font foi pour le rejeu exact. Les valeurs de référence déjà obtenues sont les suivantes, sans addition entre périmètres :

- Noyau et logique : 37/37 tests et 1 565 contrôles ; contre-tests 14/14 mutants.
- Campagne : 9/9 tests et 636 contrôles.
- Relais enveloppé : 10/10 tests et 62 contrôles ; contre-tests du relais 4/4 mutants.
- Restauration de mission 1 : 73/73 contrôles.
- Menu et intégration : 12/12 tests et 1 285 contrôles ; contre-tests menu 11/11 mutants et 22 contrôles.
- Ordre des scripts historiques : 7/7 contrôles, avec candidat sain, permutation de deux scripts classiques dans le HTML principal et détection par village, sound-design et syntaxe.
- Point d’entrée unique et politique de suppression : 4/4 contre-tests, avec candidat sain, alias restauré, suppression non autorisée et suppression non déclarée.
- Corrections M1 du 30 décembre : 7/7 tests et 151 contrôles ; contre-tests 7/7 mutants et 16 contrôles.
- Feedback visuel : 4/4 tests et 629 contrôles ; contre-tests 9/9 mutants. La comparaison native inspecte 7 PNG décodés depuis 7 wrappers SVG texte : 6 rasters natifs identiques aux fonctions réelles et 1 source haute résolution vérifiée séparément.
- Couleurs : `PASS_SOFTWARE_ONLY`, 178 contrôles, 467 couleurs canoniques et 41 fichiers ; contre-tests couleur/DA 8/8.
- DA : `PASS_SOFTWARE_ONLY`, 30 483 contrôles, 79 textures et 13 198 opérations. Le manifeste reste `BLOCKED_PENDING_RYAN_FOR_ACTOR_AND_CHOEUR_DECLARATIONS` et le rapport porte `complete: false`.
- Syntaxe complète : 75/75 fichiers, ordre exact des 20 scripts du HTML principal, 12 scripts classiques, 8 scripts de mission 2, aucun doublon, aucune référence à l’ancien alias et alias absent. Syntaxe historique : 13/13 et 12/12.
- Empreinte runtime : 21 fichiers, un HTML et 20 scripts, SHA-256 `b801f6e94388ec9ea5fa12ff106aad872a43a3168aae591e6a8a9281c6f9b126`.
- Préservation : `PASS_PARTIAL_SOFTWARE_ONLY`, 228 fichiers communs, 178 fichiers protégés inchangés, 41 changements autorisés, 17 ajouts autorisés et une suppression autorisée, sans changement, ajout ou suppression inattendue. Cinq WAV sont absents des deux copies locales.
- Non-régression sur copie jetable : `PASS_SOFTWARE_ONLY`, 21 fichiers identiques, village 45/45, sound-design 98/98 et door-entry 28/28.
- SHA-256 : `PASS_PARTIAL_SOFTWARE_ONLY`, 249 entrées, 244 empreintes vérifiées, cinq absences autorisées et zéro divergence. Lire `tests/mission-2-full-20261229/reports/sha256sums.json`. Les mutants sont des méta-contrôles et ne sont pas ajoutés aux tests du jeu.

## Limites et points bloqués

Aucun vrai navigateur automatisé, WebGL réel, GPU, appareil physique, capture navigateur, mesure de chargement, FPS, frame time, mémoire, écoute réelle ou playtest humain n’est validé par ces tests. Les assets et l’audio procéduraux sont provisoires. La gravité, les plateformes, les placements, la boucle du boss et les checkpoints restent réversibles.

Le nouveau dessin, la fresque et les sols sont des propositions intégrées en attente de validation artistique par Ryan. L’absence de pixel noir est mesurée dans les rasters des surfaces marchables, pas dans le rendu éclairé à l’écran. Sa visibilité sous lanterne, éclairage et brouillard reste à tester dans un vrai navigateur.

Les déclarations DA `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage explicite de Ryan. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés ; ces props restent non interactifs et la lettre absente ne gonfle pas le compteur facultatif.
