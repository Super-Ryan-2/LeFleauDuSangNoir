const VILLAGER_ARRIVAL = [
  { variant: 0, start: [-1.4, 0, 5.4], houseIndex: 0, delay: 0, speed: 3.2, phase: 0 },
  { variant: 1, start: [0.8, 0, 2.8], houseIndex: 1, delay: 0.3, speed: 3.0, phase: 1 },
  { variant: 1, start: [-1.8, 0, -1.8], houseIndex: 2, delay: 0.65, speed: 3.3, phase: 2 },
  { variant: 0, start: [2.0, 0, -4.4], houseIndex: 3, delay: 1.0, speed: 3.1, phase: 3 }
];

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

  function update(step, time, proximityEnabled = false) {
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
      if (actor.hidden) return;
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
      actor.mesh.visible = true;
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
    trigger,
    reset,
    actors,
    doors,
    getMode: () => mode,
    getElapsed: () => elapsed
  };
}
