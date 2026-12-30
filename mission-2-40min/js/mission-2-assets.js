// Assets procéduraux provisoires de la mission 2. Toutes les textures passent
// par pixelTexture() puis px(). Aucune planche numérisée n'est modifiée.
(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./mission-2-content.js"),
      require("./mission-2-world.js"),
      require("./mission-2-simulation.js"),
      null,
      null,
      null,
      null
    );
  } else {
    root.GalliaMission2Assets = factory(
      root.GalliaMission2Content,
      root.GalliaMission2World,
      root.GalliaMission2Simulation,
      root.THREE,
      root.pixelTexture,
      root.px,
      root.noise
    );
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (CONTENT, WORLD, SIM, THREE, pixelTexture, px, noise) {
  "use strict";

  const COLOURS = Object.freeze({
    black: "#000000",
    night: "#050811",
    dark: "#090d12",
    deep: "#11141b",
    charcoal: "#1c1d25",
    stoneDark: "#293039",
    stone: "#383d46",
    stoneMid: "#565c60",
    stoneLight: "#747875",
    ash: "#90827e",
    pale: "#afafb5",
    white: "#ffffff",
    walkable: "#d2d0d0",
    earth: "#1c1816",
    woodDark: "#302822",
    wood: "#58483a",
    leather: "#6f5040",
    skin: "#ac8368",
    skinLight: "#d3bdae",
    greenDark: "#1d2424",
    green: "#4b5848",
    eye: "#b52a2d",
    eyeDark: "#6f1518",
    fireDark: "#7e2d18",
    fire: "#c84c1d",
    fireLight: "#ffb34d",
    firePale: "#ffe0a0",
    groundDark: "#303741",
    groundMid: "#454c52",
    woodMid: "#44382e",
    woodLight: "#886a58"
  });

  const SURFACE_PALETTE = Object.freeze([
    COLOURS.black, COLOURS.night, COLOURS.dark, COLOURS.deep, COLOURS.charcoal,
    COLOURS.stoneDark, COLOURS.stone, COLOURS.stoneMid, COLOURS.stoneLight,
    // white et walkable sont des multiplicateurs de matériau, jamais des pixels.
    COLOURS.ash, COLOURS.pale, COLOURS.earth, COLOURS.woodDark,
    COLOURS.wood, COLOURS.leather, COLOURS.skin, COLOURS.skinLight,
    COLOURS.greenDark, COLOURS.green, COLOURS.groundDark, COLOURS.groundMid,
    COLOURS.woodMid, COLOURS.woodLight
  ]);
  const FIRE_PALETTE = Object.freeze([
    COLOURS.black, COLOURS.fireDark, COLOURS.fire, COLOURS.fireLight, COLOURS.firePale
  ]);
  const CHARACTER_EXISTING_PALETTE = Object.freeze([COLOURS.eye, COLOURS.eyeDark]);

  const ASSET_DECLARATIONS = Object.freeze([
    Object.freeze({ key: "mission-2-surfaces", raster: [64, 64], family: "surface", palette: SURFACE_PALETTE, source: "Textures procédurales mission-2-assets.js" }),
    Object.freeze({ key: "mission-2-fire", raster: [32, 32], family: "fire", palette: FIRE_PALETTE, source: "Textures procédurales mission-2-assets.js" }),
    Object.freeze({ key: "mission-2-actors", raster: [48, 80], family: "surface+existing-character-eyes", palette: SURFACE_PALETTE.concat(CHARACTER_EXISTING_PALETTE), source: "Sprites procéduraux mission-2-assets.js", status: "DECLARATION MANIFESTE BLOQUEE PAR L’ARBITRAGE DES ROUGES EXISTANTS" }),
    Object.freeze({ key: "mission-2-choeur-ecorche", raster: [64, 80], family: "surface+fire+existing-character-eyes", palette: SURFACE_PALETTE.concat(FIRE_PALETTE, CHARACTER_EXISTING_PALETTE), source: "Sprite procédural mission-2-assets.js", status: "DECLARATION MANIFESTE BLOQUEE PAR L’ARBITRAGE DES ROUGES EXISTANTS" }),
    Object.freeze({ key: "mission-2-sang-noir", raster: [16, 16], family: "strict-black", palette: [COLOURS.black], source: "Calques procéduraux mission-2-assets.js" }),
    Object.freeze({ key: "mission-2-zone-geometry", raster: null, family: "surface+fire", palette: SURFACE_PALETTE.concat(FIRE_PALETTE), source: "Géométries procédurales mission-2-assets.js" }),
    Object.freeze({ key: "mission-2-props-pages", raster: [16, 16], family: "surface", palette: SURFACE_PALETTE, source: "Pages et props procéduraux mission-2-assets.js" })
  ]);

  function headlessAssets() {
    return Object.freeze({
      mode: "headless",
      setActive() {},
      sync() {},
      handleEvent() {},
      onLanternChanged() {},
      getDeclarations: () => ASSET_DECLARATIONS
    });
  }

  function createMission2Assets(scene, camera, options = {}) {
    const T = options.THREE || THREE;
    const textureFactory = options.pixelTexture || pixelTexture;
    const pixel = options.px || px;
    const floorNoise = options.noise || noise;
    const floorBayer = options.bayer4x4 || (typeof DA_MANIFEST !== "undefined" ? DA_MANIFEST.bayer4x4 : null);
    if (!T || !scene || !camera || typeof textureFactory !== "function" || typeof pixel !== "function" || typeof document === "undefined") {
      return headlessAssets();
    }

    const rootGroup = new T.Group();
    rootGroup.name = "mission-2-root";
    scene.add(rootGroup);
    rootGroup.visible = false;
    const zoneRoots = new Map();
    const targetViews = new Map();
    const actorViews = new Map();
    const particles = [];
    let active = false;
    let lanternOn = true;
    let savedFog = null;
    let savedBackground = null;
    let atmosphereSaved = false;
    let particleCursor = 0;
    let veinSprite = null;

    const ambient = new T.AmbientLight(COLOURS.stoneLight, 0.42);
    const directional = new T.DirectionalLight(COLOURS.pale, 0.48);
    directional.position.set(-4, 10, 6);
    const lantern = new T.PointLight(COLOURS.fireLight, 1.15, 13, 1.7);
    rootGroup.add(ambient, directional, lantern);

    function material(color, options = {}) {
      return new T.MeshLambertMaterial(Object.assign({ color }, options));
    }

    function basicMaterial(color, options = {}) {
      return new T.MeshBasicMaterial(Object.assign({ color }, options));
    }

    function makeTexture(key, width, height, draw) {
      return textureFactory(key, width, height, (context) => {
        draw(context, width, height);
      });
    }

    function surfaceTexture(kind, walkable = false) {
      const key = "m2-" + kind + (walkable ? "-floor" : "");
      return makeTexture(key, 64, 64, (context) => {
        if (walkable) {
          if (typeof floorNoise !== "function" || !Array.isArray(floorBayer)) {
            throw new Error("Bruit ou Bayer absent pour les planchers de mission 2");
          }
          if (kind === "wood") {
            for (let y = 0; y < 64; y += 1) {
              for (let x = 0; x < 64; x += 1) {
                const bayer = floorBayer[y & 3][x & 3];
                const value = floorNoise(x * 17 + y * 31 + x * y * 0.07 + 11);
                let color = COLOURS.leather;
                if (value < 0.30 && bayer < 6) color = COLOURS.wood;
                if (value > 0.70 && bayer > 9) color = COLOURS.woodLight;
                if ((x * 13 + y * 7) % 37 === 0 && bayer > 11) color = COLOURS.woodLight;
                pixel(context, color, x, y);
              }
            }
            for (let x = 0; x < 64; x += 16) pixel(context, COLOURS.woodMid, x, 0, 1, 64);
            return;
          }
          for (let y = 0; y < 64; y += 1) {
            for (let x = 0; x < 64; x += 1) {
              const bayer = floorBayer[y & 3][x & 3];
              const value = floorNoise(x * 17 + y * 31 + x * y * 0.07 + 11);
              let color = COLOURS.stone;
              if (value < 0.30 && bayer < 6) color = COLOURS.groundDark;
              if (value > 0.70 && bayer > 9) color = COLOURS.groundMid;
              if ((x * 13 + y * 7) % 37 === 0 && bayer > 11) color = COLOURS.stoneMid;
              pixel(context, color, x, y);
            }
          }
          return;
        }
        const base = kind === "wood" ? COLOURS.woodDark : kind === "mud" ? COLOURS.earth : kind === "metal" ? COLOURS.stoneDark : COLOURS.stone;
        const detail = kind === "wood" ? COLOURS.wood : kind === "mud" ? COLOURS.woodDark : kind === "metal" ? COLOURS.stoneMid : COLOURS.stoneMid;
        pixel(context, base, 0, 0, 64, 64);
        for (let y = 0; y < 64; y += 4) {
          for (let x = 0; x < 64; x += 4) {
            const value = (x * 17 + y * 31 + x * y) % 23;
            if (value < 5) pixel(context, detail, x, y, value % 3 + 1, 1);
            if (value === 11) pixel(context, COLOURS.deep, x + 1, y + 2, 2, 1);
          }
        }
        if (kind === "wood") {
          for (let x = 0; x < 64; x += 16) pixel(context, COLOURS.black, x, 0, 1, 64);
        } else if (kind === "stone") {
          for (let y = 0; y < 64; y += 16) pixel(context, COLOURS.stoneDark, 0, y, 64, 1);
        }
      });
    }

    function fireTexture(key, shape) {
      return makeTexture(key, 32, 32, (context) => {
        for (let y = 0; y < 32; y += 1) {
          for (let x = 0; x < 32; x += 1) {
            const dx = x - 15.5;
            const dy = y - 17;
            const radius = Math.hypot(dx, dy * 0.72);
            const tongue = Math.abs(dx) < 3 + y * 0.15 && y < 15;
            if (radius < 12 || tongue) {
              const color = radius < 4 ? COLOURS.firePale : radius < 8 ? COLOURS.fireLight : radius < 11 ? COLOURS.fire : COLOURS.fireDark;
              pixel(context, color, x, y);
            }
          }
        }
        if (shape === "resonator") {
          pixel(context, COLOURS.black, 14, 3, 4, 26);
          pixel(context, COLOURS.firePale, 15, 6, 2, 18);
        }
      });
    }

    function bloodTexture(key, stage, vein) {
      return makeTexture(key, 16, 16, (context) => {
        if (vein) {
          const points = [[8, 0], [8, 3], [6, 5], [7, 8], [4, 10], [5, 13], [3, 15]];
          points.forEach((point, index) => {
            pixel(context, COLOURS.black, point[0], point[1], index % 2 + 1, 2);
            if (index === 3 || index === 5) pixel(context, COLOURS.black, point[0] + 2, point[1], 2, 1);
          });
          return;
        }
        const count = stage <= 0 ? 0 : stage === 1 ? 7 : stage === 2 ? 18 : 38;
        for (let index = 0; index < count; index += 1) {
          const x = (index * 7 + stage * 3) % 16;
          const y = (index * 11 + stage * 5) % 16;
          pixel(context, COLOURS.black, x, y, index % 4 === 0 ? 2 : 1, index % 3 === 0 ? 2 : 1);
        }
      });
    }

    function sprite(texture, width, height, options = {}) {
      const mat = new T.SpriteMaterial(Object.assign({
        map: texture,
        transparent: true,
        depthWrite: false,
        alphaTest: 0.01
      }, options));
      const object = new T.Sprite(mat);
      object.scale.set(width, height, 1);
      return object;
    }

    function box(parent, width, height, depth, x, y, z, color, texture) {
      const mat = texture
        ? new T.MeshLambertMaterial({ color: COLOURS.white, map: texture })
        : material(color);
      const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth), mat);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    function buildFloor(parent, floor) {
      const texture = surfaceTexture(WORLD.getZone(parent.userData.zoneId).surface || "stone", true);
      const mesh = box(parent, floor.w, 0.18, floor.d, floor.x, floor.y - 0.1, floor.z, COLOURS.white, texture);
      // Seul le plancher marchable est éclairci. Les murs et les props
      // texturés conservent leur multiplicateur neutre et leurs textures.
      mesh.material.color.set(COLOURS.walkable);
      mesh.userData.floorId = floor.id;
      mesh.userData.optionalBridge = Boolean(floor.optionalBridge);
      mesh.userData.walkableSurface = true;
      mesh.userData.floorMaterial = COLOURS.walkable;
      if (floor.ramp) {
        const ramp = floor.ramp;
        const axis = ramp.axis || "z";
        const fromY = Number.isFinite(ramp.fromY) ? ramp.fromY : floor.y;
        const toY = Number.isFinite(ramp.toY) ? ramp.toY : floor.y;
        const size = axis === "x" ? floor.w : floor.d;
        const angle = Math.atan2(toY - fromY, size);
        if (axis === "x") mesh.rotation.z = angle;
        else mesh.rotation.x = -angle;
        mesh.position.y = (fromY + toY) / 2 - 0.1;
      }
      return mesh;
    }

    function buildWall(parent, wall) {
      const texture = surfaceTexture("stone");
      const mesh = box(parent, wall.w, wall.h, wall.d, wall.x, wall.y + wall.h / 2, wall.z, COLOURS.white, texture);
      mesh.userData.wallId = wall.id;
      mesh.userData.hiddenIfDoor = wall.hiddenIfDoor || null;
      return mesh;
    }

    function actorTexture(type, view, frame, boss) {
      const width = boss ? 64 : 48;
      const height = 80;
      const key = "m2-actor-" + type + "-" + view + "-" + frame + (boss ? "-boss" : "");
      return makeTexture(key, width, height, (context) => {
        const cx = Math.floor(width / 2);
        const walk = frame === 1 ? 2 : 0;
        const attack = frame === 2 ? -5 : 0;
        const hurt = frame === 3 ? 3 : 0;
        const skin = type === "charred" ? COLOURS.charcoal : type === "stalker" ? COLOURS.stoneDark : type === "chorister" ? COLOURS.stoneMid : type === "vein" ? COLOURS.black : COLOURS.stone;
        const cloth = type === "chorister" ? COLOURS.earth : type === "elianor" ? COLOURS.woodDark : COLOURS.deep;
        const edge = type === "elianor" ? COLOURS.leather : COLOURS.stoneMid;
        const shift = hurt;
        if (type === "vein") {
          for (let index = 0; index < 9; index += 1) {
            const x = 5 + index * 4 + (index % 2) * 2 + shift;
            const y = 58 - Math.sin(index * 1.7) * 7 + walk;
            pixel(context, COLOURS.black, x, y, 7, 5);
            pixel(context, COLOURS.stoneDark, x + 1, y, 4, 1);
            pixel(context, COLOURS.black, x + 2, y + 5, 2, 8 + index % 3);
          }
          pixel(context, COLOURS.stone, 36 + shift, 48 + walk, 8, 7);
          return;
        }
        if (type === "stalker") {
          pixel(context, cloth, 9 + shift, 42 + walk, 30, 18);
          pixel(context, skin, 15 + shift, 32 + walk, 20, 16);
          pixel(context, edge, 17 + shift, 34 + walk, 16, 3);
          pixel(context, cloth, 5 + shift, 55 - walk, 8, 17);
          pixel(context, cloth, 35 + shift, 55 + walk, 8, 17);
          pixel(context, skin, 1 + shift, 67 - walk, 13, 4);
          pixel(context, skin, 36 + shift, 67 + walk, 12, 4);
          return;
        }

        const bodyWidth = boss ? 42 : type === "chorister" ? 20 : 26;
        const left = cx - Math.floor(bodyWidth / 2) + shift;
        const headY = type === "chorister" ? 8 : boss ? 13 : 15;
        pixel(context, cloth, left - 4, 39 + walk, bodyWidth + 8, 31 - walk);
        pixel(context, skin, left, 36 + walk, bodyWidth, 27);
        pixel(context, edge, left + 2, 38 + walk, bodyWidth - 4, 3);
        pixel(context, cloth, left + 4, 66, 8, 12 - walk);
        pixel(context, cloth, left + bodyWidth - 12, 66, 8, 12 + walk);
        pixel(context, COLOURS.black, left + 2, 77 - walk, 11, 3);
        pixel(context, COLOURS.black, left + bodyWidth - 13, 77 + walk, 11, 3);
        pixel(context, skin, left + 5, headY + attack, bodyWidth - 10, 20);
        pixel(context, cloth, left + 2, headY - 3 + attack, bodyWidth - 4, 7);
        pixel(context, edge, left + 7, headY + 3 + attack, bodyWidth - 14, 2);
        const armY = 40 + attack;
        pixel(context, skin, left - 8, armY, 8, 25);
        pixel(context, skin, left + bodyWidth, armY, 8, 25);
        pixel(context, edge, left - 9, armY + 22, 10, 5);
        pixel(context, edge, left + bodyWidth - 1, armY + 22, 10, 5);

        if (type === "charred") {
          pixel(context, COLOURS.black, left + 5, 43, 3, 17);
          pixel(context, COLOURS.black, left + bodyWidth - 9, 47, 4, 13);
          pixel(context, COLOURS.black, left + 11, 52, 9, 2);
        } else if (type === "chorister") {
          pixel(context, COLOURS.black, cx - 3 + shift, headY + 12 + attack, 6, 5);
          pixel(context, COLOURS.stoneLight, left - 5, 31, bodyWidth + 10, 2);
          pixel(context, COLOURS.earth, left - 3, 62, bodyWidth + 6, 9);
        } else if (type === "elianor") {
          pixel(context, COLOURS.skinLight, left + 7, headY + 7 + attack, bodyWidth - 14, 10);
          pixel(context, COLOURS.wood, left - 2, headY - 5 + attack, bodyWidth + 4, 5);
          pixel(context, COLOURS.leather, left + 4, 44, 3, 22);
          if (frame === 2) pixel(context, COLOURS.skinLight, left + bodyWidth + 5, 43, 15, 4);
        } else if (boss) {
          pixel(context, COLOURS.black, cx - 10 + shift, 42, 20, 18);
          pixel(context, COLOURS.earth, cx - 7 + shift, 45, 14, 12);
          pixel(context, COLOURS.black, cx - 4 + shift, 47, 8, 8);
          pixel(context, skin, left - 15, 34 + attack, 12, 29);
          pixel(context, skin, left + bodyWidth + 3, 34 - attack, 12, 29);
          pixel(context, COLOURS.stoneLight, cx - 18 + shift, 17 + attack, 5, 15);
          pixel(context, COLOURS.stoneLight, cx + 13 + shift, 17 + attack, 5, 15);
        }

        if (view === "back") {
          pixel(context, cloth, left + 2, headY + 2, bodyWidth - 4, 18);
          pixel(context, edge, left + 4, 42, bodyWidth - 8, 4);
        } else if (view === "side") {
          pixel(context, cloth, left + (frame % 2 ? 2 : bodyWidth - 7), headY + 2, 6, 18);
        }
      });
    }

    function createActor(id, type, options = {}) {
      const boss = Boolean(options.boss);
      const height = options.height || (boss ? 3.5 : type === "vein" ? 0.85 : type === "stalker" ? 1.55 : 1.8);
      const width = options.width || (boss ? 3.4 : type === "vein" ? 1.8 : type === "stalker" ? 1.55 : 1.15);
      const group = new T.Group();
      group.name = "m2-actor-" + id;
      const front = sprite(actorTexture(type, "front", 0, boss), width, height);
      const back = sprite(actorTexture(type, "back", 0, boss), width, height);
      const side = sprite(actorTexture(type, "side", 0, boss), width, height);
      front.position.y = height / 2;
      back.position.y = height / 2;
      side.position.y = height / 2;
      back.visible = false;
      side.visible = false;
      group.add(front, back, side);
      const eyeGeometry = new T.PlaneGeometry(boss ? 0.09 : 0.035, boss ? 0.09 : 0.035);
      const eyeMaterial = basicMaterial(type === "chorister" ? COLOURS.fire : COLOURS.eye, { side: T.DoubleSide, toneMapped: false });
      const eyeLeft = new T.Mesh(eyeGeometry, eyeMaterial);
      const eyeRight = new T.Mesh(eyeGeometry, eyeMaterial);
      const eyeY = height * (type === "stalker" ? 0.61 : type === "vein" ? 0.65 : 0.72);
      eyeLeft.position.set(-width * 0.07, eyeY, 0.025);
      eyeRight.position.set(width * 0.07, eyeY, 0.025);
      group.add(eyeLeft, eyeRight);
      if (type === "vein") {
        eyeLeft.position.y = height * 0.72;
        eyeRight.position.y = height * 0.72;
      }
      const blood = sprite(bloodTexture("m2-blood-actor-" + type + "-0", 0, false), width, height);
      blood.position.y = height / 2;
      blood.position.z = 0.035;
      blood.visible = false;
      group.add(blood);
      if (boss) {
        const heart = sprite(fireTexture("fire-m2-boss-heart", "resonator"), 0.72, 0.72);
        heart.position.set(0, height * 0.47, 0.08);
        group.add(heart);
        group.userData.heart = heart;
      }
      rootGroup.add(group);
      const view = { id, type, group, front, back, side, blood, eyeLeft, eyeRight, width, height, boss, lastFrame: "", lastBloodStage: -1 };
      actorViews.set(id, view);
      return view;
    }

    function setActorFrame(view, viewName, frame, bloodStage) {
      const frameKey = viewName + ":" + frame;
      if (view.lastFrame !== frameKey) {
        const boss = view.boss;
        const next = sprite(actorTexture(view.type, viewName, frame, boss), view.width, view.height);
        next.position.y = view.height / 2;
        const current = viewName === "back" ? view.back : viewName === "side" ? view.side : view.front;
        current.material.map = next.material.map;
        current.material.needsUpdate = true;
        next.material.dispose();
        view.lastFrame = frameKey;
      }
      view.front.visible = viewName === "front";
      view.back.visible = viewName === "back";
      view.side.visible = viewName === "side";
      if (view.lastBloodStage !== bloodStage) {
        const next = sprite(bloodTexture("m2-blood-actor-" + view.type + "-" + bloodStage, bloodStage, false), view.width, view.height);
        view.blood.material.map = next.material.map;
        view.blood.material.needsUpdate = true;
        next.material.dispose();
        view.lastBloodStage = bloodStage;
      }
      view.blood.visible = bloodStage > 0;
    }

    function updateActor(view, actor, state, time) {
      const dead = actor.dead || actor.hp <= 0 || actor.state === "dead";
      view.group.visible = active && actor.state !== "dormant";
      view.group.position.set(actor.x, actor.y + (dead ? 0.08 : 0), actor.z);
      view.group.quaternion.copy(camera.quaternion);
      const recoil = actor.hurtFlash > 0 ? -0.12 * Math.min(1, actor.hurtFlash / 0.14) : 0;
      view.group.rotateX(recoil);
      if (dead) view.group.rotateZ(Math.PI / 2);
      const toCameraX = camera.position.x - actor.x;
      const toCameraZ = camera.position.z - actor.z;
      const length = Math.hypot(toCameraX, toCameraZ) || 1;
      const forwardX = -Math.sin(actor.yaw || 0);
      const forwardZ = -Math.cos(actor.yaw || 0);
      const facing = (toCameraX * forwardX + toCameraZ * forwardZ) / length;
      const viewName = facing > 0.35 ? "front" : facing < -0.35 ? "back" : "side";
      const moving = actor.state === "chase" || actor.state === "leap";
      const frame = dead ? 3 : actor.state === "telegraph" || actor.state === "windup" ? 2 : actor.hurtFlash > 0 ? 3 : moving ? Math.floor(time * 8) % 2 : 0;
      const bloodStage = dead ? 3 : SIM.getBlackBloodStage(actor);
      setActorFrame(view, viewName, frame, bloodStage);
      view.eyeLeft.visible = viewName === "front" && !dead && view.type !== "elianor";
      view.eyeRight.visible = viewName === "front" && !dead && view.type !== "elianor";
      if (viewName === "side" && !dead && view.type !== "elianor") {
        view.eyeLeft.visible = true;
        view.eyeLeft.position.x = 0;
      } else {
        view.eyeLeft.position.x = -view.width * 0.07;
      }
      if (view.group.userData.heart) view.group.userData.heart.visible = !dead && actor.exposureRemaining > 0;
    }

    function buildTarget(zoneId, target) {
      const group = new T.Group();
      group.name = "m2-target-" + target.id;
      group.position.set(target.x, target.y, target.z);
      const zoneRoot = zoneRoots.get(zoneId);
      zoneRoot.add(group);
      const view = { zoneId, target, group, panel: null, actor: null, kind: "prop" };
      const door = target.door || (target.action === "enterArena" ? "arenaDoor" : null);
      view.door = door;
      if (door || target.action === "transition" || target.action === "enterArena" || target.action === "completeMission") {
        view.kind = "door";
        box(group, 1.8, 0.18, 0.35, 0, 2.45, 0, COLOURS.stoneMid);
        box(group, 0.18, 2.5, 0.35, -0.9, 1.25, 0, COLOURS.stoneMid);
        box(group, 0.18, 2.5, 0.35, 0.9, 1.25, 0, COLOURS.stoneMid);
        view.panel = box(group, 1.62, 2.35, 0.16, 0, 1.18, 0, COLOURS.woodDark, surfaceTexture("wood"));
      } else if (target.action === "dialogue" || target.action === "elianorScriptorium") {
        view.kind = "elianor";
        view.actor = createActor("target-" + target.id, "elianor", { width: 1.05, height: 1.75 });
        view.actor.group.position.set(target.x, target.y, target.z);
      } else if (target.action === "readLore") {
        box(group, 0.85, 0.75, 0.65, 0, 0.38, 0, COLOURS.woodDark, surfaceTexture("wood"));
        const book = box(group, 0.62, 0.12, 0.44, 0, 0.82, 0, COLOURS.leather);
        book.rotation.y = 0.18;
        pixelBookPages(group);
      } else if (target.action === "recoverLung") {
        view.kind = "relic";
        const relic = sprite(bloodTexture("m2-blood-relic", 3, true), 0.72, 0.72);
        relic.position.y = 1.05;
        group.add(relic);
        const glow = sprite(fireTexture("fire-m2-relic-glow", "glow"), 0.9, 0.9);
        glow.position.y = 1.05;
        glow.material.opacity = 0.42;
        group.add(glow);
      } else if (target.action === "reliquary") {
        box(group, 1.1, 0.85, 0.85, 0, 0.43, 0, COLOURS.stoneDark, surfaceTexture("stone"));
        box(group, 0.72, 0.18, 0.55, 0, 0.92, 0, COLOURS.stoneMid);
        const vein = sprite(bloodTexture("m2-blood-reliquary", 2, true), 0.55, 0.55);
        vein.position.y = 1.15;
        group.add(vein);
      } else if (target.action === "unlockReward") {
        view.kind = "air";
        for (let index = 0; index < 3; index += 1) {
          const glow = sprite(fireTexture("fire-m2-air-" + index, "glow"), 0.72, 1.4);
          glow.position.set((index - 1) * 0.35, 0.8 + index * 0.25, 0);
          glow.material.opacity = 0.34;
          group.add(glow);
        }
      } else if (target.action === "refill") {
        box(group, 1.25, 0.55, 1.25, 0, 0.28, 0, COLOURS.stoneDark, surfaceTexture("stone"));
        box(group, 0.92, 0.08, 0.92, 0, 0.58, 0, COLOURS.stoneLight);
      } else if (target.action === "shortcut") {
        view.kind = "door";
        view.panel = box(group, 1.5, 2.3, 0.16, 0, 1.15, 0, COLOURS.woodDark, surfaceTexture("wood"));
      } else {
        box(group, 0.55, 0.55, 0.55, 0, 0.28, 0, COLOURS.stoneMid);
      }
      targetViews.set(target.id, view);
      return view;
    }

    function pixelBookPages(group) {
      const texture = makeTexture("m2-book-pages", 16, 16, (context) => {
        pixel(context, COLOURS.pale, 0, 0, 16, 16);
        for (let y = 3; y < 14; y += 3) pixel(context, COLOURS.stoneMid, 3, y, 10, 1);
        pixel(context, COLOURS.leather, 7, 1, 2, 14);
      });
      const pages = sprite(texture, 0.5, 0.08);
      pages.position.set(0, 0.9, 0);
      group.add(pages);
    }

    function buildProp(zoneId, prop) {
      const group = new T.Group();
      group.position.set(prop.x, prop.y, prop.z);
      zoneRoots.get(zoneId).add(group);
      if (prop.type === "crackedBell") {
        const bell = new T.Mesh(new T.ConeGeometry(0.65, 1.1, 12, 1, true), material(COLOURS.leather, { side: T.DoubleSide }));
        bell.position.y = 0.75;
        group.add(bell);
        box(group, 0.12, 0.7, 0.12, 0.18, 0.35, 0, COLOURS.black);
      } else {
        const texture = makeTexture("m2-" + prop.type + "-prop", 16, 16, (context) => {
          pixel(context, COLOURS.pale, 0, 0, 16, 16);
          for (let y = 3; y < 14; y += 3) pixel(context, COLOURS.stoneMid, 2, y, 12, 1);
        });
        const sheet = sprite(texture, 0.42, 0.55);
        sheet.position.y = 0.55;
        group.add(sheet);
      }
    }

    function buildZone(zoneId) {
      const zone = WORLD.getZone(zoneId);
      const group = new T.Group();
      group.name = "m2-zone-" + zoneId;
      group.userData.zoneId = zoneId;
      group.visible = false;
      rootGroup.add(group);
      zoneRoots.set(zoneId, group);
      const floors = (zone.floors || []).map((floor) => buildFloor(group, floor));
      const walls = (zone.walls || []).map((wall) => buildWall(group, wall));
      (zone.targets || []).forEach((target) => buildTarget(zoneId, target));
      (zone.props || []).forEach((prop) => buildProp(zoneId, prop));
      const light = new T.PointLight(zone.outdoor ? COLOURS.pale : COLOURS.fireLight, zoneId === "arena" ? 1.1 : 0.62, zoneId === "arena" ? 20 : 12, 1.8);
      light.position.set(0, zone.levelY + 3.2, zone.entrySpawn.z - 1);
      group.add(light);
      return { group, floors, walls, light };
    }

    WORLD.ZONE_ORDER.forEach((zoneId) => buildZone(zoneId));

    function ensureParticlePool() {
      if (particles.length) return;
      const texture = bloodTexture("m2-blood-particle", 3, false);
      for (let index = 0; index < 48; index += 1) {
        const object = sprite(texture, 0.09, 0.09);
        object.visible = false;
        rootGroup.add(object);
        particles.push({ object, life: 0, vx: 0, vy: 0, vz: 0 });
      }
    }

    function spawnHitFeedback(event) {
      ensureParticlePool();
      for (let index = 0; index < 5; index += 1) {
        const particle = particles[particleCursor % particles.length];
        particleCursor += 1;
        const angle = (particleCursor * 2.399) % (Math.PI * 2);
        particle.life = 0.42;
        particle.vx = Math.cos(angle) * (0.8 + index * 0.12);
        particle.vz = Math.sin(angle) * (0.8 + index * 0.12);
        particle.vy = 1.1 + index * 0.16;
        particle.object.position.set(event.x || 0, (event.y || 0) + 0.9, event.z || 0);
        particle.object.visible = active;
      }
    }

    function handleEvent(event) {
      if (!event) return;
      if (event.type === "enemyHit" || event.type === "resonatorHit" || event.type === "bossHit") spawnHitFeedback(event);
      if (event.type === "enemyDeath" || event.type === "bossDefeated") spawnHitFeedback(event);
    }

    function updateParticles(step) {
      particles.forEach((particle) => {
        if (particle.life <= 0) return;
        particle.life = Math.max(0, particle.life - step);
        particle.vy -= 5.5 * step;
        particle.object.position.x += particle.vx * step;
        particle.object.position.y += particle.vy * step;
        particle.object.position.z += particle.vz * step;
        particle.object.visible = active && particle.life > 0;
      });
    }

    function updateTarget(view, progression, state, time) {
      const target = view.target;
      const visible = active && state.zoneId === view.zoneId && WORLD.isTargetVisible(target, progression);
      view.group.visible = visible;
      if (view.actor) view.actor.group.visible = visible;
      if (view.panel && view.door) view.panel.visible = !progression.world.doors[view.door];
      if (view.kind === "air" && visible) {
        view.group.children.forEach((child, index) => {
          if (child.isSprite) child.position.y = 0.75 + index * 0.22 + Math.sin(time * 2.2 + index) * 0.12;
        });
      }
      if (view.actor && visible) {
        const actor = view.actor;
        actor.group.quaternion.copy(camera.quaternion);
        const finalTouch = state.finalTouch && target.id === "elianor-departure";
        setActorFrame(actor, "front", finalTouch ? 2 : Math.floor(time * 2) % 2, 0);
        actor.eyeLeft.visible = false;
        actor.eyeRight.visible = false;
        if (finalTouch) {
          const dx = camera.position.x - target.x;
          const dz = camera.position.z - target.z;
          const length = Math.hypot(dx, dz) || 1;
          actor.group.position.set(target.x + dx / length * 0.28, target.y, target.z + dz / length * 0.28);
        } else {
          actor.group.position.set(target.x, target.y, target.z);
        }
      }
    }

    function ensureVeinSprite() {
      if (veinSprite) return;
      veinSprite = sprite(bloodTexture("m2-blood-player-vein", 3, true), 0.14, 0.14);
      veinSprite.visible = false;
      rootGroup.add(veinSprite);
    }

    function sync(state, step, time) {
      rootGroup.visible = active;
      if (!active) return;
      zoneRoots.forEach((root, zoneId) => {
        const zoneActive = zoneId === state.zoneId;
        root.visible = zoneActive;
        const built = root.userData.built;
        if (built) {
          built.floors.forEach((mesh) => {
            mesh.visible = !mesh.userData.optionalBridge || !state.progression.world.world.optionalBridgeCollapsed;
          });
          built.walls.forEach((mesh) => {
            mesh.visible = !mesh.userData.hiddenIfDoor || !state.progression.world.doors[mesh.userData.hiddenIfDoor];
          });
        }
      });
      targetViews.forEach((view) => updateTarget(view, state.progression, state, time));
      const actors = state.enemies.slice();
      actorViews.forEach((view, id) => {
        if (id.startsWith("view-")) view.group.visible = false;
      });
      if (state.boss) {
        actors.push(...state.boss.adds);
        state.boss.resonators.forEach((resonator) => {
          const id = "view-" + resonator.id;
          let view = actorViews.get(id);
          if (!view) {
            view = createActor(id, "resonator", { width: 1.25, height: resonator.height });
            view.front.material.map = fireTexture("fire-m2-resonator-sprite", "resonator");
            view.front.material.needsUpdate = true;
            view.back.visible = false;
            view.side.visible = false;
            view.eyeLeft.visible = false;
            view.eyeRight.visible = false;
            view.blood.visible = false;
          }
          view.group.visible = active && state.zoneId === "arena" && resonator.active && !state.boss.dead;
          view.group.position.set(resonator.x, resonator.y, resonator.z);
          view.group.quaternion.copy(camera.quaternion);
        });
        const bossViewId = "view-choeur-ecorche";
        let bossView = actorViews.get(bossViewId);
        if (!bossView) bossView = createActor(bossViewId, "choeur", { boss: true, width: 3.4, height: state.boss.height });
        const bossActor = Object.assign({}, state.boss, {
          yaw: Math.atan2(-(camera.position.x - state.boss.x), -(camera.position.z - state.boss.z)),
          hurtFlash: 0,
          exposureRemaining: state.boss.exposureRemaining
        });
        updateActor(bossView, bossActor, state, time);
        bossView.group.visible = active && state.zoneId === "arena" && state.boss.state !== "dormant";
      }
      actors.forEach((actor) => {
        let view = actorViews.get(actor.id);
        if (!view) view = createActor(actor.id, actor.type, { width: actor.radius * 2.7, height: actor.height });
        updateActor(view, actor, state, time);
        view.group.visible = active && actor.state !== "dormant";
      });
      actorViews.forEach((view, id) => {
        if (id.startsWith("target-") || id.startsWith("view-")) return;
        if (!actors.some((actor) => actor.id === id)) view.group.visible = false;
      });
      ensureVeinSprite();
      veinSprite.visible = Boolean(state.finalTouch);
      if (state.finalTouch) {
        veinSprite.position.set(0.24, -0.22, -0.55).applyQuaternion(camera.quaternion).add(camera.position);
        veinSprite.quaternion.copy(camera.quaternion);
      }
      lantern.visible = lanternOn;
      lantern.position.copy(camera.position);
      updateParticles(step);
    }

    function setActive(value) {
      active = Boolean(value);
      rootGroup.visible = active;
      actorViews.forEach((view) => { view.group.visible = false; });
      if (active) {
        if (!atmosphereSaved) {
          savedFog = scene.fog || null;
          savedBackground = scene.background || null;
          atmosphereSaved = true;
        }
        scene.fog = new T.FogExp2(COLOURS.dark, 0.024);
        scene.background = new T.Color(COLOURS.night);
      } else if (atmosphereSaved) {
        scene.fog = savedFog;
        scene.background = savedBackground;
      }
    }

    WORLD.ZONE_ORDER.forEach((zoneId) => {
      const root = zoneRoots.get(zoneId);
      root.userData.built = {
        floors: root.children.filter((child) => child.userData.floorId),
        walls: root.children.filter((child) => child.userData.wallId)
      };
    });

    return Object.freeze({
      mode: "three-procedural-provisional",
      setActive,
      sync,
      handleEvent,
      onLanternChanged(enabled) { lanternOn = Boolean(enabled); lantern.visible = active && lanternOn; },
      getDeclarations: () => ASSET_DECLARATIONS,
      getRoot: () => rootGroup,
      getActorViews: () => actorViews,
      getTargetViews: () => targetViews
    });
  }

  return Object.freeze({
    createMission2Assets,
    ASSET_DECLARATIONS,
    COLOURS
  });
});
