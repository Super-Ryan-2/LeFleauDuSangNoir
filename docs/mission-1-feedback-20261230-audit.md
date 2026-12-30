# Audit des corrections de mission 1 du 30 décembre 2026

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles. Statut : runtime et 66 fichiers pré-documentaires publiés sur `main`, avec blobs distants vérifiés. Pages reste partiel. Le commit documentaire final est vérifié séparément après push et n’est pas auto-référencé dans ce rapport.

## Version auditée

- Baseline locale de référence : `7ee5dfd2c43dd18fe0dd808e258840c46c90e87e`, revérifiée avant modification avec 252 fichiers, 12 715 285 octets, cinq WAV absents et aucune divergence sur les blobs disponibles.
- Candidate : corrections M1, documentation, tests et rapports du 30 décembre 2026.
- Commits du lot : neuf commits, du manifeste `a8b4817df2a945847b2eed623214798f553ff493` au code HEAD `e8c2c297d38eaafe51e34576b4c260022864dca1`. Le runtime des corrections est dans `b1f7a960f4438d887a30d1745a85745afc415002`. Les liens, messages et chemins de chaque commit sont dans [publication.json](../tests/mission-2-unified-20261229/reports/publication.json).
- Commit documentaire final : cinq chemins listés dans `publication.json`, sans auto-référence de son propre SHA. Son HEAD et ses blobs sont revérifiés séparément après push; le HEAD de `main` fait foi.
- Empreinte du runtime : `1fba98f3fc276e52b9b9cfb0044abfe850c2625177274e17e237daf1f8765521`, calculée sur les deux HTML et les 20 scripts, triés par chemin, avec pour chaque fichier le chemin UTF-8, un octet nul, son contenu puis un octet nul. Les deux HTML sont identiques octet pour octet. Le [rapport d’empreinte](../tests/mission-2-unified-20261229/reports/runtime-fingerprint-20261230.json) donne le détail des 22 fichiers.
- Cette empreinte identifie le runtime, tandis que les commits ci-dessus identifient sa publication Git. Les 66 blobs pré-documentaires, les deux HTML et les cinq WAV ont été comparés séparément sur le distant.

## Commandes et résultats

Les commandes de rejeu sont consignées dans le [guide de tests](../tests/mission-2-unified-20261229/README.md). Les principales commandes exécutées depuis la racine du candidat sont :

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
node tests/mission-2-unified-20261229/test_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_m1_feedback_20261230.js
node tests/mission-2-unified-20261229/test_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/countertests_visual_feedback_20261230.js
node tests/mission-2-unified-20261229/test_da_manifest.js
node tests/mission-2-full-20261229/run_syntax.js
node tests/mission-2-20261229/run_syntax.js
node tests/mission-2-full-20261229/verify_sha256sums.js
```

Les comparaisons avant/après utilisent la baseline et le candidat avec `test_color_scope.js`, `preservation.js` et `countertests_feedback_scope_20261230.js`. La non-régression a été rejouée sur une copie jetable de 21 fichiers identiques au candidat.

Résultats distincts, sans addition entre périmètres :

- Logique : 37/37 tests et 1 565 contrôles ; contre-tests 14/14. [Rapport](../tests/mission-2-full-20261229/reports/logic-tests.json).
- Campagne : 9/9 tests et 636 contrôles. [Rapport](../tests/mission-2-campaign-20261229/reports/campaign-tests.json).
- Relais : 10/10 tests et 62 contrôles ; contre-tests 4/4. [Rapport](../tests/mission-2-unified-20261229/reports/handoff-envelope.json).
- Restauration M1 : 73/73 contrôles. [Rapport](../tests/mission-2-unified-20261229/reports/mission1-restoration.json).
- Corrections M1 : 7/7 tests et 151 contrôles ; contre-tests 7/7 et 16 contrôles. [Rapport](../tests/mission-2-unified-20261229/reports/m1-feedback-20261230.json) et [contre-tests](../tests/mission-2-unified-20261229/reports/m1-feedback-20261230-countertests.json).
- Menu : 12/12 tests et 1 285 contrôles ; contre-tests 11/11 mutants et 22 contrôles. [Rapport](../tests/mission-2-unified-20261229/reports/menu-integration.json).
- Ordre historique des scripts : 7/7. [Rapport](../tests/mission-2-unified-20261229/reports/legacy-script-order-countertests.json).
- Feedback visuel : 4/4 tests et 629 contrôles ; contre-tests 9/9. [Rapport](../tests/mission-2-unified-20261229/reports/visual-feedback-20261230.json).
- Comparaison native : sept PNG décodés depuis sept wrappers SVG texte et inspectés, six rasters natifs identiques aux fonctions réelles et une source haute résolution vérifiée séparément. Les octets décodés sont identiques aux PNG originaux. [Rapport](../tests/mission-2-unified-20261229/reports/visual-feedback-native-comparison-20261230.json). Cette inspection logicielle ne remplace pas une capture WebGL.
- DA : `PASS_SOFTWARE_ONLY`, 30 483 contrôles, 79 textures et 13 198 opérations. Les déclarations acteurs et Chœur restent bloquées et le rapport porte `complete: false`. [Rapport](../tests/mission-2-unified-20261229/reports/da-manifest.json).
- Couleurs : `PASS_SOFTWARE_ONLY`, 177 contrôles, 467 couleurs canoniques et 40 fichiers ; contre-tests couleur/DA 8/8. [Rapport](../tests/mission-2-unified-20261229/reports/color-scope.json).
- Syntaxe complète : 74/74 fichiers, ordre exact des deux HTML, 12 scripts classiques et 8 scripts M2, aucun doublon, HTML identiques. Syntaxe historique : 13/13 et 12/12. [Rapport](../tests/mission-2-20261229/reports/syntax.json).
- Préservation : `PASS_PARTIAL_SOFTWARE_ONLY`, 229 fichiers communs, 180 fichiers protégés inchangés, 32 changements autorisés et 14 ajouts autorisés, sans suppression ni changement inattendu. [Rapport](../tests/mission-2-20261229/reports/preservation.json).
- SHA-256 : `PASS_PARTIAL_SOFTWARE_ONLY`, 247 entrées, 242 empreintes vérifiées, cinq absences autorisées et zéro divergence. [Rapport](../tests/mission-2-full-20261229/reports/sha256sums.json). Les cinq WAV absents des deux copies locales restent un statut partiel, pas une validation de leur contenu distant.
- Non-régression sur copie jetable : 21 fichiers identiques, village 45/45, sound-design 98/98 et door-entry 28/28. [Rapport](../tests/mission-2-20261229/reports/non-regression.json).
- Publication Git : `PASS_REMOTE_METADATA`, 66/66 blobs pré-documentaires identiques par SHA Git et taille, sans chemin manquant ou divergence. Les cinq WAV correspondent à la baseline et au code HEAD, soit 10/10 comparaisons. Les deux HTML ont le même blob distant `95ad43224dedb6bde2032611be8aef2277ae7372`, 16 255 octets. [Preuve de publication](../tests/mission-2-unified-20261229/reports/publication.json).
- Pages : `PARTIAL_PAGES_EXTRACTED_TEXT`. Les deux adresses s’ouvrent avec le titre « Le Fléau du Sang Noir : Missions 1 et 2 ». Leurs textes extraits sont identiques, 2 241 caractères et 2 350 octets UTF-8, SHA-256 `995e02ae8598bc01755667bd2d82c2c28d8feea87d18d112dfd85ff2c285b3fc`, avec six marqueurs visibles communs. Le HTML brut, les CSS, JavaScript et assets servis ne sont pas comparés; `runtimeDeploymentProven` reste `false`. Un texte dynamique « Error creating WebGL context » apparaît dans la sortie de l’extracteur, sans valeur de test navigateur ni de défaut confirmé chez Ryan.

DOM, canvas 2D, WebGLRenderer, horloge, capture du pointeur et Web Audio sont simulés dans les tests Node. Aucun vrai navigateur automatisé, rendu GPU, capture navigateur, FPS, frame time, mesure mémoire, écoute réelle ou playtest humain n’est validé.

## Les 19 contrôles

1. Conformité à la demande : PASS logiciel. Le retour après le boss et le Cœur emprunte les transitions de retour existantes au lieu de téléporter au village. Le rite déclenche un fondu au noir avant le relais. La clef de chapelle, ses targets et `#exit-path` sont supprimés sans supprimer les autres interactions. Le dessin et la fresque sont remplacés, le chandelier central est retiré et les surfaces marchables M1/M2 utilisent des planchers non noirs. Les futurs décors doivent reprendre la règle documentée. La validation artistique reste aux contrôles 8 et 9.
2. Périmètre du diff : PASS pour le rejeu final logiciel. Chaque changement ou ajout doit figurer dans `candidate-paths.txt`. Aucun fichier Unreal, M3/M4 ou de l’ancienne copie Desktop n’est autorisé. Toute suppression ou tout changement hors liste fait échouer la préservation. Le rapport final et la liste de chemins sont les preuves, sans nombre global ambigu. Les sept sources PNG sont représentées par des wrappers SVG texte avec data URI Base64, sans changement de pixels, pour éviter la corruption binaire du connecteur. Les tests vérifient les octets PNG décodés et `SHA256SUMS.txt` vérifie les wrappers texte.
3. Tests sur la version exacte : PASS pour les tests logiciels. Les suites ont été rejouées sur le candidat ; l’empreinte des 22 fichiers runtime et les SHA-256 finaux identifient la version vérifiée. Les changements documentaires ultérieurs ne modifient pas ce runtime. Le vrai navigateur reste bloqué au contrôle 7.
4. Compteurs sans ambiguïté : PASS. Tests, contrôles, textures, opérations et mutants sont rapportés séparément. Les mutants sont des méta-contrôles et ne sont ajoutés à aucun score du jeu. Aucun total additionnant des périmètres différents n’est revendiqué.
5. Invariants du projet : PASS statique et Node. Three.js, les 33 frames, les palettes et assets gelés, le Sang Noir `#000000`, les cinq Rôdeurs principaux à 45 PV, les deux invocations et la Mère à 450 PV sont couverts par les rapports de restauration, syntaxe, couleurs et préservation. Aucun kill requis, FPS, arme à feu ou voix n’est ajouté. Le rendu réel reste bloqué.
6. Pipeline DA et documentation : BLOQUÉ partiellement. Les contrôles logiciels DA, couleurs, manifeste embarqué et documentation passent dans leur périmètre. Le manifeste 1.7.0 reste `BLOCKED_PENDING_RYAN_FOR_ACTOR_AND_CHOEUR_DECLARATIONS`, avec `complete: false`, pour `mission-2-actors` et `mission-2-choeur-ecorche`.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de vrai navigateur avec WebGL, console et réseau n’est disponible. Les simulations Node ne satisfont pas ce contrôle.
8. Inspection visuelle réelle : BLOQUÉ. Les rasters natifs et la planche logicielle ont été inspectés, mais aucune capture navigateur avant/après depuis des points de vue comparables n’est disponible pour le dessin, la fresque, le chandelier, le fondu et les sols éclairés.
9. Cohérence visuelle globale : BLOQUÉ. Aucun ensemble de captures réelles ne permet de juger les décors, personnages, effets, HUD, transitions, échelles, palettes, ombres et lisibilité. L’absence de pixel noir est mesurée dans les rasters des surfaces marchables, pas dans le rendu éclairé à l’écran.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l’exploration réelle. Les transitions de retour, checkpoints, relais, PV, fioles et inventaire passent sous Node. Aucun parcours réel intérieur/extérieur n’a été observé.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Les déplacements, interactions, combats et transitions sont exercés par les vrais noyaux et runtimes sous Node avec API simulées. La capture réelle du pointeur, les entrées physiques, les collisions affichées et le parcours WebGL ne sont pas exercés.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time et mémoire ne sont pas mesurés sur le PC cible. Les erreurs réseau d’un vrai navigateur ne sont pas relevées.
13. Publication réelle : BLOQUÉ partiellement. Ryan a autorisé le push. Les neuf commits, leur HEAD, leurs chemins, les 66 blobs pré-documentaires, les deux HTML et les cinq WAV sont vérifiés sur `main`. Les deux pages Pages s’ouvrent et leurs textes extraits sont identiques avec six marqueurs. Le HTML brut, les CSS, JavaScript et assets effectivement servis ne peuvent pas être comparés avec les outils disponibles; `runtimeDeploymentProven` reste `false`. Le commit documentaire final et ses cinq blobs sont revérifiés séparément après push.
14. Correction et contre-test : PASS. Les sept corrections ont des tests dédiés et des mutants. Les contre-tests logique 14/14, relais 4/4, menu 11/11, scripts 7/7, corrections M1 7/7 et visuels 9/9 passent. Un échec de scope couleur causé par deux littéraux dans le contre-test visuel a été corrigé par construction dynamique, puis couleur/DA 8/8 et visuel 9/9 ont été rejoués avec succès. Aucun échec courant reproductible ne reste ouvert.
15. Rapport de preuve : PASS pour les commits exacts, avec la limite Pages du contrôle 13. Ce rapport et [publication.json](../tests/mission-2-unified-20261229/reports/publication.json) relient la baseline, les neuf commits, le runtime, les commandes, les compteurs, les blobs et les limites. Le SHA du commit documentaire final n’est pas auto-référencé; sa vérification après push est distinguée dans la restitution.
16. Restitution concise : PASS. La réponse finale utilise exactement `Constat`, `Cause probable`, `Action`, `Validation` et `Reste à tester`, en distinguant la publication Git vérifiée, le Pages partiel et les validations humaines restantes.
17. Demande humaine minimale : PASS. Seuls le jugement artistique, le parcours réel, l’écoute, les performances et les arbitrages DA sont listés comme validations humaines. Les outils techniques manquants restent des blocages explicites, pas des substituts de playtest.
18. Mémoire durable : PASS. Les règles durables remplacées ou nouvelles ont été consignées dans le sujet `gallia-horror`. Aucun HEAD, hash de commit ou état de déploiement n’y a été enregistré.
19. Feedback perceptible des coups : NON APPLICABLE justifié. Ce lot ne modifie ni flash, ni recul, ni particules, ni synchronisation des coups. Les changements visuels portent sur le dessin, la fresque, le chandelier, le fondu et les sols, couverts par les contrôles 7 à 9. Ce NON APPLICABLE ne vaut pas validation du feedback de combat existant.

## Journal minimal

- Version auditée : baseline `7ee5dfd2c43dd18fe0dd808e258840c46c90e87e`, neuf commits jusqu’au code HEAD `e8c2c297d38eaafe51e34576b4c260022864dca1`, runtime `b1f7a960f4438d887a30d1745a85745afc415002`, empreinte `1fba98f3fc276e52b9b9cfb0044abfe850c2625177274e17e237daf1f8765521`. Le commit documentaire final est vérifié séparément après push.
- Contrôles PASS : 1, 2, 3, 4, 5, 14, 15, 16, 17 et 18.
- Contrôles ÉCHEC : aucun restant dans les suites courantes après correction du harnais de scope.
- Contrôles BLOQUÉ : 6, 7, 8, 9, 10, 11, 12 et 13. Causes : arbitrage DA, absence de vrai navigateur et de captures, exploration et mesures non réalisées, comparaison Pages incomplète.
- Contrôles NON APPLICABLE : 19, car aucun feedback de coup n’est modifié.
- Preuves et captures : rapports JSON liés ci-dessus, 66/66 blobs pré-documentaires, 10/10 comparaisons WAV, deux blobs HTML identiques, textes Pages extraits identiques et planche logicielle inspectée. Aucune capture navigateur.
- Validations humaines encore nécessaires : dessin, fresque et sols dans le rendu réel ; retour à pied et fondu ; visibilité des sols sous lanterne et brouillard ; écoute du mix ; performances sur PC ; arbitrages DA acteurs et Chœur.

## Évolutions de l’audit proposées à Ryan

- Disposer d’un vrai navigateur automatisé avec WebGL, console, réseau et captures pour exécuter les contrôles 7 à 12 sans les confondre avec des simulations.
- Outiller la comparaison octet par octet des JavaScript et assets servis par Pages lors d’une publication autorisée, afin de ne pas assimiler une ouverture HTML à une validation complète du déploiement.
