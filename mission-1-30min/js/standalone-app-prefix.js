const GAME_SPEED = 2.4;
const COLLISION_SUBSTEP = 0.12;

function billboardYaw(cameraPosition, x, z) {
  return Math.atan2(cameraPosition.x - x, cameraPosition.z - z);
}

function houseLocalPosition(house, x, z) {
  const dx = x - house.x;
  const dz = z - house.z;
  const cosine = Math.cos(house.yaw);
  const sine = Math.sin(house.yaw);
  return {
    x: cosine * dx - sine * dz,
    z: sine * dx + cosine * dz
  };
}

function houseContainsPosition(house, x, z, margin = 0) {
  const local = houseLocalPosition(house, x, z);
  return Math.abs(local.x) < house.halfX + margin && Math.abs(local.z) < house.halfZ + margin;
}

function resolveHouseCollisions(next, radius = PLAYER_COLLISION_RADIUS) {
  HOUSE_COLLIDERS.forEach((house) => {
    const local = houseLocalPosition(house, next.x, next.z);
    const maximumX = house.halfX + radius;
    const maximumZ = house.halfZ + radius;
    if (Math.abs(local.x) >= maximumX || Math.abs(local.z) >= maximumZ) return;
    const pushX = maximumX - Math.abs(local.x);
    const pushZ = maximumZ - Math.abs(local.z);
    if (pushX < pushZ) local.x = (local.x < 0 ? -1 : 1) * maximumX;
    else local.z = (local.z < 0 ? -1 : 1) * maximumZ;
    const cosine = Math.cos(house.yaw);
    const sine = Math.sin(house.yaw);
    next.x = house.x + cosine * local.x + sine * local.z;
    next.z = house.z - sine * local.x + cosine * local.z;
  });
}

function resolveCircleCollisions(next, radius = PLAYER_COLLISION_RADIUS, obstacles = OBSTACLES) {
  obstacles.forEach((obstacle) => {
    const dx = next.x - obstacle.x;
    const dz = next.z - obstacle.z;
    const distance = Math.hypot(dx, dz);
    const minimum = obstacle.r + radius;
    if (distance >= minimum) return;
    if (distance < 0.001) {
      next.x = obstacle.x + minimum;
    } else {
      next.x = obstacle.x + (dx / distance) * minimum;
      next.z = obstacle.z + (dz / distance) * minimum;
    }
  });
}

function clampPlayerToWorld(next) {
  // La mission étendue délégue les bornes des zones séparées à son système.
  // Le village conserve exactement les bornes R2 lorsqu'aucune zone ne les remplace.
  if (typeof missionClampPlayer === "function" && missionClampPlayer(next)) return;
  next.x = clampNumber(next.x, PLAYER_BOUNDS.minX, PLAYER_BOUNDS.maxX);
  next.z = clampNumber(next.z, PLAYER_BOUNDS.minZ, PLAYER_BOUNDS.maxZ);
  if (next.z > VILLAGE_ENTRY_Z) next.x = clampNumber(next.x, -APPROACH_HALF_WIDTH, APPROACH_HALF_WIDTH);
}

function computeNextPosition(position, yaw, keys, step) {
  const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  const side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const length = Math.hypot(forward, side) || 1;
  const next = { x: position.x, y: 1.6, z: position.z };
  const distance = GAME_SPEED * Math.max(0, step);
  const substeps = Math.max(1, Math.ceil(distance / COLLISION_SUBSTEP));
  const dx = ((-Math.sin(yaw) * forward + Math.cos(yaw) * side) / length) * distance / substeps;
  const dz = ((-Math.cos(yaw) * forward - Math.sin(yaw) * side) / length) * distance / substeps;
  for (let substep = 0; substep < substeps; substep += 1) {
    next.x += dx;
    next.z += dz;
    clampPlayerToWorld(next);
    for (let iteration = 0; iteration < 4; iteration += 1) {
      resolveCircleCollisions(next);
      clampPlayerToWorld(next);
      resolveHouseCollisions(next);
    }
    // Les murs priment sur les petits obstacles : une résolution de cercle ne doit
    // jamais repousser le joueur dans une maison après la dernière itération.
    clampPlayerToWorld(next);
    resolveHouseCollisions(next);
  }
  next.y = 1.6;
  return next;
}

function createBillboard(scene, registry, options) {
  const {
    texture,
    frames,
    position,
    width,
    height,
    tint = "#ffffff",
    unlit = false,
    animation = true,
    frameRate = 8,
    phase = 0,
    alphaTest = 0.35,
    transparent = false,
    billboard = false,
    yaw = 0,
    parent = scene,
    name = ""
  } = options;
  const shared = {
    map: texture || (frames ? frames[0] : null),
    color: tint,
    transparent,
    alphaTest,
    side: THREE.DoubleSide,
    depthWrite: true,
    fog: true,
    toneMapped: false
  };
  const material = unlit
    ? new THREE.MeshBasicMaterial(shared)
    : new THREE.MeshLambertMaterial({
        ...shared,
        emissive: "#11141d",
        emissiveIntensity: 0.32
      });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.position.set(position[0], position[1] + height / 2, position[2]);
  mesh.scale.set(width, height, 1);
  mesh.rotation.y = yaw;
  if (name) mesh.name = name;
  parent.add(mesh);
  registry.push({
    mesh,
    material,
    x: position[0],
    z: position[2],
    frames: frames || null,
    animation,
    frameRate,
    phase,
    billboard,
    yaw,
    width,
    lastFrame: -1
  });
  return mesh;
}

function createGlowSprite(scene, position, scale = 4, opacity = 0.5) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color: "#ff7a32",
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: true
  });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(position[0], position[1], position[2]);
  sprite.scale.set(scale, scale, 1);
  scene.add(sprite);
  return sprite;
}

function createGroundDecal(scene, options) {
  const { texture, position, width, height, rotation = 0, opacity = 1, tint = "#ffffff" } = options;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: tint,
    transparent: true,
    opacity,
    alphaTest: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.rotation.set(-Math.PI / 2, 0, rotation);
  mesh.position.set(position[0], 0.018, position[1]);
  mesh.scale.set(width, height, 1);
  mesh.renderOrder = 2;
  scene.add(mesh);
  return mesh;
}

function createHouseRoofMesh(group, options) {
  const { name, width, depth, eaveY, ridgeY, overhangX, overhangZ, texture, tint, side } = options;
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const outerX = halfWidth + overhangX;
  const outerY = eaveY - (ridgeY - eaveY) * (overhangX / halfWidth);
  const frontZ = halfDepth + overhangZ;
  const backZ = -halfDepth - overhangZ;
  const sign = side === 'left' ? -1 : 1;
  const positions = side === 'left'
    ? [0, ridgeY, frontZ, 0, ridgeY, backZ, -outerX, outerY, backZ, -outerX, outerY, frontZ]
    : [0, ridgeY, backZ, 0, ridgeY, frontZ, outerX, outerY, frontZ, outerX, outerY, backZ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({
    map: texture,
    color: tint,
    side: THREE.DoubleSide,
    depthWrite: true,
    depthTest: true,
    fog: true,
    toneMapped: false,
    emissive: '#11141d',
    emissiveIntensity: 0.32
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.userData.roofSide = side;
  mesh.userData.sharedRidgeY = ridgeY;
  mesh.userData.wallEaveY = eaveY;
  mesh.userData.sign = sign;
  group.add(mesh);
  return mesh;
}

function buildEnvironment(scene) {
  scene.background = new THREE.Color("#050811");
  scene.fog = new THREE.Fog("#050811", 7, 52);

  const ambient = new THREE.AmbientLight("#707b94", 0.34);
  const hemisphere = new THREE.HemisphereLight("#53647f", "#08090d", 0.30);
  const directional = new THREE.DirectionalLight("#8294b8", 0.46);
  directional.position.set(-6, 10, 4);
  scene.add(ambient, hemisphere, directional);

  const groundTexture = getGroundTexture();
  groundTexture.wrapS = THREE.RepeatWrapping;
  groundTexture.wrapT = THREE.RepeatWrapping;
  groundTexture.repeat.set(10, 24);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 100),
    new THREE.MeshLambertMaterial({ map: groundTexture, color: "#777d8c" })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.06, -4);
  scene.add(ground);

  const roadTexture = getRoadTexture();
  roadTexture.wrapS = THREE.RepeatWrapping;
  roadTexture.wrapT = THREE.RepeatWrapping;
  roadTexture.repeat.set(1, 14);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 96),
    new THREE.MeshLambertMaterial({ map: roadTexture, color: "#9298a6" })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.03, -2);
  scene.add(road);

  const approachShade = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 34),
    new THREE.MeshBasicMaterial({
      color: "#010208",
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      toneMapped: false
    })
  );
  approachShade.name = "approach-shade";
  approachShade.rotation.x = -Math.PI / 2;
  approachShade.position.set(0, 0.005, 23);
  approachShade.renderOrder = 1;
  scene.add(approachShade);

  const bloodTexture = getBloodTexture();
  const puddleTexture = getPuddleTexture();
  const bloodSegments = [
    { x: 0.4, z: 5.5, w: 2.0, h: 5.0, r: 0.1 },
    { x: -0.5, z: 1.5, w: 1.7, h: 4.4, r: -0.2 },
    { x: 0.6, z: -2.4, w: 2.1, h: 4.8, r: 0.25 },
    { x: -0.3, z: -6.5, w: 1.5, h: 4.2, r: -0.15 },
    { x: 0.8, z: -10.4, w: 1.9, h: 4.6, r: 0.2 },
    { x: -0.5, z: -14.5, w: 1.6, h: 4.4, r: -0.25 },
    { x: 0.4, z: -18.5, w: 2.0, h: 4.8, r: 0.15 },
    { x: -0.2, z: -22.5, w: 1.7, h: 4.4, r: -0.1 },
    { x: 0.3, z: -26.5, w: 1.8, h: 4.2, r: 0.18 },
    { x: -0.4, z: -30.5, w: 1.6, h: 4.0, r: -0.16 }
  ];
  bloodSegments.forEach((segment) => {
    createGroundDecal(scene, {
      texture: bloodTexture,
      position: [segment.x, segment.z],
      width: segment.w,
      height: segment.h,
      rotation: segment.r
    });
  });
  createGroundDecal(scene, { texture: puddleTexture, position: [-2.4, -4.8], width: 2.8, height: 2.2, rotation: 0.4 });
  createGroundDecal(scene, { texture: puddleTexture, position: [2.1, -20.0], width: 2.4, height: 1.8, rotation: -0.3 });
  createGroundDecal(scene, { texture: puddleTexture, position: [0.9, 5.7], width: 1.8, height: 1.4, rotation: 0.2 });
  createGroundDecal(scene, { texture: puddleTexture, position: [-1.2, -11.8], width: 2.0, height: 1.5, rotation: -0.4 });
  CORPSE_DECALS.forEach((corpse, index) => {
    createGroundDecal(scene, {
      texture: getCorpseTexture(corpse.variant),
      position: [corpse.x, corpse.z],
      width: corpse.w,
      height: corpse.h,
      rotation: corpse.r,
      tint: index % 2 ? "#b0b2b8" : "#d0d0d0"
    });
  });
  GROUND_DEBRIS.forEach((debris) => {
    createGroundDecal(scene, {
      texture: getDebrisTexture(debris.kind),
      position: [debris.x, debris.z],
      width: debris.w,
      height: debris.h,
      rotation: debris.r,
      tint: "#b8b8b8"
    });
  });

  const billboards = [];
  const fireLights = [];
  const houses = [];

  HOUSE_SPRITES.forEach((data, index) => {
    const metrics = getHouseMetrics(data);
    const roofMetrics = getHouseRoofMetrics(data);
    const depth = metrics.depth;
    const frontYaw = metrics.yaw;
    const height = data.ruined ? data.h * 0.58 : data.h;
    const wallHeight = roofMetrics ? height * (roofMetrics.rasterHeight - roofMetrics.eaveCanvasY) / roofMetrics.rasterHeight : height;
    const ridgeHeight = roofMetrics ? height * (roofMetrics.rasterHeight - roofMetrics.ridgeCanvasY) / roofMetrics.rasterHeight : height;
    const texture = data.ruined
      ? getCollapsedHouseTexture(data.variant)
      : data.variant === 3
        ? getChapelTexture()
        : data.variant === 4
          ? getMillTexture()
          : getHouseTexture(data.variant);
    const sideTexture = data.ruined
      ? getCollapsedHouseSideTexture(data.variant)
      : roofMetrics
        ? getHouseWallSideTexture(data.variant)
        : getHouseSideTexture(data.variant);
    const tint = data.ruined ? '#737983' : data.variant === 4 ? '#777f91' : data.variant === 3 ? '#c2c5cd' : '#a2a5b0';
    const group = new THREE.Group();
    group.name = `house-${index}`;
    group.position.set(data.x, 0, data.z);
    group.rotation.y = frontYaw;
    scene.add(group);

    const front = createBillboard(scene, billboards, {
      texture,
      position: [0, 0, depth / 2],
      width: data.w,
      height,
      tint,
      parent: group,
      name: `house-${index}-front`
    });
    const back = createBillboard(scene, billboards, {
      texture: roofMetrics ? texture : sideTexture,
      position: [0, 0, -depth / 2],
      width: data.w,
      height,
      tint: data.ruined ? '#555d67' : '#737983',
      yaw: Math.PI,
      parent: group,
      name: `house-${index}-back`
    });
    const left = createBillboard(scene, billboards, {
      texture: sideTexture,
      position: [-data.w / 2, 0, 0],
      width: depth,
      height: wallHeight,
      tint: data.ruined ? '#4b535d' : '#686f7a',
      yaw: -Math.PI / 2,
      parent: group,
      name: `house-${index}-left`
    });
    const right = createBillboard(scene, billboards, {
      texture: sideTexture,
      position: [data.w / 2, 0, 0],
      width: depth,
      height: wallHeight,
      tint: data.ruined ? '#626a74' : '#7b818b',
      yaw: Math.PI / 2,
      parent: group,
      name: `house-${index}-right`
    });
    const roofs = [];
    if (roofMetrics) {
      const roofTexture = getRoofTexture(data.variant);
      ['left', 'right'].forEach((side) => {
        roofs.push(createHouseRoofMesh(group, {
          name: `house-${index}-roof-${side}`,
          width: data.w,
          depth,
          eaveY: wallHeight,
          ridgeY: ridgeHeight,
          overhangX: roofMetrics.overhangX,
          overhangZ: roofMetrics.overhangZ,
          texture: roofTexture,
          tint: side === 'left' ? '#8b929e' : '#a2a5b0',
          side
        }));
      });
    }
    houses.push({ group, front, back, sides: [left, right], roofs, depth, height, wallHeight, ridgeHeight, yaw: frontYaw, data, roofMetrics });
  });

  TREE_SPRITES.forEach((tree, index) => {
    const baseYaw = index * 0.37;
    for (let plane = 0; plane < 2; plane += 1) {
      createBillboard(scene, billboards, {
        texture: getTreeTexture(),
        position: [tree.x, 0, tree.z],
        width: tree.w,
        height: tree.h,
        tint: index > 9 ? "#626b7d" : plane === 0 ? "#8a8d99" : "#707684",
        yaw: baseYaw + plane * Math.PI / 2,
        name: `tree-${index}-plane-${plane}`
      });
    }
  });

  PROP_SPRITES.forEach((data, index) => {
    const textureByKind = {
      palisade: () => getPalisadeTexture(false),
      fence: () => getPalisadeTexture(true),
      well: () => getWellTexture(),
      cart: () => getCartTexture(),
      barrel: () => getBarrelTexture(),
      brokenCart: () => getBrokenCartTexture(),
      brokenBarrel: () => getBrokenBarrelTexture(),
      brokenFence: () => getBrokenFenceTexture(),
      bell: () => getBellTexture()
    };
    const textureFactory = textureByKind[data.kind];
    if (!textureFactory) throw new Error("Type de prop inconnu : " + data.kind);
    const texture = textureFactory();
    const crossed = ["well", "cart", "barrel", "brokenCart", "brokenBarrel", "bell"].includes(data.kind);
    const alignment = data.kind === "fence" || data.kind === "brokenFence" ? Math.PI / 2 : 0;
    const baseYaw = alignment + (data.yaw || 0);
    const planeCount = crossed ? 2 : 1;
    for (let plane = 0; plane < planeCount; plane += 1) {
      createBillboard(scene, billboards, {
        texture,
        position: [data.x, 0, data.z],
        width: data.w,
        height: data.h,
        tint: plane === 0 ? "#9298a6" : "#737b88",
        yaw: baseYaw + plane * Math.PI / 2,
        name: `prop-${index}-plane-${plane}`
      });
    }
  });

  const fireFrames = getFireTextures();
  FIRE_SPRITES.forEach((data, index) => {
    createBillboard(scene, billboards, {
      frames: fireFrames,
      position: [data.x, 0.02, data.z],
      width: 1.15 * data.scale,
      height: 1.8 * data.scale,
      unlit: true,
      frameRate: 8,
      phase: index * 3,
      alphaTest: 0.2,
      transparent: true,
      billboard: true,
      name: `fire-${index}`
    });
    createGlowSprite(scene, [data.x, 0.9 * data.scale, data.z], 4.2 * data.scale, 0.42);
    const light = new THREE.PointLight("#ff7a32", 3.2, 9, 2);
    light.position.set(data.x, 1.1, data.z);
    scene.add(light);
    fireLights.push({ light, index });
  });

  // Le villageois aveugle est éclairé par les incendies voisins ; aucun ancien repère ne subsiste.

  function update(camera, time, animationEnabled) {
    billboards.forEach((item) => {
      if (item.billboard) {
        item.mesh.rotation.x = 0;
        item.mesh.rotation.z = 0;
        item.mesh.rotation.y = item.yaw + billboardYaw(camera.position, item.x, item.z);
      }
      if (item.frames) {
        const frame = item.animation && animationEnabled
          ? Math.floor(time * item.frameRate + item.phase) % item.frames.length
          : 0;
        if (frame !== item.lastFrame) {
          item.material.map = item.frames[frame];
          item.material.needsUpdate = true;
          item.lastFrame = frame;
        }
      }
    });
    fireLights.forEach(({ light, index }) => {
      const tick = Math.floor(time * 12);
      light.intensity = animationEnabled ? 2.8 + noise(tick + index * 41) * 1.8 : 3.2;
    });
  }

  return { update, billboards, fireLights, houses, ground, road, approachShade };
}

const SWORD_ATTACK_DURATION = 0.62;
const SWORD_REST_POSE = Object.freeze({ x: 0.42, y: -0.30, z: -0.82, rx: 0.06, ry: -0.10, rz: -0.26 });
const SWORD_WINDUP_POSE = Object.freeze({ x: 0.50, y: 0.00, z: -0.76, rx: -0.20, ry: -0.14, rz: -0.74 });
const SWORD_IMPACT_POSE = Object.freeze({ x: -0.20, y: -0.42, z: -0.90, rx: 0.34, ry: 0.06, rz: 0.60 });

function swordEase(value) {
  const t = clampNumber(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function mixSwordPose(from, to, amount) {
  const t = swordEase(amount);
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
    rx: from.rx + (to.rx - from.rx) * t,
    ry: from.ry + (to.ry - from.ry) * t,
    rz: from.rz + (to.rz - from.rz) * t
  };
}

function sampleSwordAttack(time, attackTime) {
  const progress = clampNumber((time - attackTime) / SWORD_ATTACK_DURATION, 0, 1);
  if (progress <= 0 || progress >= 1) {
    return { ...SWORD_REST_POSE, shake: 0, active: false, progress };
  }
  let pose;
  let shake = 0;
  if (progress < 0.28) {
    pose = mixSwordPose(SWORD_REST_POSE, SWORD_WINDUP_POSE, progress / 0.28);
  } else if (progress < 0.60) {
    const strike = (progress - 0.28) / 0.32;
    pose = mixSwordPose(SWORD_WINDUP_POSE, SWORD_IMPACT_POSE, strike);
    shake = Math.sin(strike * Math.PI) * 0.8;
  } else {
    const recovery = (progress - 0.60) / 0.40;
    pose = mixSwordPose(SWORD_IMPACT_POSE, SWORD_REST_POSE, recovery);
    shake = (1 - recovery) * 0.2;
  }
  return { ...pose, shake, active: true, progress };
}

function createFirstPersonView(scene) {
  const weaponRoot = new THREE.Group();
  const swing = new THREE.Group();
  swing.position.set(SWORD_REST_POSE.x, SWORD_REST_POSE.y, SWORD_REST_POSE.z);
  swing.rotation.set(SWORD_REST_POSE.rx, SWORD_REST_POSE.ry, SWORD_REST_POSE.rz);
  weaponRoot.add(swing);

  const swordMaterial = new THREE.MeshBasicMaterial({
    map: getSwordTexture(),
    transparent: true,
    alphaTest: 0.2,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const sword = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), swordMaterial);
  sword.name = "first-person-sword";
  sword.scale.set(0.48, 0.72, 1);
  sword.renderOrder = 1000;
  swing.add(sword);

  const lanternMaterial = new THREE.MeshBasicMaterial({
    map: getLanternTexture(),
    transparent: true,
    alphaTest: 0.2,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const lanternMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lanternMaterial);
  lanternMesh.name = "first-person-lantern";
  lanternMesh.position.set(-0.43, -0.34, -0.72);
  lanternMesh.scale.set(0.18, 0.24, 1);
  lanternMesh.renderOrder = 999;
  weaponRoot.add(lanternMesh);
  scene.add(weaponRoot);

  const lanternLight = new THREE.PointLight("#ffb46b", 2.9, 11, 2);
  scene.add(lanternLight);

  return { weaponRoot, swing, sword, lanternMesh, lanternLight };
}

