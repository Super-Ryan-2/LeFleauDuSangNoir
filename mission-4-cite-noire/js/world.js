/* Ville Three.js de la mission 4. Les surfaces reprises ici portent le même identifiant que leur donné logique. */
(function attachMission4World(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const THREE = isNode ? require("../vendor/three.r128.min.js") : root.THREE;
  const core = isNode ? require("./core.js") : root.Mission4Core;
  const content = isNode ? require("./content.js") : root.Mission4Content;
  const da = isNode ? require("./da.js") : root.Mission4DA;
  const textures = isNode ? require("./textures.js") : root.Mission4Textures;
  const api = factory(THREE, core, content, da, textures);
  if (isNode) module.exports = api;
  if (root) root.Mission4World = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createMission4World(THREE, Core, Content, DA, Textures) {
  "use strict";

  const PALETTE = Object.freeze({
    black: "#000000",
    night: "#050811",
    fog: "#090d12",
    mortar: "#171922",
    stoneDark: "#293039",
    stone: "#454c52",
    stoneLight: "#747875",
    metalDark: "#383d46",
    metal: "#646b6a",
    metalLight: "#afafb5",
    white: "#d2d0d0",
    brickDark: "#44382e",
    brick: "#58483a",
    woodDark: "#302822",
    wood: "#6f5040",
    woodLight: "#886a58",
    skin: "#ac8368",
    bone: "#d3bdae",
    clothDark: "#293330",
    cloth: "#38453d",
    clothLight: "#626b55",
    green: "#4b5848",
    red: "#b52a2d",
    darkRed: "#6f1518",
    orange: "#f07d28",
    yellow: "#ffb34d",
    fireWhite: "#fff0b0"
  });

  const GEOMETRY_ASSETS = Object.freeze([
    { key: "m4-geometry-ville", sourceFile: "js/world.js", family: "surface", palette: "surface" },
    { key: "m4-geometry-aqueduc-egouts", sourceFile: "js/world.js", family: "surface", palette: "surface" },
    { key: "m4-geometry-abattoir", sourceFile: "js/world.js", family: "surface", palette: "surface" },
    { key: "m4-geometry-feu-signalisation", sourceFile: "js/world.js", family: "fire", palette: "fire" }
  ].map((asset) => Object.freeze({
    ...asset,
    source: "Géométrie low-poly procédurale originale dans mission-4-cite-noire/js/world.js",
    nativeResolution: "Aucun raster. Unités monde en mètres, géométries simples et textures natives déclarées séparément.",
    raster: null,
    status: "PROPOSITION DE GÉOMÉTRIE M4 EN ATTENTE DE VALIDATION VISUELLE PAR RYAN",
    encoding: "Three.js r128, géométries partagées, nearest-neighbor sur les textures, aucune ressource réseau"
  })));
  DA.declareGeometryAssets(GEOMETRY_ASSETS);

  const TEXTURED = Object.freeze({
    ground: "m4-ground-cobbles",
    mud: "m4-ground-mud",
    stone: "m4-stone-wall",
    brick: "m4-brick-wall",
    plaster: "m4-plaster-wall",
    wood: "m4-wood",
    roof: "m4-roof-tiles",
    cathedral: "m4-cathedral-stone",
    cathedralRoof: "m4-roof-tiles",
    metal: "m4-metal",
    fabric: "m4-fabric",
    door: "m4-door",
    window: "m4-window",
    poster: "m4-poster-porteur",
    bell: "m4-bell",
    banner: "m4-banner-royal",
    sewerWater: "m4-sewer-water",
    blackPuddle: "m4-black-puddle",
    bloodParticle: "m4-blood-particle",
    fleshNode: "m4-flesh-node",
    signalNode: "signal-node",
    fire0: "fire-0",
    fire1: "fire-1",
    fire2: "fire-2",
    lantern: "fire-lantern"
  });

  function createMaterialLibrary(textures) {
    const cache = new Map();
    Object.values(textures).forEach((texture) => {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;
    });
    function get(key) {
      if (cache.has(key)) return cache.get(key);
      let material;
      if (TEXTURED[key]) {
        const basic = /^(fire|lantern|signalNode|blackPuddle|bloodParticle)/.test(key);
        const options = {
          map: textures[TEXTURED[key]],
          color: new THREE.Color(/^(fire|lantern)/.test(key) ? PALETTE.fireWhite : PALETTE.white),
          side: THREE.DoubleSide
        };
        if (basic) {
          material = new THREE.MeshBasicMaterial(options);
        } else {
          material = new THREE.MeshLambertMaterial(options);
        }
        if (["blackPuddle", "bloodParticle", "sewerWater"].includes(key)) {
          material.transparent = true;
          material.depthWrite = false;
          material.alphaTest = 0.05;
        }
      } else {
        if (!PALETTE[key]) throw new Error(`Matériau inconnu: ${key}`);
        material = new THREE.MeshLambertMaterial({ color: new THREE.Color(PALETTE[key]), side: THREE.DoubleSide });
      }
      material.name = `m4-${key}`;
      cache.set(key, material);
      return material;
    }
    function basic(key, options = {}) {
      const cacheKey = `basic-${key}-${options.opacity === undefined ? 1 : options.opacity}`;
      if (cache.has(cacheKey)) return cache.get(cacheKey);
      if (!PALETTE[key]) throw new Error(`Couleur basic inconnue: ${key}`);
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(PALETTE[key]),
        side: THREE.DoubleSide,
        transparent: options.opacity !== undefined,
        opacity: options.opacity === undefined ? 1 : options.opacity,
        depthWrite: options.depthWrite === undefined ? true : options.depthWrite
      });
      material.name = cacheKey;
      cache.set(cacheKey, material);
      return material;
    }
    return { get, basic, cache, textures };
  }

  class GeometryFactory {
    constructor() {
      this.boxGeometry = new THREE.BoxGeometry(1, 1, 1);
      this.planeGeometry = new THREE.PlaneGeometry(1, 1);
      this.circleGeometry = new THREE.CircleGeometry(1, 16);
      this.sphereGeometry = new THREE.SphereGeometry(1, 8, 6);
      this.cylinders = new Map();
      this.tori = new Map();
    }

    group(parent, id, x = 0, y = 0, z = 0) {
      const group = new THREE.Group();
      group.name = id;
      group.position.set(x, y, z);
      if (parent) parent.add(group);
      return group;
    }

    finish(mesh, id, parent, material) {
      mesh.name = id;
      mesh.userData.logicalId = id;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      if (parent) parent.add(mesh);
      if (material) mesh.material = material;
      return mesh;
    }

    box(parent, id, width, height, depth, x, y, z, material, yaw = 0) {
      const mesh = new THREE.Mesh(this.boxGeometry, material);
      mesh.scale.set(width, height, depth);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      return this.finish(mesh, id, parent);
    }

    plane(parent, id, width, depth, x, y, z, material, yaw = 0) {
      const mesh = new THREE.Mesh(this.planeGeometry, material);
      mesh.scale.set(width, depth, 1);
      mesh.position.set(x, y, z);
      mesh.rotation.set(-Math.PI / 2, 0, yaw);
      return this.finish(mesh, id, parent);
    }

    circle(parent, id, width, depth, x, y, z, material, yaw = 0) {
      const mesh = new THREE.Mesh(this.circleGeometry, material);
      mesh.scale.set(width, depth, 1);
      mesh.position.set(x, y, z);
      mesh.rotation.set(-Math.PI / 2, 0, yaw);
      return this.finish(mesh, id, parent);
    }

    verticalPlane(parent, id, width, height, x, y, z, material, yaw = 0) {
      const mesh = new THREE.Mesh(this.planeGeometry, material);
      mesh.scale.set(width, height, 1);
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      return this.finish(mesh, id, parent);
    }

    cylinder(parent, id, radius, height, x, y, z, material, segments = 8, topRatio = 1) {
      const key = `${segments}-${topRatio}`;
      if (!this.cylinders.has(key)) this.cylinders.set(key, new THREE.CylinderGeometry(topRatio, 1, 1, segments, 1, false));
      const mesh = new THREE.Mesh(this.cylinders.get(key), material);
      mesh.scale.set(radius, height, radius);
      mesh.position.set(x, y, z);
      return this.finish(mesh, id, parent);
    }

    sphere(parent, id, radius, x, y, z, material, scaleY = 1) {
      const mesh = new THREE.Mesh(this.sphereGeometry, material);
      mesh.scale.set(radius, radius * scaleY, radius);
      mesh.position.set(x, y, z);
      return this.finish(mesh, id, parent);
    }

    torus(parent, id, radius, tube, x, y, z, material, arc = Math.PI * 2) {
      const key = `${radius}-${tube}-${arc}`;
      if (!this.tori.has(key)) this.tori.set(key, new THREE.TorusGeometry(radius, tube, 4, 12, arc));
      const mesh = new THREE.Mesh(this.tori.get(key), material);
      mesh.position.set(x, y, z);
      return this.finish(mesh, id, parent);
    }

    beam(parent, id, start, end, radius, material, segments = 6) {
      const direction = new THREE.Vector3(end.x - start.x, end.y - start.y, end.z - start.z);
      const length = direction.length();
      const mesh = new THREE.Mesh(this.cylinders.get(`${segments}-1`) || new THREE.CylinderGeometry(1, 1, 1, segments), material);
      if (!this.cylinders.has(`${segments}-1`)) this.cylinders.set(`${segments}-1`, mesh.geometry);
      mesh.scale.set(radius, Math.max(0.0001, length), radius);
      mesh.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      return this.finish(mesh, id, parent);
    }

    polygon(parent, id, vertices, material, indices = null) {
      const geometry = new THREE.BufferGeometry();
      const positions = [];
      vertices.forEach((vertex) => positions.push(vertex.x, vertex.y, vertex.z));
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(vertices.flatMap((vertex) => [vertex.x * 0.25, vertex.z * 0.25 + vertex.y * 0.25]), 2));
      if (indices) geometry.setIndex(indices);
      else geometry.setIndex(vertices.map((value, index) => index));
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material);
      return this.finish(mesh, id, parent);
    }

    surface(parent, id, rectangles, y, material, uvScale = 4) {
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      rectangles.forEach((rect) => {
        const base = positions.length / 3;
        const top = rect.y === undefined ? y : rect.y;
        const vertices = [
          [rect.minX, top, rect.minZ],
          [rect.maxX, top, rect.minZ],
          [rect.maxX, top, rect.maxZ],
          [rect.minX, top, rect.maxZ]
        ];
        vertices.forEach((vertex) => {
          positions.push(...vertex);
          normals.push(0, 1, 0);
          uvs.push(vertex[0] / uvScale, vertex[2] / uvScale);
        });
        indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      const mesh = new THREE.Mesh(geometry, material);
      return this.finish(mesh, id, parent);
    }
  }

  function inside(x, z, rect) {
    return x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;
  }

  function solidCenter(solid) {
    return {
      x: (solid.minX + solid.maxX) / 2,
      y: (solid.minY + solid.maxY) / 2,
      z: (solid.minZ + solid.maxZ) / 2
    };
  }

  function geometryOrThrow(mesh) {
    if (!mesh.geometry || !mesh.geometry.attributes.position) throw new Error(`Géométrie absente: ${mesh.name}`);
    return mesh.geometry;
  }

  class World {
    constructor(options = {}) {
      this.scene = options.scene || new THREE.Scene();
      this.pipeline = options.pipeline || DA.defaultPipeline;
      this.textures = options.textures || Textures.createTextures(this.pipeline);
      this.materials = options.materials || createMaterialLibrary(this.textures);
      this.geo = new GeometryFactory();
      this.root = this.geo.group(this.scene, "mission-4-cite-noire");
      this.logical = new Map();
      this.dynamic = new Map();
      this.animated = [];
      this.fires = [];
      this.hooks = [];
      this.bells = [];
      this.puddles = [];
      this.smoke = [];
      this.doorOpen = 0;
      this.waterLevel = 0.08;
      this.barricadeBrokenAt = null;
      this.lastState = null;
      this.stats = { meshes: 0, triangles: 0, logicalIds: 0 };
      this.batchStats = { batches: 0, hiddenSources: 0 };
      this.scene.background = new THREE.Color(PALETTE.night);
      this.scene.fog = new THREE.FogExp2(PALETTE.fog, 0.017);
      this.build();
      this.batchStaticMeshes();
      this.computeStats();
    }

    register(id, object) {
      object.name = id;
      object.userData.logicalId = id;
      this.logical.set(id, object);
      return object;
    }

    group(id, parent = this.root, x = 0, y = 0, z = 0) {
      return this.register(id, this.geo.group(parent, id, x, y, z));
    }

    build() {
      this.buildLighting();
      this.buildGround();
      this.buildRiver();
      this.buildBuildings();
      this.buildRooms();
      this.buildPlatforms();
      this.buildRamps();
      this.buildSewers();
      this.buildFountain();
      this.buildProps();
      this.buildDetails();
      this.buildArena();
      this.buildAtmosphere();
    }

    buildLighting() {
      const hemisphere = new THREE.HemisphereLight(new THREE.Color(PALETTE.stoneDark), new THREE.Color(PALETTE.black), 0.72);
      hemisphere.name = "lumiere-nuit";
      this.scene.add(hemisphere);
      const moon = new THREE.DirectionalLight(new THREE.Color(PALETTE.metalLight), 0.38);
      moon.name = "lumiere-lune";
      moon.position.set(-25, 38, 18);
      this.scene.add(moon);
      const fountainLight = new THREE.PointLight(new THREE.Color(PALETTE.clothLight), 0.55, 17, 1.7);
      fountainLight.name = "ueur-fontaine";
      fountainLight.position.set(0, 3.2, 0);
      this.scene.add(fountainLight);
      const marketLight = new THREE.PointLight(new THREE.Color(PALETTE.orange), 0.72, 15, 1.8);
      marketLight.name = "ueur-marche";
      marketLight.position.set(-31, 3.5, 29);
      this.scene.add(marketLight);
      this.fountainLight = fountainLight;
      this.marketLight = marketLight;
    }

    buildGround() {
      const bounds = Content.CITY.bounds;
      const xs = new Set([bounds.minX, bounds.maxX, 16, 48]);
      const zs = new Set([bounds.minZ, bounds.maxZ, -30, -26]);
      Content.RAMPS.filter((ramp) => ramp.sewer).forEach((ramp) => {
        xs.add(ramp.minX); xs.add(ramp.maxX); zs.add(ramp.minZ); zs.add(ramp.maxZ);
      });
      const xValues = [...xs].sort((a, b) => a - b);
      const zValues = [...zs].sort((a, b) => a - b);
      const rectangles = [];
      for (let xi = 0; xi < xValues.length - 1; xi += 1) {
        for (let zi = 0; zi < zValues.length - 1; zi += 1) {
          const rect = { minX: xValues[xi], maxX: xValues[xi + 1], minZ: zValues[zi], maxZ: zValues[zi + 1] };
          const x = (rect.minX + rect.maxX) / 2;
          const z = (rect.minZ + rect.maxZ) / 2;
          if (inside(x, z, { minX: 16, maxX: 48, minZ: -30, maxZ: -26 })) continue;
          if (Content.RAMPS.some((ramp) => ramp.sewer && inside(x, z, ramp))) continue;
          rectangles.push(rect);
        }
      }
      this.register("sol", this.geo.surface(this.root, "sol", rectangles, 0, this.materials.get("ground"), 3));
      const roads = [
        { minX: -3, maxX: 3, minZ: -33, maxZ: 50 },
        { minX: -50, maxX: 50, minZ: -3, maxZ: 3 },
        { minX: -48, maxX: -3, minZ: -31, maxZ: -27 },
        { minX: 3, maxX: 48, minZ: -21, maxZ: -17 },
        { minX: -48, maxX: -3, minZ: 27, maxZ: 31 },
        { minX: 3, maxX: 48, minZ: 27, maxZ: 31 }
      ];
      this.register("rues-principales", this.geo.surface(this.root, "rues-principales", roads, 0.012, this.materials.get("mud"), 3));
      const puddleGroup = this.group("flaques-sang-noir");
      for (let index = 0; index < 42; index += 1) {
        const x = -47 + Textures.hash(index, 1, 71) * 94;
        const z = -55 + Textures.hash(index, 2, 72) * 102;
        if (inside(x, z, { minX: 16, maxX: 48, minZ: -30, maxZ: -26 })) continue;
        if (Content.BUILDINGS.some((building) => inside(x, z, { minX: building.x - building.w / 2, maxX: building.x + building.w / 2, minZ: building.z - building.d / 2, maxZ: building.z + building.d / 2 }))) continue;
        const size = 0.35 + Textures.hash(index, 3, 73) * 1.25;
        const puddle = this.geo.circle(puddleGroup, `flaque-${index}`, size * 0.9, size * 0.5, x, 0.026 + index * 0.00001, z, this.materials.get("blackPuddle"), Textures.hash(index, 4, 74) * Math.PI);
        this.puddles.push(puddle);
      }
      const rubbleGeometry = new THREE.BoxGeometry(1, 1, 1);
      const rubble = new THREE.InstancedMesh(rubbleGeometry, this.materials.get("stoneDark"), 150);
      rubble.name = "gravats-instances";
      const dummy = new THREE.Object3D();
      for (let index = 0; index < 150; index += 1) {
        dummy.position.set(-49 + Textures.hash(index, 8, 81) * 98, 0.035, -57 + Textures.hash(index, 9, 82) * 106);
        dummy.rotation.set(0, Textures.hash(index, 10, 83) * Math.PI, 0);
        dummy.scale.set(0.05 + Textures.hash(index, 11, 84) * 0.18, 0.04 + Textures.hash(index, 12, 85) * 0.08, 0.08 + Textures.hash(index, 13, 86) * 0.25);
        dummy.updateMatrix();
        rubble.setMatrixAt(index, dummy.matrix);
      }
      rubble.instanceMatrix.needsUpdate = true;
      this.root.add(rubble);
    }

    buildRiver() {
      const rect = { minX: 16, maxX: 48, minZ: -30, maxZ: -26 };
      this.register("riviere-ouverte", this.geo.surface(this.root, "riviere-ouverte", [rect], -1.2, this.materials.get("mud"), 2));
      this.geo.box(this.root, "rive-nord", 32.6, 1.35, 0.3, 32, -0.6, -30.15, this.materials.get("stone"));
      this.geo.box(this.root, "rive-sud", 32.6, 1.35, 0.3, 32, -0.6, -25.85, this.materials.get("stone"));
      const water = this.group("riviere-courant", this.root, 0, 0.08, 0);
      this.geo.surface(water, "riviere-courant-surface", [rect], 0, this.materials.get("sewerWater"), 3);
      for (let index = 0; index < 18; index += 1) {
        const strip = this.geo.plane(water, `courant-${index}`, 1.2 + Textures.hash(index, 1, 91) * 2.8, 0.055, 17 + Textures.hash(index, 2, 92) * 30, 0.018 + index * 0.0001, -29.7 + Textures.hash(index, 3, 93) * 3.4, this.materials.basic("metalLight", { opacity: 0.32, depthWrite: false }));
        this.animated.push({ type: "current", object: strip, seed: index, baseX: strip.position.x });
      }
      this.dynamic.set("riviere-courant", water);
      for (let index = 0; index < 7; index += 1) {
        const x = 18 + index * 4.5;
        this.geo.beam(this.root, `riviere-pilier-${index}`, { x, y: -1.2, z: -30.1 }, { x, y: 0.75, z: -30.1 }, 0.18, this.materials.get("stone"), 8);
        this.geo.beam(this.root, `riviere-pilier-sud-${index}`, { x, y: -1.2, z: -25.9 }, { x, y: 0.75, z: -25.9 }, 0.18, this.materials.get("stone"), 8);
      }
    }

    accessibleRoof(building) {
      return Content.PLATFORMS.find((platform) => platform.y === building.h && platform.minX <= building.x - building.w / 2 && platform.maxX >= building.x + building.w / 2 && platform.minZ <= building.z - building.d / 2 && platform.maxZ >= building.z + building.d / 2);
    }

    buildBuildings() {
      Content.BUILDINGS.forEach((building, buildingIndex) => {
        const group = this.group(building.id, this.root, building.x, 0, building.z);
        const wallMaterial = this.materials.get(building.tint === "stone" ? "stone" : building.tint === "brick" ? "brick" : building.tint === "wood" ? "wood" : "plaster");
        const accessible = this.accessibleRoof(building);
        const wallHeight = accessible ? building.h - 0.16 : building.h;
        this.geo.box(group, `${building.id}-murs`, building.w, wallHeight, building.d, 0, wallHeight / 2, 0, wallMaterial);
        this.geo.box(group, `${building.id}-fondations`, building.w + 0.18, 0.35, building.d + 0.18, 0, 0.175, 0, this.materials.get("stoneDark"));
        const front = building.d / 2 + 0.012;
        this.geo.verticalPlane(group, `${building.id}-porte-barree`, 1.25, 2.15, 0, 1.075, front, this.materials.get("door"));
        for (let bar = -1; bar <= 1; bar += 1) this.geo.box(group, `${building.id}-barre-${bar}`, 0.07, 2.1, 0.06, bar * 0.38, 1.05, front + 0.025, this.materials.get("metalDark"));
        const windowPositions = [-building.w * 0.28, building.w * 0.28];
        windowPositions.forEach((x, index) => {
          this.geo.verticalPlane(group, `${building.id}-fenetre-${index}`, 0.85, 1.05, x, 1.65, front, this.materials.get("window"));
          this.geo.box(group, `${building.id}-linteau-${index}`, 1.05, 0.11, 0.12, x, 2.22, front + 0.02, this.materials.get("woodDark"));
          this.geo.box(group, `${building.id}-appui-${index}`, 1.05, 0.11, 0.18, x, 1.08, front + 0.03, this.materials.get("stoneDark"));
          this.geo.box(group, `${building.id}-montant-${index}`, 0.07, 1.05, 0.08, x, 1.65, front + 0.025, this.materials.get("woodDark"));
        });
        if (building.tint === "plaster" || building.tint === "wood") {
          [-0.46, 0, 0.46].forEach((ratio, index) => this.geo.box(group, `${building.id}-poutre-${index}`, 0.13, building.h, 0.12, building.w * ratio, building.h / 2, front + 0.035, this.materials.get("woodDark")));
          this.geo.box(group, `${building.id}-poutre-haute`, building.w, 0.14, 0.12, 0, building.h - 0.35, front + 0.035, this.materials.get("woodDark"));
        }
        if (building.roof === "gable" && !accessible) this.buildGableRoof(group, building, buildingIndex);
        else if (!accessible) {
          this.geo.box(group, `${building.id}-toit-plat`, building.w + 0.25, 0.16, building.d + 0.25, 0, building.h - 0.08, 0, this.materials.get("roof"));
          this.buildRoofDetails(group, building, buildingIndex);
        } else {
          this.geo.plane(group, `${building.id}-toit-acces-repere`, building.w - 0.3, building.d - 0.3, 0, building.h + 0.006, 0, this.materials.get("roof"));
        }
      });
    }

    buildGableRoof(group, building, seed) {
      const rise = Math.min(2.1, building.w * 0.24);
      const halfW = building.w / 2 + 0.28;
      const halfD = building.d / 2 + 0.28;
      const eave = building.h;
      const ridge = building.h + rise;
      const left = [
        { x: -halfW, y: eave, z: -halfD }, { x: 0, y: ridge, z: -halfD },
        { x: 0, y: ridge, z: halfD }, { x: -halfW, y: eave, z: halfD }
      ];
      const right = [
        { x: 0, y: ridge, z: -halfD }, { x: halfW, y: eave, z: -halfD },
        { x: halfW, y: eave, z: halfD }, { x: 0, y: ridge, z: halfD }
      ];
      this.geo.polygon(group, `${building.id}-pan-ouest`, left, this.materials.get("roof"), [0, 1, 2, 0, 2, 3]);
      this.geo.polygon(group, `${building.id}-pan-est`, right, this.materials.get("roof"), [0, 1, 2, 0, 2, 3]);
      [-1, 1].forEach((side) => {
        const z = side * building.d / 2;
        this.geo.polygon(group, `${building.id}-pignon-${side}`, [
          { x: -building.w / 2, y: eave, z }, { x: building.w / 2, y: eave, z }, { x: 0, y: ridge, z }
        ], this.materials.get(building.tint === "brick" ? "brick" : "plaster"), [0, 1, 2]);
      });
      this.geo.beam(group, `${building.id}-faitage`, { x: 0, y: ridge, z: -halfD }, { x: 0, y: ridge, z: halfD }, 0.09, this.materials.get("metalDark"), 6);
      this.buildRoofDetails(group, building, seed, rise);
    }

    buildRoofDetails(group, building, seed, rise = 0) {
      const x = building.w * 0.24;
      const roofY = building.h + Math.max(0, rise * (1 - Math.abs(x) / (building.w / 2)));
      this.geo.box(group, `${building.id}-cheminee`, 0.55, 1.25, 0.65, x, roofY + 0.55, -building.d * 0.18, this.materials.get("brick"));
      this.geo.box(group, `${building.id}-cheminee-chapeau`, 0.72, 0.14, 0.82, x, roofY + 1.2, -building.d * 0.18, this.materials.get("stoneDark"));
      if (seed % 2 === 0) {
        this.geo.verticalPlane(group, `${building.id}-lucarnes`, 0.8, 0.75, -building.w * 0.2, building.h + 0.45, building.d / 2 + 0.18, this.materials.get("window"));
      }
    }

    buildRooms() {
      Content.ROOMS.forEach((room) => {
        const roomGroup = this.group(room.id);
        const material = this.materials.get(room.material === "cathedral" ? "cathedral" : "wood");
        Content.roomWallSolids(room).forEach((solid) => {
          const center = solidCenter(solid);
          const mesh = this.geo.box(roomGroup, solid.id, solid.maxX - solid.minX, solid.maxY - solid.minY, solid.maxZ - solid.minZ, center.x, center.y, center.z, material);
          this.register(solid.id, mesh);
        });
        this.geo.surface(roomGroup, `${room.id}-sol-interieur`, [{ minX: room.x - room.w / 2, maxX: room.x + room.w / 2, minZ: room.z - room.d / 2, maxZ: room.z + room.d / 2 }], 0.018, this.materials.get(room.material === "cathedral" ? "cathedral" : "wood"), 2);
        if (room.id === "archives") {
          const rise = 1.25;
          const minX = room.x - room.w / 2 - 0.25;
          const maxX = room.x + room.w / 2 + 0.25;
          const minZ = room.z - room.d / 2 - 0.25;
          const maxZ = room.z + room.d / 2 + 0.25;
          this.geo.polygon(roomGroup, "archives-toit-ouest", [
            { x: minX, y: room.h, z: minZ }, { x: room.x, y: room.h + rise, z: minZ },
            { x: room.x, y: room.h + rise, z: maxZ }, { x: minX, y: room.h, z: maxZ }
          ], this.materials.get("roof"), [0, 1, 2, 0, 2, 3]);
          this.geo.polygon(roomGroup, "archives-toit-est", [
            { x: room.x, y: room.h + rise, z: minZ }, { x: maxX, y: room.h, z: minZ },
            { x: maxX, y: room.h, z: maxZ }, { x: room.x, y: room.h + rise, z: maxZ }
          ], this.materials.get("roof"), [0, 1, 2, 0, 2, 3]);
        } else {
          for (let index = 0; index < 6; index += 1) {
            const z = room.z - room.d / 2 + 2 + index * 3.6;
            [-1, 1].forEach((side) => {
              const x = room.x + side * (room.w / 2 - 0.28);
              this.geo.cylinder(roomGroup, `nef-colonne-${index}-${side}`, 0.28, room.h, x, room.h / 2, z, this.materials.get("cathedral"), 8);
              this.geo.torus(roomGroup, `nef-arc-${index}-${side}`, 0.65, 0.08, x, room.h - 0.55, z, this.materials.get("stoneDark"), Math.PI);
            });
          }
          for (let index = 0; index < 4; index += 1) {
            this.geo.verticalPlane(roomGroup, `nef-vitrail-${index}`, 1.1, 2.1, room.x + (index % 2 ? 1 : -1) * (room.w / 2 - 0.03), 3.1, room.z - 6 + Math.floor(index / 2) * 10, this.materials.get("window"), index % 2 ? -Math.PI / 2 : Math.PI / 2);
          }
          this.geo.verticalPlane(roomGroup, "nef-banniere", 2.2, 3.6, room.x, 3.4, room.z - room.d / 2 + 0.03, this.materials.get("banner"));
        }
      });
    }

    buildPlatforms() {
      Content.PLATFORMS.forEach((platform, index) => {
        const width = platform.maxX - platform.minX;
        const depth = platform.maxZ - platform.minZ;
        const x = (platform.minX + platform.maxX) / 2;
        const z = (platform.minZ + platform.maxZ) / 2;
        const group = this.group(platform.id);
        const material = this.materials.get(platform.material === "cathedralRoof" ? "cathedralRoof" : platform.material);
        this.geo.box(group, `${platform.id}-dalle`, width, 0.16, depth, x, platform.y - 0.08, z, material);
        this.geo.surface(group, `${platform.id}-surface`, [{ minX: platform.minX, maxX: platform.maxX, minZ: platform.minZ, maxZ: platform.maxZ }], platform.y + 0.002, material, 2);
        const alongX = width > depth;
        const length = alongX ? width : depth;
        const beams = Math.max(2, Math.ceil(length / 3));
        for (let beam = 0; beam <= beams; beam += 1) {
          const ratio = beam / beams;
          const bx = alongX ? platform.minX + width * ratio : x;
          const bz = alongX ? z : platform.minZ + depth * ratio;
          if (platform.y > 1) {
            this.geo.beam(group, `${platform.id}-support-${beam}`, { x: bx, y: Math.max(-3, platform.y - 2.2), z: bz }, { x: bx, y: platform.y - 0.16, z: bz }, 0.09, this.materials.get("metalDark"), 6);
          }
        }
        if (platform.material === "wood") {
          for (let rail = 0; rail < Math.ceil(length / 1.4); rail += 1) {
            const ratio = rail / Math.max(1, Math.ceil(length / 1.4) - 1);
            const rx = alongX ? platform.minX + width * ratio : platform.minX + 0.08;
            const rz = alongX ? platform.minZ + 0.08 : platform.minZ + depth * ratio;
            this.geo.box(group, `${platform.id}-lame-${rail}`, alongX ? 0.08 : width, 0.07, alongX ? depth : 0.08, rx, platform.y + 0.035, rz, this.materials.get("woodDark"));
          }
        }
        if (index % 3 === 0 && platform.y >= 5) {
          this.geo.verticalPlane(group, `${platform.id}-fanion`, 0.65, 1.1, platform.minX + 0.35, platform.y + 0.55, platform.minZ + 0.35, this.materials.get("banner"), Math.PI / 2);
        }
      });
    }

    buildRamps() {
      Content.RAMPS.forEach((ramp) => {
        const group = this.group(ramp.id);
        const points = [
          { x: ramp.minX, z: ramp.minZ }, { x: ramp.maxX, z: ramp.minZ },
          { x: ramp.maxX, z: ramp.maxZ }, { x: ramp.minX, z: ramp.maxZ }
        ].map((point) => ({ x: point.x, y: Content.rampHeight(ramp, point.x, point.z) + 0.015, z: point.z }));
        this.geo.polygon(group, `${ramp.id}-surface`, points, this.materials.get(ramp.sewer ? "stone" : "wood"), [0, 2, 1, 0, 3, 2]);
        const length = ramp.axis === "z" ? ramp.maxZ - ramp.minZ : ramp.maxX - ramp.minX;
        const count = Math.max(2, Math.ceil(length / 0.55));
        for (let index = 0; index <= count; index += 1) {
          const ratio = index / count;
          const x = ramp.axis === "x" ? ramp.minX + (ramp.maxX - ramp.minX) * ratio : (ramp.minX + ramp.maxX) / 2;
          const z = ramp.axis === "z" ? ramp.minZ + (ramp.maxZ - ramp.minZ) * ratio : (ramp.minZ + ramp.maxZ) / 2;
          const y = Content.rampHeight(ramp, x, z);
          this.geo.box(group, `${ramp.id}-marche-${index}`, ramp.axis === "z" ? ramp.maxX - ramp.minX : 0.09, 0.055, ramp.axis === "z" ? 0.09 : ramp.maxZ - ramp.minZ, x, y + 0.035, z, this.materials.get("stoneDark"));
        }
        [-1, 1].forEach((side) => {
          const start = ramp.axis === "z" ? { x: side < 0 ? ramp.minX : ramp.maxX, z: ramp.minZ } : { x: ramp.minX, z: side < 0 ? ramp.minZ : ramp.maxZ };
          const end = ramp.axis === "z" ? { x: start.x, z: ramp.maxZ } : { x: ramp.maxX, z: start.z };
          this.geo.beam(group, `${ramp.id}-limon-${side}`, { x: start.x, y: Content.rampHeight(ramp, start.x, start.z) - 0.12, z: start.z }, { x: end.x, y: Content.rampHeight(ramp, end.x, end.z) - 0.12, z: end.z }, 0.11, this.materials.get("metalDark"), 6);
        });
      });
    }

    buildSewers() {
      Content.SEWER_RECTS.forEach((rect) => {
        const group = this.group(rect.id);
        this.geo.surface(group, `${rect.id}-sol`, [rect], rect.y, this.materials.get("mud"), 2);
        const channel = { minX: rect.minX + 0.8, maxX: rect.maxX - 0.8, minZ: rect.minZ + 0.8, maxZ: rect.maxZ - 0.8 };
        if (channel.maxX > channel.minX && channel.maxZ > channel.minZ) this.geo.surface(group, `${rect.id}-canal`, [channel], rect.y + 0.025, this.materials.get("sewerWater"), 2);
      });
      const walls = [
        { id: "egout-mur-est-externe", minX: 49, maxX: 49.35, minZ: -18, maxZ: 18 },
        { id: "egout-mur-est-nord", minX: 41, maxX: 49.35, minZ: -18.35, maxZ: -18 },
        { id: "egout-mur-est-ouest-a", minX: 40.65, maxX: 41, minZ: -18, maxZ: 6 },
        { id: "egout-mur-est-ouest-b", minX: 40.65, maxX: 41, minZ: 14, maxZ: 18 },
        { id: "egout-mur-sud-nord", minX: -41, maxX: 41, minZ: 5.65, maxZ: 6 },
        { id: "egout-mur-sud-sud", minX: -41, maxX: 41, minZ: 14, maxZ: 14.35 },
        { id: "egout-mur-marche-ouest", minX: -47.35, maxX: -47, minZ: 6, maxZ: 18 },
        { id: "egout-mur-marche-est", minX: -41, maxX: -40.65, minZ: 14, maxZ: 18 },
        { id: "egout-mur-marche-nord", minX: -47.35, maxX: -40.65, minZ: 18, maxZ: 18.35 }
      ];
      walls.forEach((wall) => {
        const center = solidCenter({ ...wall, minY: -3, maxY: 0 });
        this.geo.box(this.root, wall.id, wall.maxX - wall.minX, 3, wall.maxZ - wall.minZ, center.x, -1.5, center.z, this.materials.get("stone"));
      });
      for (let index = 0; index < 13; index += 1) {
        const x = -45 + index * 7.2;
        this.geo.torus(this.root, `egout-arceau-${index}`, 1.55, 0.12, x, -1.45, 10, this.materials.get("stoneDark"), Math.PI);
        this.geo.box(this.root, `egout-arceau-base-${index}`, 0.28, 2.8, 0.35, x - 1.45, -1.6, 10, this.materials.get("stoneDark"));
      }
      for (let index = 0; index < 8; index += 1) {
        const z = -15 + index * 4;
        this.geo.beam(this.root, `egout-tuyau-${index}`, { x: 48.6, y: -1.1, z }, { x: 48.6, y: -1.1, z: z + 3.8 }, 0.11, this.materials.get("metal"), 8);
      }
      const dripPositions = new Float32Array(90 * 3);
      for (let index = 0; index < 90; index += 1) {
        dripPositions[index * 3] = -46 + Textures.hash(index, 1, 101) * 94;
        dripPositions[index * 3 + 1] = -2.8 + Textures.hash(index, 2, 102) * 2.6;
        dripPositions[index * 3 + 2] = 6.4 + Textures.hash(index, 3, 103) * 7.2;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(dripPositions, 3));
      const drops = new THREE.Points(geometry, new THREE.PointsMaterial({ color: new THREE.Color(PALETTE.metal), size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
      drops.name = "egout-gouttes";
      this.root.add(drops);
      this.sewerDrops = drops;
    }

    buildFountain() {
      const group = this.group("fontaine", this.root, 0, 0, 0);
      this.geo.cylinder(group, "fontaine-base", 2.25, 0.35, 0, 0.175, 0, this.materials.get("stone"), 8);
      for (let index = 0; index < 8; index += 1) {
        const angle = index * Math.PI / 4;
        const x = Math.sin(angle) * 1.95;
        const z = Math.cos(angle) * 1.95;
        this.geo.box(group, `fontaine-bord-${index}`, 1.55, 0.8, 0.32, x, 0.75, z, this.materials.get("stone"), angle);
      }
      const blackWater = this.geo.circle(group, "fontaine-sang-noir", 1.72, 1.72, 0, 0.47, 0, this.materials.get("blackPuddle"));
      this.dynamic.set("fontaine-sang-noir", blackWater);
      this.geo.cylinder(group, "fontaine-pied", 0.42, 1.15, 0, 0.575, 0, this.materials.get("stoneDark"), 8);
      this.geo.cylinder(group, "fontaine-statue", 0.32, 1.8, 0, 1.85, 0, this.materials.get("metalDark"), 6, 0.55);
      this.geo.sphere(group, "fontaine-tete", 0.28, 0, 2.85, 0, this.materials.get("stoneDark"), 1.1);
      this.geo.beam(group, "fontaine-lame", { x: 0.15, y: 1.5, z: 0 }, { x: 0.85, y: 2.65, z: 0 }, 0.055, this.materials.get("metal"), 6);
      this.puddles.push(blackWater);
    }

    buildProps() {
      Content.PROPS.forEach((prop) => {
        const group = this.group(prop.id, this.root, prop.x, 0, prop.z);
        if (prop.type === "poster") {
          [-1, 1].forEach((side) => this.geo.box(group, `${prop.id}-poteau-${side}`, 0.12, prop.h + 0.25, 0.12, 0, (prop.h + 0.25) / 2, side * (prop.d / 2 - 0.08), this.materials.get("woodDark")));
          this.geo.verticalPlane(group, `${prop.id}-affiche`, prop.d, prop.h, 0, prop.h / 2, 0, this.materials.get("poster"), Math.PI / 2);
          this.geo.box(group, `${prop.id}-traverse`, 0.16, 0.12, prop.d + 0.2, 0, prop.h + 0.12, 0, this.materials.get("woodDark"));
        } else if (prop.type === "stall") {
          this.geo.box(group, `${prop.id}-comptoir`, prop.w, 0.85, prop.d, 0, 0.425, 0, this.materials.get("wood"));
          [-1, 1].forEach((side) => {
            this.geo.box(group, `${prop.id}-montant-${side}`, 0.12, prop.h, 0.12, side * (prop.w / 2 - 0.15), prop.h / 2, 0, this.materials.get("woodDark"));
          });
          this.geo.box(group, `${prop.id}-auvent`, prop.w + 0.35, 0.12, prop.d + 0.45, 0, prop.h, 0, this.materials.get(prop.color === "cloth" ? "fabric" : "wood"), 0.08);
          for (let index = 0; index < 5; index += 1) this.geo.sphere(group, `${prop.id}-marechandise-${index}`, 0.13, -prop.w * 0.35 + index * prop.w * 0.17, 0.98, 0, this.materials.get(index % 2 ? "clothLight" : "skin"), 0.75);
        } else if (prop.type === "weaponRack") {
          this.geo.box(group, `${prop.id}-structure`, prop.w, prop.h, prop.d, 0, prop.h / 2, 0, this.materials.get("woodDark"));
          for (let index = 0; index < 4; index += 1) {
            const x = -prop.w * 0.36 + index * prop.w * 0.24;
            this.geo.beam(group, `${prop.id}-lame-${index}`, { x, y: 0.35, z: prop.d / 2 + 0.08 }, { x, y: prop.h + 0.55, z: prop.d / 2 + 0.08 }, 0.035, this.materials.get("metalLight"), 6);
            this.geo.box(group, `${prop.id}-garde-${index}`, 0.38, 0.06, 0.08, x, 0.85, prop.d / 2 + 0.08, this.materials.get("metalDark"));
          }
        }
      });
    }

    buildDetails() {
      const initial = Core.createInitialState();
      const dynamicIds = new Set(["noeud-de-chair-socle", "page-colosse-socle", "fioles-colosse-socle", "sortie-palais-verrou", "raccourci-egout-aqueduc", "raccourci-egout-marche", "raccourci-toits-cathedrale"]);
      Content.getDetailSolids(initial).forEach((solid) => {
        if (dynamicIds.has(solid.id) || Content.PROPS.some((prop) => prop.type === "poster" && prop.id === solid.id)) return;
        this.buildDetailSolid(solid);
      });
      ["noeud-de-chair-socle", "page-colosse-socle", "fioles-colosse-socle", "sortie-palais-verrou", "raccourci-egout-aqueduc", "raccourci-egout-marche", "raccourci-toits-cathedrale"].forEach((id) => {
        const solid = Content.getDetailSolids(initial).find((item) => item.id === id) || this.dynamicSolidDefinition(id);
        const object = this.buildDetailSolid(solid);
        this.dynamic.set(id, object);
      });
      this.buildBellTowers();
      this.buildValve();
      this.buildInteractionObjects();
      this.buildShortcutGates();
    }

    dynamicSolidDefinition(id) {
      const definitions = {
        "noeud-de-chair-socle": { id, kind: "circle", x: 0, z: -45, radius: 0.55, minY: 0, maxY: 1 },
        "page-colosse-socle": { id, kind: "circle", x: 43, z: 7, radius: 0.35, minY: -3, maxY: -1.8 },
        "fioles-colosse-socle": { id, kind: "circle", x: 45, z: 7, radius: 0.45, minY: -3, maxY: -2 },
        "sortie-palais-verrou": { id, minX: -2.05, maxX: 2.05, minZ: 41.75, maxZ: 42.25, minY: 9, maxY: 12 },
        "raccourci-egout-aqueduc": { id, minX: 45, maxX: 49, minZ: -2.4, maxZ: -1.8, minY: 0, maxY: 3 },
        "raccourci-egout-marche": { id, minX: -47, maxX: -43, minZ: -2.4, maxZ: -1.8, minY: 0, maxY: 3 },
        "raccourci-toits-cathedrale": { id, minX: 41, maxX: 45, minZ: 21.7, maxZ: 22.3, minY: 6, maxY: 9 }
      };
      return definitions[id];
    }

    buildDetailSolid(solid) {
      const group = this.group(solid.id);
      if (solid.kind === "circle") {
        const height = solid.maxY - solid.minY;
        this.geo.cylinder(group, `${solid.id}-matiere`, solid.radius, height, solid.x, solid.minY + height / 2, solid.z, this.materials.get(solid.id.includes("citerne") ? "cathedral" : "stone"), 8);
      } else if (!solid.id.includes("raccourci") && solid.id !== "sortie-palais-verrou") {
        const center = solidCenter(solid);
        const material = solid.id.includes("etagere") ? "wood" : "stone";
        this.geo.box(group, `${solid.id}-matiere`, solid.maxX - solid.minX, solid.maxY - solid.minY, solid.maxZ - solid.minZ, center.x, center.y, center.z, this.materials.get(material));
      }
      if (solid.id.includes("raccourci") || solid.id === "sortie-palais-verrou") {
        const center = solidCenter(solid);
        const width = solid.maxX - solid.minX;
        const height = solid.maxY - solid.minY;
        [-1, 1].forEach((side) => {
          this.geo.box(group, `${solid.id}-montant-${side}`, 0.14, height + 0.15, 0.2, side < 0 ? solid.minX : solid.maxX, center.y, center.z, this.materials.get("metalDark"));
        });
        [-1, 1].forEach((side) => {
          this.geo.box(group, `${solid.id}-traverse-${side}`, width, 0.13, 0.2, center.x, center.y + side * (height / 2 - 0.08), center.z, this.materials.get("metal"));
        });
      }
      if (solid.id.includes("etagere")) {
        for (let index = 0; index < 7; index += 1) {
          const x = solid.minX + 0.12 + (index % 3) * 0.18;
          const y = solid.minY + 0.35 + Math.floor(index / 3) * 0.65;
          this.geo.box(group, `${solid.id}-livre-${index}`, 0.12, 0.42, Math.min(1.4, solid.maxZ - solid.minZ - 0.2), x, y, (solid.minZ + solid.maxZ) / 2, this.materials.get(index % 2 ? "fabric" : "brick"));
        }
      }
      return group;
    }

    buildBellTowers() {
      Content.BELLS.forEach((bell, index) => {
        const group = this.group(`${bell.id}-tour`, this.root, bell.position.x, 0, bell.position.z);
        [-1, 1].forEach((side) => {
          this.geo.box(group, `${bell.id}-poteau-${side}`, 0.18, 3.4, 0.18, side * 0.85, 1.7, 0, this.materials.get("woodDark"));
        });
        this.geo.box(group, `${bell.id}-poutre`, 2.1, 0.2, 0.25, 0, 3.35, 0, this.materials.get("woodDark"));
        const pivot = this.geo.group(group, `${bell.id}-pivot`, 0, 3.15, 0);
        this.geo.cylinder(pivot, `${bell.id}-corps`, 0.48, 0.72, 0, -0.42, 0, this.materials.get("bell"), 10, 0.55);
        this.geo.sphere(pivot, `${bell.id}-batteur`, 0.11, 0, -0.88, 0, this.materials.get("metalDark"));
        this.geo.beam(pivot, `${bell.id}-corde`, { x: 0, y: -0.75, z: 0 }, { x: 0, y: -2.35, z: 0 }, 0.025, this.materials.get("woodLight"), 6);
        this.bells.push({ pivot, index });
      });
    }

    buildValve() {
      const point = Content.INTERACTION_POINTS.valve;
      const group = this.group("vanne-aqueduc-mecanisme", this.root, point.x, 0, point.z);
      this.geo.beam(group, "vanne-tuyau-horizontal", { x: -2.2, y: 0.75, z: 0 }, { x: 2.2, y: 0.75, z: 0 }, 0.22, this.materials.get("metal"), 8);
      this.geo.beam(group, "vanne-tuyau-vertical", { x: 0, y: 0.1, z: 0 }, { x: 0, y: 1.45, z: 0 }, 0.16, this.materials.get("metalDark"), 8);
      const wheel = this.geo.group(group, "vanne-roue-pivot", 0, 1.35, 0);
      this.geo.torus(wheel, "vanne-roue", 0.52, 0.07, 0, 0, 0, this.materials.get("metalLight"));
      for (let index = 0; index < 4; index += 1) {
        const angle = index * Math.PI / 2;
        this.geo.beam(wheel, `vanne-rayon-${index}`, { x: 0, y: 0, z: 0 }, { x: Math.sin(angle) * 0.5, y: Math.cos(angle) * 0.5, z: 0 }, 0.035, this.materials.get("metalLight"), 6);
      }
      this.valveWheel = wheel;
    }

    buildInteractionObjects() {
      const order = this.group("ordre-royal-papier", this.root, -23, 1.07, -21);
      this.geo.plane(order, "ordre-royal-feuille", 0.65, 0.45, 0, 0, 0, this.materials.get("poster"), 0.2);
      const key = this.group("clef-abattoir-objet", this.root, 31, 1.16, 38);
      const keyRing = this.geo.torus(key, "clef-anneau", 0.18, 0.045, 0, 0, -0.2, this.materials.get("metalLight"));
      keyRing.rotation.x = Math.PI / 2;
      this.geo.box(key, "clef-tige", 0.07, 0.07, 0.55, 0, 0, 0.18, this.materials.get("metalLight"));
      this.geo.box(key, "clef-dent", 0.22, 0.07, 0.09, 0.08, 0, 0.43, this.materials.get("metalLight"));
      this.dynamic.set("clef-abattoir-objet", key);
      const relic = this.group("noeud-de-chair-objet", this.root, 0, 1.5, -45);
      this.geo.sphere(relic, "noeud-de-chair-coeur", 0.34, 0, 0, 0, this.materials.get("fleshNode"), 1.25);
      for (let index = 0; index < 5; index += 1) {
        const angle = index * Math.PI * 2 / 5;
        this.geo.beam(relic, `noeud-veine-${index}`, { x: 0, y: 0, z: 0 }, { x: Math.sin(angle) * 0.55, y: Math.cos(angle) * 0.45, z: Math.cos(angle) * 0.35 }, 0.045, this.materials.get("black"), 6);
      }
      this.dynamic.set("noeud-de-chair-objet", relic);
      const cisternWater = this.geo.circle(this.root, "citerne-sang-noir", 0.82, 0.82, 38, 7.112, 18, this.materials.get("blackPuddle"));
      this.dynamic.set("citerne-sang-noir", cisternWater);
      this.puddles.push(cisternWater);
      const page = this.group("page-colosse-objet", this.root, 43, -1.77, 7);
      this.geo.plane(page, "page-colosse-feuille", 0.48, 0.62, 0, 0, 0, this.materials.get("poster"), 0.18);
      this.dynamic.set("page-colosse-objet", page);
      const flasks = this.group("fioles-colosse-objets", this.root, 45, -1.825, 7);
      for (let index = 0; index < 2; index += 1) {
        this.geo.cylinder(flasks, `fiole-${index}`, 0.12, 0.35, (index - 0.5) * 0.28, 0, 0, this.materials.get("lantern"), 8);
      }
      this.dynamic.set("fioles-colosse-objets", flasks);
      const exitArch = this.group("sortie-palais-arche", this.root, 0, 9, 42);
      this.geo.box(exitArch, "sortie-palais-linteau", 5.4, 0.45, 0.65, 0, 3.1, 0, this.materials.get("cathedral"));
      this.geo.verticalPlane(exitArch, "sortie-palais-banniere", 1.4, 1.8, 0, 2.25, 0.34, this.materials.get("banner"));
    }

    buildShortcutGates() {
      const caserne = this.group("raccourci-caserne", this.root, -17, 0, -11);
      for (let index = 0; index < 8; index += 1) this.geo.box(caserne, `raccourci-caserne-barre-${index}`, 0.12, 3, 0.16, -1.75 + index * 0.5, 1.5, 0, this.materials.get("metalDark"));
      this.geo.box(caserne, "raccourci-caserne-traverse", 4, 0.16, 0.2, 0, 1.25, 0, this.materials.get("metal"));
      this.dynamic.set("raccourci-caserne", caserne);
      ["raccourci-egout-aqueduc", "raccourci-egout-marche", "raccourci-toits-cathedrale", "sortie-palais-verrou"].forEach((id) => {
        const existing = this.logical.get(id);
        if (!existing) return;
        const solid = this.dynamicSolidDefinition(id);
        const center = solidCenter(solid);
        const width = solid.maxX - solid.minX;
        const height = solid.maxY - solid.minY;
        for (let index = 0; index < Math.ceil(width / 0.45); index += 1) {
          const x = solid.minX + 0.2 + index * 0.45;
          this.geo.box(existing, `${id}-grille-${index}`, 0.09, height, 0.12, x, center.y, center.z, this.materials.get("metalDark"));
        }
      });
      const barricade = this.group("barricade", this.root, -17, 0, 13);
      for (let index = 0; index < 7; index += 1) {
        this.geo.box(barricade, `barricade-planche-${index}`, 4.2, 0.22, 0.18, 0, 0.35 + index * 0.28, (index % 2 - 0.5) * 0.35, this.materials.get("wood"), (index % 2 ? 1 : -1) * 0.08);
      }
      [-1, 1].forEach((side) => this.geo.box(barricade, `barricade-pied-${side}`, 0.22, 2.2, 1.1, side * 1.65, 1.1, 0, this.materials.get("woodDark"), side * 0.18));
      this.dynamic.set("barricade", barricade);
    }

    buildArena() {
      const floor = { minX: -13, maxX: 13, minZ: -57, maxZ: -33 };
      this.geo.surface(this.root, "abattoir-sol", [floor], 0.022, this.materials.get("mud"), 2);
      const walls = Content.getSolids(Core.createInitialState()).filter((solid) => solid.id.startsWith("abattoir-") && solid.kind === "wall");
      walls.forEach((solid) => {
        const center = solidCenter(solid);
        const mesh = this.geo.box(this.root, solid.id, solid.maxX - solid.minX, solid.maxY - solid.minY, solid.maxZ - solid.minZ, center.x, center.y, center.z, this.materials.get("brick"));
        this.register(solid.id, mesh);
        for (let index = 0; index < 4; index += 1) {
          const y = 1.2 + index * 1.8;
          this.geo.box(this.root, `${solid.id}-contrefort-${index}`, solid.maxX - solid.minX + 0.15, 0.16, solid.maxZ - solid.minZ + 0.15, center.x, y, center.z, this.materials.get("stoneDark"));
        }
      });
      Content.ARENA.tables.forEach((table) => {
        const center = solidCenter(table);
        const group = this.group(table.id);
        this.geo.box(group, `${table.id}-plateau`, table.maxX - table.minX, 0.18, table.maxZ - table.minZ, center.x, 1.01, center.z, this.materials.get("wood"));
        [[table.minX + 0.25, table.minZ + 0.25], [table.maxX - 0.25, table.minZ + 0.25], [table.minX + 0.25, table.maxZ - 0.25], [table.maxX - 0.25, table.maxZ - 0.25]].forEach((point, index) => {
          this.geo.box(group, `${table.id}-pied-${index}`, 0.16, 1, 0.16, point[0], 0.5, point[1], this.materials.get("woodDark"));
        });
        const trace = this.geo.circle(group, `${table.id}-trace-noire`, (table.maxX - table.minX) * 0.32, (table.maxZ - table.minZ) * 0.27, center.x, 1.111, center.z, this.materials.get("blackPuddle"), 0.3);
        this.puddles.push(trace);
      });
      for (let index = 0; index < 5; index += 1) {
        const z = -55 + index * 5;
        this.geo.beam(this.root, `abattoir-poutre-${index}`, { x: -13, y: 8.8, z }, { x: 13, y: 8.8, z }, 0.18, this.materials.get("woodDark"), 8);
      }
      Content.ARENA.hooks.forEach((hook, index) => {
        const group = this.group(hook.id, this.root, hook.position.x, hook.position.y, hook.position.z);
        const chainLength = 8.8 - hook.position.y;
        for (let link = 0; link < Math.ceil(chainLength / 0.28); link += 1) {
          const torus = this.geo.torus(group, `${hook.id}-maillon-${link}`, 0.11, 0.035, 0, link * 0.28, 0, this.materials.get("metalDark"));
          torus.rotation.y = link % 2 ? Math.PI / 2 : 0;
        }
        this.geo.torus(group, `${hook.id}-croc`, 0.42, 0.09, 0, -0.25, 0, this.materials.get("metalLight"), Math.PI * 1.45);
        this.hooks.push({ group, index, baseY: hook.position.y });
      });
      Content.ARENA.fires.forEach((position, index) => {
        const group = this.group(`feu-abattoir-${index}`, this.root, position.x, 0, position.z);
        this.geo.cylinder(group, `feu-abattoir-${index}-brasero`, 0.65, 0.35, 0, 0.175, 0, this.materials.get("metalDark"), 8);
        const flame = this.geo.verticalPlane(group, `feu-abattoir-${index}-flamme`, 1.25, 1.9, 0, 1.15, 0, this.materials.get(`fire${index % 3}`));
        this.fires.push({ group, flame, index });
      });
      const leftDoor = this.group("porte-abattoir-vantail-ouest", this.root, -2.5, 0, -33.25);
      const rightDoor = this.group("porte-abattoir-vantail-est", this.root, 2.5, 0, -33.25);
      this.geo.box(leftDoor, "porte-abattoir-panneau-ouest", 2.5, 5, 0.28, 1.25, 2.5, 0, this.materials.get("door"));
      this.geo.box(rightDoor, "porte-abattoir-panneau-est", 2.5, 5, 0.28, -1.25, 2.5, 0, this.materials.get("door"));
      [leftDoor, rightDoor].forEach((door, doorIndex) => {
        for (let index = 0; index < 4; index += 1) this.geo.box(door, `porte-abattoir-fer-${doorIndex}-${index}`, 2.35, 0.12, 0.34, doorIndex ? -1.25 : 1.25, 0.8 + index * 1.1, 0, this.materials.get("metalDark"));
      });
      this.leftDoor = leftDoor;
      this.rightDoor = rightDoor;
      this.register("porte-abattoir", this.geo.group(this.root, "porte-abattoir", 0, 0, -33.25));
      this.logical.get("porte-abattoir").add(leftDoor, rightDoor);
      this.leftDoor.position.set(-2.5, 0, 0);
      this.rightDoor.position.set(2.5, 0, 0);
    }

    buildAtmosphere() {
      const count = 420;
      const positions = new Float32Array(count * 3);
      for (let index = 0; index < count; index += 1) {
        positions[index * 3] = -50 + Textures.hash(index, 1, 111) * 100;
        positions[index * 3 + 1] = Textures.hash(index, 2, 112) * 18;
        positions[index * 3 + 2] = -58 + Textures.hash(index, 3, 113) * 108;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const rain = new THREE.Points(geometry, new THREE.PointsMaterial({ color: new THREE.Color(PALETTE.metal), size: 0.045, transparent: true, opacity: 0.42, depthWrite: false }));
      rain.name = "pluie-cite-noire";
      this.root.add(rain);
      this.rain = rain;
      for (let index = 0; index < 12; index += 1) {
        const fog = this.geo.plane(this.root, `brume-${index}`, 8 + index % 3 * 3, 3.5, -42 + index * 7.5, 0.15 + index * 0.005, -20 + (index % 4) * 15, this.materials.basic("fog", { opacity: 0.12, depthWrite: false }), index * 0.37);
        this.smoke.push({ object: fog, baseX: fog.position.x, seed: index });
      }
      const marketFire = this.group("feu-marche", this.root, -31, 0, 32);
      this.geo.cylinder(marketFire, "feu-marche-brasero", 0.55, 0.4, 0, 0.2, 0, this.materials.get("metalDark"), 8);
      const flame = this.geo.verticalPlane(marketFire, "feu-marche-flamme", 1.1, 1.7, 0, 1.1, 0, this.materials.get("fire1"));
      this.fires.push({ group: marketFire, flame, index: 6, always: true });
    }

    batchStaticMeshes() {
      this.root.updateMatrixWorld(true);
      const excluded = new Set([
        ...this.dynamic.values(),
        ...this.puddles,
        ...this.animated.map((item) => item.object),
        ...this.fires.map((item) => item.group),
        ...this.hooks.map((item) => item.group),
        ...this.bells.map((item) => item.pivot),
        ...this.smoke.map((item) => item.object),
        this.valveWheel,
        this.leftDoor,
        this.rightDoor,
        this.rain,
        this.sewerDrops
      ].filter(Boolean));
      const isExcluded = (object) => {
        let current = object;
        while (current && current !== this.root) {
          if (excluded.has(current) || current.userData.noBatch) return true;
          current = current.parent;
        }
        return false;
      };
      const groups = new Map();
      this.root.traverse((object) => {
        if (!object.isMesh || object.isInstancedMesh || !object.visible || isExcluded(object)) return;
        if (!object.geometry || !object.geometry.attributes.position || Array.isArray(object.material) || object.material.transparent) return;
        const key = object.material.uuid;
        if (!groups.has(key)) groups.set(key, { material: object.material, meshes: [] });
        groups.get(key).meshes.push(object);
      });
      const rootInverse = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
      let batchIndex = 0;
      groups.forEach((group) => {
        if (group.meshes.length < 2) return;
        const positions = [];
        const normals = [];
        const uvs = [];
        const indices = [];
        group.meshes.forEach((mesh) => {
          const geometry = geometryOrThrow(mesh);
          const matrix = rootInverse.clone().multiply(mesh.matrixWorld);
          const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
          const position = geometry.attributes.position;
          const normal = geometry.attributes.normal;
          const uv = geometry.attributes.uv;
          const offset = positions.length / 3;
          const vertex = new THREE.Vector3();
          const normalVector = new THREE.Vector3();
          for (let index = 0; index < position.count; index += 1) {
            vertex.fromBufferAttribute(position, index).applyMatrix4(matrix);
            positions.push(vertex.x, vertex.y, vertex.z);
            if (normal) {
              normalVector.fromBufferAttribute(normal, index).applyMatrix3(normalMatrix).normalize();
              normals.push(normalVector.x, normalVector.y, normalVector.z);
            } else {
              normals.push(0, 1, 0);
            }
            if (uv) uvs.push(uv.getX(index), uv.getY(index));
            else uvs.push(0, 0);
          }
          if (geometry.index) {
            for (let index = 0; index < geometry.index.count; index += 1) indices.push(offset + geometry.index.getX(index));
          } else {
            for (let index = 0; index < position.count; index += 1) indices.push(offset + index);
          }
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
        geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeBoundingSphere();
        const merged = new THREE.Mesh(geometry, group.material);
        merged.name = `batch-statique-${batchIndex}-${group.material.name}`;
        merged.receiveShadow = true;
        merged.userData.batchSourceCount = group.meshes.length;
        this.root.add(merged);
        group.meshes.forEach((mesh) => {
          mesh.visible = false;
          mesh.userData.batchedInto = merged.name;
        });
        this.batchStats.hiddenSources += group.meshes.length;
        this.batchStats.batches += 1;
        batchIndex += 1;
      });
      return this.batchStats;
    }

    computeStats() {
      let meshes = 0;
      let triangles = 0;
      let points = 0;
      let instances = 0;
      const isVisible = (object) => {
        let current = object;
        while (current) {
          if (!current.visible) return false;
          current = current.parent;
        }
        return true;
      };
      this.scene.traverse((object) => {
        if (!isVisible(object)) return;
        if (object.isPoints) {
          points += 1;
          return;
        }
        if (!object.isMesh) return;
        meshes += 1;
        const geometry = object.geometry;
        if (!geometry) return;
        const count = geometry.index ? geometry.index.count : (geometry.attributes.position ? geometry.attributes.position.count : 0);
        const instanceCount = object.isInstancedMesh ? object.count : 1;
        if (object.isInstancedMesh) instances += object.count;
        triangles += Math.floor(count / 3) * instanceCount;
      });
      this.stats = {
        meshes,
        triangles,
        points,
        instances,
        logicalIds: this.logical.size,
        textures: Object.keys(this.textures).length,
        batches: this.batchStats.batches,
        hiddenBatchSources: this.batchStats.hiddenSources
      };
      return this.stats;
    }

    sync(state, time, dt = 1 / 60) {
      this.lastState = state;
      const step = Math.min(0.05, Math.max(0, dt));
      const doorTarget = state.boss.active || state.boss.dead ? 1 : 0;
      this.doorOpen += (doorTarget - this.doorOpen) * Math.min(1, step * 5);
      if (Math.abs(doorTarget - this.doorOpen) < 0.001) this.doorOpen = doorTarget;
      if (this.leftDoor && this.rightDoor) {
        this.leftDoor.rotation.y = -this.doorOpen * Math.PI * 0.48;
        this.rightDoor.rotation.y = this.doorOpen * Math.PI * 0.48;
      }
      const waterTarget = state.valveOpen ? -1.05 : 0.08;
      this.waterLevel += (waterTarget - this.waterLevel) * Math.min(1, step * 2.5);
      const water = this.dynamic.get("riviere-courant");
      if (water) water.position.y = this.waterLevel;
      if (this.valveWheel) this.valveWheel.rotation.z += (state.valveOpen ? 1 : 0) * step * 2.5;
      this.bells.forEach((bell) => {
        const active = !state.bells[bell.index];
        bell.pivot.rotation.z = active ? Math.sin(time * 2.2 + bell.index) * 0.16 : 0.42;
      });
      this.hooks.forEach((hook) => {
        const target = state.boss.hooksLowered && state.boss.active && !state.boss.dead ? 2.8 : hook.baseY;
        hook.group.position.y += (target - hook.group.position.y) * Math.min(1, step * 3.5);
      });
      this.fires.forEach((fire) => {
        const active = fire.always || (state.boss.active && !state.boss.dead && fire.index < state.boss.fireZoneCount);
        fire.flame.visible = active;
        if (active) {
          const frame = Math.floor(time * 12 + fire.index) % 3;
          fire.flame.material = this.materials.get(`fire${frame}`);
          fire.flame.scale.y = 1.7 + Math.sin(time * 9 + fire.index) * 0.18;
          fire.flame.rotation.y = Math.sin(time * 2.1 + fire.index) * 0.25;
        }
      });
      const visibility = {
        "fontaine-sang-noir": !state.riteCompleted,
        "citerne-sang-noir": !state.riteCompleted,
        "clef-abattoir-objet": !state.hasKey,
        "noeud-de-chair-socle": state.boss.dead && !state.relicRecovered,
        "noeud-de-chair-objet": state.boss.dead && !state.relicRecovered,
        "page-colosse-socle": state.colosseDefeated && !state.colosseLoreRead,
        "page-colosse-objet": state.colosseDefeated && !state.colosseLoreRead,
        "fioles-colosse-socle": state.colosseDefeated && !state.colosseRefillUsed,
        "fioles-colosse-objets": state.colosseDefeated && !state.colosseRefillUsed,
        "raccourci-caserne": !state.shortcuts.includes("caserne-fontaine"),
        "raccourci-egout-aqueduc": !state.shortcuts.includes("egout-aqueduc-marche"),
        "raccourci-egout-marche": !state.shortcuts.includes("egout-aqueduc-marche"),
        "raccourci-toits-cathedrale": !state.shortcuts.includes("toits-cathedrale-citerne"),
        "sortie-palais-verrou": !state.exitUnlocked,
        "barricade": !state.barricadeBroken
      };
      Object.entries(visibility).forEach(([id, visible]) => {
        const object = this.dynamic.get(id) || this.logical.get(id);
        if (object) object.visible = visible;
      });
      this.puddles.forEach((puddle) => {
        if (puddle === this.dynamic.get("fontaine-sang-noir") || puddle === this.dynamic.get("citerne-sang-noir")) return;
        puddle.visible = !state.riteCompleted;
      });
      if (this.fountainLight) this.fountainLight.color.set(state.riteCompleted ? PALETTE.metalLight : PALETTE.clothLight);
      this.animated.forEach((item) => {
        if (item.type === "current") item.object.position.x = item.baseX + Math.sin(time * 1.7 + item.seed) * 0.7;
      });
      this.smoke.forEach((item) => {
        item.object.position.x = item.baseX + Math.sin(time * 0.12 + item.seed) * 2.2;
        item.object.rotation.z = Math.sin(time * 0.18 + item.seed) * 0.08;
      });
      if (this.rain) {
        const attribute = this.rain.geometry.attributes.position;
        for (let index = 0; index < attribute.count; index += 1) {
          let y = attribute.getY(index) - step * (8 + index % 5);
          if (y < 0) y += 18;
          attribute.setY(index, y);
        }
        attribute.needsUpdate = true;
      }
      if (this.sewerDrops) this.sewerDrops.rotation.y = Math.sin(time * 0.1) * 0.02;
      return { doorOpen: this.doorOpen, waterLevel: this.waterLevel };
    }

    setDebugVisible(visible) {
      this.root.traverse((object) => {
        if (object.userData && object.userData.debugHelper) object.visible = visible;
      });
    }
  }

  return { World, PALETTE, GEOMETRY_ASSETS, TEXTURED, GeometryFactory, createMaterialLibrary, inside, solidCenter };
});
