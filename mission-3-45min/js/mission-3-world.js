/*
 * Mission 3 — Les Ruines Anciennes, slice 3 greybox jouable.
 * Deux approches sur les trois canoniques (galerie inondée, archive effondrée),
 * sanctuaire central, Gardien aux Deux Visages simplifié sans contre, rite du
 * Regard, puis tutoriel du contre parfait sur la Sentinelle de la sortie.
 * Géométrie procédurale provisoire à faire valider par Ryan. Aucune nouvelle
 * couleur : palette docs/da-manifest.json uniquement. Aucun kill requis.
 */
(function (root) {
  'use strict';
  var S = root.GalliaSlice3 || (typeof require !== 'undefined' ? require('./slice3-core.js') : null);

  function subtitle(events, text) { events.push({ type: 'subtitle', text: text }); }
  function dialogue(events, id) { events.push({ type: 'dialogue', id: id }); }

  var world = {
    id: 'ruines-slice3',
    mission: 3,
    title: 'Mission 3 · Les Ruines Anciennes · Slice 3 greybox',
    bounds: { minX: -32, maxX: 32, minZ: -36, maxZ: 30 },
    killY: -12,
    spawn: { x: 0, y: 0, z: 24, yaw: 0 },
    startingCaps: {
      dash: true, run: true, doubleJump: true, counter: false, combo: false,
      relics: ['coeur-de-cendre', 'poumon-de-cire'], rites: ['sang', 'souffle']
    },
    requiredApproaches: 2,
    approachIds: ['galerie', 'archive'],
    checkpoints: [
      { id: 'entree', x: 0, y: 0, z: 24 },
      { id: 'galerie', x: -26, y: 1.9, z: -8 },
      { id: 'archive', x: 24, y: 0, z: -2 },
      { id: 'sanctuaire', x: 0, y: 0, z: -6 },
      { id: 'sortie', x: 12, y: 0, z: -18 }
    ],
    objectives: [
      { id: 'galerie', label: 'Explorer la galerie inondée' },
      { id: 'archive', label: 'Explorer l’archive effondrée' },
      { id: 'gardien', label: 'Affronter le Gardien aux Deux Visages' },
      { id: 'rite', label: 'Accomplir le rite du Regard' },
      { id: 'tutoriel', label: 'Apprendre le contre parfait' },
      { id: 'inscription', label: 'Lire l’inscription ancienne' },
      { id: 'traverser-cite-noire', label: 'Traverser la Cité-Noire' }
    ],
    platforms: [
      { x: -13, z: 2, w: 3, d: 3, y: 0.4 },
      { x: -17, z: 0, w: 2.5, d: 2.5, y: 0.7 },
      { x: -20, z: -2, w: 2.5, d: 2.5, y: 1.9 },
      { x: -23, z: -5, w: 3, d: 3, y: 1.9 },
      { x: -26, z: -8, w: 4, d: 4, y: 1.9 },
      { x: 20, z: -26, w: 3, d: 3, y: 0.9 }
    ],
    hazards: [
      { type: 'water', x: -21, z: -2, w: 16, d: 18, y: 0 }
    ],
    colliders: [
      /* Sanctuaire : murs et porte sud, porte est ouverte après le rite. */
      { x: 0, z: -28, w: 22, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -11, z: -18, w: 1, d: 20, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -12.5, w: 1, d: 9, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -23.5, w: 1, d: 9, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -18, w: 1, d: 2, y0: 0, y1: 4, disabledByFlag: 'rite', color: '#58483a' },
      { x: -6, z: -8, w: 10, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: 6, z: -8, w: 10, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: 0, z: -8, w: 2, d: 1, y0: 0, y1: 4, disabledByFlag: 'sanctuaryOpen', color: '#58483a' },
      /* Piliers de l'arène. */
      { x: -5, z: -14, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: 5, z: -14, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: -5, z: -22, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: 5, z: -22, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      /* Archive effondrée : murs avec entrée à l'ouest. */
      { x: 22, z: -8, w: 16, d: 1, y0: 0, y1: 4, color: '#383d46' },
      { x: 22, z: 8, w: 16, d: 1, y0: 0, y1: 4, color: '#383d46' },
      { x: 30, z: 0, w: 1, d: 16, y0: 0, y1: 4, color: '#383d46' },
      { x: 14, z: -3, w: 1, d: 10, y0: 0, y1: 4, color: '#383d46' },
      { x: 14, z: 6.5, w: 1, d: 3, y0: 0, y1: 4, color: '#383d46' },
      /* Barrière de la Sentinelle de sortie, contournable par la droite. */
      { x: 22, z: -22, w: 8, d: 0.6, y0: 0, y1: 2, color: '#565c60' },
      /* Enclos de la sortie : accessible seulement par la porte est du sanctuaire,
       * elle-même ouverte après le rite. Évite le tutoriel du contre avant sa récompense. */
      { x: 22, z: -14, w: 16, d: 1, y0: 0, y1: 4, color: '#293039' },
      { x: 22, z: -32, w: 16, d: 1, y0: 0, y1: 4, color: '#293039' },
      { x: 30, z: -23, w: 1, d: 18, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -25.5, w: 1, d: 13, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -15.5, w: 1, d: 3, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -18, w: 1, d: 2, y0: 0, y1: 4, disabledByFlag: 'rite', color: '#58483a' }
    ],
    props: [
      { kind: 'sanctuary-ring', x: 0, z: -18, w: 20, d: 20, color: '#23232a' },
      { kind: 'water', x: -21, z: -2, w: 16, d: 18, color: '#050811' },
      { kind: 'fresco', x: -26, z: -8, y: 1.9, color: '#90827e' },
      { kind: 'fresco', x: 26, z: -6, color: '#90827e' },
      { kind: 'fresco', x: -6, z: -24, color: '#90827e' },
      { kind: 'lock', id: 'verrou-ouest', x: -11, z: -14, flag: 'galerie', color: '#d2d0d0' },
      { kind: 'lock', id: 'verrou-est', x: 11, z: -12, flag: 'archive', color: '#d2d0d0' },
      { kind: 'altar', x: 0, z: -24, color: '#646b6a' },
      { kind: 'inscription', x: 28, z: -30, color: '#747875' },
      { kind: 'fire', x: -8, z: -26, color: '#f07d28' },
      { kind: 'fire', x: 8, z: -26, color: '#f07d28' },
      { kind: 'statue', x: 0, z: 14, color: '#293039' }
    ],
    interactions: [
      { id: 'galerie-fresque', x: -26, z: -8, y: 1.9, radius: 2.6, label: 'Regarder la fresque' },
      { id: 'archive-fresque', x: 26, z: -6, radius: 2.6, label: 'Regarder la fresque' },
      { id: 'sanctuaire-fresque', x: -6, z: -24, radius: 2.4, label: 'Regarder la fresque' },
      { id: 'sanctuary-door', x: 0, z: -6.4, radius: 2.8, label: 'Ouvrir le sanctuaire', hiddenByFlag: 'sanctuaryOpen' },
      { id: 'autel-oeil', x: 0, z: -24, radius: 2.8, label: 'Placer l’Œil de basalte', requiresFlag: 'gardienDead', hiddenByFlag: 'rite' },
      { id: 'inscription-sortie', x: 28, z: -30, radius: 2.8, label: 'Lire l’inscription ancienne' }
    ],
    enemySpawns: [
      { type: 'sentinelle', x: 20, z: 2, opts: { id: 'archive-sentinelle-1' } },
      { type: 'sentinelle', x: 24, z: -2, opts: { id: 'archive-sentinelle-2' } },
      { type: 'choriste', x: 26, z: 4, opts: { id: 'archive-choriste' } },
      { type: 'sentinelle', x: 26, z: -26, opts: { id: 'sentinelle-tutoriel', tutorial: true, aggro: 6 } }
    ],
    bossSpawn: { type: 'gardien', x: 0, z: -18, aggro: 12, defeatedFlag: 'gardienDead' },
    breakables: [],
    pantins: [],
    tables: [],
    crocs: [],
    dialogues: {
      'fresque-galerie': [
        { text: 'Fresque : le champion royal reçoit une couronne de sang noir. Son visage a été gratté.' },
        { text: 'Inscription : « Le Porteur ne purifie pas. Il se souvient. »' },
        { speaker: 'Le champion', text: 'Je reviendrai avec plus qu’une épée.' }
      ],
      'fresque-archive': [
        { text: 'Vision dans l’archive effondrée.' },
        { speaker: 'Le roi', text: 'Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.' },
        { speaker: 'Le champion', text: 'Je n’abandonnerai pas mes hommes.' },
        { speaker: 'Lucian', text: 'Le roi a parlé. Rend ton épée.' },
        { speaker: 'Le champion', text: 'Alors souviens-toi de ce serment.' },
        { speaker: 'Le roi', text: 'Scelle-le. Que Gallia oublie son nom.' },
        { speaker: 'Lucian', text: 'Je le ferai. Mais je reviendrai.' },
        { text: 'Inscription : « Le Porteur ne purifie pas. Il se souvient. »' }
      ],
      'fresque-sanctuaire': [
        { speaker: 'Lucian', text: 'Pardonne-moi. Je crois encore pouvoir te sauver.' }
      ],
      'rite-regard': [
        { text: 'L’Œil de basalte est placé sur l’autel. Il reste dans l’inventaire.' },
        { text: '« Que le regard brise la chaîne. »' },
        { text: 'Les chaînes du sanctuaire se brisent. Le joueur croit avoir libéré les ruines de leur gardien.' },
        { text: 'Capacité débloquée : contre parfait. Clic droit au moment du coup pour dévier l’attaque, étourdir l’adversaire et ouvrir une contre-attaque de 40 dégâts.' }
      ],
      'tutoriel-contre': [
        { text: 'Une Sentinelle isolée attend derrière la barrière. Sa première attaque lente porte le signal blanc.' },
        { text: 'Clic droit au moment du coup : le contre parfait dévie l’attaque. Tant que le contre n’est pas réussi, ses coups ne font pas descendre votre vie sous 1 point.' }
      ],
      'counter-done': [
        { text: 'Contre parfait réussi. L’adversaire est étourdi : frappez pendant l’étourdissement pour une contre-attaque de 40 dégâts.' }
      ],
      'inscription-sortie': [
        { text: 'Inscription plus ancienne : « Ce que le Porteur récupère, Gallia le perd. »' },
        { text: 'Nouvel objectif : traverser la Cité-Noire.' }
      ]
    },
    handlers: {
      'galerie-fresque': {
        use: function (g, events) {
          g.flags.galerie = true;
          S.completeObjective(g, 'galerie', events);
          S.setCheckpoint(g, { id: 'galerie', x: -26, y: 1.9, z: -8 });
          dialogue(events, 'fresque-galerie');
        }
      },
      'archive-fresque': {
        use: function (g, events) {
          g.flags.archive = true;
          S.completeObjective(g, 'archive', events);
          S.setCheckpoint(g, { id: 'archive', x: 24, y: 0, z: -2 });
          dialogue(events, 'fresque-archive');
        }
      },
      'sanctuaire-fresque': {
        use: function (g, events) { dialogue(events, 'fresque-sanctuaire'); }
      },
      'sanctuary-door': {
        available: function (g) { return S.sanctuaryUnlocked(g) && !g.flags.sanctuaryOpen; },
        use: function (g, events) {
          g.flags.sanctuaryOpen = true;
          S.setCheckpoint(g, { id: 'sanctuaire', x: 0, y: 0, z: -6 });
          subtitle(events, 'Les verrous ouest et est cèdent. Le sanctuaire central s’ouvre.');
        }
      },
      'autel-oeil': {
        available: function (g) { return !!g.flags.gardienDead && !g.flags.rite; },
        use: function (g, events) {
          g.flags.rite = true;
          S.applyRite(g, 'oeil-de-basalte', 'regard', 'counter', events);
          S.completeObjective(g, 'rite', events);
          S.setCheckpoint(g, { id: 'sortie', x: 12, y: 0, z: -18 });
          dialogue(events, 'rite-regard');
        }
      },
      'inscription-sortie': {
        available: function (g) { return !!g.flags.counterTutorialDone; },
        use: function (g, events) {
          S.completeObjective(g, 'inscription', events);
          S.completeObjective(g, 'traverser-cite-noire', events);
          g.flags.mission3Complete = true;
          dialogue(events, 'inscription-sortie');
        }
      }
    },
    rules: [
      function (g, events) {
        if (g.flags.gardienDead) S.completeObjective(g, 'gardien', events);
      },
      function (g, events) {
        if (g.flags.counterTutorialDone) {
          if (S.completeObjective(g, 'tutoriel', events)) dialogue(events, 'counter-done');
        }
      },
      function (g, events) {
        var t = g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; })[0];
        if (t && !g.flags.tutorielIntro && t.state !== 'idle' && !t.dead) {
          g.flags.tutorielIntro = true;
          dialogue(events, 'tutoriel-contre');
        }
      }
    ]
  };

  root.GalliaMission3World = world;
  if (typeof module !== 'undefined' && module.exports) module.exports = world;
})(typeof globalThis !== 'undefined' ? globalThis : this);
