// Rôdeurs de Valmire : proposition visuelle en attente de validation par Ryan.
// Villageois infectés, combat exclusivement au corps à corps. Leur Sang Noir est
// strictement #000000 dans les rasters ; les yeux rouges sont un signal distinct.
const RODEUR_MAX_HP = 45;
const RODEUR_SPEED = 1.1;
const RODEUR_AGGRO_RANGE = 8;
const RODEUR_ATTACK_RANGE = 1.2;
const RODEUR_TELEGRAPH_SECONDS = 0.8;
const RODEUR_COOLDOWN_SECONDS = 1.4;
const RODEUR_RECOVER_SECONDS = 0.65;
const RODEUR_DAMAGE = 18;
const PLAYER_SWORD_DAMAGE = 20;
const PLAYER_SWORD_RANGE = 2.2;
const PLAYER_SWORD_ARC_DEGREES = 100;
const PLAYER_SWORD_COOLDOWN = 0.65;
// Les cinq rencontres principales et les deux invocations sont pilotées par
// mission-1-system.js afin de suivre les zones et les checkpoints. Ce système
// historique reste dans le build pour préserver son API et ses assets R2.
const RODEUR_SPAWNS = Object.freeze([]);

function createRodeurSystem(scene, camera) {
  const registry = [];
  const cameraRight = new THREE.Vector3();
  const width = 1.08;
  const height = 1.8;
  const radius = 0.38;
  let kills = 0;

  const actors = RODEUR_SPAWNS.map((config, index) => {
    const views = {
      front: { walk: getRodeurTextures("front", false), attack: getRodeurTextures("front", true) },
      back: { walk: getRodeurTextures("back", false), attack: getRodeurTextures("back", true) },
      side: { walk: getRodeurTextures("side", false), attack: getRodeurTextures("side", true) }
    };
    const mesh = createBillboard(scene, registry, {
      frames: views.front.walk,
      position: config.position,
      width,
      height,
      tint: "#b8bdb5",
      unlit: true,
      frameRate: 8,
      phase: config.phase,
      alphaTest: 0.25,
      billboard: true,
      name: `rodeur-${index}`
    });
    return {
      index,
      config,
      mesh,
      item: registry[registry.length - 1],
      views,
      width,
      height,
      radius,
      hp: RODEUR_MAX_HP,
      state: "idle",
      stateTime: 0,
      cooldown: 0,
      flash: 0,
      deathTime: 0,
      forward: { x: 0, z: 1 },
      lockedForward: { x: 0, z: 1 },
      currentView: "front",
      mirrored: false,
      lastMirrored: false,
      lastFrameKey: ""
    };
  });

  function living(actor) {
    return actor.state !== "dead";
  }

  function distanceToPlayer(actor) {
    return Math.hypot(camera.position.x - actor.mesh.position.x, camera.position.z - actor.mesh.position.z);
  }

  function facePlayer(actor) {
    const dx = camera.position.x - actor.mesh.position.x;
    const dz = camera.position.z - actor.mesh.position.z;
    const length = Math.hypot(dx, dz) || 1;
    actor.forward.x = dx / length;
    actor.forward.z = dz / length;
  }

  function resolveActorWorld(actor) {
    const position = actor.mesh.position;
    position.x = clampNumber(position.x, PLAYER_BOUNDS.minX, PLAYER_BOUNDS.maxX);
    position.z = clampNumber(position.z, PLAYER_BOUNDS.minZ, Math.min(PLAYER_BOUNDS.maxZ, VILLAGE_ENTRY_Z - 0.2));
    for (let iteration = 0; iteration < 4; iteration += 1) {
      resolveCircleCollisions(position, actor.radius);
      resolveHouseCollisions(position, actor.radius);
      position.x = clampNumber(position.x, PLAYER_BOUNDS.minX, PLAYER_BOUNDS.maxX);
      position.z = clampNumber(position.z, PLAYER_BOUNDS.minZ, VILLAGE_ENTRY_Z - 0.2);
    }
    resolveHouseCollisions(position, actor.radius);
    actor.item.x = position.x;
    actor.item.z = position.z;
  }

  function moveActor(actor, dx, dz) {
    const distance = Math.hypot(dx, dz);
    if (distance <= 0) return;
    const substeps = Math.max(1, Math.ceil(distance / COLLISION_SUBSTEP));
    for (let substep = 0; substep < substeps; substep += 1) {
      actor.mesh.position.x += dx / substeps;
      actor.mesh.position.z += dz / substeps;
      resolveActorWorld(actor);
    }
  }

  function separateActors() {
    for (let left = 0; left < actors.length; left += 1) {
      const a = actors[left];
      if (!living(a)) continue;
      for (let right = left + 1; right < actors.length; right += 1) {
        const b = actors[right];
        if (!living(b)) continue;
        let dx = b.mesh.position.x - a.mesh.position.x;
        let dz = b.mesh.position.z - a.mesh.position.z;
        let distance = Math.hypot(dx, dz);
        const minimum = a.radius + b.radius;
        if (distance >= minimum) continue;
        if (distance < 0.001) {
          dx = 1;
          dz = 0;
          distance = 1;
        }
        const push = (minimum - distance) * 0.5;
        const nx = dx / distance;
        const nz = dz / distance;
        a.mesh.position.x -= nx * push;
        a.mesh.position.z -= nz * push;
        b.mesh.position.x += nx * push;
        b.mesh.position.z += nz * push;
        resolveActorWorld(a);
        resolveActorWorld(b);
      }
    }
  }

  function hasLineOfSight(position, actor) {
    const dx = actor.mesh.position.x - position.x;
    const dz = actor.mesh.position.z - position.z;
    const distance = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(distance / 0.30));
    for (let step = 1; step < steps; step += 1) {
      const amount = step / steps;
      const x = position.x + dx * amount;
      const z = position.z + dz * amount;
      if (HOUSE_COLLIDERS.some((house) => houseContainsPosition(house, x, z, 0))) return false;
    }
    return true;
  }

  function selectView(actor) {
    const toCameraX = camera.position.x - actor.mesh.position.x;
    const toCameraZ = camera.position.z - actor.mesh.position.z;
    const length = Math.hypot(toCameraX, toCameraZ) || 1;
    const facingDot = (toCameraX * actor.forward.x + toCameraZ * actor.forward.z) / length;
    if (facingDot > 0.45) return "front";
    if (facingDot < -0.45) return "back";
    return "side";
  }

  function setFrame(actor, view, attack, frame) {
    const frameKey = view + ":" + (attack ? "attack" : frame);
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenDirection = actor.forward.x * cameraRight.x + actor.forward.z * cameraRight.z;
    const mirrored = view === "side" && screenDirection > 0;
    actor.mesh.scale.x = actor.width * (mirrored ? -1 : 1);
    actor.mesh.scale.y = actor.height;
    actor.mirrored = mirrored;
    actor.currentView = view;
    if (frameKey !== actor.lastFrameKey || mirrored !== actor.lastMirrored) {
      const frames = attack ? actor.views[view].attack : actor.views[view].walk;
      actor.mesh.material.map = frames[attack ? 0 : frame % frames.length];
      actor.mesh.material.needsUpdate = true;
      actor.lastFrameKey = frameKey;
      actor.lastMirrored = mirrored;
    }
  }

  function updateVisual(actor, time, animationEnabled) {
    const position = actor.mesh.position;
    actor.item.x = position.x;
    actor.item.z = position.z;
    actor.mesh.rotation.x = 0;
    actor.mesh.rotation.y = billboardYaw(camera.position, position.x, position.z);
    if (!living(actor)) {
      const progress = clampNumber(actor.deathTime / 0.9, 0, 1);
      actor.mesh.rotation.z = (actor.index % 2 ? 1 : -1) * progress * 1.35;
      actor.mesh.position.y = actor.height / 2 - progress * 0.55;
      actor.mesh.visible = progress < 1;
      setFrame(actor, "front", false, 0);
      return;
    }
    actor.mesh.rotation.z = 0;
    const moving = actor.state === "chase";
    const bob = moving && animationEnabled ? Math.abs(Math.sin(time * 9 + actor.config.phase)) * 0.035 : 0;
    actor.mesh.position.y = actor.height / 2 + bob;
    actor.mesh.visible = true;
    const view = selectView(actor);
    const attack = actor.state === "telegraph";
    const frame = attack ? 0 : moving && animationEnabled
      ? Math.floor(time * 8 + actor.config.phase) % actor.views[view].walk.length
      : 0;
    setFrame(actor, view, attack, frame);
    const tint = actor.flash > 0 ? "#d2d0d0" : attack ? "#d2d0d0" : "#b8bdb5";
    actor.mesh.material.color.set(tint);
  }

  function update(step, time, active = true, animationEnabled = true) {
    const events = [];
    actors.forEach((actor) => {
      actor.flash = Math.max(0, actor.flash - step);
      if (!living(actor)) {
        actor.deathTime += step;
        return;
      }
      actor.cooldown = Math.max(0, actor.cooldown - step);
      if (active) {
        const distance = distanceToPlayer(actor);
        if (actor.state === "idle" && distance <= RODEUR_AGGRO_RANGE) {
          actor.state = "chase";
          actor.stateTime = 0;
          facePlayer(actor);
          events.push({ type: "alert", index: actor.index });
        }
        if (actor.state === "chase") {
          facePlayer(actor);
          if (distance > RODEUR_ATTACK_RANGE * 0.86) {
            moveActor(actor, actor.forward.x * RODEUR_SPEED * step, actor.forward.z * RODEUR_SPEED * step);
          }
          const attackers = actors.filter((candidate) => candidate.state === "telegraph").length;
          if (distanceToPlayer(actor) <= RODEUR_ATTACK_RANGE && actor.cooldown <= 0 && attackers < 2) {
            actor.state = "telegraph";
            actor.stateTime = 0;
            actor.lockedForward.x = actor.forward.x;
            actor.lockedForward.z = actor.forward.z;
            events.push({ type: "telegraph", index: actor.index, duration: RODEUR_TELEGRAPH_SECONDS });
          }
        } else if (actor.state === "telegraph") {
          actor.stateTime += step;
          actor.forward.x = actor.lockedForward.x;
          actor.forward.z = actor.lockedForward.z;
          if (actor.stateTime >= RODEUR_TELEGRAPH_SECONDS) {
            const dx = camera.position.x - actor.mesh.position.x;
            const dz = camera.position.z - actor.mesh.position.z;
            const distance = Math.hypot(dx, dz) || 1;
            const dot = (dx * actor.lockedForward.x + dz * actor.lockedForward.z) / distance;
            const hit = distance <= RODEUR_ATTACK_RANGE && dot >= Math.cos(Math.PI / 3) && hasLineOfSight(camera.position, actor);
            events.push({ type: "attack", index: actor.index, hit });
            if (hit) events.push({ type: "playerHit", index: actor.index, damage: RODEUR_DAMAGE });
            moveActor(actor, actor.lockedForward.x * 0.16, actor.lockedForward.z * 0.16);
            actor.state = "recover";
            actor.stateTime = 0;
            actor.cooldown = RODEUR_COOLDOWN_SECONDS;
          }
        } else if (actor.state === "recover") {
          actor.stateTime += step;
          if (actor.stateTime >= RODEUR_RECOVER_SECONDS) {
            actor.state = "chase";
            actor.stateTime = 0;
          }
        }
      }
    });
    separateActors();
    actors.forEach((actor) => updateVisual(actor, time, animationEnabled));
    return events;
  }

  function playerAttack(position, yaw) {
    const events = [];
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const minimumDot = Math.cos(PLAYER_SWORD_ARC_DEGREES * Math.PI / 360);
    actors.forEach((actor) => {
      if (!living(actor)) return;
      const dx = actor.mesh.position.x - position.x;
      const dz = actor.mesh.position.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > PLAYER_SWORD_RANGE || distance < 0.001) return;
      const dot = (dx * forwardX + dz * forwardZ) / distance;
      if (dot < minimumDot || !hasLineOfSight(position, actor)) return;
      actor.hp = Math.max(0, actor.hp - PLAYER_SWORD_DAMAGE);
      actor.flash = 0.12;
      events.push({ type: "hit", index: actor.index, damage: PLAYER_SWORD_DAMAGE, hp: actor.hp });
      if (actor.hp <= 0) {
        actor.state = "dead";
        actor.stateTime = 0;
        actor.deathTime = 0;
        kills += 1;
        events.push({ type: "kill", index: actor.index });
      }
    });
    return events;
  }

  function constrainPlayer(position) {
    actors.forEach((actor) => {
      if (!living(actor)) return;
      let dx = position.x - actor.mesh.position.x;
      let dz = position.z - actor.mesh.position.z;
      let distance = Math.hypot(dx, dz);
      const minimum = actor.radius + PLAYER_COLLISION_RADIUS;
      if (distance >= minimum) return;
      if (distance < 0.001) {
        dx = 1;
        dz = 0;
        distance = 1;
      }
      position.x = actor.mesh.position.x + (dx / distance) * minimum;
      position.z = actor.mesh.position.z + (dz / distance) * minimum;
      clampPlayerToWorld(position);
      resolveCircleCollisions(position);
      resolveHouseCollisions(position);
    });
    return position;
  }

  function reset() {
    kills = 0;
    actors.forEach((actor) => {
      const start = actor.config.position;
      actor.hp = RODEUR_MAX_HP;
      actor.state = "idle";
      actor.stateTime = 0;
      actor.cooldown = 0;
      actor.flash = 0;
      actor.deathTime = 0;
      actor.forward.x = 0;
      actor.forward.z = 1;
      actor.lockedForward.x = 0;
      actor.lockedForward.z = 1;
      actor.currentView = "front";
      actor.mirrored = false;
      actor.lastMirrored = false;
      actor.lastFrameKey = "front:0";
      actor.mesh.position.set(start[0], actor.height / 2, start[2]);
      actor.mesh.scale.set(actor.width, actor.height, 1);
      actor.mesh.rotation.set(0, 0, 0);
      actor.mesh.visible = true;
      actor.mesh.material.map = actor.views.front.walk[0];
      actor.mesh.material.color.set("#b8bdb5");
      actor.mesh.material.needsUpdate = true;
      actor.item.x = start[0];
      actor.item.z = start[2];
      actor.item.lastFrame = -1;
    });
  }

  function getThreatLevel() {
    let threat = 0;
    actors.forEach((actor) => {
      if (!living(actor) || actor.state === "idle") return;
      threat = Math.max(threat, clampNumber(1 - distanceToPlayer(actor) / RODEUR_AGGRO_RANGE, 0, 1));
    });
    return threat;
  }

  function getNearestTelegraph() {
    let nearest = null;
    let nearestDistance = Infinity;
    actors.forEach((actor) => {
      if (actor.state !== "telegraph") return;
      const distance = distanceToPlayer(actor);
      if (distance < nearestDistance) {
        nearest = actor;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  function getState() {
    return {
      kills,
      living: actors.filter(living).length,
      threat: getThreatLevel(),
      actors: actors.map((actor) => ({
        index: actor.index,
        hp: actor.hp,
        state: actor.state,
        position: [actor.mesh.position.x, actor.mesh.position.y, actor.mesh.position.z],
        view: actor.currentView,
        mirrored: actor.mirrored
      }))
    };
  }

  reset();
  return {
    actors,
    update,
    playerAttack,
    constrainPlayer,
    reset,
    getThreatLevel,
    getNearestTelegraph,
    getState,
    hasLineOfSight
  };
}
