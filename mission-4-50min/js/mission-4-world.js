/*
 * Mission 4 — La Cité-Noire, slice 3 greybox jouable.
 * Nouveau socle créé pour cette slice : l'ancien prototype mission-4-cite-noire,
 * sa page et ses tests restent supprimés conformément à l'arbitrage du 28 décembre.
 * Deux quartiers sur quatre (caserne, marché), rencontre de Rovan après deux
 * objectifs, abattoir et Boucher avec le contre, rite de la Chair, Combo de Sang,
 * trois pantins et une Sentinelle pour le tester sur les toits.
 * Géométrie procédurale provisoire à faire valider. Palette existante seulement.
 * Rovan n'est jamais une cible : sa fuite vers le palais est nécessaire au canon.
 */
(function (root) {
  'use strict';
  var S = root.GalliaSlice3 || (typeof require !== 'undefined' ? require('../../mission-3-45min/js/slice3-core.js') : null);

  function subtitle(events, text) { events.push({ type: 'subtitle', text: text }); }
  function dialogue(events, id) { events.push({ type: 'dialogue', id: id }); }

  var world = {
    id: 'cite-slice3',
    mission: 4,
    title: 'Mission 4 · La Cité-Noire · Slice 3 greybox',
    bounds: { minX: -34, maxX: 34, minZ: -40, maxZ: 28 },
    killY: -12,
    spawn: { x: 0, y: 0, z: 20, yaw: 0 },
    startingCaps: {
      dash: true, run: true, doubleJump: true, counter: true, combo: false,
      relics: ['coeur-de-cendre', 'poumon-de-cire', 'oeil-de-basalte'],
      rites: ['sang', 'souffle', 'regard']
    },
    requiredQuarters: 2,
    quarterIds: ['caserne', 'marche'],
    checkpoints: [
      { id: 'fontaine', x: 0, y: 0, z: 20 },
      { id: 'caserne', x: -18, y: 0, z: 8 },
      { id: 'marche', x: 18, y: 0, z: 8 },
      { id: 'rovan', x: 0, y: 0, z: 8 },
      { id: 'abattoir', x: 0, y: 0, z: -8 },
      { id: 'citerne', x: 14, y: 1.8, z: -24 }
    ],
    objectives: [
      { id: 'caserne', label: 'Désactiver les trois cloches d’alarme de la caserne' },
      { id: 'marche', label: 'Briser la barricade du marché' },
      { id: 'rovan', label: 'Rencontrer le capitaine Rovan', required: false },
      { id: 'boucher', label: 'Affronter le Boucher de la Cité-Noire' },
      { id: 'rite', label: 'Accomplir le rite de la Chair' },
      { id: 'entrer-palais', label: 'Entrer dans le Palais de Gallia' }
    ],
    platforms: [
      { x: 12, z: -16, w: 3, d: 3, y: 0.9 },
      { x: 14, z: -20, w: 3, d: 3, y: 1.8 },
      { x: 14, z: -24, w: 5, d: 5, y: 1.8 },
      { x: 17, z: -24, w: 6, d: 8, y: 1.8 }
    ],
    hazards: [],
    colliders: [
      /* Caserne. */
      { x: -22, z: -6, w: 16, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: -22, z: 10, w: 16, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: -30, z: 2, w: 1, d: 16, y0: 0, y1: 5, color: '#303741' },
      { x: -14, z: -2, w: 1, d: 8, y0: 0, y1: 5, color: '#303741' },
      { x: -14, z: 8.5, w: 1, d: 3, y0: 0, y1: 5, color: '#303741' },
      /* Raccourci caserne-fontaine, ouvert après le quartier. */
      { x: -10, z: 14, w: 1, d: 8, y0: 0, y1: 3, disabledByFlag: 'caserne', color: '#565c60' },
      /* Grande rue vers l'abattoir, ouverte après la barricade. */
      { x: 12, z: -4, w: 6, d: 1, y0: 0, y1: 2.5, disabledByFlag: 'barricadeBroken', color: '#58483a' },
      /* Abattoir. */
      { x: 0, z: -32, w: 20, d: 1, y0: 0, y1: 7, color: '#23232a' },
      { x: -10, z: -22, w: 1, d: 20, y0: 0, y1: 7, color: '#23232a' },
      { x: 10, z: -22, w: 1, d: 20, y0: 0, y1: 7, color: '#23232a' },
      { x: -5.5, z: -12, w: 9, d: 1, y0: 0, y1: 7, color: '#23232a' },
      { x: 5.5, z: -12, w: 9, d: 1, y0: 0, y1: 7, color: '#23232a' },
      { x: 0, z: -12, w: 2, d: 1, y0: 0, y1: 4, disabledByFlag: 'abattoirOpen', color: '#58483a' },
      /* Tables de l'abattoir : elles coupent la trajectoire du crochet. */
      { x: -4, z: -18, w: 3, d: 1.5, y0: 0, y1: 1, color: '#44382e' },
      { x: 4, z: -22, w: 3, d: 1.5, y0: 0, y1: 1, color: '#44382e' },
      { x: 0, z: -28, w: 3, d: 1.5, y0: 0, y1: 1, color: '#44382e' }
    ],
    tables: [
      { x: -4, z: -18, w: 3 }, { x: 4, z: -22, w: 3 }, { x: 0, z: -28, w: 3 }
    ],
    crocs: [
      { x: -6, z: -26 }, { x: 6, z: -26 }, { x: 0, z: -16 }
    ],
    props: [
      { kind: 'fountain', x: 0, z: 14, color: '#293039' },
      { kind: 'poster', x: -3, z: 10, color: '#afafb5' },
      { kind: 'poster', x: 3, z: 10, color: '#afafb5' },
      { kind: 'bell', id: 'cloche-1', x: -26, z: 6, flag: 'cloche1', color: '#886a58' },
      { kind: 'bell', id: 'cloche-2', x: -20, z: -2, flag: 'cloche2', color: '#886a58' },
      { kind: 'bell', id: 'cloche-3', x: -16, z: 6, flag: 'cloche3', color: '#886a58' },
      { kind: 'archive', x: -28, z: -4, color: '#646b6a' },
      { kind: 'barricade', x: 12, z: -4, flag: 'barricadeBroken', color: '#58483a' },
      { kind: 'rovan', x: 0, z: 6, color: '#d2d0d0' },
      { kind: 'croc', x: -6, z: -26, color: '#565c60' },
      { kind: 'croc', x: 6, z: -26, color: '#565c60' },
      { kind: 'croc', x: 0, z: -16, color: '#565c60' },
      { kind: 'fire', x: -7, z: -30, color: '#f07d28', phase: 2 },
      { kind: 'fire', x: 7, z: -30, color: '#f07d28', phase: 2 },
      { kind: 'fire', x: 0, z: -30, color: '#f07d28', phase: 2 },
      { kind: 'citerne', x: 14, z: -24, y: 1.8, color: '#646b6a' },
      { kind: 'pantin', x: 16, z: -26, y: 1.8, color: '#000000' },
      { kind: 'pantin', x: 18, z: -24, y: 1.8, color: '#000000' },
      { kind: 'pantin', x: 16, z: -22, y: 1.8, color: '#000000' }
    ],
    interactions: [
      { id: 'cloche-1', x: -26, z: 6, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche1' },
      { id: 'cloche-2', x: -20, z: -2, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche2' },
      { id: 'cloche-3', x: -16, z: 6, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche3' },
      { id: 'archives-caserne', x: -28, z: -4, radius: 2.6, label: 'Lire les archives de la caserne' },
      { id: 'rovan-parler', x: 0, z: 6, radius: 3.5, label: 'Écouter le capitaine Rovan', hiddenByFlag: 'rovanDone' },
      { id: 'abattoir-porte', x: 0, z: -10.4, radius: 2.8, label: 'Ouvrir la porte principale de l’abattoir', hiddenByFlag: 'abattoirOpen' },
      { id: 'citerne-rite', x: 14, z: -24, y: 1.8, radius: 2.8, label: 'Apporter le Nœud de chair à la citerne', requiresFlag: 'boucherDead', hiddenByFlag: 'rite' },
      { id: 'sortie-cite', x: 24, z: -34, radius: 3, label: 'Quitter la Cité-Noire', requiresFlag: 'rite' }
    ],
    enemySpawns: [
      { type: 'sentinelle', x: -24, z: 2, opts: { id: 'caserne-sentinelle-1' } },
      { type: 'sentinelle', x: -18, z: -2, opts: { id: 'caserne-sentinelle-2' } },
      { type: 'traqueur', x: -26, z: -2, opts: { id: 'caserne-traqueur-1' } },
      { type: 'traqueur', x: -16, z: 2, opts: { id: 'caserne-traqueur-2' } },
      { type: 'traqueur', x: 20, z: 4, opts: { id: 'marche-traqueur-1' } },
      { type: 'traqueur', x: 24, z: 0, opts: { id: 'marche-traqueur-2' } },
      { type: 'traqueur', x: 22, z: 6, opts: { id: 'marche-traqueur-3' } },
      { type: 'choriste', x: 26, z: 2, opts: { id: 'marche-choriste' } },
      { type: 'sentinelle', x: 20, z: -30, opts: { id: 'sentinelle-combo', aggro: 7 }, requiresFlag: 'rite' }
    ],
    bossSpawn: { type: 'boucher', x: 0, z: -24, aggro: 12, defeatedFlag: 'boucherDead' },
    breakables: [
      { id: 'barricade', x: 12, z: -4, hp: 60, radius: 1.4 }
    ],
    pantins: [
      { id: 'pantin-1', x: 16, z: -26, y: 1.8, requiresFlag: 'rite' },
      { id: 'pantin-2', x: 18, z: -24, y: 1.8, requiresFlag: 'rite' },
      { id: 'pantin-3', x: 16, z: -22, y: 1.8, requiresFlag: 'rite' }
    ],
    dialogues: {
      'ordre-royal': [
        { text: 'Ordre royal, archives de la caserne : « Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée. »' },
        { text: 'Le joueur pense que « l’autre » est le Boucher.' }
      ],
      'rovan': [
        { speaker: 'Capitaine Rovan', text: 'Arrête. Pose ton épée.' },
        { speaker: 'Joueur', text: 'Je cherche le Boucher.' },
        { speaker: 'Capitaine Rovan', text: 'Bien sûr. C’est ce que tu dis à chaque fois.' },
        { speaker: 'Joueur', text: 'Tu me connais ?' },
        { speaker: 'Capitaine Rovan', text: 'Je sais qui tu n’es pas.' },
        { speaker: 'Capitaine Rovan', text: 'Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.' },
        { speaker: 'Joueur', text: 'De qui parles-tu ?' },
        { speaker: 'Capitaine Rovan', text: 'Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.' }
      ],
      'rovan-branche': [
        { speaker: 'Joueur', text: 'Le roi m’envoie.' },
        { speaker: 'Capitaine Rovan', text: 'Alors il a choisi de te perdre aussi.' },
        { speaker: 'Capitaine Rovan', text: 'Cours au palais. Tu verras bien lequel de nous il attend.' }
      ],
      'rite-chair': [
        { text: 'Le Nœud de chair est apporté à la citerne rituelle. Il reste dans l’inventaire.' },
        { text: '« Que la chair se souvienne. »' },
        { text: 'Le Sang Noir se retire des fontaines et les habitants cessent de trembler. Le joueur croit que la ville est en train d’être sauvée.' },
        { text: 'Capacité débloquée : Combo de Sang. Trois coups de 18, 18 et 32 dégâts à 0,38 s d’intervalle. Le troisième projette l’ennemi de 2 mètres. Le dash interrompt la séquence après le deuxième coup.' }
      ],
      'sortie-cite': [
        { text: 'Les toits relient la cathédrale à la citerne. Le double saut ouvre le raccourci vers la sortie.' },
        { text: 'Nouvel objectif : entrer dans le Palais de Gallia.' }
      ]
    },
    dialogueChoices: {
      'rovan': [
        { label: '« Le roi m’envoie. »', dialogue: 'rovan-branche' },
        { label: 'Se taire', dialogue: null }
      ]
    },
    handlers: {
      'cloche-1': { use: function (g, events) { g.flags.cloche1 = true; subtitle(events, 'Cloche d’alarme désactivée.'); } },
      'cloche-2': { use: function (g, events) { g.flags.cloche2 = true; subtitle(events, 'Cloche d’alarme désactivée.'); } },
      'cloche-3': { use: function (g, events) { g.flags.cloche3 = true; subtitle(events, 'Cloche d’alarme désactivée.'); } },
      'archives-caserne': {
        use: function (g, events) { g.flags.ordreLu = true; dialogue(events, 'ordre-royal'); }
      },
      'rovan-parler': {
        available: function (g) { return S.rovanReady(g); },
        use: function (g, events) {
          g.rovan.met = true;
          g.rovan.fled = true;
          g.flags.rovanDone = true;
          S.completeObjective(g, 'rovan', events);
          S.setCheckpoint(g, { id: 'rovan', x: 0, y: 0, z: 8 });
          dialogue(events, 'rovan');
          subtitle(events, 'Rovan fuit vers le palais pour prévenir les autorités. Il ne peut pas être tué.');
        }
      },
      'abattoir-porte': {
        available: function (g) { return S.abattoirUnlocked(g) && !g.flags.abattoirOpen; },
        use: function (g, events) {
          g.flags.abattoirOpen = true;
          S.setCheckpoint(g, { id: 'abattoir', x: 0, y: 0, z: -8 });
          subtitle(events, 'La porte principale de l’abattoir s’ouvre.');
        }
      },
      'citerne-rite': {
        available: function (g) { return !!g.flags.boucherDead && !g.flags.rite; },
        use: function (g, events) {
          g.flags.rite = true;
          S.applyRite(g, 'noeud-de-chair', 'chair', 'combo', events);
          S.completeObjective(g, 'rite', events);
          S.setCheckpoint(g, { id: 'citerne', x: 14, y: 1.8, z: -24 });
          S.resetEncounters(g);
          dialogue(events, 'rite-chair');
        }
      },
      'sortie-cite': {
        available: function (g) { return !!g.flags.rite; },
        use: function (g, events) {
          S.completeObjective(g, 'entrer-palais', events);
          g.flags.mission4Complete = true;
          dialogue(events, 'sortie-cite');
        }
      }
    },
    rules: [
      function (g, events) {
        if (g.flags.cloche1 && g.flags.cloche2 && g.flags.cloche3 && !g.flags.caserne) {
          g.flags.caserne = true;
          S.completeObjective(g, 'caserne', events);
          S.setCheckpoint(g, { id: 'caserne', x: -18, y: 0, z: 8 });
          subtitle(events, 'Quartier terminé : le passage entre la caserne et la fontaine est ouvert.');
        }
      },
      function (g, events) {
        if (g.flags.barricadeBroken && !g.flags.marche) {
          g.flags.marche = true;
          S.completeObjective(g, 'marche', events);
          S.setCheckpoint(g, { id: 'marche', x: 18, y: 0, z: 8 });
          subtitle(events, 'Quartier terminé : la grande rue vers l’abattoir est ouverte.');
        }
      },
      function (g, events) {
        if (g.flags.boucherDead) S.completeObjective(g, 'boucher', events);
      },
      function (g, events) {
        if (S.rovanReady(g) && S.dist(g.player.x, g.player.z, 0, 6) < 4) {
          S.useInteraction(g, 'rovan-parler', events);
        }
      }
    ]
  };

  root.GalliaMission4World = world;
  if (typeof module !== 'undefined' && module.exports) module.exports = world;
})(typeof globalThis !== 'undefined' ? globalThis : this);
