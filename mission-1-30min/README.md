
Version candidate multi-fichiers de **LeFléauDuSangNoir**, publiée sur GitHub Pages. Cette passe répond aux captures de Ryan sur le mode F3, les dialogues vides, les intérieurs, les icônes flottantes, la transition du moulin et le chemin. Les anciens designs extérieurs R2 et les assets gelés sont conservés. **Le rendu réel, la cohérence perçue et le ressenti restent à valider par Ryan**, sur le village et le chemin **jusqu’au refuge**.

## Jouer et vérifier cette passe

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5**. Choisir **« Jouer la mission 1 »** et cliquer dans le jeu pour prendre le contrôle.
2. Ouvrir **F3**, cocher les repères voulus, puis fermer le panneau. Les géométries et identifiants cochés doivent rester visibles pendant le déplacement et après un changement de zone. La pause les masque temporairement, la reprise les restaure. **Recommencer** ou revenir au menu efface la session de diagnostic.
3. Entrer dans les maisons et en ressortir avec **E**. Une transition sans texte ne doit plus afficher un dialogue vide **« Fermer [E] »**. Les vrais dialogues, dont celui du boss, conservent leur titre, leur texte et leur bouton.
4. Dans les intérieurs, vérifier l’adossement des meubles, la circulation centrale, les chaises proches des tables et orientées vers elles, ainsi que l’alignement des bancs de la chapelle vers l’autel. Dans la maison 2, la fenêtre reste sur son mur ; la barricade est sur la porte intérieure et ne devient interactive qu’après les examens de la table, de la fenêtre et de la porte.
5. Dans le village et sur le chemin jusqu’au refuge, vérifier l’absence d’icônes rondes flottantes dans le périmètre corrigé. Les fausses interactions `#place-corpse` et `#place-tracks` sont supprimées. `#mill-door` utilise la façade R2 existante, sans porte volante ni obstacle invisible ajouté.
6. Suivre **« PRENDRE LE CHEMIN DU MOULIN »**. `#path-cart` doit utiliser le chariot brisé R2 et `#path-corpse` le raster humanoïde préservé, couché au sol. Le sol, la route et les rangées d’arbres doivent masquer les bords de la zone depuis les positions jouables. **S’arrêter au refuge** et signaler les défauts avec leur identifiant F3 `#id`.
7. Deux anciennes icônes, `#path-mill-sign` et `#mill-path-exit`, restent des **exceptions hors du périmètre corrigé après le refuge**. Elles ne sont pas déclarées visuellement validées. Ne pas évaluer le boss, le rite ou la sortie dans ce playtest.

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Mode développement F3

- **Vitesse :** multiplicateur de **0,25 à 4**.
- **Lanterne :** puissance de **0 à 8**, portée de **1 à 30**.
- **Vie :** valeur exacte et boutons **−25, −5, +5, +25**. Une valeur vide ou invalide est ignorée ; **0 PV** déclenche la mort.
- **Repères :** collisions, interactions avec `#id`, attaques et télégraphes, épée, PNJ et cercle d’arène. Les cercles de diagnostic sont des lignes horizontales, pas des sprites volants.
- **Fermeture :** le panneau et les verrous de saisie se ferment, les repères cochés persistent dans la même session.
- **Reset des réglages :** vitesse `1`, puissance `2,7`, portée `11`, interactions seules cochées.
- **Nouvelle session :** Recommencer ou revenir au menu détruit les repères et réinitialise les réglages. F3 ne s’ouvre pas pendant un dialogue.

## Corrections publiées

- [`40a3e7c92af95b589c85fda5643f7a56be3d52d2`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/40a3e7c92af95b589c85fda5643f7a56be3d52d2), **« Corrige les dialogues vides et la persistance des repères F3 »** : les pages vides sont filtrées sans bloquer les téléports ni les événements de mission ; le panneau F3 et les overlays ont désormais des cycles de vie distincts.
- [`9c9ed6bdfba83934df02660fa14afc6b3d636a21`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/9c9ed6bdfba83934df02660fa14afc6b3d636a21), **« Corrige les intérieurs et le chemin de Valmire »** : meubles et chapelle réorganisés, barricade replacée, fausses interactions et icônes du périmètre supprimées, façade du moulin réutilisée, chariot et cadavre R2 rétablis, chemin compacté et bords masqués par le sol, la route et 204 arbres R2.
- [`b21db095661b1f31e673cf0c514db112edfb2f38`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b21db095661b1f31e673cf0c514db112edfb2f38), **« Aligne les chaises avec les tables dans les intérieurs »** : les trois chaises sont rapprochées des plateaux sans intersection de volumes et conservent leur orientation vers la table.
- Le diff de `9c9ed6b` est limité à `mission-1-content.js`, `mission-1-system.js` et `standalone-app-prefix.js` : **531 ajouts, 218 suppressions**. Le diff de `40a3e7c` est limité à `menu-prologue-init.js` : **79 ajouts, 19 suppressions**. Celui de `b21db09` est limité à `mission-1-content.js` : **3 ajouts, 3 suppressions**.

## Commandes

- **WASD** : se déplacer.
- **Souris** : regarder.
- **Clic** : épée pendant le contrôle.
- **E** : interagir et faire avancer les dialogues sans perdre le contrôle.
- **F** : lanterne.
- **R** : soin.
- **Espace** : saut.
- **Maj** : Pas de cendre après le rite.
- **M** : son.
- **F3** : mode développement.
- **Échap** : pause.

## Modifier et publier

1. Modifier les sources dans `mission-1-30min/js/`, `mission-1-30min/css/` ou la coquille racine. Conserver les **12 scripts classiques et leur ordre**.
2. Exécuter les tests système, géométriques, runtime, préservation, accessibilité, statiques et contre-tests sur les fichiers rechargés depuis le commit exact. Injecter les régressions dans des copies temporaires, jamais dans le candidat, puis rejouer le candidat seul.
3. Vérifier les contacts au sol et aux murs, la contenance des collisions, les relations sémantiques entre objets, la présentation R2 extérieure et l’identité exacte du build testé. Inspecter des plans de dessus de la scène complète et rejouer des chemins avec le vrai `movePlayer`, le rayon joueur et `getNearestInteraction`. Une planche de modèles isolés ne suffit pas à valider leur placement dans la scène.
4. **Faire un commit sur `main` après chaque modification logique** et revérifier le HEAD distant avant chaque push. Vérifier ensuite le diff, les blobs et les contenus relus.
5. Attendre GitHub Pages, recharger avec **Ctrl+F5**, vérifier la console et jouer dans un vrai navigateur. Les blobs prouvent le dépôt, pas les fichiers réellement rechargés par Pages.
6. Recharger le skill `amelioration-lefleau` et exécuter les 18 contrôles de `audit-post-travail.md` avant de demander un playtest humain.

Ne pas recompresser les assets gelés dans `prologue-frames.js` et `standalone-helpers.js`. Ne pas modifier les **33 frames**, le Sang Noir `#000000`, les dialogues non concernés, les **cinq Rôdeurs de 45 PV**, les **deux invocations** ou le **boss de 450 PV** sans demande explicite. Ne pas ajouter de modèle procédural extérieur à la place des sprites R2.

## Structure

- `../LeFleauDuSangNoir-Mission1-30min.html` : coquille HTML, CSP et ordre des 12 scripts.
- `css/pixel-font.css` et `css/menu-prologue-style.css` : police, menus, HUD et panneau F3.
- `js/standalone-helpers.js` et `js/prologue-frames.js` : helpers, manifeste embarqué et frames gelées.
- `js/standalone-app-prefix.js` : sprites R2, intérieurs, épée, Sang Noir et lanterne.
- `js/mission-1-content.js` : zones, cibles, meubles et dialogues.
- `js/mission-1-system.js` : progression, interactions, intérieurs, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation, boucle principale, dialogues, prompts et mode F3.
- Les autres scripts conservent leurs rôles et leur ordre dans la coquille.

## Validation et limites

Sur le candidat [`b21db095661b1f31e673cf0c514db112edfb2f38`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b21db095661b1f31e673cf0c514db112edfb2f38), après les contre-tests et un nouveau rejeu du candidat seul :

- **140 contrôles de réconciliation PASS**, portant sur les 17 fichiers rechargés depuis ce commit par contenu, taille, SHA-256 et blob Git.
- **61 contrôles système PASS**, dont les dix zones, les routes, les cibles, les présentations R2 et les suppressions demandées.
- **252 contrôles géométriques PASS**, avec **quatre exceptions documentées** : deux supports muraux ou sur table et deux anciennes icônes hors périmètre.
- **42 contrôles runtime simulé PASS**, **27 rendus factices**, `finalMode: "playing"`, aucun avertissement Three.js.
- **9 contrôles de préservation PASS** et **56 contrôles statiques PASS** sur 17 fichiers et 12 scripts.
- **26 contrôles d’accessibilité PASS**, avec **21 chemins réussis sur 21**, une grille de 0,25 m, le vrai rayon joueur de 0,34 m, `movePlayer` et `getNearestInteraction`.
- **17 contre-tests de régression PASS** et **3 contre-tests d’accessibilité PASS**, chacun détectant le défaut injecté dans une copie temporaire.
- **66 contrôles de preview logicielle PASS**. La planche et les plans de dessus ont été inspectés par le modèle : chariot et cadavre sont identifiables, ruine et refuge distincts, chaises alignées et allée de chapelle libre. Une arête fine du second plan croisé du chariot reste visible dans le rendu oblique logiciel.
- Les compteurs mesurent des catégories différentes et **ne sont pas additionnés**. Les avertissements Node `UNDICI-EHPA` sont environnementaux.

Ces tests utilisent des DOM, renderer et Web Audio simulés ainsi que des rendus logiciels. Les plans de dessus projettent des boxes Three.js au sol : ils ne prouvent ni le contact visuel dans la scène complète, ni les textures, la lumière, l’occlusion, la caméra, la lanterne, le WebGL, les performances ou le ressenti. L’inspection logicielle montre encore de grands espaces centraux et un mobilier surtout périphérique dans les maisons : **la cohérence artistique globale et le ressenti de vide ne sont pas déclarés résolus**. La publication Pages reste **PARTIELLE** tant que les JavaScript effectivement servis ne sont pas tous relus. Aucun navigateur réel automatisé, playtest humain ou validation artistique de Ryan n’a été réalisé sur cette révision.

Les anciennes estimations de durée ne s’appliquent plus. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes.
