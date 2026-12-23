# Audit de la mission 1, candidate Pages

## Version et statut

- Runtime audité : [`ed031892eb92e8a21225f3895f60592941d36974`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/ed031892eb92e8a21225f3895f60592941d36974), « Fluidifie le relais des villageois vers les intérieurs ».
- Guide audité : [`a80ea079a31180c38ec88671deea53b97fd395f1`](https://github.com/Super-Ryan-2/LeFleauDuSangNoir/commit/a80ea079a31180c38ec88671deea53b97fd395f1), « Actualise le guide du relais des villageois ».
- Base du présent commit documentaire : `a80ea079a31180c38ec88671deea53b97fd395f1`. Le HEAD et les blobs du commit documentaire sont vérifiés séparément après publication.
- Page : `LeFleauDuSangNoir-Mission1-30min.html`, **13 721 octets**, SHA-256 `1a84822725093b1f50f0477039667edeae883abbbf6086af70a1d1466856a3c5`.
- Statut : contrôles automatiques PASS, publication Pages **PARTIELLE**, vrai navigateur et validation humaine **NON RÉALISÉS**.

## Conformité à la demande de Ryan

| Demande | Implémentation publiée | Preuve automatique | Limite |
| --- | --- | --- | --- |
| Villageois cohérents entre extérieur et intérieur | Trois fuyards reliés à `house1`, `house2`, `house3` ; états `idle/entering/inside`, seuil, zone active et `worldTime` | Assertions système et runtime sur entrées, sorties, pause, réentrées et respawns | Continuité perçue non validée dans un vrai navigateur |
| Supprimer la jauge de vie | HTML, CSS et mises à jour de l’ancienne jauge supprimés | 262 contrôles statiques et tests runtime | Lisibilité réelle du Sang Noir à juger |
| Sang Noir sur l’épée | 21 paliers `#000000`, de la pointe vers le manche, manche seulement à 0 PV | 21 paliers système, runtime et planche logicielle 21 PASS | Rendu WebGL et ressenti non validés |
| Tremblement avant la mort | Tremblement progressif sous 25 % de vie, option de confort respectée | Contrôles système et runtime | Amplitude et confort à juger en jeu |
| Mode développement complet | F3, vitesse 0,25 à 4, lanterne puissance 0 à 8 et portée 1 à 30, PV exacts et ±5/±25 | Contrôles statiques, runtime et contre-tests dédiés | Ergonomie réelle du panneau à juger |
| Repères et identifiants | Collisions, interactions, attaques, épée, PNJ ; labels `#id` | Cinq familles créées et testées, identifiants uniques | Visibilité et utilité réelles à juger |
| Supprimer le corps au seuil | Cible `first-corpse`, drapeau et libellé supprimés ; cadavre décoratif conservé | Contrôles statiques, système, runtime et contre-test | Confirmation visuelle humaine |
| Prompts nettoyés | Plus de préfixe `E ·`, plus d’ordinal ; entrées et sorties disent `MAISON` | Libellés exacts et contre-tests | Ne retire pas les touches de l’aide et des dialogues |

## Continuité des villageois

Le relais exige à la fois **distance ≤ 2,4** et **progression ≥ 0,75**, car le trajet de `house1` ne fait que **2,247 m**. Une entrée très anticipée ne crée aucune présence. Au relais, le sprite extérieur est masqué et la présence intérieure commence au seuil, puis traverse pendant **1,1 s** avant de rejoindre sa place finale. Le quatrième fuyard n’est téléporté dans aucun intérieur.

Les tests couvrent les trois maisons, les entrées anticipées et tardives, les courts trajets, la traversée échantillon par échantillon, les collisions avec les murs et meubles, les sorties pendant le relais, les réentrées, la pause, le menu, les respawns et le reset. Ils vérifient aussi l’absence de copie au snapshot extérieur, de pop direct à la place finale, de doublon et de réapparition extérieure. Le temps monde figé empêche la traversée d’avancer en menu, pause ou F3.

Ces résultats sont des simulations et assertions sur les sources. Ils ne prouvent pas que la transition paraît continue à l’œil dans WebGL.

## Sang Noir et mode développement

Le calque `first-person-sword-blood` est procédural, natif **64 × 96**, strictement `#000000`, avec **21 textures mutualisées**, nearest-neighbor et sans mipmaps. Il suit l’épée et ses attaques. À vie pleine, une petite trace reste à la pointe. Les PV intermédiaires font descendre le sang vers la garde ; seul **0 PV** atteint le manche et conserve la mort existante. Le soin et le reset ramènent la trace initiale. Le tremblement commence progressivement sous **25 %** et peut être désactivé par le confort.

**F3** est désactivé au démarrage. Il gèle le chronomètre, le monde, les PNJ et les ennemis, y compris pendant la reprise. La fermeture demande un clic sans attaque involontaire. Les réglages persistent après fermeture jusqu’au reset ou au rechargement. Le reset restaure vitesse `1`, puissance `2,7`, portée `11` sans modifier les PV. Les valeurs de vie vides ou invalides sont ignorées ; 0 PV déclenche la mort et ferme F3.

## Interactions et préservation

- `first-corpse`, `firstCorpse` et « EXAMINER LE CORPS AU SEUIL » sont absents du runtime. Les autres cadavres et le cadavre décoratif restent.
- Les prompts monde ne répètent pas la touche. Les trois entrées disent `ENTRER DANS LA MAISON`, les trois sorties `SORTIR DE LA MAISON`, sans ordinal. Les barricades ne sont plus numérotées dans leur libellé.
- Les boutons `Continuer [E]` et `Fermer [E]`, l’aide générale et les tutoriels conservent leurs indications de touches.
- Les sept façades masquées conservent **E** avec `hideIcon: true`. Aucune entrée physique continue n’a été ajoutée.
- Les 33 frames, le dialogue de l’Aveugle, les 12 scripts dans leur ordre, les cinq Rôdeurs de 45 PV, les deux invocations et le boss de 450 PV sont préservés. Aucun kill obligatoire, FPS, arme à feu ou voix n’a été ajouté.
- Aucun nouveau littéral de couleur n’a été trouvé dans les 14 fichiers HTML/CSS/JavaScript hors vendor par rapport à `261707` et aux palettes existantes.

## Tests exécutés sur les sources courantes

| Catégorie | Résultat | Ce que le compteur mesure |
| --- | --- | --- |
| Système | **1 020 PASS** | Assertions sur les dix zones, collisions, routes, PNJ, Sang Noir, F3, progression et libellés |
| Runtime Pages simulé | **132 PASS**, **143 rendus factices** | Scénarios Node avec DOM, renderer et Web Audio factices, retour final au menu |
| Audit statique | **262 PASS**, **17 fichiers**, **12 scripts** | Empreintes, structure, CSP, invariants, couleurs et `node --check` |
| Contre-tests | **13 PASS** | Treize défauts réintroduits détectés, plus le candidat rejoué séparément à 132 contrôles |
| Planche intérieure | **33 PASS** | Export logiciel inspecté, PNG SHA-256 `4e6dfec9da34a5e77cac309b0ae4dd913565b2813720cbffe0a9afddf2033c23` |
| Planche Sang Noir | **21 PASS** | Export logiciel inspecté, PNG SHA-256 `a71f67e585382c3f653e8ebd17afda27c493b2709369e102669d60c294bb5999` |

Les compteurs ne sont **pas additionnés**. Les rapports sont `pages-system-test-results.json`, `pages-runtime-test-results.json`, `pages-audit-results.json` et `pages-runtime-countertests.json`. Les avertissements Node `UNDICI-EHPA` sont environnementaux. Aucun avertissement Three.js n’a été produit dans les tests système et runtime.

## Publication et limites

À `a80ea079`, le HEAD, le diff d’un seul fichier, le blob et le contenu du guide ont été vérifiés. Les 17 fichiers de la candidate avaient été réconciliés à `ed031892`, puis le guide seul a été vérifié à `a80ea079` et les 16 autres fichiers sont restés inchangés. L’ancien HTML racine reste préservé à **2 273 754 octets**, blob `04108eda0e7ccf1ba0ff60c20c33aaca65863a19`.

La coquille Pages avec `?v=a80ea079` a été ouverte : titre et marqueurs F3 présents, ancienne vie absente. La CSS servie correspond exactement au local, **18 186 octets**, SHA-256 `92c8267987051054c80bbbeec3109cc9633f371170753f61c61d9521913e2f70`. En revanche, `arrival-system.js` et `menu-prologue-init.js` servis ont été refusés par l’outil comme types non lisibles. Les autres JavaScript servis n’ont pas été comparés. Il ne faut donc pas déclarer la publication Pages entièrement validée.

Aucun vrai navigateur automatisé, WebGL réel, console, capture navigateur, audio réel, mesure de chargement, FPS, frame time, mémoire ou playtest humain n’a été validé. Les planches logicielles ne sont pas des captures WebGL. Les blobs prouvent le dépôt, pas les fichiers rechargés par le navigateur.

## Test humain demandé et évolution de l’audit

Faire **Ctrl+F5** sur https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir-Mission1-30min.html, choisir **« Jouer la mission 1 »**, tester les trois relais et leurs cas limites, F3, le Sang Noir, le tremblement et les prompts. Continuer dans le village et le chemin **jusqu’au refuge seulement**, avec les identifiants `#id` pour signaler précisément un défaut.

Il est proposé à Ryan, sans modifier unilatéralement le skill validé, d’ajouter explicitement à l’audit les **entrées anticipées et tardives, courts trajets, sorties pendant le relais, réentrées, respawns, pauses et absence de pop ou de doublon des PNJ**. Ces cas sont déjà couverts par les tests de cette passe ; l’ajout demandé concerne leur présence permanente dans la checklist.
