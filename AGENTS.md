# Règles obligatoires pour toute IA

## Lecture et priorité

1. Lire intégralement `docs/GDD.md` sur `main`, puis `README.md` et le guide de la mission concernée.
2. Pour un asset, lire aussi `docs/da-manifest.json` et les GDD IV.1 à IV.2. Pour un son, lire la section 9, IV.4 et le guide du pack concerné.
3. Inspecter le HEAD distant, le code et les assets réels avant de proposer une modification. Le code décrit l’implémentation, pas le canon.
4. La demande explicite la plus récente de Ryan prime, puis le GDD à jour. Intégrer toute nouvelle décision au GDD dans le même chantier.

## Anti-improvisation

Toute information absente, contradiction non résolue ou point marqué ouvert impose de s’arrêter et de demander un arbitrage précis à Ryan. Ne jamais inventer un dialogue, une dimension, un placement, une statistique, une couleur, un son, une sauvegarde, une transition ou une règle de gameplay. Distinguer VALIDÉ PAR RYAN, CANON OU CIBLE, IMPLÉMENTÉ, PROVISOIRE, HISTORIQUE et NON VALIDÉ.

## Périmètre préservé

- Travailler uniquement dans `Super-Ryan-2/LeFleauDuSangNoir`, branche `main`, avec la plus petite modification cohérente et une liste explicite de chemins.
- Conserver Three.js et la campagne M1/M2. Ne pas modifier Unreal ou l’ancien Desktop sans demande explicite.
- Ne pas modifier le canon, les dialogues, les frames, les palettes, les assets gelés, l’audio ou l’équilibrage sans arbitrage explicite. Ne pas réécrire le dialogue de l’Aveugle.
- Ne pas restaurer les greybox M3/M4, le dossier `tests/`, les anciens rapports ou les documents redondants sans demande explicite de Ryan.
- Ne pas ajouter de kill obligatoire, FPS, arme à feu, voix, lecture répétitive ou attente artificielle.

## Intégration runtime

Le seul point d’entrée est `LeFleauDuSangNoir.html`. Conserver l’ordre relatif des 12 scripts M1. Insérer les huit scripts M2 après `mission-1-system.js` et avant `menu-prologue-init.js`, dans l’ordre : contenu, noyau, monde, simulation, assets, audio, runtime, campagne. Ne pas charger deux fois un système et préserver les relais de campagne et de sauvegarde documentés.

## Production

- Niveau : suivre GDD IV.3 et les plans II.17. Toute donnée manquante retourne à Ryan avant le code.
- DA : suivre GDD IV.1 et IV.2. Conserver la source, déclarer l’asset et synchroniser le manifeste embarqué lorsque requis. Toute nouvelle couleur ou activation bloquée demande Ryan.
- Audio : suivre GDD section 9 et IV.4. Régénérer hors du dépôt pour comparer. Ne jamais écraser les WAV ou Base64 versionnés sans arbitrage.
- Vérification : appliquer GDD IV.5 sur la candidate exacte. Ne pas utiliser les anciennes commandes vers `tests/`.
- Empreintes : ne régénérer `SHA256SUMS.txt` que si Ryan l’a explicitement autorisé pour ce chantier. Utiliser alors la commande de IV.5, puis exécuter `sha256sum -c SHA256SUMS.txt`.

## Publication et audit

Revérifier le HEAD avant publication, puis le commit, le diff, les blobs et les contenus réellement servis par Pages, y compris la fin des longs documents. Appliquer les 19 contrôles de GDD IV.6 sur le commit exact. Dans Vibe, recharger aussi `amelioration-lefleau`. Consigner PASS, ÉCHEC, BLOQUÉ ou NON APPLICABLE avec preuves. Ne jamais présenter une simulation comme un vrai navigateur, une écoute ou un playtest.
