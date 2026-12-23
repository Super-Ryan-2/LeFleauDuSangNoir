
**Date :** 23 décembre 2026  
**Dépôt :** [Super-Ryan-2/LeFleauDuSangNoir](https://github.com/Super-Ryan-2/LeFleauDuSangNoir), branche `main`  
**Portes flottantes :** [`6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51)  
**Correction de publication :** [`68974e69b0c6b28ce5d6765c2f9727ca08f928a0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/68974e69b0c6b28ce5d6765c2f9727ca08f928a0)  
**Matériaux intérieurs :** [`8639703783e382a4a2d67844afc0cbcc996c1266`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/8639703783e382a4a2d67844afc0cbcc996c1266)  
**Guide réconcilié :** [`63fb5012f29d57e91c0a659b7ce0dfe954e887f5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/63fb5012f29d57e91c0a659b7ce0dfe954e887f5)  
**Page :** `LeFleauDuSangNoir-Mission1-30min.html`, 11 287 octets, SHA-256 `93215e1afd7172158c274283c35aadeeda883b6eb664deb2d8cf9c664de01211`

> **Statut : portes flottantes retirées et matières intérieures révisées sur `main`. Le rendu réel et les couleurs sous la lanterne restent à valider par Ryan.** [Ouvrir la mission 1](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html), puis faire **Ctrl+F5**. Les comparaisons de blobs prouvent le contenu du dépôt GitHub, pas le rendu WebGL ni les JavaScript effectivement rechargés dans le navigateur.

## 1. Retour explicite de Ryan

Sur la capture de la première maison, Ryan a indiqué :

- « Enlève la porte de Valmir » ;
- que le système avec une image de porte qui vole devant la façade est « nul » ;
- que la qualité des objets procéduraux est insuffisante et que les couleurs manquent clairement, avec un foyer presque blanc et des volumes trop simples.

Il s’agit d’un **refus visuel confirmé** sur les portes flottantes et le mobilier intérieur. La capture ne permet pas de déduire un bug WebGL précis ni de valider le reste du village. Le correctif de souris confirmé précédemment reste conservé.

## 2. Portes et entrées publiées

Le commit `6d0001d` supprime la cible `gate`, le drapeau `gateOpen` et les représentations flottantes des portes. Le commit `68974e6` répare ensuite la publication complète du système de mission.

Sept cibles conservent une interaction avec **E** et portent `hideIcon: true` :

- `house1-door`, `house2-door`, `house3-door` et `chapel-door` ;
- `door-man`, `door-shadow` et `door-blood`.

`updateVisuals()` masque le mesh et l’anneau sans désactiver `getNearestInteraction()`. Les tests simulés vérifient que **E** reste disponible. Les vraies portes R2 des villageois sont conservées. Aucune entrée physique continue à travers les façades n’a été ajoutée.

## 3. Matériaux et géométries intérieurs publiés

Le commit `8639703` limite la correction `convertSRGBToLinear()` à `house1`, `house2`, `house3` et `chapel`. La branche extérieure de `proceduralMaterial()` et les matériaux du chemin conservent leur ancien comportement.

Cinq textures natives **16 × 16** mutualisées sont dessinées avec `pixelTexture()` et `px()` : `wood`, `stone`, `metal`, `fabric` et `charred`. Elles utilisent `NearestFilter`, sans mipmaps, et servent de multiplicateurs de détail en `THREE.LinearEncoding`. Les couleurs de base sont corrigées en sRGB. Aucun nouveau littéral de couleur par rapport aux sources précédentes et aux palettes `surface` et `fire` n’est déclaré. Les anciens littéraux hors palettes sont conservés, pas étendus.

Les constructions éclairées utilisent `toNonIndexed()` puis `computeVertexNormals()`. `flatShading` a été retiré des constructions `MeshLambertMaterial`, incompatibles avec Three.js r128 dans ce contexte. Les détails ajoutés comprennent planches, pieds, pierres, bûches carbonisées, sections de bois, cendres, intérieur noir du chaudron, anses et trois pieds.

| Modèle exporté | Avant | Après |
|---|---:|---:|
| Foyer `house1-hearth` | 7 volumes, 340 triangles | 44 volumes, 1 552 triangles |
| Lit `house1-hide` | 7 volumes, 264 triangles | 21 volumes, 432 triangles |
| Table `house2-table` | 6 volumes, 72 triangles | 15 volumes, 180 triangles |
| Poutre des noms `house3-names` | 10 volumes, 120 triangles | 10 volumes, 120 triangles, inchangée |

La planche logicielle a été inspectée : l’avant est gris/blanc et simpliste ; l’après distingue mieux le bois brun, le tissu vert, la pierre et le métal sombre. **Cette inspection logicielle ne valide ni les couleurs sous la lanterne, ni le shader Three.js, ni l’acceptation artistique de Ryan.**

## 4. Commits et historique

1. [`e318f0cbc149aebabae200325e5be30a5a383710`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/e318f0cbc149aebabae200325e5be30a5a383710) : restauration des designs extérieurs R2 et retrait des ajouts 3D refusés.
2. [`6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51) : suppression des portes flottantes.
3. [`68974e69b0c6b28ce5d6765c2f9727ca08f928a0`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/68974e69b0c6b28ce5d6765c2f9727ca08f928a0) : correction de la publication tronquée.
4. [`8639703783e382a4a2d67844afc0cbcc996c1266`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/8639703783e382a4a2d67844afc0cbcc996c1266) : matières et géométries intérieures. Les deux blobs distants correspondent exactement aux sources locales testées.
5. [`63fb5012f29d57e91c0a659b7ce0dfe954e887f5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/63fb5012f29d57e91c0a659b7ce0dfe954e887f5) : guide de test actualisé et 17 fichiers Pages réconciliés.
6. La documentation, le manifeste DA et les empreintes sont synchronisés dans un commit documentaire séparé.

## 5. Vérifications réalisées

| Contrôle | Résultat | Limites |
|---|---:|---|
| Syntaxe des 12 JavaScript Pages | **PASS** avec `node --check` | Ne prouve pas le rendu |
| Système Pages | **845 PASS** | Dix zones, collisions, PNJ, progression, interactions et trajets simulés |
| Runtime Pages avec scripts séparés | **66 PASS**, 80 rendus factices | DOM, renderer et Web Audio simulés |
| Audit statique Pages | **203 PASS** | Syntaxe, CSP, références, cache, encodage, compatibilité r128 et invariants |
| Réconciliation GitHub au guide `63fb501` | **20 PASS**, dont **17/17 fichiers** | Tailles, SHA-256 et blobs Git du dépôt |
| Export de la planche intérieure | **33 PASS** | Géométries, matériaux et pixels exportés des scripts réels |
| Avertissements Three.js | **0** dans les tests système et runtime | Les avertissements Node `UNDICI-EHPA` sont environnementaux |
| Village vers moulin | **Atteignable**, `flagsForced: []` | Reachabilité simulée, pas confort réel |
| Spawn du chemin vers sortie | **Atteignable**, `flagsForced: []` | Reachabilité simulée, pas confort réel |
| Interaction des seuils | **E conservé**, mesh et anneau masqués | Transition réelle dans le navigateur à tester |
| URL GitHub Pages | **Ouverte en HTTP**, bon titre | Aucun WebGL exécuté ; JavaScript servis non relus |

## 6. Invariants préservés

- Les **33 frames** validées et les cinq pages optionnelles de l’Aveugle sont inchangées.
- `standalone-helpers.js`, `prologue-frames.js`, `menu-prologue-init.js` et la coquille HTML sont inchangés dans cette passe.
- Le Sang Noir reste strictement `#000000`.
- Les cinq Rôdeurs principaux de **45 PV**, les deux invocations et le boss de **450 PV** sont conservés.
- Les 12 scripts classiques conservent leur ordre. Aucun asset gelé n’a été recompressé.
- Aucun kill n’est requis. Aucun FPS, arme à feu ou narration vocale n’a été ajouté.
- Les anciens designs extérieurs R2, le correctif de souris, les PNJ et l’exploration facultative sont conservés.
- Le dialogue de l’Aveugle, la clef de cire, les reliques et le canon de durée n’ont pas été arbitrés.

## 7. Durée et rythme

Les anciennes estimations de **9,22 à 54,46 minutes** décrivaient une version avec des lectures obligatoires. Elles **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée et aucune durée humaine n’a été mesurée.

Aucune attente, répétition ou lecture obligatoire n’a été ajoutée pour atteindre 30 minutes. Le canon de durée reste ouvert et attend un vrai playtest ainsi qu’un arbitrage explicite.

## 8. Playtest demandé à Ryan

1. Ouvrir [la candidate Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html) et faire **Ctrl+F5**.
2. Choisir **« Jouer la mission 1 »**, cliquer dans le jeu et approcher la première maison.
3. Vérifier qu’aucune image de porte ne flotte devant la façade, puis appuyer sur **E** devant le seuil. Ne pas présumer que l’entrée fonctionne avant ce contrôle.
4. Examiner le foyer froid avec **E** et juger les couleurs réelles du bois, de la pierre, du métal et des bûches sous la lanterne. Vérifier les collisions du mobilier.
5. Suivre **« PRENDRE LE CHEMIN DU MOULIN »** et tester le village et le chemin **jusqu’au refuge seulement**. Les lectures restent facultatives et aucun kill n’est requis.
6. Relever toute erreur de console, tout prop mal placé, toute collision gênante et toute lecture encore obligatoire. **S’arrêter au refuge**, sans évaluer le boss, le rite ou la sortie.

## 9. Verdict

- **Portes flottantes :** suppression publiée, blobs distants vérifiés, interaction **E** à confirmer dans le navigateur.
- **Matériaux intérieurs :** révision publiée dans `8639703`, blobs distants identiques aux sources testées.
- **Tests simulés et statiques :** PASS sur le périmètre décrit.
- **Réconciliation du guide :** PASS, 17/17 fichiers au commit `63fb501`.
- **Validation artistique réelle :** non acquise. Le retour sur la capture précédente refusait les portes flottantes et la qualité des objets ; la révision publiée attend le jugement de Ryan.
- **Prochaine action :** playtest de Ryan sur la première maison, puis jusqu’au refuge, avant toute nouvelle passe de design.
