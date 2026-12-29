// Moteur de rendu et de jeu des missions 3 et 4 (Three.js r128, scripts classiques).
// Réutilise uniquement three.r128.min.js et les CSS de la candidate : aucun fichier
// de la mission 1 ou de la mission 2 n'est modifié. Logique dans logic.js (pure),
// textures dans da.js (pipeline DA), audio dans audio.js (procédural, sans voix).

const GalliaEngine = (() => {
  const AIM_COSINE = Math.cos(Math.PI / 6);
  const INTERACTION_DISTANCE = 2.6;
  const STEP_HEIGHT = 0.45;

  function createGame(content) {
    const game = {
      content,
      mode: "menu",
      time: 0,
      worldTime: 0,
      playTime: 0,
      deaths: 0,
      events: [],
      flags: {},
      colliders: [],
      floors: [],
      interactions: [],
      triggers: [],
      enemies: [],
      breakables: [],
      decorations: [],
      dynamicGroups: [],
      boss: null,
      bossKind: null,
      player: null,
      progress: null,
      checkpoint: null,
      keys: {},
      input: { moveX: 0, moveZ: 0, jumpPressed: false, dashPressed: false, attackPressed: false, counterPressed: false, healPressed: false, interactPressed: false },
      yaw: 0, pitch: 0,
      pointerLocked: false,
      tactile: false,
      attackTokens: 0,
      uncounterableActive: 0,
      randomSeed: 12345,
      messageTimer: 0,
      zoneTimer: 0,
      stepDistance: 0,
      lastStepSign: 1,
      currentZone: "",
      inBossArena: false,
      tutorialSentinel: null,
      ended: false
    };

    game.random = () => {
      game.randomSeed = (game.randomSeed * 1664525 + 1013904223) % 4294967296;
      return game.randomSeed / 4294967296;
    };

    // ------------------------------------------------------------ Monde physique
    game.addCollider = (c) => { game.colliders.push(c); return c; };
    game.addFloor = (f) => { game.floors.push(f); return f; };

    game.groundHeightAt = (x, z) => {
      const y = game.player ? game.player.pos.y : 0;
      let best = -20;
      for (const floor of game.floors) {
        if (!floor.enabled) continue;
        if (x < floor.minX || x > floor.maxX || z < floor.minZ || z > floor.maxZ) continue;
        if (floor.top <= y + STEP_HEIGHT && floor.top > best) best = floor.top;
      }
      return best;
    };

    game.moveWithCollisions = (pos, dx, dz, radius) => {
      let x = pos.x + dx;
      let z = pos.z + dz;
      const feetY = pos.y;
      const headY = pos.y + 1.7;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const c of game.colliders) {
          if (c.enabled === false) continue;
          if (c.solid === false) continue;
          if (c.maxY <= feetY + STEP_HEIGHT || c.minY >= headY) continue;
          const closestX = Math.max(c.minX, Math.min(x, c.maxX));
          const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
          const distX = x - closestX;
          const distZ = z - closestZ;
          const distance = Math.hypot(distX, distZ);
          if (distance < radius) {
            if (distance < 0.0001) {
              const left = Math.abs(x - c.minX);
              const right = Math.abs(c.maxX - x);
              const front = Math.abs(z - c.minZ);
              const back = Math.abs(c.maxZ - z);
              const min = Math.min(left, right, front, back);
              if (min === left) x = c.minX - radius;
              else if (min === right) x = c.maxX + radius;
              else if (min === front) z = c.minZ - radius;
              else z = c.maxZ + radius;
            } else {
              const push = (radius - distance) / distance;
              x += distX * push;
              z += distZ * push;
            }
          }
        }
      }
      if (content.bounds) {
        x = Math.max(content.bounds.minX, Math.min(content.bounds.maxX, x));
        z = Math.max(content.bounds.minZ, Math.min(content.bounds.maxZ, z));
      }
      return { x, z };
    };

    game.hasCover = (from, to) => {
      // Une table ou un croc entre le joueur et le boss coupe la trajectoire.
      const mx = (from.x + to.x) / 2;
      const mz = (from.z + to.z) / 2;
      return game.colliders.some((c) => c.cover && c.enabled !== false &&
        mx > c.minX - 0.6 && mx < c.maxX + 0.6 && mz > c.minZ - 0.6 && mz < c.maxZ + 0.6);
    };

    // ------------------------------------------------------------ Construction DA
    let scene = null;
    game.setScene = (s) => { scene = s; };

    function materialFor(textureKey, color) {
      const textures = daTextures();
      const entry = textures[textureKey];
      if (entry && entry.texture && typeof THREE !== "undefined") {
        return new THREE.MeshLambertMaterial({ map: entry.texture });
      }
      return new THREE.MeshLambertMaterial({ color: color || DA.basalt });
    }

    game.box = (options) => {
      const { x, z, w, d, h, y = 0, texture = "basalt", color, collide = true, cover = false, id = null, enabled = true } = options;
      let mesh = null;
      if (scene && typeof THREE !== "undefined") {
        const geometry = new THREE.BoxGeometry(w, h, d);
        const material = materialFor(texture, color);
        if (material.map) {
          material.map = material.map.clone();
          material.map.needsUpdate = true;
          material.map.repeat.set(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
        }
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y + h / 2, z);
        mesh.visible = enabled !== false;
        scene.add(mesh);
      }
      // Les boîtes non solides (verrous, décor) restent enregistrées pour pouvoir
      // être affichées ou masquées par setColliderEnabled sans bloquer le joueur.
      const collider = { id, minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y, maxY: y + h, enabled, cover, mesh, solid: collide };
      game.addCollider(collider);
      return collider;
    };

    game.floor = (options) => {
      const { x, z, w, d, top = 0, texture = "basaltFloor", id = null, enabled = true, thickness = 0.3 } = options;
      let mesh = null;
      if (scene && typeof THREE !== "undefined") {
        const geometry = new THREE.BoxGeometry(w, thickness, d);
        const material = materialFor(texture);
        if (material.map) {
          material.map = material.map.clone();
          material.map.needsUpdate = true;
          material.map.repeat.set(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(d / 2)));
        }
        mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, top - thickness / 2, z);
        mesh.visible = enabled !== false;
        scene.add(mesh);
      }
      return game.addFloor({ id, minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top, enabled, mesh });
    };

    game.column = (options) => {
      const { x, z, radius = 0.5, h = 5, y = 0, texture = "basalt", id = null } = options;
      if (scene && typeof THREE !== "undefined") {
        const geometry = new THREE.CylinderGeometry(radius, radius * 1.1, h, 8);
        const mesh = new THREE.Mesh(geometry, materialFor(texture));
        mesh.position.set(x, y + h / 2, z);
        scene.add(mesh);
      }
      return game.addCollider({ id, minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius, minY: y, maxY: y + h, enabled: true });
    };

    game.water = (options) => {
      const { x, z, w, d, y = -0.4 } = options;
      if (scene && typeof THREE !== "undefined") {
        const geometry = new THREE.PlaneGeometry(w, d);
        const material = materialFor("water");
        if (material.map) { material.map = material.map.clone(); material.map.needsUpdate = true; material.map.repeat.set(w / 3, d / 3); }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, y, z);
        scene.add(mesh);
      }
    };

    game.fireZone = (options) => {
      const { x, z, radius = 1.2, id = null, enabled = true, damage = 12 } = options;
      const zone = { id, x, z, radius, enabled, damage, timer: 0, mesh: null };
      if (scene && typeof THREE !== "undefined") {
        const texture = daTextures().fire;
        const material = new THREE.SpriteMaterial({ map: texture.texture, transparent: true });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(radius * 1.6, radius * 2.2, 1);
        sprite.position.set(x, radius, z);
        sprite.visible = enabled !== false;
        scene.add(sprite);
        zone.mesh = sprite;
      }
      game.decorations.push(zone);
      return zone;
    };

    game.sprite = (options) => {
      const { textureEntry, x, y, z, w = 1, h = 2, id = null } = options;
      if (!scene || typeof THREE === "undefined" || !textureEntry || !textureEntry.texture) return null;
      const material = new THREE.SpriteMaterial({ map: textureEntry.texture, transparent: true, alphaTest: 0.1 });
      const sprite = new THREE.Sprite(material);
      sprite.scale.set(w, h, 1);
      sprite.position.set(x, y, z);
      scene.add(sprite);
      return sprite;
    };

    game.telegraphRing = (x, z, radius, counterable, duration) => {
      if (!scene || typeof THREE === "undefined") return null;
      const color = counterable ? DA.white : DA.signalRed;
      const geometry = new THREE.RingGeometry(radius * 0.82, radius, 24);
      const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.06, z);
      scene.add(mesh);
      game.dynamicGroups.push({ mesh, ttl: duration, kind: "telegraph" });
      return mesh;
    };

    game.telegraphLine = (from, to, width, counterable, duration) => {
      if (!scene || typeof THREE === "undefined") return null;
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const length = Math.hypot(dx, dz);
      const geometry = new THREE.PlaneGeometry(width, length);
      const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(counterable ? DA.white : DA.signalRed), transparent: true, opacity: 0.6, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -Math.atan2(dx, dz);
      mesh.position.set((from.x + to.x) / 2, 0.07, (from.z + to.z) / 2);
      scene.add(mesh);
      game.dynamicGroups.push({ mesh, ttl: duration, kind: "telegraph" });
      return mesh;
    };

    // ------------------------------------------------------------ Interactions
    game.addInteraction = (interaction) => {
      const entry = Object.assign({ radius: INTERACTION_DISTANCE, aimY: 1.1, enabled: true, once: false, used: false }, interaction);
      game.interactions.push(entry);
      return entry;
    };

    game.getInteractionAim = (target) => {
      const player = game.player;
      const dx = target.x - player.pos.x;
      const dz = target.z - player.pos.z;
      const originY = player.pos.y + 1.6;
      const dy = (target.aimY === undefined ? 1.1 : target.aimY) - originY;
      const distance = Math.hypot(dx, dy, dz);
      if (distance <= 0.0001) return { dot: 1, distance: 0 };
      const cosPitch = Math.cos(game.pitch);
      const forwardX = -Math.sin(game.yaw) * cosPitch;
      const forwardY = Math.sin(game.pitch);
      const forwardZ = -Math.cos(game.yaw) * cosPitch;
      const dot = (dx * forwardX + dy * forwardY + dz * forwardZ) / distance;
      return { dot, distance: Math.hypot(dx, dz) };
    };

    game.currentInteraction = () => {
      let best = null;
      let bestDot = AIM_COSINE;
      for (const interaction of game.interactions) {
        if (!interaction.enabled || (interaction.once && interaction.used)) continue;
        if (interaction.condition && !interaction.condition(game.api)) continue;
        const aim = game.getInteractionAim(interaction);
        if (aim.distance > (interaction.radius || INTERACTION_DISTANCE)) continue;
        if (aim.dot > bestDot) { best = interaction; bestDot = aim.dot; }
      }
      return best;
    };

    game.useInteraction = (interaction) => {
      if (!interaction || !interaction.enabled) return;
      if (interaction.once && interaction.used) return;
      interaction.used = true;
      game.sound("ui");
      if (interaction.onUse) interaction.onUse(game.api, interaction);
      // Les reliques, clefs et raccourcis modifiés par onUse doivent survivre
      // à un rechargement immédiat, sans attendre le prochain checkpoint.
      if (game.save) game.save();
    };

    game.addTrigger = (trigger) => {
      const entry = Object.assign({ radius: 2.5, once: true, used: false, enabled: true }, trigger);
      game.triggers.push(entry);
      return entry;
    };

    game.addEnemy = (type, id, x, z, overrides = {}) => {
      const enemy = GalliaLogic.createEnemy(type, id, x, z, overrides);
      const style = content.enemyStyle ? content.enemyStyle(type, id) : {};
      enemy.frames = daHumanoidTexture("m34-" + type + "-" + id, style);
      const bulk = style.bulk || 1;
      const h = 2 * bulk;
      enemy.sprite = game.sprite({ textureEntry: enemy.frames.idle, x, y: h / 2, z, w: 1.2 * bulk, h });
      game.enemies.push(enemy);
      return enemy;
    };

    game.addBreakable = (options) => {
      const entry = Object.assign({ hp: 60, maxHp: 60, radius: 1.4, aimY: 1, destroyed: false, enabled: true }, options);
      entry.maxHp = entry.hp;
      game.breakables.push(entry);
      return entry;
    };

    return game;
  }

  return { createGame, AIM_COSINE, INTERACTION_DISTANCE, STEP_HEIGHT };
})();

if (typeof module !== "undefined" && module.exports) module.exports = GalliaEngine;
