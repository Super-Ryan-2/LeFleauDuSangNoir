# Audit du point d’entrée unique, 30 décembre 2026

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles. Statut : suppression et code HEAD publiés sur `main`, blobs distants vérifiés. Pages reste partiel et ne prouve pas le déploiement du runtime. Le commit documentaire final est vérifié séparément après push, sans auto-référencer son SHA.

## Version auditée

- Base de travail : [f66b1b0](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/f66b1b010c38bb385986387f86cb9994a4399b54), HEAD distant revérifié avant modification.
- Baseline de périmètre : [7ee5dfd](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/7ee5dfd2c43dd18fe0dd808e258840c46c90e87e), conservée pour comparer l’ensemble des corrections M1 et ce chantier.
- Candidate : `LeFleauDuSangNoir.html` est le seul point d’entrée ; `LeFleauDuSangNoir-Mission1-30min.html` est supprimé de `main`. Les références actives, les tests courants et la politique de suppression sont adaptés.
- Commits de publication : [a40b794](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/a40b79425a0749d94ccce1f953e214ea73bee62c) supprime l’ancien alias ; [29933ee](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/29933ee906c75cb6d251182d17a98934f8a62afd) unifie les tests et la documentation sur le HTML principal. Le HEAD distant est revérifié à `29933ee906c75cb6d251182d17a98934f8a62afd` avant ce rapport final. Les 36 chemins du second commit, l’union cumulative de 86 chemins, les 21 fichiers runtime et les cinq WAV sont consignés dans [publication.json](../tests/mission-2-unified-20261229/reports/publication.json).
- Empreinte du runtime candidat : `b801f6e94388ec9ea5fa12ff106aad872a43a3168aae591e6a8a9281c6f9b126`, calculée sur un HTML et 20 scripts triés par chemin, avec pour chaque fichier le chemin UTF-8, un octet nul, son contenu puis un octet nul. Le [rapport d’empreinte](../tests/mission-2-unified-20261229/reports/runtime-fingerprint-20261230.json) donne les 21 empreintes SHA-256 et les blobs Git calculés localement.
- Le HTML principal et les 20 scripts sont inchangés par rapport à la base de travail. Ce chantier ne modifie ni les textures, ni les sols, ni les mécaniques, ni les assets. La vérification distante au code HEAD contrôle 85 blobs existants et une suppression sur 86 chemins, 21/21 blobs runtime et 5/5 WAV ; les comparaisons WAV baseline/HEAD sont 10/10. Ces périmètres se chevauchent et ne s’additionnent pas.

## Lecture de la capture de Ryan

La capture montre `PROGRESSION 0/13`, `SECONDAIRES 1/7` et le repère `#wax-key`. La baseline `7ee5dfd` compte 13 flags requis et contient encore `waxKey`, `holeCrossed`, `flameCrossed` et `endingSeen`. Le runtime actuel compte 9 flags requis et 7 facultatifs ; la cible `wax-key`, son icône, son modèle et l’ancienne zone `exit` ont été supprimés. La capture correspond donc aux marqueurs de l’ancienne baseline, pas au runtime corrigé actuel. L’URL exacte ouverte par Ryan n’est pas connue : ancien build, ancienne adresse ou cache restent des causes possibles, non confirmées.

Le texte statique `PROGRESSION 0/11` présent dans le HTML ne permet pas d’identifier le build dynamique. `SORTIE TOUJOURS OUVERTE` existe encore dans le runtime actuel et ne doit pas non plus servir de marqueur d’ancienne version.

À la vérification du 30 décembre à 20:45 UTC, la page publique Actions affiche encore le run Pages #209 `Pending` avec `waiting for another serialized run to finish`, les runs #200 à #208 annulés et #199 comme dernier succès visible ; aucun run #210 n’y est visible. Le HTML principal et l’ancien alias Pages retournent le même texte extrait de 2 241 caractères et 2 350 octets, SHA-256 `995e02ae8598bc01755667bd2d82c2c28d8feea87d18d112dfd85ff2c285b3fc`, identique à la mesure précédente. L’alias est pourtant absent de `main`. Ces éléments sont compatibles avec un déploiement Pages ancien ou bloqué, ou une réponse ancienne de l’extracteur ; ils ne confirment pas la cause de la capture. Le HTML brut et les JavaScript servis ne sont pas comparés.

## Action réalisée et publiée

- Suppression de l’ancien alias HTML sur `main` et conservation de `LeFleauDuSangNoir.html` comme point d’entrée unique.
- Mise à jour des consignes et URL actives, sans réécrire les mentions explicitement historiques.
- Adaptation des tests de syntaxe, de non-régression, visuels, village et sound-design au HTML principal.
- Ajout d’un contrôle `aliasAbsent`, d’un contre-test restaurant l’alias et d’une allowlist de suppressions limitée à ce seul fichier. Toute autre suppression ou allowance inutilisée fait échouer la préservation.
- Aucun nouveau dessin, sol, asset, palette ou changement de gameplay n’est ajouté pour masquer un défaut non reproduit.

## Commandes et résultats locaux

Les commandes principales sont consignées dans [le guide de la campagne unifiée](../tests/mission-2-unified-20261229/README.md). Elles ont été exécutées depuis la racine du candidat avec Node :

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
GALLIA_FEEDBACK_BASELINE="/chemin/vers/7ee5dfd" node tests/mission-2-unified-20261229/countertests_entrypoint_20261230.js
node tests/mission-2-unified-20261229/test_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/test_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/test_da_manifest.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-20261229/run_syntax.js
node tests/mission-2-unified-20261229/test_color_scope.js --before "/chemin/vers/7ee5dfd" --after "$PWD"
GALLIA_FEEDBACK_BASELINE="/chemin/vers/7ee5dfd" node tests/mission-2-unified-20261229/countertests_feedback_scope_20261230.js
node tests/mission-2-20261229/preservation.js --before "/chemin/vers/7ee5dfd" --after "$PWD"
node tests/mission-2-full-20261229/verify_sha256sums.js
```

Résultats distincts, sans addition entre périmètres :

- Logique : 37/37 tests et 1 565 contrôles ; contre-tests 14/14.
- Campagne : 9/9 tests et 636 contrôles.
- Relais : 10/10 tests et 62 contrôles ; contre-tests 4/4.
- Restauration M1 : 73/73 contrôles.
- Menu : 12/12 tests et 1 285 contrôles ; contre-tests 11/11 mutants et 22 contrôles.
- Ordre historique des scripts : 7/7 contrôles dans le HTML principal.
- Point d’entrée et suppressions : 4/4 contre-tests. Le premier rejeu du harnais a échoué par lecture d’un chemin de rapport incorrect ; le harnais a été corrigé puis rejoué à 4/4. Aucun défaut du jeu n’est associé à cette erreur de test.
- Corrections M1 : 7/7 tests et 151 contrôles ; contre-tests 7/7 et 16 contrôles.
- Feedback visuel : 4/4 tests et 629 contrôles ; contre-tests 9/9.
- DA : `PASS_SOFTWARE_ONLY`, 30 483 contrôles, 79 textures et 13 198 opérations ; `complete: false` pour les déclarations acteurs et Chœur bloquées.
- Couleurs : `PASS_SOFTWARE_ONLY`, 178 contrôles, 467 couleurs canoniques et 41 fichiers ; contre-tests couleur/DA 8/8.
- Syntaxe complète : 75/75 fichiers, 20 scripts dans le HTML principal, alias absent et aucune référence active à cet alias. Syntaxe historique : 13/13 et 12/12.
- Préservation : `PASS_PARTIAL_SOFTWARE_ONLY`, 228 fichiers communs, 178 fichiers protégés, 41 changements autorisés, 17 ajouts autorisés et une suppression autorisée, sans élément inattendu. Cinq WAV sont absents des deux copies locales.
- Non-régression sur copie jetable : 21 fichiers identiques, village 45/45, sound-design 98/98 et door-entry 28/28.
- SHA-256 : `PASS_PARTIAL_SOFTWARE_ONLY`, 249 entrées, 244 empreintes vérifiées, cinq absences autorisées et zéro divergence.
- Scope final : `PASS_SOFTWARE_ONLY`, 86 chemins différents rapports inclus, 59 hors rapports, 17 ajouts hors rapports et une suppression hors rapports ; 98 chemins dans l’allowlist principale et un dans l’allowlist de suppressions.

DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio sont simulés dans les tests Node. Aucun vrai navigateur automatisé, rendu GPU, capture navigateur actuelle, FPS, frame time, mesure mémoire, écoute réelle ou playtest humain n’est validé.

## Les 19 contrôles

1. Conformité à la demande : PASS logiciel pour la suppression Git de l’alias, le point d’entrée unique et l’analyse des marqueurs de la capture. Les marqueurs visibles appartiennent à l’ancienne baseline. La capture ne permet pas de reproduire le sol noir ou l’ancien dessin sur le runtime actuel ; l’alignement de Pages n’est pas démontré et leur rendu réel reste aux contrôles 7 à 9.
2. Périmètre du diff : PASS local et distant jusqu’au code HEAD. Les changements et ajouts figurent dans `candidate-paths.txt` ; seule la suppression de l’ancien alias figure dans `deleted-paths.txt`. Les 86 chemins sont contrôlés, avec 85 blobs existants et une suppression. Aucun fichier Unreal, M3/M4 ou de l’ancienne copie Desktop n’est modifié. Le commit documentaire final est contrôlé séparément.
3. Tests sur la version exacte : PASS pour les tests logiciels locaux et les métadonnées Git au code HEAD, identifiés par l’empreinte runtime, les SHA-256 et les blobs distants. Le commit documentaire final est vérifié séparément.
4. Compteurs sans ambiguïté : PASS. Tests, contrôles, textures, opérations et mutants sont rapportés séparément, sans total global additif.
5. Invariants du projet : PASS statique et Node. Le HTML principal et les 20 scripts sont inchangés ; les 33 frames, palettes et assets gelés, le Sang Noir `#000000`, les cinq Rôdeurs à 45 PV, les deux invocations et la Mère à 450 PV sont couverts par les rapports existants. Aucun kill requis, FPS, arme à feu ou voix n’est ajouté.
6. Pipeline DA et documentation : BLOQUÉ partiellement. DA, couleurs, manifeste embarqué et documentation logicielle passent dans leur périmètre. `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées pendant l’arbitrage de Ryan.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de vrai navigateur avec WebGL, console et réseau n’est disponible.
8. Inspection visuelle réelle : BLOQUÉ. La capture fournie porte des marqueurs de l’ancienne baseline et ne constitue pas une comparaison avant/après du runtime actuel.
9. Cohérence visuelle globale : BLOQUÉ. Aucun ensemble de captures réelles du runtime actuel ne permet de juger le dessin, la fresque, les sols éclairés, les décors, le HUD et les transitions.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l’exploration réelle. Les états et transitions passent sous Node, mais aucun parcours réel intérieur/extérieur n’a été observé.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Les déplacements, interactions, combats et transitions sont exercés sous Node avec API simulées.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time, mémoire et erreurs réseau d’un vrai navigateur ne sont pas mesurés.
13. Publication réelle : BLOQUÉ partiellement. Ryan a autorisé le push. Les commits [a40b794](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/a40b79425a0749d94ccce1f953e214ea73bee62c) et [29933ee](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/29933ee906c75cb6d251182d17a98934f8a62afd), le HEAD, les 86 chemins, les 85 blobs existants, la suppression, les 21 fichiers runtime et les cinq WAV sont vérifiés sur `main`. Pages reste non probant : l’ancien alias répond encore avec le même texte extrait, le texte racine est identique à la mesure précédente et Actions affiche #209 `Pending`. Le HTML brut, les CSS, JavaScript et assets effectivement servis ne sont pas comparés ; `runtimeDeploymentProven` reste `false`. Les preuves et limites sont dans [publication.json](../tests/mission-2-unified-20261229/reports/publication.json). Le commit documentaire final et ses blobs sont revérifiés séparément après push.
14. Correction et contre-test : PASS. Le mutant restaurant l’alias est détecté ; les suppressions non autorisées ou non déclarées sont détectées ; les contre-tests logique 14/14, relais 4/4, menu 11/11, scripts 7/7, point d’entrée 4/4, corrections M1 7/7, visuels 9/9 et couleur/DA 8/8 passent.
15. Rapport de preuve : PASS pour les commits exacts, avec la limite Pages du contrôle 13. Ce rapport et [publication.json](../tests/mission-2-unified-20261229/reports/publication.json) relient la baseline, les commits, les commandes, les compteurs, les blobs et les limites. Le SHA du commit documentaire final n’est pas auto-référencé.
16. Restitution concise : PASS. La réponse finale utilise exactement `Constat`, `Cause probable`, `Action`, `Validation` et `Reste à tester`.
17. Demande humaine minimale : PASS. Seuls le jugement artistique, le parcours réel, l’écoute, les performances et les arbitrages DA restent des validations humaines. Les outils techniques manquants restent des blocages explicites.
18. Mémoire durable : PASS. La règle durable « point d’entrée unique, ancien alias supprimé et ne pas le recréer » est consignée dans le sujet `gallia-horror`, avec l’URL de test du HTML principal pour M1 et M2. Aucun HEAD, hash de commit ni état de déploiement n’y a été enregistré.
19. Feedback perceptible des coups : NON APPLICABLE justifié. Ce chantier ne modifie ni flash, ni recul, ni particules, ni synchronisation des coups.

## Journal minimal final

- Version auditée : base `f66b1b010c38bb385986387f86cb9994a4399b54`, suppression [a40b794](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/a40b79425a0749d94ccce1f953e214ea73bee62c), code HEAD [29933ee](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/29933ee906c75cb6d251182d17a98934f8a62afd), empreinte runtime `b801f6e94388ec9ea5fa12ff106aad872a43a3168aae591e6a8a9281c6f9b126`.
- Contrôles PASS : 1, 2, 3, 4, 5, 14, 15, 16, 17 et 18.
- Contrôles ÉCHEC : aucun restant dans les suites courantes après correction du harnais de contre-test.
- Contrôles BLOQUÉ : 6, 7, 8, 9, 10, 11, 12 et 13. Causes : arbitrage DA, absence de vrai navigateur et de captures, exploration et mesures non réalisées, déploiement Pages non prouvé.
- Contrôles NON APPLICABLE : 19.
- Preuves : 86 chemins contrôlés au code HEAD, 85/85 blobs existants, 1/1 suppression, 21/21 fichiers runtime, 5/5 WAV et 10/10 comparaisons WAV baseline/HEAD. Ces périmètres se chevauchent. Pages retourne des textes racine et alias identiques à la mesure précédente ; Actions affiche #209 `Pending` et `runtimeDeploymentProven` reste `false`. Aucune capture navigateur actuelle.
- Validations humaines encore nécessaires : dessin, fresque et sols dans le rendu réel ; parcours réel ; écoute ; performances ; arbitrages DA acteurs et Chœur.

## Évolutions de l’audit proposées à Ryan

- Débloquer le déploiement Pages avec une autorisation explicite, puis vérifier après expiration du cache que l’ancien alias ne répond plus et comparer le HTML principal ainsi que ses JavaScript servis.
- Disposer d’un vrai navigateur automatisé avec WebGL, console, réseau et captures pour exécuter les contrôles 7 à 12 sans les confondre avec des simulations.
- Outiller la comparaison octet par octet des JavaScript et assets servis par Pages et conserver l’URL exacte testée lors d’un retour visuel, afin de distinguer ancien build, cache et défaut du runtime actuel.
