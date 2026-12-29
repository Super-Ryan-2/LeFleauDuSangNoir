# Mission 4 : La Cité-Noire

Prototype Three.js autonome de travail. La page racine `LeFleauDuSangNoir-Mission4.html` charge uniquement les fichiers de `mission-4-50min/`. Aucun fichier des missions 1, 2 et 3 n'est requis ni modifié.

## Exécution et sauvegarde

Ouvrir la page racine depuis GitHub Pages ou depuis un serveur local. Le dossier `mission-4-50min/` doit rester à côté de la page. Il n'y a ni build, ni téléchargement de ressource, ni service distant.

La sauvegarde locale utilise la clé `gallia.mission4.save.v1`. Les options utilisent un stockage séparé. Les quatre quartiers peuvent être faits dans n'importe quel ordre. La rencontre avec Rovan et la fuite qui suit sont nécessaires à la progression actuelle.

## Choix de travail réversibles

Ces valeurs implémentent une base jouable. Elles ne deviennent pas du canon par leur présence dans le code et restent soumises à playtest.

### W4-01 : déplacement du Boucher

- Vitesse hors introduction et hors étourdissement : 1,0 en phase 1, 1,4 en phase 2 et 1,9 en phase 3.
- Le Boucher se déplace si la distance dépasse 2,6 m, avec un rayon de collision de 1,2.
- Sa position est limitée à x ±11 et z de -32 à -16. Ces valeurs sont à équilibrer en jeu.

### W4-02 : libellé du choix Rovan

- Le dialogue canonique et ses répliques sont conservés.
- Le second choix est libellé `Ne rien demander`. Ce libellé d'interface n'est pas une réplique canonique.
- Il évite de transformer la question facultative `Le roi m'envoie` en réponse obligatoire. Les deux choix terminent la rencontre et déclenchent la fuite.

### W4-03 : raccourcis et toits

- Caserne : `shortcut-caserne` est désactivé après les trois cloches.
- Aqueduc : la vanne ouvre `aqueduc-gate` ; la fin du quartier ouvre `shortcut-egout`.
- Cathédrale : les quatre planchers `toit-raccourci-*` sont activés après la récupération de la clé, avec des hauteurs de 1,8 puis 3,4 m.
- Après le rite, les toits de sortie sont activés avec une marche à 1,8 m puis des plateformes à 3,4 m. Le double saut reste nécessaire pour les franchir.

### W4-04 : zones de feu

- Trois zones initiales : `(-6,-28)`, `(6,-28)` et `(0,-19)`.
- Deux zones supplémentaires en phase 2 : `(-6,-18)` et `(6,-18)`.
- Rayon 1,2 et dégât 12 pour chaque zone. Les cinq zones sont éteintes après la mort du Boucher.
- Les positions, le rayon et les dégâts sont des valeurs de travail.

### W4-05 : crocs suspendus

- Trois interactions aux positions `(-8,-20)`, `(8,-20)` et `(0,-32)`, avec une portée de 2,8 et une condition de proximité du Boucher de 3,2.
- Un croc inflige 60 dégâts, expose le Nœud pendant 6 s et impose un cooldown partagé de 12 s.
- Pendant l'exposition, les dégâts d'épée contre le Boucher sont doublés. Le croc reste utilisable sans contre préalable.

### W4-06 : Colosse et fioles

- Le Colosse `egout-colosse` est facultatif et placé à `(26,52)` dans les égouts.
- L'interaction `egout-fioles` à `(30,52)` remplit les fioles au maximum et reste réutilisable.
- Choix actuel à arbitrer : le réapprovisionnement ne conditionne pas encore sa disponibilité à la mort du Colosse.

### W4-07 : Rovan et ouverture de l'abattoir

- Rovan apparaît après deux quartiers terminés, à `(0,9)`. Il n'est ni un ennemi ni une cible tuable.
- Sa fuite utilise une vitesse de 4,6 vers la sortie technique `(0,30)`, sur le couloir sud. Cette trajectoire évite la fontaine, les portes fermées et le vide. Le dialogue et sa destination narrative vers le palais sont inchangés.
- Condition actuelle de l'abattoir : quatre quartiers, clé et objectif `rovan` terminé. Cette condition ne doit pas être simplifiée sans arbitrage.
- Après rechargement, une rencontre `rovan` déjà terminée conserve Rovan comme parti.

### W4-08 : pantins de sang

- Trois pantins à `(32,-26)`, `(34,-24)` et `(36,-22)`, sur les toits à 3,4 m, avec une hauteur de visée de 4,4.
- Chaque pantin a 68 PV, soit 18 + 18 + 32 pour une séquence complète. Il réapparaît après 2,5 s avec ses PV et sa progression de Combo réinitialisés.
- Trois séquences valident l'objectif facultatif `pantins`. La sortie ne l'exige pas : un contre-test termine la mission sans aucun pantin détruit.

### W4-09 : Combo et vitesse d'attaque

- Combo : 18, 18 puis 32 dégâts, cadence 0,38 s, buffer 0,18 s et recul de 2 sur le troisième coup.
- Le dash annule la séquence après le deuxième coup, mais pas pendant le troisième : celui-ci va jusqu'à son impact.
- Après la récompense, l'intervalle d'attaque de base passe de 0,65 à 0,45 s. Cette valeur est réversible en attente d'équilibrage par playtest.

## Valeurs communes réversibles

- Joueur : 125 PV, marche 2,4, course 4,6, gravité 12, saut 4,4, double saut 5,8.
- Épée avant récompense : 20 dégâts, intervalle 0,65 s, portée 2,2, arc 100°, impact 0,18 s, durée 0,42 s.
- Contre : fenêtre 0,18 s, fenêtre assistée 0,25 s, contre-attaque 40, étourdissement du boss 0,65 s.
- Boucher : 1 250 PV, seuils de phase à 60 % et 30 %, trois attaques en phase 3 avec un balayage de chaîne final contrable.
- Deux contres en moins de 12 s ouvrent le Nœud. L'exposition dure 6 s et double les dégâts pendant cette fenêtre.
- Audio procédural temporaire : 120 BPM, croches, boucle de 32 pas, sans voix. Le tempo et le mix ne sont pas validés par écoute.

## DA et arbitrages encore ouverts

- Les textures sont procédurales et passent par `pixelTexture()` et `px()`, en nearest-neighbor sans mipmaps. Le Sang Noir reste strictement `#000000`.
- Les groupes procéduraux M3/M4 et leurs couleurs sont une proposition de travail en attente de validation par Ryan. L'addendum DA séparé ne modifie pas le manifeste racine tant que la comparaison de palette et les couleurs nouvelles ne sont pas arbitrées.
- La condition d'ouverture de l'abattoir, le réapprovisionnement sans kill du Colosse, le tempo audio, la géométrie extérieure et les valeurs de combat ne sont pas validés par playtest.
- Aucun texte canonique manquant n'est inventé pour le Colosse ou les catacombes.

## Validation et limites

Les tests Node couvrent la logique pure, le monde réel sans renderer, la progression, les sauvegardes, la trajectoire de Rovan, le DOM simulé, le Canvas simulé et les contrôles statiques. Les helpers de test peuvent court-circuiter la distance, le regard ou une partie du runtime.

Ces tests ne valident ni WebGL dans un vrai navigateur, ni le rendu GPU, ni le tactile physique, ni l'audio perçu, ni les performances, ni la durée cible de 50 minutes, ni les 8 à 10 minutes visées pour le Boucher. Aucun playtest humain n'a été réalisé.
