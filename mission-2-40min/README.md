# Mission 2 : sources techniques

## Statut et lancement

M2 est IMPLÉMENTÉE dans `../LeFleauDuSangNoir.html` avec dix zones, une sauvegarde locale v2 et des choix PROVISOIRES M2-01 à M2-10. Le canon, les valeurs, les dialogues et les limites sont dans `docs/GDD.md`, partie III.1. Ce guide ne les duplique pas et ne les valide pas.

L’entrée suit le fondu après le rite de M1 et transmet les PV et fioles courants. Aucune clef de chapelle n’est requise. Elianor est essentielle et non tuable. Les reliques restent dans l’inventaire malgré leur dépôt visuel. M3 n’est pas débloquée par cette campagne.

## Fichiers

- `js/mission-2-content.js` : constantes, choix de travail et dialogues exacts.
- `js/mission-2-core.js` : mouvement normalisé, dash, sauts, progression et sauvegardes.
- `js/mission-2-world.js` : zones, plateformes, collisions, interactions, rencontres et checkpoints.
- `js/mission-2-simulation.js` : IA et machine à états du boss sans dépendance au rendu.
- `js/mission-2-assets.js` : scène Three.js et textures procédurales provisoires.
- `js/mission-2-audio.js` : musique instrumentale et signaux procéduraux provisoires après geste utilisateur.
- `js/mission-2-runtime.js` : déplacement, caméra, interactions, combat, HUD, mort, chute et sauvegarde d’exécution.
- `js/mission-2-campaign.js` : adaptateur paresseux entre M1 et M2.

## Ordre de chargement

Les huit scripts sont chargés après `mission-1-system.js` et avant `menu-prologue-init.js`, dans l’ordre contenu, noyau, monde, simulation, assets, audio, runtime, campagne. Le runtime M2 reste instancié paresseusement. Pendant M2, le menu filtre les anciens systèmes M1 pour éviter les doubles mises à jour et les doubles sons.

## Modifier

1. Lire le GDD intégral et III.1. Les choix provisoires ne deviennent pas canon parce qu’ils sont dans le code.
2. Ne pas inventer les textes intégraux absents de la page du couronnement et de la lettre de la galerie est. Ces props restent non interactifs.
3. Préserver les capacités M1, les reliques, les formules, les dialogues, les clés de sauvegarde et le relais `{version: 1, hp, maxHp, flasks}` documenté dans le GDD.
4. Pour tout nouvel asset ou son, suivre GDD IV.1 à IV.4 et demander l’arbitrage requis. Les déclarations DA `mission-2-actors` et `mission-2-choeur-ecorche` restent bloquées.
5. Exécuter GDD IV.5, puis tester les parcours, chutes, checkpoints, boss et relais dans un vrai navigateur. Les anciennes suites `tests/` sont supprimées.
