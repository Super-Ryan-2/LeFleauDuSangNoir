# Audit technique de la mission 1, candidate `cfd1345`

## Périmètre et commits

Demandes précédentes conservées : sol devant `#mill-door`, note remplaçant `#mill-hide` et vannes texturées, arène plus haute et frappe des deux mains, cadavre au sol et `#heart-relic` colorée, bouton F3 Appliquer, fondu après le rite sans sortie ni mini-tutoriel.

Nouvelle demande de Ryan : « Vu que c'est sur navigateur fait en sorte que ça soit également jouable sur mobile en appuyant sur un bouton dans le menu principal ».

Parent documentaire : `40647e799bd9d9dfbf2d20745715eb475d21bdc8`. Candidate runtime : [`cfd1345eb82fba75de8b25236061d21d127d757c`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c).

- [`b911919`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/b911919f08022e3c3ec0356276efe9cfa362b5ff) (30/6, 3 fichiers) : Corrige le sol du moulin et la saisie des PV.
- [`73726b5`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/73726b5f1672c003dfa2c3f599b0fd40351f269e) (38/72, 4 fichiers) : Remplace la cachette du moulin par une note et texture les vannes.
- [`1307c7d`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/1307c7decd6f85eb8e81cc86997060a84e138c19) (285/54, 4 fichiers) : Corrige l’arène, les attaques et la relique de la Mère.
- [`37511de`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/37511de4d6a9c2a6d3495613852e628c8b235b26) (62/120, 5 fichiers) : Termine le rite par un fondu au noir.
- [`cfd1345`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/cfd1345eb82fba75de8b25236061d21d127d757c) (416/17, 3 fichiers) : Ajoute un mode tactile mobile à la mission 1.

Le runtime publié contient **416 ajouts, 17 suppressions et trois fichiers**. Les contenus GitHub relus sont strictement identiques aux fichiers locaux. Le lot documentaire est séparé, limité à dix fichiers, sans JavaScript, HTML ou asset, et ne contient pas le SHA de son propre commit.

## Constat, cause probable et action mobile

- **Constat :** la candidate navigateur ne proposait pas de mode tactile dédié dans le menu principal.
- **Cause probable :** les entrées et le menu étaient conçus autour du clavier, de la souris et du pointer lock.
- **Action :** bouton `mobile-game` **Mobile tactile** lançant directement la mission 1 sans prologue ; joystick, glissement caméra et boutons **Épée, E, Saut, Dash, Soin, Lampe et Pause**. Pointer Events multi-touch avec capture, safe-areas et réutilisation des systèmes existants.
- **Préservation :** mode PC et pointer lock inchangés, aucun pointer lock ni overlay souris en mobile, commandes masquées pendant dialogues, pauses et blackouts, reprise et respawn immédiatement contrôlables. Noyau `mission-1-system.js`, contenu `mission-1-content.js`, assets/helpers et préfixe applicatif strictement inchangés.
- **Régression de relecture corrigée :** `restartPrologueButton.classList.toggle("hidden", mobileMode)` masque « Recommencer le prologue » dans la pause mobile et le conserve sur PC. Deux contrôles couvrent ce garde-fou.

Les six corrections précédentes restent dans le périmètre : trois segments de sol sans recouvrement, note et vannes texturées, arène de 7 m et `groundSlam`, cadavre horizontal persistant et relique séparée, `devHealthDraft` persistant, puis récompense, fondu de 2,4 s, noir de 0,8 s et retour au menu. Elles ne sont pas réécrites par le mode mobile.

## Preuves logicielles

Syntaxe **12/12**, contrôle statique mobile **18/18**, tactile simulé **41/41** avec 90 rendus factices, runtime feedback **26/26**, menu/F3/rite PC **24/24** avec 107 rendus factices et supplément final **91/91** avec 44 rendus factices, ces trois derniers avec `finalMode: "playing"`. Préservation **17/17**, continuité **123/123**, chemins **7/7 avec 4/4**, interactions moulin **72/72**, chemins moulin **38/38 avec 21/21 et trois transitions automatiques**, scène **23/23** en `PASS_PARTIAL_SOFTWARE_ONLY`. Contre-tests finaux **10/10 + 5/5**, moulin **16/16 + 3/3**, détections boss **20/20**. Le rejeu boss est **2/3** uniquement parce que le harnais d’assets historique échoue, avec `baseUnchanged: true` et `knownAssetHarnessFailureOnly: true`.

**Erratum assets :** `tests/test-mere-assets.js:172:66` lit encore `mission1Candidate.newAssets.find(...)`, alors que le manifeste courant utilise `embeddedManifestSync.newEmbeddedAssets`. Le test sort en échec après **34 contrôles réussis** sur `TypeError: Cannot read properties of undefined (reading 'find')`. L’ancien résultat **43/43 est retiré comme preuve courante**. Aucun défaut du jeu n’est confirmé par cette erreur, mais le harnais n’a pas été corrigé sans l’accord de Ryan. L’ancien invariant documentaire **95** lisait d’anciens rapports `stage4` ; il n’est pas rejoué ni revendiqué comme preuve fraîche. Tous les compteurs sont distincts et non additifs.

Les rapports correspondants sont regroupés dans le dossier de travail `reports/mobile-work/`. Les harnais tactiles, menu et supplément ont été régénérés sur le code final. Le seul pointer lock du test tactile survient au dernier contrôle explicitement PC. Les contre-tests utilisent des copies jetables et `baseUnchanged: true`.

Vérification statique : trois fichiers runtime changés, 16 runtimes comparés, 12 scripts dans l’ordre, identifiants uniques, CSP inchangée, aucune dépendance externe, `viewport-fit=cover`, safe-areas et Pointer Events avec capture. Les ensembles de littéraux hexadécimaux comptent **445 couleurs uniques avant et après**, sans couleur unique ajoutée ou supprimée. Les occurrences peuvent être déplacées ou réutilisées.

Le manifeste documenté hors `mission1Candidate` est égal au `DA_MANIFEST` embarqué. `embeddedManifestSync.newEmbeddedAssets` conserve `mission1-boss-hand-charred` et `mission1-heart-relic`. Ces catégories sont distinctes et non additives. Les rendus factices ne sont pas des captures GPU.

## Échec d’outillage connu

`tests/test-mere-assets.js:172:66` lit `docsManifest.mission1Candidate.newAssets.find(...)` alors que le manifeste courant expose `embeddedManifestSync.newEmbeddedAssets`. Le test échoue après **34 contrôles réussis** avec `TypeError: Cannot read properties of undefined (reading 'find')`.

- **Défaut du jeu confirmé :** non.
- **Défaut du harnais local confirmé :** oui, identifiant `QUICK-ASSET-HARNESS-SCHEMA`.
- **Ancien 43/43 :** retiré comme preuve courante.
- **Correctif :** non appliqué, il attend l’autorisation explicite de Ryan.
- **Conséquence :** rejeu boss 2/3 uniquement pour cette raison, détections boss 20/20 et base inchangée. L’ancien invariant documentaire 95 n’est pas rejoué ni présenté comme preuve fraîche.

## Publication et contrôles bloqués

Le commit runtime et ses trois contenus sont vérifiés sur GitHub. Pages reste `PASS_PARTIAL` : CSS menu exact de **22 403 octets**, SHA-256 `9d238f72d0ca6cc50112119a0c117a006360d39726674ed926bbaa8b456a19ad`, HTML seulement extrait avec marqueur courant. HTML brut et libellés non comparés, zéro JavaScript servi comparé, `runtimeDeploymentProven: false`. Ne pas rouvrir les URL JavaScript refusées.

Aucun vrai navigateur, WebGL interactif, appareil mobile, console réelle, capture GPU, écoute réelle, mesure de performance ou playtest humain n’est disponible. Les contrôles navigateur, inspection visuelle réelle, cohérence visuelle globale, performance et publication Pages complète restent bloqués. Les simulations ne valident ni le rendu, ni le multi-touch physique, ni le confort, ni l’acceptation artistique.

## Reste à tester

Aucun playtest humain n’est demandé tant que l’échec du harnais local n’est pas corrigé ou explicitement arbitré. Après cela, faire **Ctrl+F5** sur PC et recharger sans cache sur mobile, puis limiter le test aux six points PC et au point tactile du guide : bouton Mobile tactile, démarrage direct, joystick, caméra, sept actions, dialogue, pause, reprise et respawn. Ne pas étendre au village/refuge complet, à une sortie, à un mini-tutoriel, à toute la mission ou à une validation de performance.

L’audit final des **18 contrôles** doit être exécuté après le push documentaire sur le HEAD exact et consigné dans un rapport post-push séparé.