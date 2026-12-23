const VILLAGER_ARRIVAL = [
  { variant: 0, start: [-1.4, 0, 5.4], houseIndex: 0, delay: 0, speed: 3.2, phase: 0, interiorZone: "house1", interiorEntryPosition: [-80, 0, 10.5], interiorPosition: [-83.2, 0, 6.8] },
  { variant: 1, start: [0.8, 0, 2.8], houseIndex: 1, delay: 0.3, speed: 3.0, phase: 1, interiorZone: "house2", interiorEntryPosition: [-120, 0, 11.5], interiorPosition: [-122.5, 0, 7.2] },
  { variant: 1, start: [-1.8, 0, -1.8], houseIndex: 2, delay: 0.65, speed: 3.3, phase: 2, interiorZone: "house3", interiorEntryPosition: [-160, 0, 10.5], interiorPosition: [-161.5, 0, 6.8] },
  // Ce quatrième fuyard rejoint une façade sans intérieur accessible : il ne
  // doit pas être téléporté dans une autre maison pour remplir artificiellement.
  { variant: 0, start: [2.0, 0, -4.4], houseIndex: 3, delay: 1.0, speed: 3.1, phase: 3, interiorZone: null, interiorEntryPosition: null, interiorPosition: null }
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
    const doorPosition = house.group.localToWorld(new THREE.Vector3(0, 0, house.depth / 2 + 0.08));
    // Le point d’arrivée est devant la façade, jamais dans son collider.
    const target = [
      doorPosition.x + Math.sin(house.yaw) * 0.95,
      0,
      doorPosition.z + Math.cos(house.yaw) * 0.95
    ];
    const deltaX = target[0] - config.start[0];
    const deltaZ = target[2] - config.start[2];
    const distance = Math.max(0.001, Math.hypot(deltaX, deltaZ));
    const forward = { x: deltaX / distance, z: deltaZ / distance };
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
      distance,
      forward,
      views,
      frames: views.front,
      width,
      height,
      mesh,
      item: registry[registry.length - 1],
      hidden: false,
      progress: 0,
      fear: 0,
      currentView: "front",
      mirrored: false,
      lastFrameKey: ""
    };
  });
  const interiorActors = [];

  // Les trois fuyards qui rejoignent une maison accessible y restent après
  // leur entrée. Ces sprites sont créés après le snapshot villageObjects et
  // parentés à la zone : la transition ne les confond donc pas avec le décor
  // extérieur à masquer. Le quatrième fuyard n'a pas d'intérieur accessible.
  function attachInteriors(zoneGroups) {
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
        tint: actor.config.variant === 1 ? "#b7adb9" : "#aeb8c4",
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
        enteredAt: 0
      });
    });
  }

  function updateInteriors(time, animationEnabled = true) {
    // setZoneVisibility restaure les objets du village à la sortie. Un fuyard
    // dont l’entrée est terminée doit malgré tout rester masqué dehors.
    actors.forEach((actor) => {
      if (actor.hidden) actor.mesh.visible = false;
    });
    interiorActors.forEach((entry) => {
      const { actor, mesh, item } = entry;
      mesh.visible = actor.hidden;
      if (!actor.hidden) return;
      // Une course extérieure terminée installe directement le fuyard. Lors
      // d’une entrée anticipée du joueur, la transition par le seuil est jouée
      // au lieu de faire apparaître le sprite directement à sa place finale.
      if (entry.presenceState === "idle") entry.presenceState = "inside";
      const [finalX, , finalZ] = actor.config.interiorPosition;
      const [entryX, , entryZ] = actor.config.interiorEntryPosition;
      let x = finalX;
      let z = finalZ;
      if (entry.presenceState === "entering") {
        const progress = clampNumber((time - entry.enteredAt) / INTERIOR_ENTRY_DURATION, 0, 1);
        const eased = progress * progress * (3 - 2 * progress);
        x = entryX + (finalX - entryX) * eased;
        z = entryZ + (finalZ - entryZ) * eased;
        if (progress >= 1) entry.presenceState = "inside";
      }
      const bob = animationEnabled && entry.presenceState === "inside"
        ? Math.sin(time * 1.7 + actor.config.phase) * 0.012
        : 0;
      mesh.position.set(x, actor.height / 2 + bob, z);
      mesh.rotation.y = billboardYaw(camera.position, x, z);
      item.x = x;
      item.z = z;
      item.lastFrame = 0;
      if (mesh.material.map !== actor.views.front[0]) {
        mesh.material.map = actor.views.front[0];
        mesh.material.needsUpdate = true;
      }
    });
  }

  let mode = "waiting";
  let elapsed = 0;
  const cameraRight = new THREE.Vector3();

  function selectView(actor) {
    const toCameraX = camera.position.x - actor.mesh.position.x;
    const toCameraZ = camera.position.z - actor.mesh.position.z;
    const length = Math.hypot(toCameraX, toCameraZ) || 1;
    const facingDot = (toCameraX * actor.forward.x + toCameraZ * actor.forward.z) / length;
    if (facingDot > 0.45) return "front";
    if (facingDot < -0.45) return "back";
    return "side";
  }

  function setFrame(actor, view, frame) {
    const frameKey = view + ":" + frame;
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenDirection = actor.forward.x * cameraRight.x + actor.forward.z * cameraRight.z;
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

  function reset() {
    mode = "waiting";
    elapsed = 0;
    actors.forEach((actor) => {
      const start = actor.config.start;
      actor.hidden = false;
      actor.progress = 0;
      actor.fear = 0;
      actor.mesh.visible = true;
      actor.mesh.position.set(start[0], actor.height / 2, start[2]);
      actor.mesh.scale.set(actor.width, actor.height, 1);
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
      entry.presenceState = "idle";
      entry.enteredAt = 0;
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
    entry.mesh.position.set(x, actor.height / 2, z);
    entry.item.x = x;
    entry.item.z = z;
    const door = doors[entry.index];
    door.material.map = closedDoor;
    door.material.needsUpdate = true;
  }

  function update(step, time, proximityEnabled = false, exteriorVisible = true, activeZone = null) {
    // La fuite continue hors écran pour qu’une entrée anticipée du joueur ne
    // fige jamais un fuyard entre l’extérieur et sa présence intérieure.
    // exteriorVisible évite seulement de réactiver ses sprites dans une autre zone.
    let closedDoors = 0;
    if (mode === "waiting" && proximityEnabled && camera.position.z <= VILLAGE_ENTRY_Z) {
      const playerIsClose = actors.some((actor) => !actor.hidden && Math.hypot(
        camera.position.x - actor.mesh.position.x,
        camera.position.z - actor.mesh.position.z
      ) < 2.65);
      if (playerIsClose) trigger();
    }
    if (mode === "fleeing") elapsed += step;

    actors.forEach((actor, index) => {
      if (actor.hidden) {
        actor.mesh.visible = false;
        return;
      }
      const config = actor.config;
      let running = false;
      if (mode === "fleeing") {
        const localTime = elapsed - config.delay;
        if (localTime > 0) {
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
      actor.mesh.rotation.x = 0;
      actor.mesh.rotation.z = 0;
      actor.mesh.rotation.y = billboardYaw(camera.position, actor.item.x, actor.item.z);
      actor.mesh.position.y = actor.height / 2 + (running ? Math.abs(Math.sin(time * 12 + config.phase)) * 0.045 : 0);
      const view = running ? selectView(actor) : "front";
      const frame = running ? Math.floor(time * 10 + config.phase) % actor.views[view].length : 0;
      setFrame(actor, view, frame);

      if (running && actor.progress >= 1) {
        actor.hidden = true;
        actor.mesh.visible = false;
        const door = doors[index];
        door.material.map = closedDoor;
        door.material.needsUpdate = true;
        closedDoors += 1;
      }
    });
    return closedDoors;
  }

  reset();
  return {
    update,
    updateInteriors,
    attachInteriors,
    trigger,
    reset,
    actors,
    doors,
    getInteriorActors: () => interiorActors,
    getMode: () => mode,
    getElapsed: () => elapsed
  };
}
