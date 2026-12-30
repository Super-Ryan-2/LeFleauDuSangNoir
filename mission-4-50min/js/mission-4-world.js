/*
 * Mission 4 : La Cité-Noire, greybox canonique réversible.
 * Quatre quartiers en ordre libre, égouts optionnels, Rovan non tuable,
 * abattoir, Boucher, rite de la Chair, Combo et toits vers le palais.
 * Géométrie, statistiques non fixées et équilibrage = choix de travail.
 * Les variantes de Rovan et la page du Colosse sont des textes provisoires
 * de travail, sans valeur canonique, à faire valider. Palette existante seulement.
 */
(function (root) {
  'use strict';
  var S = root.GalliaSlice3 || (typeof require !== 'undefined' ? require('../../mission-3-45min/js/slice3-core.js') : null);

  function subtitle(events, text) { events.push({ type: 'subtitle', text: text }); }
  function dialogue(events, id) { events.push({ type: 'dialogue', id: id }); }

  function completeQuarter(g, events, id, checkpointId, message, journalId) {
    if (!S.completeObjective(g, id, events)) return false;
    S.setCheckpoint(g, { id: checkpointId }, events);
    if (journalId) S.addJournal(g, journalId, events);
    subtitle(events, message);
    return true;
  }

  function quarterAt(g) {
    var p = g.player;
    if (p.y < -0.5 || p.y > 6) return null;
    var zones = world.quarterZones || [];
    for (var i = 0; i < zones.length; i++) {
      if (S.insideRect(p.x, p.z, zones[i])) return zones[i].id;
    }
    return 'fontaine';
  }

  function rovanPosition(g) {
    if (g && g.rovan && typeof g.rovan.x === 'number') return g.rovan;
    return { x: 0, y: 0, z: 14 };
  }

  var ROVAN_BASE = [
    { speaker: 'Rovan', text: 'Arrête. Pose ton épée.' },
    { speaker: 'Joueur', text: 'Je cherche le Boucher.' },
    { speaker: 'Rovan', text: 'Bien sûr. C’est ce que tu dis à chaque fois.' },
    { speaker: 'Joueur', text: 'Tu me connais ?' },
    { speaker: 'Rovan', text: 'Je sais qui tu n’es pas.' },
    { speaker: 'Rovan', text: 'Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer.' },
    { speaker: 'Joueur', text: 'De qui parles-tu ?' },
    { speaker: 'Rovan', text: 'Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.' }
  ];

  var ROVAN_VARIANTS = {
    fontaine: 'Variante provisoire de quartier : Rovan vous attend près de la fontaine avant de vous interrompre.',
    caserne: 'Variante provisoire de quartier : Rovan remarque les cloches désactivées avant de vous interrompre.',
    aqueduc: 'Variante provisoire de quartier : Rovan regarde la vanne ouverte et la rivière franchie avant de vous interrompre.',
    marche: 'Variante provisoire de quartier : Rovan observe la barricade brisée avant de vous interrompre.',
    cathedrale: 'Variante provisoire de quartier : Rovan relève la clef à votre ceinture avant de vous interrompre.'
  };

  var world = {
    id: 'cite-slice3',
    mission: 4,
    title: 'Mission 4 · La Cité-Noire · Greybox à valider',
    bounds: { minX: -46, maxX: 46, minZ: -46, maxZ: 32 },
    defaultGroundY: 0,
    killY: -12,
    maxY: 12,
    spawn: { x: 0, y: 0, z: 26, yaw: 0 },
    startingCaps: {
      dash: true, run: true, doubleJump: true, counter: true, combo: false, attackSpeed: false,
      relics: ['coeur-de-cendre', 'poumon-de-cire', 'oeil-de-basalte'],
      rites: ['sang', 'souffle', 'regard']
    },
    requiredQuarters: 4,
    quarterIds: ['caserne', 'aqueduc', 'marche', 'cathedrale'],
    requiresAbattoirKey: true,
    requiresRovanForAbattoir: false,
    rovanAfterQuarters: 2,
    quarterZones: [
      { id: 'caserne', x: -28, z: 10, w: 28, d: 24 },
      { id: 'aqueduc', x: 28, z: 10, w: 28, d: 24 },
      { id: 'marche', x: 28, z: -18, w: 28, d: 32 },
      { id: 'cathedrale', x: -28, z: -18, w: 28, d: 32 }
    ],
    rovanPoints: {
      fontaine: { x: 0, y: 0, z: 14 },
      caserne: { x: -18, y: 0, z: 10 },
      aqueduc: { x: 28, y: 0, z: 14 },
      marche: { x: 28, y: 0, z: -14 },
      cathedrale: { x: -28, y: 0, z: -10 }
    },
    checkpoints: [
      { id: 'fontaine', x: 0, y: 0, z: 26 },
      { id: 'caserne', x: -18, y: 0, z: 10 },
      { id: 'aqueduc', x: 28, y: 0, z: 0 },
      { id: 'marche', x: 24, y: 0, z: -18 },
      { id: 'cathedrale', x: -28, y: 0, z: -26 },
      { id: 'rovan-fontaine', x: 0, y: 0, z: 14 },
      { id: 'rovan-caserne', x: -18, y: 0, z: 10 },
      { id: 'rovan-aqueduc', x: 28, y: 0, z: 14 },
      { id: 'rovan-marche', x: 28, y: 0, z: -14 },
      { id: 'rovan-cathedrale', x: -28, y: 0, z: -10 },
      { id: 'abattoir', x: 0, y: 0, z: -8 },
      { id: 'citerne', x: 17, y: 1.8, z: -30 }
    ],
    checkpointRequires: {
      caserne: 'caserne', aqueduc: 'aqueduc', marche: 'marche', cathedrale: 'cathedrale',
      'rovan-fontaine': 'rovanDone', 'rovan-caserne': 'rovanDone', 'rovan-aqueduc': 'rovanDone',
      'rovan-marche': 'rovanDone', 'rovan-cathedrale': 'rovanDone',
      abattoir: 'abattoirOpen', citerne: 'rite'
    },
    objectives: [
      { id: 'caserne', label: 'Désactiver les trois cloches d’alarme de la caserne' },
      { id: 'aqueduc', label: 'Ouvrir la vanne et traverser la rivière souterraine' },
      { id: 'marche', label: 'Briser la barricade du marché' },
      { id: 'cathedrale', label: 'Récupérer la clef de l’abattoir dans la cathédrale' },
      { id: 'rovan', label: 'Rencontrer le capitaine Rovan', required: false },
      { id: 'boucher', label: 'Affronter le Boucher de la Cité-Noire' },
      { id: 'rite', label: 'Apporter le Nœud de chair à la citerne rituelle' },
      { id: 'entrer-palais', label: 'Entrer dans le Palais de Gallia', requiresFlag: 'palaceObjective' }
    ],
    objectiveTargets: {
      caserne: { x: -28, z: 10 }, aqueduc: { x: 28, z: 4 }, marche: { x: 20, z: -18 },
      cathedrale: { x: -28, z: -30 }, rovan: { x: 0, z: 14 }, boucher: { x: 0, z: -25 },
      rite: { x: 17, z: -30 }, 'entrer-palais': { x: 34, z: -41 }
    },
    platforms: [
      /* Caserne : route secondaire sur les toits, jamais obligatoire. */
      { x: -38, z: 12, w: 3, d: 3, y: 0.9 },
      { x: -38, z: 8, w: 3, d: 3, y: 1.8 },
      { x: -34, z: 8, w: 3, d: 3, y: 2.7 },
      { x: -29, z: 8, w: 7, d: 3, y: 2.7 },
      /* Aqueduc : le pont n'existe que lorsque la vanne est ouverte. Hors du
       * pont, le lit drainé à −2 m reste traversable et ressort au double saut. */
      { x: 28, z: 4, w: 4, d: 4, y: 0, enabledByFlag: 'valveOpen', color: '#565c60' },
      /* Marché : toits secondaires à l'est, hors de la rampe des égouts. */
      { x: 26, z: -28, w: 3, d: 3, y: 0.9 },
      { x: 30, z: -28, w: 3, d: 3, y: 1.8 },
      { x: 34, z: -28, w: 3, d: 3, y: 2.7 },
      { x: 34, z: -24, w: 3, d: 3, y: 2.7 },
      /* Cathédrale vers citerne : la porte sud et la grille est ne s'ouvrent
       * qu'avec la clef. Cette route externe ne donne aucun accès à l'abattoir. */
      { x: -28, z: -30, w: 3, d: 3, y: 0.9 },
      { x: -28, z: -34, w: 3, d: 3, y: 1.8 },
      { x: -28, z: -38, w: 3, d: 3, y: 2.7 },
      { x: -28, z: -41, w: 3, d: 3, y: 3.6 },
      { x: -24, z: -41, w: 3, d: 3, y: 4.5 },
      { x: -18, z: -41, w: 4, d: 3, y: 4.5 },
      { x: -12, z: -41, w: 3, d: 3, y: 3.6 },
      { x: -6, z: -41, w: 3, d: 3, y: 2.7 },
      { x: 0, z: -41, w: 3, d: 3, y: 1.8 },
      { x: 6, z: -41, w: 3, d: 3, y: 1.8 },
      { x: 12, z: -41, w: 3, d: 3, y: 1.8 },
      { x: 17, z: -41, w: 4, d: 3, y: 1.8 },
      { x: 20, z: -37, w: 4, d: 4, y: 1.8 },
      { x: 20, z: -33, w: 4, d: 3, y: 1.8 },
      /* Sortie est après le Boucher, puis route du Combo vers le palais. */
      { x: 12, z: -30, w: 3, d: 3, y: 0.9 },
      { x: 17, z: -30, w: 7, d: 7, y: 1.8, color: '#383d46' },
      { x: 22, z: -30, w: 4, d: 4, y: 1.8 },
      { x: 24, z: -34, w: 3, d: 3, y: 2.7 },
      { x: 26, z: -38, w: 3, d: 3, y: 3.6 },
      { x: 30, z: -41, w: 4, d: 3, y: 3.6 },
      { x: 34, z: -41, w: 4, d: 3, y: 3.6 }
    ],
    groundZones: [
      { x: 28, z: 4, w: 28, d: 4, y: -2, suppressDefaultByFlag: 'valveOpen', color: '#23232a' },
      /* Égout reliant réellement l'aqueduc au marché, de 0 à −3 m. */
      { x: 38, z: -6, w: 4, d: 16, y: -3, y2: 0, rampAxis: 'z', suppressDefault: true, color: '#383d46' },
      { x: 32, z: -24, w: 20, d: 20, y: -3, color: '#23232a' }
    ],
    hazards: [
      { type: 'water', x: 28, z: 4, w: 28, d: 4, y: 0, minY: -2.5, disabledByFlag: 'valveOpen' }
    ],
    colliders: [
      /* Fontaine du hub, physique et marchable après un saut. */
      { x: 0, z: 18, w: 2, d: 2, y0: 0, y1: 1, walkable: true, skipRender: true, color: '#293039' },
      /* Caserne, entrée nord libre et raccourci est après les trois cloches. */
      { x: -36, z: 22, w: 12, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: -20, z: 22, w: 12, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: -28, z: -2, w: 28, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: -42, z: 10, w: 1, d: 24, y0: 0, y1: 5, color: '#303741' },
      { x: -14, z: 17, w: 1, d: 10, y0: 0, y1: 5, color: '#303741' },
      { x: -14, z: 3, w: 1, d: 10, y0: 0, y1: 5, color: '#303741' },
      { x: -14, z: 10, w: 1, d: 4, y0: 0, y1: 4, disabledByFlag: 'caserne', color: '#58483a' },
      /* Aqueduc, entrée nord libre et raccourci ouest après la traversée. */
      { x: 20, z: 22, w: 12, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 36, z: 22, w: 12, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: 17, w: 1, d: 10, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: 3, w: 1, d: 10, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: 10, w: 1, d: 4, y0: 0, y1: 4, disabledByFlag: 'riverCrossed', color: '#58483a' },
      { x: 42, z: 10, w: 1, d: 24, y0: 0, y1: 5, color: '#303741' },
      /* Mur partagé aqueduc/marché : porte de quartier et ouverture de l'égout. */
      { x: 20, z: -2, w: 12, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 33, z: -2, w: 6, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 41, z: -2, w: 2, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 28, z: -2, w: 4, d: 1, y0: 0, y1: 4, disabledByFlag: 'riverCrossed', color: '#58483a' },
      /* Marché, entrée est libre depuis la ruelle extérieure. */
      /* Le mur sud conserve son ouverture de toits après la clef, sans
       * supprimer toute la paroi du marché. */
      { x: 16, z: -34, w: 4, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 20, z: -34, w: 4, d: 1, y0: 0, y1: 5, disabledByFlag: 'cleAbattoir', color: '#58483a' },
      { x: 32, z: -34, w: 20, d: 1, y0: 0, y1: 5, color: '#303741' },
      { x: 42, z: -11, w: 1, d: 18, y0: 0, y1: 5, color: '#303741' },
      { x: 42, z: -29, w: 1, d: 10, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: -9, w: 1, d: 14, y0: 0, y1: 5, color: '#303741' },
      /* Ouverture est du marché après le Boucher pour rejoindre la citerne
       * par les toits ; les deux segments préservent le reste de la paroi. */
      { x: 14, z: -24, w: 1, d: 8, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: -30, w: 1, d: 4, y0: 0, y1: 5, disabledByFlag: 'boucherDead', color: '#58483a' },
      { x: 14, z: -33, w: 1, d: 2, y0: 0, y1: 5, color: '#303741' },
      { x: 14, z: -18, w: 1, d: 4, y0: 0, y1: 4, disabledByFlag: 'barricadeBroken', color: '#58483a' },
      /* Barricade intérieure : seule la partie est du marché est accessible
       * avant sa destruction ; la grande rue ouest s'ouvre ensuite. */
      { x: 20, z: -9, w: 1, d: 14, y0: 0, y1: 3, color: '#454c52' },
      { x: 20, z: -27, w: 1, d: 14, y0: 0, y1: 3, color: '#454c52' },
      { x: 20, z: -18, w: 1, d: 4, y0: 0, y1: 3, disabledByFlag: 'barricadeBroken', color: '#58483a' },
      /* Parois et rampe de l'égout entre aqueduc et marché. */
      { x: 36, z: -6, w: 0.5, d: 16, y0: -4, y1: 0.2, color: '#303741' },
      { x: 40, z: -6, w: 0.5, d: 16, y0: -4, y1: 0.2, color: '#303741' },
      { x: 29, z: -14, w: 14, d: 1, y0: -4, y1: -0.2, color: '#23232a' },
      { x: 41, z: -14, w: 2, d: 1, y0: -4, y1: -0.2, color: '#23232a' },
      { x: 22, z: -24, w: 1, d: 20, y0: -4, y1: -0.2, color: '#23232a' },
      { x: 42, z: -24, w: 1, d: 20, y0: -4, y1: -0.2, color: '#23232a' },
      { x: 32, z: -34, w: 20, d: 1, y0: -4, y1: -0.2, color: '#23232a' },
      /* Cathédrale, entrée ouest libre et porte sud des toits après la clef. */
      { x: -36, z: -2, w: 12, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -20, z: -2, w: 12, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -36, z: -34, w: 12, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -20, z: -34, w: 12, d: 1, y0: 0, y1: 6, color: '#303741' },
      { x: -28, z: -34, w: 4, d: 1, y0: 0, y1: 5, disabledByFlag: 'cleAbattoir', color: '#58483a' },
      { x: -28, z: -36, w: 4, d: 1, y0: 0, y1: 6, disabledByFlag: 'cleAbattoir', color: '#58483a' },
      { x: -42, z: -11, w: 1, d: 18, y0: 0, y1: 6, color: '#303741' },
      { x: -42, z: -29, w: 1, d: 10, y0: 0, y1: 6, color: '#303741' },
      { x: -14, z: -18, w: 1, d: 32, y0: 0, y1: 6, color: '#303741' },
      { x: -34, z: -14, w: 2, d: 5, y0: 0, y1: 3, color: '#454c52' },
      { x: -22, z: -14, w: 2, d: 5, y0: 0, y1: 3, color: '#454c52' },
      /* Grille est de la route de toits, également liée à la clef. */
      { x: 20, z: -37, w: 4, d: 1, y0: 0, y1: 6, disabledByFlag: 'cleAbattoir', color: '#58483a' },
      /* Abattoir central. La porte nord exige les quatre quartiers et la clef ;
       * l'issue est ne s'ouvre qu'après le Boucher. */
      { x: -5.5, z: -10, w: 9, d: 1, y0: 0, y1: 7, color: '#23232a' },
      { x: 5.5, z: -10, w: 9, d: 1, y0: 0, y1: 7, color: '#23232a' },
      { x: 0, z: -10, w: 2, d: 1, y0: 0, y1: 5, disabledByFlag: 'abattoirOpen', color: '#58483a' },
      { x: -10, z: -24, w: 1, d: 28, y0: 0, y1: 7, color: '#23232a' },
      { x: 10, z: -19, w: 1, d: 18, y0: 0, y1: 7, color: '#23232a' },
      { x: 10, z: -35, w: 1, d: 6, y0: 0, y1: 7, color: '#23232a' },
      { x: 10, z: -30, w: 1, d: 4, y0: 0, y1: 5, disabledByFlag: 'boucherDead', color: '#58483a' },
      { x: 0, z: -38, w: 20, d: 1, y0: 0, y1: 7, color: '#23232a' },
      /* Tables de protection, marchables et opposées aux crochets. */
      { x: -4, z: -18, w: 3, d: 1.5, y0: 0, y1: 1, walkable: true, surface: 'wood', color: '#44382e' },
      { x: 4, z: -22, w: 3, d: 1.5, y0: 0, y1: 1, walkable: true, surface: 'wood', color: '#44382e' },
      { x: 0, z: -32, w: 3, d: 1.5, y0: 0, y1: 1, walkable: true, surface: 'wood', color: '#44382e' }
    ],
    props: [
      { kind: 'fountain', x: 0, z: 18, color: '#000000' },
      { kind: 'inscription', x: -3, z: 12, color: '#afafb5' },
      { kind: 'archive', x: -38, z: 0, color: '#646b6a' },
      { kind: 'bell', id: 'cloche-1', x: -34, z: 16, flag: 'cloche1', color: '#886a58' },
      { kind: 'bell', id: 'cloche-2', x: -22, z: 16, flag: 'cloche2', color: '#886a58' },
      { kind: 'bell', id: 'cloche-3', x: -34, z: 2, flag: 'cloche3', color: '#886a58' },
      { kind: 'valve', x: 32, z: 14, color: '#886a58' },
      { kind: 'water', x: 28, z: 4, w: 28, d: 4, color: '#050811', disabledByFlag: 'valveOpen' },
      { kind: 'key', x: -28, z: -30, color: '#ffe0a0', disabledByFlag: 'cleAbattoir' },
      { kind: 'croc', id: 'croc-ouest', x: -6, z: -26, color: '#565c60' },
      { kind: 'croc', id: 'croc-est', x: 6, z: -26, color: '#565c60' },
      { kind: 'croc', id: 'croc-nord', x: 0, z: -16, color: '#565c60' },
      { kind: 'citerne', x: 17, z: -30, y: 1.8, color: '#646b6a' },
      { kind: 'pantin', x: 18, z: -32, y: 1.8, color: '#000000' },
      { kind: 'pantin', x: 20, z: -30, y: 1.8, color: '#000000' },
      { kind: 'pantin', x: 18, z: -28, y: 1.8, color: '#000000' },
      { kind: 'rovan', position: rovanPosition, requiresFlag: 'rovanAvailable', hiddenByFlag: 'rovanDone', color: '#d2d0d0' },
      { kind: 'inscription', x: 34, z: -28, y: -3, color: '#747875' },
      { kind: 'fiole', x: 38, z: -28, y: -3, color: '#ffe0a0', disabledByFlag: 'sewerFioleTaken' }
    ],
    interactions: [
      { id: 'cloche-1', x: -34, z: 16, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche1' },
      { id: 'cloche-2', x: -22, z: 16, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche2' },
      { id: 'cloche-3', x: -34, z: 2, radius: 2.4, label: 'Désactiver la cloche d’alarme', hiddenByFlag: 'cloche3' },
      { id: 'archives-caserne', x: -38, z: 0, radius: 2.6, label: 'Lire les archives de la caserne' },
      { id: 'affiche-porteur', x: -3, z: 12, radius: 2.5, label: 'Lire l’affiche « PORTEUR »' },
      { id: 'vanne-aqueduc', x: 32, z: 14, radius: 2.5, label: 'Ouvrir la vanne de la rivière', hiddenByFlag: 'valveOpen' },
      { id: 'cle-abattoir', x: -28, z: -30, radius: 2.6, label: 'Prendre la clef de l’abattoir', hiddenByFlag: 'cleAbattoir' },
      { id: 'rovan-parler', position: rovanPosition, radius: 3, label: 'Écouter le capitaine Rovan', requiresFlag: 'rovanAvailable', hiddenByFlag: 'rovanDone' },
      { id: 'abattoir-porte', x: 0, z: -8.4, radius: 3, label: 'Ouvrir la porte principale de l’abattoir', hiddenByFlag: 'abattoirOpen' },
      { id: 'citerne-rite', x: 17, z: -30, y: 1.8, radius: 2.8, label: 'Apporter le Nœud de chair à la citerne', requiresFlag: 'boucherDead', hiddenByFlag: 'rite' },
      { id: 'sortie-cite', x: 34, z: -41, y: 3.6, radius: 2.8, label: 'Quitter la Cité-Noire vers le palais', requiresFlag: 'rite', hiddenByFlag: 'mission4Complete' },
      { id: 'egout-fiole', x: 38, z: -28, y: -3, radius: 2.3, label: 'Recharger les fioles', hiddenByFlag: 'sewerFioleTaken' },
      { id: 'colosse-page', x: 34, z: -28, y: -3, radius: 2.5, label: 'Lire la page gardée par le Colosse' }
    ],
    enemySpawns: [
      { type: 'sentinelle', x: -24, z: 4, opts: { id: 'caserne-sentinelle-1' } },
      { type: 'sentinelle', x: -18, z: 16, opts: { id: 'caserne-sentinelle-2' } },
      { type: 'traqueur', x: -34, z: 6, opts: { id: 'caserne-traqueur-1' } },
      { type: 'traqueur', x: -24, z: -1, opts: { id: 'caserne-traqueur-2' } },
      { type: 'veine', x: 36, z: 12, opts: { id: 'aqueduc-veine-nord' } },
      { type: 'veine', x: 20, z: 0, opts: { id: 'aqueduc-veine-sud' } },
      { type: 'traqueur', x: 26, z: -10, opts: { id: 'marche-traqueur-1' } },
      { type: 'traqueur', x: 32, z: -14, opts: { id: 'marche-traqueur-2' } },
      { type: 'traqueur', x: 28, z: -24, opts: { id: 'marche-traqueur-3' } },
      { type: 'choriste', x: 34, z: -8, opts: { id: 'marche-choriste' } },
      /* Placeholder greybox : statistiques de Sentinelle de base, pas des
       * statistiques d'élite inventées. Aucun kill n'est requis pour la clef. */
      { type: 'sentinelle', x: -28, z: -18, opts: { id: 'cathedrale-sentinelle-elite', elitePlaceholder: true } },
      { type: 'choriste', x: -34, z: -24, opts: { id: 'cathedrale-choriste-1' } },
      { type: 'choriste', x: -22, z: -24, opts: { id: 'cathedrale-choriste-2' } },
      { type: 'colosse', x: 32, z: -24, y: -3, opts: { id: 'colosse-egouts' } },
      { type: 'sentinelle', x: 22, z: -30, y: 1.8, opts: { id: 'sentinelle-combo', aggro: 7 }, requiresFlag: 'rite' }
    ],
    bossSpawn: { type: 'boucher', x: 0, z: -25, aggro: 12, leash: 10, dormant: true, defeatedFlag: 'boucherDead' },
    breakables: [
      { id: 'barricade', x: 20, z: -18, w: 1, d: 4, hp: 60, radius: 1.4, color: '#58483a' }
    ],
    tables: [
      { x: -4, z: -18, w: 3 }, { x: 4, z: -22, w: 3 }, { x: 0, z: -32, w: 3 }
    ],
    crocs: [
      { id: 'croc-ouest', x: -6, z: -26 }, { id: 'croc-est', x: 6, z: -26 }, { id: 'croc-nord', x: 0, z: -16 }
    ],
    pantins: [
      { id: 'pantin-1', x: 18, z: -32, y: 1.8, requiresFlag: 'rite' },
      { id: 'pantin-2', x: 20, z: -30, y: 1.8, requiresFlag: 'rite' },
      { id: 'pantin-3', x: 18, z: -28, y: 1.8, requiresFlag: 'rite' }
    ],
    fireZones: [
      { id: 'feu-1', x: -6, z: -16, w: 2, d: 2, minPhase: 1, offset: 0 },
      { id: 'feu-2', x: 6, z: -18, w: 2, d: 2, minPhase: 1, offset: 0.8 },
      { id: 'feu-3', x: 0, z: -28, w: 2, d: 2, minPhase: 1, offset: 1.6 },
      { id: 'feu-4', x: -6, z: -34, w: 2, d: 2, minPhase: 2, offset: 0.4 },
      { id: 'feu-5', x: 6, z: -34, w: 2, d: 2, minPhase: 2, offset: 1.2 },
      { id: 'feu-6', x: 0, z: -20, w: 2, d: 2, minPhase: 2, offset: 2 }
    ],
    saveFlags: [
      'cloche1', 'cloche2', 'cloche3', 'valveOpen', 'riverCrossed', 'barricadeBroken',
      'cleAbattoir', 'abattoirOpen', 'boucherDead', 'riteChair', 'rovanDone', 'ordreLu',
      'posterRead', 'sewerFioleTaken', 'colossePageRead', 'palaceObjective', 'sortieCite', 'mission4Complete',
      'campaignImported'
    ],
    journal: {
      'ordre-royal': 'Archives de la caserne : « Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée. »',
      'affiche-porteur': 'Affiche de couvre-feu : une silhouette sombre sous le mot « PORTEUR ».',
      'caserne': 'Caserne : les trois cloches d’alarme sont désactivées. Le passage vers la fontaine est ouvert.',
      'vanne': 'Aqueduc : la vanne est ouverte. Le pont permet de traverser ; le lit drainé reste praticable.',
      'aqueduc': 'Aqueduc : la rivière souterraine est franchie. Les raccourcis vers la fontaine et le marché sont ouverts.',
      'marche': 'Marché : la barricade est brisée. La grande rue vers l’abattoir est ouverte.',
      'cle-abattoir': 'Cathédrale : la clef de la porte principale de l’abattoir est dans l’inventaire.',
      'rovan': 'Rovan a reconnu le Porteur sans le nommer. Il fuit vers le palais pour prévenir les autorités.',
      'boucher': 'Le Boucher de la Cité-Noire est vaincu. Le Nœud de chair reste dans l’inventaire.',
      'rite-chair': 'Rite de la Chair : « Que la chair se souvienne. » Le Nœud de chair reste dans l’inventaire.',
      'colosse-page': '[Texte provisoire] Page de lore du Colosse des égouts, à faire valider par Ryan.',
      'sortie-cite': 'Sortie de la Cité-Noire : la route vers le Palais de Gallia est ouverte.'
    },
    dialogues: {
      'ordre-royal': [
        { text: 'Ordre royal : « Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée. »' },
        { text: 'Le joueur pense que « l’autre » est le Boucher.' },
        { text: 'Nouvel objectif : entrer dans le Palais de Gallia.' }
      ],
      'affiche-porteur': [
        { text: 'Une silhouette sombre est représentée sous le mot « PORTEUR ».' },
        { text: 'Le joueur suppose que le dessin représente le Boucher, pas lui.' }
      ],
      'rovan': function (g) {
        var quarter = g && g.rovan && g.rovan.quarter ? g.rovan.quarter : 'fontaine';
        return [{ text: ROVAN_VARIANTS[quarter] || ROVAN_VARIANTS.fontaine, provisional: true }].concat(ROVAN_BASE);
      },
      'rovan-branche': [
        { speaker: 'Joueur', text: 'Le roi m’envoie' },
        { speaker: 'Rovan', text: 'Alors il a choisi de te perdre aussi.' },
        { speaker: 'Rovan', text: 'Cours au palais. Tu verras bien lequel de nous il attend.' }
      ],
      'rite-chair': [
        { text: 'Le Nœud de chair est apporté à la citerne rituelle. Il reste dans l’inventaire.' },
        { text: '« Que la chair se souvienne. »' },
        { text: 'Le Sang Noir se retire des fontaines et les habitants cessent de trembler. Le joueur croit que la ville est en train d’être sauvée.' },
        { text: 'Capacité débloquée : Combo de Sang. Trois attaques de 18, 18 et 32 dégâts à 0,38 s d’intervalle. Hors Combo, le cooldown est multiplié par 0,85 selon un choix de travail provisoire, à faire valider.', provisional: true }
      ],
      'sortie-cite': [
        { text: 'La route vers le Palais de Gallia est ouverte.' }
      ],
      'colosse-page': [
        { text: 'Texte provisoire de travail, sans valeur canonique, à faire valider : « La ville enterre ses noms, pas ses dettes. »', provisional: true },
        { text: 'Traduction de travail sans valeur canonique : cette page relie les disparus de la Cité-Noire au rituel royal.', provisional: true }
      ]
    },
    dialogueChoices: {
      'rovan': [
        { label: '« Le roi m’envoie »', dialogue: 'rovan-branche' },
        { label: 'Ne rien répondre', dialogue: null }
      ]
    },
    dialogueHandlers: {
      'rovan': function (g, events) {
        if (g.rovan.met) return;
        var quarter = g.rovan.quarter || 'fontaine';
        g.flags.rovanTalking = false;
        g.flags.rovanAvailable = false;
        g.rovan.available = false;
        g.rovan.met = true;
        g.rovan.fled = true;
        g.flags.rovanDone = true;
        S.completeObjective(g, 'rovan', events);
        S.setCheckpoint(g, { id: 'rovan-' + quarter }, events);
        S.addJournal(g, 'rovan', events);
        subtitle(events, 'Rovan fuit vers le palais pour prévenir les autorités. Il ne peut pas être tué.');
      }
    },
    handlers: {
      'cloche-1': { use: function (g, events) { g.flags.cloche1 = true; subtitle(events, 'Première cloche désactivée.'); } },
      'cloche-2': { use: function (g, events) { g.flags.cloche2 = true; subtitle(events, 'Deuxième cloche désactivée.'); } },
      'cloche-3': { use: function (g, events) { g.flags.cloche3 = true; subtitle(events, 'Troisième cloche désactivée.'); } },
      'archives-caserne': {
        dialogueSafe: true,
        use: function (g, events) {
          g.flags.ordreLu = true;
          g.flags.palaceObjective = true;
          S.addJournal(g, 'ordre-royal', events);
          dialogue(events, 'ordre-royal');
        }
      },
      'affiche-porteur': {
        dialogueSafe: true,
        use: function (g, events) {
          g.flags.posterRead = true;
          S.addJournal(g, 'affiche-porteur', events);
          dialogue(events, 'affiche-porteur');
        }
      },
      'vanne-aqueduc': {
        available: function (g) { return !g.flags.valveOpen; },
        use: function (g, events) {
          g.flags.valveOpen = true;
          S.addJournal(g, 'vanne', events);
          subtitle(events, 'La vanne s’ouvre : le pont est utilisable et la rivière se draine.');
        }
      },
      'cle-abattoir': {
        available: function (g) { return !g.flags.cleAbattoir; },
        use: function (g, events) {
          g.flags.cleAbattoir = true;
          completeQuarter(g, events, 'cathedrale', 'cathedrale', 'Clef récupérée : la porte des toits et la grille vers la citerne sont ouvertes.', 'cle-abattoir');
        }
      },
      'rovan-parler': {
        dialogueSafe: true,
        available: function (g) { return S.rovanReady(g) && g.rovan.available; },
        use: function (g, events) {
          /* Seul finishDialogue valide la rencontre, la fuite et le checkpoint. */
          g.flags.rovanTalking = true;
          dialogue(events, 'rovan');
        }
      },
      'abattoir-porte': {
        available: function (g) { return S.abattoirUnlocked(g) && !g.flags.abattoirOpen; },
        use: function (g, events) {
          g.flags.abattoirOpen = true;
          S.setCheckpoint(g, { id: 'abattoir' }, events);
          subtitle(events, 'La clef et les quatre objectifs ouvrent la porte principale de l’abattoir.');
        }
      },
      'citerne-rite': {
        dialogueSafe: true,
        available: function (g) { return !!g.flags.boucherDead && !S.objectiveDone(g, 'rite'); },
        use: function (g, events) {
          g.flags.riteChair = true;
          S.applyRite(g, 'noeud-de-chair', 'chair', 'combo', events);
          S.completeObjective(g, 'rite', events);
          S.setCheckpoint(g, { id: 'citerne' }, events);
          S.addJournal(g, 'rite-chair', events);
          dialogue(events, 'rite-chair');
        }
      },
      'sortie-cite': {
        dialogueSafe: true,
        available: function (g) { return S.objectiveDone(g, 'rite') && !g.flags.mission4Complete; },
        use: function (g, events) {
          g.flags.sortieCite = true;
          g.flags.palaceObjective = true;
          S.completeObjective(g, 'entrer-palais', events);
          g.flags.mission4Complete = true;
          S.addJournal(g, 'sortie-cite', events);
          if (!g.flags.ordreLu) dialogue(events, 'sortie-cite');
          events.push({ type: 'missionComplete', mission: 4 });
        }
      },
      'egout-fiole': {
        available: function (g) { return !g.flags.sewerFioleTaken && g.player.fioles < g.player.maxFioles; },
        use: function (g, events) {
          g.flags.sewerFioleTaken = true;
          g.player.fioles = g.player.maxFioles;
          subtitle(events, 'Fioles rechargées. Le Colosse ne conditionne ni ce réapprovisionnement ni la page.');
        }
      },
      'colosse-page': {
        dialogueSafe: true,
        use: function (g, events) {
          g.flags.colossePageRead = true;
          S.addJournal(g, 'colosse-page', events);
          dialogue(events, 'colosse-page');
        }
      }
    },
    rules: [
      function (g, events) {
        if (g.flags.cloche1 && g.flags.cloche2 && g.flags.cloche3 && !S.objectiveDone(g, 'caserne')) {
          completeQuarter(g, events, 'caserne', 'caserne', 'Quartier terminé : le passage entre la caserne et la fontaine est ouvert.', 'caserne');
        }
      },
      function (g, events) {
        var p = g.player;
        var southBank = S.insideRect(p.x, p.z, { x: 28, z: 0, w: 26, d: 2 });
        if (g.flags.valveOpen && southBank && p.y <= 0.2 && !g.flags.riverCrossed) {
          g.flags.riverCrossed = true;
          completeQuarter(g, events, 'aqueduc', 'aqueduc', 'Rivière franchie : les raccourcis vers la fontaine et le marché sont ouverts.', 'aqueduc');
        }
      },
      function (g, events) {
        if (g.flags.barricadeBroken && !S.objectiveDone(g, 'marche')) {
          completeQuarter(g, events, 'marche', 'marche', 'Quartier terminé : la grande rue vers l’abattoir est ouverte.', 'marche');
        }
      },
      function (g, events) {
        if (g.flags.boucherDead && S.completeObjective(g, 'boucher', events)) S.addJournal(g, 'boucher', events);
      },
      function (g, events) {
        var quarter = quarterAt(g);
        var ready = !!quarter && S.rovanReady(g);
        if (!ready) {
          g.rovan.available = false;
          g.flags.rovanAvailable = false;
          return;
        }
        var point = world.rovanPoints[quarter];
        var changed = !g.rovan.available || g.rovan.quarter !== quarter;
        g.rovan.x = point.x; g.rovan.y = point.y; g.rovan.z = point.z;
        g.rovan.quarter = quarter;
        g.rovan.available = true;
        g.flags.rovanAvailable = true;
        if (changed) events.push({ type: 'rovanAvailable', quarter: quarter });
      }
    ]
  };

  root.GalliaMission4World = world;
  if (typeof module !== 'undefined' && module.exports) module.exports = world;
})(typeof globalThis !== 'undefined' ? globalThis : this);
