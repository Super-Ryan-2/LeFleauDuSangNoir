# Audit post-travail : campagne unifiée missions 1 et 2

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles, sur la version de code réellement publiée, avant tout playtest humain.

## Version auditée

- Baseline relue avant modification : [53d46a1](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/53d46a1a1045efd105de4260455bc866912e3cc1).
- Helpers : [4a65bd4](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4a65bd4789f4ee6edd4ff33f2b70b16d85df83f8), un fichier.
- Runtime de mission 2 : [24a2896](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/24a2896e5b32213f72c48d8b2600d52d2bff8921), six fichiers.
- Entrée unifiée et relais des missions : [490116b](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/490116ba0f6c57939c1aef06634a880bd20cef59), sept fichiers.
- Tests et documentation : [57b5793](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/57b579326e800f7f1d62e4bab0a5d49217f4f2e9), 47 fichiers. C’est la version de code auditée.
- Le commit documentaire suivant est limité à ce rapport, à la [preuve de publication](../tests/mission-2-unified-20261229/reports/publication.json), au rapport SHA-256 régénéré, au README racine, à `SHA256SUMS.txt` et à la liste de chemins du candidat. Il ne contient ni JavaScript, ni HTML, ni CSS, ni asset.
- Pages : [point d’entrée unifié](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir.html) et [alias de mission 1](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html).

Le transfert unique dépassait la limite mémoire du connecteur. Les mêmes 61 fichiers ont donc été répartis en quatre commits logiques, sans modification de leur contenu. Chaque tête distante a été revérifiée avant le transfert suivant.

## Commandes et mesures réellement exécutées

Les commandes de rejeu sont consignées dans le [guide de la campagne unifiée](../tests/mission-2-unified-20261229/README.md). Elles ont été exécutées depuis la racine du candidat avec Node :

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

Les comparaisons avant/après ont utilisé une copie de la baseline et le candidat, avec les scripts `test_color_scope.js` et `preservation.js`. La non-régression a été rejouée sur une copie jetable de 21 fichiers identiques au candidat.

Résultats distincts, sans addition entre périmètres :

- Logique : 37/37 tests, 1 569 contrôles ; 14/14 mutants détectés.
- Campagne : 9/9 tests, 644 contrôles.
- Relais enveloppé : 10/10 tests, 60 contrôles ; 4/4 mutants du relais détectés.
- Restauration de mission 1 : 74/74 contrôles.
- Menu et intégration : 12/12 tests, 1 464 contrôles ; 11/11 mutants menu détectés avec 22 contrôles.
- Ordre des scripts historiques : 7/7 contrôles du contre-test par permutation.
- Syntaxe complète : 62/62 fichiers. Suites historiques : 13/13 fichiers M2 et 12/12 scripts classiques. Les 12 scripts classiques conservent leur ordre relatif parmi les 20 scripts des deux HTML, qui sont identiques octet pour octet.
- DA logicielle : `PASS_SOFTWARE_ONLY`, 10 551 contrôles, 77 textures et 5 002 opérations. Le rapport reste `complete: false` pour les déclarations acteurs et Chœur bloquées.
- Couleurs : `PASS_SOFTWARE_ONLY`, 111 contrôles, 458 couleurs canoniques sur 31 fichiers, aucune couleur ajoutée dans le périmètre comparé.
- Préservation : 205 fichiers communs comparés, 178 fichiers protégés inchangés, 27 changements autorisés et 16 ajouts autorisés. Aucun changement inattendu et aucune suppression. Cinq WAV absents des deux copies locales ont été vérifiés séparément sur GitHub.
- SHA-256 de la version de code : 225 entrées, 220 empreintes locales vérifiées, cinq absences autorisées, zéro divergence et 42 entrées candidate requises. Le commit documentaire régénère cette liste avec le présent rapport ; les rapports générés restent exclus.
- Non-régression fraîche : village 45/45, sound design 97/97 et entrées de portes 28/28.

Les harnais historiques R3, R4 et R5 n’ont pas été rejoués dans cette passe. Leur échec historique `bloodViews` n’est ni corrigé, ni caché, ni converti en PASS. Il est documenté dans le README racine comme une limite de harnais, pas comme un défaut du jeu confirmé.

Publication vérifiée avec `github_app.list_commits`, `github_app.get_commit` et `github_app.get_file_contents` :

- La tête de code était bien `57b579326e800f7f1d62e4bab0a5d49217f4f2e9` après les quatre transferts.
- L’union des diffs contient exactement les 61 chemins prévus, sans absence, chemin supplémentaire ni doublon.
- Les 61 blobs distants correspondent aux empreintes Git calculées sur le candidat avec l’en-tête `blob <taille>\0` puis SHA-1.
- Les cinq WAV distants conservent leurs blobs et tailles de la baseline.
- Les deux HTML ont le même blob distant `95ad43224dedb6bde2032611be8aef2277ae7372`.

Pages a ensuite servi le titre « Le Fléau du Sang Noir : Missions 1 et 2 » sur les deux adresses. Leurs contenus HTML extraits sont identiques et contiennent les compteurs `PROGRESSION 0/11`, `SECONDAIRES 0/7`, le tutoriel du dash et le panneau F3. Le CSS servi est identique au candidat après normalisation CRLF et suppression des espaces de fin. Le HTML n’est qu’extrait en texte par l’outil. Les JavaScript et assets servis n’ont pas pu être comparés octet par octet. Les mesures et refus sont consignés dans la [preuve de publication](../tests/mission-2-unified-20261229/reports/publication.json).

Ces mesures sont des audits statiques, des tests Node avec DOM, canvas, WebGLRenderer, pointeur et Web Audio simulés, ainsi que des ouvertures HTTP. Elles ne valent ni vrai navigateur, ni rendu GPU, ni écoute réelle, ni mesure de performance, ni playtest humain.

## Les 19 contrôles

1. Conformité à la demande : PASS pour le périmètre arbitré. Le point d’entrée racine et son alias lancent la même campagne. La mission 1 restaurée enchaîne directement sur la mission 2 avec PV et fioles. Les dix zones, Elianor essentielle et non tuable, ses choix répétables, les reliques conservées, le rite, la récompense, le double saut, la sauvegarde, la mort et la chute sont couverts par les vrais noyaux et runtimes sous Node. Les choix provisoires sont documentés comme réversibles. Les deux textes absents ne sont pas inventés et leurs props restent non interactifs.
2. Périmètre du diff : PASS. Les 61 chemins de code, tests et documentation correspondent exactement à la liste autorisée. Aucun fichier Unreal, M3/M4 ou de l’ancien dossier Desktop n’a été modifié. Les 178 fichiers protégés comparés sont inchangés et aucune suppression n’est détectée. Le commit documentaire est séparé et ne touche pas au code.
3. Tests sur la version exacte : PASS pour les tests logiciels exécutés. Les rapports ont été produits sur le candidat, puis les 61 blobs distants ont été déclarés identiques octet pour octet. Les tests réussis, les contre-tests et les harnais non rejoués sont distingués ci-dessus. Le vrai navigateur fait l’objet du contrôle 7 bloqué.
4. Compteurs sans ambiguïté : PASS. Les tests, contrôles, textures, opérations et mutants sont rapportés dans leurs périmètres propres. Les mutants sont des méta-contrôles et ne sont ajoutés à aucun score de tests du jeu. Aucun total global additionnant ces mesures n’est revendiqué.
5. Invariants du projet : PASS statiquement et sous Node. Les 33 frames, les palettes et assets gelés, le Sang Noir `#000000`, l’ordre relatif des 12 scripts, le correctif de souris, les PNJ et dialogues, les cinq Rôdeurs principaux à 45 PV, les deux invocations et la Mère à 450 PV sont couverts par les rapports de restauration, de syntaxe, de couleurs et de préservation. Aucun kill obligatoire, FPS, arme à feu ou voix n’est ajouté. Le rendu réel reste bloqué aux contrôles 7 à 9.
6. Pipeline DA et documentation : BLOQUÉ partiellement. Les contrôles logiciels DA, couleurs, manifeste embarqué, `DA-PIPELINE.md` et empreintes passent dans leur périmètre. Le manifeste 1.6.0 reste toutefois `BLOCKED_PENDING_RYAN_FOR_ACTOR_AND_CHOEUR_DECLARATIONS` avec `complete: false`. Les déclarations `mission-2-actors` et `mission-2-choeur-ecorche`, notamment l’arbitrage des deux rouges existants, attendent Ryan. Aucune déclaration manquante n’est présentée comme validée.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de vrai navigateur automatisé avec WebGL n’est disponible. Aucune console, capture ou requête réseau réelle n’a été relevée. Les simulations Node ne satisfont pas ce contrôle.
8. Inspection visuelle réelle : BLOQUÉ. Aucune capture navigateur avant/après depuis des points de vue comparables n’est disponible.
9. Cohérence visuelle globale : BLOQUÉ. Aucun ensemble de captures réelles ne permet de juger les décors, personnages, effets, HUD, transitions, échelles, palettes, ombres et lisibilité dans le rendu du jeu.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l’exploration réelle. Les états logiques, checkpoints, respawns, sauvegardes, relais de mission et continuités testés passent sous Node, mais aucun parcours réel intérieur/extérieur n’a été observé.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Les déplacements, interactions, dialogues, combats et progression sont exercés par le menu et les runtimes sous Node avec API simulées. La capture réelle du pointeur, les entrées physiques, les collisions affichées et le parcours WebGL ne sont pas exercés.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time et mémoire sont non mesurés sur le PC cible. Les erreurs réseau d’un vrai navigateur sont non relevées.
13. Publication réelle : BLOQUÉ partiellement. Les commits, diffs, 61 blobs et cinq WAV GitHub sont vérifiés. Pages sert les nouveaux HTML extraits et un CSS normalisé identique. La comparaison des JavaScript et assets effectivement servis reste impossible avec l’outil disponible, qui refuse plusieurs URL `.js` avec « file type cannot be read as text ». Une ouverture HTTP ou un blob GitHub n’est pas utilisé seul comme preuve complète.
14. Correction et contre-test : PASS. Les corrections d’intégration couvrent les choix Elianor, les dégâts autoritaires sans double application, l’audio sans doublon, les entrées analogiques, le HUD du boss, F3, la reprise, la sauvegarde et le relais M1/M2. Les contre-tests logique 14/14, relais 4/4, menu 11/11 et scripts 7/7 passent. Aucun échec technique reproductible courant ne reste ouvert. Les anciens harnais non rejoués sont explicitement listés.
15. Rapport de preuve : PASS. Ce rapport est lié aux quatre commits de code et à la preuve de publication. Il distingue audit statique, simulation Node, ouvertures Pages, vrai navigateur, écoute réelle et playtest humain.
16. Restitution concise : PASS. La réponse finale utilise exactement `Constat`, `Cause probable`, `Action`, `Validation` et `Reste à tester`, sans sur-vendre les résultats.
17. Demande humaine minimale : PASS. Seuls les arbitrages DA et éditoriaux, le jugement visuel et audio, les performances et le ressenti réellement humains sont listés comme restants. Les outils techniques manquants sont consignés comme bloqués, pas transformés en substituts de playtest.
18. Mémoire durable : PASS. Le sujet `gallia-horror` a été relu et contient déjà les arbitrages réutilisables de cette campagne. Aucune nouvelle préférence durable n’était à ajouter. Aucun HEAD, hash ou état de déploiement n’a été enregistré dans Knowledge.
19. Feedback perceptible des coups : BLOQUÉ. La mission 2 ajoute des retours de combat provisoires, mais aucune capture de vrai navigateur avec console et repères temporels ne permet de comparer flash, recul et particules avant/après.

## Journal minimal

- Version et commit audités : version de code `57b579326e800f7f1d62e4bab0a5d49217f4f2e9`, précédée des trois commits listés plus haut.
- Contrôles PASS : 1, 2, 3, 4, 5, 14, 15, 16, 17 et 18.
- Contrôles ÉCHEC et corrections : aucun échec restant dans les suites courantes. Les corrections et leurs contre-tests sont listés au contrôle 14.
- Contrôles BLOQUÉ et raison : 6, 7, 8, 9, 10, 11, 12, 13 et 19. Causes : arbitrage DA en attente, absence de vrai navigateur et de captures, mesures non réalisées, exploration réelle non observée et comparaison Pages incomplète.
- Contrôles NON APPLICABLE : aucun.
- Preuves et captures : rapports JSON liés au guide de tests et preuve de publication. Aucune capture navigateur.
- Validations humaines encore nécessaires : arbitrages DA et textes absents, inspection visuelle, écoute du mix, performances sur PC et ressenti des choix provisoires.
- Évolutions de l’audit à proposer à Ryan : voir ci-dessous.

## Validations humaines restantes

- Arbitrer les déclarations DA `mission-2-actors` et `mission-2-choeur-ecorche`, notamment les deux rouges existants encore hors manifeste.
- Fournir les textes intégraux de la page du couronnement et de la lettre de la galerie est si ces props doivent devenir interactifs. Aucun texte n’a été inventé.
- Juger dans le rendu réel les assets procéduraux provisoires, la gravité, les plateformes, les placements, la boucle du boss, les checkpoints, le HUD et les retours de coups.
- Écouter le mix procédural et arbitrer les niveaux. Les tests Web Audio simulés ne valident pas le rendu perçu.
- Mesurer chargement, FPS, frame time et mémoire sur le PC cible, puis juger la durée et le ressenti de la campagne.

## Évolutions de l’audit proposées à Ryan

- Ajouter au contrôle 5 une vérification des harnais historiques lorsqu’un point d’entrée gagne des scripts. Exemple concret : deux harnais exigeaient exactement 12 scripts et échouaient sur les 20 scripts légitimes. Ils vérifient maintenant les 12 scripts classiques dans leur ordre relatif, et le contre-test par permutation passe 7/7. Cette référence d’audit n’est pas modifiée sans accord.
- Outiller la comparaison octet par octet des JavaScript et assets servis par Pages pour clore le contrôle 13. Exemple concret : `menu-prologue-init.js`, `mission-2-campaign.js` et `mission-2-runtime.js` sont refusés par l’outil d’ouverture d’URL disponible.
- Disposer d’un vrai navigateur automatisé avec WebGL, console, réseau et captures pour exécuter les contrôles 7 à 12 et 19 sans les confondre avec des simulations.
