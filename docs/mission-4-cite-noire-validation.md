# Mission 4 : La Cité-Noire, preuve et audit post-travail

## Versions auditées

- Runtime du décor et contrôleur applicatif : [`d26b1066a294735d0336f3ef23b503fa0d2bf856`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/d26b1066a294735d0336f3ef23b503fa0d2bf856), 15 fichiers, +4 087/−71 lignes.
- Coquille jouable PC, manette et tactile : [`0bdd27b2add9f0c531e9b702b5056bdb7dbf3df9`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/0bdd27b2add9f0c531e9b702b5056bdb7dbf3df9), 19 fichiers, +2 272 lignes.
- Base distante présente avant ces deux pushes : [`b16cd02a96945f179bcc7b33d286b491b5413d78`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b16cd02a96945f179bcc7b33d286b491b5413d78).
- Commit concurrent postérieur : [`537abc7579382f37ab064ef2d661878183358770`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/537abc7579382f37ab064ef2d661878183358770). Ces deux commits concernent la mission 1 ; leurs modifications et leurs lignes de `SHA256SUMS.txt` sont préservées.
- Le présent lot documentaire ne contient pas le SHA de son propre commit, pour éviter une auto-référence impossible. Le HEAD de `main` doit être relu après publication.

## Constat

La mission 4 dispose maintenant d’une page Three.js et d’un contrôleur applicatif reliant le monde, les entités, le jeu, les saisies, l’audio et l’interface. Le parcours logiciel couvre les quatre quartiers, les objectifs dans plusieurs ordres, Rovan et sa protection, le Boucher, le Nœud de chair, le rite, le Combo de Sang, les pantins, la sortie par double saut, les morts, les sauvegardes et la fin. La durée canonique de 50 minutes n’a pas été chronométrée.

Le décor demandé a été fortement détaillé : colombages, toits, descentes de gouttière, chaînes et crocs, enseignes, affiches, étagères, bougies, rouleaux, grilles ajourées, flux, débris immersés, flaques, feux et étoiles instanciées. Les contacts au sol, aux murs et entre les pièces ont fait l’objet de contre-tests logiciels.

## Cause probable

Les précédents commits contenaient les modules de la mission, mais pas la coquille HTML/CSS ni le contrôleur applicatif publiés ici. Le monde restait aussi moins dense et plusieurs contacts décoratifs ou resets visuels n’étaient pas couverts. Les ajouts de `world.js`, `app.js`, de la coquille et de leurs tests ferment cette lacune logicielle.

Cette cause explique l’état du code, pas le rendu réel : aucun navigateur automatisé avec WebGL n’est disponible dans l’environnement.

## Action

- Publier le décor Three.js détaillé, le contrôleur applicatif, le manifeste DA, la planche et les tests associés dans `d26b106`.
- Publier la page, le CSS, le bootstrap, les commandes et la campagne complète dans `0bdd27b`.
- Conserver les collisions, objectifs, dialogues, équilibrages, commandes, la protection de Rovan, le combat rapproché et le Sang Noir strictement `#000000`.
- Conserver les 24 textures procédurales via `pixelTexture()`/`px()`, Bayer 4×4, nearest-neighbor sans mipmaps, les palettes existantes et les assets gelés. Les étoiles restent en `InstancedMesh`, sans ajout de `Points` dans `world.js`.
- Encoder la planche PNG en Base64 texte pour éviter toute corruption par les connecteurs GitHub texte, avec double empreinte du texte encodé et du PNG décodé.
- Documenter les résultats, les limites et les 19 contrôles sans modifier silencieusement l’ancienne référence `AGENTS.md`, qui mentionne encore 18 contrôles.

## Validation logicielle exécutée

Commande principale, exécutée sur les fichiers dont les blobs sont ensuite devenus ceux des commits ci-dessus :

`bash tests/mission-4/run-all.sh`

Résultat : code de sortie **0**, **25/25 vérifications syntaxiques**, **10/10 suites**, **219/219 contrôles logiciels**, **0 échec**. Les avertissements `UNDICI-EHPA` de Node sont des avertissements d’environnement, pas des échecs de tests.

- Contenu et canon : 35/35.
- Combat : 29/29.
- Direction artistique : 13/13.
- Entités : 21/21.
- Jeu et parcours : 24/24.
- Saisies PC, manette et tactiles simulées : 25/25.
- Audio simulé : 18/18.
- Monde Three.js sous Node : 20/20.
- Application : 23/23.
- Coquille HTML/CSS : 11/11.

Preuves : [`summary.json`](../tests/mission-4/reports/current/summary.json), [`run-all.log`](../tests/mission-4/reports/current/run-all.log), [`syntax.log`](../tests/mission-4/reports/current/syntax.log), [`world.json`](../tests/mission-4/reports/world.json), [`app.json`](../tests/mission-4/reports/app.json), [`da.json`](../tests/mission-4/reports/da.json) et [`shell.json`](../tests/mission-4/reports/shell.json).

Ces **219 contrôles fonctionnels** et les **25 contrôles syntaxiques** ne sont pas additionnés aux **19 méta-contrôles** ci-dessous.

### Géométrie et contenu mesurés sous Node

- Monde à la construction : 429 meshes, 155 496 triangles, 2 `Points`, 836 instances, 147 identifiants logiques, 24 textures, 27 batches et 4 919 sources masquées comparées.
- Monde après synchronisation : 411 meshes, 155 122 triangles, mêmes 2 `Points`, 836 instances, 147 identifiants, 24 textures et 27 batches.
- Entités : 36 acteurs, 997 meshes, 30 126 triangles, 36 télégraphes, 10 acteurs protégés et 23 meshes de première personne.
- Contacts décoratifs : 24 descentes de gouttière, 2 pierres à aiguiser, 4 clous d’affiche, 14 débris immersés, 24 extrémités de chaînes de rivière, 2 fixations de carte, 12 rayons de poulie et 8 têtes de charnière, avec 0 détachement détecté dans le harnais.
- Coquille : 13 scripts classiques locaux dans l’ordre, 99 IDs HTML dont 91 requis, 9 actions tactiles et 19 couleurs CSS appartenant à la palette du monde.

Ces nombres mesurent la géométrie et le DOM simulé. Ils ne mesurent ni FPS, ni frame time, ni mémoire GPU.

### Direction artistique et empreintes

Les 24 textures totalisent 19 644 opérations. Les tests vérifient les palettes, le Bayer 4×4, le déterminisme de deux builds, le cache, `NearestFilter`, l’absence de mipmaps et le Sang Noir strict. La planche logicielle a été rouverte et inspectée : pavés, briques, tuiles, cathédrale, affiche PORTEUR, flaque, particule, Nœud, signal rouge, feux et lanterne sont lisibles logiciellement. Le bois, le métal, le tissu, la fenêtre et l’eau d’égout restent très sombres ; leur rendu opaque sous la lanterne ne peut pas être jugé hors WebGL.

Preuves : [`da-inspection.json`](../tests/mission-4/reports/da-inspection.json), [`mission-4-textures.svg`](../mission-4-cite-noire/assets/mission-4-textures.svg) et [`mission-4-textures-contact.png.base64`](../tests/mission-4/reports/mission-4-textures-contact.png.base64).

Empreintes SHA-256 clés :

- `world.js` : `8baaac5b93c637904c9b3bcf409f3b4f221c5457e2d5e03eab3d156a5aedbe2c`.
- `app.js` : `e19a872f8bcbbc7159bbc8fca6eb98386041b14c64da859952b004ed113ae044`.
- HTML : `2945b15e905f950396c703660473a0bbc443acc3fc20cfcb989fbbabb916147c`.
- CSS : `0948187b66fe11caab4c1ed93ab1b7c8de115c236d278f2bd59d1ee022715f2c`.
- Manifeste DA : `e5d0ef93b7ae12843786af751edad0e1d38bcad6050b8135d1a29cef5f480fb9`.
- Planche SVG : `e7d5f0f4d3235245dfeaffdae89a064325dc3d2e276031fe1d423d43439d4864`.
- PNG décodé : `a86fc7f62b724dd35762f473e3e09e9c8b19bf448fe4df327eb58a54fc2e7a79`.
- Texte Base64 : `1b05030cae8dec70758f44205404f1477bfde3d39bcf40334773c5487555f83a`.

Le aller-retour Base64 a été décodé localement et correspond octet pour octet au PNG de 22 546 octets. Les 15 blobs de `d26b106` et les 19 blobs de `0bdd27b` ont été relus sur GitHub : empreintes Git et textes distants identiques aux fichiers testés.

## Publication réelle

Les premières ouvertures entre 14:57 et 15:01 UTC renvoyaient 404 pendant que les [runs Pages Actions](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/actions) étaient sérialisés. Les runs #85 et #86 ont été annulés par les pushes suivants ; le run #87 s’est terminé avec le statut « completed successfully » en 2 min 51 s, observable à 15:02:55 UTC.

À 15:02:55 UTC, [la page mission 4](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4-Cite-Noire.html) est servie avec le titre « Le Fléau du Sang Noir : Mission 4, La Cité-Noire ». À 15:03:13 UTC puis lors du contre-test du journal, les contenus servis sont **exactement identiques** aux fichiers locaux et aux blobs GitHub pour :

- `tests/mission-4/reports/current/summary.json`, 1 533 caractères, dont les totaux 219/219 ;
- `tests/mission-4/reports/shell.json` ;
- `tests/mission-4/reports/da-inspection.json` ;
- `tests/mission-4/reports/current/run-all.log`, 1 932 caractères, avec `Campaign status: 0` ;
- `mission-4-cite-noire/css/mission-4.css`.

Le HTML est seulement renvoyé sous forme de texte extrait de 2 821 caractères, avec les marqueurs « La Cité-Noire », « Mission IV · Three.js » et « F3 · Diagnostic local ». Ce n’est pas une comparaison du HTML brut. Dans l’environnement du lecteur de page, le bootstrap affiche « La mission n’a pas pu démarrer. » et « Error creating WebGL context. » : cela observe le chemin d’erreur sans contexte WebGL, pas un rendu du jeu validé.

Les URL de `app.js`, `bootstrap.js`, `world.js` et du PNG Base64 sont refusées par l’outil pour type de fichier non lisible. Aucun JavaScript servi n’a donc pu être comparé exactement. La publication est prouvée partiellement, mais le contrôle 13 exigeant la comparaison des HTML, CSS, JavaScript et assets reste **BLOQUÉ**, pas `PASS`.

## Audit des 19 contrôles

1. **PASS, conformité à la demande.** La mission 4 est assemblée en Three.js avec son parcours logiciel, ses trois modes de saisie et un décor fortement détaillé. Les ajouts de décor sont dans la demande explicite de Ryan. Les couleurs réutilisent les palettes déclarées. Le rendu et la durée réelle restent séparément bloqués ou à arbitrer.
2. **PASS, périmètre du diff.** Les 15 fichiers de `d26b106`, les 19 de `0bdd27b` et le présent lot documentaire ont été relus. Aucun fichier de code de la mission 1 n’est modifié par ces commits. Les commits concurrents `b16cd02` et `537abc7`, ainsi que leurs mises à jour de `SHA256SUMS.txt`, sont préservés. L’ancien dossier Desktop n’a pas été consulté.
3. **PASS, tests sur la version exacte.** La campagne ci-dessus porte sur les fichiers locaux dont les textes et blobs ont été comparés exactement aux deux commits publiés. Les rapports et journaux sont conservés dans `tests/mission-4/reports/`.
4. **PASS, compteurs sans ambiguïté.** Les 25 contrôles syntaxiques, les 219 contrôles logiciels répartis en dix suites et les 19 méta-contrôles mesurent des choses différentes et ne sont pas additionnés.
5. **PASS, invariants du projet, portée statique et logicielle.** Les tests vérifient le canon de la mission 4, Rovan protégé, l’absence de kill normal requis, de FPS, d’arme à feu et de voix, ainsi que le Sang Noir `#000000`. Aucun asset gelé, frame de la mission 1, palette commune ou ordre des 12 scripts de la mission 1 n’est modifié par ce diff. Les cinq Rôdeurs de 45 PV, les deux invocations, le boss de 450 PV et le correctif de souris de la mission 1 sont hors de ce diff et préservés.
6. **PASS, pipeline DA et documentation.** Le manifeste mission 4 déclare les 24 textures et 10 assets géométriques, leurs sources et empreintes. Les 13/13 contrôles DA passent. `README.md`, le présent rapport et `SHA256SUMS.txt` sont mis à jour ciblément. `docs/DA-PIPELINE.md` et le manifeste commun ne sont pas modifiés.
7. **BLOQUÉ, vrai navigateur automatisé.** Aucun navigateur pilotable avec WebGL, console et captures n’est disponible ; les exécutables Chromium/Firefox et Playwright, Puppeteer ou Selenium sont absents de l’environnement de test. Le lecteur de page affiche « Error creating WebGL context. » et ne fournit ni console ni capture. Les simulations et cette ouverture ne satisfont pas ce contrôle.
8. **BLOQUÉ, inspection visuelle réelle.** Aucune capture navigateur avant/après depuis des points de vue comparables n’est disponible. La planche logicielle est seulement une preuve complémentaire.
9. **BLOQUÉ, cohérence visuelle globale.** L’éclairage, les ombres, les intersections à l’écran, le HUD réel, les transitions, les proportions perçues et l’unité 16 bits ne peuvent pas être jugés sans captures du jeu complet.
10. **PASS, cohérence du monde et continuité des états, portée logicielle.** Les suites monde 20/20, entités 21/21, jeu 24/24 et application 23/23 couvrent objectifs, portes, récompenses, Rovan, fuite, morts, respawns, sauvegardes, resets, crocs, chaînes, particules et états visibles. Le rendu navigateur reste bloqué au contrôle 7.
11. **PASS, parcours fonctionnel automatisé, portée logicielle.** Déplacements, double saut, dash, collisions, interactions, dialogues, choix, combat, contres, progression dans quatre ordres, rite, récompense, sortie et fin sont exercés sous Node. Le pointer lock natif et les périphériques physiques ne sont pas simulés comme s’ils étaient réels.
12. **BLOQUÉ, performance et chargement.** FPS, frame time, mémoire, temps de chargement GPU et erreurs réseau dans un vrai navigateur sont **non mesurés**. Les comptes de triangles et de meshes ne sont pas des mesures de performance.
13. **BLOQUÉ, publication réelle, preuve partielle.** Les commits, diffs et 34 blobs sont vérifiés. Après la fin du run Pages #87, la page est servie et cinq fichiers sont comparés exactement, dont le CSS et les preuves JSON/journal. Le HTML brut et les JavaScript servis ne peuvent pas être comparés avec l’outil disponible ; les assets binarisés sont refusés. Le déploiement complet exigé par ce contrôle n’est donc pas déclaré réussi.
14. **PASS, correction et contre-test.** Les contacts décoratifs, chaînes, animations, resets des crocs et de la session visuelle ont des contre-tests dans `test-world.js` et `test-app.js`. La campagne complète est rejouée après ces corrections : 0 échec connu reproductible ne reste ouvert dans le périmètre logiciel.
15. **PASS, rapport de preuve.** Le présent document identifie les commits runtime et coquille exacts, les commandes, les résultats, les empreintes, les preuves et les limites. Il distingue audit statique, simulation, navigateur réel, écoute réelle et playtest humain. Le HEAD du lot documentaire est à relire séparément après push.
16. **PASS, restitution concise.** Les sections Constat, Cause probable, Action, Validation et Reste à tester structurent ce rapport et la réponse finale, sans présenter les simulations comme un playtest.
17. **PASS, demande humaine minimale.** Seuls le jugement artistique, l’écoute, l’équilibrage et le ressenti restent soumis à Ryan. Les contrôles techniques bloqués ne sont pas transformés en playtest humain.
18. **NON APPLICABLE, mémoire durable.** Aucune nouvelle préférence, interdiction ou règle réutilisable n’a été confirmée pendant cette revue. Knowledge a été consulté, mais aucun HEAD, hash ou état de déploiement n’y est figé et aucune règle n’est ajoutée sans accord.
19. **BLOQUÉ, feedback perceptible des coups.** Le contrôleur et les resets visuel/particulaire sont publiés, mais aucune capture WebGL avant/après avec console et repères temporels n’est disponible. La visibilité réelle du flash, du recul et des particules, sans déplacement logique induit, reste donc non validée.

## Journal minimal de fin d’audit

- Version et commits audités : runtime `d26b1066a294735d0336f3ef23b503fa0d2bf856`, coquille `0bdd27b2add9f0c531e9b702b5056bdb7dbf3df9`, commits concurrents de mission 1 préservés `b16cd02a96945f179bcc7b33d286b491b5413d78` et `537abc7579382f37ab064ef2d661878183358770`.
- Contrôles `PASS` : 1, 2, 3, 4, 5, 6, 10, 11, 14, 15, 16 et 17, soit 12 contrôles avec les portées précisées ci-dessus.
- Contrôles `ÉCHEC` et corrections : aucun échec technique reproductible ouvert dans les tests exécutés.
- Contrôles `BLOQUÉ` : 7, 8, 9, 12 et 19 pour absence de vrai navigateur/WebGL/captures/mesures ; 13 parce que la publication Pages est prouvée partiellement mais que le HTML brut, les JavaScript servis et tous les assets ne peuvent pas être comparés exactement.
- Contrôles `NON APPLICABLE` : 18, aucune nouvelle donnée durable confirmée à enregistrer.
- Preuves et captures : rapports Node et planche logicielle liés ci-dessus. Aucune capture de vrai navigateur n’est revendiquée.
- Validations humaines encore nécessaires : jugement du décor et des textures sombres, écoute du mix, équilibrage, sensation de combat, durée et confort tactile après disposition d’un build réellement exécutable.
- Évolution de l’audit à proposer à Ryan : ajouter un contrôle permanent des contacts décoratifs dans la scène complète, avec descentes de gouttière et chaînes comme exemples. Cette extension n’est pas intégrée sans son accord.
- Contradiction documentaire signalée : `AGENTS.md` mentionne encore 18 contrôles alors que le skill et la checklist validée en imposent 19. Les 19 sont exécutés ici sans modification silencieuse de cette référence.

## Reste à tester

### Contrôles techniques toujours bloqués

Un vrai navigateur automatisé doit encore exécuter la page exacte avec WebGL, relever la console et les requêtes, capturer des points de vue comparables, mesurer le chargement et les performances, puis comparer les fichiers réellement servis. Le pointer lock physique, le multi-touch réel et le feedback visuel des coups restent également à valider techniquement. Ces blocages ne sont pas transférés à Ryan comme un playtest de substitution.

### Arbitrages humains séparés

Lorsque le build sera réellement exécutable, Ryan pourra juger le niveau de détail et la lisibilité des matières sombres, l’unité 16 bits, le mix audio, l’équilibrage, la sensation du Combo de Sang et du Boucher, la durée du parcours et le confort PC/manette/tactile. Aucune de ces validations humaines n’est présumée acquise par les 219 contrôles logiciels.
