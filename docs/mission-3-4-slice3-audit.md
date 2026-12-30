# Audit post-travail : slice 3 des missions 3 et 4

Rapport établi avec le skill `amelioration-lefleau` et ses 19 contrôles, avant
tout playtest humain. Il distingue les preuves logicielles, la publication et
les contrôles qui n'ont pas pu être exécutés.

## Version auditée

- Code, pages, contenu et tests : commit [`e4b587f3d80c396bb1d07f648ed8733b7718fb65`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/e4b587f3d80c396bb1d07f648ed8733b7718fb65), « Affine et étend le greybox des missions 3 et 4 ».
- Parent inspecté avant publication : `371f1d0b736b4565f53ad3fb411e4364339dc6b4`.
- Le commit de code contient 18 changements effectifs : 11 fichiers modifiés et 7 ajoutés. Deux boots envoyés avec le lot étaient déjà identiques et ne produisent donc pas de changement.
- Le présent rapport, le `README.md` racine et `SHA256SUMS.txt` forment un lot documentaire séparé. Le HEAD de `main` fait foi pour l'identifiant de ce second commit.
- Pages concernées : [mission 3](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission3.html) et [mission 4](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4.html).

La candidate reste une greybox PC réversible. Elle ne satisfait pas encore la
demande de missions 3 et 4 terminées et paufinées : les durées de 45 et 50
minutes, le tactile, le rendu réel, l'audio perçu, les performances et plusieurs
arbitrages de design restent ouverts.

## Commandes et mesures réellement exécutées

Commandes exécutées depuis la racine de la candidate, puis sur les mêmes
contenus après vérification de leur identité avec le commit :

- `node mission-3-45min/tests/slice3-tests.js` : 59 contrôles, 0 échec, `PASS_LOGICIEL_SEULEMENT`.
- `node mission-3-45min/tests/slice3-counter-tests.js` : 111 contrôles, 0 échec. Ce compteur couvre les mutations, sauvegardes, rejets d'états corrompus, A* et géométries.
- `node mission-3-45min/tests/slice3-traversal-tests.js` : 41 contrôles, 0 échec, physique du noyau à 60 Hz.
- `node mission-3-45min/tests/slice3-audio-tests.js` : 15 contrôles, 0 échec avec Web Audio factice.
- `node mission-3-45min/tests/slice3-runtime-smoke.js` : M3 35 frames factices et M4 40 frames factices, avec DOM et Three.js factices.
- `node --check` sur chacun des 15 JavaScript de la candidate, tests inclus : 15/15.
- Audit statique des couleurs contre `docs/da-manifest.json` 1.6.0 : 18 fichiers, 288 occurrences, 43 couleurs distinctes, 5 occurrences `rgb()`/`rgba()`, 0 hexadécimal numérique et 0 couleur hors manifeste.

Ces compteurs sont distincts et non additifs. Les frames de smoke test ne sont
pas des assertions supplémentaires. L'audit de couleurs est un méta-contrôle
statique, pas une suite de tests du jeu. Les avertissements `UNDICI-EHPA`
observés sous Node sont des avertissements expérimentaux de l'environnement,
pas des échecs des suites.

Vérifications GitHub et Pages :

- Diff du commit relu : seuls les deux pages racine et les chemins M3/M4 sont modifiés par le commit de code.
- Contenus des 20 fichiers du lot relus depuis GitHub et comparés aux sources testées : 20/20 identiques, y compris les deux boots inchangés.
- Pages après déploiement : les deux pages servent les nouveaux titres et textes, notamment « Trois approches libres » pour M3 et « Quatre quartiers en ordre libre » pour M4.
- `mission-3-45min/css/slice3.css` servi par Pages : contenu identique à la candidate, 7 093 caractères comparés.
- `mission-3-45min/README.md` servi par Pages : contenu identique à la candidate, 5 808 caractères comparés, avec les compteurs 59/111 et la clé de sauvegarde v2.
- L'outil d'ouverture extrait le texte visible des HTML au lieu de leur source brute. Il refuse les URL JavaScript avec « file type cannot be read as text ». La comparaison de tous les HTML bruts et JavaScript effectivement servis n'a donc pas pu être terminée.

Ces mesures sont des audits statiques, des tests Node, des simulations et des
ouvertures HTTP. Elles ne valent ni vrai navigateur, ni WebGL, ni capture GPU,
ni écoute réelle, ni mesure de performance, ni playtest humain.

## Correction technique et contre-test

Un défaut reproductible permettait à la Sentinelle du tutoriel d'aggro et de
frapper à travers le mur intérieur de son enceinte. Le noyau utilise désormais
un segment 3D depuis le torse et une intersection avec les AABB des colliders
actifs. Son aggro au repos et ses coups de mêlée exigent une ligne de visée ;
une attaque bloquée renvoie `blocked`. Le contrôle du même côté reste valide.
Les Veines gardent leur exception d'aggro, car le canon les fait attaquer depuis
les murs et les plafonds. Aucune statistique de combat n'a été changée.

La Sentinelle du tutoriel conserve aussi son apparition conditionnée par le rite,
sans doublon. Le test « Tutoriel : le mur bloque aggro et coup, pas le combat du
même côté » couvre la régression. Les cinq suites et la syntaxe ont été rejouées
après correction.

## Les 19 contrôles

1. Conformité à la demande : ÉCHEC. Le chantier séparé, les pages racine, le contre, le Combo et les parcours logiques sont présents, mais la demande de missions terminées et paufinées n'est pas satisfaite. Il manque notamment le tactile, la validation navigateur, les durées validées et des arbitrages listés plus bas. Les ajouts provisoires ne sont pas présentés comme du canon validé.
2. Périmètre du diff : PASS. Le commit de code ne touche que les deux pages racine et M3/M4. Le lot documentaire est limité à `README.md`, `SHA256SUMS.txt` et ce rapport. Aucun fichier M1/M2, asset partagé, frame gelée, palette, manifeste ou document canonique n'apparaît dans ces diffs. L'ancien dossier Desktop n'a pas été utilisé.
3. Tests sur la version exacte : PASS. Les cinq suites et les 15 vérifications de syntaxe ont été exécutés sur la candidate. Les 20 contenus relus depuis le commit sont identiques à cette candidate. Aucun test des suites exécutées n'a été ignoré ; les contrôles navigateur absents sont consignés comme bloqués, pas comme réussites.
4. Compteurs sans ambiguïté : PASS. 59 contrôles principaux, 111 contre-tests, 41 contrôles de traversal, 15 contrôles audio factices, 35/40 frames de smoke test, 15/15 syntaxe et l'audit de 18 fichiers sont rapportés séparément, sans addition.
5. Invariants du projet : PASS pour ce périmètre. Les tests couvrent les dialogues canoniques de l'archive et de Rovan, les reliques, les parcours M3/M4 sans kill normal, la non-ciblabilité de Rovan et Lucian et le Sang Noir `#000000`. L'inspection statique des deux mondes confirme les formules « Que le regard brise la chaîne. », « Que la chair se souvienne. » et l'inscription « Ce que le Porteur récupère, Gallia le perd. ». Aucun FPS, arme à feu ou voix n'est ajouté. Les 33 frames, les 12 scripts M1, le correctif de souris, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont hors du diff et donc préservés, sans nouvelle validation fonctionnelle M1/M2.
6. Pipeline DA et documentation : PASS avec réserve consignée. Aucune nouvelle couleur hors manifeste, aucun nouvel asset raster et aucune modification du manifeste ou de `DA-PIPELINE.md`. `#b52a2d` et `#6f1518` ne sont pas utilisés par cette candidate ; leur réserve de baseline M1 reste ouverte et inchangée. `SHA256SUMS.txt` est mis à jour uniquement pour les 20 chemins du lot de code, le README racine et ce rapport, avec conservation des autres entrées.
7. Vrai navigateur automatisé : BLOQUÉ. Aucun outil de navigateur automatisé, WebGL, console ou capture n'est disponible. Les simulations DOM, Three.js et Web Audio ne satisfont pas ce contrôle.
8. Inspection visuelle réelle : BLOQUÉ. Aucune capture de vrai navigateur avant/après depuis des points de vue comparables n'est disponible.
9. Cohérence visuelle globale : BLOQUÉ. Aucun ensemble de captures réelles n'a pu être ouvert et inspecté. La greybox 3D, le HUD, les éclairages, les intersections et le style 16 bits restent non validés visuellement.
10. Cohérence du monde et continuité des états : BLOQUÉ pour l'exploration réelle. Les verrous, checkpoints, respawns, sauvegardes, feux et états de Rovan sont couverts sous Node, mais aucune continuité intérieur/extérieur n'a été observée dans le jeu réel.
11. Parcours fonctionnel automatisé : BLOQUÉ pour le navigateur. Les progressions logiques M3/M4, les six ordres M3, les 24 ordres M4, les collisions et la traversal sont simulés. Les interactions E réelles, la capture du pointeur, les dialogues affichés et le rendu des combats n'ont pas été exercés dans un navigateur.
12. Performance et chargement : BLOQUÉ. Temps de chargement, FPS, frame time et mémoire : non mesurés. Erreurs réseau dans un navigateur : non relevées.
13. Publication réelle : BLOQUÉ partiellement. Commit `main`, diff et 20/20 blobs vérifiés. Pages attendue, nouveaux textes HTML constatés, CSS et README M3 servis identiques. La source HTML brute et les JavaScript effectivement servis n'ont pas pu être tous comparés avec le commit faute de lecteur de ces types de fichiers.
14. Correction et contre-test : PASS. Le défaut de ligne de visée du tutoriel a été corrigé avec un test de régression et un contrôle du même côté. Toutes les suites logicielles ont été rejouées vertes. Aucun autre échec technique reproductible connu ne reste sans explication ; les blocages de validation sont listés séparément.
15. Rapport de preuve : PASS. Présent rapport lié au commit de code, avec commandes, résultats, limites et liens Pages. Il distingue audit statique, simulation, publication et validations non réalisées. Aucune capture navigateur n'est revendiquée.
16. Restitution concise : PASS. La restitution utilise Constat, Cause probable, Action, Validation et Reste à tester, sans déclarer les missions terminées.
17. Demande humaine minimale : PASS. Seuls les arbitrages de design, d'audio, d'équilibrage et de ressenti réellement nécessaires sont listés. Les outils manquants ne sont pas transformés en demande de playtest humain.
18. Mémoire durable : PASS. Le sujet `gallia-horror` est mis à jour avec l'organisation du chantier, le remplacement autorisé, l'état réutilisable de la greybox et ses limites, sans figer de HEAD, hash ou état de déploiement.
19. Feedback perceptible des coups : BLOQUÉ. Le runtime et les télégraphes ont changé, mais aucune capture de vrai navigateur avec console et repères temporels n'est disponible pour comparer le flash, le recul et les particules.

## Journal minimal

- Version et commit audités : `e4b587f3d80c396bb1d07f648ed8733b7718fb65` pour le code ; lot documentaire séparé pour ce rapport.
- Contrôles PASS : 2, 3, 4, 5, 6 avec réserve, 14, 15, 16, 17, 18.
- Contrôles ÉCHEC : 1, car les missions ne sont pas encore terminées et paufinées au sens de la demande. Aucun échec technique reproductible supplémentaire n'est connu.
- Contrôles BLOQUÉ : 7, 8, 9, 10, 11, 12 et 19 faute de vrai navigateur, de captures et de mesures ; 13 partiellement pour la comparaison des sources HTML et JavaScript servis.
- Contrôles NON APPLICABLE : aucun.
- Preuves et captures : commandes, résultats, diff, comparaisons de contenus et ouvertures Pages ci-dessus ; aucune capture navigateur.
- Validations humaines encore nécessaires : arbitrages et ressentis listés ci-dessous, sans substituer un playtest aux contrôles techniques bloqués.
- Évolutions de l'audit à proposer à Ryan : voir ci-dessous.

## Arbitrages et validations restantes

Arbitrages de design, de canon, d'audio ou d'équilibrage :

- Rovan reste facultatif pour ouvrir l'abattoir avec `requiresRovanForAbattoir: false`.
- La Sentinelle dite d'élite de la cathédrale utilise les statistiques de base.
- La page du Colosse et le réapprovisionnement de fioles ne demandent pas de tuer le Colosse ; les variantes de Rovan et la page sont provisoires.
- Les Veines restent à `y = 0` avec gravité au lieu d'être placées sur des murs, toits ou plafonds.
- Les télégraphes de feu n'ont pas de son avancé et le feu actif reste non spatial. Toute évolution audio demande un arbitrage puis une écoute réelle.
- Le plancher supplémentaire de 1 PV de la Sentinelle du tutoriel est un choix anti-softlock ; seul le plancher du joueur est canonique.
- La vision de l'archive est une suite de pages de dialogue. Le sous-titre de la fiole des catacombes ne décrit pas tous les resets.
- Les PV, chaînes, fenêtres, géométries, placements, checkpoints, textes provisoires, la vitesse hors Combo à ×0,85 et la présentation greybox restent à arbitrer.
- La conformité de la greybox 3D avec la préférence DA et la réserve des rouges de baseline M1 restent ouvertes. Aucune couleur n'a été ajoutée au manifeste.

Validations techniques et humaines non réalisées :

- Vrai navigateur avec WebGL, console, requêtes, captures et parcours complet.
- Inspection visuelle, continuité réelle du monde, feedback perceptible et performance sur le PC cible.
- Écoute réelle du mix et de la spatialisation.
- Commandes tactiles et appareil physique.
- Durées réelles de 45 et 50 minutes, équilibrage et ressenti du contre et du Combo. Aucun remplissage obligatoire ne doit être ajouté pour atteindre ces durées.

## Évolutions de l'audit proposées à Ryan

- Ajouter une revue explicite « bible contre tests ». Exemple concret : un ancien helper laissait deux contres espacés de 13 s former une paire malgré le reset canonique à 12 s. Le test actuel vérifie le reset à 12 s, puis une nouvelle paire après 11,999 s. Une revue croisée empêcherait qu'un helper encode une règle différente de la bible tout en restant vert.
- Outiller la comparaison de la source HTML brute et de tous les JavaScript servis par Pages. Exemple concret : l'outil actuel extrait le HTML et refuse les `.js`, ce qui laisse le contrôle 13 partiellement bloqué malgré des blobs GitHub identiques.
- Intégrer formellement l'extraction des couleurs dans les tests, y compris `rgb()`/`rgba()` et les hexadécimaux numériques, après accord de Ryan. Exemple concret : la candidate exige de vérifier 288 occurrences dans 18 fichiers, pas seulement la liste déclarée dans le noyau.
