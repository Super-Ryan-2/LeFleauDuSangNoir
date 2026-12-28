---
name: "gallia-scenario"
title: "LeFléauDuSangNoir : bible de jeu"
type: "text/markdown"
---

# LeFléauDuSangNoir : bible de jeu

> **Statut dans Apprentissages :** bible complète intégrée à partir du canvas actuel. Les corrections vérifiées sont appliquées ; les points non arbitrés sont signalés dans le texte et dans le [rapport d’audit](knowledge://knowledge/gallia-horror/audit-synchronisation.md), qui fait partie de la source de vérité.

> Version de travail. Le joueur incarne le Porteur du Fléau depuis la première seconde jouable. Sir Lucian est un autre personnage et sera le boss final. Le jeu ne prononce jamais la phrase « vous êtes Sir Lucian » : c’est le joueur qui fait lui-même cette association.

> **Document du jeu en développement continu.** La caméra reste à la première personne pour l’exploration et les combats rapprochés, sans visée d’arme ni arme à feu. La direction du regard sert seulement à sélectionner les interactions proches. Les valeurs de dégâts, de vitesse, de durée et de santé sont des bases de travail à ajuster par playtests. **Stack de travail actuelle :** Three.js dans Vibe Work ; Blender et Unreal Engine sont mis de côté pour cette phase. Les outils définitifs seront confirmés par les vertical slices. **Cible actuelle :** PC ; Xbox est mis de côté pour l’instant.

> **Version audio actuelle :** aucune voix. Tous les dialogues et textes narratifs sont affichés en sous-titres. La musique est instrumentale, générée pour l’univers de Gallia et déclinée selon la mission et l’état du jeu : exploration, combat ou boss.

## 1. Verrou narratif du twist

- Le prologue parle de Sir Lucian à la troisième personne, puis enchaîne sur une vue à la première personne. Le joueur suppose qu’il incarne le chevalier, sans que le jeu le confirme.
- L’interface ne donne jamais le nom de Sir Lucian au personnage jouable.
- Les habitants l’appellent « chevalier », « étranger » ou « toi », jamais Lucian dans cette mission.
- Le Porteur reste peu loquace. Ses rares répliques ne revendiquent aucune identité.
- Les réactions étranges des PNJ ont d’abord une explication rassurante : peur de la maladie, hostilité, superstition. Après le twist, elles prennent leur vrai sens : ils reconnaissent le Porteur.

## 2. Boucle de progression, combat et level design

### Structure générale

- Le jeu contient **six missions**, hors prologue. Les missions 1 à 5 se terminent par un boss gardien d’une relique. La mission 6 oppose le joueur à Sir Lucian.
- Dans chacune des cinq premières missions, le joueur explore une région, traque le gardien d’une relique et le vainc. Sa défaite libère une **relique rituelle** portée dans son corps.
- Dans ces missions, le joueur utilise la relique pour accomplir une étape du rituel et débloque une capacité. Les boss suivants sont plus rapides, plus résistants et exigent les capacités précédentes.
- **Lecture apparente :** les reliques permettent d’accomplir un rituel de purification qui doit éradiquer le Fléau du Sang Noir.
- **Vérité :** le rituel rend sa puissance et sa mémoire au Porteur. Cette inversion n’est révélée clairement que dans la dernière mission.
- **Origine des boss et des reliques :** Lucian avait dispersé les cinq reliques dans cinq gardiens pour sceller le Porteur. Le Sang Noir a depuis corrompu ces gardiens. Les tuer et récupérer leurs reliques défait donc progressivement l’ancien sceau, sans que le joueur comprenne cette réalité au départ.

> **Point à trancher : continuité des reliques (audit P1).** Les missions 1 à 5 décrivent un dépôt physique des reliques sur des puits, reliquaires ou autels, tandis que la mission 6 semble les transporter jusqu’aux cinq reliquaires du sanctuaire. Le texte source ne précise pas si elles sont conservées, récupérées ou convoquées à distance. Aucune règle d’inventaire n’est déduite sans arbitrage.

### État initial et améliorations

- **Départ :** déplacement lent, épée basique, attaques lentes, peu de points de vie, soins limités et aucune capacité spéciale.
- **Mission 1 :** **Pas de cendre**, un dash, et une première augmentation des points de vie.
- **Mission 2 :** **course** et **double saut**.
- **Mission 3 :** **contre parfait**. Le joueur dévie une attaque ennemie au bon moment, étourdit l’adversaire et ouvre une contre-attaque.
- **Mission 4 :** **Combo de Sang**, un enchaînement rapide de trois coups, et une augmentation de la vitesse d’attaque.
- **Mission 5 :** **Frappe du Fléau**, une attaque chargée qui brise les gardes, et une nouvelle augmentation des points de vie.
- **Mission 6 :** **Forme du Porteur**, débloquée pendant le combat contre Lucian. Elle augmente la vitesse et les dégâts tout en renforçant les capacités déjà acquises.

### Direction des combats

- **Le jeu n’est pas un FPS** et ne repose sur aucune arme à feu ou logique de tir. La référence à *Doom: The Dark Ages* concerne uniquement le rythme, l’agressivité et la lecture des combats.
- Les combats sont rapprochés et deviennent de plus en plus rapides. Les monstres attaquent en groupe, enchaînent les feintes et obligent le joueur à rester mobile.
- Chaque attaque importante possède un double signal visuel et sonore. Le joueur peut l’esquiver avec le dash, la course ou le double saut, ou la contrer lorsque sa capacité est débloquée.
- Un contre réussi étourdit l’ennemi et crée une fenêtre de contre-attaque. Les boss suivants combinent attaques à esquiver, attaques à contrer et phases où il faut attaquer rapidement.

### Sas de test et prise en main des récompenses

Les missions 1 à 5 donnent chacune accès à un court espace sûr pour comprendre la récompense avant un combat difficile. La forme finale est exceptionnellement testée directement pendant le boss :

- **Mission 1 :** sur le chemin de sortie, après le rite du puits, un trou de 5 mètres et une ligne de flammes apprennent le dash sans ennemi.
- **Mission 2 :** la galerie de sortie impose une course courte puis un double saut vers une plateforme large ; une chute ramène au checkpoint sans perte de progression.
- **Mission 3 :** une Sentinelle isolée attend sur la sortie. Sa première attaque lente porte le signal blanc et sert de tutoriel au contre.
- **Mission 4 :** trois pantins de sang sur les toits permettent de répéter le Combo de Sang avant le départ vers le palais.
- **Mission 5 :** une porte blindée sur le chemin du trône ne peut être ouverte qu’avec la Frappe du Fléau ; deux gardes optionnels permettent ensuite de tester la charge en combat.
- **Mission 6 :** la Forme du Porteur est acquise pendant le boss et s’utilise immédiatement dans sa seconde phase.

### Ouverture progressive des maps

- **Mission 1 :** map très linéaire, pensée pour apprendre les bases.
- **Mission 2 :** parcours encore guidé, mais avec davantage de verticalité et de chemins secondaires.
- **Mission 3 :** première véritable map ouverte, avec plusieurs approches du boss.
- **Mission 4 :** grande ville ouverte composée de quartiers, de raccourcis et de zones secondaires.
- **Mission 5 :** vaste palais ouvert avec exploration verticale et plusieurs ailes.
- **Mission 6 :** approche ouverte du sanctuaire, puis arène de boss plus resserrée pour préserver la lisibilité du combat contre Lucian.

## 3. Prologue de LeFléauDuSangNoir

### Direction artistique

- Dessins à l’encre noire progressivement animés dans un **traitement pixel art 16 bits** : pixels visibles, palette limitée et dithering. Dans la version R2 du jeu, l’animation se limite à un recadrage lent, des braises et au fondu de transition. Aucun réseau de lignes noires arbitraires, grain de pellicule ou tracking n’est ajouté. Le Sang Noir reste strictement noir. Toute future déformation doit rester cohérente avec le dessin et être validée visuellement.
- Textes affichés à l’écran, sans voix off. Une musique grave et minimale accompagne les faits, sans narration parlée et sans utiliser la deuxième personne dans les textes.
- **Lecture cinématique automatique :** les images et les trois textes s’enchaînent seuls, sans chapitre visible, compteur, boutons, clic ou touche d’avancement. Échap peut uniquement ouvrir la pause. Les premier et troisième textes restent inchangés ; le deuxième intègre l’arbitrage de Ryan sur l’origine publique du Fléau.
- Transitions brutales plutôt que fondus lents.
- Ne pas terminer sur une présentation explicite des yeux rouges du Porteur : cela ferait comprendre trop tôt qu’un second personnage existe. Cette image pourra revenir plus tard comme indice.

### Textes à l’écran, sans voix off

« Le royaume de Gallia est au bord de l’effondrement, frappé par un fléau mystérieux nommé le Fléau du Sang Noir. Ce mal corrompt le sang des habitants et les condamne à une lente agonie, plongeant le royaume dans la famine et le désespoir. »

*À l’écran : des villages en ruines. Les habitants s’effondrent un à un. Sous leur peau, leurs veines deviennent noires.*

« Personne ne sait réellement d’où vient le Fléau. Il a d’abord attaqué et contaminé les récoltes, puis il est devenu une maladie qui s’est répandue parmi les habitants. »

> **Portée de cette formulation :** elle décrit la connaissance publique et incomplète au début du jeu, pas une vérité omnisciente. Elle ne révèle pas le twist et ne supprime pas la vérité cachée du Porteur, de Lucian et du roi, révélée plus tard dans la bible.

*À l’écran : le deuxième tableau digitisé du village, animé seulement par un lent recadrage et des braises. Aucun réseau de lignes noires n’est ajouté.*

« Dans un dernier acte de foi, le roi de Gallia a envoyé son chevalier le plus loyal, Sir Lucian, pour enquêter sur ce mal et en éradiquer la source. Mais même la lumière vacille face à l’obscurité qui s’étend. »

*À l’écran : le sceau royal, puis un chevalier vu de dos dans une armure aux couleurs de Gallia. Aucun nom n’apparaît à l’image. Cut sec sur le noir, puis sur la première personne dans la mission 1.*

### Éléments retirés

- « Bienvenue dans les ténèbres. »
- « Ils pensaient que leur lumière suffirait à me repousser. »
- « Ils m’ont trahi, ils m’ont abandonné. »
- « Je suis l’ombre qui s’étend. »
- Toute phrase à la première personne attribuée au Porteur dans le prologue.
- Dans la version R2 du jeu, les réseaux de lignes noires arbitraires, le grain et le tracking ajoutés pendant la cinématique.
- Les paragraphes dupliqués de la version précédente.

## 4. Mission 1 : Les Cendres de Valmire

### Fiche de mission

- **Durée cible :** 30 minutes.
- **Place :** premier niveau jouable, acte I.
- **Lieu :** Valmire, un village en bordure de forêt, construit autour d’une chapelle, d’un puits et d’un moulin. La mission se déroule **de nuit**, juste après une attaque d’habitants transformés en monstres par le Fléau : les survivants se terrent parmi les cadavres, les incendies et les maisons délabrées et sales.
- **Objectif apparent :** enquêter sur l’attaque de Valmire, comprendre ce qui est arrivé aux habitants et trouver un moyen de survivre au village. L’exploration conduit progressivement au moulin, à la créature et au puits.
- **Objectif de progression :** récupérer le Cœur de cendre et débloquer le dash.
- **Fonction narrative réelle :** installer le malaise, semer des indices sur la véritable identité du joueur et accomplir secrètement la première étape du rituel du Porteur.
- **Gameplay proposé :** exploration, observation, énigme environnementale pour affaiblir le boss, combat de boss et récupération de la relique.
- **Level design :** map très linéaire. Le village, la chapelle et le moulin forment un parcours unique avec peu de chemins secondaires.
- **Combat initial :** déplacements et attaques lents, épée basique et peu de vie. Les attaques de la Mère des Cendres sont lentes et très annoncées. Le dash n’est débloqué qu’après le boss.
- **Boss :** la Mère des Cendres, une créature formée de veines noires et de tissus calcinés, avec un Cœur de cendre visible dans sa cage thoracique.
- **Villageois secondaire optionnel :** un vieux villageois anonyme, blessé et aveuglé pendant l’attaque. Il porte un **bandana de fortune sombre, sale et vieux**. Son sang humain est rouge parce qu’il n’est pas infecté ; le Sang Noir du fléau reste strictement noir. Sa conversation facultative donne uniquement son témoignage, jamais une mission, une clef ou une solution d’énigme.

### Séquence 1 : Arrivée dans Valmire, 3 minutes

La cinématique du prologue laisse place à la première personne devant les palissades du village. Aucune carte de nom n’apparaît. L’objectif affiché est simplement :

> Entrer dans Valmire.

Des incendies brillent entre les maisons. Une cloche sonne au loin, alors que sa corde est immobile.

Une porte s’ouvre légèrement. Une femme observe le joueur, puis murmure :

> Éteins ta lumière... il verrait...

Elle referme brutalement la porte. Le « il » peut désigner une créature, le fléau ou le joueur. Sur le seuil git un corps dont les veines sont noires. Le joueur suppose naturellement qu’il s’agit d’une victime du fléau.

### Séquence 2 : Les portes closes, 6 minutes

Le joueur traverse trois maisons. Les villageois se terrent et fuient lorsqu’il approche, même lorsqu’il ne porte aucune arme visible.

Derrière une porte, un homme lui parle :

> Nous attendions le chevalier du roi.

Le joueur peut y voir de l’espoir, de la peur ou une simple inquiétude. La phrase ne confirme ni l’identité du chevalier attendu ni celle du joueur. Après le twist, elle peut évoquer rétrospectivement des villageois qui attendaient Lucian alors que le Porteur était déjà présent, sans lever l’ambiguïté pendant la mission 1.

Dans une autre maison, une flaque de sang noir suit une pente ascendante pour toucher la botte du joueur. Lorsque celui-ci recule, le sang se retire. Une lampe grésille au même moment, offrant une explication immédiate et rassurante.

### Séquence 3 : Place de la chapelle, 5 minutes

Après être entré dans le village, le joueur reçoit un objectif d’exploration :

> Enquêter sur Valmire.

Devant la chapelle, un vieux villageois anonyme est assis près d’une cloche brisée. Blessé et aveuglé pendant l’attaque, il ne fuit pas. Le joueur peut lui parler pour entendre son témoignage, mais cette conversation est entièrement optionnelle et ne conditionne ni la progression, ni un checkpoint, ni la sortie du village.

**Dialogue en cours de réécriture par Ryan.** Il doit seulement rapporter ce que ce villageois a vécu ou entendu pendant l’attaque. Il ne donne ni mission, ni clef, ni solution d’énigme.

Son bandana est un tissu sombre, sale et vieux, avec des traces de son sang humain rouge. Cette couleur ne change pas la règle du Sang Noir, qui reste strictement noir.

Les indices principaux viennent de l’exploration : portes, cadavres, cloche brisée, fresque, registre et traces dans le village. Ce témoin ne constitue pas un indice principal sur l’identité du joueur.

### Séquence 4 : Chapelle et puits, 5 minutes

Dans la chapelle, une fresque très abîmée montre deux personnages :

- l’un porte une auréole brisée ;
- l’autre possède une tache noire à la place du visage.

Une inscription partiellement effacée subsiste :

> L’un porte la lumière. L’autre porte le fléau.

Le joueur pense à un héros opposé à un monstre. Après le twist, il comprendra qu’il s’agit de Lucian et du Porteur, deux êtres distincts.

Le registre paroissial donne à la fois la solution des vannes et la première formule du rituel :

> L’œil voit. La main retient. Le cœur saigne. Que le sang ouvre la voie.

Les trois premières phrases indiquent l’ordre des vannes. La dernière est la formule à prononcer au puits après avoir récupéré le Cœur de cendre.

Près du puits, le reflet du joueur dans l’eau sombre semble avoir les yeux rouges pendant une fraction de seconde. Le joueur peut l’attribuer au reflet de la lanterne.

### Séquence 5 : Moulin et boss de la Mère des Cendres, 9 minutes

Trois vannes portent les symboles de l’œil, de la main et du cœur. Il faut les actionner dans l’ordre :

1. L’œil.
2. La main.
3. Le cœur.

> **Arbitrages d’implémentation des 23 et 24 décembre 2026, propres à la candidate Pages :** les acquis de `9a93ee0` et `4268e1e` sont conservés. `#mill-hide` est remplacé par `#mill-puzzle-note` facultative, qui donne œil, main, cœur et la réinitialisation ; une erreur réinitialise sans poursuite ni dégât et `#house1-hide` reste. Les vannes sont texturées avec les palettes existantes. Les anciens `exit-path` et `exit-finish` ne sont plus créés dans cette candidate. Ces exceptions ne réécrivent pas silencieusement le canon de poursuite/cachette ci-dessous.
Une erreur libère un flux de sang noir et déclenche une poursuite. Le joueur doit éteindre sa lanterne et se cacher sous le plancher du moulin avant de pouvoir réessayer. S’il reste bloqué, il peut revenir lire le registre de la chapelle ; aucun villageois ne donne la solution à sa place.

Le bon enchaînement coupe l’arrivée de Sang Noir dans le moulin et expose le Cœur de cendre de la Mère des Cendres. Le boss peut alors être blessé. Sans dash ni contre, le joueur doit utiliser ses déplacements lents, le décor et les temps de récupération très annoncés du boss pour attaquer le cœur exposé.

À sa mort, la créature libère le **Cœur de cendre**. Le joueur le récupère et retourne au puits. Il y dépose la relique et prononce :

> Que le sang ouvre la voie.

Les flammes noires reculent et le puits se calme. Le joueur croit avoir accompli un rite de purification. En réalité, il vient d’accomplir la première étape du rituel du Porteur.

> **Capacité débloquée : Pas de cendre.** Une courte ruée dans la direction du mouvement, utilisable pour esquiver ou franchir un obstacle. Les points de vie maximum augmentent également.

> **Fin de rite dans la candidate `37511de4` :** après la récompense, fondu de 2,4 s, maintien noir de 0,8 s et retour au menu. Ce retour est un choix d’implémentation, pas une validation narrative. La zone `exit`, `exit-path`/`exit-finish` et l’ancien tutoriel de sortie sont supprimés dans cette candidate ; le canon ci-dessous demeure inchangé.

Sur le chemin de sortie, un trou de 5 mètres puis une ligne de flammes apprennent le dash sans ennemi. Une chute ou un contact avec le feu ramène simplement au début de ce court passage.

Les villageois ne craignent plus immédiatement la créature, mais ils continuent à éviter le joueur.

### Séquence 6 : Départ du village, 2 minutes

Une clef de cire portant le symbole d’un monastère doit être découverte pendant l’enquête du village. **Son emplacement précis reste à arbitrer.** Elle n’est plus remise par le villageois aveugle et aucun dialogue ne donne la direction à suivre à sa place.

Pendant que le joueur s’éloigne, deux villageois murmurent derrière lui :

> **Villageois 1 :** Il est venu avant la cloche.
>
> **Villageois 2 :** Alors il était déjà ici.

Sur le moment, le joueur pense que le fléau est arrivé avant les secours. Après le twist, il comprendra que le Porteur est arrivé avant Lucian.

Dernière image : dans une flaque, le reflet du joueur semble brièvement porter des yeux rouges. Cut sec.

> Nouvel objectif : Rejoindre le Monastère des Veines et traquer la créature qui détient la deuxième relique.

## 5. Lecture des indices avant et après le twist


| Indice                                  | Lecture immédiate probable                                               | Vérité après le twist                              |
| --------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| Les villageois fuient le joueur         | Ils ont peur de la maladie ou des étrangers                              | Ils reconnaissent le Porteur                       |
| Le sang noir touche la botte du joueur  | Le fléau est une magie instable                                          | Le sang réagit à sa source                         |
| La fresque montre deux figures          | Un héros contre un monstre                                               | Lucian et le Porteur sont bien deux personnes      |
| « Il était déjà ici »                   | Le fléau est arrivé avant les secours                                    | Le Porteur a précédé Lucian à Valmire              |
| Le premier rite semble purifier Valmire | Le joueur croit contribuer à éradiquer le fléau                          | La relique et la formule renforcent le Porteur     |
| Les deux versions du rite au monastère  | La version « couronnement » semble corrompue                             | C’est la version originale du rituel du Porteur    |
| Les fresques des Ruines Anciennes       | Elles racontent l’histoire du monstre traqué                             | Elles racontent le passé du joueur                 |
| Rovan dit « Tu marches comme lui »      | Le joueur pense que Rovan parle du Boucher                               | Rovan parle du Porteur, donc du joueur             |
| La dernière note du roi                 | Le joueur pense que Lucian devra affronter une créature distincte de lui | Elle désigne le Porteur, donc le joueur            |


## 6. Mission 2 : Le Monastère des Veines

### Fiche de mission

- **Durée cible :** 40 minutes.
- **Level design :** parcours guidé avec cloître, tours, catacombes et chemins secondaires verticaux.
- **Boss :** le Chœur Écorché, une masse de moines fusionnés et de métal de cloche.
- **Relique :** le Poumon de cire, logé dans la poitrine du boss.
- **Étape du rituel :** le Souffle.
- **Formule :** « Que le souffle franchisse les murs. »
- **Récompense :** course et double saut.

### Déroulé narratif et gameplay

La clef de cire découverte à Valmire ouvre les portes du monastère. Les cloches sonnent sans corde et les moines ont fusionné avec les murs. Le joueur utilise son nouveau dash pour franchir une passerelle effondrée et atteindre le cloître.

Dans le scriptorium, il rencontre **Sœur Elianor**, la dernière archiviste survivante. Elle est terrorisée, mais accepte de guider le joueur en espérant que la relique du rituel la protégera.

> **Sœur Elianor :** Ne sonne pas les cloches. Elles répondent à ce qui est caché dans ta poitrine.
>
> **Sœur Elianor :** Les frères ont écrit deux versions du rite. L’une doit sauver Gallia. L’autre a été grattée jusqu’au sang.

Le joueur explore les archives et découvre la version royale du rituel de purification, puis une version originale où le mot « purification » a été remplacé par « couronnement ». Il suppose que la seconde version est une corruption inventée par le fléau.

Le parcours continue dans les catacombes et les tours. Les ennemis sont plus rapides qu’à Valmire. Leurs attaques sont annoncées par un souffle ou un tintement, ce qui apprend au joueur à esquiver avec le dash. Le double saut n’est pas encore disponible : les passages verticaux sont contournés par des escaliers et des passerelles.

Dans le grand clocher, le **Chœur Écorché** attaque avec des vagues sonores et des projections de métal. Chaque attaque est précédée d’une inspiration profonde et d’une note de cloche. Le joueur esquive les vagues, brise les résonateurs accrochés aux murs et frappe le Poumon de cire lorsque la créature s’effondre.

À sa mort, le joueur récupère le **Poumon de cire** et le place dans le reliquaire de la chapelle. Il prononce :

> Que le souffle franchisse les murs.

Les cloisons s’ouvrent et un courant d’air traverse le monastère. Le joueur croit avoir libéré les voies du rituel.

> **Capacités débloquées : course et double saut.** Le déplacement de base devient plus rapide et une seconde impulsion permet d’atteindre les hauteurs.

La galerie de sortie sert de tutoriel : une course courte précède un double saut vers une plateforme large. Une chute ramène au checkpoint sans faire perdre la récompense.

Avant de partir, Elianor touche la main du joueur et découvre une veine noire sous sa peau.

> **Sœur Elianor :** Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.

Le joueur pense qu’elle parle de la créature. Nouvel objectif : atteindre les Ruines Anciennes.

## 7. Mission 3 : Les Ruines Anciennes

### Fiche de mission

- **Durée cible :** 45 minutes.
- **Level design :** première véritable map ouverte, avec trois approches et de nombreuses hauteurs accessibles grâce à la course et au double saut.
- **Boss :** le Gardien aux Deux Visages.
- **Relique :** l’Œil de basalte.
- **Étape du rituel :** le Regard.
- **Formule :** « Que le regard brise la chaîne. »
- **Récompense :** contre parfait.

### Déroulé narratif et gameplay

Les ruines forment une vaste zone ouverte. Le joueur peut explorer dans l’ordre de son choix une galerie inondée, une archive effondrée et une chaussée extérieure. Chaque approche désactive une partie des défenses du sanctuaire central et révèle un fragment de l’histoire de Gallia.

Les fresques montrent un ancien champion royal agenouillé devant le roi. Un second chevalier se tient derrière le trône. Le champion porte ensuite une couronne de sang noir, tandis que le second chevalier tente de l’en empêcher. Le visage du champion a été gratté.

Une inscription accompagne les images :

> Le Porteur ne purifie pas. Il se souvient.

Le joueur pense qu’il s’agit d’un avertissement concernant le Gardien. En réalité, les fresques racontent sa propre histoire : il était le champion du roi, trahi lors d’une ancienne guerre. Lucian l’a ensuite vaincu et son emprisonnement a effacé sa mémoire.

Des flashs brefs montrent des soldats abandonnés, une porte qui se ferme et une main gantée qui brise une épée. Le joueur les interprète comme des visions envoyées par le fléau.

Le **Gardien aux Deux Visages** garde l’Œil de basalte dans le sanctuaire central. Son premier visage annonce les attaques lentes par une lueur rouge. Son second visage annonce les balayages rapides par un cliquetis métallique. Le joueur utilise la course, le dash et le double saut pour éviter les attaques et briser les chaînes qui protègent le boss.

À sa mort, le joueur récupère l’**Œil de basalte** et le place sur l’autel. Il prononce :

> Que le regard brise la chaîne.

Les chaînes du sanctuaire se brisent. Le joueur croit avoir libéré les ruines de leur gardien.

> **Capacité débloquée : contre parfait.** Le joueur dévie une attaque au bon moment, étourdit l’adversaire et ouvre une contre-attaque immédiate.

Sur la sortie, une Sentinelle isolée attend derrière une barrière. Sa première attaque lente porte le signal blanc et sert uniquement à apprendre la fenêtre de contre ; tant que le tutoriel n’est pas réussi, ses coups ne peuvent pas faire descendre la vie sous 1 point. Une inscription plus ancienne est ensuite découverte : « Ce que le Porteur récupère, Gallia le perd. » Nouvel objectif : traverser la Cité-Noire.

## 8. Mission 4 : La Cité-Noire

### Fiche de mission

- **Durée cible :** 50 minutes.
- **Level design :** grande ville ouverte avec quatre quartiers principaux, des ruelles secondaires, des toits et des raccourcis.
- **Boss :** le Boucher de la Cité-Noire.
- **Relique :** le Nœud de chair.
- **Étape du rituel :** la Chair.
- **Formule :** « Que la chair se souvienne. »
- **Récompense :** Combo de Sang et augmentation de la vitesse d’attaque.

### Déroulé narratif et gameplay

La Cité-Noire est soumise à un couvre-feu. Des patrouilles royales occupent les places et des affiches représentent une silhouette sombre sous le mot « PORTEUR ». Le joueur suppose que le dessin représente le Boucher, pas lui.

Le joueur doit atteindre l’abattoir central. Il peut le faire en explorant librement quatre quartiers :

- la caserne, où il doit désactiver les cloches d’alarme ;
- l’aqueduc, où il doit ouvrir une vanne pour traverser la rivière souterraine ;
- le marché, où il doit briser la barricade qui bloque la route de l’abattoir ;
- la cathédrale, où il doit récupérer la clef de la porte principale de l’abattoir.

Chaque quartier propose des combats dans des arènes différentes et des chemins secondaires sur les toits. Le contre parfait permet de dévier les attaques des soldats et de les étourdir. Le double saut ouvre des raccourcis, mais les ennemis peuvent aussi attirer le joueur dans des rues fermées.

Le **capitaine Rovan** commande les patrouilles. Il reconnaît le joueur et lui parle sans lui donner de nom.

> **Capitaine Rovan :** Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.
>
> **Capitaine Rovan :** Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.

Le joueur pense que Rovan parle du Boucher. Après le twist, « lui » désigne le Porteur : Rovan a reconnu le joueur dès cette rencontre et sait aussi qu’il n’est pas Lucian. Rovan fuit ensuite vers le palais pour prévenir les autorités.

Dans l’abattoir central, le **Boucher de la Cité-Noire** utilise un énorme hachoir et des chaînes. Les balayages de chaîne peuvent être contrés. Les coups verticaux doivent être esquivés avec le dash ou le double saut. Le joueur utilise les crocs et les tables de l’abattoir pour se protéger avant de frapper le Nœud de chair exposé dans son torse.

À sa mort, le joueur récupère le **Nœud de chair** et l’apporte à la citerne rituelle. Il prononce :

> Que la chair se souvienne.

Le Sang Noir se retire des fontaines et les habitants cessent de trembler. Le joueur croit que la ville est en train d’être sauvée.

> **Capacité débloquée : Combo de Sang.** Trois attaques rapides peuvent être enchaînées. La vitesse d’attaque de base augmente également.

Sur les toits menant à la sortie, trois pantins de sang permettent de répéter la séquence sans risque avant le départ vers le palais.

Dans les archives de la caserne, le joueur trouve un ordre royal : « Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée. » Il pense que « l’autre » est le Boucher. Nouvel objectif : entrer dans le Palais de Gallia.

## 9. Mission 5 : Le Palais de Gallia

### Fiche de mission

- **Durée cible :** 45 minutes.
- **Level design :** vaste palais ouvert avec bibliothèque, caserne, chapelle royale, jardins suspendus et salle du trône.
- **Boss :** le Champion de Gallia.
- **Relique :** le Sceau de fer.
- **Étape du rituel :** le Serment.
- **Formule :** « Que le serment se brise. »
- **Récompense :** Frappe du Fléau et augmentation des points de vie.

### Déroulé narratif et gameplay

Le palais est la plus grande map du jeu. Le joueur peut explorer plusieurs ailes dans l’ordre de son choix pour ouvrir la route du sanctuaire. Les soldats ne fuient plus : ils organisent des embuscades et tentent de l’encercler.

Dans la bibliothèque, le joueur découvre l’ordre original qui envoyait Lucian enquêter sur le fléau. Un portrait montre deux jeunes chevaliers devant le roi. L’un porte le nom de Lucian. L’autre a le visage gratté. L’inscription dit : « Deux chevaliers, un seul serment. »

Le joueur suppose que le second chevalier est le Champion de Gallia ou une créature du fléau. En réalité, il s’agit du Porteur avant sa transformation.

Dans la chapelle royale, le **Champion de Gallia** défend le Sceau de fer. Il alterne attaques rapides, gardes et projections de lames. Le joueur doit contrer ses balayages, esquiver ses charges et utiliser le Combo de Sang pendant ses ouvertures. Le boss devient plus agressif à chaque phase et oblige le joueur à enchaîner mobilité et contres.

À sa mort, le Champion libère le **Sceau de fer**. Le joueur le place sur l’autel et prononce :

> Que le serment se brise.

Le sceau de la chapelle s’ouvre et la route de la salle du trône devient accessible. Les portes du sanctuaire resteront fermées jusqu’à la rencontre avec le roi.

> **Capacité débloquée : Frappe du Fléau.** Une attaque chargée brise les gardes et étourdit les ennemis résistants. Les points de vie maximum augmentent aussi.

Sur le chemin du trône, une porte blindée impose une première charge sans ennemi. Deux gardes optionnels dans le couloir suivant permettent ensuite de tester la Frappe sous pression.

Dans la salle du trône, le roi attend le joueur, affaibli par le Sang Noir.

> **Le roi :** Lucian viendra. Il dira que le rituel doit être arrêté. Ne l’écoute pas.
>
> **Le roi :** Gallia a besoin de ce que tu es en train de devenir.

Le joueur pense que le roi parle d’un autre chevalier et d’un monstre à éliminer. Le roi ouvre le passage vers le sanctuaire, puis s’effondre. Des veines noires envahissent son visage avant qu’il ne meure.

Sur son bureau, le joueur trouve une dernière note : « Si le Porteur récupère sa mémoire, seul Lucian pourra l’arrêter. » Il pense que Lucian devra l’aider à arrêter le Porteur, qu’il croit encore être une créature distincte de lui. Nouvel objectif : descendre dans le sanctuaire et accomplir le dernier rite.

## 10. Mission 6 : Le Dernier Rite

### Fiche de mission

- **Durée cible :** 25 minutes.
- **Level design :** approche ouverte du sanctuaire avec cinq reliquaires, puis arène centrale resserrée pour le combat contre Lucian.
- **Objectif :** réunir les cinq reliques, former la Couronne du Fléau et accomplir la sixième étape.
- **Boss :** Sir Lucian.
- **Étape du rituel :** la Couronne.
- **Formule :** « Que l’ombre reçoive son nom. »
- **Récompense :** Forme du Porteur pendant la seconde phase du combat.

### Approche du sanctuaire

Le sanctuaire souterrain est une vaste salle ouverte entourée de galeries. Cinq reliquaires attendent les reliques récupérées dans les missions précédentes. Après le troisième reliquaire, des gardiens d’élite apparaissent dans les galeries et permettent au joueur d’utiliser toutes ses capacités avant le boss.

Lorsque chaque relique est placée, le joueur retrouve un souvenir supplémentaire : une bataille perdue, le roi fermant les portes, Lucian brisant son épée et une phrase affichée lui ordonnant d’oublier. Ces souvenirs restent incomplets jusqu’à l’arrivée de Lucian.

Au centre, les cinq reliques se rejoignent et forment la **Couronne du Fléau**. Le joueur commence à prononcer la sixième formule.

### Révélation de Sir Lucian

Sir Lucian entre dans le sanctuaire avec Rovan et les derniers soldats royaux. C’est la première fois que le joueur le voit clairement.

> **Sir Lucian :** Pose la Couronne. Le roi t’a menti.
>
> **Joueur :** Le rituel doit sauver Gallia.
>
> **Sir Lucian :** Ce n’est pas un rituel de purification. C’est le tien.

Lucian retire son heaume.

> **Sir Lucian :** Je suis Sir Lucian. Toi, tu es arrivé bien avant moi.

Les souvenirs du joueur se complètent. Le Porteur était l’ancien champion du roi. Trahi pendant une guerre, il a utilisé un rituel interdit pour survivre et se venger. Ce rituel est à l’origine du Sang Noir. Lucian l’a vaincu puis scellé, ce qui lui a fait perdre la mémoire.

Pour sceller le Porteur, Lucian avait dispersé les cinq reliques dans cinq gardiens. Le roi a ensuite libéré le Porteur amnésique et lui a fait croire que détruire ces créatures et réunir les reliques purifierait Gallia. En réalité, chaque relique récupérée défaisait une partie de son ancien sceau.

Le roi espérait exploiter sa force tout en contenant les souvenirs qui revenaient à chaque relique. Il a sous-estimé la sixième étape et perdu le contrôle. Au début du jeu, il a officiellement envoyé Lucian éradiquer le fléau ; sa mission réelle était d’arrêter le Porteur si le rituel échappait au pouvoir royal.

Le joueur comprend enfin pourquoi les villageois fuyaient et pourquoi le Sang Noir réagissait à sa présence. Les indices environnementaux et les autres habitants suffisent à préparer cette révélation, sans dépendre du témoin optionnel de Valmire. Il n’a jamais incarné Lucian. Il a été le Porteur depuis le début.

### Boss contre Sir Lucian, phase 1

Lucian attaque avec une épée, un bouclier et des capacités de lumière. Il tente également de briser les reliquaires pour interrompre le rituel.

- Ses balayages rapides doivent être contrés ou esquivés avec le dash.
- Ses charges peuvent être évitées avec la course et le double saut.
- Il contre les attaques trop prévisibles du joueur et punit les combos terminés trop tôt.
- Le joueur doit utiliser le Combo de Sang pendant ses ouvertures. Lucian frappe l’autel pour déstabiliser le joueur, mais ces destructions sont seulement visuelles et ne peuvent jamais interrompre le rituel.

À mi-combat, Lucian brise les chaînes qui retiennent la Couronne. La couronne tombe aux pieds du joueur. Au lieu de s’arrêter, celui-ci la ramasse et achève la formule :

> Que l’ombre reçoive son nom.

> **Capacité débloquée : Forme du Porteur.** La vitesse, les dégâts et les capacités du joueur augmentent fortement. Son armure se couvre de veines noires et ses yeux brillent en rouge.

### Boss contre Sir Lucian, phase 2

Lucian comprend que le roi a volontairement laissé le rituel avancer.

> **Sir Lucian :** Ce n’est plus une purification. C’est un couronnement.

Le combat devient plus rapide. Lucian utilise des bonds, des vagues de lumière et des contres pour empêcher le joueur de s’approcher. Le joueur doit alterner double saut, dash, contres parfaits, Combo de Sang et Frappe du Fléau pour briser sa garde.

Lucian finit désarmé et à genoux devant l’autel. Le joueur n’a plus besoin de le tuer. Il le laisse vivant comme témoin de ce qui va arriver.

### Fin du jeu

Le Porteur place la Couronne du Fléau sur sa tête et accomplit le geste final du rituel. Le Sang Noir quitte les habitants et se retire vers lui. Les incendies s’éteignent et une pâle aube apparaît sur Gallia pour la première fois depuis le début du fléau.

Le Porteur remonte ensuite dans la salle du trône. Les survivants s’approchent d’abord avec espoir. Ils voient ensuite les yeux rouges du Porteur et ses veines noires. Ils s’agenouillent un à un.

Dans le sanctuaire, Lucian, désarmé et retenu par des chaînes de Sang Noir, murmure :

> **Sir Lucian :** Tu ne les as pas sauvés.

Un texte officiel, volontairement trompeur, apparaît à l’écran, accompagné du motif musical initial :

> **Texte à l’écran :** Le Fléau du Sang Noir a cessé de tuer. Gallia est sauvée.

Le Porteur regarde la foule agenouillée, puis l’aube qui se lève.

> **Le Porteur :** Leur lumière vacille. Je suis l’ombre qui s’étend.

Cut sec sur le noir.

## 11. Crédits finaux

1. Écran noir pendant quelques secondes, avec seulement le bruit d’une cloche.
2. Le titre **GALLIA** apparaît en encre noire, puis le générique défile.
3. Les dessins animés reprennent les six lieux dans l’ordre : Valmire, le monastère, les ruines, la Cité-Noire, le palais et le sanctuaire.
4. Les cinq reliques et la Couronne apparaissent dans les illustrations. Les veines noires les relient progressivement pour former une couronne au-dessus du royaume.
5. Les six formules du rituel sont affichées dans l’ordre. La dernière, « Que l’ombre reçoive son nom. », est accompagnée du motif grave du prologue, sans narration vocale.
6. Dernière illustration : la couronne repose sur un parchemin noir. Deux yeux rouges s’ouvrent dans l’obscurité, puis se ferment.
7. Carton final : **FIN**. Retour au noir. Aucune scène post-crédits n’est prévue dans cette version.

## 12. Structure et durée cible


| Segment                             | Durée cible | Contenu principal                                                                                |
| ----------------------------------- | -----------: | ------------------------------------------------------------------------------------------------ |
| Prologue                            | 5 min       | Présentation de Gallia et association du joueur à Lucian                                         |
| Mission 1 : Les Cendres de Valmire  | 30 min      | Mère des Cendres, Cœur de cendre, première étape, dash ; map très linéaire                       |
| Mission 2 : Le Monastère des Veines | 40 min      | Chœur Écorché, Poumon de cire, deuxième étape, course et double saut                             |
| Mission 3 : Les Ruines Anciennes    | 45 min      | Gardien aux Deux Visages, Œil de basalte, troisième étape, contre parfait ; première map ouverte |
| Mission 4 : La Cité-Noire           | 50 min      | Boucher de la Cité-Noire, Nœud de chair, quatrième étape, Combo de Sang ; grande ville ouverte   |
| Mission 5 : Le Palais de Gallia     | 45 min      | Champion de Gallia, Sceau de fer, cinquième étape, Frappe du Fléau ; vaste palais ouvert         |
| Mission 6 : Le Dernier Rite         | 25 min      | Couronne du Fléau, révélation, double phase contre Lucian, Forme du Porteur et fin sombre        |
| **Total**                           | **240 min** | **4 h sur le chemin principal, hors exploration supplémentaire**                                 |


La durée reste une cible de conception. Les maps ouvertes et les combats devront être validés par des playtests, car l’exploration et les échecs peuvent fortement modifier le temps de jeu.

## 13. Conventions de production et contrôles

### Caméra et lisibilité

- Caméra à la première personne pour l’exploration et le combat rapproché. Aucune arme à feu, aucune visée d’arme et aucun tir du joueur. La direction du regard peut sélectionner une interaction proche.
- L’épée et les avant-bras du Porteur sont visibles dans le coin inférieur droit de l’écran. Les animations d’attaque doivent laisser le centre de l’écran libre pour lire les ennemis.
- Les attaques ennemies sont précédées d’une animation, d’un signal sonore et d’un effet visuel. Un même signal ne doit jamais signifier deux réactions différentes.
- Options de confort dès la version actuelle : champ de vision réglable, tremblement de caméra réglable ou désactivable, flou de mouvement désactivable, oscillation de la caméra désactivable et sous-titres.

### Mappage proposé


| Action                | PC                    | Xbox                      | Disponibilité                           |
| --------------------- | --------------------- | ------------------------- | --------------------------------------- |
| Se déplacer           | WASD                  | Stick gauche              | Début                                   |
| Caméra                | Souris                | Stick droit               | Début                                   |
| Attaque légère        | Clic gauche           | X                         | Début                                   |
| Attaque chargée       | Maintenir clic gauche | Maintenir X               | Mission 5                               |
| Dash                  | Maj gauche            | B                         | Mission 1                               |
| Saut puis double saut | Espace                | A                         | Saut au début, double saut en mission 2 |
| Contre                | Clic droit            | RB                        | Mission 3                               |
| Interagir             | E                     | Y                         | Début                                   |
| Utiliser un soin      | R                     | LB                        | Début                                   |
| Lanterne              | F                     | Croix directionnelle haut | Début                                   |
| Pause                 | Échap                 | Menu                      | Début                                   |


La course débloquée en mission 2 ne demande pas de bouton supplémentaire : elle s’active automatiquement lorsque le joueur maintient une direction. Ce mappage est une base de travail à tester avec les joueurs.

## 14. Statistiques et pouvoirs détaillés

### Statistiques du joueur


| Élément                | Valeur initiale                          | Évolution prévue                                    |
| ---------------------- | ---------------------------------------- | --------------------------------------------------- |
| Points de vie          | 100                                      | 125 après la mission 1, puis 150 après la mission 5 |
| Vitesse de déplacement | 2,4 m/s                                  | 4,6 m/s après la course de la mission 2             |
| Attaque légère         | 20 dégâts, 0,65 s entre deux attaques    | Remplacée par le Combo de Sang en mission 4         |
| Soins                  | 2 fioles, 45 points de vie rendus en 1 s | Réapprovisionnées à chaque checkpoint               |
| Capacités spéciales    | Aucune                                   | Une capacité principale par mission                 |


Le joueur reste vulnérable pendant qu’il boit une fiole. Boire prend 1 seconde et peut être interrompu par un coup. Les checkpoints restaurent la vie, les fioles et la position de sauvegarde.

### Mission 1 : Pas de cendre, le dash

- **Déblocage :** après la Mère des Cendres et le premier rite.
- **Distance :** 7 mètres en 0,22 seconde.
- **Invulnérabilité :** 0,16 seconde au début du dash.
- **Récupération :** 0,75 seconde avant de pouvoir l’utiliser à nouveau.
- **Utilisations :** esquiver une attaque, franchir un trou, traverser une zone de flammes et atteindre certains raccourcis.
- **Limites :** aucun dégât infligé pendant le dash et impossibilité de changer complètement de direction en plein vol. Cela évite d’en faire une solution universelle.

### Mission 2 : course et double saut

- **Course :** la vitesse passe de 2,4 à 4,6 m/s. Elle est automatique lorsqu’une direction est maintenue.
- **Double saut :** une seconde impulsion verticale de 5,8 m/s, utilisable une seule fois avant de toucher le sol.
- **Tolérance de saut :** 0,12 seconde après avoir quitté une plateforme et 0,15 seconde de mémorisation de l’entrée.
- **Utilisations :** atteindre les galeries, éviter les balayages bas, traverser les ruines et prendre des raccourcis sur les toits.
- **Limites :** pas de triple saut et pas de recharge en plein vol. Toucher un mur ne recharge pas le double saut.

### Mission 3 : contre parfait

- **Fenêtre active :** 0,18 seconde après l’appui.
- **Récupération :** 0,50 seconde.
- **Succès :** les dégâts sont annulés, l’attaque est déviée et l’adversaire est étourdi pendant 1,20 seconde pour un ennemi normal ou 0,65 seconde pour un boss.
- **Contre-attaque :** une attaque spéciale de 40 dégâts devient disponible pendant la fenêtre d’étourdissement.
- **Échec :** 0,45 seconde de récupération pendant laquelle le joueur est vulnérable.
- **Limites :** les attaques marquées d’un symbole brisé rouge sont impossibles à contrer et doivent être esquivées.

### Langage visuel des attaques

- **Lame brillante blanche et icône de bouclier :** attaque à contrer.
- **Lueur rouge et icône brisée :** attaque à esquiver obligatoirement.
- **Anneau au sol :** zone d’impact à quitter.
- **Ligne au sol :** trajectoire d’une charge ou d’un projectile à éviter latéralement.
- Les formes et les sons accompagnent toujours les couleurs pour rester lisibles sans distinction des couleurs.

### Mission 4 : Combo de Sang

- **Séquence :** trois coups infligeant respectivement 18, 18 et 32 dégâts.
- **Cadence :** 0,38 seconde entre les coups, soit un intervalle réduit d’environ 42 % par rapport aux 0,65 seconde du début et une cadence environ 1,7 fois plus rapide.
- **Mémoire d’entrée :** 0,18 seconde pour enchaîner sans timing parfait.
- **Troisième coup :** projection de l’ennemi sur 2 mètres et possibilité de l’envoyer contre un décor.
- **Annulation :** le dash peut interrompre la séquence après le deuxième coup. Le troisième coup doit être terminé.

### Mission 5 : Frappe du Fléau

- **Chargement :** maintenir l’attaque pendant 0,90 seconde.
- **Dégâts :** 80 points et rupture de garde pendant 2 secondes.
- **Portée :** arc étroit de 60 degrés sur 2,6 mètres.
- **Risque :** le joueur reste vulnérable pendant le chargement. Un coup reçu annule l’attaque.
- **Annulation :** le dash annule le chargement et fait perdre la charge accumulée.
- **Utilisation :** briser les boucliers et les gardes des ennemis rencontrés après le Champion, ouvrir la porte blindée du palais, puis étourdir Lucian pendant sa seconde phase. Elle n’est pas disponible pendant le combat contre le Champion.

### Mission 6 : Forme du Porteur

- **Déblocage :** au milieu du combat contre Lucian, après la sixième formule.
- **Durée :** toute la seconde phase, sans jauge à gérer.
- **Bonus :** +50 % de dégâts, +30 % de vitesse de déplacement et d’attaque, récupération du dash réduite de 0,75 à 0,45 seconde.
- **Effets visuels :** veines noires sur l’armure, yeux rouges, traînée sombre pendant le dash et ombre déformée au sol.
- **Gameplay :** la forme ne remplace pas les capacités précédentes. Le joueur doit toutes les utiliser pour briser les défenses de Lucian.

### Règles communes de combat et de mort

- **Attaque légère :** arc de 100 degrés sur 2,2 mètres.
- **Mémoire des entrées :** 0,15 seconde pour éviter les appuis perdus.
- **Étourdissement :** signalé par une animation et un effet sonore, pas seulement par une barre abstraite.
- **Mort hors boss :** retour au dernier checkpoint, ennemis réinitialisés et objets narratifs déjà récupérés conservés.
- **Mort contre un boss :** retour devant l’arène avec vie et fioles restaurées. Le boss recommence à pleine vie et les cinématiques déjà vues peuvent être ignorées.
- **Accessibilité :** option pour porter la fenêtre de contre à 0,25 seconde et réduire les dégâts ennemis de 20 %. Ces options ne changent ni le scénario ni les récompenses.

## 15. Bestiaire et archétypes d’ennemis

Six archétypes sont réutilisés avec des apparences et des variantes régionales. Cela permet de créer des rencontres variées sans multiplier inutilement les modèles et les animations.


| Archétype      | Santé de départ | Rôle                                                        | Annonce et réaction attendue                                                                    |
| -------------- | ---------------: | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Rôdeur         | 60              | Ennemi de mêlée lent qui apprend les bases                  | Bras levé pendant 0,8 s, puis coup direct. Reculer ou frapper pendant sa récupération           |
| Traqueur       | 45              | Ennemi rapide qui attaque en meute                          | Accroupissement pendant 0,45 s avant un bond. Esquiver latéralement, puis contrer si disponible |
| Choriste       | 55              | Soutien qui soigne ou renforce les autres ennemis           | Inspiration et note tenue pendant 1 s. Interrompre avec une attaque légère                      |
| Sentinelle     | 120             | Ennemi protégé par un bouclier                              | Avancée lente et bouclier levé. Contourner, utiliser le double saut ou briser sa garde          |
| Veine rampante | 70              | Ennemi vertical qui attaque depuis les murs et les plafonds | Grincement et apparition d’une veine noire soulignée par un effet visuel pendant 0,55 s. Esquiver le point d’impact |
| Colosse        | 220             | Ennemi lourd qui contrôle une zone                          | Anneau ou ligne au sol pendant 1,2 s. Quitter la zone avant l’impact                            |


Les **Rôdeurs sont d’anciens villageois infectés**, avec une allure de mort-vivant, une attaque au corps à corps, des yeux rouges et du Sang Noir strictement `#000000` sur leur corps. Ils sont distincts du Porteur et ne portent pas son armure. Leur principe de design est arbitré ; la planche visuelle produite pour le jeu reste en attente de validation par Ryan.

### Variantes par mission

- **Mission 1 :** cinq Rôdeurs principaux de 45 points de vie : trois sur le chemin du moulin, puis deux à l’extérieur du moulin. Aucun Rôdeur n’occupe les maisons ou la rue du village. Le premier aggro sur le chemin propose l’apprentissage facultatif de l’épée, sans kill requis ; l’apprentissage de la lanterne reste dans la première maison. La Mère des Cendres invoque ensuite deux Rôdeurs affaiblis, une seule fois en phase 2 ; ces invocations sont supplémentaires aux cinq rencontres principales.

- **Mission 2 :** Rôdeurs calcinés, Traqueurs des combles, Choristes et Veines rampantes. Les Choristes doivent être éliminés en priorité pour éviter que le groupe ne se reforme.
- **Mission 3 :** Sentinelles de basalte, Traqueurs, Choristes et Veines rampantes. Les Sentinelles protègent les approches du sanctuaire et enseignent le contournement vertical.
- **Mission 4 :** Sentinelles humaines avec épée et bouclier, Traqueurs en meute, Choristes, Veines sur les toits et un Colosse optionnel dans les égouts.
- **Mission 5 :** Gardes royaux dérivent de la Sentinelle, Choristes dans la chapelle et Colosses dans les jardins. Les élites utilisent des combinaisons des archétypes précédents.
- **Mission 6 :** six gardiens d’élite répartis en deux groupes de trois dans les galeries. Chaque groupe combine un ennemi à contrer, un ennemi vertical et un soutien à interrompre.

### Règles de groupes

- Deux ennemis normaux maximum attaquent simultanément. Les autres tournent autour du joueur et attendent leur signal.
- Un Choriste ne peut pas soigner pendant les 3 secondes qui suivent une interruption.
- Un Traqueur ne bondit pas si un autre Traqueur vient de terminer son bond depuis moins de 0,8 seconde.
- Les ennemis ne peuvent pas tous utiliser leur attaque impossible à contrer en même temps. Une rencontre doit toujours laisser une solution lisible.
- Les groupes de la fin du jeu combinent une attaque à contrer et une zone à esquiver, jamais deux attaques impossibles à contrer simultanées.

## 16. Conception détaillée des boss

Les valeurs de santé sont des bases de travail. La durée visée inclut l’observation des attaques, les erreurs et les récupérations, pas seulement le temps de dégâts théorique.

Pour les boss 4 et 5, les compteurs de contres se réinitialisent après chaque ouverture ou après 12 secondes sans contre. Pour Lucian, le compteur exigé avant la Frappe du Fléau se réinitialise si le joueur est touché.

### Boss 1 : la Mère des Cendres

- **Santé :** 450. **Durée visée :** 4 à 6 minutes.
- **Arène :** intérieur circulaire du moulin, avec quatre piliers et une trappe sous le plancher.
- **Point faible :** le Cœur de cendre, exposé après l’énigme des vannes. Les coups sur le cœur infligent deux fois plus de dégâts.

- **Présentation candidate `37511de4` :** trois frames natives **64 × 80** et palettes existantes conservées. Billboard vivant inchangé à **4 × 5 m** dans une arène `interiorHeight: 7`. À la mort, la frame `dead` est horizontale et persistante à `y=0.08`, sans double rotation, avec l’ordre Euler `YXZ` explicite pour que le yaw ne l’incline pas ; `deadOpaqueBounds [2,38,61,77]` et halo thoracique masqué. `#heart-relic` utilise la cible séparée `digitizedRelic`, 17 × 27 pixels, 222 pixels opaques et sept couleurs existantes. Inspection logicielle seulement, jugement de Ryan requis.
- **Frappe candidate `groundSlam` :** remplace `embrace` dans cette candidate. Deux mains et deux télégraphes au sol, 25 dégâts même pendant un saut, pose de 0,22 s et rayon de 0,88 m. Les autres mécanismes et les 450 PV sont préservés.
- **Présentation R6 validée par Ryan :** cinq frames 64 × 80 (`idle`, `walk`, `ashRain`, `groundSlam`, `dead`) issues de la planche validée, palette `surface+fire` de 43 couleurs et **bras intégrés** aux sprites. Les mains 3D séparées restent logiques mais masquées ; le cœur suit une ancre par frame et `walk` exige un déplacement réel. Les mécanismes, le cadavre, la relique, les dialogues et les assets gelés sont inchangés. Inspection logicielle seulement ; transitions, rendu navigateur et contacts des bords sources restent à arbitrer.

**Phase 1, de 100 à 50 % de santé :**

- **Balayage de braise :** 18 dégâts, bras lumineux pendant 0,9 seconde. À la demande explicite de Ryan le 23 décembre 2026, le joueur peut reculer, se placer sur le côté ou sauter : une hauteur d’au moins 0,35 m au moment de l’impact évite cette attaque uniquement. Les autres attaques restent dangereuses pendant un saut. Chaque coup du boss remplace une impulsion de tremblement d’écran bornée à **0,32 s**, désactivable dans les réglages de confort.
- **Pluie de cendre :** trois anneaux de 3 mètres apparaissent pendant 1,2 seconde. Le joueur se déplace entre les zones sûres.
- **Étreinte du four :** attaque rapprochée de 25 dégâts, annoncée par une inspiration. Le joueur passe derrière un pilier.

**Phase 2, de 50 à 0 % :**

- Le cœur s’ouvre et devient la cible principale.
- Deux Rôdeurs affaiblis apparaissent une seule fois.
- Des lignes de feu traversent le sol. Leur trajectoire est visible pendant 1 seconde avant l’allumage. Elles s’arrêtent contre les piliers et laissent toujours un couloir sûr accessible à pied.
- Le boss alterne balayage et pluie de cendre avec des récupérations plus courtes, mais reste lisible et évitable pour un joueur sans dash.

### Boss 2 : le Chœur Écorché

- **Santé :** 700. **Durée visée :** 6 à 8 minutes.
- **Arène :** grand clocher sur trois niveaux, avec trois résonateurs et des passerelles reliées par le dash.
- **Point faible :** le Poumon de cire, protégé tant que les résonateurs sont actifs.

**Phase 1 :**

- **Onde sonore :** 15 dégâts dans un rayon circulaire. Inspiration et note de cloche pendant 1 seconde. Esquiver les ondes avec le dash ou se placer derrière un résonateur.
- **Lances métalliques :** 20 dégâts sur une ligne visible pendant 0,8 seconde. Déplacement latéral ou dash.
- **Appel du chœur :** deux Choristes apparaissent une fois par phase. Les interrompre empêche le soin du boss.

**Phase 2, à 60 % de santé :**

- Des cloches tombent sur des anneaux marqués au sol.
- Une passerelle s’effondre après un signal sonore, sans jamais supprimer l’unique route nécessaire.
- Le boss alterne ondes et lances plus rapidement.

**Ouverture :** briser les trois résonateurs expose le Poumon pendant 8 secondes. Les coups sur cette cible infligent 2,5 fois plus de dégâts.

### Boss 3 : le Gardien aux Deux Visages

- **Santé :** 950. **Durée visée :** 7 à 9 minutes.
- **Arène :** sanctuaire circulaire avec deux chaînes, des piliers et des plateformes accessibles avec le double saut.
- **Point faible :** l’Œil de basalte, protégé par les chaînes.

**Attaques du visage rouge :**

- **Marteau lent :** 25 dégâts dans un anneau annoncé pendant 1,1 seconde. Esquive obligatoire.
- **Emprise :** une chaîne suit une ligne visible pendant 0,8 seconde. Deux attaques légères sur l’ancrage libèrent le joueur.

**Attaques du visage métallique :**

- **Balayage rapide :** 18 dégâts, cliquetis pendant 0,55 seconde. Dash ou double saut.
- **Feinte :** le cliquetis change de rythme, mais le signal réel reste identique et audible.

**Phases :**

- À 65 % de santé, les deux visages alternent leurs attaques.
- Briser les deux chaînes expose l’Œil jusqu’à la fin du combat et double pendant 6 secondes les dégâts infligés au boss. Les chaînes ne se reforment pas.
- À 30 % de santé, chaque visage enchaîne deux attaques au lieu d’une, puis laisse une récupération de 1 seconde. Aucune nouvelle chaîne n’apparaît et les issues restent libres.
- Le contre n’est pas encore disponible pendant ce boss. Il est débloqué après le rite.

### Boss 4 : le Boucher de la Cité-Noire

- **Santé :** 1 250. **Durée visée :** 8 à 10 minutes.
- **Arène :** abattoir avec tables, crocs suspendus et trois zones de feu.
- **Point faible :** le Nœud de chair dans le torse.

**Attaques :**

- **Balayage de chaîne :** 18 dégâts, signal de contre blanc. Un contre parfait étourdit le boss ; deux contres réussis ouvrent la fenêtre du Nœud décrite plus bas.
- **Hachoir vertical :** 30 dégâts dans un anneau rouge pendant 1,1 seconde. Esquive obligatoire.
- **Charge :** 25 dégâts sur une ligne pendant 0,8 seconde. Esquive latérale ou double saut.
- **Crochet :** 15 dégâts et traction vers le boss. Se placer derrière une table coupe la trajectoire.

**Phases :**

- À 60 % de santé, les crocs s’abaissent et les zones de feu se multiplient.
- À 30 %, le boss enchaîne trois attaques. La dernière peut toujours être contrée.
- Deux contres réussis ou l’utilisation d’un croc contre le boss ouvrent une fenêtre de 6 secondes pendant laquelle le Nœud est exposé et les dégâts infligés au boss sont doublés.

### Boss 5 : le Champion de Gallia

- **Santé :** 1 500. **Durée visée :** 8 à 10 minutes.
- **Arène :** chapelle royale avec deux rangées de piliers et un autel central.
- **Point faible :** le Sceau de fer visible dans son armure.

**Attaques :**

- **Combo royal :** 18, 18 puis 25 dégâts. Seul le dernier coup peut être contré.
- **Charge de bouclier :** 28 dégâts sur une ligne rouge. Esquive, puis attaque pendant sa récupération.
- **Vague de lames :** projectile de 20 dégâts sur une ligne. Dash ou double saut.
- **Garde haute :** réduction de 80 % des dégâts frontaux. Le contourner ou le contrer pour ouvrir sa garde pendant la durée d’étourdissement.

**Phase 2, à 50 % de santé :**

- Le combo royal gagne un quatrième coup.
- Des zones de lumière apparaissent avant les vagues de lames.
- Trois contres réussis ou une collision avec un pilier ouvrent une fenêtre de 6 secondes pendant laquelle le Sceau est exposé et les dégâts infligés au boss sont doublés.

### Boss 6 : Sir Lucian

- **Santé :** 900 en phase 1, puis 1 200 en phase 2. **Durée totale visée :** 10 à 12 minutes.
- **Arène :** sanctuaire circulaire avec cinq reliquaires, quatre piliers et l’autel central.

**Phase 1 :**

- **Combo d’épée :** 22, 22 puis 30 dégâts. Le dernier coup peut être contré.
- **Coup de bouclier :** 25 dégâts à courte portée, signal rouge pendant 0,6 seconde. Esquive obligatoire.
- **Vague de lumière :** 18 dégâts sur une ligne annoncée pendant 1 seconde. Dash ou double saut.
- **Position de contre :** Lucian punit les combos trop prévisibles. Le joueur doit varier attaque, dash et contre.
- Les reliquaires peuvent être endommagés visuellement, mais leur destruction ne bloque jamais le scénario.

**Transition :** à la fin de la phase 1, Lucian brise les chaînes de la Couronne. Le joueur ramasse la couronne, prononce la formule et débloque la Forme du Porteur.

**Phase 2 :**

- **Bond lumineux :** 25 dégâts dans un anneau annoncé pendant 0,7 seconde. Double saut ou dash.
- **Double balayage :** deux coups de 24 dégâts. Le second peut être contré.
- **Tempête de lames :** plusieurs lignes apparaissent successivement. Les piliers servent d’abris.
- **Garde de lumière :** deux contres puis une Frappe du Fléau brisent sa défense et ouvrent une longue fenêtre de Combo de Sang.
- À 20 % de santé, Lucian ne devient pas invulnérable et aucune action rapide imposée n’est nécessaire. Le joueur termine le combat avec les mêmes règles.

## 17. Plans détaillés des niveaux

### Mission 1 : Valmire, parcours linéaire


| Zone                         | Contenu et objectif                                  | Rencontre ou interaction                                                   | Checkpoint                |
| ---------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------- |
| 1. Palissade                 | Apprendre la caméra et le déplacement                | Porte à ouvrir, premier corps                                              | Entrée du village         |
| 2. Première maison           | Apprendre la lanterne et la cachette                 | Lampe, lettre optionnelle et cachette, sans Rôdeur                         | Après la maison           |
| 3. Rue des portes            | Comprendre la peur des habitants                     | Dialogues derrière trois portes et scène de la témoin, sans Rôdeur         | Entrée de la place        |
| 4. Place de la chapelle      | Enquêter sur l’attaque                               | Indices environnementaux et témoignage optionnel, sans Rôdeur              | Entrée de la place        |
| 5. Chapelle                  | Lire la fresque et le registre                       | Énigme de lecture, reflet scripté dans le puits                            | Après le registre         |
| 6. Chemin et extérieur du moulin | Atteindre les vannes                             | Trois Rôdeurs sur le chemin, puis deux séparés par un couloir              | Porte du moulin           |
| 7. Moulin, intérieur         | Résoudre œil, main, cœur                             | Poursuite en cas d’erreur, retour possible au registre                     | Après le bon enchaînement |
| 8. Arène du boss             | Tuer la Mère des Cendres                             | Combat en deux phases                                                      | Porte de l’arène          |
| 9. Retour au puits et sortie | Accomplir le rite, tester le dash et quitter Valmire | Récompense, trou de 5 mètres, ligne de flammes et dialogues des villageois | Fin de mission            |


- **Chemins optionnels :** une lettre dans la première maison et un dessin d’enfant dans la chapelle. Ils donnent du contexte sans ajouter de pouvoir permanent.
- **Verticalité :** limitée à quelques caisses et à un étage du moulin. Aucune compétence de saut avancée n’est nécessaire.
- **Règle de guidage :** une porte verrouillée ou un effondrement empêche de quitter le parcours critique avant l’objectif suivant.

### Mission 2 : le Monastère des Veines


| Zone                        | Fonction                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------ |
| Porte et cloître            | Réutilisation du dash avec un trou de 5 mètres et une plateforme de réception visible |
| Scriptorium                 | Rencontre complète avec Elianor et première indication sur les deux versions du rite |
| Archives                    | Lecture comparée des deux livres et déblocage de la route des catacombes             |
| Catacombes, niveau -6 m     | Combat contre Traqueurs et Veines, tunnels avec deux issues qui se rejoignent        |
| Galerie est, niveau +4 m    | Zone optionnelle avec une lettre et un raccourci vers le cloître                     |
| Tour ouest, niveau +8 m     | Plateformes et ennemis verticaux, réapprovisionnement en fioles                      |
| Grand clocher, niveau +12 m | Arène du Chœur Écorché sur trois niveaux                                             |
| Chapelle basse              | Rite du Souffle, récompense et départ vers les ruines                                |


- **Checkpoints :** entrée, scriptorium, sortie des catacombes, pied du grand clocher et porte de l’arène.
- **Verticalité avant récompense :** les sauts simples suffisent. Le dash franchit les trous, les escaliers contournent les hauteurs trop grandes.
- **Verticalité après récompense :** la course et le double saut permettent de revenir sur les galeries optionnelles et de prendre un raccourci de sortie.
- **Secret :** une salle derrière une cloche fissurée contient une page sur le couronnement. Elle est accessible uniquement avec le double saut.

### Mission 3 : les Ruines Anciennes, première map ouverte

Le sanctuaire central est visible depuis le point d’arrivée. Trois approches peuvent être faites dans n’importe quel ordre. Chacune ouvre un verrou extérieur du sanctuaire et donne un fragment de fresque.


| Approche            | Défi principal                                | Récompense narrative                    | Verrou ouvert |
| ------------------- | --------------------------------------------- | --------------------------------------- | ------------- |
| Galerie inondée     | Plateformes avec course, dash et double saut  | Le champion reçoit une couronne de sang | Verrou ouest  |
| Archive effondrée   | Combat contre deux Sentinelles et un Choriste | Lucian brise l’épée du champion         | Verrou est    |
| Chaussée extérieure | Course contre trois Traqueurs et une Veine    | Le roi ferme les portes sur les soldats | Verrou nord   |


- **Zone optionnelle :** des catacombes sous la galerie contiennent une fiole supplémentaire temporaire et une inscription sur la mémoire du Porteur.
- **Checkpoints :** entrée, après chacune des trois approches et porte du sanctuaire central.
- **Boss :** le sanctuaire central s’ouvre seulement après les trois approches. Les raccourcis restent ouverts pour permettre l’exploration après le boss.
- **Après le boss :** une Sentinelle isolée sur la sortie sert de tutoriel au contre ; la vie du joueur ne peut pas descendre sous 1 point tant que la manipulation n’est pas réussie.
- **Guidage sans marqueur constant :** les trois verrous lumineux et les fresques indiquent les directions. Une boussole optionnelle peut être activée dans les paramètres. Les deux chaînes visibles dans l’arène sont internes au boss et distinctes de ces verrous.

### Mission 4 : la Cité-Noire, ville ouverte

La fontaine centrale sert de hub. Quatre objectifs sont nécessaires pour ouvrir l’abattoir, mais leur ordre est libre.


| Quartier   | Objectif                                | Combat principal                     | Raccourci obtenu                         |
| ---------- | --------------------------------------- | ------------------------------------ | ---------------------------------------- |
| Caserne    | Désactiver trois cloches d’alarme       | Sentinelles humaines et Traqueurs    | Passage entre la caserne et la fontaine  |
| Aqueduc    | Ouvrir la vanne et traverser la rivière | Veines rampantes dans les tunnels    | Égout reliant l’aqueduc au marché        |
| Marché     | Briser la barricade                     | Meute de Traqueurs et un Choriste    | Grande rue vers l’abattoir               |
| Cathédrale | Récupérer la clef de l’abattoir         | Sentinelle d’élite et deux Choristes | Toits reliant la cathédrale à la citerne |


- **Rovan :** apparaît après deux objectifs terminés. Son dialogue change légèrement selon le quartier dans lequel le joueur se trouve, mais donne toujours la même information.
- **Colosse optionnel :** dans les égouts, il garde une page de lore et un réapprovisionnement de fioles. Il n’est pas nécessaire pour terminer la mission.
- **Checkpoints :** fontaine, chaque quartier terminé, rencontre avec Rovan et entrée de l’abattoir.
- **Après le boss :** la citerne rituelle s’ouvre sur les toits. Trois pantins de sang permettent de tester le Combo de Sang, puis le double saut donne accès à un raccourci vers la sortie de la Cité-Noire et le départ vers le palais.

### Mission 5 : le Palais de Gallia

La cour centrale relie quatre ailes : bibliothèque, caserne, jardins suspendus et chapelle royale. La salle du trône et la descente du sanctuaire prolongent le parcours critique. La bibliothèque, la chapelle et le trône sont obligatoires ; la caserne et les jardins sont optionnels mais utiles.


| Aile                   | Contenu                                                              | Statut      |
| ---------------------- | -------------------------------------------------------------------- | ----------- |
| Bibliothèque           | Ordre de Lucian, portrait des deux chevaliers et note sur la mémoire | Obligatoire |
| Caserne                | Combat contre des Gardes royaux et réapprovisionnement               | Optionnelle |
| Jardins suspendus      | Plateformes verticales, Colosse optionnel et page de lore            | Optionnelle |
| Chapelle royale        | Boss du Champion de Gallia et cinquième rite                         | Obligatoire |
| Salle du trône         | Dialogue avec le roi, sa mort et ouverture du sanctuaire             | Obligatoire |
| Descente du sanctuaire | Dernier checkpoint avant la mission 6                                | Transition  |


- **Checkpoints :** cour centrale, bibliothèque, chapelle, après le boss et salle du trône.
- **Verticalité :** les jardins utilisent le double saut pour relier trois niveaux. Une chute ramène à la plateforme précédente sans faire perdre de progression.
- **Raccourcis :** terminer la caserne ouvre une porte vers la chapelle. Explorer les jardins ouvre une galerie directe vers le trône.
- **Guidage :** les portes du sanctuaire portent trois symboles : un livre, une cloche et une couronne. Ils s’allument après la bibliothèque, la chapelle royale et la salle du trône. Les ailes optionnelles n’allument aucun symbole ; elles ouvrent uniquement des raccourcis et des ressources.
- **Test de la Frappe du Fléau :** après le boss, une porte blindée sur le chemin du trône exige une attaque chargée. Sa lenteur est sans risque dans ce couloir ; deux gardes optionnels permettent ensuite de tester la charge sous pression.

### Mission 6 : le sanctuaire et l’arène finale

1. **Galerie extérieure :** cinq reliquaires disposés autour d’une salle ouverte. Le joueur peut les activer dans n’importe quel ordre.
2. **Souvenirs :** chaque relique déclenche une vision interactive de 20 à 30 secondes. Le joueur avance dans un souvenir, touche un objet et lit une phrase du passé en sous-titres.
3. **Rencontres :** après le troisième reliquaire, deux groupes de trois gardiens d’élite apparaissent dans les galeries. Le chemin principal permet de les éviter par les raccourcis ; ils gardent en revanche une porte secondaire optionnelle qui contient des fioles et une page de lore.
4. **Autel central :** les cinq reliques forment la Couronne. Un checkpoint précède la cinématique de Lucian.
5. **Arène :** les piliers et reliquaires structurent le combat. Leur destruction ne bloque jamais la progression.
6. **Seconde phase :** la forme du Porteur modifie l’éclairage et la musique. Un point de reprise de la phase 2 est débloqué après l’avoir atteinte une première fois.
7. **Fin :** après la défaite de Lucian, le contrôle est brièvement rendu au joueur pour placer la Couronne. La cinématique de fin et les crédits se déclenchent ensuite.

## 18. Scripts de dialogues et répliques

### Règles d’écriture

- Le joueur parle peu et ne revendique jamais le nom de Lucian. Ses réponses servent à laisser le joueur interpréter la situation.
- **Version actuelle sans voix :** toutes les répliques ci-dessous sont uniquement des sous-titres. Les indications comme « murmure » décrivent le ton du texte, pas un enregistrement audio.
- Aucun dialogue important ne commence pendant une attaque impossible à contrer. Les conversations de combat sont courtes et sous-titrées.
- Les créatures communiquent surtout par des sons. Leurs signaux sonores doivent rester distincts même sans sous-titres.
- Les noms entre crochets ci-dessous indiquent le déclencheur, pas un texte à afficher à l’écran.

### Mission 1 : témoignage optionnel et villageois

**\[Témoignage optionnel du villageois aveugle\]**

**Statut :** dialogue en cours de réécriture par Ryan. Cette rencontre facultative peut fournir un témoignage sur l’attaque. Elle ne donne ni mission, ni clef, ni solution d’énigme et ne conditionne aucun checkpoint.

**\[Villageois optionnels\]**

> **Femme derrière une porte :** Ton ombre est arrivée avant toi.
>
> **Homme dans la rue :** Ne touche pas au sang. Il se souvient des mains.
>
> **Enfant devant un dessin :** Maman dit qu’il ne faut pas regarder ses yeux.

### Mission 2 : conversation complète avec Sœur Elianor

**\[Première rencontre dans le scriptorium\]**

> **Elianor :** N’avance pas. Les murs ont des veines et les cloches ont faim.
>
> **Joueur :** Je cherche la deuxième relique.
>
> **Elianor :** Alors écoute avant de prendre. Le Chœur Écorché garde le Poumon de cire dans sa poitrine.
>
> **Joueur :** Les autres frères sont-ils encore en vie ?
>
> **Elianor :** Tu entends leurs voix ? Non. Tu entends ce qui reste d’eux.

**\[Choix de dialogue\]**

- **Joueur : « Comment le blesser ? »**

> **Elianor :** Brise les trois résonateurs. Sans eux, son Poumon sera exposé. Mais ne reste pas au centre quand il inspires.

- **Joueur : « Comment te protéger ? »**

> **Elianor :** Accomplis le rite et peut-être que les murs m’oublieront. Je ne sais plus si c’est une promesse ou une menace.

**\[Dans les archives\]**

> **Elianor :** Le livre royal dit « purification ». L’ancien texte dit « couronnement ». Les deux utilisent le même sang.
>
> **Joueur :** Le second texte est corrompu.
>
> **Elianor :** C’est ce que le roi veut que tu croies.

**\[Porte du grand clocher\]**

> **Elianor :** Trois notes signifient onde sonore. Une note courte signifie lances. Si tu entends tout le chœur, cours.

**\[Après le rite\]**

> **Elianor :** Tu as ouvert les murs. Pas les yeux des frères.
>
> **Elianor :** Les frères ne craignaient pas ce que le rite détruirait. Ils craignaient ce qu’il réveillerait.

### Mission 3 : souvenir jouable des fresques

**\[Vision dans l’archive effondrée\]**

> **Le roi :** Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.
>
> **Le champion :** Je n’abandonnerai pas mes hommes.
>
> **Lucian :** Le roi a parlé. Rend ton épée.
>
> **Le champion :** Alors souviens-toi de ce serment.
>
> **Le roi :** Scelle-le. Que Gallia oublie son nom.
>
> **Lucian :** Je le ferai. Mais je reviendrai.

**\[Autres reliques\]** 

- Galerie inondée : le champion murmure « Je reviendrai avec plus qu’une épée ».
- Chaussée extérieure : le roi dit « Fermez les portes. Qu’ils apprennent à mourir sans nous ».
- Sanctuaire central : Lucian dit « Pardonne-moi. Je crois encore pouvoir te sauver ».

### Mission 4 : conversation complète avec le capitaine Rovan

**\[Après deux quartiers terminés\]**

> **Rovan :** Arrête. Pose ton épée.
>
> **Joueur :** Je cherche le Boucher.
>
> **Rovan :** Bien sûr. C’est ce que tu dis à chaque fois.
>
> **Joueur :** Tu me connais ?
>
> **Rovan :** Je sais qui tu n’es pas.
>
> **Rovan :** Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.
>
> **Joueur :** De qui parles-tu ?
>
> **Rovan :** Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.

**\[Si le joueur demande « Le roi m’envoie »\]**

> **Rovan :** Alors il a choisi de te perdre aussi.
>
> **Rovan :** Cours au palais. Tu verras bien lequel de nous il attend.

Rovan fuit ensuite. Ne pas proposer de le tuer dans cette rencontre : sa fuite est nécessaire pour prévenir Lucian.

### Mission 5 : conversation complète avec le roi

**\[Salle du trône\]**

> **Le roi :** Approche. Mes jambes ne me permettent plus de me lever.
>
> **Joueur :** Le cinquième rite est accompli.
>
> **Le roi :** Alors il ne reste que la couronne.
>
> **Joueur :** Lucian doit encore être loin.
>
> **Le roi :** Lucian est déjà plus près que tu ne penses.
>
> **Le roi :** Il dira que le rituel doit être arrêté. Ne l’écoute pas.
>
> **Joueur :** Pourquoi voudrait-il arrêter la purification ?
>
> **Le roi :** Parce qu’il confond encore obéissance et loyauté.
>
> **Le roi :** Gallia a besoin de ce que tu es en train de devenir.
>
> **Joueur :** Que sais-tu de moi ?
>
> **Le roi :** Assez pour savoir que tu ne dois pas récupérer ta mémoire.

**\[Mort du roi\]**

> **Le roi :** Pardonne-moi... ou accomplis ce que j’ai commencé.

Des veines noires envahissent son visage. Il meurt sans donner d’autre explication. Le joueur peut interpréter ses paroles comme une manipulation du fléau.

### Mission 6 : révélation complète de Lucian

**\[Entrée dans le sanctuaire\]**

> **Lucian :** Pose la Couronne. Le roi t’a menti.
>
> **Joueur :** Le rituel doit sauver Gallia.
>
> **Lucian :** Je sais. Je connais ce rituel depuis le jour où tu as ouvert les veines de Gallia.
>
> **Joueur :** Tu ne connais pas ma mission.
>
> **Lucian :** Ce n’est pas un rituel de purification. C’est le tien.

**\[Retrait du heaume\]**

> **Lucian :** Je suis Sir Lucian. Toi, tu es arrivé bien avant moi.
>
> **Lucian :** Tu étais le champion du roi. Il t’a sacrifié pendant la guerre. Tu as répondu avec le Sang Noir.
>
> **Joueur :** Pourquoi ai-je oublié ?
>
> **Lucian :** Parce que je t’ai scellé pour sauver ce qui restait. Le roi a ensuite profité de ton oubli pour utiliser ton pouvoir.
>
> **Lucian :** Cette fois, je ne te laisserai pas recommencer.

**\[Répliques de la phase 1\]**

- Début : « Je connais chacune de tes attaques. »
- Après un contre du joueur : « Tu te souviens de celle-ci ? »
- Transition : « Non... pas encore. »

**\[Répliques de la phase 2\]**

- Début : « Ce n’est plus une purification. C’est un couronnement. »
- À 50 % de santé : « Gallia ne te pardonnera pas. »
- À 20 % de santé : « Regarde ce que tu es devenu. »

**\[Fin\]**

> **Lucian :** Tu ne les as pas sauvés.
>
> **Texte à l’écran :** Le Fléau du Sang Noir a cessé de tuer. Gallia est sauvée.
>
> **Le Porteur :** Leur lumière vacille. Je suis l’ombre qui s’étend.

### Répliques courtes des ennemis

- **Choriste :** « Encore... encore... » pendant son soin.
- **Soldat de la Cité :** « Arrête ! » au début d’une patrouille, puis « Le Porteur ! » lorsqu’il reconnaît le joueur.
- **Garde royal :** « Le roi vous attend. » avant une embuscade dans le palais.
- **Gardien d’élite :** aucune parole, seulement trois notes avant une attaque combinée.
- **Lucian, si le joueur utilise trop souvent la même attaque :** « Encore cette habitude. »

## 19. Vertical slices

Chaque slice utilise des greybox et des assets temporaires lorsque cela est possible. Une slice n’est validée que si sa question de design reçoit une réponse par le jeu et les tests, pas seulement par une démonstration développeur.

### Slice 1 : combat fondateur et premier boss

- **Contenu :** trois salles greybox du moulin, déplacement, caméra, épée, lanterne, deux Rôdeurs, énigme des vannes, Mère des Cendres en deux phases simplifiées, récompense du dash, puis couloir de sortie avec trou et ligne de flammes pour le tester, checkpoint et écran de mort.
- **Question validée :** le combat à la première personne sans tir est-il lisible et le premier pouvoir procure-t-il une sensation nette de progression ?
- **Critères de sortie :**
  - au moins 80 % des testeurs identifient les trois signaux d’attaque sans explication développeur ;
  - au moins 80 % terminent le boss en cinq essais ou moins après avoir compris les signaux ;
  - le dash est utilisé volontairement par au moins 70 % des testeurs dans les deux minutes suivant sa récompense ;
  - aucun testeur ne confond le jeu avec un shooter ;
  - la cible de performance choisie pour la plateforme de test est tenue dans l’arène.

### Slice 2 : mobilité et verticalité

- **Contenu :** cloître et tour greybox sur trois niveaux ; traversée avec le dash seul, Traqueurs, Veines et Choristes, première phase du Chœur Écorché, rite et récompense, puis galerie de sortie jouable avec la course et le double saut.
- **Question validée :** la verticalité ajoute-t-elle du plaisir sans rendre la caméra ou les combats illisibles ?
- **Critères de sortie :**
  - au moins 80 % des testeurs atteignent les plateformes prévues sans aide ;
  - aucun saut obligatoire ne demande une exécution au pixel près ;
  - les testeurs utilisent le dash en combat et pas seulement pour se déplacer ;
  - aucun softlock dans les catacombes ou les passerelles ;
  - les options de confort réduisent les problèmes de malaise signalés.

### Slice 3 : map ouverte, contre et combo

- **Contenu :** trois étapes greybox reliées par des sauvegardes de test : hub des ruines avec deux approches et Gardien simplifié sans contre ; après son rite, tutoriel de la Sentinelle, quartier de la Cité-Noire et première phase du Boucher avec le contre mais sans Combo ; après la récompense du Boucher, trois pantins puis une Sentinelle pour tester le Combo de Sang. Quatre archétypes ennemis sont présents.
- **Question validée :** le joueur peut-il choisir son parcours et alterner esquive, contre et combo sans stratégie dominante ?
- **Critères de sortie :**
  - au moins deux approches sont choisies par les testeurs ;
  - au moins 85 % distinguent une attaque à contrer d’une attaque à esquiver ;
  - le contre seul ne permet pas de terminer les rencontres sans mouvement ;
  - le Combo de Sang est utilisé après une ouverture et pas uniquement au hasard ;
  - tous les objectifs peuvent être terminés dans les deux ordres prévus sans softlock.

### Slice 4 : boss final et Forme du Porteur

- **Contenu :** sanctuaire greybox, cinq reliquaires, toutes les capacités, Lucian en deux phases, transformation, reprise de la phase 2, fin et crédits temporaires.
- **Question validée :** le combat final utilise-t-il toute la progression et la révélation est-elle comprise sans explication externe ?
- **Critères de sortie :**
  - au moins 70 % des testeurs utilisent chaque capacité principale pendant le combat ;
  - au moins 90 % comprennent après coup que le joueur était le Porteur depuis le début ;
  - la transition de phase est comprise sans marqueur texte obligatoire ;
  - la reprise de la phase 2 fonctionne après fermeture du jeu ;
  - la durée médiane du combat se rapproche de la cible de 10 à 12 minutes après apprentissage.

### Slice 5 : pilote de mission complète

- **Contenu :** mission 1 jouable du prologue aux crédits de fin de niveau, avec direction artistique presque finale, dialogues uniquement en sous-titres sans voix, musique instrumentale, interface, sauvegarde, paramètres et localisation française.
- **Question validée :** une mission entière atteint-elle le niveau de qualité voulu sur PC et sur la cible Xbox choisie ?
- **Critères de sortie :**
  - parcours complet de 25 à 35 minutes sans bloqueur ;
  - sauvegarde et reprise après fermeture du jeu ;
  - sous-titres, remappage et options de confort fonctionnels ;
  - performance stable dans les combats et les transitions ;
  - liste des assets finaux et du travail restant chiffrée avant de lancer les autres missions.

## 20. Interface, audio, direction artistique et accessibilité

### Interface

- **Vie et fioles :** en bas à gauche, avec une animation discrète lorsqu’un soin est utilisé.
- **Capacités :** en bas à droite, uniquement après leur déblocage. Pas de barre de mana.
- **Objectif :** en haut à gauche, une phrase courte. Il peut être masqué pour privilégier l’exploration.
- **Interaction :** au centre de l’écran lorsque l’objet est à portée, avec le bouton correspondant à la plateforme.
- **Boss :** nom et barre de vie en bas au centre. Les phases sont indiquées par un changement sonore et visuel, pas seulement par une graduation.
- **Dégâts :** indicateur directionnel autour du centre de l’écran, sans masquer l’ennemi.
- **Sous-titres :** en bas, avec nom du locuteur, taille réglable et fond opaque optionnel.
- **Carte :** pas de minimap par défaut. Une boussole et des marqueurs d’objectif peuvent être activés dans les options.

### Sauvegarde

Les données de sauvegarde contiennent :

- identifiant de la mission et du checkpoint ;
- capacités débloquées et améliorations de vie ;
- reliques récupérées et étapes du rituel accomplies ;
- portes, raccourcis et objets de lore déjà découverts ;
- dialogues et cinématiques déjà vus ;
- déblocage de la reprise de la phase 2 de Lucian ;
- paramètres audio, vidéo, contrôles et accessibilité ;
- temps de jeu et nombre de morts pour les tests.

La sauvegarde est automatique aux checkpoints, après chaque rite et après chaque récompense. Les paramètres sont conservés séparément de la progression.

### Audio

- **Version actuelle sans voix :** aucun dialogue n’est enregistré. Tous les textes importants, y compris le prologue, les rites, la fin et les crédits, sont lisibles en sous-titres.
- Une ambiance propre à chaque région : feu et bois à Valmire, cire et cloches au monastère, vent et basalte dans les ruines, foule absente et métal dans la ville, bois et lumières froides dans le palais, respiration et sang dans le sanctuaire.
- **Sound design des actions :** feu et crépitements, pas, lame et impacts d’épée confirmés, attaques et alertes des Rôdeurs, portes, cloche et transitions doivent avoir des événements sonores distincts et lisibles. La version actuelle utilise une synthèse procédurale temporaire, sans voix ; son mix et son rendu réel restent à écouter et à valider.
- **Musique instrumentale générée :** chaque mission possède une identité et un motif reconnaissable, reliés au motif général de Gallia. Les versions de travail utilisent une synthèse originale, sans échantillons externes ni voix.
- **Adaptation à l’action :** les états exploration, combat et boss utilisent des boucles synchronisées avec le même tempo et la même durée. Les transitions se font par fondu sur environ 1,5 à 2 secondes. Le prologue, les rites et la fin utilisent des pièces à lecture unique.
- Chaque famille d’attaque possède un son reconnaissable : lame pour un contre, souffle grave pour une zone, cliquetis pour un balayage rapide.
- La musique et les ambiances s’effacent derrière les signaux d’attaque. Leur intensité augmente avec le danger sans rendre les combats illisibles.
- Un mode mono et des réglages séparés pour musique, effets et ambiances sont prévus. Aucun curseur de voix n’est nécessaire tant que la version reste sans voix.

### Direction musicale par mission

Les tempos ci-dessous sont des points de départ à ajuster par playtests.

| Segment | Identité musicale | Adaptation à l’action |
|---|---|---|
| Prologue et crédits | Drone grave, cloche fissurée et motif initial de Gallia | Nappes minimales pendant les textes, reprise du motif à la fin sans narration |
| Mission 1, Valmire | Ré mineur, bois brûlé, cordes graves et cloche fissurée | Exploration clairsemée à 120 BPM, percussions en combat, double pulsation pour la Mère des Cendres |
| Mission 2, Monastère | Cloches métalliques, cordes tendues et souffles filtrés | Ostinato vertical de 126 à 132 BPM, résonateurs et cloches de plus en plus denses pour le Chœur Écorché |
| Mission 3, Ruines | Pierres, quintes ouvertes et deux motifs alternés pour les deux visages | Exploration ample de 132 à 138 BPM, alternance des motifs et accélération dans le sanctuaire |
| Mission 4, Cité-Noire | Percussions industrielles, cordes rauques et basses saturées | Ostinato de 140 à 146 BPM, meute rythmique en combat et rythme de boucherie pour le boss |
| Mission 5, Palais | Motif royal mineur, cuivres froids et marche martiale | Exploration cérémonieuse de 148 à 154 BPM, contres marqués par des coups métalliques et combat royal rapide |
| Mission 6, Sanctuaire | Motif du Porteur déformé, lames lumineuses et basses du Fléau | Approche de 156 à 164 BPM, phase de Lucian métallique puis phase du Porteur saturée, fin sombre sans fanfare triomphale |

### Première version de travail produite : Valmire

- Cinq pièces instrumentales : prologue de 16 secondes, boucles exploration, combat et boss de 32 secondes, rite de 8 secondes.
- Les trois boucles partagent le tempo de 120 BPM, la progression et le motif « ré, mi bémol, fa, do dièse » pour permettre leur synchronisation dans le jeu.
- Format WAV PCM 16 bits, stéréo, 44 100 Hz. Les durées, niveaux, absences de saturation et raccords de boucle ont été contrôlés automatiquement.
- Le script de régénération, la composition et le guide d’intégration accompagnent les fichiers. Le rendu doit encore être écouté et ajusté dans le jeu : ce sont des versions de travail fonctionnelles, pas un mix orchestral final.

### Direction artistique

- **Style général :** **pixel art 16 bits sombre**, inspiré des contraintes techniques de *Basilisk* sur SNES, sans copier ses sprites ni ses décors. Pixels visibles, palette limitée, dithering, silhouettes très lisibles, matières usées et contraste élevé.
- **Pipeline DA commun, obligatoire pour les assets actuels et futurs du jeu en développement :** conserver la source originale et son SHA-256 ; détourer ou recadrer sans écraser la source ; réduire à la résolution native déclarée ; appliquer les réglages de la famille ; quantifier vers une palette fixe versionnée avec Bayer 4×4 ; encoder en RLE hors ligne ou dessiner uniquement via `pixelTexture()`/`px()` ; afficher en nearest-neighbor sans lissage ni mipmaps ; inspecter une planche et tester la préservation avant livraison. Tout nouvel asset déclare sa source, sa résolution, sa famille, sa palette et son statut de validation dans le manifeste DA. Toute nouvelle couleur impose une révision explicite. Les assets validés ne sont ni recompressés ni requantifiés par un traitement global. Ce pipeline de développement ne prétend pas être une optimisation SNES de production.
- **Sang Noir :** strictement noir, jamais rouge. Les yeux rouges du Porteur et les signaux rouges de gameplay sont des éléments distincts du sang.
- **Prologue et crédits :** dessins à l’encre animés conservés dans un traitement 16 bits, lignes tremblantes, transitions brutales et parchemin qui se consume ; test visuel de lisibilité requis.
- **Valmire :** bleu nuit, orange des incendies, cendres et bois calciné, cadavres, maisons délabrées et sales ; Sang Noir strictement noir.
- **Monastère :** cire beige, métal vert oxydé et ombres dans les cloîtres.
- **Ruines :** basalte gris, mousse sombre et fresques violet pâle.
- **Cité-Noire :** rouille, traces de Sang Noir strictement noir, enseignes brisées et brouillard sombre.
- **Palais :** or terni, marbre froid et lumière blanche maladive.
- **Sanctuaire :** noir et veines de Sang Noir strictement noires ; les yeux et signaux rouges restent distincts du sang, puis blancheur froide de l’aube dans la fin.
- **Monstres :** silhouette lisible de loin, point faible visible et animation d’annonce différente de l’attaque elle-même.
- **Option de violence :** réduction du Sang Noir et des effets graphiques sans changer les mécaniques ni sa couleur noire.

### Références visuelles et statut de production

| Sujet | Design ou frames validés | Autres références et statut | Règle de production |
| --- | --- | --- | --- |
| Valmire | `gen-image://504b3a11` | `gen-image://83454cca`, proposition en attente | Nuit bleue, lueurs orange, village récemment attaqué et Sang Noir strictement noir. |
| Mère des Cendres | `gen-image://76fb23ff` | `gen-image://625b9973`, proposition historique en attente ; candidate Pages R6 numérisée en cinq frames 64 × 80 | Concept validé ; rendu 16 bits de la candidate à valider par Ryan. |
| Villageois | 24 frames du jeu validées par Ryan | Planches originales locales | Ne plus modifier ces frames ; appliquer le pipeline DA commun aux nouveaux assets. |
| Villageois aveugle | 6 frames retouchées du jeu validées par Ryan le 22 décembre 2026 | `gen-image://a0c882c7`, référence de travail | Vieux villageois anonyme blessé et aveuglé ; bandana sombre, sale et vieux ; sang humain rouge car non infecté ; Sang Noir strictement noir. Ne plus modifier ses frames. Son dialogue reste un chantier séparé. |
| Porteur | `gen-image://c97dcf26` | `gen-image://2640339d`, proposition en attente | Chevalier médiéval classique entièrement noir. En première personne, seuls les avant-bras et éléments d’armure prévus sont visibles ; aucune vue externe n’est imposée. |
| Sir Lucian | `gen-image://65595de2` | `gen-image://fe65db63`, proposition en attente | Chevalier blanc noble, distinct du Porteur et boss final. |
| Rôdeur | **Non validé** | `gen-image://e8a8c4f6` et nouvelle planche du jeu, en attente | Villageois infecté au corps à corps, yeux rouges et Sang Noir strictement `#000000` ; distinct du Porteur, sans son armure. |

Seuls les designs ou frames explicitement marqués comme validés le sont. Les autres propositions 16 bits restent en attente et ne sont pas des assets finaux. La validation de l’Aveugle porte sur ses six frames, pas sur la réécriture de son dialogue. Les images Drive sont conservées dans [Designs validés](https://drive.google.com/drive/folders/1v4ZbEt6-ZOIPdYoY7NDc1IVYqzZxF9ZG), [Propositions 16 bits](https://drive.google.com/drive/folders/1Jn5qAzV-DpTwnNMn54IDrwDSOf-5yLby) et leur dossier parent [Références DA](https://drive.google.com/drive/folders/1ngn1zjaxz92B1U0KdLaqwoJPtWXoRHEd).

### Accessibilité

- Remappage complet des commandes et choix entre maintien et pression pour les actions chargées.
- Sous-titres réglables, indicateurs sonores visuel et mode mono.
- Signaux par formes en plus des couleurs.
- Tremblement de caméra, flou et oscillation réglables ou désactivables.
- Fenêtre de contre élargie et dégâts ennemis réduits en option.
- Reprise de la phase 2 de Lucian après l’avoir atteinte.
- Texte de lore relisible dans un journal pour ne jamais obliger à relire un objet dans une zone dangereuse.

## 21. Assets, systèmes techniques et critère de fin de production

### Liste des assets à produire


| Catégorie          | Contenu nécessaire                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Environnements     | Six régions, arènes de boss, raccourcis, zones secrètes, prologue et crédits                                        |
| Personnages        | Avant-bras et armure du joueur, villageois aveugle secondaire, Elianor, Rovan, le roi, Lucian et les PNJ secondaires |
| Ennemis            | Six archétypes et leurs variantes régionales                                                                        |
| Boss               | Mère des Cendres, Chœur Écorché, Gardien aux Deux Visages, Boucher, Champion et Lucian                              |
| Animations joueur  | Marche, course, saut, double saut, dash, attaques, combo, charge, contre, soin, interaction, étourdissement et mort |
| Animations ennemis | Attente, patrouille, alerte, annonce, attaque, récupération, étourdissement et mort                                 |
| Effets visuels     | Sang noir, cendres, ondes sonores, chaînes, feu, lames, lumière, transformation et aube                             |
| Audio              | Ambiances, musiques instrumentales par mission et par état d’action, signaux, pas, impacts et crédits, sans voix dans la version actuelle |
| Interface          | Vie, fioles, capacités, objectifs, interactions, boss, journal, pause, paramètres et sauvegarde                     |
| Narration          | Dialogues, lettres, fresques, registres, visions, sous-titres et textes des crédits                                 |


### Machines à états nécessaires

- **Joueur :** déplacement, attaque, dash, saut, contre, soin, interaction, étourdissement et mort.
- **Ennemi normal :** inactive, patrouille, alerte, annonce, attaque, récupération, étourdissement et mort.
- **Boss :** introduction, phase, choix d’attaque, annonce, attaque, récupération, transition et mort.
- **Interaction :** porte, objet de lore, relique, reliquaire, checkpoint, rappel de rituel et déclencheur de dialogue.
- **Progression :** mission courante, étape du rituel de 0 à 6, capacités débloquées et reliques dans l’inventaire narratif.

### Règles de scope pour la version 1

- Pas de monde ouvert sans couture : chaque mission est une zone chargée séparément avec ses raccourcis.
- Pas de multijoueur, de craft, d’arbre de compétences supplémentaire ni de génération procédurale.
- Pas d’armes à feu et pas de système de tir du joueur.
- Six améliorations principales suffisent. Les lettres et secrets donnent du lore et des ressources temporaires, pas une seconde progression obligatoire.
- Une seule fin canonique et pas de scène post-crédits dans cette version.
- Les six archétypes ennemis sont réutilisés avant de créer de nouveaux modèles.

### Définition de « mission terminée »

Une mission est considérée comme terminée lorsque :

1. son parcours critique et ses zones optionnelles sont jouables du checkpoint d’entrée à la sortie ;
2. tous les dialogues, indices et déclencheurs narratifs fonctionnent ;
3. les rencontres et le boss peuvent être terminés sans softlock ;
4. la relique, le rite, la récompense et la sauvegarde sont enregistrés correctement ;
5. les raccourcis et checkpoints fonctionnent après rechargement ;
6. les sous-titres, le remappage et les options de confort sont utilisables ;
7. la cible de performance est tenue dans les pires combats prévus ;
8. un test externe confirme que les indices narratifs sont compris au moment voulu.

### Définition de « jeu terminé »

Le jeu est terminé lorsque les six missions et le prologue sont jouables jusqu’aux crédits, que la sauvegarde fonctionne sur toute la campagne, que la fin et la Forme du Porteur sont accessibles sans commande développeur et que les huit critères de mission sont validés pour chaque niveau.