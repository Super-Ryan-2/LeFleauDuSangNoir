# Audit post-travail : slice 3 des missions 3 et 4

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles, avant
tout playtest humain. Il distingue les preuves logicielles, la publication et
les contrôles qui n'ont pas pu être exécutés.

## Version auditée

- Code, correctifs et tests : commit [`df1742c588ab7ab505002f373ff75fb11394795e`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/df1742c588ab7ab505002f373ff75fb11394795e), « Corrige les collisions, les entrées et les soutiens de la slice 3 ».
- Le commit contient six fichiers modifiés, avec 375 ajouts et 17 suppressions : `slice3-core.js`, `slice3-render.js`, `mission-3-world.js`, `slice3-tests.js` et les deux README de mission.
- Le présent rapport, le `README.md` racine et `SHA256SUMS.txt` forment un lot documentaire séparé. Le HEAD de `main` fait foi pour l'identifiant de ce second commit ; le rapport ne s'auto-référence pas.
- Pages concernées : [mission 3](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission3.html) et [mission 4](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4.html).

La candidate reste une greybox PC réversible. Les missions 3 et 4 ne sont pas
entièrement terminées, paufinées et validées : les durées de 45 et 50 minutes,
le tactile, le rendu réel, l'audio perçu, les performances et plusieurs
arbitrages de design restent ouverts.

## Défauts reproduits puis corrigés

Le harnais A/B externe a produit 1 réussite et 14 échecs sur la baseline, puis
15 réussites et 0 échec sur la candidate. Les 14 échecs reproductibles sont :

1. Entrée Combo simultanée souris et clavier : une attaque fantôme sur une frame longue, avec un score de 964 au lieu de 982. Les deux sources sont maintenant consommées avant le OU logique.
2. Fiole M3 : mesh visible après ramassage, états `[true,true,true]` au lieu de `[true,false,true]`. Le drapeau `catacombFioleTaken` masque le mesh et le respawn le restaure.
3. Épée à travers un mur : 480 PV au lieu des 500 PV du témoin. La frappe joueur exige une ligne de visée ; seul le collider propre de la barricade visée est ignoré. Les témoins du même côté et la barricade frappable passent.
4. Sol ennemi : téléportation sur une plateforme depuis dessous, avec `y = 0,4`. La résolution utilise `previousY`, `wasGrounded`, les franchissements, le ressaut borné et le snap descendant. L'atterrissage depuis dessus reste couvert.
5. Emprise pendant la fin du dash : `dashTime = 0,05` au lieu de 0, ce qui figeait le dash et empêchait les deux coups sur l'ancre. Une emprise acceptée interrompt maintenant `dashTime`.
6. Choriste : auto-soin de 40 à 55 PV. La sélection des alliés exclut désormais son propre identifiant.
7. Choriste sans allié : nouvel auto-soin de secours de 40 à 55 PV après disparition de l'allié. Aucun autre cible de secours n'est inventée.
8. Choriste pendant Combo2 : état `heal` au lieu de `chase`. Combo2 interrompt comme l'épée et Combo1. Le témoin du troisième coup du Combo conserve l'état `heal`, `interruptLock = 0` et `interrupted = false`.
9. HUD après la fin M3 : « Sortie disponible » au lieu de « Mission terminée ». Le libellé suit maintenant le drapeau de fin de la mission.
10. Répétition F : la lanterne se rallume pendant la pression maintenue, intensité 1,1 au lieu de 0.
11. Répétition M : le son se réactive pendant la pression maintenue, `true` au lieu de `false`.
12. Répétition Échap : la pause se referme pendant la pression maintenue, `false` au lieu de `true`.
13. Répétition J : le journal se referme pendant la pression maintenue, `false` au lieu de `true`.
14. Répétition E : une page de dialogue défile seule pendant la pression maintenue. Les répétitions sont ignorées dans le journal et les dialogues.

Le verrou de trois secondes du Choriste après interruption, l'invulnérabilité du
début du dash, le troisième coup du Combo et les témoins de combat du même côté
sont préservés. La Sentinelle du tutoriel conserve son apparition après le rite,
sans doublon, et l'exception des Veines pour leur attaque canonique depuis les
murs et plafonds.

## Commandes et mesures réellement exécutées

Commandes exécutées depuis la racine de la candidate de code :

- `node mission-3-45min/tests/slice3-tests.js` : 74 contrôles, 0 échec, `PASS_LOGICIEL_SEULEMENT`. Ce total inclut 15 tests adversariaux ajoutés.
- `node mission-3-45min/tests/slice3-counter-tests.js` : 111 contrôles, 0 échec. Ce compteur couvre les mutations, sauvegardes, rejets d'états corrompus, A* et géométries.
- `node mission-3-45min/tests/slice3-traversal-tests.js` : 41 contrôles, 0 échec, physique du noyau à 60 Hz.
- `node mission-3-45min/tests/slice3-audio-tests.js` : 15 contrôles, 0 échec avec Web Audio factice.
- `node mission-3-45min/tests/slice3-runtime-smoke.js` : M3 35 frames factices et M4 40 frames factices, avec DOM et Three.js factices.
- `node --check` sur chacun des 15 JavaScript de la candidate, tests inclus : 15/15.
- Harnais A/B externe, distinct des suites publiées : baseline 1/15, candidate 15/15.
- Audit statique des couleurs contre `docs/da-manifest.json` 1.6.0 : 18 fichiers, 288 occurrences, 43 couleurs distinctes, 5 occurrences `rgb()`/`rgba()`, 0 hexadécimal numérique et 0 couleur hors manifeste. `#b52a2d` et `#6f1518` sont absents de cette candidate.

Ces compteurs sont distincts et non additifs. Les frames de smoke test ne sont
pas des assertions supplémentaires. Le harnais A/B ne s'ajoute pas aux 74
contrôles principaux. L'audit de couleurs est un méta-contrôle statique. Les
avertissements `UNDICI-EHPA` observés sous Node sont des avertissements expérimentaux
de l'environnement, pas des échecs des suites.

Diagnostic de sauvegarde séparé : avec un boss source à 777 PV et un joueur à
33 PV, la reprise M3 restaure le Gardien éveillé à 950 PV et la reprise M4
restaure le Boucher éveillé à 1 250 PV. Le joueur conserve 33 PV et les deux
sauvegardes sont valides. Ce comportement v2 est reproduit et documenté ; il
n'a pas été redéfini sans arbitrage de Ryan.

## Vérifications GitHub et Pages

- `get_commit` sur `df1742c588ab7ab505002f373ff75fb11394795e` : six chemins, tous sous `mission-3-45min/` ou `mission-4-50min/`, 375 ajouts et 17 suppressions. `list_commits` place ce commit en tête de `main` lors de la vérification.
- Les six blobs relus depuis ce commit ont les mêmes SHA-1 Git et les mêmes longueurs que les fichiers testés : 86 972 caractères pour `slice3-core.js`, 61 844 pour `slice3-render.js`, 17 502 pour `mission-3-world.js`, 53 638 pour `slice3-tests.js`, 7 520 pour le README M3 et 5 630 pour le README M4. Résultat : 6/6 identiques.
- Pages, avec cache-buster lié au commit : les titres, menus, paragraphes de présentation, options et messages `noscript` attendus sont présents sur les deux pages, 5/5 marqueurs pour M3 et 5/5 pour M4. Les dates retournées par l'outil sont postérieures au commit.
- `mission-3-45min/css/slice3.css` servi par Pages : contenu identique à la candidate, 7 093 caractères comparés.
- L'outil extrait le texte visible des HTML au lieu de leur source brute. Il refuse les URL des trois JavaScript modifiés avec « file type cannot be read as text ». La comparaison des HTML bruts et des JavaScript effectivement servis n'a donc pas pu être terminée. Aucun asset n'est modifié par ce commit, mais les assets partagés n'ont pas été intégralement recomparés.
- Dans l'environnement de l'extracteur, les deux pages affichent aussi « WebGL ne peut pas démarrer : Error creating WebGL context. ». Ce message établit que cet environnement ne fournit pas de contexte WebGL exploitable. Il ne prouve pas une panne sur le PC de Ryan et ne vaut pas un test dans un vrai navigateur.

Ces mesures sont des audits statiques, des tests Node, des simulations et des
ouvertures HTTP. Elles ne valent ni vrai navigateur, ni WebGL interactif, ni
capture GPU, ni écoute réelle, ni mesure de performance, ni playtest humain.

## Les 19 contrôles

1. Conformité à la demande : ÉCHEC. Quatorze défauts techniques reproductibles sont corrigés, mais les missions ne sont pas entièrement terminées, paufinées et validées. Il manque notamment le tactile, la validation navigateur, les durées validées et des arbitrages listés plus bas. Les ajouts provisoires ne sont pas présentés comme du canon validé.
2. Périmètre du diff : PASS. Le commit de code ne touche que six fichiers M3/M4. Le lot documentaire est limité à `README.md`, `SHA256SUMS.txt` et ce rapport. Le diff du README racine ne touche que la section M3/M4 et son entrée Contenu. Aucun fichier M1/M2, asset partagé, frame gelée, palette, manifeste ou document canonique n'apparaît dans ces diffs. L'ancien dossier Desktop n'a pas été utilisé.
3. Tests sur la version exacte : PASS. Les cinq suites, le harnais A/B, le diagnostic de sauvegarde, les 15 vérifications de syntaxe et l'audit de couleurs ont été exécutés sur la candidate. Les six contenus relus depuis le commit de code sont identiques à cette candidate. Les modifications documentaires ne changent aucun JavaScript. Aucun test exécuté n'a été ignoré ; les contrôles navigateur absents sont consignés comme bloqués.
4. Compteurs sans ambiguïté : PASS. 74 contrôles principaux, 111 contre-tests, 41 contrôles de traversal, 15 contrôles audio factices, 35/40 frames de smoke test, 15/15 syntaxe, 15 contrôles A/B et l'audit de 18 fichiers sont rapportés séparément, sans addition.
5. Invariants du projet : PASS pour ce périmètre. Les tests couvrent les dialogues canoniques de l'archive et de Rovan, les reliques, les parcours M3/M4 sans kill normal, la non-ciblabilité de Rovan et Lucian et le Sang Noir `#000000`. Les formules « Que le regard brise la chaîne. », « Que la chair se souvienne. » et l'inscription « Ce que le Porteur récupère, Gallia le perd. » sont conservées. Aucun FPS, arme à feu ou voix n'est ajouté. Les 33 frames, les 12 scripts M1, le correctif de souris, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont hors du diff et donc préservés, sans nouvelle validation fonctionnelle M1/M2.
6. Pipeline DA et documentation : PASS avec réserve consignée. Aucune nouvelle couleur hors manifeste, aucun nouvel asset raster et aucune modification du manifeste ou de `DA-PIPELINE.md`. `SHA256SUMS.txt` est mis à jour uniquement pour les six chemins du commit de code, le README racine et ce rapport ; les 225 autres entrées sont conservées et aucune empreinte du fichier `SHA256SUMS.txt` lui-même n'est ajoutée. La réserve des rouges de baseline M1 `#b52a2d` et `#6f1518` reste ouverte et inchangée.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de navigateur automatisé avec WebGL, console, requêtes et captures n'est disponible. L'extracteur Pages rencontre une erreur de création du contexte WebGL. Les simulations DOM, Three.js et Web Audio ne satisfont pas ce contrôle.
8. Inspection visuelle réelle : BLOQUÉ. Aucune capture de vrai navigateur avant/après depuis des points de vue comparables n'est disponible.
9. Cohérence visuelle globale : BLOQUÉ. Aucun ensemble de captures réelles n'a pu être ouvert et inspecté. La greybox 3D, le HUD, les éclairages, les intersections et le style 16 bits restent non validés visuellement.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l'exploration réelle. Les verrous, checkpoints, respawns, sauvegardes, feux, états de Rovan et le mesh de fiole sont couverts sous Node, mais aucune continuité intérieur/extérieur n'a été observée dans le jeu réel.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Les progressions logiques M3/M4, les collisions, la traversal, les entrées et les dialogues sont simulés. Les interactions E réelles, la capture du pointeur, les dialogues affichés et le rendu des combats n'ont pas été exercés dans un navigateur.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time et mémoire : non mesurés. Erreurs réseau dans un vrai navigateur : non relevées.
13. Publication réelle : BLOQUÉ partiellement. Commit `main`, diff et 6/6 blobs vérifiés. Pages attendue, marqueurs HTML 5/5 sur chaque mission et CSS servi identique. La source HTML brute et les JavaScript effectivement servis n'ont pas pu être comparés avec le commit faute de lecteur de ces types de fichiers. Le lot documentaire séparé est vérifié sans auto-référence dans la restitution finale.
14. Correction et contre-test : PASS. Les 14 échecs du harnais baseline sont corrigés et le harnais candidate passe 15/15, avec les témoins de non-régression. Toutes les suites logicielles sont rejouées vertes. Le comportement de reprise en cours de boss est reproduit, expliqué et soumis à arbitrage ; il n'est pas présenté comme corrigé.
15. Rapport de preuve : PASS. Présent rapport lié au commit de code exact, avec commandes, résultats, limites et liens Pages. Il distingue audit statique, simulation, publication et validations non réalisées. Aucune capture navigateur n'est revendiquée.
16. Restitution concise : PASS. La restitution associée utilise Constat, Cause probable, Action, Validation et Reste à tester, sans déclarer les missions terminées.
17. Demande humaine minimale : PASS. Seuls les arbitrages de design, d'audio, d'équilibrage et de ressenti réellement nécessaires sont listés. Les outils manquants ne sont pas transformés en demande de playtest humain.
18. Mémoire durable : PASS. Le sujet `gallia-horror` est mis à jour avec les règles techniques réutilisables, les correctifs adversariaux et la limite de reprise des boss, sans figer de HEAD, hash ou état de déploiement.
19. Feedback perceptible des coups : BLOQUÉ. Le runtime et le HUD ont changé, mais aucune capture de vrai navigateur avec console et repères temporels n'est disponible pour comparer le flash, le recul et les particules.

## Journal minimal

- Version et commit audités : `df1742c588ab7ab505002f373ff75fb11394795e` pour le code ; lot documentaire séparé pour ce rapport.
- Contrôles PASS : 2, 3, 4, 5, 6 avec réserve, 14, 15, 16, 17 et 18.
- Contrôles ÉCHEC : 1, car les missions ne sont pas encore terminées et paufinées au sens de la demande initiale. Les 14 défauts techniques reproduits dans cette passe ont été corrigés.
- Contrôles BLOQUÉ : 7, 8, 9, 10, 11, 12 et 19 faute de vrai navigateur, de captures et de mesures ; 13 partiellement pour la comparaison des sources HTML et JavaScript servis.
- Contrôles NON APPLICABLE : aucun.
- Preuves et captures : commandes, résultats, diff, comparaisons de blobs et ouvertures Pages ci-dessus ; aucune capture navigateur.
- Validations humaines encore nécessaires : arbitrages et ressentis listés ci-dessous, sans substituer un playtest aux contrôles techniques bloqués.
- Évolutions de l'audit à proposer à Ryan : voir ci-dessous, sans modification silencieuse de la référence validée.

## Arbitrages et validations restantes

Arbitrages de design, de canon, d'audio ou d'équilibrage :

- Rovan reste facultatif pour ouvrir l'abattoir avec `requiresRovanForAbattoir: false`.
- La Sentinelle dite d'élite de la cathédrale utilise les statistiques de base.
- La page du Colosse et le réapprovisionnement de fioles ne demandent pas de tuer le Colosse ; les variantes de Rovan et la page sont provisoires.
- Les Veines restent à `y = 0` avec gravité au lieu d'être placées sur des murs, toits ou plafonds.
- Les télégraphes de feu n'ont pas de son avancé et le feu actif reste non spatial. Toute évolution audio demande un arbitrage puis une écoute réelle.
- Le plancher supplémentaire de 1 PV de la Sentinelle du tutoriel est un choix anti-softlock ; seul le plancher du joueur est canonique.
- La vision de l'archive est une suite de pages de dialogue. Le sous-titre de la fiole des catacombes ne décrit pas tous les resets.
- Les sauvegardes de jeu v1 ne sont pas migrées. Une reprise manuelle en cours de boss recrée le boss éveillé à pleine vie tout en conservant les PV du joueur ; ce comportement v2 nécessite un arbitrage.
- Les PV, chaînes, fenêtres, géométries, placements, checkpoints, textes provisoires, la vitesse hors Combo à ×0,85 et la présentation greybox restent à arbitrer.
- La conformité de la greybox 3D avec la préférence DA et la réserve des rouges de baseline M1 restent ouvertes. Aucune couleur n'a été ajoutée au manifeste.

Validations techniques et humaines non réalisées :

- Vrai navigateur avec WebGL, console, requêtes, captures et parcours complet.
- Inspection visuelle, continuité réelle du monde, feedback perceptible et performance sur le PC cible.
- Écoute réelle du mix et de la spatialisation.
- Commandes tactiles et appareil physique.
- Durées réelles de 45 et 50 minutes, équilibrage, test narratif externe et ressenti du contre et du Combo. Aucun remplissage obligatoire ne doit être ajouté pour atteindre ces durées.

## Évolutions de l'audit proposées à Ryan

- Ajouter une revue explicite « bible contre tests ». Exemple concret : l'ancien helper `registerBoucherCounter` incrémentait le compteur sans appeler `expireBoucherCounter`, ce qui permettait à deux contres espacés de 13 s de former une paire malgré le reset canonique à 12 s. Le helper actuel expire avant d'incrémenter et les tests couvrent les limites à 11,999 s et 12 s. Une revue croisée empêcherait qu'un helper encode une règle différente de la bible tout en restant vert.
- Outiller la comparaison de la source HTML brute et de tous les JavaScript servis par Pages. Exemple concret : l'outil actuel extrait le HTML et refuse les `.js`, ce qui laisse le contrôle 13 partiellement bloqué malgré des blobs GitHub identiques.
- Intégrer formellement l'extraction des couleurs dans les tests, y compris `rgb()`/`rgba()` et les hexadécimaux numériques, après accord de Ryan. Exemple concret : la candidate exige de vérifier 288 occurrences dans 18 fichiers, pas seulement la liste déclarée dans le noyau.
