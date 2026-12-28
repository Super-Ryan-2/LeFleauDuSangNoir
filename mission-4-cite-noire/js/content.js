/* Contenu spatial et narratif de la mission 4. Les dialogues canoniques sont verbatim. */
(function attachMission4Content(root, factory) {
  const core = typeof module === "object" && module.exports ? require("./core.js") : root.Mission4Core;
  const api = factory(core);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.Mission4Content = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Content(Core) {
  "use strict";

  const V = Core.vec;
  const CITY = Object.freeze({
    name: "La Cité-Noire",
    bounds: { minX: -50, maxX: 50, minZ: -58, maxZ: 50 },
    spawn: V(0, 0, 12),
    fountain: V(0, 0, 0),
    abattoir: { center: V(0, 0, -45), entrance: V(0, 0, -31), door: V(0, 0, -33), minX: -13, maxX: 13, minZ: -57, maxZ: -33, height: 9 },
    cistern: V(38, 6, 18),
    palaceExit: V(0, 9, 42)
  });

  const DISTRICTS = Object.freeze({
    caserne: {
      id: "caserne",
      name: "Caserne",
      center: V(-32, 0, -28),
      bounds: { minX: -48, maxX: -15, minZ: -49, maxZ: -11 },
      checkpoint: { id: "caserne-termine", position: V(-17, 0, -12), yaw: Math.PI * 0.5 },
      rovan: V(-17, 0, -19),
      objective: "Désactiver les trois cloches d’alarme",
      shortcut: "Passage caserne-fontaine"
    },
    aqueduc: {
      id: "aqueduc",
      name: "Aqueduc",
      center: V(32, 0, -28),
      bounds: { minX: 15, maxX: 49, minZ: -49, maxZ: -11 },
      checkpoint: { id: "aqueduc-termine", position: V(38, 0, -39), yaw: 0 },
      rovan: V(19, 0, -19),
      objective: "Ouvrir la vanne et traverser la rivière souterraine",
      shortcut: "Égout aqueduc-marché"
    },
    marche: {
      id: "marche",
      name: "Marché",
      center: V(-32, 0, 29),
      bounds: { minX: -48, maxX: -14, maxZ: 45, minZ: 13 },
      checkpoint: { id: "marche-termine", position: V(-17, 0, 18), yaw: -Math.PI * 0.5 },
      rovan: V(-18, 0, 19),
      objective: "Briser la barricade de la grande rue",
      shortcut: "Grande rue vers l’abattoir"
    },
    cathedrale: {
      id: "cathedrale",
      name: "Cathédrale",
      center: V(31, 0, 29),
      bounds: { minX: 14, maxX: 48, minZ: 13, maxZ: 45 },
      checkpoint: { id: "cathedrale-termine", position: V(30, 0, 38), yaw: Math.PI },
      rovan: V(18, 0, 18),
      objective: "Récupérer la clef de l’abattoir",
      shortcut: "Toits cathédrale-citerne"
    }
  });

  const CHECKPOINTS = Object.freeze({
    fontaine: { id: "fontaine", position: V(0, 0, 12), yaw: 0 },
    rovan: { id: "rovan", position: V(0, 0, 8), yaw: 0 },
    "entree-abattoir": { id: "entree-abattoir", position: V(0, 0, -31), yaw: 0 },
    "citerne-rituelle": { id: "citerne-rituelle", position: V(38, 6, 20), yaw: 0 },
    "toits-sortie": { id: "toits-sortie", position: V(0, 9, 20), yaw: Math.PI }
  });

  const ROVAN_CONTEXT = Object.freeze({
    caserne: "Caserne — sous les cloches",
    aqueduc: "Aqueduc — au-dessus de la rivière",
    marche: "Marché — derrière les étals",
    cathedrale: "Cathédrale — dans la nef"
  });

  const ROVAN_LINES = Object.freeze([
    { speaker: "Rovan", text: "Arrête. Pose ton épée." },
    { speaker: "Joueur", text: "Je cherche le Boucher." },
    { speaker: "Rovan", text: "Bien sûr. C’est ce que tu dis à chaque fois." },
    { speaker: "Joueur", text: "Tu me connais ?" },
    { speaker: "Rovan", text: "Je sais qui tu n’es pas." },
    { speaker: "Rovan", text: "Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer." }
  ]);

  const ROVAN_ENDINGS = Object.freeze({
    prove: Object.freeze([
      { speaker: "Joueur", text: "De qui parles-tu ?" },
      { speaker: "Rovan", text: "Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi." }
    ]),
    king: Object.freeze([
      { speaker: "Joueur", text: "Le roi m’envoie" },
      { speaker: "Rovan", text: "Alors il a choisi de te perdre aussi." },
      { speaker: "Rovan", text: "Cours au palais. Tu verras bien lequel de nous il attend." }
    ])
  });

  function getRovanDialogue(choice = "prove", district = "caserne") {
    const ending = choice === "king" ? ROVAN_ENDINGS.king : ROVAN_ENDINGS.prove;
    return {
      context: ROVAN_CONTEXT[district] || ROVAN_CONTEXT.caserne,
      choicePrompt: "Que réponds-tu ?",
      choices: [
        { id: "prove", text: "De qui parles-tu ?" },
        { id: "king", text: "Le roi m’envoie" }
      ],
      beforeChoice: ROVAN_LINES.map((line) => ({ ...line })),
      ending: ending.map((line) => ({ ...line }))
    };
  }

  const BELLS = Object.freeze([
    { id: "cloche-0", position: V(-43, 0, -40), label: "Désactiver la cloche de la tour ouest" },
    { id: "cloche-1", position: V(-27, 0, -43), label: "Désactiver la cloche du clocher" },
    { id: "cloche-2", position: V(-44, 0, -18), label: "Désactiver la cloche de la cour" }
  ]);

  const INTERACTION_POINTS = Object.freeze({
    valve: V(24, 0, -18),
    riverExit: V(38, 0, -38),
    royalOrder: V(-23, 0, -21),
    barricade: V(-17, 0, 13),
    key: V(31, 0, 38),
    abattoirDoor: V(0, 0, -33),
    relic: V(0, 0, -45),
    cistern: V(38, 6, 18),
    colosseLore: V(43, -3, 7),
    colosseRefill: V(45, -3, 7),
    palaceExit: V(0, 9, 42)
  });

  const ARENA = Object.freeze({
    center: V(0, 0, -45),
    bossSpawn: V(0, 0, -49),
    playerSpawn: V(0, 0, -36),
    bounds: { minX: -12, maxX: 12, minZ: -56, maxZ: -34 },
    tables: Object.freeze([
      { id: "table-0", minX: -8, maxX: -4, minZ: -47, maxZ: -44, minY: 0, maxY: 1.1 },
      { id: "table-1", minX: 4, maxX: 8, minZ: -47, maxZ: -44, minY: 0, maxY: 1.1 },
      { id: "table-2", minX: -8, maxX: -4, minZ: -40, maxZ: -37, minY: 0, maxY: 1.1 },
      { id: "table-3", minX: 4, maxX: 8, minZ: -40, maxZ: -37, minY: 0, maxY: 1.1 }
    ]),
    hooks: Object.freeze([
      { id: "croc-0", position: V(-9, 5.5, -49), ground: V(-9, 0, -49) },
      { id: "croc-1", position: V(9, 5.5, -49), ground: V(9, 0, -49) },
      { id: "croc-2", position: V(0, 5.5, -39), ground: V(0, 0, -39) }
    ]),
    fires: Object.freeze([
      V(-10, 0, -54), V(10, 0, -54), V(0, 0, -54),
      V(-10, 0, -35), V(10, 0, -35), V(0, 0, -35)
    ])
  });

  const ENEMY_SPAWNS = Object.freeze([
    { id: "caserne-sentinel-0", type: "sentinel", group: "caserne-cour", district: "caserne", position: V(-35, 0, -27) },
    { id: "caserne-sentinel-1", type: "sentinel", group: "caserne-cour", district: "caserne", position: V(-30, 0, -31) },
    { id: "caserne-traqueur-0", type: "traqueur", group: "caserne-cour", district: "caserne", position: V(-39, 0, -30) },
    { id: "caserne-traqueur-1", type: "traqueur", group: "caserne-cour", district: "caserne", position: V(-26, 0, -25) },
    { id: "caserne-sentinel-2", type: "sentinel", group: "caserne-clocher", district: "caserne", position: V(-27, 0, -40) },
    { id: "caserne-traqueur-2", type: "traqueur", group: "caserne-clocher", district: "caserne", position: V(-31, 0, -42) },
    { id: "caserne-traqueur-3", type: "traqueur", group: "caserne-clocher", district: "caserne", position: V(-23, 0, -38) },

    { id: "aqueduc-veine-0", type: "veine", group: "aqueduc-rive", district: "aqueduc", position: V(20, 2.5, -25), anchorY: 2.5 },
    { id: "aqueduc-veine-1", type: "veine", group: "aqueduc-rive", district: "aqueduc", position: V(29, 2.5, -29), anchorY: 2.5 },
    { id: "aqueduc-veine-2", type: "veine", group: "aqueduc-rive", district: "aqueduc", position: V(40, 2.5, -25), anchorY: 2.5 },
    { id: "aqueduc-veine-3", type: "veine", group: "aqueduc-haut", district: "aqueduc", position: V(26, 7.5, -43), anchorY: 7.5 },
    { id: "aqueduc-veine-4", type: "veine", group: "aqueduc-haut", district: "aqueduc", position: V(44, 7.5, -41), anchorY: 7.5 },

    { id: "marche-traqueur-0", type: "traqueur", group: "marche-meute", district: "marche", position: V(-38, 0, 25) },
    { id: "marche-traqueur-1", type: "traqueur", group: "marche-meute", district: "marche", position: V(-34, 0, 22) },
    { id: "marche-traqueur-2", type: "traqueur", group: "marche-meute", district: "marche", position: V(-29, 0, 25) },
    { id: "marche-traqueur-3", type: "traqueur", group: "marche-meute", district: "marche", position: V(-24, 0, 29) },
    { id: "marche-traqueur-4", type: "traqueur", group: "marche-meute", district: "marche", position: V(-35, 0, 34) },
    { id: "marche-choriste-0", type: "choriste", group: "marche-meute", district: "marche", position: V(-27, 0, 36) },

    { id: "cathedrale-elite", type: "sentinel", elite: true, group: "cathedrale-nef", district: "cathedrale", position: V(31, 0, 28) },
    { id: "cathedrale-choriste-0", type: "choriste", group: "cathedrale-nef", district: "cathedrale", position: V(23, 0, 33) },
    { id: "cathedrale-choriste-1", type: "choriste", group: "cathedrale-nef", district: "cathedrale", position: V(39, 0, 33) },
    { id: "cathedrale-veine-0", type: "veine", group: "cathedrale-toits", district: "cathedrale", position: V(25, 8.5, 26), anchorY: 8.5 },
    { id: "cathedrale-veine-1", type: "veine", group: "cathedrale-toits", district: "cathedrale", position: V(37, 8.5, 31), anchorY: 8.5 },

    { id: "egout-colosse", type: "colosse", optional: true, group: "egout-colosse", district: "egout", position: V(43, -3, 7) },
    { id: "egout-veine-0", type: "veine", optional: true, group: "egout-colosse", district: "egout", position: V(47, -0.5, 4), anchorY: -0.5 }
  ]);

  const DUMMIES = Object.freeze([
    { id: "pantin-0", position: V(30, 6, 18) },
    { id: "pantin-1", position: V(22, 6, 18) },
    { id: "pantin-2", position: V(14, 6, 18) }
  ]);

  const SURVIVORS = Object.freeze([
    V(-5, 0, 5), V(6, 0, 4), V(-18, 0, 7), V(18, 0, 7), V(-5, 0, -5), V(5, 0, -5)
  ]);

  // Les bâtiments pleins bloquent le déplacement. Les nefs et archives sont des pièces séparées.
  const BUILDINGS = Object.freeze([
    { id: "hub-house-0", district: "hub", x: -11, z: -12, w: 8, d: 8, h: 7, roof: "gable", tint: "plaster" },
    { id: "hub-house-1", district: "hub", x: 11, z: -12, w: 8, d: 8, h: 8, roof: "gable", tint: "brick" },
    { id: "hub-house-2", district: "hub", x: -11, z: 12, w: 8, d: 8, h: 6, roof: "gable", tint: "wood" },
    { id: "hub-house-3", district: "hub", x: 11, z: 12, w: 8, d: 8, h: 9, roof: "gable", tint: "plaster" },
    { id: "caserne-block-0", district: "caserne", x: -38, z: -35, w: 13, d: 8, h: 6, roof: "gable", tint: "stone" },
    { id: "caserne-block-1", district: "caserne", x: -19, z: -43, w: 7, d: 8, h: 8, roof: "flat", tint: "brick" },
    { id: "caserne-block-2", district: "caserne", x: -39, z: -14, w: 9, d: 5, h: 5, roof: "gable", tint: "plaster" },
    { id: "caserne-block-3", district: "caserne", x: -17, z: -27, w: 4, d: 9, h: 7, roof: "flat", tint: "stone" },
    { id: "aqueduc-house-0", district: "aqueduc", x: 18, z: -43, w: 6, d: 8, h: 7, roof: "gable", tint: "stone" },
    { id: "aqueduc-house-1", district: "aqueduc", x: 46, z: -36, w: 6, d: 10, h: 6, roof: "flat", tint: "brick" },
    { id: "aqueduc-house-2", district: "aqueduc", x: 45, z: -14, w: 7, d: 5, h: 5, roof: "gable", tint: "plaster" },
    { id: "aqueduc-house-3", district: "aqueduc", x: 18, z: -14, w: 5, d: 5, h: 8, roof: "flat", tint: "stone" },
    { id: "marche-house-0", district: "marche", x: -45, z: 40, w: 7, d: 8, h: 6, roof: "gable", tint: "wood" },
    { id: "marche-house-1", district: "marche", x: -34, z: 42, w: 9, d: 5, h: 7, roof: "gable", tint: "plaster" },
    { id: "marche-house-2", district: "marche", x: -20, z: 40, w: 8, d: 7, h: 5, roof: "flat", tint: "brick" },
    { id: "marche-house-3", district: "marche", x: -46, z: 17, w: 5, d: 6, h: 8, roof: "flat", tint: "stone" },
    { id: "marche-house-4", district: "marche", x: -22, z: 18, w: 5, d: 6, h: 6, roof: "gable", tint: "wood" },
    { id: "cathedrale-house-0", district: "cathedrale", x: 46, z: 41, w: 5, d: 8, h: 8, roof: "gable", tint: "stone" },
    { id: "cathedrale-house-1", district: "cathedrale", x: 18, z: 42, w: 6, d: 5, h: 6, roof: "flat", tint: "plaster" },
    { id: "cathedrale-house-2", district: "cathedrale", x: 46, z: 15, w: 5, d: 4, h: 5, roof: "gable", tint: "brick" },
    { id: "north-house-0", district: "abattoir", x: -18, z: -53, w: 8, d: 7, h: 7, roof: "gable", tint: "brick" },
    { id: "north-house-1", district: "abattoir", x: 18, z: -53, w: 8, d: 7, h: 8, roof: "flat", tint: "stone" },
    { id: "south-house-0", district: "sortie", x: -12, z: 46, w: 9, d: 6, h: 7, roof: "gable", tint: "plaster" },
    { id: "south-house-1", district: "sortie", x: 12, z: 46, w: 9, d: 6, h: 8, roof: "gable", tint: "wood" }
  ]);

  const ROOMS = Object.freeze([
    { id: "archives", district: "caserne", x: -23, z: -21, w: 8, d: 8, h: 4.5, door: "south", material: "wood" },
    { id: "cathedrale-nef", district: "cathedrale", x: 31, z: 31, w: 20, d: 22, h: 6, door: "south", material: "cathedral" }
  ]);

  const PLATFORMS = Object.freeze([
    { id: "caserne-toit-0", minX: -45, maxX: -31, minZ: -39, maxZ: -31, y: 6, material: "roof" },
    { id: "caserne-toit-passerelle", minX: -48, maxX: -45, minZ: -36, maxZ: -20, y: 6, material: "wood" },
    { id: "aqueduc-canal-haut", minX: 21, maxX: 45, minZ: -45, maxZ: -41, y: 5, material: "stone" },
    { id: "aqueduc-passerelle", minX: 42, maxX: 43, minZ: -41, maxZ: -18, y: 5, material: "stone" },
    { id: "aqueduc-passerelle-liaison", minX: 43, maxX: 45, minZ: -31, maxZ: -18, y: 5, material: "stone" },
    { id: "marche-toit-0", minX: -45, maxX: -36, minZ: 23, maxZ: 36, y: 4, material: "roof" },
    { id: "marche-toit-passerelle", minX: -36, maxX: -20, minZ: 25, maxZ: 27, y: 4, material: "wood" },
    { id: "cathedrale-toit", minX: 21, maxX: 41, minZ: 20, maxZ: 42, y: 6, material: "cathedralRoof" },
    { id: "citerne-toit", minX: 34, maxX: 42, minZ: 14, maxZ: 22, y: 6, material: "stone" },
    { id: "citerne-passerelle", minX: 30, maxX: 38, minZ: 17, maxZ: 19, y: 6, material: "wood" },
    { id: "pantin-toit-0", minX: 26, maxX: 34, minZ: 16, maxZ: 20, y: 6, material: "roof" },
    { id: "pantin-toit-1", minX: 18, maxX: 26, minZ: 16, maxZ: 20, y: 6, material: "roof" },
    { id: "pantin-toit-2", minX: 10, maxX: 18, minZ: 16, maxZ: 20, y: 6, material: "roof" },
    { id: "sortie-approche", minX: 2, maxX: 10, minZ: 16, maxZ: 20, y: 6, material: "wood" },
    { id: "sortie-double-saut", minX: -3, maxX: 1, minZ: 16, maxZ: 20, y: 9, material: "stone" },
    { id: "sortie-palais", minX: -3, maxX: 3, minZ: 18, maxZ: 45, y: 9, material: "stone" }
  ]);

  const RAMPS = Object.freeze([
    { id: "caserne-escalier", minX: -49, maxX: -45, minZ: -20, maxZ: -12, axis: "z", from: "max", low: 0, high: 6 },
    { id: "aqueduc-escalier", minX: 45, maxX: 49, minZ: -18, maxZ: -10, axis: "z", from: "max", low: 0, high: 5 },
    { id: "marche-escalier", minX: -47, maxX: -43, minZ: 15, maxZ: 23, axis: "z", from: "min", low: 0, high: 4 },
    { id: "cathedrale-escalier", minX: 41, maxX: 45, minZ: 14, maxZ: 22, axis: "z", from: "min", low: 0, high: 6 },
    { id: "egout-escalier-aqueduc", minX: 45, maxX: 49, minZ: -10, maxZ: -2, axis: "z", from: "min", low: -3, high: 0, sewer: true },
    { id: "egout-escalier-marche", minX: -47, maxX: -43, minZ: -2, maxZ: 6, axis: "z", from: "max", low: -3, high: 0, sewer: true }
  ]);

  const SEWER_RECTS = Object.freeze([
    { id: "egout-est", minX: 41, maxX: 49, minZ: -18, maxZ: 18, y: -3 },
    { id: "egout-sud", minX: -47, maxX: 49, minZ: 6, maxZ: 14, y: -3 },
    { id: "egout-marche", minX: -47, maxX: -41, minZ: 6, maxZ: 18, y: -3 }
  ]);

  const PROPS = Object.freeze([
    { id: "marche-etal-0", type: "stall", x: -39, z: 29, w: 4, d: 3, h: 2.5, color: "cloth" },
    { id: "marche-etal-1", type: "stall", x: -31, z: 29, w: 4, d: 3, h: 2.5, color: "cloth" },
    { id: "marche-etal-2", type: "stall", x: -23, z: 29, w: 4, d: 3, h: 2.5, color: "cloth" },
    { id: "marche-etal-3", type: "stall", x: -35, z: 36, w: 4, d: 3, h: 2.5, color: "wood" },
    { id: "caserne-ratelier-0", type: "weaponRack", x: -34, z: -20, w: 3, d: 1, h: 2, color: "metal" },
    { id: "caserne-ratelier-1", type: "weaponRack", x: -29, z: -20, w: 3, d: 1, h: 2, color: "metal" },
    { id: "hub-annonce-0", type: "poster", x: -4, z: 7, w: 0.2, d: 1.4, h: 1.8, color: "poster" },
    { id: "hub-annonce-1", type: "poster", x: 4, z: -7, w: 0.2, d: 1.4, h: 1.8, color: "poster" }
  ]);

  function roomWallSolids(room) {
    const thickness = 0.45;
    const minX = room.x - room.w / 2;
    const maxX = room.x + room.w / 2;
    const minZ = room.z - room.d / 2;
    const maxZ = room.z + room.d / 2;
    const doorWidth = room.id === "cathedrale-nef" ? 5 : 2.4;
    const walls = [
      { id: `${room.id}-mur-ouest`, minX: minX - thickness, maxX: minX, minZ, maxZ, minY: 0, maxY: room.h },
      { id: `${room.id}-mur-est`, minX: maxX, maxX: maxX + thickness, minZ, maxZ, minY: 0, maxY: room.h },
      { id: `${room.id}-mur-nord`, minX, maxX, minZ: minZ - thickness, maxZ: minZ, minY: 0, maxY: room.h }
    ];
    const leftWidth = (room.w - doorWidth) / 2;
    walls.push(
      { id: `${room.id}-facade-ouest`, minX, maxX: minX + leftWidth, minZ: maxZ, maxZ: maxZ + thickness, minY: 0, maxY: room.h },
      { id: `${room.id}-facade-est`, minX: maxX - leftWidth, maxX, minZ: maxZ, maxZ: maxZ + thickness, minY: 0, maxY: room.h }
    );
    return walls;
  }

  function getDetailSolids(state = null) {
    const solids = [
      { id: "vanne-aqueduc-socle", kind: "circle", x: 24, z: -18, radius: 0.45, minY: 0, maxY: 1.4 },
      { id: "ordre-royal-socle", kind: "circle", x: -23, z: -21, radius: 0.55, minY: 0, maxY: 1.05 },
      { id: "archives-etagere-ouest", minX: -27, maxX: -26.35, minZ: -24.5, maxZ: -22.5, minY: 0, maxY: 2.4 },
      { id: "archives-etagere-est", minX: -19.65, maxX: -19, minZ: -24.5, maxZ: -22.5, minY: 0, maxY: 2.4 },
      { id: "clef-autel", minX: 29.8, maxX: 32.2, minZ: 36.9, maxZ: 38.7, minY: 0, maxY: 1.1 },
      { id: "citerne-rituelle-socle", kind: "circle", x: 38, z: 18, radius: 1.1, minY: 6, maxY: 7.1 },
      { id: "sortie-colonne-ouest", kind: "circle", x: -2.35, z: 42, radius: 0.3, minY: 9, maxY: 12 },
      { id: "sortie-colonne-est", kind: "circle", x: 2.35, z: 42, radius: 0.3, minY: 9, maxY: 12 }
    ];
    BELLS.forEach((bell) => solids.push({ id: `${bell.id}-socle`, kind: "circle", x: bell.position.x, z: bell.position.z, radius: 0.5, minY: 0, maxY: 0.55 }));
    PROPS.filter((prop) => prop.type === "poster").forEach((prop) => solids.push({
      id: prop.id,
      minX: prop.x - prop.w / 2,
      maxX: prop.x + prop.w / 2,
      minZ: prop.z - prop.d / 2,
      maxZ: prop.z + prop.d / 2,
      minY: 0,
      maxY: prop.h
    }));
    if (state && state.boss.dead && !state.relicRecovered) {
      solids.push({ id: "noeud-de-chair-socle", kind: "circle", x: 0, z: -45, radius: 0.55, minY: 0, maxY: 1 });
    }
    if (state && state.colosseDefeated && !state.colosseLoreRead) {
      solids.push({ id: "page-colosse-socle", kind: "circle", x: 43, z: 7, radius: 0.35, minY: -3, maxY: -1.8 });
    }
    if (state && state.colosseDefeated && !state.colosseRefillUsed) {
      solids.push({ id: "fioles-colosse-socle", kind: "circle", x: 45, z: 7, radius: 0.45, minY: -3, maxY: -2 });
    }
    if (state && !state.shortcuts.includes("egout-aqueduc-marche")) {
      solids.push(
        { id: "raccourci-egout-aqueduc", minX: 45, maxX: 49, minZ: -2.4, maxZ: -1.8, minY: 0, maxY: 3 },
        { id: "raccourci-egout-marche", minX: -47, maxX: -43, minZ: -2.4, maxZ: -1.8, minY: 0, maxY: 3 }
      );
    }
    if (state && !state.shortcuts.includes("toits-cathedrale-citerne")) {
      solids.push({ id: "raccourci-toits-cathedrale", minX: 41, maxX: 45, minZ: 21.7, maxZ: 22.3, minY: 6, maxY: 9 });
    }
    if (state && !state.exitUnlocked) {
      solids.push({ id: "sortie-palais-verrou", minX: -2.05, maxX: 2.05, minZ: 41.75, maxZ: 42.25, minY: 9, maxY: 12 });
    }
    return solids;
  }

  function getSolids(state = null) {
    const solids = BUILDINGS.map((building) => ({
      id: building.id,
      minX: building.x - building.w / 2,
      maxX: building.x + building.w / 2,
      minZ: building.z - building.d / 2,
      maxZ: building.z + building.d / 2,
      minY: 0,
      maxY: building.h,
      kind: "building"
    }));
    ROOMS.forEach((room) => solids.push(...roomWallSolids(room)));
    ARENA.tables.forEach((table) => solids.push({ ...table, kind: "cover" }));
    PROPS.filter((prop) => prop.type === "stall" || prop.type === "weaponRack").forEach((prop) => {
      solids.push({ id: prop.id, minX: prop.x - prop.w / 2, maxX: prop.x + prop.w / 2, minZ: prop.z - prop.d / 2, maxZ: prop.z + prop.d / 2, minY: 0, maxY: prop.h, kind: "prop" });
    });
    solids.push(...getDetailSolids(state));
    solids.push(
      { id: "fontaine", kind: "circle", x: CITY.fountain.x, z: CITY.fountain.z, radius: 2.25, minY: -0.2, maxY: 1.15 },
      { id: "abattoir-mur-ouest", minX: -13.5, maxX: -13, minZ: -57, maxZ: -33, minY: 0, maxY: 9, kind: "wall" },
      { id: "abattoir-mur-est", minX: 13, maxX: 13.5, minZ: -57, maxZ: -33, minY: 0, maxY: 9, kind: "wall" },
      { id: "abattoir-mur-nord", minX: -13.5, maxX: 13.5, minZ: -57.5, maxZ: -57, minY: 0, maxY: 9, kind: "wall" },
      { id: "abattoir-facade-ouest", minX: -13.5, maxX: -2.5, minZ: -33.5, maxZ: -33, minY: 0, maxY: 9, kind: "wall" },
      { id: "abattoir-facade-est", minX: 2.5, maxX: 13.5, minZ: -33.5, maxZ: -33, minY: 0, maxY: 9, kind: "wall" }
    );
    if (state && !state.valveOpen) {
      solids.push({ id: "riviere-courant", minX: 16, maxX: 48, minZ: -30, maxZ: -26, minY: -2, maxY: 2.2, kind: "river", enabled: true });
    }
    if (state && !state.barricadeBroken) {
      solids.push({ id: "barricade", minX: -19, maxX: -15, minZ: 12.4, maxZ: 13.6, minY: 0, maxY: 2.2, kind: "barricade", enabled: true });
    }
    if (state && !state.shortcuts.includes("caserne-fontaine")) {
      solids.push({ id: "raccourci-caserne", minX: -19, maxX: -15, minZ: -11.3, maxZ: -10.7, minY: 0, maxY: 3, kind: "shortcut", enabled: true });
    }
    if (state && !state.boss.active && !state.boss.dead) {
      solids.push({ id: "porte-abattoir", minX: -2.5, maxX: 2.5, minZ: -33.6, maxZ: -33, minY: 0, maxY: 5, kind: "abattoirDoor", enabled: true });
    }
    return solids.filter((solid) => solid.enabled !== false);
  }

  function circleIntersectsBox(x, z, radius, box) {
    const nearestX = Core.clamp(x, box.minX, box.maxX);
    const nearestZ = Core.clamp(z, box.minZ, box.maxZ);
    return (x - nearestX) ** 2 + (z - nearestZ) ** 2 < radius ** 2;
  }

  function circleIntersectsSolid(x, z, radius, solid) {
    if (solid.kind === "circle") return Math.hypot(x - solid.x, z - solid.z) < radius + solid.radius;
    return circleIntersectsBox(x, z, radius, solid);
  }

  function resolveCircleSolid(result, solid, radius, oldX, oldZ) {
    const dx = result.x - solid.x;
    const dz = result.z - solid.z;
    const minimum = radius + solid.radius;
    const distance = Math.hypot(dx, dz);
    if (distance >= minimum) return false;
    if (distance > 0.000001) {
      result.x = solid.x + (dx / distance) * minimum;
      result.z = solid.z + (dz / distance) * minimum;
    } else {
      result.x = oldX;
      result.z = oldZ;
    }
    return true;
  }

  function moveWithCollisions(position, deltaX, deltaZ, radius, solids, height = 1.7) {
    const result = Core.copyVec(position);
    const distance = Math.hypot(deltaX, deltaZ);
    const steps = Math.max(1, Math.ceil(distance / 0.18));
    const stepX = deltaX / steps;
    const stepZ = deltaZ / steps;
    let collided = null;
    for (let step = 0; step < steps; step += 1) {
      const oldStepX = result.x;
      const oldStepZ = result.z;
      const oldX = result.x;
      result.x += stepX;
      for (const solid of solids) {
        if (solid.enabled === false || solid.maxY <= result.y + 0.45 || solid.minY >= result.y + height) continue;
        if (solid.kind === "circle") {
          if (resolveCircleSolid(result, solid, radius, oldStepX, oldStepZ)) collided = solid.id;
          continue;
        }
        if (!circleIntersectsBox(result.x, result.z, radius, solid)) continue;
        result.x = stepX > 0 ? Math.min(result.x, solid.minX - radius) : stepX < 0 ? Math.max(result.x, solid.maxX + radius) : oldX;
        collided = solid.id;
      }
      const oldZ = result.z;
      result.z += stepZ;
      for (const solid of solids) {
        if (solid.enabled === false || solid.maxY <= result.y + 0.45 || solid.minY >= result.y + height) continue;
        if (solid.kind === "circle") {
          if (resolveCircleSolid(result, solid, radius, oldStepX, oldStepZ)) collided = solid.id;
          continue;
        }
        if (!circleIntersectsBox(result.x, result.z, radius, solid)) continue;
        result.z = stepZ > 0 ? Math.min(result.z, solid.minZ - radius) : stepZ < 0 ? Math.max(result.z, solid.maxZ + radius) : oldZ;
        collided = solid.id;
      }
    }
    result.x = Core.clamp(result.x, CITY.bounds.minX + radius, CITY.bounds.maxX - radius);
    result.z = Core.clamp(result.z, CITY.bounds.minZ + radius, CITY.bounds.maxZ - radius);
    return { position: result, collided };
  }

  function rampHeight(ramp, x, z) {
    if (x < ramp.minX || x > ramp.maxX || z < ramp.minZ || z > ramp.maxZ) return null;
    const value = ramp.axis === "x" ? x : z;
    const minimum = ramp.axis === "x" ? ramp.minX : ramp.minZ;
    const maximum = ramp.axis === "x" ? ramp.maxX : ramp.maxZ;
    let ratio = (value - minimum) / Math.max(0.0001, maximum - minimum);
    if (ramp.from === "max") ratio = 1 - ratio;
    return ramp.low + (ramp.high - ramp.low) * Core.clamp(ratio, 0, 1);
  }

  function sampleGround(x, z, currentY = 0, state = null) {
    const inOpenRiver = Boolean(state && state.valveOpen && x >= 16 && x <= 48 && z >= -30 && z <= -26);
    const candidates = inOpenRiver ? [] : [{ y: 0, type: "street", id: "sol" }];
    SEWER_RECTS.forEach((rect) => {
      if (x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ) candidates.push({ y: rect.y, type: "sewer", id: rect.id });
    });
    PLATFORMS.forEach((platform) => {
      if (x >= platform.minX && x <= platform.maxX && z >= platform.minZ && z <= platform.maxZ) candidates.push({ y: platform.y, type: "roof", id: platform.id });
    });
    RAMPS.forEach((ramp) => {
      const y = rampHeight(ramp, x, z);
      if (y !== null) candidates.push({ y, type: ramp.sewer ? "sewer" : "ramp", id: ramp.id });
    });
    if (inOpenRiver) candidates.push({ y: -1.2, type: "riverbed", id: "riviere-ouverte" });
    const reachable = candidates.filter((candidate) => candidate.y <= currentY + 0.56).sort((a, b) => b.y - a.y);
    return reachable[0] || { y: -20, type: "void", id: "chute" };
  }

  function districtAt(position) {
    if (position.y < -1.5) return "egout";
    for (const district of Object.values(DISTRICTS)) {
      const b = district.bounds;
      if (position.x >= b.minX && position.x <= b.maxX && position.z >= b.minZ && position.z <= b.maxZ) return district.id;
    }
    if (position.x >= -13 && position.x <= 13 && position.z >= -57 && position.z <= -33) return "abattoir";
    return "fontaine";
  }

  function getInteractions(state, time = 0) {
    const list = [];
    BELLS.forEach((bell, index) => list.push({
      id: bell.id,
      type: "bell",
      index,
      district: "caserne",
      position: bell.position,
      radius: 2.5,
      label: bell.label,
      enabled: !state.bells[index] && !Core.hasDistrict(state, "caserne")
    }));
    list.push(
      { id: "vanne-aqueduc", type: "valve", district: "aqueduc", position: INTERACTION_POINTS.valve, radius: 2.6, label: "Ouvrir la vanne de la rivière", enabled: !state.valveOpen },
      { id: "ordre-royal", type: "royal-order", district: "caserne", position: INTERACTION_POINTS.royalOrder, radius: 2.4, label: "Lire l’ordre royal", enabled: !state.royalOrderRead },
      { id: "clef-abattoir", type: "key", district: "cathedrale", position: INTERACTION_POINTS.key, radius: 2.5, label: "Prendre la clef de l’abattoir", enabled: !state.hasKey },
      { id: "porte-abattoir", type: "abattoir-door", district: "abattoir", position: INTERACTION_POINTS.abattoirDoor, radius: 3, label: "Ouvrir la porte de l’abattoir", enabled: !state.boss.active && !state.boss.dead },
      { id: "noeud-de-chair", type: "relic", district: "abattoir", position: INTERACTION_POINTS.relic, radius: 3, label: "Récupérer le Nœud de chair", enabled: state.boss.dead && !state.relicRecovered },
      { id: "citerne-rituelle", type: "cistern", district: "cathedrale", position: INTERACTION_POINTS.cistern, radius: 3, label: "Accomplir le rite de la Chair", enabled: state.relicRecovered && !state.riteCompleted },
      { id: "page-colosse", type: "colosse-lore", district: "egout", position: INTERACTION_POINTS.colosseLore, radius: 2.4, label: "Lire la page gardée par le Colosse", enabled: state.colosseDefeated && !state.colosseLoreRead },
      { id: "fioles-colosse", type: "colosse-refill", district: "egout", position: INTERACTION_POINTS.colosseRefill, radius: 2.4, label: "Réapprovisionner les fioles", enabled: state.colosseDefeated && !state.colosseRefillUsed },
      { id: "sortie-palais", type: "exit", district: "sortie", position: INTERACTION_POINTS.palaceExit, radius: 3, label: "Quitter la Cité-Noire pour le Palais de Gallia", enabled: state.exitUnlocked && state.phase !== "complete" }
    );
    ARENA.hooks.forEach((hook, index) => list.push({
      id: hook.id,
      type: "arena-hook",
      index,
      district: "abattoir",
      position: hook.ground,
      radius: 2.5,
      label: "Abaisser le croc sur le Boucher",
      enabled: state.boss.active && state.boss.hooksLowered && state.boss.nodeUntil <= time
    }));
    return list;
  }

  function nearestInteraction(state, playerPosition, yaw, maxDistance = 3, time = 0) {
    const forward = Core.flatDirection(yaw);
    let best = null;
    let bestScore = Infinity;
    for (const interaction of getInteractions(state, time)) {
      if (!interaction.enabled) continue;
      const distance = Core.distance2D(playerPosition, interaction.position);
      const vertical = Math.abs((playerPosition.y + 1.2) - (interaction.position.y + 1.2));
      if (distance > Math.min(maxDistance, interaction.radius) || vertical > 2.4) continue;
      if (distance > 0.001) {
        const dot = ((interaction.position.x - playerPosition.x) * forward.x + (interaction.position.z - playerPosition.z) * forward.z) / distance;
        if (dot < 0.35) continue;
      }
      const score = distance - (interaction.type === "abattoir-door" ? 0.2 : 0);
      if (score < bestScore) {
        best = interaction;
        bestScore = score;
      }
    }
    return best;
  }

  function applyInteraction(state, interaction, time = 0, context = {}) {
    if (!interaction || !interaction.enabled) return { ok: false, reason: "interaction-disabled" };
    switch (interaction.type) {
      case "bell": {
        if (state.bells[interaction.index]) return { ok: false, reason: "bell-disabled" };
        state.bells[interaction.index] = true;
        const result = Core.completeObjective(state, "caserne", time, DISTRICTS.caserne.checkpoint);
        return { ok: true, type: "bell", index: interaction.index, bells: state.bells.slice(), objective: result };
      }
      case "valve":
        state.valveOpen = true;
        return { ok: true, type: "valve", riverLowered: true };
      case "royal-order":
        state.royalOrderRead = true;
        if (!state.lore.includes("ordre-royal")) state.lore.push("ordre-royal");
        return { ok: true, type: "dialogue", lines: [{ speaker: "Ordre royal", text: Core.ROYAL_ORDER }] };
      case "key": {
        state.hasKey = true;
        const result = Core.completeObjective(state, "cathedrale", time, DISTRICTS.cathedrale.checkpoint);
        return { ok: true, type: "key", objective: result };
      }
      case "abattoir-door": {
        const entry = Core.enterAbattoir(state, CHECKPOINTS["entree-abattoir"]);
        return { ok: entry.ok, type: "abattoir-door", reasons: entry.reasons || [], entry };
      }
      case "relic":
        return { ok: Core.recoverRelic(state).ok, type: "relic", relic: "Nœud de chair" };
      case "cistern": {
        const rite = Core.completeRite(state, Core.RITUAL_WORDS, CHECKPOINTS["citerne-rituelle"]);
        return { ok: rite.ok, type: "rite", words: Core.RITUAL_WORDS, reward: rite.reward, rite };
      }
      case "colosse-lore":
        state.colosseLoreRead = true;
        if (!state.lore.includes("page-colosse")) state.lore.push("page-colosse");
        return { ok: true, type: "dialogue", lines: [{ speaker: "Page ancienne", text: "L’un porte la lumière. L’autre porte le fléau." }] };
      case "colosse-refill":
        state.colosseRefillUsed = true;
        state.player.flasks = Core.PLAYER.flasks;
        state.player.hp = Core.PLAYER.maxHp;
        return { ok: true, type: "refill", hp: state.player.hp, flasks: state.player.flasks };
      case "arena-hook": {
        const hook = ARENA.hooks[interaction.index];
        const bossPosition = context.bossPosition || ARENA.bossSpawn;
        if (Core.distance2D(hook.ground, bossPosition) > 3.2) return { ok: false, reason: "boss-not-under-hook" };
        const result = Core.useArenaHook(state, time);
        return { ok: result.ok, type: "arena-hook", reason: result.reason, nodeUntil: result.nodeUntil };
      }
      case "exit":
        return { ok: Core.completeMission(state, time).ok, type: "complete", time };
      default:
        return { ok: false, reason: "unknown-interaction" };
    }
  }

  function updateTriggers(state, previousPosition, position, time = 0) {
    const events = [];
    if (!state.riverCrossed && state.valveOpen && position.y < 1.5 && Core.distance2D(position, INTERACTION_POINTS.riverExit) < 3.2) {
      state.riverCrossed = true;
      const objective = Core.completeObjective(state, "aqueduc", time, DISTRICTS.aqueduc.checkpoint);
      events.push({ type: "objective", district: "aqueduc", objective });
    }
    if (state.relicRecovered && !state.riteCompleted && position.y >= 5.4 && Core.distance2D(position, INTERACTION_POINTS.cistern) < 4) {
      events.push({ type: "zone", zone: "citerne" });
    }
    if (state.comboUnlocked && !state.exitUnlocked && position.y >= 8.5 && position.x >= -3 && position.x <= 1 && position.z >= 16 && position.z <= 20) {
      const exit = Core.unlockExit(state, CHECKPOINTS["toits-sortie"]);
      events.push({ type: "exit-unlocked", exit });
    }
    const district = districtAt(position);
    if (district !== districtAt(previousPosition)) events.push({ type: "district-changed", district, previous: districtAt(previousPosition) });
    return events;
  }

  function damageBarricade(state, amount, time = 0) {
    if (state.barricadeBroken || !finitePositive(amount)) return { ok: false, hp: state.barricadeHp };
    state.barricadeHp = Math.max(0, state.barricadeHp - amount);
    if (state.barricadeHp > 0) return { ok: true, broken: false, hp: state.barricadeHp };
    state.barricadeBroken = true;
    const objective = Core.completeObjective(state, "marche", time, DISTRICTS.marche.checkpoint);
    return { ok: true, broken: true, hp: 0, objective, time };
  }

  function finitePositive(value) {
    return Core.finite(value) && value > 0;
  }

  return {
    CITY,
    DISTRICTS,
    CHECKPOINTS,
    ROVAN_CONTEXT,
    ROVAN_LINES,
    ROVAN_ENDINGS,
    getRovanDialogue,
    BELLS,
    INTERACTION_POINTS,
    ARENA,
    ENEMY_SPAWNS,
    DUMMIES,
    SURVIVORS,
    BUILDINGS,
    ROOMS,
    PLATFORMS,
    RAMPS,
    SEWER_RECTS,
    PROPS,
    roomWallSolids,
    getDetailSolids,
    getSolids,
    circleIntersectsBox,
    moveWithCollisions,
    rampHeight,
    circleIntersectsSolid,
    sampleGround,
    districtAt,
    getInteractions,
    nearestInteraction,
    applyInteraction,
    updateTriggers,
    damageBarricade
  };
});
