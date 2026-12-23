
Version candidate multi-fichiers de **LeFléauDuSangNoir**, publiée sur GitHub Pages. Les anciens designs extérieurs R2 sont conservés. La passe courante corrige la continuité des villageois, remplace la jauge de vie par le Sang Noir sur l’épée, ajoute le mode développement **F3** et nettoie les interactions. Le rendu réel et le ressenti restent à valider par Ryan. Le périmètre de test reste le village et le chemin **jusqu’au refuge**.

## Jouer et vérifier cette passe

1. Ouvrir https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html puis recharger avec **Ctrl+F5** pour vider l’ancienne version du cache.
2. Choisir **« Jouer la mission 1 »**, puis cliquer dans le jeu pour prendre le contrôle.
3. Regarder les villageois fuir et entrer dans les trois maisons accessibles, puis entrer soi-même avec **E** avant, pendant et après leur traversée du seuil. Le relais doit éviter toute apparition directe à la place finale, tout double et toute réapparition extérieure. Tester aussi une sortie pendant le relais, une réentrée, une pause et un respawn. Le quatrième fuyard, dont la maison n’a pas d’intérieur accessible, ne doit pas être téléporté.
4. Devant une maison, vérifier qu’aucune image de porte ne flotte et que le prompt dit simplement **« ENTRER DANS LA MAISON »**, sans rappel de touche ni ordinal. L’interaction **« EXAMINER LE CORPS AU SEUIL »** a été supprimée ; le cadavre décoratif et les autres interactions de corps sont conservés.
5. Vérifier que l’ancienne jauge et le texte de vie en bas à gauche ont disparu. Le Sang Noir strictement `#000000` progresse sur l’épée de la pointe vers le manche quand les PV diminuent. Une petite trace reste visible à la pointe à vie pleine. Le manche n’est atteint qu’à **0 PV**, qui déclenche la mort. Un tremblement progressif de la main apparaît sous **25 %** de vie, dans le respect du réglage de confort.
6. Appuyer sur **F3** pour ouvrir le mode développement. Il est désactivé au démarrage et gèle le monde, le chronomètre, les PNJ et les ennemis. Un clic de reprise est demandé à la fermeture, sans attaque involontaire.
7. Dans F3, tester la vitesse, la puissance et la portée de la lanterne, les PV exacts et les boutons **±5 / ±25**, puis les repères de collisions, interactions, attaques, épée et PNJ. Chaque interaction porte un identifiant stable sous la forme `#id`. Les réglages persistent après fermeture jusqu’au reset ou au rechargement.
8. Suivre **« PRENDRE LE CHEMIN DU MOULIN »**. Les maisons, le puits, l’Aveugle et les autres lectures du village sont facultatifs. Pour cette passe, s’arrêter au **refuge** et signaler les défauts visuels, les incohérences d’état, les collisions, la console et le rythme. Ne pas évaluer le boss, le rite ou la sortie.

**Aucun kill n’est requis pour progresser.** L’ancien fichier `LeFléauDuSangNoir.html` est une version partielle conservée séparément ; ne pas l’utiliser pour tester cette candidate.

## Mode développement F3

- **Vitesse :** multiplicateur de **0,25 à 4**.
- **Lanterne :** puissance de **0 à 8**, portée de **1 à 30**.
- **Vie :** valeur exacte et boutons **−25, −5, +5, +25**. Une valeur vide ou invalide est ignorée ; **0 PV** déclenche la mort et ferme F3.
- **Repères :** collisions et bornes du chemin, interactions avec `#id`, attaques et télégraphes, épée, PNJ et cercle d’arène.
- **Reset :** vitesse `1`, puissance `2,7`, portée `11` ; seules les interactions restent affichées.
- **Persistance :** les réglages sont conservés après fermeture de F3, jusqu’au reset ou au rechargement de la page. F3 ne s’ouvre pas pendant un dialogue.

## Révisions publiées

- **Socle visuel conservé :** restauration R2 `e318f0cbc149aebabae200325e5be30a5a383710`, portes flottantes retirées dans `6d0001dae54ea6f18f32f5d8c7cbcf2a4f4abf51`, publication réparée dans `68974e69b0c6b28ce5d6765c2f9727ca08f928a0` et matières intérieures dans `8639703783e382a4a2d67844afc0cbcc996c1266`. Sept cibles conservent **E** avec `hideIcon: true`, sans entrée physique continue ajoutée.
- **Villageois :** `1aa0bc1042eefde6edf35ee2579c84eaaeeb0812` relie les fuyards aux trois intérieurs accessibles et `f509a2ebc49527681d2b093314de82c703edb801` poursuit leur fuite hors écran. `ed031892eb92e8a21225f3895f60592941d36974` ajoute le relais par le seuil avec les états `idle`, `entering` et `inside`, une traversée de 1,1 s et le temps monde figé en menu ou pause. La proximité et la progression sont toutes deux requises, car le trajet de la première maison est court. Une entrée anticipée ne crée ni copie prématurée ni apparition directe à la place finale.
- **Sang Noir :** `4369d992b8d68ba296460459fdf40de92fd36a6d` remplace la jauge par 21 paliers procéduraux sur l’épée et ajoute le tremblement sous 25 %. `261707942371e6c66e681d0f1ecc08c78e7fac1b` répare les fichiers tronqués lors de l’envoi.
- **Mode développement :** `85def2aa1dc6d308577be6d706142f600f3bcef0` ajoute F3, les réglages réels, le gel du monde et les identifiants des interactions.
- **Nettoyage des interactions :** `378863e1f61c579c1f506bb6098d896b69954fd7` supprime `first-corpse` et son drapeau, retire les ordinaux des libellés et supprime les préfixes de touche des prompts. Les boutons de dialogue **Continuer [E] / Fermer [E]**, l’aide générale et les tutoriels conservent leurs indications de touches.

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

1. Modifier les sources directement dans `mission-1-30min/js/`, `mission-1-30min/css/` ou la page racine `LeFleauDuSangNoir-Mission1-30min.html`.
2. Conserver les 12 scripts classiques et leur ordre dans la page racine. Ne pas les transformer en modules.
3. Exécuter les tests disponibles dans l’environnement de développement avant de déclarer une modification validée. Les scripts de test ne sont pas publiés dans ce dossier Pages.
4. **Faire un commit sur `main` après chaque modification logique.** Ne pas accumuler plusieurs modifications non poussées et revérifier le HEAD distant avant chaque push.
5. Vérifier le diff, le commit et les blobs distants, attendre GitHub Pages, puis recharger avec **Ctrl+F5**.
6. Vérifier la console et jouer la modification dans un vrai navigateur. Joindre les résultats et les limites de validation au rapport de mission.
7. Recharger le skill `amelioration-lefleau` et exécuter les 18 contrôles de `audit-post-travail.md` avant de laisser Ryan tester.

Ne pas recompresser, régénérer ou reformater les assets gelés dans `prologue-frames.js` et `standalone-helpers.js`. Ne pas modifier les 33 frames validées, le Sang Noir `#000000`, les cinq Rôdeurs de 45 PV, les deux invocations uniques ou le boss de 450 PV sans demande explicite. Ne pas réécrire le dialogue de l’Aveugle à la place de Ryan.

## Structure

- `../LeFleauDuSangNoir-Mission1-30min.html` : coquille HTML, CSP et ordre des 12 scripts.
- `css/pixel-font.css` : police pixel intégrée.
- `css/menu-prologue-style.css` : menus, HUD et panneau F3.
- `js/three.r128.min.js` : Three.js r128 et sa licence dans `../THREE-LICENSE.txt`.
- `js/standalone-helpers.js` : helpers, manifeste DA et assets R2 préservés.
- `js/prologue-frames.js` : frames gelées.
- `js/standalone-app-prefix.js` : sprites R2 extérieurs, intérieurs procéduraux, épée, Sang Noir et lanterne.
- `js/audio-system.js` : synthèse sonore procédurale.
- `js/rodeur-system.js` : Rôdeurs.
- `js/arrival-system.js` : arrivée, portes R2, fuite hors écran et présences intérieures.
- `js/village-interactions.js` : interactions du village.
- `js/prologue-draw.js` : dessin du prologue.
- `js/mission-1-content.js` : zones, cibles, meubles et dialogues de la mission.
- `js/mission-1-system.js` : progression, interactions, intérieurs, énigmes, combat et rite.
- `js/menu-prologue-init.js` : initialisation, boucle principale, prompts et mode F3.

## Validation et limites

Sur les sources runtime publiées dans `ed031892eb92e8a21225f3895f60592941d36974`, avec ce guide actualisé :

- **1 020 assertions système PASS**, couvrant les dix zones, les collisions, les trajectoires des PNJ, les entrées anticipées et tardives, les courts trajets, les sorties pendant le relais, les réentrées, les respawns, les 21 paliers de sang, la progression et les libellés. Il s’agit d’assertions, pas de 1 020 fonctionnalités distinctes.
- **132 contrôles runtime Pages simulé PASS**, avec **143 rendus factices**, dont le relais par le seuil, la pause, F3, le Sang Noir et le prompt exact `ENTRER DANS LA MAISON`.
- **262 contrôles statiques Pages PASS**, incluant la syntaxe des **12 scripts** vérifiée avec `node --check`, les empreintes des 17 fichiers et l’absence de nouveau littéral de couleur par rapport à la base `261707` et aux palettes existantes.
- **13 contre-tests PASS**. Chaque variante réintroduit un défaut précis et doit échouer avec le message attendu. Le candidat est rejoué séparément ; ces échecs volontaires ne sont pas additionnés aux 132 contrôles.
- **33 contrôles de planche logicielle intérieure PASS** et **21 contrôles de planche du Sang Noir PASS**, régénérés depuis les scripts courants puis inspectés par le modèle. Ces planches ne sont ni des captures WebGL ni une validation artistique.
- **17 fichiers Pages sur 17 réconciliés avec le dépôt GitHub** à `ed031892` par taille, SHA-256 et blob Git avant la publication de ce guide. La réconciliation du commit de ce guide et du commit documentaire est consignée séparément dans le rapport de mission.
- Aucun avertissement Three.js dans les tests système et runtime. Les avertissements Node `UNDICI-EHPA` sont environnementaux et sans rapport avec le jeu.
- Les compteurs ci-dessus mesurent des catégories différentes et **ne sont pas additionnés** pour former un score global.

Ces tests utilisent des DOM, renderer et Web Audio simulés. Ils ne prouvent ni le rendu WebGL réel, ni la continuité visuelle perçue des PNJ, ni les couleurs sous la lanterne, ni les performances, ni l’écoute, ni le plaisir de jeu. Aucun navigateur réel automatisé, playtest humain ou validation artistique de Ryan n’a été réalisé sur cette révision. Les blobs prouvent le contenu du dépôt GitHub, pas les JavaScript effectivement servis ou rechargés par Pages.

Les anciennes estimations de durée décrivaient une version avec des lectures obligatoires et **ne s’appliquent plus à cette révision**. La durée n’a pas été recalculée. Ne pas ajouter de remplissage obligatoire pour atteindre 30 minutes ; le canon de durée reste à arbitrer après un vrai playtest.
