const INTERIOR_FLEE_SPEED = 2.35;
const INTERIOR_ACTOR_RADIUS = 0.24;
const ARRIVAL_HIT_FLASH_SECONDS = 0.16;
const ARRIVAL_HIT_RECOIL_TILT = 0.14;
const EXTERIOR_DOOR_ENTRY_DURATION = 0.65;
const EXTERIOR_DOOR_ENTRY_INSIDE_DISTANCE = 0.45;
const VILLAGER_WALK_CYCLE_METERS = 1.6;
const VILLAGER_REST_BREATH_METERS = 0.008;
const WITNESS_HOUSE_INDEX = 10;
const WITNESS_TRIGGER_RADIUS = 3.0;
const WITNESS_OPEN_SECONDS = 0.75;
const WITNESS_OBSERVE_SECONDS = 1.35;
const WITNESS_MURMUR_SECONDS = 2.6;
const WITNESS_CLOSE_SECONDS = 0.18;
const WITNESS_REVEAL_SECONDS = 0.5;
const WITNESS_OPEN_ANGLE = -0.48;
const WITNESS_TEXTS = Object.freeze({
  arrival: "Une porte s’ouvre légèrement. Une femme observe le joueur, puis murmure :",
  murmur: "Éteins ta lumière... il verrait...",
  close: "Elle referme brutalement la porte.",
  corpse: "Sur le seuil git un corps dont les veines sont noires. Le joueur suppose naturellement qu’il s’agit d’une victime du fléau."
});

const VILLAGER_ARRIVAL = [
  { variant: 0, start: [-1.4, 0, 5.4], houseIndex: 0, delay: 0, speed: 3.2, phase: 0, interiorZone: "house1", interiorEntryPosition: [-80, 0, 10.5], interiorPosition: [-83.2, 0, 6.8] },
  { variant: 1, start: [0.8, 0, 2.8], houseIndex: 1, delay: 0.3, speed: 3.0, phase: 1, interiorZone: "house2", interiorEntryPosition: [-120, 0, 11.5], interiorPosition: [-122.5, 0, 7.2] },
  { variant: 1, start: [-1.8, 0, -1.8], houseIndex: 2, delay: 0.65, speed: 3.3, phase: 2, interiorZone: "house3", interiorEntryPosition: [-160, 0, 10.5], interiorPosition: [-161.5, 0, 6.8] },
  // Ce quatrième fuyard rejoint une façade sans intérieur accessible : il
  // franchit le seuil puis se masque, sans être téléporté dans une autre maison.
  // Le point final est à 0,45 m derrière la façade, pas devant sa porte.
  { variant: 0, start: [2.0, 0, -4.4], houseIndex: 3, delay: 1.0, speed: 3.1, phase: 3, interiorZone: null, interiorEntryPosition: null, interiorPosition: null, enterAndHide: true }
];

const INTERIOR_HANDOFF_DISTANCE = 2.4;
const INTERIOR_HANDOFF_PROGRESS = 0.75;
const INTERIOR_ENTRY_DURATION = 1.1;

function createArrivalSystem(scene, camera, environment) {
  const openDoor = getDoorTexture(true);
  const closedDoor = getDoorTexture(false);
  const doors = VILLAGER_ARRIVAL.map((config, index) => {
    const house = environment.houses[config.houseIndex];
    if (!house) throw new Error("Maison d’arrivée introuvable : " + config.houseIndex);
    const material = new THREE.MeshBasicMaterial({
      map: openDoor,
      transparent: false,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      depthWrite: true,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    door.name = `arrival-door-${index}`;
    door.position.set(0, -0.34, 0.035);
    door.scale.set(0.19, 0.26, 1);
    door.renderOrder = 4;
    house.front.add(door);
    return door;
  });

  scene.updateMatrixWorld(true);
  const registry = [];
  const actors = VILLAGER_ARRIVAL.map((config, index) => {
    const house = environment.houses[config.houseIndex];
    const approachPosition = house.group.localToWorld(new THREE.Vector3(0, 0, house.depth / 2 + 0.08));
    // Le point d’arrivée initial reste devant la façade, jamais dans son collider.
    const target = [
      approachPosition.x + Math.sin(house.yaw) * 0.95,
      0,
      approachPosition.z + Math.cos(house.yaw) * 0.95
    ];
    const doorWorldPosition = doors[index].getWorldPosition(new THREE.Vector3());
    const doorEntryWorldPosition = house.group.localToWorld(new THREE.Vector3(
      0, 0, house.depth / 2 - EXTERIOR_DOOR_ENTRY_INSIDE_DISTANCE
    ));
    const deltaX = target[0] - config.start[0];
    const deltaZ = target[2] - config.start[2];
    const distance = Math.max(0.001, Math.hypot(deltaX, deltaZ));
    const forward = { x: deltaX / distance, z: deltaZ / distance };
    const doorDeltaX = doorEntryWorldPosition.x - target[0];
    const doorDeltaZ = doorEntryWorldPosition.z - target[2];
    const doorDistance = Math.max(0.001, Math.hypot(doorDeltaX, doorDeltaZ));
    const doorForward = { x: doorDeltaX / doorDistance, z: doorDeltaZ / doorDistance };
    const views = {
      front: getVillagerTextures(config.variant, "front"),
      back: getVillagerTextures(config.variant, "back"),
      side: getVillagerTextures(config.variant, "side")
    };
    // 48 x 80 : le ratio monde 1,08 / 1,80 préserve les proportions du sprite.
    const width = 1.08;
    const height = 1.8;
    const mesh = createBillboard(scene, registry, {
      frames: views.front,
      position: config.start,
      width,
      height,
      tint: config.variant === 1 ? "#b7adb9" : "#aeb8c4",
      frameRate: 10,
      phase: config.phase,
      alphaTest: 0.25,
      billboard: true,
      name: `arrival-villager-${index}`
    });
    return {
      config,
      target,
      doorPosition: [doorWorldPosition.x, 0, doorWorldPosition.z],
      doorEntryPosition: [doorEntryWorldPosition.x, 0, doorEntryWorldPosition.z],
      distance,
      forward,
      doorForward,
      doorEntryElapsed: 0,
      doorEntryStart: null,
      views,
      frames: views.front,
      width,
      height,
      mesh,
      item: registry[registry.length - 1],
      hidden: false,
      progress: 0,
      walkDistance: 0,
      animationTime: 0,
      arrived: false,
      fear: 0,
      hp: PNJ_MAX_HP,
      maxHp: PNJ_MAX_HP,
      state: "alive",
      deathTime: 0,
      flash: 0,
      recoil: 0,
      currentView: "front",
      mirrored: false,
      lastFrameKey: ""
    };
  });
  const interiorActors = [];
  let missionApi = null;

  function villagerTint(actor) {
    return actor.config.variant === 1 ? "#b7adb9" : "#aeb8c4";
  }

  function living(actor) {
    return actor.state !== "dead" && actor.hp > 0;
  }

  function damageActor(actor, amount, hitMesh = actor.mesh, zone = "village") {
    if (!living(actor)) return { hit: false, hp: actor.hp, killed: false };
    const damage = Math.max(0, Number(amount) || 0);
    if (damage <= 0) return { hit: false, hp: actor.hp, killed: false };
    actor.hp = Math.max(0, actor.hp - damage);
    actor.flash = ARRIVAL_HIT_FLASH_SECONDS;
    actor.recoil = ARRIVAL_HIT_FLASH_SECONDS;
    const killed = actor.hp <= 0;
    if (killed) {
      actor.state = "dead";
      actor.deathTime = 0;
    }
    if (MISSION1_ACTIVE && typeof MISSION1_ACTIVE.spawnHitFeedback === "function") {
      MISSION1_ACTIVE.spawnHitFeedback({
        x: hitMesh.position.x,
        y: hitMesh.position.y,
        z: hitMesh.position.z,
        zone,
        color: "#d2d0d0",
        directionX: hitMesh.position.x - camera.position.x,
        directionZ: hitMesh.position.z - camera.position.z,
        source: actor,
        onPurge: () => { actor.flash = 0; actor.recoil = 0; hitMesh.rotation.x = 0; }
      });
    }
    return { hit: true, hp: actor.hp, killed };
  }

  // Les trois fuyards qui rejoignent une maison accessible y restent après
  // leur entrée. Ces sprites sont créés après le snapshot villageObjects et
  // parentés à la zone : la transition ne les confond donc pas avec le décor
  // extérieur à masquer. Le quatrième fuyard n'a pas d'intérieur accessible.
  function attachInteriors(zoneGroups, mission = null) {
    if (mission) missionApi = mission;
    if (interiorActors.length > 0) return;
    actors.forEach((actor, index) => {
      const { interiorZone, interiorEntryPosition, interiorPosition } = actor.config;
      if (!interiorZone || !interiorEntryPosition || !interiorPosition) return;
      const parent = zoneGroups[interiorZone];
      if (!parent) throw new Error(`Zone intérieure absente : ${interiorZone}`);
      const interiorRegistry = [];
      const mesh = createBillboard(scene, interiorRegistry, {
        frames: actor.views.front,
        position: interiorPosition,
        width: actor.width,
        height: actor.height,
        tint: villagerTint(actor),
        animation: false,
        billboard: false,
        alphaTest: 0.25,
        parent,
        name: `arrival-interior-${interiorZone}`
      });
      mesh.visible = false;
      interiorActors.push({
        actor,
        index,
        mesh,
        item: interiorRegistry[interiorRegistry.length - 1],
        parent,
        interiorZone,
        presenceState: "idle",
        enteredAt: 0,
        x: interiorPosition[0],
        z: interiorPosition[2],
        forward: { x: 0, z: -1 },
        currentView: "front",
        mirrored: false,
        lastMirrored: false,
        lastFrameKey: ""
      });
    });
  }

  function makeAttackTarget(id, zone, actor, mesh, afterDamage = null) {
    return {
      id,
      zone,
      position: mesh.position,
      living: () => living(actor) && mesh.visible,
      damage: (amount) => {
        const result = damageActor(actor, amount, mesh, zone);
        if (result.hit && afterDamage) afterDamage();
        return result;
      }
    };
  }

  function getAttackTargets() {
    const targets = [];
    actors.forEach((actor, index) => {
      if (actor.hidden || !actor.mesh.visible || !living(actor)) return;
      targets.push(makeAttackTarget(`arrival-villager-${index}`, "village", actor, actor.mesh, trigger));
    });
    interiorActors.forEach((entry) => {
      const { actor, mesh, interiorZone } = entry;
      if (!actor.hidden || !mesh.visible || !living(actor)) return;
      targets.push(makeAttackTarget(`arrival-villager-${entry.index}`, interiorZone, actor, mesh));
    });
    return targets;
  }

  let mode = "waiting";
  let elapsed = 0;
  const cameraRight = new THREE.Vector3();

  function selectView(actor, position = actor.mesh.position, forward = actor.forward) {
    const toCameraX = camera.position.x - position.x;
    const toCameraZ = camera.position.z - position.z;
    const length = Math.hypot(toCameraX, toCameraZ) || 1;
    const facingDot = (toCameraX * forward.x + toCameraZ * forward.z) / length;
    if (facingDot > 0.45) return "front";
    if (facingDot < -0.45) return "back";
    return "side";
  }

  function setFrame(actor, view, frame, forward = actor.forward) {
    const frameKey = view + ":" + frame;
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenDirection = forward.x * cameraRight.x + forward.z * cameraRight.z;
    const mirrored = view === "side" && screenDirection > 0;
    actor.mesh.scale.x = actor.width * (mirrored ? -1 : 1);
    actor.mirrored = mirrored;
    actor.currentView = view;
    if (frameKey !== actor.lastFrameKey || mirrored !== actor.lastMirrored) {
      actor.mesh.material.map = actor.views[view][frame];
      actor.mesh.material.needsUpdate = true;
      actor.lastFrameKey = frameKey;
      actor.lastMirrored = mirrored;
    }
  }

  function setInteriorFrame(entry, view, frame) {
    const { actor, mesh } = entry;
    const frameKey = view + ":" + frame;
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenDirection = entry.forward.x * cameraRight.x + entry.forward.z * cameraRight.z;
    const mirrored = view === "side" && screenDirection > 0;
    mesh.scale.x = actor.width * (mirrored ? -1 : 1);
    mesh.scale.y = actor.height;
    entry.mirrored = mirrored;
    entry.currentView = view;
    if (frameKey !== entry.lastFrameKey || mirrored !== entry.lastMirrored) {
      mesh.material.map = actor.views[view][frame];
      mesh.material.needsUpdate = true;
      entry.lastFrameKey = frameKey;
      entry.lastMirrored = mirrored;
    }
    entry.item.lastFrame = frame;
  }

  const witness = buildWitness();
  let witnessLastActive = false;

  function buildWitness() {
    const house = environment.houses[WITNESS_HOUSE_INDEX];
    if (!house) return { available: false, state: "dormant", elapsed: 0 };
    const doorWidth = house.data.w * 0.19;
    const doorHeight = house.height * 0.26;
    const doorCenterY = house.height * 0.16;
    const frontZ = house.depth / 2;
    const outward = { x: Math.sin(house.yaw), z: Math.cos(house.yaw) };
    const doorWorld = house.group.localToWorld(new THREE.Vector3(0, doorCenterY, frontZ + 0.075));
    const accessWorld = house.group.localToWorld(new THREE.Vector3(0, 0, frontZ + 2.2));
    const opening = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: openDoor, side: THREE.DoubleSide, toneMapped: false })
    );
    opening.name = "witness-door-opening";
    opening.position.set(0, doorCenterY, frontZ + 0.055);
    opening.scale.set(doorWidth, doorHeight, 1);
    house.group.add(opening);
    const pivot = new THREE.Group();
    pivot.name = "witness-door-pivot";
    pivot.position.set(-doorWidth / 2, doorCenterY, frontZ + 0.11);
    house.group.add(pivot);
    const slab = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: closedDoor, side: THREE.DoubleSide, toneMapped: false })
    );
    slab.name = "witness-door-slab";
    slab.position.set(doorWidth / 2, 0, 0);
    slab.scale.set(doorWidth, doorHeight, 1);
    pivot.add(slab);

    const views = {
      front: getVillagerTextures(1, "front"),
      back: getVillagerTextures(1, "back"),
      side: getVillagerTextures(1, "side")
    };
    const womanHeight = Math.min(1.8, doorHeight * 0.90);
    const womanWidth = womanHeight * 0.60;
    const womanWorld = house.group.localToWorld(new THREE.Vector3(0, 0, frontZ + 0.078));
    const baseY = doorCenterY - doorHeight / 2;
    const registry = [];
    const womanMesh = createBillboard(scene, registry, {
      frames: views.front,
      position: [womanWorld.x, baseY, womanWorld.z],
      width: womanWidth,
      height: womanHeight,
      tint: "#b7adb9",
      animation: false,
      billboard: true,
      alphaTest: 0.25,
      name: "witness-woman"
    });
    womanMesh.material.transparent = true;
    womanMesh.material.needsUpdate = true;
    womanMesh.material.opacity = 0;
    womanMesh.visible = false;
    const woman = {
      mesh: womanMesh,
      item: registry[registry.length - 1],
      views,
      width: womanWidth,
      height: womanHeight,
      baseX: womanWorld.x,
      baseY,
      baseZ: womanWorld.z,
      forward: { x: outward.x, z: outward.z },
      config: { phase: 1 },
      walkDistance: 0,
      currentView: "front",
      mirrored: false,
      lastMirrored: false,
      lastFrameKey: ""
    };
    const corpse = createGroundDecal(scene, {
      texture: getCorpseTexture(1),
      position: [doorWorld.x + outward.x * 0.58, doorWorld.z + outward.z * 0.58],
      width: 1.70,
      height: 0.90,
      rotation: house.yaw + 0.08,
      tint: "#d0d0d0"
    });
    corpse.name = "witness-threshold-corpse";
    corpse.visible = false;
    corpse.material.opacity = 0;
    return {
      available: true,
      state: "dormant",
      elapsed: 0,
      visualTime: 0,
      houseIndex: WITNESS_HOUSE_INDEX,
      doorPosition: { x: doorWorld.x, z: doorWorld.z },
      accessPosition: { x: accessWorld.x, z: accessWorld.z },
      outward,
      opening,
      pivot,
      slab,
      woman,
      corpse
    };
  }

  function witnessText() {
    if (witness.state === "opening" || witness.state === "observe") return WITNESS_TEXTS.arrival;
    if (witness.state === "murmur") return WITNESS_TEXTS.murmur;
    if (witness.state === "closing") return WITNESS_TEXTS.close;
    return "";
  }

  function resetWitness() {
    witnessLastActive = false;
    if (!witness.available) return;
    witness.state = "dormant";
    witness.elapsed = 0;
    witness.visualTime = 0;
    witness.pivot.rotation.y = 0;
    witness.woman.mesh.visible = false;
    witness.woman.mesh.material.opacity = 0;
    witness.woman.mesh.position.set(witness.woman.baseX, witness.woman.baseY + witness.woman.height / 2, witness.woman.baseZ);
    witness.woman.mesh.rotation.set(0, 0, 0);
    witness.woman.mesh.scale.set(witness.woman.width, witness.woman.height, 1);
    witness.woman.lastFrameKey = "";
    witness.woman.lastMirrored = false;
    witness.corpse.visible = false;
    witness.corpse.material.opacity = 0;
  }

  function advanceWitness(step, events) {
    let remaining = step;
    let transitions = 0;
    while (remaining > 0 && transitions < 8) {
      const durations = {
        opening: WITNESS_OPEN_SECONDS,
        observe: WITNESS_OBSERVE_SECONDS,
        murmur: WITNESS_MURMUR_SECONDS,
        closing: WITNESS_CLOSE_SECONDS,
        reveal: WITNESS_REVEAL_SECONDS
      };
      const duration = durations[witness.state];
      if (!duration) break;
      const left = duration - witness.elapsed;
      if (remaining < left) {
        witness.elapsed += remaining;
        break;
      }
      remaining -= left;
      witness.elapsed = 0;
      transitions += 1;
      if (witness.state === "opening") {
        witness.state = "observe";
      } else if (witness.state === "observe") {
        witness.state = "murmur";
        events.push({ type: "witnessSubtitle", text: WITNESS_TEXTS.murmur, duration: 3.2 });
      } else if (witness.state === "murmur") {
        witness.state = "closing";
        events.push({ type: "witnessSubtitle", text: WITNESS_TEXTS.close, duration: 1.4 });
      } else if (witness.state === "closing") {
        witness.state = "reveal";
        events.push({ type: "witnessSlam" });
        events.push({ type: "witnessSubtitle", text: WITNESS_TEXTS.corpse, duration: 5.4 });
      } else if (witness.state === "reveal") {
        witness.state = "done";
      }
    }
  }

  function updateWitness(step, time, enabled, exteriorVisible = true, animationEnabled = true) {
    const events = [];
    if (!witness.available) return events;
    const active = Boolean(enabled && exteriorVisible);
    if (witness.state !== "dormant" && witnessLastActive && !active) {
      events.push({ type: "witnessSubtitle", text: "", duration: 0 });
    }
    if (witness.state !== "dormant" && !witnessLastActive && active) {
      const text = witnessText();
      if (text) events.push({ type: "witnessSubtitle", text, duration: 4 });
    }
    witnessLastActive = active;
    if (active && witness.state === "dormant") {
      const distance = Math.hypot(camera.position.x - witness.accessPosition.x, camera.position.z - witness.accessPosition.z);
      const frontDistance = (camera.position.x - witness.doorPosition.x) * witness.outward.x
        + (camera.position.z - witness.doorPosition.z) * witness.outward.z;
      if (distance <= WITNESS_TRIGGER_RADIUS && frontDistance > 0.35) {
        witness.state = "opening";
        witness.elapsed = 0;
        events.push({ type: "witnessSubtitle", text: WITNESS_TEXTS.arrival, duration: 3.0 });
      }
    }
    if (active && step > 0) {
      witness.visualTime += step;
      if (witness.state !== "dormant") advanceWitness(step, events);
    }

    let angle = 0;
    let womanVisible = false;
    let womanOpacity = 0;
    let closeProgress = 0;
    let corpseOpacity = 0;
    if (witness.state === "opening") {
      const progress = clampNumber(witness.elapsed / WITNESS_OPEN_SECONDS, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      angle = WITNESS_OPEN_ANGLE * eased;
      womanVisible = progress > 0.12;
      womanOpacity = clampNumber((progress - 0.12) / 0.30, 0, 1);
    } else if (witness.state === "observe" || witness.state === "murmur") {
      angle = WITNESS_OPEN_ANGLE;
      womanVisible = true;
      womanOpacity = 1;
    } else if (witness.state === "closing") {
      closeProgress = clampNumber(witness.elapsed / WITNESS_CLOSE_SECONDS, 0, 1);
      angle = WITNESS_OPEN_ANGLE * (1 - closeProgress * closeProgress);
      womanVisible = true;
      womanOpacity = 1 - closeProgress;
    } else if (witness.state === "reveal") {
      corpseOpacity = clampNumber(witness.elapsed / WITNESS_REVEAL_SECONDS, 0, 1);
    } else if (witness.state === "done") {
      corpseOpacity = 1;
    }
    witness.pivot.rotation.y = angle;
    const woman = witness.woman;
    woman.mesh.visible = exteriorVisible && womanVisible;
    woman.mesh.material.opacity = womanOpacity;
    witness.corpse.visible = exteriorVisible && (witness.state === "reveal" || witness.state === "done");
    witness.corpse.material.opacity = corpseOpacity;
    if (woman.mesh.visible) {
      const breath = animationEnabled ? Math.sin(witness.visualTime * 2.2) * 0.008 : 0;
      const murmurLean = animationEnabled && witness.state === "murmur"
        ? Math.sin(clampNumber(witness.elapsed / WITNESS_MURMUR_SECONDS, 0, 1) * Math.PI) * 0.018
        : 0;
      woman.mesh.position.set(
        woman.baseX - witness.outward.x * closeProgress * 0.16,
        woman.baseY + woman.height / 2 + breath - murmurLean,
        woman.baseZ - witness.outward.z * closeProgress * 0.16
      );
      woman.mesh.rotation.y = billboardYaw(camera.position, woman.mesh.position.x, woman.mesh.position.z);
      woman.mesh.rotation.z = animationEnabled && witness.state === "observe" ? Math.sin(witness.visualTime * 1.4) * 0.008 : 0;
      const view = selectView(woman, woman.mesh.position, woman.forward);
      setFrame(woman, view, 0, woman.forward);
      woman.item.x = woman.mesh.position.x;
      woman.item.z = woman.mesh.position.z;
    } else {
      woman.mesh.rotation.z = 0;
    }
    return events;
  }

  function getWitnessState() {
    if (!witness.available) return { available: false, state: "dormant" };
    return {
      available: true,
      state: witness.state,
      elapsed: witness.elapsed,
      visualTime: witness.visualTime,
      houseIndex: witness.houseIndex,
      doorPosition: { ...witness.doorPosition },
      accessPosition: { ...witness.accessPosition },
      doorAngle: witness.pivot.rotation.y,
      womanVisible: witness.woman.mesh.visible,
      womanOpacity: witness.woman.mesh.material.opacity,
      corpseVisible: witness.corpse.visible,
      corpseOpacity: witness.corpse.material.opacity
    };
  }

  function advanceVillagerWalk(actor, previousX, previousZ, moving) {
    if (!moving) return 0;
    const traveled = Math.hypot(actor.mesh.position.x - previousX, actor.mesh.position.z - previousZ);
    if (traveled > 0.000001 && traveled < 0.5) actor.walkDistance += traveled;
    return traveled;
  }

  function advanceInteriorWalk(actor, entry, previousX, previousZ, moving) {
    if (!moving) return 0;
    const traveled = Math.hypot(entry.x - previousX, entry.z - previousZ);
    if (traveled > 0.000001 && traveled < 0.5) actor.walkDistance += traveled;
    return traveled;
  }

  function villagerWalkFrame(actor, view, moving, animationEnabled) {
    if (!moving || !animationEnabled) return 0;
    const frames = actor.views[view];
    return (Math.floor(actor.walkDistance / VILLAGER_WALK_CYCLE_METERS * frames.length) + actor.config.phase) % frames.length;
  }

  function villagerBob(actor, moving, time, animationEnabled) {
    if (!animationEnabled) return 0;
    if (moving) {
      const cycle = actor.walkDistance / VILLAGER_WALK_CYCLE_METERS * Math.PI * 2 + actor.config.phase * Math.PI / 2;
      return Math.abs(Math.sin(cycle)) * 0.035;
    }
    return Math.sin(time * 1.7 + actor.config.phase) * VILLAGER_REST_BREATH_METERS;
  }

  function reset() {
    mode = "waiting";
    elapsed = 0;
    actors.forEach((actor) => {
      const start = actor.config.start;
      actor.hidden = false;
      actor.progress = 0;
      actor.walkDistance = 0;
      actor.animationTime = 0;
      actor.arrived = false;
      actor.doorEntryElapsed = 0;
      actor.doorEntryStart = null;
      actor.fear = 0;
      actor.hp = actor.maxHp;
      actor.state = "alive";
      actor.deathTime = 0;
      actor.flash = 0;
      actor.recoil = 0;
      actor.mesh.visible = true;
      actor.mesh.position.set(start[0], actor.height / 2, start[2]);
      actor.mesh.scale.set(actor.width, actor.height, 1);
      actor.mesh.rotation.set(0, 0, 0);
      actor.mesh.material.color.set(villagerTint(actor));
      actor.item.x = start[0];
      actor.item.z = start[2];
      actor.item.lastFrame = -1;
      actor.currentView = "front";
      actor.mirrored = false;
      actor.lastMirrored = false;
      actor.lastFrameKey = "front:0";
      actor.mesh.material.map = actor.views.front[0];
      actor.mesh.material.needsUpdate = true;
    });
    interiorActors.forEach((entry) => {
      const { mesh, item, actor } = entry;
      mesh.visible = false;
      mesh.scale.set(actor.width, actor.height, 1);
      mesh.rotation.set(0, 0, 0);
      mesh.material.color.set(villagerTint(actor));
      mesh.material.map = actor.views.front[0];
      mesh.material.needsUpdate = true;
      entry.presenceState = "idle";
      entry.enteredAt = 0;
      entry.x = actor.config.interiorPosition[0];
      entry.z = actor.config.interiorPosition[2];
      entry.forward.x = 0;
      entry.forward.z = -1;
      entry.currentView = "front";
      entry.mirrored = false;
      entry.lastMirrored = false;
      entry.lastFrameKey = "front:0";
      const [x, , z] = actor.config.interiorPosition;
      mesh.position.set(x, actor.height / 2, z);
      item.x = x;
      item.z = z;
      item.lastFrame = -1;
    });
    doors.forEach((door) => {
      door.material.map = openDoor;
      door.material.needsUpdate = true;
    });
    resetWitness();
  }

  function trigger() {
    if (mode !== "waiting") return;
    mode = "fleeing";
    elapsed = 0;
  }

  function constrainActorPosition(actor) {
    const next = { x: actor.mesh.position.x, z: actor.mesh.position.z };
    for (let iteration = 0; iteration < 4; iteration += 1) {
      resolveCircleCollisions(next, 0.22);
      resolveHouseCollisions(next, 0.22);
    }
    next.x = clampNumber(next.x, PLAYER_BOUNDS.minX + 0.22, PLAYER_BOUNDS.maxX - 0.22);
    next.z = clampNumber(next.z, PLAYER_BOUNDS.minZ + 0.22, PLAYER_BOUNDS.maxZ - 0.22);
    actor.mesh.position.x = next.x;
    actor.mesh.position.z = next.z;
  }

  function beginInteriorEntry(entry, time) {
    const { actor } = entry;
    actor.hidden = true;
    actor.progress = 1;
    actor.mesh.visible = false;
    entry.presenceState = "entering";
    entry.enteredAt = time;
    const [x, , z] = actor.config.interiorEntryPosition;
    entry.x = x;
    entry.z = z;
    entry.mesh.position.set(x, actor.height / 2, z);
    entry.item.x = x;
    entry.item.z = z;
    const door = doors[entry.index];
    door.material.map = closedDoor;
    door.material.needsUpdate = true;
  }

  function resolveInteriorCircle(position, obstacle, radius) {
    let dx = position.x - obstacle.x;
    let dz = position.z - obstacle.z;
    let distance = Math.hypot(dx, dz);
    const minimum = obstacle.r + radius;
    if (distance >= minimum) return;
    if (distance < 0.001) {
      dx = 1;
      dz = 0;
      distance = 1;
    }
    position.x = obstacle.x + (dx / distance) * minimum;
    position.z = obstacle.z + (dz / distance) * minimum;
  }

  function resolveInteriorRect(position, rect, radius) {
    const dx = position.x - rect.x;
    const dz = position.z - rect.z;
    const maximumX = rect.w / 2 + radius;
    const maximumZ = rect.d / 2 + radius;
    if (Math.abs(dx) >= maximumX || Math.abs(dz) >= maximumZ) return;
    const pushX = maximumX - Math.abs(dx);
    const pushZ = maximumZ - Math.abs(dz);
    if (pushX < pushZ) position.x = rect.x + (dx < 0 ? -1 : 1) * maximumX;
    else position.z = rect.z + (dz < 0 ? -1 : 1) * maximumZ;
  }

  function interiorGeometry(entry, activeZone) {
    if (missionApi && activeZone === entry.interiorZone) return missionApi.getZoneGeometry();
    const zone = MISSION1_ZONE_DEFINITIONS[entry.interiorZone];
    return { rects: zone.rects || [], obstacles: zone.obstacles || [] };
  }

  function constrainInteriorPosition(entry, position, geometry) {
    const zone = MISSION1_ZONE_DEFINITIONS[entry.interiorZone];
    const [centerX, centerZ] = zone.center;
    const radius = INTERIOR_ACTOR_RADIUS;
    for (let iteration = 0; iteration < 4; iteration += 1) {
      position.x = clampNumber(position.x, centerX - zone.width / 2 + radius, centerX + zone.width / 2 - radius);
      position.z = clampNumber(position.z, centerZ - zone.depth / 2 + radius, centerZ + zone.depth / 2 - radius);
      (geometry.rects || []).forEach((rect) => resolveInteriorRect(position, rect, radius));
      (geometry.obstacles || []).forEach((obstacle) => resolveInteriorCircle(position, obstacle, radius));
    }
    position.x = clampNumber(position.x, centerX - zone.width / 2 + radius, centerX + zone.width / 2 - radius);
    position.z = clampNumber(position.z, centerZ - zone.depth / 2 + radius, centerZ + zone.depth / 2 - radius);
    return position;
  }

  function moveInteriorActor(entry, dx, dz, geometry) {
    const startX = entry.x;
    const startZ = entry.z;
    const attempt = (moveX, moveZ) => {
      const position = { x: startX, z: startZ };
      const distance = Math.hypot(moveX, moveZ);
      const substeps = Math.max(1, Math.ceil(distance / 0.12));
      for (let index = 0; index < substeps; index += 1) {
        position.x += moveX / substeps;
        position.z += moveZ / substeps;
        constrainInteriorPosition(entry, position, geometry);
      }
      return position;
    };
    const direct = attempt(dx, dz);
    let best = direct;
    let bestDistance = Math.hypot(direct.x - startX, direct.z - startZ);
    if (bestDistance < Math.hypot(dx, dz) * 0.35) {
      [attempt(-dz, dx), attempt(dz, -dx)].forEach((candidate) => {
        const distance = Math.hypot(candidate.x - startX, candidate.z - startZ);
        if (distance > bestDistance) {
          best = candidate;
          bestDistance = distance;
        }
      });
    }
    entry.x = best.x;
    entry.z = best.z;
  }

  function updateInteriors(time, animationEnabled = true, step = 0, activeZone = null) {
    // setZoneVisibility restaure les objets du village à la sortie. Un fuyard
    // dont l’entrée est terminée doit malgré tout rester masqué dehors.
    actors.forEach((actor) => {
      if (actor.hidden) actor.mesh.visible = false;
    });
    interiorActors.forEach((entry) => {
      const { actor, mesh, item } = entry;
      if (!living(actor)) {
        mesh.rotation.x = 0;
        if (!actor.hidden) {
          mesh.visible = false;
          return;
        }
        actor.deathTime += Math.max(0, step);
        const progress = clampNumber(actor.deathTime / PNJ_DEATH_SECONDS, 0, 1);
        mesh.visible = progress < 1;
        mesh.rotation.z = (actor.config.phase % 2 ? 1 : -1) * progress * 1.35;
        mesh.position.y = actor.height / 2 - progress * 0.55;
        mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : villagerTint(actor));
        return;
      }
      mesh.visible = actor.hidden;
      if (!actor.hidden) return;
      // Une frame de pause ne change ni la position, ni la frame de fuite.
      if (step <= 0 && entry.presenceState === "fleeing") return;
      const previousX = entry.x;
      const previousZ = entry.z;
      const entering = entry.presenceState === "entering";
      if (entry.presenceState === "idle") entry.presenceState = "inside";
      const [finalX, , finalZ] = actor.config.interiorPosition;
      const [entryX, , entryZ] = actor.config.interiorEntryPosition;
      if (entry.presenceState === "entering") {
        const progress = clampNumber((time - entry.enteredAt) / INTERIOR_ENTRY_DURATION, 0, 1);
        const eased = progress * progress * (3 - 2 * progress);
        entry.x = entryX + (finalX - entryX) * eased;
        entry.z = entryZ + (finalZ - entryZ) * eased;
        const entryDistance = Math.hypot(finalX - entryX, finalZ - entryZ) || 1;
        entry.forward.x = (finalX - entryX) / entryDistance;
        entry.forward.z = (finalZ - entryZ) / entryDistance;
        if (progress >= 1) entry.presenceState = "inside";
      }
      const playerHere = activeZone === entry.interiorZone && step > 0;
      if (step > 0 && playerHere && entry.presenceState === "inside") entry.presenceState = "fleeing";
      else if (step > 0 && !playerHere && entry.presenceState === "fleeing") entry.presenceState = "inside";
      const moving = playerHere && entry.presenceState === "fleeing";
      if (moving) {
        let dx = entry.x - camera.position.x;
        let dz = entry.z - camera.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 0.001) {
          dx = entry.forward.x || 0;
          dz = entry.forward.z || -1;
        } else {
          dx /= distance;
          dz /= distance;
        }
        const length = Math.hypot(dx, dz) || 1;
        entry.forward.x = dx / length;
        entry.forward.z = dz / length;
        moveInteriorActor(entry, entry.forward.x * INTERIOR_FLEE_SPEED * step, entry.forward.z * INTERIOR_FLEE_SPEED * step, interiorGeometry(entry, activeZone));
      }
      const walking = moving || entering;
      advanceInteriorWalk(actor, entry, previousX, previousZ, walking && step > 0);
      const bob = villagerBob(actor, walking, actor.animationTime, animationEnabled);
      mesh.position.set(entry.x, actor.height / 2 + bob, entry.z);
      mesh.rotation.x = -ARRIVAL_HIT_RECOIL_TILT * (actor.recoil / ARRIVAL_HIT_FLASH_SECONDS);
      mesh.rotation.z = 0;
      mesh.rotation.y = billboardYaw(camera.position, entry.x, entry.z);
      item.x = entry.x;
      item.z = entry.z;
      const view = walking ? selectView(actor, mesh.position, entry.forward) : "front";
      const frame = villagerWalkFrame(actor, view, walking, animationEnabled);
      setInteriorFrame(entry, view, frame);
      mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : villagerTint(actor));
    });
  }

  function updateExteriorDoorEntry(actor, door, step, time, exteriorVisible) {
    const start = actor.doorEntryStart;
    if (!start) return 0;
    actor.doorEntryElapsed += Math.max(0, step);
    const progress = clampNumber(actor.doorEntryElapsed / EXTERIOR_DOOR_ENTRY_DURATION, 0, 1);
    const doorEased = progress * progress * (3 - 2 * progress);
    const [entryX, , entryZ] = actor.doorEntryPosition;
    // Seule cette courte traversée ignore le collider : le point d’arrivée
    // extérieur reste soumis aux collisions et aucun intérieur n’est téléporté.
    // Le centre franchit réellement la façade avant le masquage abstrait.
    actor.mesh.position.x = start.x + (entryX - start.x) * doorEased;
    actor.mesh.position.z = start.z + (entryZ - start.z) * doorEased;
    actor.mesh.position.y = actor.height / 2;
    actor.mesh.visible = exteriorVisible;
    actor.item.x = actor.mesh.position.x;
    actor.item.z = actor.mesh.position.z;
    actor.mesh.rotation.x = -ARRIVAL_HIT_RECOIL_TILT * (actor.recoil / ARRIVAL_HIT_FLASH_SECONDS);
    actor.mesh.rotation.z = 0;
    actor.mesh.rotation.y = billboardYaw(camera.position, actor.item.x, actor.item.z);
    const view = selectView(actor, actor.mesh.position, actor.doorForward);
    const frame = Math.floor(time * 10 + actor.config.phase) % actor.views[view].length;
    setFrame(actor, view, frame, actor.doorForward);
    actor.mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : villagerTint(actor));
    if (progress < 1) return 0;
    actor.hidden = true;
    actor.mesh.visible = false;
    actor.doorEntryStart = null;
    door.material.map = closedDoor;
    door.material.needsUpdate = true;
    return 1;
  }

  function updateExteriorDeath(actor, step, exteriorVisible) {
    if (actor.hidden) {
      actor.mesh.visible = false;
      return;
    }
    actor.deathTime += Math.max(0, step);
    actor.mesh.rotation.x = 0;
    const progress = clampNumber(actor.deathTime / PNJ_DEATH_SECONDS, 0, 1);
    actor.mesh.visible = exteriorVisible && progress < 1;
    actor.mesh.rotation.y = billboardYaw(camera.position, actor.mesh.position.x, actor.mesh.position.z);
    actor.mesh.rotation.z = (actor.config.phase % 2 ? 1 : -1) * progress * 1.35;
    actor.mesh.position.y = actor.height / 2 - progress * 0.55;
    actor.mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : villagerTint(actor));
  }

  function update(step, time, proximityEnabled = false, exteriorVisible = true, activeZone = null, animationEnabled = true) {
    // La fuite continue hors écran pour qu’une entrée anticipée du joueur ne
    // fige jamais un fuyard entre l’extérieur et sa présence intérieure.
    // exteriorVisible évite seulement de réactiver ses sprites dans une autre zone.
    let closedDoors = 0;
    if (mode === "waiting" && proximityEnabled && camera.position.z <= VILLAGE_ENTRY_Z) {
      const playerIsClose = actors.some((actor) => !actor.hidden && living(actor) && Math.hypot(
        camera.position.x - actor.mesh.position.x,
        camera.position.z - actor.mesh.position.z
      ) < 2.65);
      if (playerIsClose) trigger();
    }
    if (mode === "fleeing") elapsed += step;

    actors.forEach((actor, index) => {
      actor.animationTime += Math.max(0, step);
      actor.flash = Math.max(0, actor.flash - step);
      actor.recoil = Math.max(0, actor.recoil - step);
      if (!living(actor)) {
        // Une mort pendant la traversée annule l’entrée : le corps est ramené
        // hors du collider si le seuil était déjà franchi, et la porte reste ouverte.
        if (actor.doorEntryStart) {
          actor.doorEntryStart = null;
          constrainActorPosition(actor);
          actor.item.x = actor.mesh.position.x;
          actor.item.z = actor.mesh.position.z;
        }
        updateExteriorDeath(actor, step, exteriorVisible);
        return;
      }
      if (actor.hidden) {
        actor.mesh.visible = false;
        return;
      }
      if (actor.doorEntryStart) {
        closedDoors += updateExteriorDoorEntry(actor, doors[index], step, actor.animationTime, exteriorVisible);
        return;
      }
      const previousX = actor.mesh.position.x;
      const previousZ = actor.mesh.position.z;
      const config = actor.config;
      let running = false;
      if (mode === "fleeing") {
        const localTime = elapsed - config.delay;
        if (localTime > 0 && !actor.arrived) {
          running = true;
          const playerDistance = Math.hypot(
            camera.position.x - actor.mesh.position.x,
            camera.position.z - actor.mesh.position.z
          );
          const fearBoost = playerDistance < 3.8 ? 1.42 : 1;
          actor.fear = clampNumber(1 - playerDistance / 5, 0, 1);
          actor.progress = clampNumber(actor.progress + step * config.speed * fearBoost / actor.distance, 0, 1);
          actor.mesh.position.x = config.start[0] + (actor.target[0] - config.start[0]) * actor.progress;
          actor.mesh.position.z = config.start[2] + (actor.target[2] - config.start[2]) * actor.progress;
        }
      }

      constrainActorPosition(actor);
      advanceVillagerWalk(actor, previousX, previousZ, running && step > 0);
      const interiorEntry = interiorActors.find((entry) => entry.actor === actor);
      const remainingDistance = actor.distance * (1 - actor.progress);
      if (running && step > 0 && interiorEntry && activeZone === interiorEntry.interiorZone
        && actor.progress >= INTERIOR_HANDOFF_PROGRESS && remainingDistance <= INTERIOR_HANDOFF_DISTANCE) {
        // Le relais ne se fait que près de la porte et pendant que le monde
        // avance. Le progrès minimal évite qu’un court trajet soit déjà assez
        // proche du seuil à son point de départ. Le sprite extérieur cède la
        // place à une entrée visible, sans pop à la position finale.
        beginInteriorEntry(interiorEntry, time);
        closedDoors += 1;
        return;
      }
      actor.mesh.visible = exteriorVisible;
      actor.item.x = actor.mesh.position.x;
      actor.item.z = actor.mesh.position.z;
      actor.mesh.rotation.x = -ARRIVAL_HIT_RECOIL_TILT * (actor.recoil / ARRIVAL_HIT_FLASH_SECONDS);
      actor.mesh.rotation.z = 0;
      actor.mesh.rotation.y = billboardYaw(camera.position, actor.item.x, actor.item.z);
      const walking = running;
      actor.mesh.position.y = actor.height / 2 + villagerBob(actor, walking, actor.animationTime, animationEnabled);
      const view = walking ? selectView(actor) : "front";
      const frame = villagerWalkFrame(actor, view, walking, animationEnabled);
      setFrame(actor, view, frame);
      actor.mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : villagerTint(actor));

      if (running && actor.progress >= 1) {
        actor.arrived = true;
        const door = doors[index];
        if (!interiorEntry && config.enterAndHide) {
          actor.doorEntryElapsed = 0;
          actor.doorEntryStart = { x: actor.mesh.position.x, z: actor.mesh.position.z };
          actor.mesh.position.y = actor.height / 2;
          return;
        }
        door.material.map = closedDoor;
        door.material.needsUpdate = true;
        closedDoors += 1;
        if (interiorEntry) {
          actor.hidden = true;
          actor.mesh.visible = false;
        } else {
          // Une façade sans relais ni cachette explicite conserve le PNJ visible et tuable.
          actor.mesh.position.y = actor.height / 2;
          setFrame(actor, "front", 0);
        }
      }
    });
    return closedDoors;
  }

  reset();
  return {
    update,
    updateInteriors,
    updateWitness,
    getWitnessState,
    attachInteriors,
    getAttackTargets,
    trigger,
    reset,
    actors,
    doors,
    witness,
    getInteriorActors: () => interiorActors,
    getMode: () => mode,
    getElapsed: () => elapsed
  };
}
