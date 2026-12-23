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

// Modèles procéduraux partagés. Aucune image, aucun asset réseau et aucune
// nouvelle couleur : les volumes réutilisent la palette pixel validée.
function proceduralMaterial(color, unlit = false) {
  if (unlit || color === "#000000") return new THREE.MeshBasicMaterial({ color, toneMapped: false });
  return new THREE.MeshLambertMaterial({
    color,
    emissive: "#11141d",
    emissiveIntensity: 0.22,
    toneMapped: false
  });
}

function proceduralPart(group, geometry, color, name, position = [0, 0, 0], rotation = [0, 0, 0], unlit = false) {
  const mesh = new THREE.Mesh(geometry, proceduralMaterial(color, unlit));
  mesh.name = `${group.name}-${name}`;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.userData.procedural3D = true;
  group.add(mesh);
  return mesh;
}

function proceduralBox(group, name, size, position, color, rotation = [0, 0, 0], unlit = false) {
  return proceduralPart(group, new THREE.BoxGeometry(size[0], size[1], size[2]), color, name, position, rotation, unlit);
}

function proceduralCylinder(group, name, top, bottom, height, segments, position, color, rotation = [0, 0, 0], unlit = false) {
  return proceduralPart(group, new THREE.CylinderGeometry(top, bottom, height, segments), color, name, position, rotation, unlit);
}

function proceduralCone(group, name, radius, height, segments, position, color, rotation = [0, 0, 0], unlit = false) {
  return proceduralPart(group, new THREE.ConeGeometry(radius, height, segments), color, name, position, rotation, unlit);
}

function proceduralSphere(group, name, radius, position, color, scale = [1, 1, 1], unlit = false) {
  const mesh = proceduralPart(group, new THREE.SphereGeometry(radius, 8, 6), color, name, position, [0, 0, 0], unlit);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  return mesh;
}

function proceduralTorus(group, name, radius, tube, position, color, rotation = [0, 0, 0], unlit = false) {
  return proceduralPart(group, new THREE.TorusGeometry(radius, tube, 6, 16), color, name, position, rotation, unlit);
}

function proceduralCircle(group, name, radius, position, color, rotation = [-Math.PI / 2, 0, 0], unlit = true) {
  return proceduralPart(group, new THREE.CircleGeometry(radius, 16), color, name, position, rotation, unlit);
}

function proceduralTable(group, x, z, width = 2.2, depth = 1.1, color = "#58483a") {
  proceduralBox(group, "table-top", [width, 0.16, depth], [x, 0.82, z], color);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz], index) => {
    proceduralBox(group, `table-leg-${index}`, [0.14, 0.78, 0.14], [x + sx * (width / 2 - 0.18), 0.39, z + sz * (depth / 2 - 0.16)], "#302822");
  });
}

function proceduralBed(group, x, z, yaw = 0) {
  const bed = new THREE.Group();
  bed.name = `${group.name}-bed`;
  bed.position.set(x, 0, z);
  bed.rotation.y = yaw;
  group.add(bed);
  proceduralBox(bed, "frame", [2.5, 0.28, 1.35], [0, 0.28, 0], "#58483a");
  proceduralBox(bed, "mattress", [2.35, 0.22, 1.25], [0, 0.52, 0], "#90827e");
  proceduralBox(bed, "blanket", [1.45, 0.08, 1.28], [0.35, 0.66, 0], "#4b5848");
  proceduralBox(bed, "pillow", [0.55, 0.16, 0.85], [-0.82, 0.68, 0], "#d2d0d0");
  proceduralBox(bed, "headboard", [0.16, 1.15, 1.45], [-1.28, 0.58, 0], "#302822");
}

function proceduralHearth(group, x, z) {
  proceduralBox(group, "hearth-base", [2.2, 0.35, 1.25], [x, 0.18, z], "#646b6a");
  proceduralBox(group, "hearth-back", [2.2, 1.35, 0.28], [x, 0.82, z - 0.52], "#454c52");
  [-0.65, 0, 0.65].forEach((offset, index) => {
    proceduralCylinder(group, `log-${index}`, 0.13, 0.13, 1.25, 7, [x + offset, 0.43, z + 0.12], "#58483a", [Math.PI / 2, 0, 0]);
  });
  proceduralCylinder(group, "pot", 0.34, 0.28, 0.42, 10, [x, 0.72, z + 0.1], "#302822");
  proceduralTorus(group, "pot-rim", 0.34, 0.045, [x, 0.94, z + 0.1], "#90827e", [Math.PI / 2, 0, 0]);
}

function proceduralChair(group, x, z) {
  proceduralBox(group, "chair-seat", [0.72, 0.14, 0.68], [x, 0.50, z], "#6f5040");
  [[-0.27, -0.24], [-0.27, 0.24], [0.27, -0.24], [0.27, 0.24]].forEach(([dx, dz], index) => {
    proceduralBox(group, `chair-leg-${index}`, [0.10, 0.48, 0.10], [x + dx, 0.24, z + dz], "#302822");
  });
  proceduralBox(group, "chair-back", [0.72, 0.82, 0.12], [x, 0.94, z - 0.29], "#58483a");
}

function proceduralCabinet(group, x, z) {
  proceduralBox(group, "cabinet-body", [1.35, 1.45, 0.58], [x, 0.74, z], "#58483a");
  proceduralBox(group, "cabinet-top", [1.52, 0.14, 0.72], [x, 1.50, z], "#6f5040");
  [-0.34, 0.34].forEach((dx, index) => {
    proceduralBox(group, `cabinet-door-${index}`, [0.60, 1.12, 0.07], [x + dx, 0.76, z + 0.32], "#6f5040");
    proceduralSphere(group, `cabinet-handle-${index}`, 0.045, [x + dx * 0.35, 0.78, z + 0.38], "#90827e");
  });
}

function proceduralShelf(group, x, z) {
  [-0.72, 0.72].forEach((dx, index) => proceduralBox(group, `shelf-side-${index}`, [0.14, 1.85, 0.48], [x + dx, 0.93, z], "#302822"));
  [0.18, 0.72, 1.26, 1.80].forEach((y, index) => {
    proceduralBox(group, `shelf-board-${index}`, [1.55, 0.12, 0.52], [x, y, z], "#58483a");
    if (index < 3) {
      for (let book = 0; book < 4; book += 1) {
        proceduralBox(group, `shelf-book-${index}-${book}`, [0.18, 0.34 + (book % 2) * 0.08, 0.30], [x - 0.48 + book * 0.30, y + 0.23, z], book % 2 ? "#4b5848" : "#646b6a");
      }
    }
  });
}

function proceduralPew(group, x, z, width = 4.6) {
  proceduralBox(group, "pew-seat", [width, 0.18, 0.62], [x, 0.55, z], "#6f5040");
  proceduralBox(group, "pew-back", [width, 0.88, 0.14], [x, 0.96, z - 0.34], "#58483a");
  [-width / 2 + 0.28, width / 2 - 0.28].forEach((dx, index) => {
    proceduralBox(group, `pew-leg-${index}`, [0.18, 0.54, 0.50], [x + dx, 0.27, z], "#302822");
  });
}

function proceduralAltar(group, x, z) {
  proceduralBox(group, "altar-base", [2.35, 0.92, 1.10], [x, 0.46, z], "#646b6a");
  proceduralBox(group, "altar-top", [2.65, 0.18, 1.30], [x, 1.00, z], "#90827e");
  proceduralBox(group, "altar-cloth", [1.20, 0.035, 1.34], [x, 1.11, z], "#d2d0d0");
  [-0.82, 0.82].forEach((dx, index) => {
    proceduralCylinder(group, `altar-candle-${index}`, 0.07, 0.08, 0.48, 8, [x + dx, 1.32, z], "#d2d0d0");
    proceduralCone(group, `altar-flame-${index}`, 0.09, 0.26, 7, [x + dx, 1.68, z], "#ffb34d", [0, 0, 0], true);
  });
  proceduralTorus(group, "altar-broken-halo", 0.38, 0.055, [x, 1.75, z + 0.40], "#90827e");
  proceduralBox(group, "altar-halo-break", [0.26, 0.20, 0.10], [x + 0.28, 1.98, z + 0.40], "#000000", [0, 0, 0], true);
}

function proceduralCrate(group, x, z) {
  proceduralBox(group, "crate-body", [0.90, 0.78, 0.82], [x, 0.39, z], "#6f5040");
  proceduralBox(group, "crate-cross-a", [1.02, 0.10, 0.08], [x, 0.42, z + 0.45], "#302822", [0, 0, 0.62]);
  proceduralBox(group, "crate-cross-b", [1.02, 0.10, 0.08], [x, 0.42, z + 0.46], "#58483a", [0, 0, -0.62]);
}

function proceduralColumn(group, x, z) {
  proceduralCylinder(group, "column-base", 0.48, 0.56, 0.28, 8, [x, 0.14, z], "#646b6a");
  proceduralCylinder(group, "column-shaft", 0.34, 0.40, 3.30, 8, [x, 1.93, z], "#747875");
  proceduralCylinder(group, "column-cap", 0.52, 0.40, 0.30, 8, [x, 3.70, z], "#646b6a");
}

function proceduralRug(group, x, z, width = 3.2, depth = 4.2, color = "#4b5848") {
  proceduralBox(group, "rug-center", [width, 0.035, depth], [x, 0.025, z], color);
  [-1, 1].forEach((side) => {
    proceduralBox(group, `rug-border-x-${side}`, [0.12, 0.042, depth], [x + side * (width / 2 - 0.10), 0.030, z], "#90827e");
    proceduralBox(group, `rug-border-z-${side}`, [width, 0.042, 0.12], [x, 0.030, z + side * (depth / 2 - 0.10)], "#90827e");
  });
}

function proceduralClothDoll(group, baseY = 0.05) {
  proceduralCylinder(group, "doll-body", 0.15, 0.20, 0.42, 7, [0, baseY + 0.25, 0], "#90827e");
  proceduralSphere(group, "doll-head", 0.16, [0, baseY + 0.57, 0], "#d2d0d0", [1, 1, 0.85]);
  proceduralCylinder(group, "doll-arm-left", 0.055, 0.055, 0.38, 6, [-0.20, baseY + 0.32, 0], "#90827e", [0, 0, Math.PI / 2]);
  proceduralCylinder(group, "doll-arm-right", 0.055, 0.055, 0.38, 6, [0.20, baseY + 0.32, 0], "#90827e", [0, 0, Math.PI / 2]);
  [-0.09, 0.09].forEach((x, index) => proceduralCylinder(group, `doll-leg-${index}`, 0.06, 0.06, 0.26, 6, [x, baseY + 0.02, 0], "#4b5848"));
}

function proceduralCart(group, broken = false) {
  const cart = new THREE.Group();
  cart.name = `${group.name}-cart`;
  cart.rotation.z = broken ? -0.16 : 0;
  group.add(cart);
  proceduralBox(cart, "bed", [2.4, 0.22, 1.35], [0, 0.72, 0], "#58483a");
  [-0.82, 0.82].forEach((x, index) => {
    proceduralBox(cart, `side-${index}`, [0.14, 0.65, 1.4], [x, 1.02, 0], "#6f5040");
    const wheel = proceduralTorus(cart, `wheel-${index}`, 0.48, 0.11, [x * 1.35, 0.48, 0.78], "#302822", [0, 0, 0]);
    wheel.rotation.y = Math.PI / 2;
    proceduralCylinder(cart, `axle-${index}`, 0.08, 0.08, 1.8, 7, [x * 1.35, 0.48, 0], "#646b6a", [Math.PI / 2, 0, 0]);
  });
  proceduralBox(cart, "handle", [1.8, 0.12, 0.12], [1.85, 0.72, 0], "#58483a", [0, 0, broken ? -0.35 : 0.12]);
  if (broken) proceduralBox(cart, "broken-plank", [1.3, 0.12, 0.18], [-0.3, 0.22, 0.9], "#6f5040", [0.2, 0.4, 0.3]);
}

function proceduralBell(group) {
  proceduralBox(group, "bell-frame-left", [0.18, 2.5, 0.18], [-0.72, 1.25, 0], "#58483a");
  proceduralBox(group, "bell-frame-right", [0.18, 2.5, 0.18], [0.72, 1.25, 0], "#58483a");
  proceduralBox(group, "bell-frame-top", [1.65, 0.18, 0.2], [0, 2.42, 0], "#6f5040");
  proceduralCone(group, "bell-metal", 0.48, 0.72, 12, [0, 1.82, 0], "#90827e", [0, 0, Math.PI]);
  proceduralCylinder(group, "bell-lip", 0.5, 0.5, 0.12, 12, [0, 1.45, 0], "#646b6a");
  proceduralSphere(group, "bell-clapper", 0.13, [0, 1.30, 0], "#302822");
}

function proceduralWell(group) {
  proceduralCylinder(group, "well-wall", 0.78, 0.88, 0.88, 12, [0, 0.44, 0], "#646b6a");
  proceduralTorus(group, "well-rim", 0.82, 0.13, [0, 0.91, 0], "#90827e", [Math.PI / 2, 0, 0]);
  proceduralCircle(group, "well-black-water", 0.67, [0, 0.89, 0], "#000000");
  [-0.72, 0.72].forEach((x, index) => proceduralBox(group, `well-post-${index}`, [0.14, 1.85, 0.14], [x, 1.32, 0], "#58483a"));
  proceduralBox(group, "well-crossbar", [1.65, 0.14, 0.16], [0, 2.18, 0], "#6f5040");
  proceduralCylinder(group, "well-bucket", 0.22, 0.18, 0.32, 9, [0, 1.12, 0], "#58483a");
}

function proceduralTree(group, width, height, index = 0) {
  const trunkHeight = height * 0.58;
  proceduralCylinder(group, "trunk", width * 0.12, width * 0.17, trunkHeight, 7, [0, trunkHeight / 2, 0], "#58483a");
  const leaf = index > 9 ? "#626b55" : "#4b5848";
  proceduralCone(group, "crown-low", width * 0.58, height * 0.48, 7, [0, height * 0.58, 0], leaf);
  proceduralCone(group, "crown-mid", width * 0.45, height * 0.40, 7, [0, height * 0.76, 0], index > 9 ? "#7b8063" : "#626b55");
  proceduralCone(group, "crown-top", width * 0.30, height * 0.32, 7, [0, height * 0.91, 0], leaf);
}

function proceduralFence(group, width, height, broken = false, palisade = false) {
  const count = Math.max(2, Math.round(width / 0.65));
  for (let index = 0; index < count; index += 1) {
    const x = -width / 2 + (index + 0.5) * width / count;
    const lean = broken && index % 3 === 0 ? 0.28 : 0;
    const postHeight = height * (broken && index % 4 === 0 ? 0.55 : 1);
    proceduralBox(group, `post-${index}`, [0.16, postHeight, 0.16], [x, postHeight * 0.5, 0], "#58483a", [0, 0, lean]);
    if (palisade) proceduralCone(group, `tip-${index}`, 0.15, 0.28, 4, [x, height + 0.12, 0], "#6f5040", [0, 0, lean]);
  }
  if (!palisade) {
    proceduralBox(group, "rail-low", [width, 0.13, 0.14], [0, height * 0.35, 0], "#6f5040", [0, 0, broken ? 0.08 : 0]);
    proceduralBox(group, "rail-high", [width, 0.13, 0.14], [0, height * 0.72, 0], "#58483a", [0, 0, broken ? -0.12 : 0]);
  }
}

function proceduralValve(group, kind) {
  proceduralCylinder(group, "valve-pipe", 0.16, 0.16, 1.25, 8, [0, 0.63, 0], "#646b6a");
  proceduralTorus(group, "valve-wheel", 0.52, 0.08, [0, 1.28, 0], "#90827e", [0, 0, 0]);
  for (let index = 0; index < 4; index += 1) {
    proceduralBox(group, `valve-spoke-${index}`, [0.08, 0.92, 0.08], [0, 1.28, 0], "#646b6a", [0, 0, index * Math.PI / 4]);
  }
  if (kind === "eye") {
    proceduralSphere(group, "eye-white", 0.25, [0, 1.28, 0.12], "#d2d0d0", [1.35, 0.65, 0.35]);
    proceduralSphere(group, "eye-pupil", 0.11, [0, 1.28, 0.25], "#000000", [1, 1, 0.35], true);
  } else if (kind === "hand") {
    proceduralBox(group, "hand-palm", [0.34, 0.38, 0.16], [0, 1.28, 0.18], "#d2d0d0");
    for (let index = 0; index < 4; index += 1) proceduralCylinder(group, `hand-finger-${index}`, 0.045, 0.045, 0.38, 6, [-0.14 + index * 0.09, 1.56, 0.18], "#d2d0d0");
  } else {
    proceduralSphere(group, "heart-left", 0.28, [-0.18, 1.36, 0.16], "#d2d0d0", [1, 1, 0.55]);
    proceduralSphere(group, "heart-right", 0.28, [0.18, 1.36, 0.16], "#d2d0d0", [1, 1, 0.55]);
    proceduralCone(group, "heart-point", 0.38, 0.62, 4, [0, 1.03, 0.16], "#d2d0d0", [0, 0, Math.PI]);
    proceduralBox(group, "heart-vein", [0.07, 0.65, 0.05], [0, 1.25, 0.34], "#000000", [0, 0, -0.35], true);
  }
}

function createProceduralObjectModel(kind, options = {}) {
  const group = new THREE.Group();
  const target = options.target || null;
  const id = target ? target.id : (options.id || "");
  group.name = options.name || `procedural-${kind}-${id || "prop"}`;
  group.userData.procedural3D = true;
  group.userData.kind = kind;
  group.userData.targetId = id;
  const wood = "#58483a";
  const darkWood = "#302822";
  const metal = "#646b6a";
  const lightMetal = "#90827e";
  const bone = "#d2d0d0";
  const black = "#000000";

  if (kind === "tree") {
    proceduralTree(group, options.width || 2.4, options.height || 5.5, options.index || 0);
  } else if (kind === "palisade" || kind === "fence" || kind === "brokenFence") {
    proceduralFence(group, options.width || 3, options.height || 1.8, kind === "brokenFence", kind === "palisade");
  } else if (kind === "well") {
    proceduralWell(group);
  } else if (kind === "bell") {
    proceduralBell(group);
  } else if (kind === "cart" || kind === "brokenCart") {
    proceduralCart(group, kind === "brokenCart");
  } else if (kind === "barrel" || kind === "brokenBarrel") {
    proceduralCylinder(group, "barrel-body", 0.48, 0.48, 1.15, 10, [0, 0.58, 0], wood, kind === "brokenBarrel" ? [0, 0, 0.35] : [0, 0, 0]);
    [0.22, 0.58, 0.94].forEach((y, index) => proceduralTorus(group, `barrel-band-${index}`, 0.49, 0.045, [0, y, 0], metal, [Math.PI / 2, 0, 0]));
  } else if (kind === "bed") {
    proceduralBed(group, 0, 0, 0);
  } else if (kind === "table") {
    proceduralTable(group, 0, 0, options.width || 2.2, options.depth || 1.1, wood);
    for (let index = 0; index < 3; index += 1) {
      proceduralCylinder(group, `table-bowl-${index}`, 0.18, 0.12, 0.10, 9, [-0.55 + index * 0.55, 0.96, 0], lightMetal);
    }
  } else if (kind === "hearth") {
    proceduralHearth(group, 0, 0);
  } else if (kind === "chair") {
    proceduralChair(group, 0, 0);
  } else if (kind === "cabinet") {
    proceduralCabinet(group, 0, 0);
  } else if (kind === "shelf") {
    proceduralShelf(group, 0, 0);
  } else if (kind === "pew") {
    proceduralPew(group, 0, 0, options.width || 4.6);
    if (options.overturned) {
      group.rotation.x = -0.30;
      group.rotation.z = 0.08;
    }
  } else if (kind === "altar") {
    proceduralAltar(group, 0, 0);
  } else if (kind === "crate") {
    proceduralCrate(group, 0, 0);
  } else if (kind === "column") {
    proceduralColumn(group, 0, 0);
  } else if (kind === "rug") {
    proceduralRug(group, 0, 0, options.width || 3.2, options.depth || 4.2, options.color || "#4b5848");
  } else if (kind === "candles") {
    proceduralCylinder(group, "candle-stand", 0.10, 0.16, 1.10, 8, [0, 0.55, 0], metal);
    proceduralBox(group, "candle-tray", [0.85, 0.10, 0.45], [0, 1.12, 0], lightMetal);
    [-0.25, 0, 0.25].forEach((x, index) => {
      proceduralCylinder(group, `stand-candle-${index}`, 0.055, 0.065, 0.34 + index * 0.08, 7, [x, 1.34, 0], bone);
      proceduralCone(group, `stand-flame-${index}`, 0.07, 0.22, 7, [x, 1.60 + index * 0.04, 0], "#ffb34d", [0, 0, 0], true);
    });
  } else if (kind === "roadFence") {
    const width = options.width || 22;
    const height = options.height || 1.35;
    const count = Math.max(2, Math.round(width / 2.4));
    for (let index = 0; index < count; index += 1) {
      const x = -width / 2 + (index + 0.5) * width / count;
      const lean = options.broken && index % 3 === 0 ? 0.20 : 0;
      proceduralBox(group, `road-fence-post-${index}`, [0.18, height, 0.18], [x, height / 2, 0], darkWood, [0, 0, lean]);
    }
    proceduralBox(group, "road-fence-rail-low", [width, 0.14, 0.16], [0, height * 0.38, 0], wood, [0, 0, options.broken ? 0.025 : 0]);
    proceduralBox(group, "road-fence-rail-high", [width, 0.14, 0.16], [0, height * 0.78, 0], lightMetal, [0, 0, options.broken ? -0.035 : 0]);
  } else if (kind === "rock") {
    proceduralSphere(group, "rock-main", 0.65, [0, 0.38, 0], metal, [1.25, 0.72, 1.0]);
    proceduralSphere(group, "rock-side", 0.42, [0.55, 0.25, 0.18], lightMetal, [1.10, 0.65, 0.90]);
    proceduralSphere(group, "rock-back", 0.34, [-0.48, 0.22, -0.20], "#454c52", [1.0, 0.70, 1.15]);
  } else if (kind === "sign") {
    proceduralCylinder(group, "mill-sign-post", 0.10, 0.14, 2.15, 7, [0, 1.08, 0], darkWood);
    proceduralBox(group, "mill-sign-board", [1.85, 0.95, 0.16], [0, 1.72, 0], wood);
    proceduralTorus(group, "mill-sign-stone", 0.30, 0.09, [-0.42, 1.75, 0.12], lightMetal);
    for (let index = 0; index < 4; index += 1) proceduralBox(group, `mill-sign-spoke-${index}`, [0.055, 0.52, 0.055], [-0.42, 1.75, 0.13], metal, [0, 0, index * Math.PI / 4]);
    proceduralBox(group, "mill-sign-arrow-stem", [0.72, 0.10, 0.08], [0.38, 1.72, 0.13], bone);
    proceduralCone(group, "mill-sign-arrow-head", 0.20, 0.34, 4, [0.82, 1.72, 0.13], bone, [0, 0, -Math.PI / 2]);
  } else if (kind === "refuge") {
    proceduralBox(group, "refuge-floor", [5.0, 0.16, 4.0], [0, 0.08, 0], "#454c52");
    proceduralBox(group, "refuge-back-wall", [5.0, 2.35, 0.25], [0, 1.25, -1.88], "#58483a");
    [-2.38, 2.38].forEach((x, index) => {
      proceduralBox(group, `refuge-side-wall-${index}`, [0.25, 2.35, 3.8], [x, 1.25, 0], "#6f5040");
      proceduralBox(group, `refuge-front-post-${index}`, [0.20, 2.45, 0.20], [x, 1.23, 1.82], "#302822");
      proceduralBox(group, `refuge-bedroll-${index}`, [1.35, 0.16, 2.25], [x * 0.48, 0.22, 0.15], "#90827e");
      proceduralBox(group, `refuge-blanket-${index}`, [1.20, 0.08, 1.25], [x * 0.48, 0.34, 0.55], "#4b5848");
    });
    proceduralBox(group, "refuge-roof-left", [2.85, 0.18, 4.45], [-1.18, 2.72, 0], "#303741", [0, 0, -0.34]);
    proceduralBox(group, "refuge-roof-right", [2.85, 0.18, 4.45], [1.18, 2.72, 0], "#303741", [0, 0, 0.34]);
    proceduralBox(group, "refuge-ridge", [0.20, 0.20, 4.55], [0, 3.20, 0], "#302822");
    proceduralCrate(group, -1.55, 1.15);
    group.userData.refuge = true;
  } else if (kind === "fire" || kind === "flame") {
    proceduralCylinder(group, "fire-log-a", 0.12, 0.12, 1.25, 7, [0, 0.16, 0], darkWood, [Math.PI / 2, 0, 0.35]);
    proceduralCylinder(group, "fire-log-b", 0.12, 0.12, 1.25, 7, [0, 0.16, 0], wood, [Math.PI / 2, 0, -0.35]);
    proceduralCone(group, "flame-outer", 0.42, 1.15, 7, [0, 0.72, 0], "#f07d28", [0, 0, 0], true);
    proceduralCone(group, "flame-inner", 0.23, 0.78, 7, [0, 0.67, 0.03], "#ffb34d", [0, 0, 0], true);
    group.userData.flameParts = group.children.filter((child) => child.name.includes("flame-"));
  } else if (kind === "door" || kind === "exit") {
    const signpost = !options.forceFullDoor && ["mill-door", "exit-path", "mill-path-exit", "mill-path-shortcut", "arena-return", "mill-return"].includes(id);
    const fullDoor = Boolean(options.forceFullDoor) || ["mill-exterior-door", "arena-door", "path-door", "path-refuge", "exit-finish"].includes(id);
    if (signpost) {
      proceduralCylinder(group, "sign-post", 0.09, 0.12, 1.85, 7, [0, 0.93, 0], wood);
      proceduralBox(group, "sign-board", [1.55, 0.38, 0.14], [0.35, 1.65, 0], lightMetal, [0, 0, -0.08]);
      proceduralCone(group, "sign-arrow", 0.28, 0.42, 4, [1.18, 1.65, 0], bone, [0, 0, -Math.PI / 2]);
    } else if (fullDoor || id === "gate") {
      const openGate = id === "gate";
      [-0.72, 0.72].forEach((x, index) => proceduralBox(group, `door-post-${index}`, [0.18, 2.35, 0.22], [x, 1.18, 0], darkWood));
      proceduralBox(group, "door-lintel", [1.65, 0.20, 0.25], [0, 2.30, 0], wood);
      const pivot = new THREE.Group();
      pivot.name = `${group.name}-door-pivot`;
      pivot.position.set(openGate ? -0.62 : -0.58, 0, 0);
      group.add(pivot);
      proceduralBox(pivot, "door-slab", [1.16, 1.95, 0.14], [0.58, 1.02, 0], wood);
      proceduralSphere(pivot, "door-handle", 0.07, [1.02, 1.02, 0.12], lightMetal);
      group.userData.doorSlab = pivot;
      pivot.rotation.y = openGate ? -1.18 : 0;
      if (openGate) {
        const second = new THREE.Group();
        second.name = `${group.name}-door-pivot-right`;
        second.position.set(0.62, 0, 0);
        group.add(second);
        proceduralBox(second, "door-slab-right", [1.16, 1.95, 0.14], [-0.58, 1.02, 0], wood);
        group.userData.doorSlabRight = second;
        second.rotation.y = 1.18;
      }
    } else {
      // Les portes de maisons sont déjà portées par leur façade. On ne crée
      // qu’un seuil au sol, jamais une deuxième porte flottante devant elles.
      proceduralBox(group, "threshold", [1.45, 0.10, 0.42], [0, 0.05, 0], lightMetal);
      [-0.62, 0.62].forEach((x, index) => proceduralBox(group, `threshold-stone-${index}`, [0.22, 0.22, 0.32], [x, 0.11, 0], metal));
    }
    if (kind === "exit" && !signpost && !fullDoor && id !== "gate") {
      proceduralBox(group, "exit-arrow-stem", [0.65, 0.035, 0.10], [0, 0.12, 0.42], bone);
      proceduralCone(group, "exit-arrow-head", 0.18, 0.32, 4, [0.42, 0.12, 0.42], bone, [Math.PI / 2, 0, -Math.PI / 2]);
    }
  } else if (kind === "letter" || kind === "registry") {
    proceduralTable(group, 0, 0, 1.35, 0.85, darkWood);
    proceduralBox(group, "paper", [0.82, 0.035, 0.58], [0, 0.94, 0], bone, [0, 0.08, 0]);
    for (let index = 0; index < 4; index += 1) proceduralBox(group, `ink-line-${index}`, [0.58 - index * 0.07, 0.012, 0.025], [-0.03, 0.965, -0.18 + index * 0.11], black);
    if (kind === "registry") proceduralBox(group, "registry-spine", [0.12, 0.12, 0.65], [-0.46, 0.96, 0], wood);
  } else if (kind === "lamp") {
    proceduralTable(group, 0, 0, 1.25, 0.85, darkWood);
    proceduralBox(group, "lamp-base", [0.42, 0.12, 0.42], [0, 1.00, 0], metal);
    [-0.18, 0.18].forEach((x, index) => proceduralBox(group, `lamp-frame-${index}`, [0.06, 0.58, 0.06], [x, 1.30, 0], lightMetal));
    proceduralBox(group, "lamp-glow", [0.28, 0.38, 0.28], [0, 1.28, 0], "#ffb34d", [0, 0, 0], true);
    proceduralCone(group, "lamp-cap", 0.32, 0.22, 4, [0, 1.68, 0], metal, [0, 0, Math.PI]);
  } else if (kind === "hatch") {
    if (id === "house1-hide") {
      proceduralBed(group, 0, 0, Math.PI / 2);
      proceduralBox(group, "under-bed-darkness", [1.35, 0.16, 0.82], [0, 0.12, 0], black, [0, 0, 0], true);
      proceduralTorus(group, "hatch-handle", 0.14, 0.035, [0.72, 0.20, 0], lightMetal, [Math.PI / 2, 0, 0]);
    } else {
      proceduralBox(group, "hatch-door", [1.55, 0.12, 1.10], [0, 0.08, 0], wood);
      for (let index = 0; index < 4; index += 1) proceduralBox(group, `hatch-plank-${index}`, [0.06, 0.03, 1.02], [-0.55 + index * 0.36, 0.15, 0], darkWood);
      proceduralTorus(group, "hatch-handle", 0.14, 0.035, [0.42, 0.18, 0], lightMetal, [Math.PI / 2, 0, 0]);
    }
  } else if (kind === "barricade") {
    [-0.72, 0.72].forEach((x, index) => proceduralBox(group, `barricade-post-${index}`, [0.18, 1.55, 0.18], [x, 0.78, 0], darkWood));
    proceduralBox(group, "barricade-beam-a", [2.15, 0.18, 0.18], [0, 0.72, 0], wood, [0, 0, 0.48]);
    proceduralBox(group, "barricade-beam-b", [2.15, 0.18, 0.18], [0, 0.72, 0.08], lightMetal, [0, 0, -0.48]);
  } else if (kind === "fresco") {
    proceduralBox(group, "fresco-slab", [1.85, 1.65, 0.22], [0, 1.10, 0], metal);
    proceduralBox(group, "fresco-foot-left", [0.30, 0.42, 0.65], [-0.65, 0.21, 0], lightMetal);
    proceduralBox(group, "fresco-foot-right", [0.30, 0.42, 0.65], [0.65, 0.21, 0], lightMetal);
    proceduralTorus(group, "fresco-eye", 0.28, 0.055, [-0.38, 1.35, 0.14], bone, [0, 0, 0]);
    proceduralSphere(group, "fresco-pupil", 0.10, [-0.38, 1.35, 0.20], black, [1, 1, 0.3], true);
    proceduralBox(group, "fresco-figure", [0.18, 0.72, 0.08], [0.42, 1.10, 0.15], black, [0, 0, -0.18], true);
  } else if (kind === "eye" || kind === "hand" || kind === "heart" || kind === "boss") {
    proceduralValve(group, kind === "boss" ? "heart" : kind);
  } else if (kind === "clue") {
    if (id.includes("doll")) {
      const onTable = id.includes("return");
      if (onTable) proceduralTable(group, 0, 0, 1.15, 0.80, darkWood);
      proceduralClothDoll(group, onTable ? 0.94 : 0.05);
    } else if (id.includes("names")) {
      [-0.82, 0.82].forEach((x, index) => proceduralBox(group, `names-post-${index}`, [0.16, 1.55, 0.18], [x, 0.78, 0], darkWood));
      proceduralBox(group, "names-beam", [2.05, 0.92, 0.20], [0, 1.30, 0], wood);
      for (let index = 0; index < 7; index += 1) {
        proceduralBox(group, `carved-name-${index}`, [0.20 + (index % 3) * 0.07, 0.035, 0.025], [-0.68 + (index % 4) * 0.43, 1.52 - Math.floor(index / 4) * 0.34, 0.115], black, [0, 0, 0], true);
      }
    } else if (id.includes("drawing")) {
      proceduralBox(group, "drawing-paper", [1.20, 0.035, 0.85], [0, 0.035, 0], bone, [0, 0.08, 0]);
      [-0.28, 0.28].forEach((x, index) => {
        proceduralBox(group, `drawing-body-${index}`, [0.08, 0.018, 0.38], [x, 0.060, 0.05], black, [0, index ? -0.18 : 0.18, 0], true);
        proceduralSphere(group, `drawing-head-${index}`, 0.11, [x, 0.065, -0.20], black, [1, 0.10, 1], true);
      });
      proceduralBox(group, "drawing-bell", [0.42, 0.018, 0.08], [0, 0.062, 0.28], black, [0, 0, 0], true);
    } else if (id.includes("corpse")) {
      proceduralCircle(group, "corpse-black-pool", 0.72, [0, 0.025, 0], black);
      proceduralSphere(group, "corpse-torso", 0.34, [0, 0.28, 0], "#454c52", [1.5, 0.55, 0.75]);
      proceduralSphere(group, "corpse-head", 0.22, [-0.62, 0.25, 0], "#90827e", [1, 0.75, 0.8]);
      proceduralCylinder(group, "corpse-leg-a", 0.09, 0.09, 0.85, 6, [0.48, 0.18, -0.20], "#302822", [0, 0, Math.PI / 2]);
      proceduralCylinder(group, "corpse-leg-b", 0.09, 0.09, 0.85, 6, [0.48, 0.18, 0.20], "#302822", [0, 0, Math.PI / 2]);
    } else if (id.includes("tracks") || id.includes("mark")) {
      for (let index = 0; index < 5; index += 1) proceduralBox(group, `footprint-${index}`, [0.20, 0.035, 0.42], [-0.65 + index * 0.32, 0.035, index % 2 ? 0.18 : -0.18], "#302822", [0, index % 2 ? 0.25 : -0.25, 0], true);
    } else if (id.includes("hearth")) {
      proceduralHearth(group, 0, 0);
    } else if (id.includes("table")) {
      proceduralTable(group, 0, 0, 2.4, 1.25, wood);
      proceduralBox(group, "table-fallen-top", [1.1, 0.12, 0.75], [0.8, 0.32, 0.5], lightMetal, [0.2, 0.3, 0.4]);
    } else if (id.includes("window")) {
      proceduralBox(group, "window-frame", [1.65, 1.45, 0.18], [0, 1.25, 0], darkWood);
      proceduralBox(group, "window-board-a", [1.85, 0.16, 0.12], [0, 1.25, 0.14], wood, [0, 0, 0.35]);
      proceduralBox(group, "window-board-b", [1.85, 0.16, 0.12], [0, 1.25, 0.16], wood, [0, 0, -0.35]);
    } else if (id.includes("bed")) {
      proceduralBed(group, 0, 0, 0.1);
    } else if (id.includes("pews")) {
      [-0.85, 0.85].forEach((x, index) => {
        proceduralBox(group, `pew-seat-${index}`, [1.45, 0.18, 0.55], [x, 0.52, 0], wood, [0, 0, index ? 0.18 : -0.18]);
        proceduralBox(group, `pew-back-${index}`, [1.45, 0.72, 0.14], [x, 0.86, -0.28], darkWood, [0, 0, index ? 0.18 : -0.18]);
      });
    } else if (id.includes("cart")) {
      proceduralCart(group, true);
    } else if (id.includes("wheel")) {
      proceduralTorus(group, "mill-wheel-rim", 0.92, 0.13, [0, 1.05, 0], wood, [0, 0, 0]);
      for (let index = 0; index < 8; index += 1) proceduralBox(group, `mill-wheel-spoke-${index}`, [0.10, 1.72, 0.10], [0, 1.05, 0], lightMetal, [0, 0, index * Math.PI / 8]);
      proceduralCylinder(group, "mill-wheel-axle", 0.16, 0.16, 1.8, 8, [0, 1.05, 0], metal, [Math.PI / 2, 0, 0]);
    } else if (id.includes("bell") || id.includes("listen") || id.includes("chime")) {
      proceduralBell(group);
    } else if (id.includes("pool") || id.includes("stream")) {
      proceduralCircle(group, "black-water", 1.05, [0, 0.03, 0], black);
      [-0.85, 0.85].forEach((x, index) => proceduralSphere(group, `bank-rock-${index}`, 0.28, [x, 0.20, 0], metal, [1.2, 0.65, 0.9]));
    } else if (id.includes("collapsed")) {
      proceduralBox(group, "collapsed-back-wall", [3.8, 1.65, 0.28], [0, 0.83, -1.35], metal);
      proceduralBox(group, "collapsed-side-left", [0.28, 1.25, 2.8], [-1.78, 0.63, 0], lightMetal);
      proceduralBox(group, "collapsed-side-right", [0.28, 0.85, 2.1], [1.78, 0.43, -0.30], metal);
      proceduralBox(group, "collapsed-front-low", [1.25, 0.55, 0.25], [-1.15, 0.28, 1.35], lightMetal);
      proceduralBox(group, "collapsed-beam-a", [2.4, 0.20, 0.22], [0, 0.42, 0], wood, [0.2, 0.3, 0.55]);
      proceduralBox(group, "collapsed-beam-b", [1.8, 0.18, 0.20], [0.3, 0.28, 0.4], darkWood, [-0.2, -0.4, -0.35]);
      proceduralBox(group, "collapsed-roof-beam", [3.2, 0.20, 0.24], [0.25, 1.10, -0.25], wood, [0.15, 0.25, -0.42]);
      proceduralSphere(group, "collapsed-stone", 0.52, [-0.65, 0.32, 0], metal, [1.2, 0.7, 1]);
    } else {
      proceduralSphere(group, "evidence-stone", 0.38, [0, 0.25, 0], metal, [1.2, 0.65, 0.9]);
      proceduralCylinder(group, "evidence-stake", 0.055, 0.075, 0.85, 6, [0.42, 0.43, 0], wood);
      proceduralBox(group, "evidence-tag", [0.34, 0.24, 0.08], [0.42, 0.82, 0], lightMetal);
    }
  } else {
    proceduralSphere(group, "object-stone", 0.42, [0, 0.28, 0], metal, [1.1, 0.7, 0.9]);
    proceduralBox(group, "object-mark", [0.12, 0.65, 0.12], [0, 0.72, 0], wood);
  }

  group.rotation.y = options.yaw || 0;
  const scale = Number.isFinite(options.scale) ? options.scale : 1;
  group.scale.setScalar(scale);
  return group;
}

function setProceduralDoorOpen(model, open) {
  const pivot = model && model.userData ? model.userData.doorSlab : null;
  const rightPivot = model && model.userData ? model.userData.doorSlabRight : null;
  if (pivot) pivot.rotation.y = open ? -1.18 : 0;
  if (rightPivot) rightPivot.rotation.y = open ? 1.18 : 0;
  if (model && model.userData) model.userData.open = Boolean(open);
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
    new THREE.PlaneGeometry(60, 100),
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

  // La rue du village s’élargit sans modifier le chemin d’approche canonique.
  const villageRoadTexture = roadTexture.clone();
  villageRoadTexture.repeat.set(2, 12);
  villageRoadTexture.needsUpdate = true;
  const villageSquare = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 44),
    new THREE.MeshLambertMaterial({ map: villageRoadTexture, color: "#9298a6" })
  );
  villageSquare.name = "village-square-road";
  villageSquare.rotation.x = -Math.PI / 2;
  villageSquare.position.set(0, -0.025, -14);
  scene.add(villageSquare);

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
    const model = createProceduralObjectModel("tree", {
      name: `tree-${index}-3d`,
      width: tree.w,
      height: tree.h,
      index,
      yaw: index * 0.37
    });
    model.position.set(tree.x, 0, tree.z);
    scene.add(model);
  });

  PROP_SPRITES.forEach((data, index) => {
    const knownKinds = ["palisade", "fence", "well", "cart", "barrel", "brokenCart", "brokenBarrel", "brokenFence", "bell"];
    if (!knownKinds.includes(data.kind)) throw new Error("Type de prop inconnu : " + data.kind);
    const alignment = data.kind === "fence" || data.kind === "brokenFence" ? Math.PI / 2 : 0;
    let modelScale = 1;
    if (data.kind === "well") modelScale = data.w / 2.1;
    if (data.kind === "cart" || data.kind === "brokenCart") modelScale = data.w / 3.0;
    if (data.kind === "barrel" || data.kind === "brokenBarrel") modelScale = data.w / 0.96;
    if (data.kind === "bell") modelScale = 0.55;
    const model = createProceduralObjectModel(data.kind, {
      name: `prop-${index}-3d`,
      width: data.w,
      height: data.h,
      yaw: alignment + (data.yaw || 0),
      scale: modelScale
    });
    model.position.set(data.x, 0, data.z);
    scene.add(model);
  });

  const fireModels = [];
  FIRE_SPRITES.forEach((data, index) => {
    const model = createProceduralObjectModel("fire", { name: `fire-${index}-3d`, scale: data.scale });
    model.position.set(data.x, 0.02, data.z);
    model.userData.baseScale = data.scale;
    scene.add(model);
    fireModels.push(model);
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
    fireModels.forEach((model, index) => {
      const base = model.userData.baseScale || 1;
      const flicker = animationEnabled ? 0.96 + noise(Math.floor(time * 12) + index * 41) * 0.10 : 1;
      model.scale.set(base, base * flicker, base);
    });
    fireLights.forEach(({ light, index }) => {
      const tick = Math.floor(time * 12);
      light.intensity = animationEnabled ? 2.8 + noise(tick + index * 41) * 1.8 : 3.2;
    });
  }

  return { update, billboards, fireLights, fireModels, houses, ground, road, villageSquare, approachShade };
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

