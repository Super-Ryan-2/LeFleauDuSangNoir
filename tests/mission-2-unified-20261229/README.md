# Campagne unifiée mission 1 et mission 2

## Périmètre

Cette suite vérifie le point d’entrée `LeFleauDuSangNoir.html`, son alias identique `LeFleauDuSangNoir-Mission1-30min.html`, la restauration arbitrée de la mission 1, le relais vers la mission 2 et les parcours du menu avec les vrais noyaux et runtimes. Elle couvre la transition avec PV et fioles, les Archives, les catacombes, le clocher, le boss et ses résonateurs, la relique, le rite, la récompense, le double saut, Elianor finale, les choix répétables, la sauvegarde et le chargement, la mort et la chute.

Les fixtures placent certains états et positions de départ. Les interactions, déplacements, attaques, dialogues, transitions et événements testés passent par le vrai menu et les vrais runtimes. DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio sont simulés.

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
node tests/mission-2-unified-20261229/test_da_manifest.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

Pour les comparaisons avant/après, utiliser une copie exacte du HEAD de référence et le candidat, sans les confondre avec l’ancien répertoire de travail :

```bash
node tests/mission-2-unified-20261229/test_color_scope.js --before "/chemin/vers/HEAD" --after "$PWD"
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/HEAD" --after "$PWD"
```

`candidate-paths.txt` est la liste explicite des chemins autorisés à différer ou à être ajoutés. Toute suppression est refusée. Les rapports générés sous `tests/mission-2-.../reports/` sont exclus de la comparaison de préservation et de `SHA256SUMS.txt`. Les cinq gros WAV listés dans les scripts peuvent être absents des deux copies locales ; le statut reste alors partiel et leurs blobs distants doivent être vérifiés séparément.

## Compteurs distincts

Les rapports JSON du candidat font foi pour le rejeu exact. Les valeurs de référence déjà obtenues sont les suivantes, sans addition entre périmètres :

- Noyau et logique : 37/37 tests et 1 569 contrôles ; contre-tests 14/14 mutants.
- Campagne : 9/9 tests et 644 contrôles.
- Relais enveloppé : 10/10 tests et 60 contrôles ; contre-tests du relais 4/4 mutants.
- Restauration de mission 1 : 74/74 contrôles.
- Menu et intégration : 12/12 tests et 1 464 contrôles ; contre-tests menu 11/11 mutants et 22 contrôles.
- Ordre des scripts historiques : le contre-test vérifie le candidat sain, permute deux scripts classiques dans une copie de l’alias, puis exige leur détection par village, sound-design et syntaxe, ainsi que la divergence des deux HTML. Son compteur est dans `reports/legacy-script-order-countertests.json`.
- DA : `PASS_SOFTWARE_ONLY`, avec le nombre de contrôles, de textures et d’opérations consigné dans `reports/da-manifest.json`. Le manifeste reste `BLOCKED_PENDING_RYAN_FOR_ACTOR_AND_CHOEUR_DECLARATIONS` et le rapport porte `complete: false`.
- Syntaxe historique élargie : 13/13 fichiers de la suite initiale et 12/12 scripts classiques, plus les 8 scripts de mission 2 et l’identité des deux HTML. La suite complète analyse tous les JavaScript présents ; son compteur exact est dans `tests/mission-2-full-20261229/reports/syntax.json`.
- Couleurs, préservation, non-régression et SHA-256 : lire les rapports dédiés. Les mutants sont des méta-contrôles et ne sont pas ajoutés aux tests du jeu.

## Limites et points bloqués

Aucun vrai navigateur automatisé, WebGL réel, GPU, appareil physique, capture navigateur, mesure de chargement, FPS, frame time, mémoire, écoute réelle ou playtest humain n’est validé par ces tests. Les assets et l’audio procéduraux sont provisoires. La gravité, les plateformes, les placements, la boucle du boss et les checkpoints restent réversibles.

Les déclarations DA `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage explicite de Ryan. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés ; ces props restent non interactifs et la lettre absente ne gonfle pas le compteur facultatif.
