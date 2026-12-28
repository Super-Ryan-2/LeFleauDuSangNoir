/* Personnages, animations procédurales et feedback Three.js de la mission 4. */
(function attachMission4Entities(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const THREE = isNode ? require("../vendor/three.r128.min.js") : root.THREE;
  const core = isNode ? require("./core.js") : root.Mission4Core;
  const content = isNode ? require("./content.js") : root.Mission4Content;
  const combat = isNode ? require("./combat.js") : root.Mission4Combat;
  const da = isNode ? require("./da.js") : root.Mission4DA;
  const textures = isNode ? require("./textures.js") : root.Mission4Textures;
  const worldModule = isNode ? require("./world.js") : root.Mission4World;
  const api = factory(THREE, core, content, combat, da, textures, worldModule);
  if (isNode) module.exports = api;
  if (root) root.Mission4Entities = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4Entities(THREE, Core, Content, Combat, DA, Textures, WorldModule) {
  "use strict";

  const PALETTE = WorldModule.PALETTE;
  const GEOMETRY_ASSETS = Object.freeze([
    { key: "m4-geometry-porteur-premiere-personne", family: "surface", palette: "surface" },
    { key: "m4-geometry-sentinelle-traqueur", family: "surface", palette: "surface" },
    { key: "m4-geometry-choriste-veine-colosse", family: "surface", palette: "surface" },
    { key: "m4-geometry-rovan-boucher-pantins", family: "surface", palette: "surface" },
    { key: "m4-geometry-survivants-particules", family: "surface", palette: "surface" },
    { key: "m4-geometry-telegraphes-lanterne", family: "fire", palette: "fire" }
  ].map((asset) => Object.freeze({
    ...asset,
    sourceFile: "js/entities.js",
    source: "Géométries low-poly procédurales originales dans mission-4-cite-noire/js/entities.js",
    nativeResolution: "Aucun raster. Silhouettes en unités monde, pièces animées et textures natives déclarées séparément.",
    raster: null,
    status: "PROPOSITION DE PERSONNAGES M4 EN ATTENTE DE VALIDATION VISUELLE PAR RYAN",
    encoding: "Three.js r128, géométries partagées, animations déterministes, aucune ressource réseau"
  })));
  DA.declareGeometryAssets(GEOMETRY_ASSETS);

  const MODEL_SPECS = Object.freeze({
    sentinel: Object.freeze({ height: 1.95, radius: 0.45, deathLift: 0.58, infected: false }),
    traqueur: Object.freeze({ height: 1.55, radius: 0.32, deathLift: 0.42, infected: true }),
    choriste: Object.freeze({ height: 1.8, radius: 0.35, deathLift: 0.46, infected: true }),
    veine: Object.freeze({ height: 1.1, radius: 0.38, deathLift: 0.3, infected: true }),
    colosse: Object.freeze({ height: 2.85, radius: 0.75, deathLift: 0.92, infected: true }),
    rovan: Object.freeze({ height: 1.88, radius: 0.32, deathLift: 0.55, infected: false }),
    boucher: Object.freeze({ height: 2.7, radius: 0.8, deathLift: 0.86, infected: true }),
    survivor: Object.freeze({ height: 1.7, radius: 0.28, deathLift: 0.45, infected: false })
  });

  function ownMaterial(world, key, basic = false) {
    const source = basic ? world.materials.basic(key) : world.materials.get(key);
    const material = source.clone();
    material.name = `${source.name}-acteur`;
    return material;
  }

  function markDynamic(object) {
    object.userData.noBatch = true;
    object.traverse((child) => {
      child.userData.noBatch = true;
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;
      }
    });
    return object;
  }

  function limb(world, parent, id, x, y, z, length, width, material) {
    const pivot = world.geo.group(parent, id, x, y, z);
    world.geo.box(pivot, `${id}-mesh`, width, length, width, 0, -length / 2, 0, material);
    if (id.includes("jambe")) {
      const foot = world.geo.box(pivot, `${id}-pied`, width * 1.25, 0.12, width * 1.8, 0, -y + 0.06, -width * 0.35, material);
      pivot.userData.foot = foot;
    }
    return pivot;
  }

  function eyePair(world, parent, y, z, spacing = 0.11, size = 0.035) {
    const material = world.materials.basic("red");
    const eyes = [-1, 1].map((side, index) => world.geo.sphere(
      parent, `oeil-rouge-${index}`, size, side * spacing, y, z, material, 0.72
    ));
    return eyes;
  }

  function addStains(world, model, type, height) {
    if (!MODEL_SPECS[type] || !MODEL_SPECS[type].infected) return [];
    const material = world.materials.get("blackPuddle");
    return [0.74, 0.48, 0.24].map((threshold, index) => {
      const stain = world.geo.sphere(
        model, `sang-noir-stade-${index}`, 0.09 + index * 0.025,
        (index - 1) * 0.12, height * (0.42 + index * 0.1), -0.25 - index * 0.015,
        material, 0.35 + index * 0.15
      );
      stain.userData.threshold = threshold;
      stain.visible = false;
      return stain;
    });
  }

  function buildSentinel(view) {
    const { world, model, parts } = view;
    const armor = view.flashMaterial("metal");
    const dark = world.materials.get("metalDark");
    const cloth = world.materials.get("cloth");
    parts.leftLeg = limb(world, model, "sentinelle-jambe-gauche", -0.17, 0.88, 0, 0.78, 0.2, dark);
    parts.rightLeg = limb(world, model, "sentinelle-jambe-droite", 0.17, 0.88, 0, 0.78, 0.2, dark);
    world.geo.box(model, "sentinelle-torse", 0.68, 0.7, 0.38, 0, 1.25, 0, armor);
    world.geo.box(model, "sentinelle-tabard", 0.42, 0.72, 0.055, 0, 1.05, -0.215, cloth);
    world.geo.box(model, "sentinelle-ceinture", 0.72, 0.11, 0.42, 0, 0.91, 0, dark);
    parts.head = world.geo.group(model, "sentinelle-tete", 0, 1.72, 0);
    world.geo.sphere(parts.head, "sentinelle-casque", 0.25, 0, 0, 0, armor, 1.05);
    world.geo.box(parts.head, "sentinelle-visor", 0.42, 0.09, 0.08, 0, 0.02, -0.22, dark);
    world.geo.box(parts.head, "sentinelle-nasal", 0.055, 0.24, 0.06, 0, -0.07, -0.26, armor);
    world.geo.box(parts.head, "sentinelle-crest", 0.07, 0.18, 0.42, 0, 0.25, 0, cloth);
    parts.leftArm = limb(world, model, "sentinelle-bras-bouclier", -0.46, 1.5, 0, 0.68, 0.18, armor);
    parts.rightArm = limb(world, model, "sentinelle-bras-epée", 0.46, 1.5, 0, 0.68, 0.18, armor);
    parts.shield = world.geo.group(parts.leftArm, "sentinelle-bouclier", -0.08, -0.55, -0.18);
    world.geo.cylinder(parts.shield, "sentinelle-bouclier-bois", 0.43, 0.09, 0, 0, 0, world.materials.get("wood"), 8).rotation.x = Math.PI / 2;
    world.geo.torus(parts.shield, "sentinelle-bouclier-cercle", 0.34, 0.035, 0, 0, -0.06, dark);
    world.geo.box(parts.shield, "sentinelle-bouclier-armoirie", 0.1, 0.48, 0.035, 0, 0, -0.07, world.materials.get("metalLight"));
    parts.weapon = world.geo.group(parts.rightArm, "sentinelle-epée", 0, -0.62, 0);
    world.geo.box(parts.weapon, "sentinelle-lame", 0.075, 0.95, 0.035, 0, -0.35, 0, world.materials.get("metalLight"));
    world.geo.box(parts.weapon, "sentinelle-garde", 0.34, 0.06, 0.08, 0, 0.05, 0, dark);
  }

  function buildTraqueur(view) {
    const { world, model, parts } = view;
    const skin = view.flashMaterial("clothDark");
    const bone = world.materials.get("bone");
    const black = world.materials.get("blackPuddle");
    parts.leftLeg = limb(world, model, "traqueur-jambe-gauche", -0.16, 0.72, 0.06, 0.64, 0.16, skin);
    parts.rightLeg = limb(world, model, "traqueur-jambe-droite", 0.16, 0.72, 0.06, 0.64, 0.16, skin);
    parts.leftLeg.rotation.x = -0.28;
    parts.rightLeg.rotation.x = 0.28;
    parts.torso = world.geo.group(model, "traqueur-torse", 0, 1.02, -0.08);
    world.geo.box(parts.torso, "traqueur-cage", 0.52, 0.58, 0.3, 0, 0, 0, skin).rotation.x = -0.22;
    for (let index = 0; index < 4; index += 1) {
      world.geo.box(parts.torso, `traqueur-cote-${index}`, 0.58 - index * 0.05, 0.035, 0.34, 0, 0.18 - index * 0.12, -0.02, bone);
    }
    parts.head = world.geo.group(model, "traqueur-tete", 0, 1.42, -0.22);
    world.geo.sphere(parts.head, "traqueur-crane", 0.2, 0, 0, 0, skin, 0.85);
    world.geo.box(parts.head, "traqueur-machoire", 0.25, 0.11, 0.2, 0, -0.16, -0.07, bone);
    eyePair(world, parts.head, 0.035, -0.18, 0.075, 0.027);
    parts.leftArm = limb(world, model, "traqueur-bras-gauche", -0.36, 1.25, -0.08, 0.82, 0.13, skin);
    parts.rightArm = limb(world, model, "traqueur-bras-droit", 0.36, 1.25, -0.08, 0.82, 0.13, skin);
    [-1, 1].forEach((side) => {
      for (let claw = 0; claw < 3; claw += 1) {
        world.geo.beam(model, `traqueur-griffe-${side}-${claw}`,
          { x: side * 0.36 + (claw - 1) * 0.035, y: 0.48, z: -0.08 },
          { x: side * 0.36 + (claw - 1) * 0.05, y: 0.28, z: -0.28 }, 0.018, bone, 5);
      }
    });
    world.geo.beam(model, "traqueur-veine-dos", { x: 0, y: 0.72, z: 0.18 }, { x: 0.08, y: 1.42, z: 0.08 }, 0.045, black, 6);
  }

  function buildChoriste(view) {
    const { world, model, parts } = view;
    const cloth = view.flashMaterial("cloth");
    const dark = world.materials.get("clothDark");
    const bone = world.materials.get("bone");
    parts.leftLeg = limb(world, model, "choriste-jambe-gauche", -0.13, 0.82, 0, 0.74, 0.15, dark);
    parts.rightLeg = limb(world, model, "choriste-jambe-droite", 0.13, 0.82, 0, 0.74, 0.15, dark);
    world.geo.cylinder(model, "choriste-robe", 0.38, 1.05, 0, 0.92, 0, cloth, 7, 0.72);
    parts.torso = world.geo.group(model, "choriste-torse", 0, 1.28, 0);
    world.geo.box(parts.torso, "choriste-pectorale", 0.48, 0.52, 0.28, 0, 0, 0, dark);
    for (let index = 0; index < 3; index += 1) {
      world.geo.torus(parts.torso, `choriste-coorde-${index}`, 0.12 + index * 0.055, 0.018, 0, 0.03, -0.17, bone, Math.PI * 1.55);
    }
    parts.head = world.geo.group(model, "choriste-tete", 0, 1.67, 0);
    world.geo.sphere(parts.head, "choriste-cagoule", 0.27, 0, 0, 0.03, cloth, 1.12);
    world.geo.box(parts.head, "choriste-visage", 0.28, 0.32, 0.08, 0, -0.02, -0.22, bone);
    world.geo.box(parts.head, "choriste-bouche-noire", 0.12, 0.16, 0.025, 0, -0.11, -0.275, world.materials.get("blackPuddle"));
    eyePair(world, parts.head, 0.055, -0.275, 0.075, 0.025);
    parts.leftArm = limb(world, model, "choriste-bras-gauche", -0.34, 1.48, 0, 0.72, 0.13, cloth);
    parts.rightArm = limb(world, model, "choriste-bras-droit", 0.34, 1.48, 0, 0.72, 0.13, cloth);
    parts.leftArm.rotation.z = -0.35;
    parts.rightArm.rotation.z = 0.35;
  }

  function buildVeine(view) {
    const { world, model, parts } = view;
    const black = view.flashMaterial("blackPuddle");
    const red = world.materials.basic("darkRed");
    parts.head = world.geo.group(model, "veine-tete", 0, 0, 0);
    world.geo.sphere(parts.head, "veine-noeud", 0.28, 0, 0, 0, black, 0.72);
    world.geo.torus(parts.head, "veine-bouche", 0.17, 0.035, 0, -0.03, -0.2, red);
    eyePair(world, parts.head, 0.07, -0.23, 0.09, 0.03);
    parts.tendrils = [];
    for (let index = 0; index < 7; index += 1) {
      const angle = index / 7 * Math.PI * 2;
      const start = { x: Math.cos(angle) * 0.12, y: 0.08, z: Math.sin(angle) * 0.12 };
      const middle = { x: Math.cos(angle) * 0.42, y: 0.75 + index * 0.07, z: Math.sin(angle) * 0.42 };
      const end = { x: Math.cos(angle + 0.4) * 0.2, y: 1.65 + (index % 3) * 0.22, z: Math.sin(angle + 0.4) * 0.2 };
      const tendril = world.geo.group(model, `veine-tendril-${index}`);
      world.geo.beam(tendril, `veine-tendril-a-${index}`, start, middle, 0.045, black, 6);
      world.geo.beam(tendril, `veine-tendril-b-${index}`, middle, end, 0.026, black, 5);
      parts.tendrils.push(tendril);
    }
  }

  function buildColosse(view) {
    const { world, model, parts } = view;
    const flesh = view.flashMaterial("stoneDark");
    const black = world.materials.get("blackPuddle");
    const metal = world.materials.get("metalDark");
    parts.leftLeg = limb(world, model, "colosse-jambe-gauche", -0.38, 1.18, 0, 1.08, 0.38, flesh);
    parts.rightLeg = limb(world, model, "colosse-jambe-droite", 0.38, 1.18, 0, 1.08, 0.38, flesh);
    parts.torso = world.geo.group(model, "colosse-torse", 0, 1.75, 0);
    world.geo.sphere(parts.torso, "colosse-masse", 0.78, 0, 0, 0, flesh, 1.05);
    world.geo.box(parts.torso, "colosse-plaque", 1.15, 0.52, 0.28, 0, 0.18, -0.58, metal);
    for (let index = 0; index < 5; index += 1) {
      world.geo.beam(parts.torso, `colosse-veine-${index}`,
        { x: -0.5 + index * 0.25, y: -0.55, z: -0.62 },
        { x: -0.35 + index * 0.18, y: 0.62, z: -0.7 }, 0.035, black, 5);
    }
    parts.head = world.geo.group(model, "colosse-tete", 0, 2.55, -0.08);
    world.geo.sphere(parts.head, "colosse-crane", 0.32, 0, 0, 0, flesh, 0.8);
    world.geo.box(parts.head, "colosse-machoire", 0.48, 0.18, 0.3, 0, -0.22, -0.13, metal);
    eyePair(world, parts.head, 0.04, -0.29, 0.12, 0.04);
    parts.leftArm = limb(world, model, "colosse-bras-gauche", -0.82, 2.05, 0, 1.35, 0.32, flesh);
    parts.rightArm = limb(world, model, "colosse-bras-droit", 0.82, 2.05, 0, 1.35, 0.32, flesh);
    world.geo.sphere(parts.leftArm, "colosse-poing-gauche", 0.32, 0, -1.35, 0, metal, 0.85);
    world.geo.sphere(parts.rightArm, "colosse-poing-droit", 0.32, 0, -1.35, 0, metal, 0.85);
  }

  function buildRovan(view) {
    const { world, model, parts } = view;
    const armor = view.flashMaterial("metalLight");
    const cloth = world.materials.get("clothLight");
    const dark = world.materials.get("metalDark");
    parts.leftLeg = limb(world, model, "rovan-jambe-gauche", -0.16, 0.9, 0, 0.8, 0.19, dark);
    parts.rightLeg = limb(world, model, "rovan-jambe-droite", 0.16, 0.9, 0, 0.8, 0.19, dark);
    world.geo.box(model, "rovan-torse", 0.62, 0.68, 0.36, 0, 1.28, 0, armor);
    world.geo.box(model, "rovan-tabard-royal", 0.38, 0.82, 0.05, 0, 1.05, -0.21, cloth);
    world.geo.box(model, "rovan-croix-royale-v", 0.07, 0.5, 0.025, 0, 1.12, -0.245, world.materials.get("white"));
    world.geo.box(model, "rovan-croix-royale-h", 0.28, 0.07, 0.025, 0, 1.2, -0.245, world.materials.get("white"));
    parts.cape = world.geo.group(model, "rovan-cape", 0, 1.55, 0.2);
    world.geo.box(parts.cape, "rovan-cape-tissu", 0.68, 1.15, 0.045, 0, -0.52, 0.08, cloth).rotation.x = -0.12;
    parts.head = world.geo.group(model, "rovan-tete", 0, 1.76, 0);
    world.geo.sphere(parts.head, "rovan-visage", 0.2, 0, 0, 0, world.materials.get("skin"), 1.05);
    world.geo.sphere(parts.head, "rovan-casque", 0.23, 0, 0.09, 0.02, armor, 0.72);
    world.geo.box(parts.head, "rovan-barbe", 0.25, 0.18, 0.12, 0, -0.16, -0.13, world.materials.get("stoneDark"));
    parts.leftArm = limb(world, model, "rovan-bras-gauche", -0.4, 1.52, 0, 0.68, 0.17, armor);
    parts.rightArm = limb(world, model, "rovan-bras-droit", 0.4, 1.52, 0, 0.68, 0.17, armor);
    world.geo.box(model, "rovan-epée-fourreau", 0.07, 0.95, 0.06, -0.38, 0.75, 0.12, dark).rotation.z = -0.18;
  }

  function buildBoucher(view) {
    const { world, model, parts } = view;
    const skin = view.flashMaterial("skin");
    const apron = world.materials.get("clothDark");
    const metal = world.materials.get("metalDark");
    parts.leftLeg = limb(world, model, "boucher-jambe-gauche", -0.3, 1.12, 0, 1.02, 0.32, skin);
    parts.rightLeg = limb(world, model, "boucher-jambe-droite", 0.3, 1.12, 0, 1.02, 0.32, skin);
    parts.torso = world.geo.group(model, "boucher-torse", 0, 1.72, 0);
    world.geo.sphere(parts.torso, "boucher-masse", 0.72, 0, 0, 0, skin, 1.12);
    world.geo.box(parts.torso, "boucher-tablier", 0.92, 1.25, 0.08, 0, -0.32, -0.58, apron);
    for (let index = 0; index < 4; index += 1) {
      world.geo.box(parts.torso, `boucher-tablier-sangle-${index}`, 0.07, 0.8, 0.035, -0.3 + index * 0.2, -0.28, -0.635, world.materials.get("woodDark"));
    }
    parts.node = world.geo.group(parts.torso, "boucher-noeud-de-chair", 0, 0.18, -0.7);
    world.geo.sphere(parts.node, "boucher-noeud-chair-visible", 0.24, 0, 0, 0, world.materials.get("fleshNode"), 1.15);
    world.geo.torus(parts.node, "boucher-noeud-veines", 0.29, 0.035, 0, 0, 0, world.materials.get("blackPuddle"));
    parts.head = world.geo.group(model, "boucher-tete", 0, 2.48, -0.05);
    world.geo.sphere(parts.head, "boucher-crane", 0.3, 0, 0, 0, skin, 0.9);
    world.geo.box(parts.head, "boucher-masque", 0.5, 0.28, 0.16, 0, -0.08, -0.24, metal);
    for (let index = 0; index < 4; index += 1) world.geo.box(parts.head, `boucher-masque-event-${index}`, 0.055, 0.12, 0.025, -0.15 + index * 0.1, -0.08, -0.335, world.materials.get("blackPuddle"));
    eyePair(world, parts.head, 0.09, -0.27, 0.11, 0.032);
    parts.leftArm = limb(world, model, "boucher-bras-chaine", -0.78, 2.05, 0, 1.25, 0.3, skin);
    parts.rightArm = limb(world, model, "boucher-bras-hachoir", 0.78, 2.05, 0, 1.25, 0.3, skin);
    parts.cleaver = world.geo.group(parts.rightArm, "boucher-hachoir", 0, -1.18, 0);
    world.geo.box(parts.cleaver, "boucher-hachoir-manche", 0.1, 1.25, 0.1, 0, -0.35, 0, world.materials.get("woodDark"));
    world.geo.box(parts.cleaver, "boucher-hachoir-lame", 0.72, 0.85, 0.12, 0.26, -0.92, 0, world.materials.get("metalLight"));
    world.geo.box(parts.cleaver, "boucher-hachoir-tranche", 0.08, 0.88, 0.14, 0.64, -0.92, 0, world.materials.get("white"));
    parts.chains = [];
    [-1, 1].forEach((side) => {
      const chain = world.geo.group(model, `boucher-chaine-${side}`);
      for (let index = 0; index < 9; index += 1) {
        const link = world.geo.torus(chain, `boucher-maillon-${side}-${index}`, 0.11, 0.025,
          side * (0.72 + index * 0.09), 1.35 - index * 0.17, -0.12 + Math.sin(index * 0.8) * 0.12,
          metal);
        link.rotation.y = index % 2 ? Math.PI / 2 : 0;
      }
      parts.chains.push(chain);
    });
  }

  function buildSurvivor(view, index) {
    const { world, model, parts } = view;
    const cloth = view.flashMaterial(index % 2 ? "cloth" : "woodLight");
    const dark = world.materials.get("clothDark");
    const scale = 0.88 + (index % 3) * 0.055;
    model.scale.set(scale, scale, scale);
    parts.leftLeg = limb(world, model, `survivant-${index}-jambe-gauche`, -0.12, 0.78, 0, 0.7, 0.15, dark);
    parts.rightLeg = limb(world, model, `survivant-${index}-jambe-droite`, 0.12, 0.78, 0, 0.7, 0.15, dark);
    world.geo.cylinder(model, `survivant-${index}-robe`, 0.3, 0.95, 0, 1.05, 0, cloth, 7, 0.8);
    parts.head = world.geo.group(model, `survivant-${index}-tete`, 0, 1.62, 0);
    world.geo.sphere(parts.head, `survivant-${index}-visage`, 0.19, 0, 0, 0, world.materials.get("skin"), 1.05);
    world.geo.sphere(parts.head, `survivant-${index}-cheveux`, 0.2, 0, 0.08, 0.02, world.materials.get(index % 2 ? "woodDark" : "stoneDark"), 0.65);
    parts.leftArm = limb(world, model, `survivant-${index}-bras-gauche`, -0.3, 1.42, 0, 0.62, 0.12, cloth);
    parts.rightArm = limb(world, model, `survivant-${index}-bras-droit`, 0.3, 1.42, 0, 0.62, 0.12, cloth);
    parts.leftArm.rotation.x = -1.8;
    parts.rightArm.rotation.x = -1.8;
  }

  function buildDummy(view, index) {
    const { world, model, parts } = view;
    const wood = world.materials.get("woodDark");
    const black = world.materials.get("blackPuddle");
    world.geo.cylinder(model, `pantin-${index}-socle`, 0.42, 0.16, 0, 0.08, 0, world.materials.get("stoneDark"), 8);
    world.geo.box(model, `pantin-${index}-poteau`, 0.13, 1.65, 0.13, 0, 0.9, 0, wood);
    parts.torso = world.geo.group(model, `pantin-${index}-torse`, 0, 1.25, 0);
    world.geo.sphere(parts.torso, `pantin-${index}-corps-sang`, 0.32, 0, 0, 0, black, 1.25);
    world.geo.box(parts.torso, `pantin-${index}-bras`, 1.15, 0.12, 0.12, 0, 0.12, 0, wood);
    world.geo.torus(parts.torso, `pantin-${index}-cible`, 0.19, 0.025, 0, 0.05, -0.3, world.materials.get("white"));
    parts.head = world.geo.group(model, `pantin-${index}-tete`, 0, 1.75, 0);
    world.geo.sphere(parts.head, `pantin-${index}-tete-sang`, 0.2, 0, 0, 0, black, 1);
    eyePair(world, parts.head, 0.03, -0.18, 0.07, 0.024);
  }

  class TelegraphView {
    constructor(world, id) {
      this.world = world;
      this.root = world.geo.group(world.scene, `telegraphe-${id}`);
      this.root.userData.noBatch = true;
      const ringGeometry = new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2);
      const lineGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      this.ring = new THREE.Mesh(ringGeometry, ownMaterial(world, "white", true));
      this.line = new THREE.Mesh(lineGeometry, ownMaterial(world, "red", true));
      this.arc = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 24, 1, -Math.PI * 0.35, Math.PI * 0.7).rotateX(-Math.PI / 2), ownMaterial(world, "white", true));
      [this.ring, this.line, this.arc].forEach((mesh) => {
        mesh.material.transparent = true;
        mesh.material.opacity = 0.58;
        mesh.material.depthWrite = false;
        mesh.visible = false;
        mesh.renderOrder = 4;
        this.root.add(mesh);
      });
      this.signal = world.geo.group(this.root, `signal-${id}`);
      this.shield = this.makeShield();
      this.broken = this.makeBroken();
      this.channel = this.makeChannel();
      this.signal.add(this.shield, this.broken, this.channel);
      this.arcGeometries = new Map();
      this.mode = null;
    }

    makeShield() {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.22); shape.lineTo(0.18, 0.14); shape.lineTo(0.15, -0.08);
      shape.lineTo(0, -0.24); shape.lineTo(-0.15, -0.08); shape.lineTo(-0.18, 0.14); shape.closePath();
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), ownMaterial(this.world, "white", true));
      mesh.name = "signal-bouclier-blanc";
      return mesh;
    }

    makeBroken() {
      const group = this.world.geo.group(this.signal, "signal-brise-rouge");
      const material = ownMaterial(this.world, "red", true);
      const left = this.world.geo.box(group, "signal-brise-gauche", 0.09, 0.34, 0.025, -0.07, 0.05, 0, material);
      const right = this.world.geo.box(group, "signal-brise-droit", 0.09, 0.34, 0.025, 0.07, -0.05, 0, material);
      left.rotation.z = -0.48; right.rotation.z = -0.48;
      return group;
    }

    makeChannel() {
      const group = this.world.geo.group(this.signal, "signal-interruption");
      const material = ownMaterial(this.world, "white", true);
      [-0.12, 0, 0.12].forEach((x, index) => this.world.geo.box(group, `signal-canal-${index}`, 0.045, 0.22 + index * 0.07, 0.025, x, 0, 0, material));
      return group;
    }

    hide() {
      this.root.visible = false;
      this.mode = null;
    }

    showSignal(mode, position, camera, time) {
      this.shield.visible = mode === "parry";
      this.broken.visible = mode === "dodge";
      this.channel.visible = mode === "channel";
      this.signal.visible = Boolean(mode);
      if (!mode) return;
      this.signal.position.set(position.x, position.y, position.z);
      if (camera) this.signal.quaternion.copy(camera.quaternion);
      const pulse = 1 + Math.sin(time * 18) * 0.08;
      this.signal.scale.set(pulse, pulse, pulse);
    }

    setColor(parryable) {
      const color = parryable ? PALETTE.white : PALETTE.red;
      [this.ring, this.line, this.arc].forEach((mesh) => mesh.material.color.set(color));
    }

    ringAt(center, radius, parryable, time, camera, signalY) {
      this.root.visible = true;
      this.ring.visible = true; this.line.visible = false; this.arc.visible = false;
      this.ring.position.set(center.x, center.y + 0.045, center.z);
      const pulse = radius * (1 + Math.sin(time * 16) * 0.035);
      this.ring.scale.set(pulse, 1, pulse);
      this.setColor(parryable);
      this.showSignal(parryable ? "parry" : "dodge", { x: center.x, y: signalY, z: center.z }, camera, time);
      this.mode = "ring";
    }

    lineAt(start, end, width, parryable, time, camera, signalY) {
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const length = Math.hypot(dx, dz);
      this.root.visible = true;
      this.ring.visible = false; this.line.visible = true; this.arc.visible = false;
      this.line.position.set((start.x + end.x) / 2, start.y + 0.05, (start.z + end.z) / 2);
      this.line.scale.set(width, 1, Math.max(0.01, length));
      this.line.rotation.y = Math.atan2(dx, dz);
      this.setColor(parryable);
      this.showSignal(parryable ? "parry" : "dodge", { x: start.x, y: signalY, z: start.z }, camera, time);
      this.mode = "line";
    }

    arcAt(origin, yaw, range, arcDegrees, parryable, time, camera, signalY) {
      this.root.visible = true;
      this.ring.visible = false; this.line.visible = false; this.arc.visible = true;
      this.arc.position.set(origin.x, origin.y + 0.055, origin.z);
      this.arc.scale.set(range, 1, range);
      this.arc.rotation.y = yaw + Math.PI / 2;
      const arc = Core.clamp(arcDegrees, 20, 300) * Math.PI / 180;
      const key = arc.toFixed(4);
      if (!this.arcGeometries.has(key)) this.arcGeometries.set(key, new THREE.RingGeometry(0.86, 1, 24, 1, -arc / 2, arc).rotateX(-Math.PI / 2));
      this.arc.geometry = this.arcGeometries.get(key);
      this.setColor(parryable);
      this.showSignal(parryable ? "parry" : "dodge", { x: origin.x, y: signalY, z: origin.z }, camera, time);
      this.mode = "arc";
    }

    channelAt(origin, time, camera) {
      this.root.visible = true;
      this.ring.visible = true; this.line.visible = false; this.arc.visible = false;
      this.ring.position.set(origin.x, origin.y + 0.045, origin.z);
      this.ring.scale.set(1.25 + Math.sin(time * 8) * 0.12, 1, 1.25 + Math.sin(time * 8) * 0.12);
      this.setColor(true);
      this.showSignal("channel", { x: origin.x, y: origin.y + 2.25, z: origin.z }, camera, time);
      this.mode = "channel";
    }
  }

  class ActorView {
    constructor(id, type, world, options = {}) {
      this.id = id;
      this.type = type;
      this.world = world;
      this.spec = MODEL_SPECS[type] || MODEL_SPECS.survivor;
      this.root = world.geo.group(world.scene, id);
      this.model = world.geo.group(this.root, `${id}-modele`);
      this.parts = {};
      this.flashMaterials = [];
      this.stains = [];
      this.walkPhase = options.seed || 0;
      this.lastPosition = null;
      this.lastState = null;
      this.deathStartedAt = null;
      this.deathContactKey = null;
      this.root.userData.actorId = id;
      this.root.userData.actorType = type;
      this.root.userData.protected = type === "rovan" || type === "survivor" || id.startsWith("pantin-");
      if (type === "sentinel") buildSentinel(this);
      else if (type === "traqueur") buildTraqueur(this);
      else if (type === "choriste") buildChoriste(this);
      else if (type === "veine") buildVeine(this);
      else if (type === "colosse") buildColosse(this);
      else if (type === "rovan") buildRovan(this);
      else if (type === "boucher") buildBoucher(this);
      else if (type === "dummy") buildDummy(this, options.index || 0);
      else buildSurvivor(this, options.index || 0);
      if (type !== "dummy" && type !== "veine") this.stains = addStains(world, this.model, type, this.spec.height);
      if (this.spec.infected && type !== "veine" && type !== "dummy") {
        this.deathStain = world.geo.circle(this.root, `${id}-sang-noir-cadavre`, this.spec.radius * 1.3, this.spec.radius * 0.75, 0, 0.018, 0, world.materials.get("blackPuddle"));
        this.deathStain.visible = false;
      }
      this.telegraph = new TelegraphView(world, id);
      this.telegraph.hide();
      markDynamic(this.root);
      markDynamic(this.telegraph.root);
    }

    flashMaterial(key) {
      const material = ownMaterial(this.world, key);
      this.flashMaterials.push(material);
      return material;
    }

    setFlash(active) {
      this.flashMaterials.forEach((material) => {
        if (material.emissive) material.emissive.set(active ? PALETTE.white : PALETTE.black);
      });
    }

    animate(enemy, time, dt, playerPosition) {
      const previous = this.lastPosition;
      const distance = previous ? Core.distance2D(previous, enemy.position) : 0;
      this.walkPhase += distance * 5.5;
      this.lastPosition = Core.copyVec(enemy.position);
      this.root.position.set(enemy.position.x, enemy.position.y, enemy.position.z);
      this.root.rotation.y = enemy.facing || 0;
      const state = enemy.state || "idle";
      const moving = distance > 0.0005 && !["windup", "channel", "stunned", "dead"].includes(state);
      const stride = moving ? Math.sin(this.walkPhase) * 0.62 : 0;
      if (this.parts.leftLeg) {
        this.parts.leftLeg.rotation.x = stride;
        if (this.parts.leftLeg.userData.foot) this.parts.leftLeg.userData.foot.rotation.x = -stride;
      }
      if (this.parts.rightLeg) {
        this.parts.rightLeg.rotation.x = -stride;
        if (this.parts.rightLeg.userData.foot) this.parts.rightLeg.userData.foot.rotation.x = stride;
      }
      if (this.parts.leftArm && !["windup", "channel"].includes(state)) this.parts.leftArm.rotation.x = -stride * 0.65;
      if (this.parts.rightArm && state !== "windup") this.parts.rightArm.rotation.x = stride * 0.65;
      this.model.rotation.x = 0;
      this.model.rotation.z = 0;
      this.model.position.y = 0;
      if (this.parts.head) {
        this.parts.head.rotation.x = 0;
        this.parts.head.rotation.z = 0;
      }
      if (this.parts.leftArm) this.parts.leftArm.rotation.z = this.type === "choriste" ? -0.35 : 0;
      if (this.parts.rightArm) this.parts.rightArm.rotation.z = this.type === "choriste" ? 0.35 : 0;
      if (this.parts.torso && state !== "dead") {
        const breathing = 1 + Math.sin(time * 2.1 + this.walkPhase) * 0.012;
        this.parts.torso.scale.y = breathing;
      }
      if (state === "windup") {
        const progress = Core.clamp(1 - Math.max(0, enemy.stateUntil - time) / 0.8, 0, 1);
        if (this.parts.rightArm) this.parts.rightArm.rotation.x = -1.2 - progress * 1.25;
        if (this.parts.leftArm && this.type === "colosse") this.parts.leftArm.rotation.x = -1.4 - progress;
        this.model.rotation.x = -0.08 - progress * 0.12;
      } else if (state === "channel") {
        if (this.parts.leftArm) { this.parts.leftArm.rotation.x = -1.25; this.parts.leftArm.rotation.z = -0.75; }
        if (this.parts.rightArm) { this.parts.rightArm.rotation.x = -1.25; this.parts.rightArm.rotation.z = 0.75; }
        if (this.parts.head) this.parts.head.rotation.x = -0.28 - Math.sin(time * 12) * 0.06;
      } else if (state === "stunned") {
        this.model.rotation.z = Math.sin(time * 24) * 0.09;
        if (this.parts.head) this.parts.head.rotation.z = 0.28;
      } else if (state === "leap") {
        this.model.rotation.x = -Math.sin(time * 15) * 0.32;
        if (this.parts.leftArm) this.parts.leftArm.rotation.x = -1.4;
        if (this.parts.rightArm) this.parts.rightArm.rotation.x = -1.4;
      } else if (state === "recover") {
        this.model.rotation.x = 0.12;
      }
      if (this.type === "veine") {
        const lowered = Boolean(enemy.lowered);
        this.model.position.y = lowered ? 0.65 : 0;
        this.model.rotation.y = time * (lowered ? 2.8 : 0.35);
        this.parts.tendrils.forEach((tendril, index) => {
          tendril.rotation.y = Math.sin(time * 2.2 + index) * 0.18;
          tendril.scale.y = lowered ? 0.58 : 1;
        });
      }
      if (enemy.dead) {
        if (this.deathStartedAt === null) this.deathStartedAt = enemy.deathAt === null ? time - 0.55 : enemy.deathAt;
        const progress = Core.clamp((time - this.deathStartedAt) / 0.55, 0, 1);
        this.model.rotation.z = -progress * Math.PI / 2;
        this.model.position.y = this.spec.deathLift * progress;
        if (progress >= 1) {
          const key = `${this.root.position.x}/${this.root.position.y}/${this.root.position.z}`;
          if (this.deathContactKey !== key) {
            this.root.updateWorldMatrix(true, true);
            const bounds = new THREE.Box3().setFromObject(this.model);
            this.model.position.y += this.root.position.y + 0.025 - bounds.min.y;
            this.deathContactKey = key;
          }
        } else this.deathContactKey = null;
        if (this.deathStain) this.deathStain.visible = progress > 0.75;
        this.telegraph.hide();
      } else {
        this.deathStartedAt = null;
        this.deathContactKey = null;
        if (this.deathStain) this.deathStain.visible = false;
      }
      const ratio = enemy.maxHp ? enemy.hp / enemy.maxHp : 1;
      this.stains.forEach((stain) => { stain.visible = !enemy.dead && ratio <= stain.userData.threshold; });
      this.setFlash(enemy.hitFlashUntil > time);
      this.lastState = state;
    }

    updateTelegraph(enemy, stats, time, camera) {
      if (enemy.dead || !["windup", "channel"].includes(enemy.state)) {
        this.telegraph.hide();
        return;
      }
      const height = this.spec.height + 0.42;
      if (enemy.state === "channel") {
        this.telegraph.channelAt(enemy.position, time, camera);
        return;
      }
      const shape = enemy.attackShape;
      const parryable = enemy.type !== "veine" && enemy.type !== "colosse";
      if (shape && shape.type === "ring") {
        this.telegraph.ringAt(shape.center, shape.radius, parryable, time, camera, enemy.position.y + height);
      } else if (shape && shape.type === "line") {
        this.telegraph.lineAt(shape.start, shape.end, shape.width, parryable, time, camera, enemy.position.y + height);
      } else if (enemy.type === "traqueur" && enemy.targetPoint) {
        this.telegraph.ringAt(enemy.targetPoint, 1.05, true, time, camera, enemy.position.y + height);
      } else if (enemy.type === "veine" && enemy.targetPoint) {
        this.telegraph.ringAt(enemy.targetPoint, stats.zoneRadius, false, time, camera, enemy.position.y + height);
      } else {
        this.telegraph.arcAt(enemy.position, enemy.facing || 0, stats.range + 0.45, 100, parryable, time, camera, enemy.position.y + height);
      }
    }

    sync(enemy, stats, time, dt, camera, playerPosition) {
      this.animate(enemy, time, dt, playerPosition);
      this.updateTelegraph(enemy, stats, time, camera);
    }
  }

  class BossView extends ActorView {
    constructor(world) {
      super("boucher", "boucher", world);
      this.root.userData.boss = true;
    }

    syncBoss(controller, state, time, dt, camera) {
      this.root.visible = Boolean(state.boss.active || state.boss.dead);
      if (!this.root.visible) {
        this.telegraph.hide();
        return;
      }
      const enemy = {
        position: controller.position,
        facing: controller.facing,
        state: controller.stateName === "telegraph" ? "windup" : controller.stateName,
        stateUntil: controller.currentAttack ? (controller.stateName === "telegraph" ? controller.currentAttack.telegraphUntil : controller.currentAttack.recoverUntil) : 0,
        hp: state.boss.hp,
        maxHp: state.boss.maxHp,
        dead: state.boss.dead,
        deathAt: state.boss.dead ? controller.deathAt || time : null,
        hitFlashUntil: controller.hitFlashUntil,
        lowered: false
      };
      if (state.boss.dead && !controller.deathAt) controller.deathAt = time;
      if (!state.boss.dead) controller.deathAt = null;
      this.animate(enemy, time, dt, null);
      const attack = controller.currentAttack;
      if (attack && attack.id === "charge" && attack.stage === "active") {
        this.parts.rightArm.rotation.x = -0.95;
        this.model.rotation.x = -0.16;
      }
      if (!attack || state.boss.dead || attack.stage === "recover") {
        this.telegraph.hide();
      } else if (attack.shape === "ring") {
        this.telegraph.ringAt(attack.target, attack.radius, attack.parryable, time, camera, controller.position.y + 3.25);
      } else if (attack.shape === "line") {
        this.telegraph.lineAt(attack.lineStart, attack.lineEnd, attack.width, attack.parryable, time, camera, controller.position.y + 3.25);
      } else {
        this.telegraph.arcAt(attack.start, Core.yawTo(attack.start, attack.target), attack.range, attack.arc, attack.parryable, time, camera, controller.position.y + 3.25);
      }
      if (this.parts.cleaver) {
        const cleaverAttack = attack && attack.id === "cleaver" ? attack : null;
        if (cleaverAttack && cleaverAttack.stage === "telegraph") this.parts.cleaver.rotation.x = -0.9 + Math.sin(time * 9) * 0.12;
        else if (cleaverAttack && cleaverAttack.stage === "active") this.parts.cleaver.rotation.x = 1.35;
        else this.parts.cleaver.rotation.x = 1.05;
        this.parts.cleaver.rotation.z = cleaverAttack && cleaverAttack.stage === "active" ? -0.35 : 0;
      }
      this.parts.chains.forEach((chain, index) => {
        const active = attack && attack.id === "chain" && attack.stage !== "recover";
        chain.rotation.y = active ? Math.sin(time * 18 + index * Math.PI) * 0.75 : Math.sin(time * 1.7 + index) * 0.08;
        chain.rotation.z = active ? (index ? -1 : 1) * 0.65 : 0;
      });
      if (this.parts.node) {
        const exposed = state.boss.nodeUntil > time && !state.boss.dead;
        const pulse = exposed ? 1.25 + Math.sin(time * 14) * 0.15 : 0.82;
        this.parts.node.scale.set(pulse, pulse, pulse);
        this.parts.node.visible = !state.boss.dead;
      }
    }
  }

  class FirstPersonView {
    constructor(world, camera) {
      this.world = world;
      this.camera = camera;
      this.root = world.geo.group(camera, "porteur-premiere-personne");
      this.root.position.set(0, 0, 0);
      this.parts = {};
      this.attack = null;
      this.parryAt = -999;
      this.lanternEnabled = true;
      this.lastStep = -1;
      const armor = ownMaterial(world, "metalDark");
      const armorLight = ownMaterial(world, "stoneDark");
      const blade = ownMaterial(world, "metalLight");
      [armor, armorLight, blade].forEach((material) => { material.depthTest = false; material.depthWrite = false; });
      this.parts.rightArm = world.geo.group(this.root, "porteur-avant-bras-droit", 0.38, -0.38, -0.62);
      world.geo.box(this.parts.rightArm, "porteur-manche-droit", 0.16, 0.16, 0.52, 0, 0, 0.12, armor).rotation.x = -0.18;
      world.geo.box(this.parts.rightArm, "porteur-gant-droit", 0.14, 0.14, 0.18, 0, -0.02, -0.18, armorLight);
      for (let index = 0; index < 3; index += 1) world.geo.box(this.parts.rightArm, `porteur-armure-droite-${index}`, 0.18, 0.055, 0.12, 0, 0.09, -0.02 + index * 0.14, armorLight);
      this.parts.sword = world.geo.group(this.parts.rightArm, "porteur-epee", 0, 0, -0.24);
      world.geo.box(this.parts.sword, "porteur-epee-lame", 0.055, 0.025, 0.92, 0, 0.02, -0.48, blade);
      world.geo.box(this.parts.sword, "porteur-epee-pointe", 0.035, 0.02, 0.16, 0, 0.02, -1.0, blade).rotation.y = Math.PI / 4;
      world.geo.box(this.parts.sword, "porteur-epee-garde", 0.34, 0.055, 0.055, 0, 0, -0.03, armorLight);
      world.geo.box(this.parts.sword, "porteur-epee-manche", 0.07, 0.07, 0.24, 0, 0, 0.14, world.materials.get("woodDark"));
      this.bloodTraces = [];
      for (let index = 0; index < 7; index += 1) {
        const trace = world.geo.box(this.parts.sword, `porteur-sang-noir-${index}`, 0.058, 0.028, 0.09 + index * 0.025, 0, 0.022, -0.18 - index * 0.11, world.materials.get("blackPuddle"));
        trace.visible = false;
        this.bloodTraces.push(trace);
      }
      this.parts.leftArm = world.geo.group(this.root, "porteur-avant-bras-gauche", -0.38, -0.36, -0.62);
      world.geo.box(this.parts.leftArm, "porteur-manche-gauche", 0.16, 0.16, 0.5, 0, 0, 0.12, armor).rotation.x = 0.15;
      world.geo.box(this.parts.leftArm, "porteur-gant-gauche", 0.14, 0.14, 0.18, 0, -0.02, -0.17, armorLight);
      this.parts.lantern = world.geo.group(this.parts.leftArm, "porteur-lanterne", 0, -0.18, -0.28);
      world.geo.box(this.parts.lantern, "porteur-lanterne-base", 0.22, 0.07, 0.22, 0, -0.18, 0, armorLight);
      world.geo.box(this.parts.lantern, "porteur-lanterne-toit", 0.25, 0.07, 0.25, 0, 0.2, 0, armorLight);
      [-1, 1].forEach((side) => {
        world.geo.box(this.parts.lantern, `porteur-lanterne-montant-${side}`, 0.035, 0.38, 0.035, side * 0.1, 0, side * 0.1, armor);
      });
      this.parts.flame = world.geo.verticalPlane(this.parts.lantern, "porteur-lanterne-flamme", 0.16, 0.28, 0, 0, -0.115, world.materials.get("lantern"));
      this.light = new THREE.PointLight(new THREE.Color(PALETTE.fireWhite), 0.85, 13, 1.8);
      this.light.name = "porteur-lanterne-lumiere";
      this.light.position.set(-0.28, -0.25, -0.75);
      this.root.add(this.light);
      const viewMaterials = new Map();
      this.root.traverse((object) => {
        object.userData.noBatch = true;
        if (!object.isMesh) return;
        if (!viewMaterials.has(object.material)) {
          const material = object.material.clone();
          material.depthTest = false;
          material.depthWrite = false;
          viewMaterials.set(object.material, material);
        }
        object.material = viewMaterials.get(object.material);
        object.renderOrder = 1000;
        object.castShadow = false;
        object.receiveShadow = false;
      });
      this.flameMaterials = [0, 1, 2].map((index) => {
        const material = ownMaterial(world, `fire${index}`);
        material.depthTest = false;
        material.depthWrite = false;
        return material;
      });
    }

    handleEvents(events, time) {
      events.forEach((event) => {
        if (event.type === "attack") this.attack = { start: time, step: event.comboStep === undefined ? -1 : event.comboStep, counter: Boolean(event.counter) };
        if (event.type === "parry-start") this.parryAt = time;
      });
    }

    sync(state, playerCombat, time, dt, options = {}) {
      const combatState = playerCombat.getCombatState(time);
      const moving = Boolean(options.moving);
      const comfort = options.reduceMotion ? 0.15 : 1;
      const bob = moving && options.grounded !== false ? Math.sin(time * 11) * 0.012 * comfort : 0;
      this.root.position.y = bob;
      this.root.rotation.z = moving ? Math.sin(time * 5.5) * 0.008 * comfort : 0;
      this.parts.leftArm.rotation.x = Math.sin(time * 1.7) * 0.025 * comfort;
      this.parts.lantern.rotation.z = Math.sin(time * 2.2) * 0.08 * comfort;
      this.lanternEnabled = options.lantern !== false;
      this.parts.flame.visible = this.lanternEnabled;
      this.light.visible = this.lanternEnabled;
      if (this.lanternEnabled) {
        const frame = Math.floor(time * 12) % 3;
        this.parts.flame.material = this.flameMaterials[frame];
        this.parts.flame.scale.y = 1 + Math.sin(time * 13) * 0.09;
      }
      let swordX = -0.12;
      let swordY = 0;
      let swordZ = 0;
      if (this.attack) {
        const duration = this.attack.step === 2 ? 0.34 : 0.24;
        const progress = Core.clamp((time - this.attack.start) / duration, 0, 1);
        if (progress >= 1) this.attack = null;
        else {
          const direction = this.attack.step === 1 ? -1 : 1;
          swordY = Math.sin(progress * Math.PI) * 1.25 * direction;
          swordX = -0.12 - Math.sin(progress * Math.PI) * (this.attack.counter ? 1.25 : 0.85);
          swordZ = -Math.sin(progress * Math.PI) * 0.35;
        }
      }
      if (time - this.parryAt < 0.22) {
        swordX = -1.1;
        swordY = -0.65;
        this.parts.leftArm.rotation.z = -0.65;
      } else this.parts.leftArm.rotation.z = 0;
      if (combatState.dashing) { swordX += 0.35; swordZ += 0.25; }
      if (combatState.healing > 0) {
        this.parts.leftArm.rotation.x = -0.8 + combatState.healing * 0.5;
        this.parts.lantern.rotation.z += combatState.healing * 0.4;
      }
      this.parts.sword.rotation.set(swordX, swordY, swordZ);
      const damageStage = Math.ceil((1 - state.player.hp / Core.PLAYER.maxHp) * this.bloodTraces.length);
      this.bloodTraces.forEach((trace, index) => { trace.visible = index < damageStage; });
      this.lastStep = playerCombat.lastAttackStep;
      return { lantern: this.lanternEnabled, attack: Boolean(this.attack), bloodTraces: damageStage };
    }
  }

  class ParticlePool {
    constructor(world, options = {}) {
      this.world = world;
      this.root = world.geo.group(world.scene, "particules-impacts");
      this.pools = {
        blood: this.makePool("sang-noir", PALETTE.black, options.bloodCount || 192),
        neutral: this.makePool("impact-neutre", PALETTE.white, options.neutralCount || 64)
      };
      this.serial = 0;
      markDynamic(this.root);
    }

    makePool(name, color, count) {
      const positions = new Float32Array(count * 3);
      for (let index = 0; index < count; index += 1) positions[index * 3 + 1] = -1000;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({ color: new THREE.Color(color), size: name === "sang-noir" ? 0.075 : 0.06, sizeAttenuation: true, depthWrite: false });
      material.name = `m4-particules-${name}`;
      const points = new THREE.Points(geometry, material);
      points.name = `particules-${name}`;
      points.frustumCulled = false;
      this.root.add(points);
      return { points, positions, particles: Array.from({ length: count }, () => ({ life: 0, maxLife: 1, velocity: { x: 0, y: 0, z: 0 } })), cursor: 0, count };
    }

    spawn(event, time, options = {}) {
      if (!event || !event.position || !["enemy-hit", "boss-hit", "dummy-hit", "barricade-hit"].includes(event.type)) return { spawned: 0 };
      const neutral = event.feedback === "neutral" || event.enemyType === "sentinel" || event.type === "barricade-hit";
      const pool = neutral ? this.pools.neutral : this.pools.blood;
      const amount = options.reducedViolence ? 2 : neutral ? 5 : 8;
      for (let index = 0; index < amount; index += 1) {
        const slot = pool.cursor % pool.count;
        pool.cursor += 1;
        this.serial += 1;
        const seed = this.serial * 17 + index * 31;
        const particle = pool.particles[slot];
        particle.life = 0.38 + Textures.hash(seed, 1, 901) * 0.38;
        particle.maxLife = particle.life;
        particle.velocity.x = (Textures.hash(seed, 2, 902) - 0.5) * 3.4;
        particle.velocity.y = 1.1 + Textures.hash(seed, 3, 903) * 2.4;
        particle.velocity.z = (Textures.hash(seed, 4, 904) - 0.5) * 3.4;
        pool.positions[slot * 3] = event.position.x;
        pool.positions[slot * 3 + 1] = event.position.y + 0.85 + Textures.hash(seed, 5, 905) * 0.65;
        pool.positions[slot * 3 + 2] = event.position.z;
      }
      pool.points.geometry.attributes.position.needsUpdate = true;
      return { spawned: amount, family: neutral ? "neutral" : "blood", time };
    }

    update(dt) {
      const step = Math.min(0.05, Math.max(0, dt));
      const active = { blood: 0, neutral: 0 };
      Object.entries(this.pools).forEach(([name, pool]) => {
        pool.particles.forEach((particle, index) => {
          if (particle.life <= 0) return;
          particle.life -= step;
          if (particle.life <= 0) {
            pool.positions[index * 3 + 1] = -1000;
            return;
          }
          active[name] += 1;
          particle.velocity.y -= 9.8 * step;
          pool.positions[index * 3] += particle.velocity.x * step;
          pool.positions[index * 3 + 1] += particle.velocity.y * step;
          pool.positions[index * 3 + 2] += particle.velocity.z * step;
        });
        pool.points.geometry.attributes.position.needsUpdate = true;
      });
      return active;
    }
  }

  const ROVAN_ROUTES = Object.freeze({
    caserne: Object.freeze([[-17, -19], [-5, -19], [-5, 9], [0, 9], [0, 48]]),
    aqueduc: Object.freeze([[19, -19], [5, -19], [5, 9], [0, 9], [0, 48]]),
    marche: Object.freeze([[-18, 19], [-5, 19], [-5, 9], [0, 9], [0, 48]]),
    cathedrale: Object.freeze([[18, 18], [5, 18], [5, 9], [0, 9], [0, 48]])
  });

  class RovanController {
    constructor(state) {
      this.state = state;
      this.position = Core.copyVec(Content.DISTRICTS.caserne.rovan);
      this.facing = 0;
      this.active = false;
      this.finished = false;
      this.waypoints = [];
      this.collisions = [];
    }

    begin(district, position = null) {
      const route = ROVAN_ROUTES[district] || ROVAN_ROUTES.caserne;
      this.position = Core.copyVec(position || Content.DISTRICTS[district].rovan || Content.DISTRICTS.caserne.rovan);
      this.waypoints = route.map(([x, z]) => Core.vec(x, 0, z));
      this.active = true;
      this.finished = false;
      this.collisions = [];
      return { ok: true, district, waypoints: this.waypoints.length };
    }

    update(time, dt) {
      if (!this.active) return { moving: false, finished: this.finished };
      const target = this.waypoints[0];
      if (!target) {
        this.active = false;
        this.finished = true;
        return { moving: false, finished: true };
      }
      const dx = target.x - this.position.x;
      const dz = target.z - this.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.3) {
        this.waypoints.shift();
        return { moving: true, finished: false, waypoint: target };
      }
      this.facing = Core.yawTo(this.position, target);
      const travel = Math.min(distance, 3.1 * Math.min(0.05, dt));
      const moved = Content.moveWithCollisions(this.position, dx / distance * travel, dz / distance * travel, 0.32, Content.getSolids(this.state), 1.8);
      this.position.x = moved.position.x;
      this.position.z = moved.position.z;
      const ground = Content.sampleGround(this.position.x, this.position.z, this.position.y, this.state);
      if (ground.y > -10) this.position.y = ground.y;
      if (moved.collided) this.collisions.push({ id: moved.collided, time, position: Core.copyVec(this.position) });
      return { moving: true, finished: false, collided: moved.collided, distance };
    }
  }

  class Entities {
    constructor(options) {
      this.world = options.world;
      this.camera = options.camera;
      this.root = this.world.geo.group(this.world.scene, "mission-4-personnages");
      this.enemyViews = new Map(Content.ENEMY_SPAWNS.map((spawn, index) => [spawn.id, new ActorView(spawn.id, spawn.type, this.world, { seed: index * 0.73 })]));
      this.boss = new BossView(this.world);
      this.rovanView = new ActorView("capitaine-rovan", "rovan", this.world);
      this.rovan = new RovanController(options.state || Core.createInitialState());
      this.rovanView.root.visible = false;
      this.lastRovanState = null;
      this.lastRovanDistrict = null;
      this.dummies = Content.DUMMIES.map((dummy, index) => new ActorView(dummy.id, "dummy", this.world, { index }));
      this.dummyImpulses = [0, 0, 0];
      this.survivors = Content.SURVIVORS.map((position, index) => ({ position, view: new ActorView(`survivant-${index}`, "survivor", this.world, { index, seed: index }) }));
      this.particles = new ParticlePool(this.world, options);
      this.firstPerson = options.firstPerson === false ? null : new FirstPersonView(this.world, this.camera);
      this.lastEvents = [];
      this.root.userData.noBatch = true;
    }

    handleEvents(events, time, options = {}) {
      this.lastEvents = events;
      events.forEach((event) => {
        this.particles.spawn(event, time, options);
        if (event.type === "dummy-hit") this.dummyImpulses[event.index] = time + 0.32;
      });
      if (this.firstPerson) this.firstPerson.handleEvents(events, time);
    }

    syncRovan(state, time, dt, playerPosition) {
      this.rovan.state = state;
      const rovanState = state.rovanState;
      const district = state.rovanDistrict || "caserne";
      if (rovanState === "waiting") {
        this.rovanView.root.visible = false;
        this.rovan.active = false;
      } else if (rovanState === "available" || rovanState === "active") {
        if (!this.rovanView.root.visible || district !== this.lastRovanDistrict) {
          const spawn = Content.DISTRICTS[district].rovan;
          this.rovan.position = Core.copyVec(spawn);
        }
        this.rovanView.root.visible = true;
        this.rovanView.root.position.set(this.rovan.position.x, this.rovan.position.y, this.rovan.position.z);
        this.rovan.facing = Core.yawTo(this.rovan.position, playerPosition);
        const pose = {
          position: this.rovan.position, facing: this.rovan.facing,
          state: rovanState === "active" ? "channel" : "idle", stateUntil: time + 1,
          hp: 1, maxHp: 1, dead: false, deathAt: null, hitFlashUntil: 0
        };
        this.rovanView.animate(pose, time, dt, playerPosition);
        if (rovanState === "active" && this.rovanView.parts.rightArm) this.rovanView.parts.rightArm.rotation.x = -0.85;
        this.rovanView.telegraph.hide();
      } else if (rovanState === "done") {
        if (this.lastRovanState && this.lastRovanState !== "done" && !this.rovan.active && !this.rovan.finished) {
          this.rovan.begin(district, this.rovan.position);
        }
        if (this.lastRovanState === null && !this.rovan.active) {
          this.rovanView.root.visible = false;
          this.rovan.finished = true;
        } else {
          const movement = this.rovan.update(time, dt);
          this.rovanView.root.visible = !this.rovan.finished;
          const pose = {
            position: this.rovan.position, facing: this.rovan.facing,
            state: movement.moving ? "chase" : "idle", stateUntil: 0,
            hp: 1, maxHp: 1, dead: false, deathAt: null, hitFlashUntil: 0
          };
          this.rovanView.animate(pose, time, dt, playerPosition);
          this.rovanView.telegraph.hide();
        }
      }
      this.lastRovanState = rovanState;
      this.lastRovanDistrict = district;
      return { visible: this.rovanView.root.visible, fleeing: this.rovan.active, finished: this.rovan.finished, protected: true };
    }

    sync(state, combat, playerCombat, time, dt = 1 / 60, events = [], options = {}) {
      this.handleEvents(events, time, options);
      combat.enemies.forEach((enemy) => {
        const view = this.enemyViews.get(enemy.id);
        if (view) view.sync(enemy, Combat.ENEMY_STATS[enemy.type], time, dt, this.camera, state.player.position);
      });
      this.boss.syncBoss(combat.boss, state, time, dt, this.camera);
      const rovan = this.syncRovan(state, time, dt, state.player.position);
      this.dummies.forEach((view, index) => {
        const dummy = Content.DUMMIES[index];
        const impulse = Math.max(0, this.dummyImpulses[index] - time);
        const pose = {
          position: dummy.position, facing: Core.yawTo(dummy.position, state.player.position),
          state: impulse > 0 ? "stunned" : "idle", stateUntil: 0,
          hp: 1, maxHp: 1, dead: false, deathAt: null, hitFlashUntil: impulse > 0 ? time + 0.05 : 0
        };
        view.animate(pose, time, dt, state.player.position);
        view.model.rotation.z += impulse > 0 ? Math.sin(impulse * 35) * impulse * 0.8 : 0;
        view.telegraph.hide();
      });
      this.survivors.forEach(({ position, view }, index) => {
        const pose = {
          position, facing: Core.yawTo(position, state.player.position),
          state: "idle", stateUntil: 0, hp: 1, maxHp: 1, dead: false, deathAt: null, hitFlashUntil: 0
        };
        view.animate(pose, time, dt, state.player.position);
        if (!state.riteCompleted) {
          view.model.rotation.z = Math.sin(time * 19 + index * 1.7) * 0.025;
          view.parts.leftArm.rotation.x = -1.8;
          view.parts.rightArm.rotation.x = -1.8;
        } else {
          view.model.rotation.z = 0;
          view.parts.leftArm.rotation.x = -0.15;
          view.parts.rightArm.rotation.x = 0.15;
        }
        view.telegraph.hide();
      });
      const activeParticles = this.particles.update(dt);
      const firstPerson = this.firstPerson ? this.firstPerson.sync(state, playerCombat, time, dt, options) : null;
      return { rovan, activeParticles, firstPerson };
    }

    computeStats() {
      const actors = [...this.enemyViews.values(), this.boss, this.rovanView, ...this.dummies, ...this.survivors.map((entry) => entry.view)];
      const stats = { actors: actors.length, meshes: 0, triangles: 0, points: 0, telegraphs: actors.length, protectedActors: 0, firstPersonMeshes: 0 };
      const visit = (root, firstPerson = false) => root.traverse((object) => {
        if (object.userData.protected) stats.protectedActors += 1;
        if (object.isPoints) { stats.points += 1; return; }
        if (!object.isMesh) return;
        if (firstPerson) stats.firstPersonMeshes += 1;
        else stats.meshes += 1;
        const geometry = object.geometry;
        if (!geometry) return;
        const count = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0;
        stats.triangles += Math.floor(count / 3);
      });
      actors.forEach((actor) => { visit(actor.root); visit(actor.telegraph.root); });
      visit(this.particles.root);
      if (this.firstPerson) visit(this.firstPerson.root, true);
      return stats;
    }
  }

  return {
    GEOMETRY_ASSETS,
    MODEL_SPECS,
    ROVAN_ROUTES,
    ActorView,
    BossView,
    FirstPersonView,
    TelegraphView,
    ParticlePool,
    RovanController,
    Entities,
    ownMaterial,
    markDynamic
  };
});
