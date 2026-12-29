# Audit post-travail : slice 3 des missions 3 et 4

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles, sur la
version réellement publiée, avant tout playtest humain.

## Version auditée

- Noyau, runtime, monde de la mission 3 : commit [4e3fe8d](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/4e3fe8d941c40517f691b8d94423e8ee1b0d02df).
- Tests Node et monde de la mission 4 : commit [b679641](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b679641e6c029c69638bcf47d0a08436133e8dcc).
- Pages racine et README des missions : commit [d96b101](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/d96b1010c4d8e030f35659ef7fbfe8b46037b531).
- README racine et `SHA256SUMS.txt` : commit [daf1fbd](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/daf1fbd4da34517278dcdda312233dd439208f61).
- Le correctif de la liste de palette du test et le présent rapport sont publiés dans le commit suivant, avec la mise à jour de `README.md` et `SHA256SUMS.txt`.
- Pages concernées : `https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission3.html` et `https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4.html`.

Remplacement autorisé explicitement par Ryan : 41 fichiers de l'ancien prototype
M3/M4 ont été supprimés (js et css des deux missions, `tests/mission-3-4-20261229/`
et ses onze rapports, `docs/mission-3-4-20261229-validation.md`). L'ancien
prototype reste récupérable dans l'historique, commits `f788d59` à `084b191`.

## Commandes et mesures réellement exécutées

- `node --check` sur les fichiers JavaScript relus depuis `main` : syntaxe valide.
- `node mission-3-45min/tests/slice3-tests.js` : 286 contrôles réussis, 0 échec.
  Exécuté sur les fichiers relus depuis `main`, puis rejoué après le correctif de palette.
- `node mission-3-45min/tests/slice3-counter-tests.js` : 36 contrôles réussis, 0 échec, rejoué après correctif.
- Empreintes SHA-256 des 11 fichiers de code relus depuis `main` comparées aux sources locales : 11 identiques.
- Extraction des littéraux de couleur dans le HTML, le CSS, le JS et les tests : 46 couleurs distinctes après correctif. 43 sont déclarées dans `docs/da-manifest.json`. `#b52a2d` et `#6f1518` sont absents du manifeste mais déjà présents dans la baseline mission 1 (`mission-1-30min/js/standalone-helpers.js`, table `DIGITIZED_PALETTES`). `#ff0000` n'apparaît que comme contre-test négatif dans `slice3-counter-tests.js`, jamais dans le code du jeu.
- Arbre distant comparé avant/après par SHA de blob : `mission-1-30min/`, `mission-2-40min/`, `assets/`, `Mission 1/`, `AGENTS.md`, `LeFleauDuSangNoir-Mission1-30min.html`, les 13 autres dossiers de `tests/` et les 9 documents `docs/` préservés sont inchangés.
- GitHub Pages : les deux pages racines servent les nouveaux titres et textes ; `mission-3-45min/css/slice3.css` servi est identique au commit (3 743 caractères comparés) ; `mission-3-45min/js/slice3-core.js` servi porte l'en-tête du nouveau noyau ; l'ancien `mission-3-45min/js/boot.js` répond 404.

Ces mesures sont des audits statiques, des tests Node et des ouvertures HTTP.
Elles ne valent ni vrai navigateur, ni WebGL, ni écoute réelle, ni playtest humain.

## Les 19 contrôles

1. Conformité à la demande : PASS. Chantier M3/M4 séparé du chantier M1/M2, pages racine M3/M4, ancien prototype M3/M4 remplacé comme autorisé. La slice 3 est une greybox réversible ; les choix de travail sont listés dans les README et ne sont pas présentés comme du canon.
2. Périmètre du diff : PASS. Seuls les chemins M3/M4, les deux pages racine, `README.md`, `SHA256SUMS.txt` et le présent rapport changent. Aucun accès à l'ancien dossier Desktop. Blobs des fichiers préservés identiques (preuve ci-dessus).
3. Tests sur la version exacte : PASS. Tests et syntaxe exécutés sur les fichiers relus depuis `main`, identité SHA-256 vérifiée, puis rejoués après correctif. Aucun test ignoré dans les deux suites.
4. Compteurs sans ambiguïté : PASS. 286 contrôles de noyau et de données, 36 contre-tests de mutation et de reachabilité, comptés séparément et non additionnés à d'autres chantiers. Ils ne mesurent pas le rendu.
5. Invariants du projet : PASS pour ce périmètre. Sang Noir `signals.black = '#000000'` ; aucun kill obligatoire, progression M3 et M4 testée sans aucun kill ; Rovan jamais ciblatable ; aucun FPS, arme à feu ou voix dans les nouveaux fichiers. Les valeurs propres à la candidate M1 (ordre des 12 scripts, correctif de souris, cinq Rôdeurs de 45 PV, deux invocations, boss de 450 PV) sont hors périmètre et leurs fichiers sont préservés à l'identique.
6. Pipeline DA et documentation : PASS avec réserve consignée. Aucune nouvelle couleur ni nouvel asset raster ; manifeste et `DA-PIPELINE.md` inchangés. Réserve préexistante : `#b52a2d` et `#6f1518` sont des rouges de la baseline M1 absents du manifeste, non déclarés par ce chantier. `SHA256SUMS.txt` régénéré : 41 entrées supprimées, 9 ajoutées, 5 empreintes mises à jour à ce stade, ordre des autres lignes préservé.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de navigateur automatisé disponible dans cet environnement. Aucune console, capture ou requête réseau relevée dans un vrai navigateur.
8. Inspection visuelle réelle : BLOQUÉ. Aucune capture navigateur avant/après disponible.
9. Cohérence visuelle globale : BLOQUÉ. Même cause. La greybox 3D provisoire attend un arbitrage visuel de Ryan, d'autant que la préférence DA actuelle refuse les nouveaux modèles 3D extérieurs pour la candidate M1.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l'exploration réelle. Les transitions logiques (verrous, checkpoints, respawn, sauvegardes, états de Rovan) sont couvertes par les tests Node, mais aucun parcours réel intérieur/extérieur n'a été observé.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Déplacements, collisions, interactions E, capture du pointeur et dialogues réels non exercés. La progression logique complète des deux missions est simulée sous Node, sans kill.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time et mémoire : non mesurés. Erreurs réseau navigateur : non relevées.
13. Publication réelle : BLOQUÉ partiellement. Commit `main`, diff et blobs vérifiés, 15 fichiers relus identiques aux sources. Pages attendue puis comparée : HTML (titres et textes) et CSS identique, en-tête du noyau conforme, ancien fichier 404. La comparaison octet par octet de tous les JavaScript servis n'a pas pu être faite : l'outil d'ouverture d'URL refuse plusieurs `.js` avec « file type cannot be read as text ».
14. Correction et contre-test : PASS. Défaut trouvé pendant l'audit : la liste de palette autorisée de `slice3-tests.js` incluait `#f05a44`, inutilisé dans le jeu. Liste resserrée sur `surface`, `fire`, `#b52a2d` et `#6f1518`, puis 286 et 36 contrôles rejoués verts. Le contre-test `#ff0000` hors palette reste vert. Aucun autre échec connu.
15. Rapport de preuve : PASS. Présent rapport lié aux commits, commandes, résultats, limites ; `README.md` et `SHA256SUMS.txt` mis à jour dans le même commit.
16. Restitution concise : PASS. Message final structuré Constat, Cause probable, Action, Validation, Reste à tester, sans sur-vendre.
17. Demande humaine minimale : PASS. Uniquement les arbitrages et ressentis listés plus bas, avec pages et périmètre précis.
18. Mémoire durable : PASS. Sujet `gallia-horror` mis à jour avec le chantier M3/M4, la décision de remplacement et les limites réutilisables, sans figer HEAD, hashes ou état de déploiement.
19. Feedback perceptible des coups : BLOQUÉ. Le runtime ajoute des télégraphes et un HUD provisoires, mais aucune capture de vrai navigateur avec console et repères temporels n'est disponible.

## Journal minimal

- Version et commit audités : voir « Version auditée ».
- Contrôles PASS : 1, 2, 3, 4, 5, 6 (avec réserve), 14, 15, 16, 17, 18.
- Contrôles ÉCHEC et corrections : un défaut de test corrigé (liste de palette trop large), aucun échec restant.
- Contrôles BLOQUÉ et raison : 7, 8, 9, 10, 11, 12, 19 (pas de vrai navigateur ni de captures dans cet environnement) ; 13 partiellement (comparaison des JavaScript servis limitée par l'outil).
- Contrôles NON APPLICABLE : aucun.
- Preuves et captures : commandes et mesures ci-dessus ; aucune capture navigateur.
- Validations humaines encore nécessaires : voir ci-dessous.

## Validations humaines restantes

- Ouvrir les deux pages Pages après Ctrl+F5, lancer une partie et relever les erreurs console WebGL éventuelles.
- Juger la lisibilité des télégraphes, du HUD provisoire et de la greybox, puis arbitrer les choix de travail listés dans `mission-3-45min/README.md` (chaînes du Gardien, Emprise, bouclier de la Sentinelle, Rovan facultatif pour l'abattoir, deux approches et deux quartiers au lieu du canon complet).
- Écouter le sound design procédural et arbitrer le mix.
- Mesurer les performances sur le PC cible et tester le ressenti du contre et du Combo de Sang.
- Arbitrer la déclaration des rouges `#b52a2d` et `#6f1518` dans `docs/da-manifest.json` et la conformité de la greybox 3D avec la préférence DA actuelle.

## Évolutions de l'audit proposées à Ryan

- Ajouter au contrôle 6 une extraction des littéraux de couleur y compris dans les tests, et vérifier que les listes autorisées correspondent aux couleurs réellement utilisées. Exemple concret : `#f05a44` était autorisé dans `slice3-tests.js` sans être utilisé par le jeu.
- Outiller la comparaison octet par octet des JavaScript servis par Pages pour clore le contrôle 13. Exemple concret : plusieurs `.js` sont refusés par l'outil d'ouverture d'URL disponible.
- Prévoir une suppression groupée en un seul commit. Exemple concret : l'outil disponible ne supprime qu'un fichier par commit, donc 41 commits pour ce remplacement.
