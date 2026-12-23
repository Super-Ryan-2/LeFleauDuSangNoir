# Mission 1, candidat 30 minutes : audit final

**Date :** 23 décembre 2026  
**Dépôt :** [Super-Ryan-2/LeFleauDuSangNoir](https://github.com/Super-Ryan-2/LeFleauDuSangNoir), branche `main`  
**Base distante revérifiée :** [commit `1224bfe203d1d3cdc2166f3ae622254d53fcebfb`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1224bfe203d1d3cdc2166f3ae622254d53fcebfb)  
**Build audité :** `LeFleauDuSangNoir-Mission1-30min.html`  
**Taille :** 2 405 201 octets  
**SHA-256 :** `807a8015013bd41d7a236905f9eb69b3a7b6f1249ef70dea79205d7ac7f12e59`

> **Statut : candidat testé par simulation, non déployé.** Le HTML racine et GitHub Pages ne sont pas modifiés. La publication directe du fichier de 2,4 Mo a buté sur la limite mémoire de 16 MiB du connecteur GitHub. Le fichier vérifié est fourni séparément pour téléversement manuel. Aucune réussite dans un vrai navigateur et aucun playtest humain ne sont revendiqués.

## 1. Résultat en bref

- Ajout d’une dixième zone, **« Chemin des cendres »** (`millPath`), entre Valmire et le moulin : parcours extérieur linéaire de **20 × 500 m**, avec **21 interactions requises** et **un raccourci**.
- Le parcours critique reste réalisable avec **0 kill**. Aucun ennemi n’a été ajouté pour artificiellement allonger la mission.
- Pour le profil hypothétique « première partie attentive », avec une erreur de vanne et un retour au registre, le temps estimé est de **34,38 min à la mort du boss**, **35,00 min jusqu’au rite** et **36,71 min avec la sortie**.
- **Le minimum de 30 minutes n’est pas garanti.** Le stress test d’un speedrun informé descend à **9,22 min au boss** et **9,93 min avec la sortie**. Aucune attente forcée, jauge artificielle ou répétition obligatoire n’a été ajoutée pour masquer ce résultat.
- Audits automatisés : **543 vérifications système**, **53 vérifications runtime simulé**, **34 vérifications du build**, toutes PASS. Le calcul de durée et la planche logicielle ont également été produits ; la planche logicielle a été inspectée.
- **73 contrôles croisés des livrables** réconcilient les chiffres, les empreintes, le rapport et la préservation de chaque entrée R2 du manifeste.
- **Arbitrage de canon nécessaire :** la bible vise actuellement 30 min pour toute la mission et une slice complète de 25 à 35 min. La nouvelle consigne place 30 min avant la fin du boss. Le profil attentif complet estime 36,71 min. La bible n’a pas été réécrite silencieusement.

## 2. Références et contraintes respectées

Les sections relues sont la [bible canonique](bible-canonique.md), notamment la mission 1, la durée cible, le boss 1, le plan de Valmire et les critères de vertical slice, ainsi que [l’audit de cohérence](audit-synchronisation.md), le [pipeline DA](DA-PIPELINE.md) et `AGENTS.md`.

| Contrainte | Résultat sur le candidat |
|---|---|
| Nouvelle consigne : au moins 30 min de gameplay avant la fin du boss | **Estimée à 34,38 min pour le profil attentif, non garantie pour tous les joueurs.** Le speedrun reste sous 10 min. |
| Bible : mission 1 de 30 min, map très linéaire | Le chemin ajouté est linéaire. La cible de 30 min pour la mission entière et la nouvelle cible avant le boss sont désormais à arbitrer. |
| Slice de mission complète : 25 à 35 min | Le profil attentif estime **36,71 min avec la sortie**, donc au-dessus de cette fourchette. Playtest et rééquilibrage requis. |
| Enquête, moulin, Cœur de cendre, rite puis dash | Ordre conservé. La formule « Que le sang ouvre la voie. » est inchangée. |
| Cinq Rôdeurs principaux de 45 PV et deux invocations uniques | Conservés. Aucun kill ne conditionne un objectif ou une récompense. |
| Mère des Cendres : 450 PV, cible de 4 à 6 min | Conservés. Les profils attentif et exploration utilisent 300 s et 360 s. Le speedrun à 90 s est seulement un stress test hors cible. |
| Pas de FPS, d’arme à feu ou de voix | Aucun ajout de ce type. Les éclats sont des oscillateurs procéduraux sans échantillon ni voix. |
| Sang Noir strictement `#000000` | Conservé. |
| 33 frames gelées, palettes et assets R2 | Préservés. Le RLE du prologue conserve le SHA-256 `934d0d5e43a8aa6246a057690f24bb9b799d794f688abc14e0344f4ef5fa0f00`. |
| Dialogue de l’Aveugle, clef de cire, continuité des reliques | Non réécrits et non arbitrés silencieusement. |
| Anciennes couleurs | Comparaison avant/après des sources de contenu et de système : **0 couleur ajoutée et 0 couleur supprimée**. |

## 3. Contenu ajouté

### 3.1 Chemin des cendres

La zone `millPath` est centrée sur `[40, -115]`, avec un départ à `[40, 130]`. Elle relie le puits au moulin sans modifier le twist, le dialogue de l’Aveugle ou la répartition des Rôdeurs.

| Tronçon | Contenu requis |
|---|---|
| Approche du village | Traces, chariot renversé, porte des bois, corps du chemin |
| Première flaque et éclats | Approche puis recul devant la flaque, écoute, énigme des trois éclats, passage des vannes |
| Anciennes habitations | Mur de cendre, maison effondrée, prénoms effacés, seconde observation du Sang Noir, note du meunier |
| Approche du moulin | Clocher sans corde, refuge des fuyards, enseigne du meunier, sortie vers le moulin |

Le raccourci apparaît après `millPathComplete`. Il évite de refaire les 500 m lors du retour vers le registre ou du retour au puits. Les transitions entre zones restent instantanées dans le modèle de durée.

### 3.2 Énigme sonore

La solution est **grand → moyen → petit**, du plus grave au plus aigu :

- grand éclat : **146,83 Hz** ;
- éclat moyen : **220 Hz** ;
- petit éclat : **329,63 Hz**.

Une erreur réinitialise la séquence et affiche une consigne. Elle ne bloque pas le scénario. Les trois synthèses et les événements audio sont déclarés dans le manifeste candidat.

### 3.3 Interface et correction de runtime

- Le HUD distingue **le temps actif**, **la durée du combat du boss** et **l’horodatage du rite**.
- Le message de poursuite, auparavant masqué par une branche `else if` dupliquée, est maintenant atteint avec son signal audio.
- Les **21 interactions du chemin** et les **21 jalons du compteur « Objets »** sont deux comptages distincts. Leur nombre identique est une coïncidence.

## 4. Vérifications réalisées

| Audit | Résultat | Périmètre |
|---|---:|---|
| Système | **543 PASS** | Reachabilité des dix zones, parcours intégral, énigme, mauvaise vanne, cachette, retour au registre, raccourci, nouvelle tentative sans softlock, 0 kill, boss, rite, dash, chronomètre |
| Runtime simulé | **53 PASS** | 80 rendus factices, transitions, HUD, éclats, poursuite, retour final au menu |
| Build | **34 PASS** | HTML effectivement construit, sources et manifeste, taille et SHA-256, absence de chargements média externes runtime |
| Durée | **Calcul abouti** | Dijkstra sur grille de 0,25 m, collisions, huit directions sans coins coupés, trois profils et sortie |
| Planche | **Inspectée logiciellement** | Quatre tronçons, 21 étapes numérotées, raccourci, flaques et collisions lisibles |
| Livrables | **73 PASS** | Chiffres du rapport réconciliés avec les JSON, empreintes réelles, manifeste fusionné et entrées R2 préservées |

Limites des tests : DOM, renderer et Web Audio sont factices. Les tests ne valident ni le rendu WebGL réel, ni l’écoute, ni les performances, ni le tactile, ni la manette, ni un playtest humain.

### Empreintes de la planche

- PNG inspecté : `f22d911ab3192f92b421aa2ecddcdcd6b3a1951c4ea7add0c7fb6988d7f277d9`.
- SVG texte publiable : `9967893a9b591ceb05881ff572d92c86b1b743a573776c62c6265524c9a30f3c`.

![Planche logicielle du Chemin des cendres](../assets/images/Jeu/mission-1-chemin-cendres-planche.svg)

Cette image est un **schéma extrait des définitions du build**, pas une capture WebGL.

## 5. Audit de durée

### 5.1 Géométrie et interactions

- Distance directe jusqu’au rite : **842,41 m**.
- Distance avec erreur de vanne, cachette, retour au registre et raccourci : **983,25 m**.
- Partie `millPath` : **476,19 m**.
- Segment du moulin en direct : **34,81 m** ; avec erreur et retour : **175,65 m**.
- Interactions dérivées des routes : **21** dans `millPath`, **64** en direct, **74** avec l’erreur et le retour, **81** en exploration avec les sept secondaires.
- Le comptage inclut les ressorties de cachette et le second usage du puits. Les déclencheurs automatiques de flaque et le coup du tutoriel sont couverts par les autres hypothèses.

### 5.2 Profils hypothétiques

Les dialogues, menus, options, pauses et le cut final sont exclus. Les durées unitaires d’interaction, vitesses et facteurs de route sont des hypothèses de conception, pas des mesures de joueurs.

| Profil | Hypothèses principales | Au boss vaincu | Jusqu’au rite | Sortie | Mission complète | 30 min au boss ? |
|---|---|---:|---:|---:|---:|---|
| Speedrun informé | Route directe, facteur 1,00, 2,4 m/s, 64 interactions × 1 s, 5 rencontres × 8 s, tutoriel 20 s, boss 90 s, observation 0 s | **9,22 min** | 9,42 min | 0,51 min | **9,93 min** | **Non** |
| Première partie attentive | Erreur de vanne, cachette et retour au registre, facteur 1,55, 1,35 m/s, 74 interactions × 4 s, 5 rencontres × 30 s, tutoriel 60 s, poursuite 45 s, boss 300 s, observation 120 s | **34,38 min** | 35,00 min | 1,72 min | **36,71 min** | **Oui, estimé** |
| Exploration prudente | Erreur, retour et 7 secondaires, facteur 2,10, 1,2 m/s, 81 interactions × 5 s, 5 rencontres × 40 s, tutoriel 90 s, poursuite 75 s, boss 360 s, observation 240 s | **50,64 min** | 51,51 min | 2,95 min | **54,46 min** | **Oui, estimé** |

Formule : marche Dijkstra × facteur de route ÷ vitesse, plus interactions, rencontres, tutoriel, poursuite, boss et observation. Pour l’instant du boss vaincu, le calcul retire prudemment la marche post-boss et quatre interactions : Cœur, retour, dépôt et formule.

La borne purement théorique du boss reste **12 coups de cœur × 0,65 s = 7,8 s**. Elle exclut déplacements, esquives, télégraphes, invocations, erreurs et morts. Ce n’est pas une durée humaine.

### 5.3 Conclusion de durée

La cible de **30 minutes avant la fin du boss est atteinte dans le profil attentif hypothétique**, avec une marge de **4,38 min**. Elle n’est **pas garantie** :

1. un joueur informé peut terminer bien plus vite ;
2. les dialogues et les pauses sont exclus du modèle ;
3. les morts et erreurs répétées ne sont pas modélisées exhaustivement ;
4. aucun playtest humain n’a mesuré le rythme réel ;
5. le long parcours linéaire peut être perçu comme répétitif ou, au contraire, plus long selon le joueur.

Garantir 30 minutes même pour un speedrun nécessiterait beaucoup plus de contenu obligatoire ou un verrouillage artificiel, ainsi qu’une révision explicite du canon de durée. Ce choix n’a pas été fait silencieusement.

## 6. Audit qualité et cohérence

### Points validés par les contrôles

- Parcours critique accessible et réalisable sans kill.
- Énigme des éclats et erreur de vanne sans softlock dans les tests.
- Retour au registre après une erreur, puis raccourci et nouvelle tentative des vannes sans softlock.
- Boss de 450 PV, deux phases, deux invocations uniques, relique, rite et dash fonctionnels dans le noyau simulé.
- Sources et HTML construit identiques, empreintes vérifiées, aucun script ou média distant requis.
- Aucun nouvel ennemi, aucune nouvelle couleur runtime et aucune modification des frames gelées.

### Réserves importantes

1. **Rythme :** 500 m et 21 interactions requises peuvent donner une impression de liste de tâches. Une passe humaine devra réduire, varier ou réorganiser le chemin si nécessaire.
2. **Durée minimale :** le speedrun reste sous 30 minutes et la marge attentive n’est pas une mesure humaine.
3. **Canon de durée :** la nouvelle cible avant le boss ne coïncide plus avec les 30 min pour la mission entière. Le profil attentif complet, 36,71 min, dépasse aussi la fourchette de 25 à 35 min de la slice. Ryan doit arbitrer la révision documentaire après playtest.
4. **Exploration :** le profil avec secondaires atteint 54,46 min pour la mission complète. Le canon exclut l’exploration supplémentaire de sa cible principale, mais ce niveau devra être équilibré.
5. **Sauvegarde :** les checkpoints sont des checkpoints de session. La persistance après rechargement exigée par les critères de mission terminée n’est pas validée.
6. **Validation réelle :** navigateur, WebGL, audio, performance, lisibilité, téléphone, manette et playtest restent ouverts.
7. **Déploiement :** le build candidat n’est pas sur GitHub Pages. Le lien public actuel sert toujours l’ancien HTML de 2 273 754 octets, SHA-256 `77b61510496ee0e326ea46e6a16cdeb4507a1a17f6dc377b8e430ad5fb359247`.

## 7. Points ouverts préexistants

- Emplacement précis de la **clef de cire**.
- Réécriture et intégration du **dialogue de l’Aveugle** par Ryan.
- **Continuité physique des reliques** entre les missions.
- `AGENTS.md` et `SHA256SUMS.txt` citent encore l’ancien `LISEZ-MOI.md`, remplacé par `README.md`. Cette contradiction est signalée, pas corrigée silencieusement dans ce chantier.
- Après tout téléversement du candidat, `AGENTS.md`, `README.md`, `SHA256SUMS.txt`, l’audit de synchronisation, la bible de durée et le Knowledge devront être synchronisés avec le nouveau hash et les nouveaux résultats, après arbitrage de Ryan.

## 8. Téléversement manuel requis

1. Télécharger le HTML candidat fourni avec ce rapport.
2. Vérifier **2 405 201 octets** et le SHA-256 `807a8015013bd41d7a236905f9eb69b3a7b6f1249ef70dea79205d7ac7f12e59`.
3. Dans GitHub, ajouter le fichier **`LeFleauDuSangNoir-Mission1-30min.html` à la racine**, sans écraser l’ancien fichier pendant le premier test.
4. Ouvrir l’URL GitHub Pages correspondant à ce nouveau nom et vérifier le fichier réellement chargé.
5. Tester dans un vrai navigateur PC, puis sur téléphone si cette cible est souhaitée. Chronométrer notamment l’instant de la mort du boss, le rite et la sortie.
6. Seulement après validation et arbitrage de la durée canonique, remplacer ou harmoniser le HTML principal et synchroniser les empreintes documentaires.

## 9. Verdict

- **Qualité logicielle :** PASS sur le périmètre simulé, avec les réserves listées.
- **Cohérence scénario et DA :** candidat cohérent avec les contraintes relues, sans arbitrage narratif silencieux. La durée canonique nécessite un arbitrage explicite.
- **Durée :** objectif de 30 min avant le boss atteint **uniquement comme estimation du profil attentif**, non comme minimum garanti.
- **Livraison :** build prêt à être téléversé et vérifié, **pas encore déployé ni validé en conditions réelles**.
