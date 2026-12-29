# Mission 2 : Le Monastère des Veines

## Statut

Ce dossier contient le premier socle logique de la mission 2 pour la version Three.js. Il n'est pas jouable. Aucune page HTML, scène Three.js, collision, plateforme, rencontre, machine à états de boss, animation, asset ou piste audio n'a été créée.

La base de travail est le commit `9a24c125b3614168f5d605355d7c1f4ad7bd6979`. Le HEAD de `main` fait foi pour la version publiée. Ce socle ne modifie ni la mission 1, ni le port Unreal Engine 5.9 confié à Vibe Code, ni les documents canoniques.

## Acquis du canon représentés

- Entrée dans le monastère après le premier rite : 125 PV, deux fioles, clef de cire acquise, dash disponible, course et double saut verrouillés.
- Marche à 2,4 m/s et course à 4,6 m/s après la récompense, sans bouton ni durée de maintien supplémentaire inventée.
- Épée de base : 20 dégâts, intervalle de 0,65 s, portée de 2,2 m et arc de 100 degrés. Ces constantes sont déclarées, mais le combat n'est pas implémenté.
- Soin de base : deux fioles, 45 PV en 1 s. Le soin n'est pas implémenté.
- Dash : 7 m en 0,22 s, invulnérabilité initiale de 0,16 s, récupération de 0,75 s et cooldown total de 0,97 s. La direction reste verrouillée pendant la ruée et une entrée analogique partielle ne réduit pas les 7 m.
- Double saut : impulsion de 5,8 m/s, un seul saut aérien, coyote time de 0,12 s et mémoire d'entrée de 0,15 s. Le sol recharge le double saut, pas un mur.
- Progression : récupération du Poumon de cire, activation du reliquaire, rite du Souffle, puis déblocage conjoint de la course et du double saut.
- Formule exacte : « Que le souffle franchisse les murs. »
- Checkpoints techniques : entrée, scriptorium, sortie des catacombes, pied du clocher, porte de l'arène, après rite et après récompense. Les deux derniers identifiants représentent les sauvegardes automatiques canoniques, pas de nouveaux placements de niveau.
- Sauvegarde version 1 avec validation stricte, temps de jeu, morts, portes, raccourcis, lore et dialogues vus. Les clés de stockage de la progression et des paramètres sont distinctes.

Les tableaux `recoveredRelics` et `completedRites` conservent l'historique de progression. Ils ne décident ni du transport physique des reliques, ni de leur récupération, ni de leur convocation jusqu'à la mission 6.

## Contrats d'intégration

`js/mission-2-content.js` contient les constantes acquises. `js/mission-2-core.js` contient des fonctions pures utilisables par Node ou par des scripts classiques dans le navigateur. Dans le navigateur, charger le contenu avant le noyau, qui expose `GalliaMission2Content` et `GalliaMission2Core`.

Le futur adaptateur Three.js devra respecter ces limites :

- `updateJumpState` annonce un saut simple avec `impulse: null` et `physicsValueRequired: true`. La gravité et l'impulsion du saut simple attendent l'arbitrage M2-04.
- Le double saut fixe `verticalVelocity`, mais le noyau n'intègre ni gravité ni position verticale.
- `updateDash` retourne un déplacement `dx`/`dz`. L'adaptateur devra appliquer les collisions, le rayon du joueur et les limites du niveau.
- `recoverRelic` devra être appelé par la future résolution du boss. Le Chœur Écorché et ses résonateurs ne sont pas implémentés.
- `serializeProgression` et `deserializeProgression` ne touchent pas à `localStorage`. La persistance réelle et la transition depuis Valmire restent à intégrer après M2-01.
- Aucune règle de conservation des reliques n'est déduite de l'historique de progression. M2-02 reste ouvert.

## Arbitrages toujours ouverts

- M2-01 : clef de cire, état d'entrée, sauvegarde et transition depuis Valmire.
- M2-02 : conservation, récupération ou convocation des reliques jusqu'à la mission 6.
- M2-03 : résonateurs, exposition du Poumon, dégâts hors fenêtre, réinitialisations et phase du boss.
- M2-04 : gravité, saut simple, plateformes, route critique et reprises après chute.
- M2-05 : statut d'Elianor, solutions de repli et disponibilité des choix de dialogue.
- M2-06 : placements et statistiques des ennemis, nom des Traqueurs et interruption des Choristes.
- M2-07 : signaux, dégâts et timings du boss, notamment en phase 2.
- M2-08 : connaissances d'Elianor et continuité de sa dernière scène.
- M2-09 : objectifs, déclencheurs, checkpoints précis et ventilation des 40 minutes.
- M2-10 : équilibrage et durées à valider par playtests.

Aucun de ces points n'est tranché par ce socle. Aucun dialogue n'a été réécrit et aucune valeur de monstre ou de boss n'a été ajoutée.

## Tests et preuves

Les commandes, les rapports et les limites sont documentés dans `tests/mission-2-20261229/README.md`. Les rapports JSON générés dans `tests/mission-2-20261229/reports/` sont exclus de `SHA256SUMS.txt` pour éviter les références circulaires. Leur contenu publié est vérifié par les blobs Git du commit.

Ces tests logiciels ne prouvent ni un parcours jouable, ni un rendu WebGL, ni une écoute réelle, ni les performances, ni l'équilibrage. Ils ne remplacent pas les arbitrages de Ryan ni les playtests humains ultérieurs.
