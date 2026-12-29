# Mission 4 : La Cité-Noire — slice 3 greybox

## Statut

Nouveau socle jouable Three.js créé pour la slice 3, dans le chantier missions 3
et 4. **L'ancien prototype `mission-4-cite-noire`, sa page HTML, ses tests et son
rapport ne sont pas restaurés**, conformément à l'arbitrage du 28 décembre 2026.
Greybox réversible, non validée artistiquement, audio ou équilibrage, non testée
dans un vrai navigateur à sa rédaction.

Page : `LeFleauDuSangNoir-Mission4.html` à la racine, servie sous
`/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission4.html`.

## Contenu jouable

- Départ avec le contre parfait acquis (mission 3) et le Combo de Sang verrouillé.
  Une sauvegarde de la page mission 3 peut être importée par « Continuer ».
- Fontaine centrale, affiches « PORTEUR », couvre-feu greybox. **Deux quartiers
  libres** sur quatre : caserne (trois cloches d'alarme à désactiver, Sentinelles
  humaines et Traqueurs, archives avec l'ordre royal canonique) et marché
  (barricade à briser à l'épée, meute de Traqueurs et un Choriste). Aucun kill
  requis. Raccourcis ouverts après chaque quartier.
- **Capitaine Rovan** après deux objectifs, près de la fontaine : conversation
  canonique complète avec la branche « Le roi m'envoie ». Rovan fuit vers le
  palais et **n'est jamais une cible**.
- Abattoir central : tables qui coupent le crochet, crocs suspendus, **Boucher de
  la Cité-Noire** (1 250 PV). Balayage de chaîne contrable, hachoir vertical et
  charge à esquiver. Deux contres réussis, ou une charge stoppée par un croc,
  ouvrent une fenêtre de 6 s avec le Nœud exposé et les dégâts doublés. Compteur
  de contres réinitialisé après 12 s. Phases à 60 % et 30 %.
- Rite de la Chair sur les toits, accessibles au double saut : « Que la chair se
  souvienne. », Nœud de chair conservé dans l'inventaire, **Combo de Sang**
  débloqué (18/18/32, 0,38 s, projection de 2 m, dash annulable après le
  deuxième coup).
- **Trois pantins de sang et une Sentinelle** sur les toits pour tester le Combo,
  puis sortie vers le Palais de Gallia.

## Fichiers et tests

- `js/mission-4-world.js` : monde, dialogues canoniques, handlers et règles.
- `js/slice3-boot.js`, page HTML. Le noyau `slice3-core.js`, le runtime
  `slice3-render.js`, la feuille de style et les tests sont partagés avec
  `../mission-3-45min/` (lire son README pour le détail).
- Tests : `node mission-3-45min/tests/slice3-tests.js` (286 contrôles) et
  `node mission-3-45min/tests/slice3-counter-tests.js` (36 contrôles), tous verts
  sous Node au moment de la rédaction. Logiciel seulement.

## Limites propres à cette page

- Aqueduc, cathédrale, clef de l'abattoir, Colosse optionnel des égouts, Veines
  sur les toits et variantes de dialogue de Rovan selon le quartier : non
  implémentés dans cette slice.
- Zones de feu de la phase 2 du Boucher : visibles, sans dégâts.
- PC uniquement, pas de tactile. Aucun navigateur, WebGL, écoute ou playtest
  humain réalisé. Les choix de travail et points à arbitrer sont listés dans
  `../mission-3-45min/README.md`.
