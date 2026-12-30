/*
 * Mission 3 : Les Ruines Anciennes, greybox canonique réversible.
 * Trois approches libres, catacombes optionnelles, sanctuaire, Gardien, rite,
 * tutoriel du contre et sortie. Géométrie et valeurs non canoniques = choix de
 * travail à valider. Aucun asset, aucune couleur et aucun dialogue canonique
 * nouveau. Les seuls textes provisoires sont marqués provisional: true.
 */
(function (root) {
  'use strict';
  var S = root.GalliaSlice3 || (typeof require !== 'undefined' ? require('./slice3-core.js') : null);

  function dialogue(events, id) { events.push({ type: 'dialogue', id: id }); }
  function subtitle(events, text) { events.push({ type: 'subtitle', text: text }); }

  function approach(g, events, id, checkpointId, dialogueId, journalId) {
    var first = S.completeObjective(g, id, events);
    if (first) S.setCheckpoint(g, { id: checkpointId }, events);
    S.addJournal(g, journalId, events);
    dialogue(events, dialogueId);
  }

  var world = {
    id: 'ruines-slice3',
    mission: 3,
    title: 'Mission 3 · Les Ruines Anciennes · Greybox à valider',
    bounds: { minX: -40, maxX: 40, minZ: -44, maxZ: 34 },
    defaultGroundY: 0,
    killY: -12,
    maxY: 12,
    spawn: { x: 0, y: 0, z: 28, yaw: 0 },
    startingCaps: {
      dash: true, run: true, doubleJump: true, counter: false, combo: false, attackSpeed: false,
      relics: ['coeur-de-cendre', 'poumon-de-cire'], rites: ['sang', 'souffle']
    },
    requiredApproaches: 3,
    approachIds: ['galerie', 'archive', 'chaussee'],
    checkpoints: [
      { id: 'entree', x: 0, y: 0, z: 28 },
      { id: 'galerie', x: -31, y: 1.9, z: -4 },
      { id: 'archive', x: 24, y: 0, z: 0 },
      { id: 'chaussee', x: -30, y: 0, z: -32 },
      { id: 'sanctuaire', x: 0, y: 0, z: -6 },
      { id: 'sortie', x: 12, y: 0, z: -18 }
    ],
    checkpointRequires: {
      galerie: 'galerie', archive: 'archive', chaussee: 'chaussee',
      sanctuaire: 'sanctuaryOpen', sortie: 'rite'
    },
    objectives: [
      { id: 'galerie', label: 'Explorer la galerie inondée' },
      { id: 'archive', label: 'Explorer l’archive effondrée' },
      { id: 'chaussee', label: 'Franchir la chaussée extérieure' },
      { id: 'catacombes', label: 'Explorer les catacombes optionnelles', required: false },
      { id: 'gardien', label: 'Affronter le Gardien aux Deux Visages' },
      { id: 'rite', label: 'Accomplir le rite du Regard' },
      { id: 'tutoriel', label: 'Apprendre le contre parfait' },
      { id: 'inscription', label: 'Lire l’inscription ancienne' },
      { id: 'traverser-cite-noire', label: 'Traverser la Cité-Noire' }
    ],
    objectiveTargets: {
      galerie: { x: -31, z: -4 }, archive: { x: 28, z: -6 }, chaussee: { x: -32, z: -34 },
      catacombes: { x: -22, z: -10 }, gardien: { x: 0, z: -18 }, rite: { x: 0, z: -24 },
      tutoriel: { x: 26, z: -26 }, inscription: { x: 28, z: -30 }, 'traverser-cite-noire': { x: 28, z: -30 }
    },
    platforms: [
      /* Galerie inondée : le passage de 0,4 m à 1,6 m exige le double saut. */
      { x: -15, z: 12, w: 4, d: 4, y: 0.4 },
      { x: -19, z: 8, w: 3, d: 3, y: 0.4 },
      { x: -23, z: 4, w: 3, d: 3, y: 1.6 },
      { x: -27, z: 0, w: 3, d: 3, y: 1.9 },
      { x: -31, z: -4, w: 5, d: 5, y: 1.9 },
      /* Plateformes du sanctuaire, accessibles avec le double saut. */
      { x: -7, z: -18, w: 3, d: 3, y: 1.2 },
      { x: 7, z: -18, w: 3, d: 3, y: 1.2 }
    ],
    groundZones: [
      /* Rampe et sol des catacombes à −3 m, sous la galerie. */
      { x: -18, z: 8, w: 4, d: 12, y: 0, y2: -3, rampAxis: 'z', rampReverse: true, suppressDefault: true, color: '#383d46' },
      { x: -24, z: -6, w: 16, d: 16, y: -3, color: '#23232a' }
    ],
    hazards: [
      /* L'entrée nord de la rampe et son couloir sont exclus de l'eau. */
      { type: 'water', x: -27.5, z: 4, w: 15, d: 26, y: 0, minY: -0.5 },
      { type: 'water', x: -14.5, z: 4, w: 3, d: 26, y: 0, minY: -0.5 },
      { type: 'water', x: -18, z: -3.5, w: 4, d: 11, y: 0, minY: -0.5 }
    ],
    colliders: [
      /* Sanctuaire central, porte sud et issue est après le rite. */
      { x: 0, z: -28, w: 22, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -11, z: -18, w: 1, d: 20, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -12.5, w: 1, d: 9, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -23.5, w: 1, d: 9, y0: 0, y1: 6, color: '#303741' },
      { x: 11, z: -18, w: 1, d: 2, y0: 0, y1: 4, disabledByFlag: 'rite', color: '#58483a' },
      { x: -6, z: -8, w: 10, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: 6, z: -8, w: 10, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: 0, z: -8, w: 2, d: 1, y0: 0, y1: 4, disabledByFlag: 'sanctuaryOpen', color: '#58483a' },
      { x: -5, z: -14, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: 5, z: -14, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: -5, z: -22, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      { x: 5, z: -22, w: 1.2, d: 1.2, y0: 0, y1: 5, color: '#454c52' },
      /* Archive effondrée, entrée ouest libre. */
      { x: 22, z: -8, w: 16, d: 1, y0: 0, y1: 4, color: '#383d46' },
      { x: 22, z: 8, w: 16, d: 1, y0: 0, y1: 4, color: '#383d46' },
      { x: 30, z: 0, w: 1, d: 16, y0: 0, y1: 4, color: '#383d46' },
      { x: 14, z: -3, w: 1, d: 10, y0: 0, y1: 4, color: '#383d46' },
      { x: 14, z: 6.5, w: 1, d: 3, y0: 0, y1: 4, color: '#383d46' },
      /* Enclos du tutoriel, accessible par l'issue est après le rite. */
      { x: 22, z: -14, w: 16, d: 1, y0: 0, y1: 4, color: '#293039' },
      { x: 22, z: -32, w: 16, d: 1, y0: 0, y1: 4, color: '#293039' },
      { x: 30, z: -23, w: 1, d: 18, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -25.5, w: 1, d: 13, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -15.5, w: 1, d: 3, y0: 0, y1: 4, color: '#293039' },
      { x: 14, z: -18, w: 1, d: 2, y0: 0, y1: 4, disabledByFlag: 'rite', color: '#58483a' },
      { x: 22, z: -22, w: 8, d: 0.6, y0: 0, y1: 2, color: '#565c60' },
      /* Catacombes : parois sous le niveau de surface, entrée par la rampe. */
      { x: -24, z: -14, w: 16, d: 1, y0: -4, y1: -0.2, color: '#23232a' },
      { x: -32, z: -6, w: 1, d: 16, y0: -4, y1: -0.2, color: '#23232a' },
      { x: -16, z: -6, w: 1, d: 16, y0: -4, y1: -0.2, color: '#23232a' },
      { x: -26, z: 2, w: 12, d: 1, y0: -4, y1: -0.2, color: '#23232a' },
      { x: -20, z: 8, w: 0.5, d: 12, y0: -4, y1: 0.2, color: '#303741' },
      { x: -16, z: 8, w: 0.5, d: 12, y0: -4, y1: 0.2, color: '#303741' },
      /* Ruines de la chaussée, sans fermer l'unique route. */
      { x: -18, z: -28, w: 3, d: 1, y0: 0, y1: 2.5, color: '#383d46' },
      { x: -28, z: -18, w: 3, d: 1, y0: 0, y1: 2.5, color: '#383d46' }
    ],
    props: [
      { kind: 'sanctuary-ring', x: 0, z: -18, w: 20, d: 20, color: '#23232a' },
      { kind: 'water', x: -27.5, z: 4, w: 15, d: 26, color: '#050811' },
      { kind: 'water', x: -14.5, z: 4, w: 3, d: 26, color: '#050811' },
      { kind: 'water', x: -18, z: -3.5, w: 4, d: 11, color: '#050811' },
      { kind: 'fresco', x: -31, z: -4, y: 1.9, color: '#90827e' },
      { kind: 'fresco', x: 28, z: -6, color: '#90827e' },
      { kind: 'fresco', x: -32, z: -34, color: '#90827e' },
      { kind: 'fresco', x: -6, z: -24, color: '#90827e' },
      { kind: 'lock', id: 'verrou-ouest', x: -11, z: -14, flag: 'galerie', color: '#d2d0d0' },
      { kind: 'lock', id: 'verrou-est', x: 11, z: -12, flag: 'archive', color: '#d2d0d0' },
      { kind: 'lock', id: 'verrou-nord', x: 0, z: -28, flag: 'chaussee', color: '#d2d0d0' },
      { kind: 'altar', x: 0, z: -24, color: '#646b6a' },
      { kind: 'inscription', x: 28, z: -30, color: '#747875' },
      { kind: 'inscription', x: -22, z: -10, y: -3, color: '#747875' },
      { kind: 'fiole', x: -28, z: -10, y: -3, color: '#ffe0a0', disabledByFlag: 'catacombFioleTaken' },
      { kind: 'fire', x: -8, z: -26, color: '#f07d28' },
      { kind: 'fire', x: 8, z: -26, color: '#f07d28' },
      { kind: 'statue', x: 0, z: 14, color: '#293039' }
    ],
    interactions: [
      { id: 'galerie-fresque', x: -31, z: -4, y: 1.9, radius: 2.6, label: 'Regarder la fresque de la galerie' },
      { id: 'archive-fresque', x: 28, z: -6, radius: 2.6, label: 'Regarder la vision de l’archive' },
      { id: 'chaussee-fresque', x: -32, z: -34, radius: 2.8, label: 'Regarder la fresque de la chaussée' },
      { id: 'sanctuaire-fresque', x: -6, z: -24, radius: 2.4, label: 'Écouter le souvenir du sanctuaire' },
      { id: 'catacombe-fiole', x: -28, z: -10, y: -3, radius: 2.2, label: 'Prendre la fiole temporaire', hiddenByFlag: 'catacombFioleTaken' },
      { id: 'catacombe-memoire', x: -22, z: -10, y: -3, radius: 2.4, label: 'Lire l’inscription sur la mémoire' },
      { id: 'sanctuary-door', x: 0, z: -6.4, radius: 2.8, label: 'Ouvrir le sanctuaire', hiddenByFlag: 'sanctuaryOpen' },
      { id: 'autel-oeil', x: 0, z: -24, radius: 2.8, label: 'Placer l’Œil de basalte', requiresFlag: 'gardienDead', hiddenByFlag: 'rite' },
      { id: 'inscription-sortie', x: 28, z: -30, radius: 2.8, label: 'Lire l’inscription ancienne', requiresFlag: 'counterTutorialDone', hiddenByFlag: 'mission3Complete' }
    ],
    enemySpawns: [
      { type: 'sentinelle', x: 20, z: 2, opts: { id: 'archive-sentinelle-1' } },
      { type: 'sentinelle', x: 24, z: -2, opts: { id: 'archive-sentinelle-2' } },
      { type: 'choriste', x: 26, z: 4, opts: { id: 'archive-choriste' } },
      { type: 'traqueur', x: -18, z: -16, opts: { id: 'chaussee-traqueur-1' } },
      { type: 'traqueur', x: -24, z: -24, opts: { id: 'chaussee-traqueur-2' } },
      { type: 'traqueur', x: -29, z: -29, opts: { id: 'chaussee-traqueur-3' } },
      { type: 'veine', x: -34, z: -32, opts: { id: 'chaussee-veine' } },
      { type: 'sentinelle', x: 26, z: -26, opts: { id: 'sentinelle-tutoriel', tutorial: true, aggro: 6 }, requiresFlag: 'rite' }
    ],
    bossSpawn: { type: 'gardien', x: 0, z: -18, aggro: 10, leash: 7, dormant: true, defeatedFlag: 'gardienDead' },
    breakables: [], pantins: [], tables: [], crocs: [], fireZones: [],
    saveFlags: [
      'sanctuaryOpen', 'gardienDead', 'riteRegard', 'counterTutorialDone', 'tutorielIntro',
      'mission3Complete', 'catacombFioleTaken', 'catacombMemoryRead'
    ],
    journal: {
      'fresque-galerie': 'Galerie inondée : le champion reçoit une couronne de sang noir. « Je reviendrai avec plus qu’une épée »',
      'fresque-archive': 'Archive effondrée : Lucian brise l’épée du champion sur l’ordre du roi.',
      'fresque-chaussee': 'Chaussée extérieure : le roi ferme les portes sur les soldats abandonnés.',
      'fresque-sanctuaire': 'Sanctuaire central : Lucian dit « Pardonne-moi. Je crois encore pouvoir te sauver. »',
      'catacombe-memoire': '[Texte provisoire] Inscription sur la mémoire du Porteur, à faire valider par Ryan.',
      'rite-regard': 'Rite du Regard : « Que le regard brise la chaîne. » L’Œil de basalte reste dans l’inventaire.',
      'inscription-sortie': 'Inscription ancienne : « Ce que le Porteur récupère, Gallia le perd. »'
    },
    dialogues: {
      'fresque-galerie': [
        { text: 'Le champion reçoit une couronne de sang noir.' },
        { speaker: 'Le champion', text: 'Je reviendrai avec plus qu’une épée' },
        { text: 'Le Porteur ne purifie pas. Il se souvient.' }
      ],
      'fresque-archive': [
        { text: 'Vision dans l’archive effondrée.' },
        { speaker: 'Le roi', text: 'Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne.' },
        { speaker: 'Le champion', text: 'Je n’abandonnerai pas mes hommes.' },
        { speaker: 'Lucian', text: 'Le roi a parlé. Rend ton épée.' },
        { speaker: 'Le champion', text: 'Alors souviens-toi de ce serment.' },
        { speaker: 'Le roi', text: 'Scelle-le. Que Gallia oublie son nom.' },
        { speaker: 'Lucian', text: 'Je le ferai. Mais je reviendrai.' },
        { text: '« Le Porteur ne purifie pas. Il se souvient. »' }
      ],
      'fresque-chaussee': [
        { speaker: 'Le roi', text: 'Fermez les portes. Qu’ils apprennent à mourir sans nous' },
        { text: '« Le Porteur ne purifie pas. Il se souvient. »' }
      ],
      'fresque-sanctuaire': [
        { speaker: 'Lucian', text: 'Pardonne-moi. Je crois encore pouvoir te sauver' }
      ],
      'catacombe-memoire': [
        { text: 'Texte provisoire de travail, sans valeur canonique, à faire valider : « Ce que le Porteur perd, le Sang Noir le garde. »', provisional: true },
        { text: 'Traduction de travail, sans valeur canonique : la mémoire retirée au Porteur reste prisonnière du fléau.', provisional: true }
      ],
      'rite-regard': [
        { text: 'L’Œil de basalte est placé sur l’autel. Il reste dans l’inventaire.' },
        { text: '« Que le regard brise la chaîne. »' },
        { text: 'Les chaînes du sanctuaire se brisent. Le joueur croit avoir libéré les ruines de leur gardien.' },
        { text: 'Capacité débloquée : contre parfait. Fenêtre de 0,18 s, étourdissement et contre-attaque de 40 dégâts.' }
      ],
      'tutoriel-contre': [
        { text: 'Une Sentinelle isolée attend derrière la barrière. Sa première attaque lente porte le signal blanc.' },
        { text: 'Au moment du coup, utilise le bouton de contre configuré (clic droit ou touche alternative) : le contre parfait dévie l’attaque. Tant que le contre n’est pas réussi, ses coups ne font pas descendre ta vie sous 1 point.' }
      ],
      'counter-done': [
        { text: 'Contre parfait réussi. L’adversaire est étourdi : frappez pendant l’étourdissement pour une contre-attaque de 40 dégâts.' }
      ],
      'inscription-sortie': [
        { text: 'Inscription plus ancienne : « Ce que le Porteur récupère, Gallia le perd. »' },
        { text: 'Nouvel objectif : traverser la Cité-Noire.' }
      ]
    },
    dialogueChoices: {}, dialogueHandlers: {},
    handlers: {
      'galerie-fresque': { dialogueSafe: true, use: function (g, events) { approach(g, events, 'galerie', 'galerie', 'fresque-galerie', 'fresque-galerie'); } },
      'archive-fresque': { dialogueSafe: true, use: function (g, events) { approach(g, events, 'archive', 'archive', 'fresque-archive', 'fresque-archive'); } },
      'chaussee-fresque': { dialogueSafe: true, use: function (g, events) { approach(g, events, 'chaussee', 'chaussee', 'fresque-chaussee', 'fresque-chaussee'); } },
      'sanctuaire-fresque': {
        dialogueSafe: true,
        use: function (g, events) { S.addJournal(g, 'fresque-sanctuaire', events); dialogue(events, 'fresque-sanctuaire'); }
      },
      'catacombe-fiole': {
        available: function (g) { return !g.flags.catacombFioleTaken; },
        use: function (g, events) {
          g.flags.catacombFioleTaken = true;
          g.player.fioles = Math.min(g.player.maxFioles + 1, g.player.fioles + 1);
          subtitle(events, 'Fiole temporaire ajoutée sans augmenter le maximum. Elle est perdue au prochain respawn.');
        }
      },
      'catacombe-memoire': {
        dialogueSafe: true,
        use: function (g, events) {
          g.flags.catacombMemoryRead = true;
          S.completeObjective(g, 'catacombes', events);
          S.addJournal(g, 'catacombe-memoire', events);
          dialogue(events, 'catacombe-memoire');
        }
      },
      'sanctuary-door': {
        available: function (g) { return S.sanctuaryUnlocked(g) && !g.flags.sanctuaryOpen; },
        use: function (g, events) {
          g.flags.sanctuaryOpen = true;
          S.setCheckpoint(g, { id: 'sanctuaire' }, events);
          subtitle(events, 'Les trois verrous cèdent. Le sanctuaire central s’ouvre.');
        }
      },
      'autel-oeil': {
        dialogueSafe: true,
        available: function (g) { return !!g.flags.gardienDead && !g.flags.rite; },
        use: function (g, events) {
          g.flags.riteRegard = true;
          S.applyRite(g, 'oeil-de-basalte', 'regard', 'counter', events);
          S.completeObjective(g, 'rite', events);
          S.setCheckpoint(g, { id: 'sortie' }, events);
          S.addJournal(g, 'rite-regard', events);
          dialogue(events, 'rite-regard');
        }
      },
      'inscription-sortie': {
        dialogueSafe: true,
        available: function (g) { return !!g.flags.counterTutorialDone && !g.flags.mission3Complete; },
        use: function (g, events) {
          S.completeObjective(g, 'inscription', events);
          S.completeObjective(g, 'traverser-cite-noire', events);
          S.addJournal(g, 'inscription-sortie', events);
          g.flags.mission3Complete = true;
          dialogue(events, 'inscription-sortie');
          events.push({ type: 'missionComplete', mission: 3 });
        }
      }
    },
    rules: [
      function (g, events) {
        if (g.flags.gardienDead) S.completeObjective(g, 'gardien', events);
      },
      function (g, events) {
        if (g.flags.counterTutorialDone && S.completeObjective(g, 'tutoriel', events)) dialogue(events, 'counter-done');
      },
      function (g, events) {
        var t = g.enemies.filter(function (e) { return e.id === 'sentinelle-tutoriel'; })[0];
        if (t && !t.dead && !g.flags.tutorielIntro && t.state !== 'idle') {
          g.flags.tutorielIntro = true;
          dialogue(events, 'tutoriel-contre');
        }
      }
    ]
  };

  root.GalliaMission3World = world;
  if (typeof module !== 'undefined' && module.exports) module.exports = world;
})(typeof globalThis !== 'undefined' ? globalThis : this);
