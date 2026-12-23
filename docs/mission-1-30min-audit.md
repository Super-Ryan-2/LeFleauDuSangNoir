
**Date :** 23 décembre 2026  
**Dépôt :** [Super-Ryan-2/LeFleauDuSangNoir](https://github.com/Super-Ryan-2/LeFleauDuSangNoir), branche `main`  
**Revert sélectif du code :** [`e318f0cbc149aebabae200325e5be30a5a383710`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/e318f0cbc149aebabae200325e5be30a5a383710)  
**Guide de test réconcilié :** [`44723699cd9269f4c3549e535e401cd6a7ddcd7c`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/44723699cd9269f4c3549e535e401cd6a7ddcd7c)  
**Page :** `LeFleauDuSangNoir-Mission1-30min.html`, 11 287 octets, SHA-256 `93215e1afd7172158c274283c35aadeeda883b6eb664deb2d8cf9c664de01211`

> **Statut : anciens designs extérieurs R2 restaurés et ajouts 3D refusés retirés. Le correctif de souris et le mobilier intérieur sont conservés. Un vrai playtest reste requis.** [Ouvrir la mission 1](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html), puis faire **Ctrl+F5**. Les comparaisons de blobs prouvent le contenu du dépôt GitHub, pas le rendu WebGL ni les JavaScript effectivement rechargés dans le navigateur.

## 1. Retour explicite de Ryan

Sur la capture de la proposition précédente, Ryan a indiqué :

- que le rendu extérieur était « horriblement moche » et demandait un retour immédiat aux anciens designs ;
- que les barrières 3D ajoutées sans demande étaient hors de la DA de base ;
- que le bug de souris était disparu ;
- que les intérieurs des maisons semblaient mieux faits ;
- que le reste devait encore être testé.

Il s’agit donc d’un **refus de direction artistique confirmé**, pas d’un bug de rendu diagnostiqué. La cause probable est l’écart entre les modèles et décorations 3D ajoutés à l’extérieur et le cap validé de pixel art sombre 16 bits. Aucun autre défaut visuel n’est déduit de la capture.

## 2. Revert sélectif publié

Le commit `e318f0c` ne restaure pas globalement l’ancienne version. Il annule uniquement les choix extérieurs refusés et préserve les corrections fonctionnelles.

| Périmètre | Modification publiée |
|---|---|
| Arbres, props, feux et portes des villageois | Blocs R2 restaurés à l’identique depuis `27f3b48bbf442b6f3d01c4f15673f1a6b53bf9a8` |
| Cibles extérieures | Retour aux icônes pixel `legacyIcon`, avec orientation et oscillation R2 |
| Atlas d’icônes | Ancien atlas R2 restauré pour l’extérieur |
| Décorations ajoutées au chemin | 19 arbres et rochers supprimés, ainsi que `buildMillPathDetails` et les branches `roadFence`, `rock`, `sign` et `refuge` |
| Barrières | Nouvelles barrières 3D ajoutées retirées ; palissades canoniques de Valmire conservées en sprites R2 |
| Types d’interaction | `path-cart` redevient `clue`, `path-refuge` redevient `door`, `path-mill-sign` redevient `letter` |
| Intérieurs | Modèles procéduraux et mobilier conservés dans `house1`, `house2`, `house3` et `chapel` |
| PNJ et portes | Trajectoires hors des murs et alignement des interactions conservés ; l’arrivée des PNJ utilise `house.group.localToWorld(...)` |
| Gameplay | Souris sans clic de reprise, exploration facultative, village élargi et chemin extérieur conservés |
| Chemin | Dix cibles espacées et seule `mill-path-exit` obligatoire, sans changement de progression |

`menu-prologue-init.js`, `standalone-helpers.js`, `prologue-frames.js` et la coquille HTML sont restés identiques octet pour octet. Les 33 frames et les cinq pages de l’Aveugle sont strictement inchangés.

## 3. Commits et historique

1. [`e318f0cbc149aebabae200325e5be30a5a383710`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/e318f0cbc149aebabae200325e5be30a5a383710) : restauration de la DA R2 extérieure et suppression des décorations 3D ajoutées.
2. [`44723699cd9269f4c3549e535e401cd6a7ddcd7c`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/44723699cd9269f4c3549e535e401cd6a7ddcd7c) : guide de test corrigé après le retour de Ryan.
3. Les commits `4919444`, `2583bc3` et `9ed0227` restent dans l’historique comme propositions antérieures. Ils ne décrivent plus à eux seuls l’état courant après le revert sélectif.
4. La documentation et les empreintes sont synchronisées dans un commit documentaire séparé.

## 4. Vérifications réalisées

| Contrôle | Résultat | Limites |
|---|---:|---|
| Syntaxe des JavaScript Pages | **PASS** | Ne prouve pas le rendu |
| Système Pages | **660 PASS** | Dix zones, collisions, PNJ, progression et trajets simulés |
| Runtime Pages avec scripts séparés | **61 PASS**, 79 rendus factices | DOM, renderer et Web Audio simulés |
| Audit statique Pages | **186 PASS** | Syntaxe, CSP, références, restauration R2 et invariants |
| Réconciliation GitHub | **20 PASS**, dont **17/17 fichiers** | Tailles, SHA-256 et blobs Git au commit du guide `4472369` |
| Village vers moulin | **Atteignable**, `flagsForced: []` | Reachabilité simulée, pas confort réel |
| Spawn du chemin vers sortie | **Atteignable**, `flagsForced: []` | Reachabilité simulée, pas confort réel |
| Trajectoires des PNJ | `actorPaths: []` | Aucun pathfinding traversant les murs dans le modèle testé |
| Comparaison avec R2 | **PASS** | Blocs arbres/props/feux, portes d’arrivée et atlas d’icônes identiques |
| Ancien HTML racine | **Préservé** | Blob `04108eda0e7ccf1ba0ff60c20c33aaca65863a19` |
| Build autonome historique | **Préservé** | SHA-256 `807a8015013bd41d7a236905f9eb69b3a7b6f1249ef70dea79205d7ac7f12e59` |
| URL GitHub Pages | **Ouverte en HTTP**, bon titre | Aucun WebGL exécuté ; lecture directe des JavaScript Pages refusée par l’outil |

Une duplication de branche `fire` introduite pendant le nettoyage a été repérée et corrigée avant le push. Tous les tests ont ensuite été relancés.

## 5. Invariants préservés

- Les **33 frames** validées et les cinq pages optionnelles de l’Aveugle sont inchangées.
- Le Sang Noir reste strictement `#000000`.
- Les cinq Rôdeurs principaux de **45 PV**, les deux invocations et le boss de **450 PV** sont conservés.
- Aucun kill n’est requis. Aucun FPS, arme à feu ou narration vocale n’a été ajouté.
- Les 12 scripts classiques conservent leur ordre. Aucun asset gelé n’a été recompressé.
- Le dialogue de l’Aveugle, la clef de cire, les reliques et le conflit de durée canonique n’ont pas été arbitrés.

## 6. Durée et rythme

Les anciennes estimations de **9,22 à 54,46 minutes** décrivaient une version avec des lectures obligatoires. Elles **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée et aucune durée humaine n’a été mesurée.

Aucune attente, répétition ou lecture obligatoire n’a été ajoutée pour atteindre 30 minutes. Le canon de durée reste ouvert et attend un vrai playtest ainsi qu’un arbitrage explicite.

## 7. Playtest demandé à Ryan

1. Ouvrir [la candidate Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html) et faire **Ctrl+F5**.
2. Choisir **« Jouer la mission 1 »**, cliquer dans le jeu et **retester la même zone que sur la capture refusée**.
3. Vérifier que l’extérieur retrouve les anciens designs R2 et que les barrières 3D ajoutées ont disparu. Ne pas présumer que le rendu est validé avant ce contrôle.
4. Explorer une maison pour juger le mobilier conservé, les portes et les collisions. Lire un dialogue avec **E** pour confirmer que la souris reste capturée.
5. Suivre **« PRENDRE LE CHEMIN DU MOULIN »** et tester le village et le chemin **jusqu’au refuge seulement**. Les lectures restent facultatives et aucun kill n’est requis.
6. Relever toute erreur de console, tout prop mal placé, toute collision gênante et toute lecture encore obligatoire. **S’arrêter au refuge**, sans évaluer le boss, le rite ou la sortie.

## 8. Verdict

- **Revert sélectif publié :** PASS sur `main`, blobs distants vérifiés.
- **Guide et réconciliation GitHub :** PASS, 17/17 fichiers au commit `4472369`.
- **Tests simulés :** PASS sur le périmètre décrit.
- **Retour humain partiel :** bug de souris disparu et intérieurs jugés meilleurs par Ryan ; le reste n’est pas validé.
- **Direction artistique réelle :** ancienne proposition extérieure refusée ; restauration R2 à retester dans un vrai navigateur.
- **Prochaine action :** playtest de Ryan sur la même zone, jusqu’au refuge, puis corrections ciblées des défauts réellement observés.
