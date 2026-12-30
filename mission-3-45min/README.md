# Mission 3 : Les Ruines Anciennes, slice 3 greybox

## Statut

Candidate Three.js réversible pour la slice 3 de la bible, « map ouverte, contre
et combo ». Le parcours logique de la greybox va de l'entrée à l'inscription de
sortie. Ce n'est pas la mission complète de 45 minutes. La durée, le rendu, le
confort, l'audio perçu et l'équilibrage ne sont pas validés.

Page racine : `LeFleauDuSangNoir-Mission3.html`. Le runtime n'a pas été exécuté
dans un vrai navigateur. Les résultats ci-dessous sont des tests Node et des
simulations, pas une preuve WebGL, une écoute ou un playtest humain.

## Contenu implémenté

- Départ autonome avec 125 PV, deux fioles, dash de 7 m, course, double saut,
  Cœur de cendre et Poumon de cire. Contre et Combo verrouillés.
- Trois approches libres : galerie inondée avec plateformes, archive effondrée
  et chaussée extérieure. Leurs fresques ouvrent les trois verrous du sanctuaire.
- Catacombes optionnelles accessibles par une rampe, avec mémoire provisoire et
  fiole temporaire. Son mesh est masqué après le ramassage et restauré au respawn.
  Aucun kill d'ennemi normal n'est requis.
- Gardien aux Deux Visages : 950 PV, deux chaînes de 60 PV, phases à 65 % et 30 %.
  Le contre n'est pas encore acquis pendant ce combat.
- Rite du Regard : « Que le regard brise la chaîne. ». L'Œil de basalte reste dans
  l'inventaire réel et le contre parfait est débloqué.
- Tutoriel après le rite : une Sentinelle isolée apparaît seulement après le rite.
  Les murs bloquent désormais son aggro et ses coups de mêlée. Le joueur conserve
  un plancher canonique de 1 PV tant que le contre n'a pas réussi.
- Inscription « Ce que le Porteur récupère, Gallia le perd. », objectif de
  traversée de la Cité-Noire et écran de fin de greybox.

## Fichiers

- `js/slice3-core.js` : noyau pur partagé, déplacement, combat, ennemis, boss,
  objectifs, interactions, règles et sauvegardes.
- `js/mission-3-world.js` : géométrie, contenu, dialogues, handlers et règles M3.
- `js/slice3-settings.js` : options, accessibilité et remappage clavier.
- `js/slice3-audio.js` : synthèse Web Audio procédurale sans voix.
- `js/slice3-render.js` : runtime Three.js r128 partagé, rendu 480 × 270, HUD,
  dialogues, télégraphes, sauvegarde et import de campagne.
- `js/slice3-boot.js`, `css/slice3.css`, page HTML et `tests/`.
- Three.js est chargé depuis `mission-1-30min/js/three.r128.min.js` sans modifier
  ce fichier ni aucun autre fichier des missions 1 et 2.

## Sauvegardes et options

- Format de sauvegarde version 2. Clé partagée `gallia.slice3.save.v2` et slots
  `gallia.slice3.save.v2.m3` et `gallia.slice3.save.v2.m4`.
- Options version 3 dans `gallia.slice3.options.v3`, avec lecture des anciennes
  clés d'options v1 et v2.
- La page M4 peut importer une sauvegarde M3 validée et terminée. Les capacités,
  reliques et rites sont conservés.
- Les sauvegardes de jeu v1 ne sont pas migrées automatiquement vers v2.
- Point à arbitrer : une reprise manuelle en cours de boss recrée ce boss éveillé à
  pleine vie tout en conservant les PV du joueur. Le diagnostic reproductible donne
  777 PV source contre 950 PV restaurés en M3 et 1 250 en M4, avec 33 PV joueur
  conservés. Le format v2 n'a pas été redesigné silencieusement. La règle canonique
  de remise à pleine vie concerne la mort contre un boss, pas explicitement ce cas.

## Correctifs techniques avec régression

- Les frappes du joueur exigent une ligne de visée 3D. Le collider propre de la
  barricade reste franchissable pour la frapper, mais il bloque toujours les ennemis
  placés derrière elle.
- Le sol ennemi utilise les mêmes crossing, stepUp et snapDown bornés que le joueur :
  plus de téléportation depuis dessous une plateforme, avec atterrissage et ressaut
  conservés.
- Une emprise acceptée pendant la fin vulnérable du dash interrompt ce dash pour
  permettre les deux coups sur l'ancre. L'invulnérabilité du début du dash est préservée.
- Un Choriste ne peut plus se choisir comme cible de soin, y compris si son dernier
  allié disparaît. L'épée et les deux premiers coups du Combo interrompent son soin ;
  le verrou canonique de 3 s et le troisième coup inchangé sont couverts par les tests.
- Les entrées souris et clavier simultanées sont toutes deux consommées. Les répétitions
  clavier de F, M, Échap, J et E ne basculent plus la lanterne, le son, la pause, le
  journal ou les pages de dialogue. Le HUD distingue « Sortie disponible » et
  « Mission terminée » après le drapeau de fin de chaque greybox.

## Tests exécutés sur la candidate

- `node mission-3-45min/tests/slice3-tests.js` : 74 contrôles, 0 échec, dont
  15 tests adversariaux ajoutés avec témoins de non-régression.
- `node mission-3-45min/tests/slice3-counter-tests.js` : 111 contrôles de mutation,
  sauvegarde et reachabilité, 0 échec.
- `node mission-3-45min/tests/slice3-traversal-tests.js` : 41 contrôles de
  traversal à 60 Hz, 0 échec.
- `node mission-3-45min/tests/slice3-audio-tests.js` : 15 contrôles avec Web Audio
  factice, 0 échec.
- `node mission-3-45min/tests/slice3-runtime-smoke.js` : M3 35 frames factices et
  M4 40 frames factices, avec DOM et Three.js factices.
- `node --check` : syntaxe valide pour les 15 fichiers JavaScript de la candidate,
  tests inclus.

Ces compteurs sont distincts et non additifs. Ils ne mesurent ni le rendu réel,
ni le réseau, ni les performances, ni le ressenti.

## Choix de travail réversibles, pas du canon

- Géométrie, placements, checkpoints et statistiques non fixées par la bible.
- Chaînes du Gardien : 60 PV chacune.
- Emprise du Gardien : immobilisation de 1,5 s et deux frappes sur l'ancre.
- Bouclier de la Sentinelle : coups frontaux réduits de 80 % hors étourdissement.
- Plancher supplémentaire de 1 PV pour la Sentinelle du tutoriel avant le premier
  contre réussi. C'est une protection anti-softlock, pas une règle canonique
  explicite. Seul le plancher de 1 PV du joueur est canonique.
- HUD, boussole optionnelle, synthèse audio et présentation greybox provisoires.

## Limites et arbitrages restant nécessaires

- PC clavier/souris uniquement. Pas de commandes tactiles dans ces deux pages.
- La « vision » de l'archive est une succession de pages de dialogue, pas une
  séquence interactive.
- Fiole des catacombes : le code ajoute une fiole jusqu'à `maximum + 1`. Un
  changement de checkpoint ou un respawn ramène les fioles au maximum. Le respawn
  rend aussi la fiole à nouveau disponible, pas le checkpoint. Le sous-titre actuel ne mentionne
  que le respawn. Ce décalage est documenté et n'a pas été corrigé sans arbitrage.
- Les Veines sont posées à `y = 0` et soumises à la gravité. Leur placement réel
  sur des murs ou plafonds n'est pas implémenté. L'exception de hauteur de leur
  attaque de zone est volontaire, car le canon les fait attaquer depuis les murs
  et les plafonds.
- Le texte de la mémoire des catacombes est provisoire et étiqueté dans le jeu.
- Aucune durée de 45 minutes n'a été mesurée. Aucun remplissage obligatoire ne doit
  être ajouté pour atteindre cette durée.
- Aucun vrai navigateur, WebGL, capture GPU, écoute réelle, mesure de performance,
  appareil physique ou playtest humain n'a été réalisé.
- Aucun asset raster, palette ou manifeste DA n'est modifié. La réserve de baseline
  concernant `#b52a2d` et `#6f1518`, absents du manifeste, reste à arbitrer séparément.
- La greybox 3D et son HUD attendent une validation visuelle. L'ancien prototype
  `mission-4-cite-noire` et l'ancien prototype M3/M4 ne sont pas restaurés.
