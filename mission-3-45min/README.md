# Mission 3 : Les Ruines Anciennes — slice 3 greybox

## Statut

Première version **jouable Three.js** du chantier missions 3 et 4, limitée à la
**slice 3 de la bible** (« map ouverte, contre et combo »). C'est une greybox de
travail réversible, pas la mission complète de 45 minutes et pas une validation
artistique, audio ou d'équilibrage. Le runtime n'a pas été exécuté dans un vrai
navigateur au moment de sa rédaction : seuls le noyau logique et les données sont
testés sous Node.

Page : `LeFleauDuSangNoir-Mission3.html` à la racine, servie par GitHub Pages sous
`/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission3.html`. La page mission 4 est
`LeFleauDuSangNoir-Mission4.html` à la racine. Seules ces deux pages et les
dossiers des missions 3 et 4 sont modifiés par ce chantier : aucun fichier des
chantiers missions 1 et 2 n'est touché (point d'entrée unifié
`LeFleauDuSangNoir.html`, candidate mission 1, mission 2).

## Contenu jouable

- Départ avec les acquis des missions 1 et 2 : 125 PV, deux fioles, dash de 7 m,
  course automatique, double saut, Cœur de cendre et Poumon de cire dans
  l'inventaire. Contre et Combo verrouillés.
- Hub des ruines avec le sanctuaire central visible. **Deux approches libres** sur
  les trois canoniques : galerie inondée (plateformes avec course, dash et double
  saut) et archive effondrée (deux Sentinelles et un Choriste, contournables).
  Chaque fresque ouvre un verrou et donne son fragment narratif canonique.
- Sanctuaire ouvert après les deux approches, **Gardien aux Deux Visages** (950 PV,
  deux chaînes, visage rouge et visage métallique, phases à 65 % et 30 %). Aucune
  de ses attaques n'est contrable : le contre n'est pas encore acquis.
- Rite du Regard sur l'autel : « Que le regard brise la chaîne. », Œil de basalte
  conservé dans l'inventaire, **contre parfait** débloqué (clic droit).
- Sortie par la porte est, ouverte après le rite : **Sentinelle de tutoriel** à
  signal blanc, vie plancher à 1 PV tant que le contre n'est pas réussi, puis
  inscription « Ce que le Porteur récupère, Gallia le perd. » et objectif
  « Traverser la Cité-Noire ».
- Sauvegarde locale partagée avec la page mission 4 (clé `gallia.slice3.save.v1`,
  options dans une clé distincte). « Continuer » important les capacités, reliques
  et rites d'une sauvegarde de l'autre mission.

## Fichiers

- `js/slice3-core.js` : noyau pur partagé par les missions 3 et 4 (déplacement,
  dash normalisé, sauts, épée, contre, Combo, ennemis, deux boss, objectifs,
  interactions, règles de mission, sauvegardes). Exécutable sous Node.
- `js/mission-3-world.js` : données du monde, dialogues canoniques, handlers et
  règles de la mission 3.
- `js/slice3-render.js` : runtime Three.js r128 partagé (rendu 480 × 270 agrandi
  en nearest-neighbor, caméra première personne, télégraphes au sol avec forme,
  couleur et son, HUD provisoire, audio procédural sans voix). Réutilise
  `../mission-1-30min/js/three.r128.min.js` sans le modifier.
- `js/slice3-boot.js`, `css/slice3.css`, la page HTML et `tests/`.

## Tests exécutés sous Node (logiciels uniquement)

- `node mission-3-45min/tests/slice3-tests.js` : **286 contrôles, 0 échec**.
  Dash à 7 m avec entrée partielle et diagonale, sauts, arc et cooldown de l'épée,
  Combo 18/18/32 à 0,38 s avec mémoire et annulation, contre réussi/échec/rouge,
  option d'accessibilité, plancher de 1 PV du tutoriel, deux attaquants maximum,
  interruption du Choriste, bonds des Traqueurs espacés, chaînes et phases du
  Gardien, progression complète des missions 3 et 4 **sans aucun kill**, Rovan
  jamais ciblatable, reliques conservées, sauvegardes valides et refus des données
  invalides, intégrité des positions et des dialogues, palette.
- `node mission-3-45min/tests/slice3-counter-tests.js` : **36 contrôles, 0 échec**.
  Mutations volontaires détectées (distance de dash, fenêtre de contre, plancher
  du tutoriel, nombre d'attaquants, couleur hors palette, sauvegarde corrompue) et
  reachabilité analytique des plateformes et des portes conditionnées.
- `node --check` sur chaque fichier JavaScript : syntaxe valide.

Ces compteurs mesurent le noyau et les données, pas le rendu. Ils ne sont pas
additifs avec les compteurs des autres chantiers.

## Choix de travail réversibles (pas du canon)

- Chaînes du Gardien : 60 PV chacune (le canon ne fixe pas leur santé).
- Emprise du Gardien : immobilisation de 1,5 s, deux frappes pour briser l'ancrage.
- Bouclier de la Sentinelle : coups frontaux réduits de 80 % tant qu'elle n'est
  pas étourdie ; contourner ou contrer reste la solution.
- Balayage de chaîne du Boucher : télégraphe de 0,8 s ; crochet : 0,7 s.
- Slice réduite : deux approches au lieu de trois, deux quartiers au lieu de
  quatre, porte de l'abattoir sans la clef de la cathédrale.
- HUD provisoire (vie, fioles, capacités, reliques, objectifs) en attendant
  l'arbitrage d'interface.

## Limites et points à arbitrer par Ryan

- **Aucun vrai navigateur, WebGL, capture, écoute réelle, mesure de performance ou
  playtest humain** n'a été réalisé. Le runtime peut contenir des défauts que les
  tests Node ne voient pas.
- Mode **PC clavier/souris uniquement** dans cette slice. Le mode tactile durable
  de la candidate mission 1 n'est pas repris ici ; son ajout est un chantier
  séparé.
- Troisième approche (chaussée extérieure), catacombes optionnelles, aqueduc,
  cathédrale, clef de l'abattoir, Colosse optionnel, Veines rampantes et zones de
  feu actives en phase 2 du Boucher : **non implémentés** dans cette slice. Les
  zones de feu de la phase 2 sont seulement visibles.
- La rencontre de Rovan est déclenchée près de la fontaine après deux objectifs,
  mais **n'est pas obligatoire** pour ouvrir l'abattoir. À arbitrer.
- Aucun asset raster ni nouvelle couleur : les volumes greybox utilisent
  exclusivement les couleurs des familles `surface` et `fire` de
  `docs/da-manifest.json` et les rouges de signaux déjà existants. Le manifeste
  partagé n'est pas modifié depuis ce chantier ; si tu veux y déclarer la greybox,
  ce sera un commit coordonné séparé.
- La règle « pas de nouveaux modèles 3D extérieurs » est appliquée à la candidate
  mission 1. La présente greybox 3D est un nouveau travail provisoire qui attend
  ta validation visuelle.
- L'ancien prototype `mission-4-cite-noire` n'est **pas** restauré.
