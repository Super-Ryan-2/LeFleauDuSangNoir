# Mission 2 : Le Monastère des Veines

## Statut

Campagne de mission 2 intégrée au point d’entrée unifié `LeFleauDuSangNoir.html`, avec noyau, dix zones, simulation, runtime Three.js, assets et audio procéduraux provisoires. Après le retour à pied dans le village et la réflexion finale, un fondu au noir précède la transition, qui transmet les PV et les fioles courants et ouvre directement le monastère. L’ancien `LeFleauDuSangNoir-Mission1-30min.html` est supprimé ; le HTML principal est le seul point d’entrée. Les choix M2-01 à M2-10 ci-dessous sont des choix de travail réversibles autorisés pour cette implémentation. Ils ne constituent ni une validation artistique, ni une validation audio, ni un équilibrage validé par Ryan, ni une preuve de rendu dans un vrai navigateur.

La bible canonique n'est pas réécrite. Les dialogues canoniques sont repris dans `js/mission-2-content.js`. Les textes entre crochets décrivent des actions ou des signaux, sans ajouter de voix. Le port Unreal Engine 5.9 reste séparé.

## Acquis du canon représentés

- Entrée après le premier rite et le fondu : PV et fioles courants transmis, dash acquis, course et double saut verrouillés. Aucune clef n’est requise pour entrer dans le monastère.
- Marche à 2,4 m/s, puis course automatique à 4,6 m/s après la récompense.
- Épée : 20 dégâts, intervalle de 0,65 s, portée de 2,2 m et arc de 100 degrés.
- Soin : deux fioles de 45 PV en 1 s, interruptible et vulnérable pendant la séquence.
- Dash : 7 m en 0,22 s, invulnérabilité initiale de 0,16 s, récupération de 0,75 s. La direction est verrouillée et une entrée analogique partielle conserve les 7 m.
- Double saut : impulsion de 5,8 m/s, un seul saut aérien, coyote time de 0,12 s et mémoire d'entrée de 0,15 s.
- Progression : Poumon de cire, reliquaire de la chapelle, rite du Souffle, puis course et double saut conjoints.
- Formule exacte : « Que le souffle franchisse les murs. »
- Boss : Chœur Écorché, 700 PV, phase 2 à 60 %, trois résonateurs, Poumon exposé 8 s avec dégâts ×2,5, ondes de 15 dégâts, lances de 20 et deux Choristes par phase.
- Aucun FPS, aucune arme à feu, aucune voix et aucun kill normal requis pour ouvrir les routes.

Les tableaux `recoveredRelics` et `completedRites` représentent l'inventaire réel et les rites accomplis. Un dépôt visuel dans un puits ou un reliquaire ne retire jamais une relique de l'inventaire. Aucun mécanisme de convocation jusqu'à la mission 6 n'est implémenté.

## Choix de travail réversibles M2-01 à M2-10

### M2-01 : entrée, sauvegarde et transition

L’entrée du monastère est ouverte par le relais de campagne, sans clef à ramasser dans la chapelle de Valmire. Le Cœur de cendre reste dans l’inventaire malgré son dépôt visuel au puits. Après le retour à pied dans le village, les murmures et la réflexion finale, un fondu au noir appelle le contrôleur de campagne et démarre le monastère avec les PV et les fioles courants. Les anciennes données `waxKey` restent lisibles pour migrer les sauvegardes existantes, mais ne conditionnent plus l’entrée.

La sauvegarde du noyau passe en version 2. Elle contient le checkpoint, la zone et la position, les capacités, les reliques, les rites, les portes, les raccourcis, les lectures, les dialogues, le temps de jeu et les morts. Les paramètres utilisent une clé distincte. Le runtime et la campagne couvrent aussi la vie, les fioles, les ennemis, les résonateurs et le boss. Une sauvegarde version 1 du socle initial peut être migrée explicitement avec un relais de campagne valide ; une donnée invalide est refusée sans écraser la sauvegarde existante. « Continuer » ne propose qu’une sauvegarde locale de mission 2 valide. La mission 1 reste une session sans sauvegarde persistante inventée.

### M2-02 : continuité physique des reliques

Le Cœur de cendre et le Poumon de cire restent conservés dans l'inventaire réel. Le Poumon est porté du Chœur Écorché jusqu'au reliquaire de la chapelle basse, où son dépôt visuel n'entraîne aucune perte d'inventaire. Aucun mécanisme de convocation jusqu'à la mission 6 n'est implémenté.

### M2-03 : boucle du Chœur Écorché

Chaque résonateur possède 60 PV. Tant qu'un résonateur est actif, le Poumon est protégé et les coups sur le corps ne retirent pas de PV au boss. Briser les trois résonateurs expose le Poumon pendant 8 s. Les coups pendant cette fenêtre infligent 50 dégâts, soit 20 × 2,5.

À la fin de la fenêtre, les résonateurs se reforment après 2,5 s et une nouvelle ouverture peut commencer. Les PV du boss sont conservés. Cette boucle répétable corrige le défaut d'une ouverture unique : le temps de 8 s ne permet pas d'infliger les 700 PV avec la cadence canonique de l'épée. Aucune réduction arbitraire des PV ou augmentation des dégâts n'est ajoutée.

### M2-04 : gravité, sauts et plateformes

La gravité de 12 m/s² et l'impulsion du saut simple de 4,4 m/s reprennent les valeurs de la mission 1. Le saut simple atteint environ 0,81 m. Les marches critiques font au plus 0,45 m et les sauts simples requis restent sous 0,70 m. Le double saut permet les plateformes de 1,80 m et le secret.

Le trou d'entrée fait 5 m et se franchit avec le dash. La galerie finale propose une course courte puis un trou de 4,5 m vers une plateforme large de 6 m située à 1,8 m, qui exige le double saut canonique à 5,8 m/s. La plateforme secrète est également à 1,8 m. Une chute replace le joueur au début du court passage ou au checkpoint, sans dégât ni perte de récompense ou de progression.

### M2-05 : Elianor et les choix

Elianor est vivante, non combattante et ne peut pas être tuée. Elle reste dans le scriptorium pendant la première rencontre, utilise les raccourcis pour apparaître devant le grand clocher, puis attend dans la galerie finale après le rite. Aucun dialogue important ne démarre pendant une attaque.

Les deux questions, « Comment le blesser ? » et « Comment te protéger ? », restent disponibles dans les deux ordres. Elles sont affichées comme choix cliquables ou utilisables au clavier, répétables et annulables ; revenir au dialogue ne les fait pas disparaître. Les entendre ne ferme aucune route, ne rend pas Elianor tuable et ne modifie aucun dialogue canonique.

### M2-06 : ennemis et rencontres

Valeurs de travail : Rôdeur calciné 60 PV, Traqueur 45 PV, Choriste 55 PV et Veine rampante 70 PV. Deux ennemis normaux au maximum attaquent simultanément. Une interruption empêche un Choriste de soigner pendant 3 s. Deux bonds de Traqueurs sont espacés d'au moins 0,8 s.

Les rencontres sont placées dans les catacombes, la tour ouest et la galerie est optionnelle. Les leviers et les lectures ouvrent les routes : tuer ces ennemis n'est jamais requis. Le scriptorium, les archives et les dialogues d'Elianor sont des espaces sûrs.

### M2-07 : signaux et timings du boss

L'onde sonore conserve une inspiration et trois notes pendant 1 s, puis inflige 15 dégâts dans son rayon ou derrière aucun résonateur. Les lances conservent une ligne visible et une note courte pendant 0,8 s, puis infligent 20 dégâts. En phase 2, les récupérations passent de 1,4 à 1,0 s après une onde et de 1,2 à 0,85 s après une lance.

Les cloches de phase 2 sont une proposition de travail : annonce de 1,1 s, anneau de 2,2 m et 25 dégâts. L'effondrement ne touche qu'une passerelle latérale facultative. La route critique reste praticable. Deux Choristes apparaissent une fois par phase. Leur sort de soin de 25 PV prend 1 s, est interruptible et ne peut pas être relancé pendant les 3 s suivant une interruption.

### M2-08 : connaissance d'Elianor et dernière scène

Elianor ne connaît pas l’identité du Porteur. Elle découvre la veine noire seulement lorsqu’elle touche la main du joueur après le rite. Sa dernière scène attend la fin du tutoriel de la galerie, puis donne l’objectif vers les Ruines Anciennes. La mission 3 n’est pas débloquée ni simulée dans cette campagne.

Seuls deux courts extraits sont disponibles pour les livres des Archives : « purification » pour le livre royal et « couronnement » pour le livre original. Les textes intégraux absents de la page du couronnement et de la lettre de la galerie est ne sont pas inventés. Ces deux props restent non interactifs. L’ancien drapeau de sauvegarde `eastGalleryLetterRead` est seulement conservé pour compatibilité ; il ne gonfle pas le compteur des objectifs facultatifs.

### M2-09 : objectifs, checkpoints et ventilation

Checkpoints : entrée, scriptorium, sortie des catacombes, pied du grand clocher, porte de l'arène, après rite et après récompense. Les lectures des deux livres ouvrent les catacombes. Le levier de sortie ouvre la tour ouest. La porte de l'arène enregistre le checkpoint avant le combat.

La ventilation visée est de 24 à 30 minutes pour un premier parcours critique avec observation et erreurs, 6 à 8 minutes pour le boss et 8 à 10 minutes pour les zones optionnelles et les retours. Ces estimations ne sont pas une mesure humaine des 40 minutes.

### M2-10 : équilibrage

Les PV, placements, dégâts de cloche et temps de récupération ajoutés sont des valeurs de travail. Les checkpoints réapprovisionnent les fioles et la vie. La mort conserve les lectures et les raccourcis, replace le joueur au checkpoint et réinitialise les ennemis non définitivement vaincus ainsi que le boss non vaincu. Le rendu, la difficulté, les performances et la durée doivent être playtestés.

## Contrats d’intégration

- `js/mission-2-content.js` : constantes canoniques, choix de travail et dialogues exacts.
- `js/mission-2-core.js` : mouvement normalisé, dash, sauts, progression et validation stricte des sauvegardes.
- `js/mission-2-world.js` : zones, plateformes, collisions, interactions, rencontres et checkpoints.
- `js/mission-2-simulation.js` : IA et machine à états du boss sans dépendance au rendu.
- `js/mission-2-assets.js` : scène Three.js et textures procédurales provisoires, avec désactivation et restauration de l’atmosphère de mission 1.
- `js/mission-2-audio.js` : musique instrumentale et signaux procéduraux provisoires, initialisés après un geste utilisateur.
- `js/mission-2-runtime.js` : déplacement, caméra, interactions, combat, HUD, événements, mort, chute et sauvegardes d’exécution.
- `js/mission-2-campaign.js` : adaptateur paresseux entre le menu de mission 1 et le runtime de mission 2.

Dans le HTML unifié, les 12 scripts classiques conservent leur ordre relatif. Les huit scripts de mission 2 sont insérés après `mission-1-system.js` et avant `menu-prologue-init.js`, dans l’ordre contenu, noyau, monde, simulation, assets, audio, runtime, campagne. Le runtime de mission 2 reste instancié paresseusement. Pendant la mission 2, le menu filtre les anciens systèmes de village, les Rôdeurs et les cues audio legacy pour éviter les doubles mises à jour et les doubles sons.

## Sols et tests

Les trente-deux rasters de planchers inspectés ne contiennent aucun pixel noir sur les surfaces marchables. Cette règle s’applique aussi aux futures missions. Elle ne prouve pas l’absence de zones sombres à l’écran sous l’éclairage, la lanterne ou le brouillard : ce rendu reste à vérifier dans un vrai navigateur.

Les commandes et compteurs distincts sont documentés dans `tests/mission-2-unified-20261229/README.md`. Le socle initial reste dans `tests/mission-2-20261229/` et les tests du monde et de la simulation dans `tests/mission-2-full-20261229/`. Les parcours du menu utilisent les vrais noyaux et runtimes avec DOM, canvas, WebGL et Web Audio simulés. Ils ne prouvent ni un rendu WebGL réel, ni une écoute réelle, ni les performances, ni l’équilibrage. Les rapports JSON générés sont exclus de `SHA256SUMS.txt` pour éviter les références circulaires.
