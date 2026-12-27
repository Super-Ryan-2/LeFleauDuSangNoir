# LeFléauDuSangNoir : références de direction artistique

Date : 27 décembre 2026

## Designs Drive validés

- [01 — Mère des Cendres — design validé](https://drive.google.com/file/d/1ArLTb7SgbXCrVHmrc_4pbEsialHgaxkh/view?usp=drivesdk)
- [02 — Valmire nocturne — design validé](https://drive.google.com/file/d/13xEXWNAahFKii-wlUX3z6pbCuDJ5MoRY/view?usp=drivesdk)
- [03 — Porteur du Fléau — design validé](https://drive.google.com/file/d/1NVoOlnKYYPWGN8blpO2_b6v6p9qVLDa1/view?usp=drivesdk)
- [04 — Sir Lucian — design validé](https://drive.google.com/file/d/1F4iu5QtNXofVFVEE8VYkD_873ms_Z7gQ/view?usp=drivesdk)

## Propositions 16 bits et références de travail

Leurs copies JPG locales ont été supprimées. Seuls les liens Drive et les planches de `assets/images/Jeu` sont conservés localement.

- **Rôdeur :** [ancienne proposition Drive](https://drive.google.com/file/d/1WxbSJ68yYrMUQ5v2VrSG7WSTd1KuqI9J/view?usp=drivesdk), dont le fond était trop clair. L’[ancienne planche R2](../assets/images/Jeu/apercu-rodeurs-proposition.png), la [planche native R3](../assets/images/Jeu/planche-rodeurs-r3.svg) et la [planche native R4](../assets/images/Jeu/planche-rodeurs-r4.svg) sont historiques. La [planche native R5](../assets/images/Jeu/planche-rodeurs-r5.svg), décodée depuis les frames du build, conserve la peau gris-brun R4 et décale les yeux d’un pixel natif en haut à gauche, avec les 45 variantes de Sang Noir préservées. Trois supports bruns `#493833` existants sont documentés comme avertissements. **Le design global, le stage 3 très massif et le rendu navigateur restent en attente de validation**. Le principe est arbitré : ancien villageois infecté, corps à corps, yeux rouges, Sang Noir strictement `#000000`, distinct du Porteur.
- **Mère des Cendres :** [proposition Drive historique](https://drive.google.com/file/d/13QvC0dhz-jjlgZrfBwJQsPrTGjD3_16k/view?usp=drivesdk). Ryan a validé la [planche dérivée R6](../assets/images/References/mere-poses-ciblees-validees-20261227.svg) puis demandé son intégration. La [planche native R6](../assets/images/Jeu/mere-animation-native-r6.svg) contient cinq frames 64 × 80 extraites du RLE du build, avec bras intégrés et cadavre préservé. Les contacts des bords sources et le rendu navigateur restent à arbitrer.
- **Villageois aveugle :** [référence Drive](https://drive.google.com/file/d/18T_8Ng_GrpHrcuQAFTjin_shL-qyoJxv/view?usp=drivesdk). Les **six frames retouchées du jeu sont validées par Ryan** et ne doivent plus être modifiées ; voir [leur planche locale](../assets/images/Jeu/apercu-villageois-aveugle.png). Cette validation ne porte pas sur le dialogue, qui reste à réécrire.
- **Valmire nocturne :** [proposition Drive](https://drive.google.com/file/d/1ftF6iEdrnhtaHMNyMeIJw1_vTXEo7ln4/view?usp=drivesdk), en attente de validation pour sa version 16 bits.
- **Porteur du Fléau :** [proposition Drive](https://drive.google.com/file/d/1cDJzmCP-PPSlcI-PoFGMOnBoExmTO1EH/view?usp=drivesdk), en attente de validation pour sa version 16 bits.
- **Sir Lucian :** [proposition Drive](https://drive.google.com/file/d/1uTYlYd6JxP7B3EPaMAzql0Fw3KBR5KTT/view?usp=drivesdk), en attente de validation pour sa version 16 bits.

## Frames locales validées ou préservées

- **24 frames de villageois :** validées par Ryan, préservées byte pour byte.
- **6 frames du villageois aveugle :** design validé par Ryan le 22 décembre 2026, préservées byte pour byte.
- **3 rasters de cadavres :** préservés byte pour byte.
- **15 frames de base R5 et 45 variantes de sang de Rôdeur :** peau gris-brun R4, yeux décalés en haut à gauche et saignement progressif demandés par Ryan, design global non validé. Les 60 rasters sont déclarés dans le manifeste 1.4.0 avec leurs empreintes RGBA et les masques R3 préservés. Les trois supports `#493833` sont consignés comme avertissements, sans nouvelle couleur.

Ces 33 frames validées ou préservées, les 72 couleurs initiales et les 85 couleurs de la palette précédente ne doivent pas être modifiés par un traitement global. La palette totale du jeu compte 100 couleurs avec les Rôdeurs provisoires.

## Notes de production

- Direction 16 bits sombre inspirée des contraintes techniques de Basilisk SNES, sans copie de sprites ou de décors.
- Le [pipeline DA commun](DA-PIPELINE.md) et le [manifeste](da-manifest.json) sont obligatoires pour les assets actuels et futurs du jeu : source conservée, résolution native, palette fixe déclarée, Bayer 4×4, RLE ou `pixelTexture()`/`px()`, nearest-neighbor, planche et tests.
- Les concepts et aperçus ne sont pas des sprites SNES optimisés de production. Leur rendu réel reste à valider dans un navigateur. La planche R5 est une preuve logicielle reproductible par `tests/r5/render_rodeur_r5.py`, pas une capture WebGL. La planche native R6 de la Mère est de même extraite du helper, pas une capture navigateur. Ses cinq PNG ont été inspectés séparément et la régénération est identique. Les aplats noirs du stage 3 sont très massifs et restent un choix provisoire.
- Le villageois aveugle est un vieux villageois anonyme, blessé et aveuglé après une attaque. Son bandana est sombre, sale et vieux ; son sang humain est rouge car il n’est pas infecté. Témoin optionnel, sans mission ni clef.
- Valmire se déroule de nuit, après une attaque d’habitants transformés en monstres. Conserver cadavres, incendies, maisons délabrées et Sang Noir strictement noir.
- Le Porteur est un chevalier médiéval noir que le joueur incarne à la première personne. Sir Lucian est un chevalier blanc noble distinct. Le Rôdeur est un ennemi distinct, sans l’armure du Porteur.
- Le nouveau prologue utilise trois tableaux digitisés en lecture automatique, sans chapitre, compteur ni boutons. Voir [l’aperçu local](../assets/images/Jeu/apercu-prologue-digitise.png) ; son rendu réel reste à valider.
