# Mission 4 : La Cité-Noire, slice 3 greybox

## Statut

Candidate Three.js réversible pour la slice 3. Le parcours logique relie les
quartiers, l'abattoir, le rite et la sortie vers le palais. Ce n'est pas la
mission complète de 50 minutes. La durée, le rendu, l'audio perçu, le confort et
l'équilibrage ne sont pas validés.

Page racine : `LeFleauDuSangNoir-Mission4.html`. L'ancien prototype
`mission-4-cite-noire`, sa page, ses tests et son rapport ne sont pas restaurés.
Aucun vrai navigateur, WebGL, écoute réelle ou playtest humain n'a été réalisé.

## Contenu implémenté

- Départ autonome avec le contre acquis et le Combo verrouillé. Une sauvegarde M3
  validée et terminée peut être importée par « Continuer ».
- Quatre quartiers en ordre libre :
  - caserne : trois cloches à désactiver et archives avec l'ordre royal canonique ;
  - aqueduc : vanne, pont, lit drainé et traversée réelle de la rivière ;
  - marché : barricade à briser et raccourcis ;
  - cathédrale : clef de l'abattoir et route de toits conditionnée par cette clef.
- Égouts optionnels reliant l'aqueduc au marché, avec Colosse, page provisoire et
  réapprovisionnement de fioles. Aucun kill n'est requis pour ces deux interactions.
- Capitaine Rovan après deux objectifs de quartier. Le dialogue de base complet et
  la branche « Le roi m'envoie » sont canoniques. Rovan fuit et n'est jamais une
  cible. Les variantes liées au quartier sont provisoires et étiquetées.
- Abattoir ouvert par les quatre objectifs et la clef. Tables de protection et
  crocs suspendus. Boucher de 1 250 PV, phases à 60 % et 30 %.
- Deux contres réussis, ou une charge stoppée par un croc, ouvrent une fenêtre de
  6 s avec le Nœud exposé et les dégâts doublés. Le compteur de contres expire
  après 12 s.
- Six zones de feu : trois à partir de la phase 1 et trois à partir de la phase 2.
  Leur temps de préparation est visible. Leurs dégâts actifs sont implémentés dans
  le noyau et couverts par des simulations avec vérification de la hauteur du foyer.
- Rite de la Chair : « Que la chair se souvienne. ». Le Nœud de chair reste dans
  l'inventaire réel. Combo de Sang débloqué : 18/18/32 dégâts, intervalle de 0,38 s,
  mémoire d’enchaînement et dash annulable après le deuxième coup.
- Trois pantins et une Sentinelle après le rite pour tester le Combo, puis sortie
  vers le Palais de Gallia.

## Fichiers, sauvegardes et tests

- `js/mission-4-world.js` : monde, dialogues, handlers et règles M4.
- `js/slice3-boot.js` et page HTML racine.
- Noyau, runtime, options, audio, style et tests partagés depuis
  `../mission-3-45min/`, détaillé dans son README.
- Sauvegardes version 2 : clé partagée `gallia.slice3.save.v2` et slots `.m3`/`.m4`.
  Options version 3 : `gallia.slice3.options.v3`. Les sauvegardes de jeu v1 ne sont
  pas migrées automatiquement.
- Tests de la candidate : 74 contrôles principaux, dont 15 tests adversariaux
  ajoutés, 111 contre-tests, 41 contrôles de traversal, 15 contrôles audio factices
  et smoke tests runtime M3/M4 de 35/40 frames factices, tous sans échec. Syntaxe
  valide pour les 15 JavaScript de la candidate. Ces compteurs sont distincts, non
  additifs et logiciels uniquement. Le README M3 détaille les correctifs communs.

## Choix de travail réversibles, pas du canon

- Géométrie, placements, checkpoints et statistiques non fixées par la bible.
- Boucher : 1 250 PV, balayage de chaîne avec télégraphe de 0,8 s et crochet de
  0,7 s. Les fenêtres et valeurs non fixées par le canon restent provisoires.
- Hors Combo, le cooldown de l'épée est multiplié par 0,85 pour représenter la
  vitesse d'attaque augmentée. Ce choix est étiqueté provisoire dans le dialogue.
- HUD, boussole optionnelle, synthèse audio et présentation greybox provisoires.

## Limites et arbitrages restant nécessaires

- Une reprise manuelle en cours de boss recrée le Boucher éveillé à ses 1 250 PV
  tout en conservant les PV du joueur. Le diagnostic avec 777 PV source et 33 PV
  joueur confirme ce comportement v2, également présent pour le Gardien à 950 PV.
  Le format de sauvegarde n'a pas été changé sans arbitrage. La remise à pleine vie
  canonique après une mort contre un boss ne tranche pas explicitement ce cas.
- `requiresRovanForAbattoir` reste à `false`. Le canon impose quatre objectifs et
  la clef, et fait apparaître Rovan après deux objectifs, mais ne dit pas clairement
  que sa rencontre est un cinquième verrou. Cette interprétation est à arbitrer.
- La Sentinelle dite d'élite de la cathédrale utilise les statistiques de base.
  C'est un placeholder assumé, pas des statistiques d'élite validées.
- La page du Colosse et le réapprovisionnement de fioles ne demandent pas de tuer
  le Colosse. Ce choix préserve la règle « aucun kill obligatoire », mais son
  interprétation narrative reste provisoire. Le texte de la page est étiqueté.
- Les Veines sont posées à `y = 0` et soumises à la gravité. Leur placement réel
  sur des murs, toits ou plafonds n'est pas implémenté.
- Les télégraphes de feu ont un windup visuel mais pas de son d'avertissement
  avancé. Le feu actif conserve le ton procédural non spatial existant. Toute
  évolution audio demande un arbitrage et une écoute réelle.
- PC clavier/souris uniquement, sans tactile. Aucune durée de 50 minutes n'a été
  mesurée et aucun remplissage obligatoire ne doit être ajouté pour l'atteindre.
- Aucun vrai navigateur, WebGL, capture GPU, écoute réelle, mesure de performance,
  appareil physique ou playtest humain n'a été réalisé.
- Aucun asset raster, palette ou manifeste DA n'est modifié. La greybox 3D et son
  HUD attendent une validation visuelle.
