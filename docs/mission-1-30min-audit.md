# Mission 1 : audit des corrections jusqu’au refuge

**Date :** 23 décembre 2026  
**Dépôt :** [Super-Ryan-2/LeFleauDuSangNoir](https://github.com/Super-Ryan-2/LeFleauDuSangNoir), branche `main`  
**Révision runtime et guide vérifiée :** [`200eccd2adc595a257d40238e8fd8fb75e1d54d5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/200eccd2adc595a257d40238e8fd8fb75e1d54d5)  
**Dernière modification du code du chemin :** [`9ed022727387e205d8fad50dd1d44749b0def2d8`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9ed022727387e205d8fad50dd1d44749b0def2d8)  
**Page :** `LeFleauDuSangNoir-Mission1-30min.html`, 11 287 octets, SHA-256 `93215e1afd7172158c274283c35aadeeda883b6eb664deb2d8cf9c664de01211`

> **Statut : corrections publiées sur GitHub Pages, validation dans un vrai navigateur et playtest humain toujours requis.** [Ouvrir la mission 1](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html). Les 17 fichiers de la page et de son guide correspondent aux sources par taille, SHA-256 et blob Git. L’ouverture HTTP ne constitue pas un test WebGL.

## 1. Demande de Ryan et périmètre

Ryan a refusé la précédente direction artistique et le rythme de la candidate. Il a demandé de corriger le village et le chemin **jusqu’au refuge avant de voir le reste** :

- remplacer les images flottantes par des modèles 3D reconnaissables ;
- aligner les portes sur leurs encadrements ;
- sortir les PNJ des murs ;
- meubler les intérieurs ;
- empêcher les dialogues de faire perdre le contrôle à chaque lecture ;
- rendre les maisons et les examens facultatifs, avec accès direct au chemin du moulin ;
- élargir le village pour distinguer la cloche, le puits et les interactions ;
- reconstruire le chemin en véritable extérieur ;
- supprimer les arrêts de lecture répétés qui servaient de remplissage pour atteindre 30 minutes.

Le présent audit ne valide pas le boss, le rite ou la sortie auprès de Ryan. Leur code n’a pas été playtesté dans un vrai navigateur.

## 2. Corrections publiées

| Demande | Implémentation publiée | Preuve automatisée |
|---|---|---|
| Images flottantes | Modèles procéduraux 3D ancrés, sans billboard ni oscillation ; atlas des anciennes icônes supprimé | Contrôles de volumes et d’absence de plans dans les modèles |
| Portes | Dormant, linteau, vantail et poignée alignés sur la cible ; ouverture par pivot | Ancrage au sol et alignement des portes contrôlés |
| PNJ dans les murs | Village élargi, Aveugle et cloche déplacés, trajectoires et collisions des fuyards corrigées | Positions hors murs et props, trajectoires sans collision |
| Intérieurs vides | Armoires, lits, tables, chaises, coffres, étagères, bancs, autel et colonnes 3D | Alignement de chaque meuble sur sa collision |
| Dialogues avec clic de reprise | Lecture avec E sans sortie de la capture du pointeur ; Échap reste la pause volontaire | Runtime simulé : contrôle et déplacement repris sans clic |
| Exploration obligatoire | Cible initiale vers le moulin ; maisons, puits, Aveugle et lectures facultatifs ; sorties de maisons ouvertes | Trajet village vers moulin avec `flagsForced: []` |
| Village trop étroit | largeur jouable portée à 44 m sur une emprise de 60 m ; interactions espacées | Géométrie et positions des interactions contrôlées |
| Chemin ressemblant à une grande maison | Sol extérieur, route de terre, ornières, barrières, arbres, rochers, herbes et éclairage nocturne | Constructeur dédié et rendu simulé sans erreur |
| Lectures de remplissage | Dix cibles espacées sur le chemin ; seule `mill-path-exit` fait avancer la zone | Trajet direct du spawn à la sortie avec `flagsForced: []` |
| Puzzle des éclats bloquant | Puzzle facultatif ; la phrase terminée n’ouvre plus de porte | Runtime simulé et audit statique |

Le chemin conserve son centre `[40, -115]`, sa profondeur de 500 m, son spawn `[40, 130]` et sa sortie `[40, -350]`. Seules deux limites latérales existent, à `x=19.5` et `x=60.5`. Le couloir central reste libre et aucun mur traversier n’a été ajouté.

## 3. Commits de correction

1. [`283da0f6071ed83c4b85a91e6dcb3fba8bd9aa79`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/283da0f6071ed83c4b85a91e6dcb3fba8bd9aa79) : dialogues sans clic de reprise.
2. [`82c01c197ea13db570e545828a4efb7d622c7441`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/82c01c197ea13db570e545828a4efb7d622c7441) : exploration du village facultative.
3. [`491944452f0682d1efa02f875e3120ede476025d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/491944452f0682d1efa02f875e3120ede476025d) : remplacement des images flottantes par des modèles 3D.
4. [`671732ec955f1d9e976dd414ef44e7e882d998cb`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/671732ec955f1d9e976dd414ef44e7e882d998cb) : village élargi et interactions des PNJ corrigées.
5. [`aa76c2dcdde66d7dc5bae62b303ef197ddf2abce`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/aa76c2dcdde66d7dc5bae62b303ef197ddf2abce) : réparation du fichier `mission-1-system.js` tronqué lors d’un déploiement.
6. [`2583bc30577a5855b6baa9c0cd46d735376dcc22`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/2583bc30577a5855b6baa9c0cd46d735376dcc22) : mobilier 3D des maisons et de la chapelle.
7. [`9ed022727387e205d8fad50dd1d44749b0def2d8`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9ed022727387e205d8fad50dd1d44749b0def2d8) : reconstruction du chemin du moulin en extérieur.
8. [`200eccd2adc595a257d40238e8fd8fb75e1d54d5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/200eccd2adc595a257d40238e8fd8fb75e1d54d5) : guide de test et workflow mis à jour.

## 4. Vérifications réalisées

| Contrôle | Résultat | Limites |
|---|---:|---|
| Système Pages | **757 PASS** | Modèles, collisions, PNJ, progression et deux trajets directs simulés |
| Runtime Pages avec scripts séparés | **61 PASS**, 79 rendus factices | DOM, renderer et Web Audio simulés |
| Audit statique Pages | **183 PASS** | Syntaxe des 12 scripts, CSP, références, empreintes et invariants |
| Déploiement | **20 PASS**, dont **17/17 fichiers** | Tailles, SHA-256 et blobs Git, pas un rendu navigateur |
| Ancien HTML racine | **Préservé** | 2 273 754 octets, blob `04108eda0e7ccf1ba0ff60c20c33aaca65863a19` |
| Build autonome historique | **Préservé** | 2 405 201 octets, SHA-256 `807a8015013bd41d7a236905f9eb69b3a7b6f1249ef70dea79205d7ac7f12e59` |
| URL GitHub Pages | **Ouverte en HTTP** | Aucun WebGL exécuté par cette ouverture |

Les trajets simulés vont du spawn du village à la porte du moulin, puis du spawn du chemin à sa sortie, sans forcer les flags de progression. Cela vérifie la reachabilité dans le modèle de collision, pas le confort réel du parcours.

## 5. Invariants préservés

- Les **33 frames** validées et les cinq pages optionnelles de l’Aveugle sont inchangées.
- Le Sang Noir reste strictement `#000000`.
- Les cinq Rôdeurs principaux de **45 PV**, les deux invocations et le boss de **450 PV** sont conservés.
- Aucun kill n’est requis. Aucun FPS, arme à feu ou narration vocale n’a été ajouté.
- Les 12 scripts classiques conservent leur ordre. Aucun asset gelé n’a été recompressé.
- Le dialogue de l’Aveugle, la clef de cire, les reliques et le conflit de durée canonique n’ont pas été arbitrés.

## 6. Durée et rythme

Les anciennes estimations de **9,22 à 54,46 minutes** décrivaient une version avec 21 interactions requises dans le chemin et plusieurs chaînes de lectures. Elles **ne s’appliquent plus à cette révision** et ne doivent plus être utilisées pour valider la candidate.

La durée n’a pas été recalculée après les corrections. Conformément à la demande de Ryan, aucune attente, répétition ou lecture obligatoire n’a été ajoutée pour atteindre 30 minutes. Le canon de durée reste ouvert et attend un vrai playtest ainsi qu’un arbitrage explicite.

## 7. Playtest demandé à Ryan

1. Ouvrir [la candidate Pages](https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html) et faire **Ctrl+F5**.
2. Choisir **« Jouer la mission 1 »**, cliquer dans le jeu, puis suivre **« PRENDRE LE CHEMIN DU MOULIN »**.
3. Vérifier que les maisons, le puits et l’Aveugle peuvent être ignorés. Explorer ensuite une maison pour juger les meubles, les portes et les collisions.
4. Lire un dialogue avec **E** et vérifier que la souris reste capturée. Utiliser **Échap** seulement pour la pause volontaire.
5. Revenir au marqueur du moulin et suivre la route centrale jusqu’au **refuge**. Juger les modèles 3D, les PNJ, la largeur des interactions, le sol, les barrières, les arbres et le rythme.
6. Relever toute erreur de console, tout mur ou prop mal placé, toute collision gênante et toute lecture encore obligatoire. **S’arrêter au refuge pour cette passe**, sans évaluer le boss, le rite ou la sortie.

## 8. Verdict

- **Déploiement :** PASS, révision et blobs distants vérifiés.
- **Tests simulés :** PASS sur le périmètre décrit.
- **Direction artistique et gameplay réel :** non validés tant que Ryan n’a pas effectué le playtest.
- **Prochaine action :** test navigateur jusqu’au refuge, puis corrections ciblées des défauts réellement observés.
