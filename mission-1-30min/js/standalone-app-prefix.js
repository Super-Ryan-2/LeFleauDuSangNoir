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

// Modèles procéduraux partagés. Les textures internes sont dessinées avec
// pixelTexture/px et réutilisent uniquement les palettes déjà déclarées.
function proceduralInteriorEnabled(group) {
  let current = group;
  while (current) {
    if (current.userData && (current.userData.interior === true || current.userData.texturedValve === true)) return true;
    current = current.parent;
  }
  return false;
}

function proceduralSurfaceFor(name, color) {
  const label = name.toLowerCase();
  if (/(flame|glow|black|water|pupil|vein|ink|shadow|darkness|footprint|carved-name)/.test(label)) return null;
  if (/charred/.test(label)) return "charred";
  if (/(rug|blanket|mattress|pillow|cloth|doll|book|paper|curtain|banner|corpse|evidence-tag)/.test(label)) return "fabric";
  if (/(candle|wax)/.test(label) && !/(candle-stand|candle-tray|candle-bracket|stand-flame)/.test(label)) return "fabric";
  if (/(hearth|well-wall|well-rim|stone|column|altar-base|altar-top|fresco-slab|threshold|rock|foundation|wall)/.test(label)) return "stone";
  if (/(pot|rim|band|handle|hinge|metal|tray|bowl|bucket|bell|halo|valve|stand|bracket|axle|lamp-base|lamp-cap|lamp-frame)/.test(label)) return "metal";
  if (/(log|wood|table|chair|cabinet|shelf|pew|crate|bed|frame|headboard|door|post|beam|plank|barrel|cart|wheel|hatch|barricade|sign|crossbar)/.test(label)) return "wood";
  if (["#1c1816", "#302822", "#44382e", "#58483a", "#6f5040", "#886a58", "#ac8368", "#d3bdae"].includes(color)) return "wood";
  if (["#1d2424", "#293330", "#38453d", "#4b5848", "#626b55", "#7b8063"].includes(color)) return "fabric";
  return "stone";
}

const INTERIOR_DETAIL_TEXTURES = new Map();

function interiorDetailTexture(surface) {
  if (INTERIOR_DETAIL_TEXTURES.has(surface)) return INTERIOR_DETAIL_TEXTURES.get(surface);
  const key = `mission1-interior-${surface}`;
  const texture = pixelTexture(key, 16, 16, (context) => {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const bayer = DA_MANIFEST.bayer4x4[y & 3][x & 3];
        let color = "#d2d0d0";
        if (surface === "wood") {
          if (x % 5 === 0) color = "#afafb5";
          if (x % 7 === 0) color = "#90827e";
          if ((x === 4 && y >= 4 && y <= 6) || (x === 12 && y >= 10 && y <= 12)) color = "#90827e";
          if (bayer === 0 && (x + y) % 3 === 0) color = "#afafb5";
        } else if (surface === "stone") {
          const row = Math.floor(y / 4);
          const joint = (x + (row % 2) * 4) % 8;
          if (y % 4 === 0 || joint === 0) color = "#90827e";
          else if ((x + y) % 5 === 0) color = "#afafb5";
          if (bayer === 15 && (x * 3 + y) % 7 === 0) color = "#646b6a";
        } else if (surface === "metal") {
          if (x % 4 === 0) color = "#afafb5";
          if (y % 8 === 0) color = "#d2d0d0";
          if ((x === 3 || x === 12) && (y === 3 || y === 12)) color = "#646b6a";
          if (bayer === 0 && (x + y) % 2 === 0) color = "#90827e";
        } else if (surface === "fabric") {
          if ((x + y) % 2 === 0) color = "#afafb5";
          if (x % 4 === 0 || y % 4 === 0) color = "#d2d0d0";
          if (bayer === 0 && (x * y) % 5 === 0) color = "#90827e";
        } else if (surface === "charred") {
          if (x % 6 === 0 || y % 7 === 0) color = "#646b6a";
          else if ((x + y) % 4 === 0) color = "#afafb5";
          if (bayer === 0 && (x * y) % 3 === 0) color = "#90827e";
        }
        px(context, color, x, y);
      }
    }
  });
  texture.name = key;
  // Ces gris sont des multiplicateurs de détail, pas des couleurs albedo.
  // Le linéaire évite une seconde correction qui assombrirait map × color.
  texture.encoding = THREE.LinearEncoding;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  INTERIOR_DETAIL_TEXTURES.set(surface, texture);
  return texture;
}

function proceduralLinearColor(color) {
  return new THREE.Color(color).convertSRGBToLinear();
}

function proceduralMaterial(color, unlit = false, interior = false, surface = null) {
  if (!interior) {
    if (unlit || color === "#000000") return new THREE.MeshBasicMaterial({ color, toneMapped: false });
    return new THREE.MeshLambertMaterial({
      color,
      emissive: "#11141d",
      emissiveIntensity: 0.22,
      toneMapped: false
    });
  }
  const linear = proceduralLinearColor(color);
  if (unlit || color === "#000000") return new THREE.MeshBasicMaterial({ color: linear, toneMapped: false });
  return new THREE.MeshLambertMaterial({
    color: linear,
    map: surface ? interiorDetailTexture(surface) : null,
    emissive: proceduralLinearColor(color),
    emissiveIntensity: surface === "metal" ? 0.08 : 0.10,
    toneMapped: false
  });
}

function proceduralPart(group, geometry, color, name, position = [0, 0, 0], rotation = [0, 0, 0], unlit = false) {
  const interior = proceduralInteriorEnabled(group);
  const surface = interior && !unlit && color !== "#000000" ? proceduralSurfaceFor(name, color) : null;
  let renderGeometry = geometry;
  if (interior && !unlit && color !== "#000000" && geometry.index) {
    // Three r128 ne gère pas flatShading sur MeshLambertMaterial. Des normales
    // par face conservent les facettes 16 bits sans changer de matériau.
    renderGeometry = geometry.toNonIndexed();
    renderGeometry.computeVertexNormals();
    geometry.dispose();
  }
  const mesh = new THREE.Mesh(renderGeometry, proceduralMaterial(color, unlit, interior, surface));
  mesh.name = `${group.name}-${name}`;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.userData.procedural3D = true;
  if (interior) {
    mesh.userData.interior = true;
    mesh.userData.surface = surface;
    mesh.userData.baseColor = color;
  }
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

function liftProceduralGroupToGround(group) {
  // Relève seulement le groupe incliné, dans les coordonnées de son parent.
  // Les murs ou meubles voisins ne sont jamais déplacés avec lui.
  group.updateWorldMatrix(true, true);
  const inverseParent = group.parent ? group.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
  const vertex = new THREE.Vector3();
  let minimumY = Infinity;
  group.traverse((object) => {
    if (!object.isMesh || !object.geometry || !object.geometry.attributes.position) return;
    const positions = object.geometry.attributes.position;
    for (let index = 0; index < positions.count; index += 1) {
      vertex.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld).applyMatrix4(inverseParent);
      minimumY = Math.min(minimumY, vertex.y);
    }
  });
  if (Number.isFinite(minimumY) && minimumY < 0) {
    group.position.y -= minimumY;
    group.updateWorldMatrix(true, true);
  }
  return minimumY;
}

function proceduralTable(group, x, z, width = 2.2, depth = 1.1, color = "#58483a") {
  for (let index = 0; index < 4; index += 1) {
    const plankDepth = depth / 4 - 0.015;
    proceduralBox(group, `table-top-plank-${index}`, [width, 0.14, plankDepth], [x, 0.82, z + (index - 1.5) * depth / 4], color);
  }
  [-1, 1].forEach((side) => {
    proceduralBox(group, `table-end-${side}`, [0.12, 0.18, depth + 0.08], [x + side * (width / 2 - 0.06), 0.82, z], "#44382e");
    proceduralBox(group, `table-brace-x-${side}`, [width - 0.36, 0.10, 0.10], [x, 0.64, z + side * (depth / 2 - 0.16)], "#44382e");
    proceduralBox(group, `table-brace-z-${side}`, [0.10, 0.10, depth - 0.32], [x + side * (width / 2 - 0.18), 0.64, z], "#44382e");
  });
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
  proceduralBox(bed, "bed-frame", [2.5, 0.28, 1.35], [0, 0.28, 0], "#58483a");
  [-1, 1].forEach((side) => {
    proceduralBox(bed, `bed-side-rail-${side}`, [2.55, 0.18, 0.12], [0, 0.38, side * 0.68], "#6f5040");
    proceduralBox(bed, `bed-end-rail-${side}`, [0.12, 0.18, 1.35], [side * 1.25, 0.38, 0], "#6f5040");
  });
  proceduralBox(bed, "mattress", [2.35, 0.22, 1.25], [0, 0.52, 0], "#90827e");
  proceduralBox(bed, "blanket", [1.45, 0.08, 1.28], [0.35, 0.66, 0], "#4b5848");
  proceduralBox(bed, "blanket-fold", [0.20, 0.10, 1.30], [-0.36, 0.70, 0], "#626b55");
  [-0.42, 0.42].forEach((offset, index) => proceduralBox(bed, `blanket-stripe-${index}`, [1.45, 0.025, 0.08], [0.35, 0.715, offset], "#626b55"));
  proceduralBox(bed, "pillow", [0.55, 0.16, 0.85], [-0.82, 0.68, 0], "#d2d0d0");
  proceduralBox(bed, "pillow-seam", [0.58, 0.025, 0.06], [-0.82, 0.77, 0], "#afafb5");
  proceduralBox(bed, "headboard", [0.16, 1.15, 1.45], [-1.28, 0.58, 0], "#302822");
  proceduralBox(bed, "headboard-top", [0.20, 0.12, 1.55], [-1.28, 1.18, 0], "#6f5040");
  proceduralBox(bed, "footboard", [0.14, 0.55, 1.45], [1.28, 0.45, 0], "#302822");
  [-1, 1].forEach((side) => {
    proceduralBox(bed, `bed-post-head-${side}`, [0.20, 1.35, 0.20], [-1.28, 0.68, side * 0.72], "#44382e");
    proceduralBox(bed, `bed-post-foot-${side}`, [0.18, 0.82, 0.18], [1.28, 0.41, side * 0.72], "#44382e");
  });
}

function proceduralHearth(group, x, z) {
  for (let index = 0; index < 5; index += 1) {
    proceduralBox(group, `hearth-base-${index}`, [0.42, 0.34, 1.25], [x + (index - 2) * 0.44, 0.17, z], index % 2 ? "#454c52" : "#565c60");
  }
  [-0.72, 0, 0.72].forEach((offset, index) => {
    proceduralBox(group, `hearth-top-slab-${index}`, [0.70, 0.10, 1.32], [x + offset, 0.39, z], index === 1 ? "#646b6a" : "#565c60");
  });
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const colors = ["#303741", "#454c52", "#565c60", "#454c52"];
      proceduralBox(group, `hearth-back-${row}-${column}`, [0.52, 0.36, 0.28], [x + (column - 1.5) * 0.54, 0.55 + row * 0.38, z - 0.52], colors[(column + row) % colors.length]);
    }
  }
  proceduralBox(group, "hearth-back-cap", [2.20, 0.14, 0.34], [x, 1.47, z - 0.52], "#646b6a");
  proceduralBox(group, "hearth-firebox", [1.60, 0.92, 0.08], [x, 0.83, z - 0.34], "#000000", [0, 0, 0], true);
  [-1, 1].forEach((side) => {
    proceduralBox(group, `hearth-side-${side}`, [0.26, 1.00, 1.00], [x + side * 0.97, 0.82, z - 0.10], "#454c52");
  });
  const logs = [
    { name: "charred-log-a", length: 1.35, position: [x - 0.25, 0.50, z + 0.10], rotation: [Math.PI / 2, 0, 0.20], color: "#1c1816" },
    { name: "charred-log-b", length: 1.35, position: [x + 0.25, 0.50, z + 0.10], rotation: [Math.PI / 2, 0, -0.20], color: "#302822" },
    { name: "charred-log-c", length: 1.20, position: [x, 0.64, z + 0.28], rotation: [0, 0, Math.PI / 2], color: "#44382e" }
  ];
  logs.forEach((spec, index) => {
    const log = proceduralCylinder(group, spec.name, 0.13, 0.13, spec.length, 8, spec.position, spec.color, spec.rotation);
    [-1, 1].forEach((side) => {
      proceduralCylinder(log, `log-cut-end-${index}-${side}`, 0.105, 0.105, 0.025, 8, [0, side * (spec.length / 2 + 0.012), 0], index === 2 ? "#ac8368" : "#886a58");
    });
  });
  [[-0.72, 0.40, 0.42], [0.68, 0.40, 0.46], [0.02, 0.42, -0.10]].forEach((offset, index) => {
    proceduralSphere(group, `hearth-ash-${index}`, 0.16, [x + offset[0], offset[1], z + offset[2]], index % 2 ? "#646b6a" : "#90827e", [1.2, 0.45, 0.8]);
  });
  proceduralCylinder(group, "pot-body", 0.34, 0.25, 0.38, 12, [x, 0.78, z + 0.10], "#293039");
  proceduralTorus(group, "pot-rim", 0.34, 0.035, [x, 0.98, z + 0.10], "#646b6a", [Math.PI / 2, 0, 0]);
  proceduralCircle(group, "pot-black-interior", 0.29, [x, 0.985, z + 0.10], "#000000");
  [-1, 1].forEach((side) => {
    proceduralTorus(group, `pot-handle-${side}`, 0.11, 0.025, [x + side * 0.36, 0.80, z + 0.10], "#454c52", [0, Math.PI / 2, 0]);
  });
  for (let index = 0; index < 3; index += 1) {
    const angle = index * Math.PI * 2 / 3;
    proceduralCylinder(group, `pot-leg-${index}`, 0.045, 0.065, 0.22, 8, [x + Math.cos(angle) * 0.20, 0.50, z + 0.10 + Math.sin(angle) * 0.20], "#1c1d25", [0, 0, Math.cos(angle) * 0.18]);
  }
}

function proceduralChair(group, x, z) {
  for (let index = 0; index < 3; index += 1) {
    proceduralBox(group, `chair-seat-plank-${index}`, [0.72, 0.12, 0.20], [x, 0.50, z + (index - 1) * 0.22], "#6f5040");
  }
  [[-0.27, -0.24], [-0.27, 0.24], [0.27, -0.24], [0.27, 0.24]].forEach(([dx, dz], index) => {
    proceduralBox(group, `chair-leg-${index}`, [0.10, 0.48, 0.10], [x + dx, 0.24, z + dz], "#302822");
  });
  [-0.29, 0.29].forEach((dx, index) => proceduralBox(group, `chair-back-post-${index}`, [0.10, 0.82, 0.10], [x + dx, 0.94, z - 0.29], "#302822"));
  [-0.18, 0, 0.18].forEach((dx, index) => proceduralBox(group, `chair-back-slat-${index}`, [0.10, 0.68, 0.08], [x + dx, 0.94, z - 0.29], "#58483a"));
  proceduralBox(group, "chair-back-top", [0.72, 0.12, 0.12], [x, 1.32, z - 0.29], "#6f5040");
  proceduralBox(group, "chair-brace", [0.58, 0.08, 0.08], [x, 0.20, z + 0.24], "#44382e");
}

function proceduralCabinet(group, x, z) {
  proceduralBox(group, "cabinet-body", [1.35, 1.34, 0.58], [x, 0.82, z], "#58483a");
  proceduralBox(group, "cabinet-top", [1.52, 0.14, 0.72], [x, 1.50, z], "#6f5040");
  [-0.52, 0.52].forEach((dx) => [-0.22, 0.22].forEach((dz, index) => {
    proceduralBox(group, `cabinet-foot-${dx}-${index}`, [0.14, 0.20, 0.14], [x + dx, 0.10, z + dz], "#302822");
  }));
  [-0.34, 0.34].forEach((dx, index) => {
    proceduralBox(group, `cabinet-door-${index}`, [0.60, 1.10, 0.07], [x + dx, 0.84, z + 0.32], "#6f5040");
    proceduralBox(group, `cabinet-panel-${index}`, [0.44, 0.82, 0.035], [x + dx, 0.84, z + 0.365], "#58483a");
    proceduralSphere(group, `cabinet-handle-${index}`, 0.045, [x + dx * 0.35, 0.84, z + 0.41], "#90827e");
    [0.55, 1.10].forEach((y, hinge) => proceduralBox(group, `cabinet-hinge-${index}-${hinge}`, [0.10, 0.08, 0.05], [x + Math.sign(dx) * 0.60, y, z + 0.37], "#303741"));
  });
}

function proceduralShelf(group, x, z) {
  proceduralBox(group, "shelf-back", [1.55, 1.85, 0.08], [x, 0.93, z - 0.23], "#44382e");
  [-0.72, 0.72].forEach((dx, index) => proceduralBox(group, `shelf-side-${index}`, [0.14, 1.85, 0.48], [x + dx, 0.93, z], "#302822"));
  [0.18, 0.72, 1.26, 1.80].forEach((y, index) => {
    proceduralBox(group, `shelf-board-${index}`, [1.55, 0.12, 0.52], [x, y, z], "#58483a");
    [-0.62, 0.62].forEach((dx, bracket) => proceduralBox(group, `shelf-bracket-${index}-${bracket}`, [0.10, 0.18, 0.40], [x + dx, Math.max(0.09, y - 0.13), z], "#303741"));
    if (index < 3) {
      for (let book = 0; book < 4; book += 1) {
        const bookY = y + 0.23;
        const bookX = x - 0.48 + book * 0.30;
        const bookColor = ["#4b5848", "#646b6a", "#6f5040", "#454c52"][book];
        proceduralBox(group, `shelf-book-${index}-${book}`, [0.18, 0.34 + (book % 2) * 0.08, 0.30], [bookX, bookY, z], bookColor);
        proceduralBox(group, `shelf-book-band-${index}-${book}`, [0.19, 0.035, 0.025], [bookX, bookY + 0.08, z + 0.16], book % 2 ? "#ac8368" : "#90827e");
      }
    }
  });
}

function proceduralPew(group, x, z, width = 4.6) {
  for (let index = 0; index < 3; index += 1) {
    proceduralBox(group, `pew-seat-plank-${index}`, [width, 0.14, 0.19], [x, 0.55, z + (index - 1) * 0.21], "#6f5040");
  }
  [0.72, 0.98, 1.24].forEach((y, index) => proceduralBox(group, `pew-back-rail-${index}`, [width, 0.14, 0.12], [x, y, z - 0.34], "#58483a"));
  [-width / 2 + 0.28, width / 2 - 0.28].forEach((dx, index) => {
    proceduralBox(group, `pew-leg-${index}`, [0.18, 0.54, 0.50], [x + dx, 0.27, z], "#302822");
    proceduralBox(group, `pew-back-post-${index}`, [0.14, 1.00, 0.14], [x + dx, 0.86, z - 0.34], "#302822");
  });
  proceduralBox(group, "pew-kneeler", [width - 0.50, 0.10, 0.28], [x, 0.18, z + 0.48], "#44382e");
}

function proceduralAltar(group, x, z) {
  [-0.78, 0, 0.78].forEach((dx, index) => {
    proceduralBox(group, `altar-base-${index}`, [0.75, 0.92, 1.10], [x + dx, 0.46, z], index === 1 ? "#565c60" : "#454c52");
  });
  proceduralBox(group, "altar-top", [2.65, 0.18, 1.30], [x, 1.00, z], "#747875");
  proceduralBox(group, "altar-cloth", [1.20, 0.035, 1.34], [x, 1.11, z], "#4b5848");
  [-1, 1].forEach((side) => proceduralBox(group, `altar-cloth-trim-${side}`, [1.22, 0.020, 0.08], [x, 1.135, z + side * 0.60], "#886a58"));
  [-0.82, 0.82].forEach((dx, index) => {
    proceduralCylinder(group, `altar-candle-${index}`, 0.07, 0.08, 0.48, 8, [x + dx, 1.32, z], "#d3bdae");
    proceduralCone(group, `altar-flame-outer-${index}`, 0.09, 0.26, 8, [x + dx, 1.68, z], "#f07d28", [0, 0, 0], true);
    proceduralCone(group, `altar-flame-inner-${index}`, 0.045, 0.16, 8, [x + dx, 1.66, z + 0.01], "#ffb34d", [0, 0, 0], true);
  });
  proceduralTorus(group, "altar-broken-halo", 0.38, 0.055, [x, 1.75, z + 0.40], "#886a58");
  proceduralBox(group, "altar-halo-break", [0.26, 0.20, 0.10], [x + 0.28, 1.98, z + 0.40], "#000000", [0, 0, 0], true);
}

function proceduralCrate(group, x, z) {
  proceduralBox(group, "crate-body", [0.90, 0.78, 0.82], [x, 0.39, z], "#6f5040");
  [0.18, 0.39, 0.60].forEach((y, index) => {
    proceduralBox(group, `crate-front-plank-${index}`, [0.86, 0.20, 0.04], [x, y, z + 0.43], index % 2 ? "#58483a" : "#6f5040");
    proceduralBox(group, `crate-lid-plank-${index}`, [0.86, 0.06, 0.24], [x, 0.81, z + (index - 1) * 0.27], index % 2 ? "#58483a" : "#6f5040");
  });
  [-0.30, 0, 0.30].forEach((dx, index) => proceduralBox(group, `crate-seam-${index}`, [0.025, 0.72, 0.025], [x + dx, 0.39, z + 0.46], "#302822"));
  proceduralBox(group, "crate-cross-a", [1.02, 0.10, 0.08], [x, 0.42, z + 0.47], "#302822", [0, 0, 0.62]);
  proceduralBox(group, "crate-cross-b", [1.02, 0.10, 0.08], [x, 0.42, z + 0.48], "#58483a", [0, 0, -0.62]);
  [-0.40, 0.40].forEach((dx) => [0.12, 0.66].forEach((y, index) => {
    proceduralBox(group, `crate-hinge-${dx}-${index}`, [0.12, 0.08, 0.05], [x + dx, y, z + 0.48], "#303741");
  }));
}

function proceduralColumn(group, x, z) {
  proceduralBox(group, "column-plinth-low", [1.10, 0.18, 1.10], [x, 0.09, z], "#454c52");
  proceduralCylinder(group, "column-base", 0.48, 0.56, 0.28, 12, [x, 0.25, z], "#565c60");
  proceduralCylinder(group, "column-shaft", 0.34, 0.40, 3.30, 12, [x, 1.93, z], "#646b6a");
  for (let index = 0; index < 8; index += 1) {
    const angle = index * Math.PI / 4;
    proceduralBox(group, `column-flute-${index}`, [0.035, 3.10, 0.035], [x + Math.cos(angle) * 0.35, 1.93, z + Math.sin(angle) * 0.35], "#565c60");
  }
  [0.48, 3.42].forEach((y, index) => proceduralTorus(group, `column-ring-${index}`, 0.39, 0.04, [x, y, z], "#454c52", [Math.PI / 2, 0, 0]));
  proceduralCylinder(group, "column-cap", 0.52, 0.40, 0.30, 12, [x, 3.70, z], "#565c60");
  proceduralBox(group, "column-plinth-high", [1.00, 0.16, 1.00], [x, 3.93, z], "#454c52");
}

function proceduralRug(group, x, z, width = 3.2, depth = 4.2, color = "#4b5848") {
  const border = color === "#4b5848" ? "#626b55" : "#886a58";
  proceduralBox(group, "rug-center", [width, 0.035, depth], [x, 0.025, z], color);
  [-1, 1].forEach((side) => {
    proceduralBox(group, `rug-border-x-${side}`, [0.12, 0.042, depth], [x + side * (width / 2 - 0.10), 0.030, z], border);
    proceduralBox(group, `rug-border-z-${side}`, [width, 0.042, 0.12], [x, 0.030, z + side * (depth / 2 - 0.10)], border);
    for (let index = 0; index < 8; index += 1) {
      proceduralBox(group, `rug-fringe-${side}-${index}`, [0.08, 0.025, 0.18], [x - width / 2 + 0.20 + index * (width - 0.40) / 7, 0.030, z + side * (depth / 2 + 0.08)], border);
    }
  });
  [-0.25, 0, 0.25].forEach((amount, index) => {
    proceduralBox(group, `rug-pattern-${index}`, [0.55, 0.018, 0.55], [x, 0.052, z + depth * amount], border, [0, Math.PI / 4, 0]);
  });
}

function proceduralClothDoll(group, baseY = 0.05) {
  proceduralCylinder(group, "doll-body", 0.15, 0.20, 0.42, 7, [0, baseY + 0.25, 0], "#90827e");
  proceduralSphere(group, "doll-head", 0.16, [0, baseY + 0.57, 0], "#d2d0d0", [1, 1, 0.85]);
  proceduralCylinder(group, "doll-arm-left", 0.055, 0.055, 0.38, 6, [-0.20, baseY + 0.32, 0], "#90827e", [0, 0, Math.PI / 2]);
  proceduralCylinder(group, "doll-arm-right", 0.055, 0.055, 0.38, 6, [0.20, baseY + 0.32, 0], "#90827e", [0, 0, Math.PI / 2]);
  [-0.09, 0.09].forEach((x, index) => proceduralCylinder(group, `doll-leg-${index}`, 0.06, 0.06, 0.26, 6, [x, baseY + 0.13, 0], "#4b5848"));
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
  liftProceduralGroupToGround(cart);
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
    proceduralSphere(group, "valve-eye-white", 0.25, [0, 1.28, 0.12], "#afafb5", [1.35, 0.65, 0.35]);
    proceduralSphere(group, "valve-eye-pupil", 0.11, [0, 1.28, 0.25], "#000000", [1, 1, 0.35], true);
  } else if (kind === "hand") {
    proceduralBox(group, "valve-hand-palm", [0.34, 0.38, 0.16], [0, 1.28, 0.18], "#ac8368");
    for (let index = 0; index < 4; index += 1) proceduralCylinder(group, `valve-hand-finger-${index}`, 0.045, 0.045, 0.38, 6, [-0.14 + index * 0.09, 1.56, 0.18], "#ac8368");
  } else {
    proceduralSphere(group, "valve-heart-left", 0.28, [-0.18, 1.36, 0.16], "#c84c1d", [1, 1, 0.55]);
    proceduralSphere(group, "valve-heart-right", 0.28, [0.18, 1.36, 0.16], "#c84c1d", [1, 1, 0.55]);
    proceduralCone(group, "valve-heart-point", 0.38, 0.62, 4, [0, 1.03, 0.16], "#f07d28", [0, 0, Math.PI]);
    proceduralBox(group, "valve-heart-vein", [0.07, 0.65, 0.05], [0, 1.25, 0.34], "#000000", [0, 0, -0.35], true);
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
  group.userData.interior = Boolean(options.interior);
  group.userData.texturedValve = Boolean(options.texturedValve);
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
    const barrel = new THREE.Group();
    barrel.name = `${group.name}-barrel`;
    group.add(barrel);
    proceduralCylinder(barrel, "barrel-body", 0.48, 0.48, 1.15, 10, [0, 0.58, 0], wood);
    [0.22, 0.58, 0.94].forEach((y, index) => proceduralTorus(barrel, `barrel-band-${index}`, 0.49, 0.045, [0, y, 0], metal, [Math.PI / 2, 0, 0]));
    if (kind === "brokenBarrel") {
      barrel.rotation.z = 0.35;
      liftProceduralGroupToGround(barrel);
    }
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
    const pew = new THREE.Group();
    pew.name = `${group.name}-pew`;
    group.add(pew);
    proceduralPew(pew, 0, 0, options.width || 4.6);
    if (options.overturned) {
      pew.rotation.x = -0.30;
      pew.rotation.z = 0.08;
      liftProceduralGroupToGround(pew);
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
  } else if (kind === "fire" || kind === "flame") {
    proceduralCylinder(group, "fire-log-a", 0.12, 0.12, 1.25, 7, [0, 0.16, 0], darkWood, [Math.PI / 2, 0, 0.35]);
    proceduralCylinder(group, "fire-log-b", 0.12, 0.12, 1.25, 7, [0, 0.16, 0], wood, [Math.PI / 2, 0, -0.35]);
    proceduralCone(group, "flame-outer", 0.42, 1.15, 7, [0, 0.72, 0], "#f07d28", [0, 0, 0], true);
    proceduralCone(group, "flame-inner", 0.23, 0.78, 7, [0, 0.67, 0.03], "#ffb34d", [0, 0, 0], true);
    group.userData.flameParts = group.children.filter((child) => child.name.includes("flame-"));
  } else if (kind === "door" || kind === "exit") {
    const signpost = !options.forceFullDoor && (options.forceSignpost || ["mill-door", "exit-path", "mill-path-exit", "arena-return", "mill-return"].includes(id));
    const fullDoor = Boolean(options.forceFullDoor) || ["mill-exterior-door", "arena-door", "path-door", "path-refuge", "exit-finish"].includes(id);
    if (signpost) {
      proceduralCylinder(group, "sign-post", 0.09, 0.12, 1.85, 7, [0, 0.93, 0], wood);
      proceduralBox(group, "sign-board", [1.55, 0.38, 0.14], [0.35, 1.65, 0], lightMetal, [0, 0, -0.08]);
      proceduralCone(group, "sign-arrow", 0.28, 0.42, 4, [1.18, 1.65, 0], bone, [0, 0, -Math.PI / 2]);
    } else if (fullDoor) {
      [-0.72, 0.72].forEach((x, index) => proceduralBox(group, `door-post-${index}`, [0.18, 2.35, 0.22], [x, 1.18, 0], darkWood));
      proceduralBox(group, "door-lintel", [1.65, 0.20, 0.25], [0, 2.30, 0], wood);
      const pivot = new THREE.Group();
      pivot.name = `${group.name}-door-pivot`;
      pivot.position.set(-0.58, 0, 0);
      group.add(pivot);
      proceduralBox(pivot, "door-slab", [1.16, 1.95, 0.14], [0.58, 1.02, 0], wood);
      proceduralSphere(pivot, "door-handle", 0.07, [1.02, 1.02, 0.12], lightMetal);
      group.userData.doorSlab = options.staticDoor ? null : pivot;
    } else {
      // Les portes de maisons sont déjà portées par leur façade. On ne crée
      // qu’un seuil au sol, jamais une deuxième porte flottante devant elles.
      proceduralBox(group, "threshold", [1.45, 0.10, 0.42], [0, 0.05, 0], lightMetal);
      [-0.62, 0.62].forEach((x, index) => proceduralBox(group, `threshold-stone-${index}`, [0.22, 0.22, 0.32], [x, 0.11, 0], metal));
    }
    if (kind === "exit" && !signpost && !fullDoor) {
      proceduralBox(group, "exit-arrow-stem", [0.65, 0.035, 0.10], [0, 0.12, 0.42], bone);
      proceduralCone(group, "exit-arrow-head", 0.12, 0.32, 4, [0.42, 0.12, 0.42], bone, [0, 0, -Math.PI / 2]);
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
      // Trappe intégrée à un vrai cadre de plancher. Le pivot est sur une
      // charnière latérale et le dessus reste au contact du sol une fois fermé.
      proceduralBox(group, "hatch-opening", [1.65, 0.05, 1.25], [0, 0.025, 0], black);
      [-0.86, 0.86].forEach((x, index) => proceduralBox(group, `hatch-frame-side-${index}`, [0.16, 0.14, 1.45], [x, 0.07, 0], darkWood));
      [-0.65, 0.65].forEach((z, index) => proceduralBox(group, `hatch-frame-end-${index}`, [1.85, 0.14, 0.16], [0, 0.07, z], darkWood));
      const pivot = new THREE.Group();
      pivot.name = `${group.name}-hatch-pivot`;
      pivot.position.set(-0.72, 0.13, 0);
      group.add(pivot);
      proceduralBox(pivot, "hatch-door", [1.44, 0.10, 1.10], [0.72, 0, 0], wood);
      for (let index = 0; index < 4; index += 1) proceduralBox(pivot, `hatch-plank-${index}`, [0.06, 0.03, 1.02], [0.17 + index * 0.36, 0.065, 0], darkWood);
      proceduralTorus(pivot, "hatch-handle", 0.14, 0.035, [1.14, 0.10, 0], lightMetal, [Math.PI / 2, 0, 0]);
      group.userData.hatchPivot = pivot;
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
      // Le jouet est posé sur la table existante, sans dupliquer celle-ci.
      proceduralClothDoll(group, onTable ? 0.89 : 0);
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
      for (let index = 0; index < 5; index += 1) {
        proceduralCylinder(group, `table-bowl-${index}`, 0.16, 0.11, 0.10, 9, [-0.80 + index * 0.40, 0.94, -0.30], lightMetal);
      }
      proceduralCylinder(group, "table-bowl-broken", 0.16, 0.11, 0.08, 9, [0.82, 0.93, 0.20], metal);
      proceduralBox(group, "table-bowl-crack", [0.20, 0.025, 0.035], [0.82, 0.975, 0.20], black, [0, 0.35, 0], true);
      proceduralBox(group, "table-fallen-top", [1.1, 0.12, 0.75], [0.8, 0.37, 0.5], lightMetal, [0.2, 0.3, 0.4]);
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
      liftProceduralGroupToGround(proceduralBox(group, "collapsed-beam-a", [2.4, 0.20, 0.22], [0, 0.42, 0], wood, [0.2, 0.3, 0.55]));
      liftProceduralGroupToGround(proceduralBox(group, "collapsed-beam-b", [1.8, 0.18, 0.20], [0.3, 0.28, 0.4], darkWood, [-0.2, -0.4, -0.35]));
      liftProceduralGroupToGround(proceduralBox(group, "collapsed-roof-beam", [3.2, 0.20, 0.24], [0.25, 1.10, -0.25], wood, [0.15, 0.25, -0.42]));
      proceduralSphere(group, "collapsed-stone", 0.52, [-0.65, 0.364, 0], metal, [1.2, 0.7, 1]);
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

  return { update, billboards, fireLights, houses, ground, road, villageSquare, approachShade };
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

const SWORD_BLOOD_STEP_COUNT = 20;

function swordBloodStep(health, maximum) {
  const safeMaximum = Math.max(1, Number.isFinite(maximum) ? maximum : 100);
  const safeHealth = Number.isFinite(health) ? health : 0;
  const ratio = clampNumber(safeHealth / safeMaximum, 0, 1);
  // floor conserve un palier avant le manche pour tout nombre de PV positif :
  // seul 0 PV atteint le palier 20 et donc la poignée.
  return Math.min(SWORD_BLOOD_STEP_COUNT, Math.floor((1 - ratio) * SWORD_BLOOD_STEP_COUNT + 0.000001));
}

function getSwordBloodTexture(step) {
  const normalized = Math.round(clampNumber(step, 0, SWORD_BLOOD_STEP_COUNT));
  return pixelTexture(`first-person-sword-blood-${normalized}`, 64, 96, (context) => {
    // Le calque reprend le raster 64 × 96 de l’épée gelée. La trace commence
    // à la pointe et descend vers la garde ; le palier 20 atteint le manche.
    const reach = 12 + normalized / SWORD_BLOOD_STEP_COUNT * 53;
    for (let y = 4; y <= Math.floor(reach); y += 1) {
      const center = 32 + Math.round(Math.sin(y * 0.37 + normalized * 0.61) * 1.15);
      const width = y % 9 === 0 ? 3 : 2;
      px(context, "#000000", center - Math.floor(width / 2), y, width, 1);
      if (y % 8 === 0 && y < reach - 2) {
        px(context, "#000000", center + 2, y, 1, 2);
      }
    }
    if (normalized === SWORD_BLOOD_STEP_COUNT) {
      for (let y = 65; y <= 74; y += 1) {
        const center = 32 + Math.round(Math.sin(y * 0.53) * 1.2);
        const width = y % 3 === 0 ? 3 : 2;
        px(context, "#000000", center - Math.floor(width / 2), y, width, 1);
      }
      px(context, "#000000", 28, 68, 1, 4);
      px(context, "#000000", 36, 70, 1, 5);
    }
  });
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

  const bloodMaterial = new THREE.MeshBasicMaterial({
    map: getSwordBloodTexture(0),
    transparent: true,
    alphaTest: 0.1,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const bloodMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bloodMaterial);
  bloodMesh.name = "first-person-sword-blood";
  bloodMesh.scale.copy(sword.scale);
  bloodMesh.position.copy(sword.position);
  bloodMesh.renderOrder = 1001;
  swing.add(bloodMesh);
  let bloodStep = 0;

  function updateBlood(health, maximum) {
    const nextStep = swordBloodStep(health, maximum);
    if (nextStep !== bloodStep) {
      bloodStep = nextStep;
      bloodMaterial.map = getSwordBloodTexture(bloodStep);
      bloodMaterial.needsUpdate = true;
    }
    return { step: bloodStep, reachedHilt: bloodStep === SWORD_BLOOD_STEP_COUNT };
  }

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

  return { weaponRoot, swing, sword, bloodMesh, updateBlood, getBloodStep: () => bloodStep, lanternMesh, lanternLight };
}

