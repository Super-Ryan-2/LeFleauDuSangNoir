# LeFléauDuSangNoir

## Commencer

1. Lire intégralement [docs/GDD.md](docs/GDD.md) sur `main`. C’est l’unique référence de canon, de design et de statut.
2. Lire [AGENTS.md](AGENTS.md), puis le guide de la mission concernée et les fichiers techniques réels.
3. Vérifier le HEAD distant avant toute modification. Travailler uniquement dans `Super-Ryan-2/LeFleauDuSangNoir`, branche `main`.

Règle anti-improvisation : toute information absente, contradiction ou point ouvert impose de s’arrêter et de demander un arbitrage précis à Ryan. Ne jamais inventer un texte, une map, une statistique, une palette, un son, une sauvegarde ou une transition.

## Lancer le jeu

Ouvrir [LeFleauDuSangNoir.html](LeFleauDuSangNoir.html) pour la campagne Three.js unifiée. Le prologue, M1 et M2 sont IMPLÉMENTÉS avec des choix PROVISOIRES. M3 à M6 sont CANON OU CIBLE dans le GDD. Les greybox M3/M4 ont été supprimées à la demande de Ryan et ne doivent pas être restaurées.

Version publique : https://super-ryan-2.github.io/LeFleauDuSangNoir/LeFleauDuSangNoir.html

Les commandes PC et tactiles, les options et les sauvegardes sont documentées dans la section 10 du GDD. Un contrôle statique ne valide ni le rendu WebGL, ni les performances, ni le confort tactile, ni le mix audio.

## Structure conservée

- `LeFleauDuSangNoir.html` : seul point d’entrée de la campagne.
- `mission-1-30min/` : les 12 scripts classiques M1, deux CSS, la licence Three.js et un guide technique.
- `mission-2-40min/` : les huit scripts M2 et un guide technique.
- `assets/images/` : références validées, planches et aperçus conservés.
- `assets/audio/` : musiques, SFX Base64, générateurs, manifestes et guides de régénération.
- `docs/GDD.md` : canon, production des niveaux, DA, audio, vérifications et arbitrages.
- `docs/da-manifest.json` et `docs/da-sources/` : palettes, déclarations et sources DA.
- `docs/sources-images.md` : provenance Drive des références.
- `SHA256SUMS.txt` : empreintes de tous les fichiers conservés, hors lui-même.

Le dossier `tests/`, les rapports historiques, les anciennes bibles et les documentations redondantes ont été supprimés avec l’autorisation de Ryan. Ne pas utiliser les commandes de l’historique Git comme si ces fichiers existaient encore.

## Travailler

- Niveau : GDD IV.3 et plans canoniques II.17.
- Direction artistique : GDD IV.1 et IV.2, puis `docs/da-manifest.json`.
- Audio : GDD section 9 et IV.4, puis les deux guides `LISEZ_MOI.txt` des packs.
- Dialogues : GDD II.18, sans réécriture à la place de Ryan.
- Vérifications : GDD IV.5. Audit de fin de travail : GDD IV.6.

Toute nouvelle décision de Ryan doit être intégrée au GDD dans le même chantier. Après une modification autorisée, vérifier les liens et la syntaxe, puis contrôler le diff, les blobs et les fichiers réellement servis par Pages. Ne régénérer `SHA256SUMS.txt` que si Ryan l’a explicitement autorisé pour ce chantier.
