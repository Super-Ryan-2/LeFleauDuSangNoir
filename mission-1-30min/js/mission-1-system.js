// Système jouable de la mission 1. Les zones séparées réutilisent les textures
// R2 et ajoutent uniquement des géométries/icônes déclarées dans le manifeste DA.
let MISSION1_ACTIVE = null;

const MISSION1_HIT_FLASH_SECONDS = 0.16;
const MISSION1_HIT_RECOIL_TILT = 0.16;
const MISSION1_HIT_PARTICLE_LIMIT = 40;
const MISSION1_HIT_PARTICLES_PER_HIT = 5;
const MISSION1_HIT_PARTICLE_LIFETIMES = Object.freeze([0.16, 0.19, 0.22, 0.16, 0.19]);

function missionClampPlayer(next) {
  return MISSION1_ACTIVE ? MISSION1_ACTIVE.clampPlayer(next) : false;
}

function createMission1System(scene, camera, options = {}) {
  const villageObjects = options.villageObjects || [];
  const villageVisibility = new Map(villageObjects.map((object) => [object, object.visible]));
  const root = new THREE.Group();
  root.name = "mission-1-root";
  scene.add(root);

  const zoneGroups = {};
  const targetViews = new Map();
  const enemyViews = new Map();
  const events = [];
  const iconNames = ["door", "clue", "letter", "lamp", "hatch", "exit", "barricade", "well", "fresco", "registry", "eye", "hand", "heart", "fire", "boss", "flame", "wax-key"];
  let systemActive = true;
  const solution = ["eye", "hand", "heart"];
  const chimeSolution = ["large", "medium", "small"];
  const transitionCompletionFlags = Object.freeze({
    "house1-door": "house1Complete",
    "house2-door": "house2Complete",
    "house3-door": "house3Complete",
    "chapel-door": "chapelComplete",
    "mill-door": "bossDefeated"
  });
  const tempRight = new THREE.Vector3();

  // Effets purement visuels : ce pool ne participe ni aux positions logiques,
  // ni aux collisions, ni aux dégâts. Le Sang Noir est réservé aux Rôdeurs et
  // au boss ; les PNJ reçoivent un éclat neutre, sans sang noir ajouté.
  const hitParticleRoot = new THREE.Group();
  hitParticleRoot.name = "mission-1-hit-particles";
  const hitParticleGeometry = new THREE.PlaneGeometry(1, 1);
  const hitParticleMaterial = new THREE.MeshBasicMaterial({
    color: "#000000",
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    toneMapped: false
  });
  const hitParticleNeutralMaterial = hitParticleMaterial.clone();
  hitParticleNeutralMaterial.color.set("#d2d0d0");
  const hitParticles = [];
  const hitFeedbackSources = new Map();
  let hitParticleCursor = 0;
  for (let index = 0; index < MISSION1_HIT_PARTICLE_LIMIT; index += 1) {
    const mesh = new THREE.Mesh(hitParticleGeometry, hitParticleMaterial);
    mesh.name = `mission-1-hit-particle-${index}`;
    mesh.visible = false;
    hitParticleRoot.add(mesh);
    hitParticles.push({ mesh, life: 0, maxLife: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.04, zone: "" });
  }
  scene.add(hitParticleRoot);

  function purgeHitFeedback() {
    hitParticles.forEach((particle) => {
      particle.life = 0;
      particle.mesh.visible = false;
    });
    hitFeedbackSources.forEach((callback) => callback());
    hitFeedbackSources.clear();
    hitParticleCursor = 0;
  }

  function spawnHitFeedback(options = {}) {
    const { x, y, z } = options;
    if (![x, y, z].every(Number.isFinite)) return false;
    const color = options.color === undefined ? "#000000" : options.color;
    if (color !== "#000000" && color !== "#d2d0d0") return false;
    let directionX = Number.isFinite(options.directionX) ? options.directionX : 0;
    let directionZ = Number.isFinite(options.directionZ) ? options.directionZ : 1;
    const directionLength = Math.hypot(directionX, directionZ);
    if (directionLength < 0.001) { directionX = 0; directionZ = 1; }
    else { directionX /= directionLength; directionZ /= directionLength; }
    const sideX = -directionZ;
    const sideZ = directionX;
    const zone = typeof options.zone === "string" ? options.zone : state.zone;
    const sourceKey = options.source || options.onPurge;
    if (sourceKey && typeof options.onPurge === "function") hitFeedbackSources.set(sourceKey, options.onPurge);

    for (let index = 0; index < MISSION1_HIT_PARTICLES_PER_HIT; index += 1) {
      const particle = hitParticles[hitParticleCursor % MISSION1_HIT_PARTICLE_LIMIT];
      hitParticleCursor += 1;
      const spread = (index - 2) * 0.42;
      const speed = 0.72 + (index % 3) * 0.16;
      particle.zone = zone;
      particle.maxLife = MISSION1_HIT_PARTICLE_LIFETIMES[index % MISSION1_HIT_PARTICLE_LIFETIMES.length];
      particle.life = particle.maxLife;
      particle.x = x - directionX * 0.08 + sideX * (index - 2) * 0.025;
      particle.y = y + (index - 2) * 0.025;
      particle.z = z - directionZ * 0.08 + sideZ * (index - 2) * 0.025;
      particle.vx = directionX * speed + sideX * spread;
      particle.vy = 0.34 + (index % 3) * 0.10;
      particle.vz = directionZ * speed + sideZ * spread;
      particle.size = 0.035 + (index % 2) * 0.012;
      particle.mesh.material = color === "#d2d0d0" ? hitParticleNeutralMaterial : hitParticleMaterial;
      particle.mesh.position.set(particle.x, particle.y, particle.z);
      particle.mesh.scale.set(particle.size, particle.size, 1);
      particle.mesh.rotation.y = billboardYaw(camera.position, particle.x, particle.z);
      particle.mesh.visible = zone === state.zone;
    }
    return true;
  }

  function updateHitParticles(step) {
    const delta = Math.max(0, Number(step) || 0);
    hitParticles.forEach((particle) => {
      if (particle.life <= 0) { particle.mesh.visible = false; return; }
      particle.life = Math.max(0, particle.life - delta);
      if (particle.life <= 0) { particle.mesh.visible = false; return; }
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.z += particle.vz * delta;
      particle.vy -= 1.4 * delta;
      const ratio = particle.life / particle.maxLife;
      const scale = particle.size * (0.55 + ratio * 0.45);
      particle.mesh.position.set(particle.x, particle.y, particle.z);
      particle.mesh.scale.set(scale, scale, 1);
      particle.mesh.rotation.y = billboardYaw(camera.position, particle.x, particle.z);
      particle.mesh.visible = particle.zone === state.zone;
    });
  }

  function emit(type, data = {}) {
    events.push({ type, time: state.activeTime, ...data });
    if (events.length > 256) events.shift();
  }

  function drainEvents() {
    return events.splice(0, events.length);
  }

  function defaultFlags() {
    const names = new Set([
      ...MISSION1_REQUIRED_FLAGS,
      ...MISSION1_OPTIONAL_FLAGS,
      "arrived", "house1Hearth", "house1Lamp", "pathRodeurTutorialSeen", "lanternTutorial", "house1Hidden",
      "house2Table", "house2Window", "house2Door", "house2Barricade", "dollPicked",
      "house3Bed", "house3PoolApproach", "house3Pool", "house3Mark",
      "frescoRead", "registryRead", "chapelPews", "wellReflection",
      "millWheel", "millBarricade1", "millBarricade2",
      "pathChimeSolved", "millPathComplete",
      "puzzleSolved", "bossDefeated", "heartCollected", "heartDeposited", "riteDone",
      "waxKey", "holeCrossed", "flameCrossed", "endingSeen", "millHidden"
    ]);
    Object.values(MISSION1_ZONE_DEFINITIONS).forEach((zone) => {
      zone.targets.forEach((target) => names.add(target.flag));
    });
    const flags = {};
    names.forEach((name) => { flags[name] = false; });
    return flags;
  }

  function freshPlayer() {
    return {
      maxHp: 100,
      fioles: 2,
      dashUnlocked: false,
      dashRequested: false,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 0,
      dashZ: -1,
      invulnerable: 0,
      jumpHeight: 0,
      verticalVelocity: 0,
      jumpLatch: false,
      healTimer: 0,
      hidden: false
    };
  }

  function freshBoss() {
    return {
      x: 160,
      z: -2,
      hp: 450,
      maxHp: 450,
      phase: 1,
      state: "dormant",
      timer: 0,
      cooldown: 1.2,
      attackIndex: 0,
      attack: null,
      addsSpawned: false,
      flash: 0,
      deathTimer: 0,
      deathYaw: 0,
      groundSlamPose: 0,
      moving: false
    };
  }

  const state = {
    zone: "village",
    flags: defaultFlags(),
    player: freshPlayer(),
    boss: freshBoss(),
    activeTime: 0,
    bossTime: null,
    bossStartedTime: null,
    bossFightDuration: null,
    riteTime: null,
    deaths: 0,
    checkpoint: { zone: "village", x: 0, z: 38, yaw: 0, id: "entree" },
    valves: [],
    chimes: [],
    pursuit: null,
    inventory: [],
    tutorialResets: 0,
    lanternOn: true,
    seen: [],
    relicLocation: null,
    ritualStep: 0,
    automaticTransitionLocked: false,
    stats: { distance: 0, enemyKills: 0, bossHits: 0, damageTaken: 0, healing: 0, dashes: 0, clues: 0 }
  };

  function flag(name) {
    return Boolean(state.flags[name]);
  }

  function setFlag(name, value = true) {
    if (!name) return;
    state.flags[name] = value;
  }

  function allRequirements(names) {
    return names.every((name) => flag(name));
  }

  function getTargetTransform(target) {
    const data = target.data || {};
    const moved = Number.isFinite(data.movedX) && Number.isFinite(data.movedZ) && flag(data.moveFlag || target.flag);
    const x = moved ? data.movedX : target.x;
    const z = moved ? data.movedZ : target.z;
    const initialAccessX = Number.isFinite(data.accessX) ? data.accessX : target.x;
    const initialAccessZ = Number.isFinite(data.accessZ) ? data.accessZ : target.z;
    const accessX = moved
      ? (Number.isFinite(data.movedAccessX) ? data.movedAccessX : x)
      : initialAccessX;
    const accessZ = moved
      ? (Number.isFinite(data.movedAccessZ) ? data.movedAccessZ : z)
      : initialAccessZ;
    const defaultDoorScale = target.icon === "door" ? 0.5 : 1;
    const doorScale = Number.isFinite(data.doorScale) ? data.doorScale : defaultDoorScale;
    const radius = Number.isFinite(data.interactionRadius) ? data.interactionRadius : target.radius * doorScale;
    return {
      x,
      z,
      yaw: moved && Number.isFinite(data.movedYaw) ? data.movedYaw : target.yaw,
      accessX,
      accessZ,
      aimY: Number.isFinite(data.aimY) ? data.aimY : target.y + target.size / 2,
      radius,
      automatic: Boolean(data.automatic),
      automaticHalfWidth: Number.isFinite(data.automaticHalfWidth) ? Math.max(0, data.automaticHalfWidth) : 0
    };
  }

  function getZoneRects(zone) {
    return (zone.rects || []).map((rect) => {
      if (!rect.targetId) return rect;
      const target = zone.targets.find((candidate) => candidate.id === rect.targetId);
      const data = target ? target.data || {} : {};
      if (!target || !Number.isFinite(data.movedX) || !Number.isFinite(data.movedZ) || !flag(data.moveFlag || target.flag)) return rect;
      return {
        ...rect,
        x: data.movedX,
        z: data.movedZ,
        w: Number.isFinite(data.movedW) ? data.movedW : rect.w,
        d: Number.isFinite(data.movedD) ? data.movedD : rect.d
      };
    });
  }

  function getZoneObstacles(zone) {
    return (zone.obstacles || []).map((obstacle) => {
      if (!obstacle.targetId) return obstacle;
      const target = zone.targets.find((candidate) => candidate.id === obstacle.targetId);
      const data = target ? target.data || {} : {};
      if (!target || !Number.isFinite(data.movedX) || !Number.isFinite(data.movedZ) || !flag(data.moveFlag || target.flag)) return obstacle;
      return {
        ...obstacle,
        x: data.movedX,
        z: data.movedZ,
        r: Number.isFinite(data.movedR) ? data.movedR : obstacle.r
      };
    });
  }

  function isTargetVisible(target) {
    return allRequirements(target.visibleIf) && !target.hiddenIf.some((name) => flag(name));
  }

  function isTargetDone(target) {
    if (target.completeFlag) return flag(target.completeFlag);
    if (target.action === "transition") {
      const completionFlag = transitionCompletionFlags[target.id];
      return completionFlag ? flag(completionFlag) : false;
    }
    if (target.action === "valve") return flag("puzzleSolved") || state.valves.includes(target.valve);
    if (target.action === "chime") return flag("pathChimeSolved") || state.chimes.includes(target.chime);
    if (target.action === "well") return flag("heartCollected") ? flag("riteDone") : flag("wellReflection");
    if (target.action === "heart") return flag("heartCollected");
    if (target.action === "hide") {
      if (target.id === "house1-hide") return flag("house1Hidden");
      return !state.pursuit || flag("millHidden");
    }
    if (target.action === "finish") return flag("endingSeen");
    return flag(target.flag);
  }

  function lockedMessage(target) {
    if (target.action === "hide" && state.pursuit && state.lanternOn) {
      return "La lanterne trahit ta cachette. Éteins-la avec F avant de te cacher.";
    }
    if (target.action === "valve" && state.pursuit) {
      return "Le flux te repère. Éteins la lanterne et cache-toi sous le plancher avant de réessayer.";
    }
    if (target.action === "valve" && flag("puzzleSolved")) {
      return "Le Cœur de cendre est déjà exposé. Entre dans l’arène.";
    }
    if (target.action === "valve" && state.valves.includes(target.valve)) {
      return "Cette vanne est déjà actionnée. Relis la note du meunier et choisis la vanne suivante.";
    }
    if (target.action === "chime" && flag("pathChimeSolved")) {
      return "Les trois éclats ont déjà répondu. La route reste libre.";
    }
    if (target.action === "chime" && state.chimes.includes(target.chime)) {
      return "Cet éclat a déjà répondu. Frappe le suivant dans l’ordre entendu.";
    }
    return target.lockedMessage;
  }

  function isTargetEnabled(target) {
    if (target.action === "well") return true;
    if (target.action === "hide" && state.player.hidden) return true;
    if (target.action === "hide" && state.pursuit && state.lanternOn) return false;
    if (target.action === "valve" && (state.pursuit || flag("puzzleSolved") || state.valves.includes(target.valve))) return false;
    if (target.action === "chime" && (flag("pathChimeSolved") || state.chimes.includes(target.chime))) return false;
    return allRequirements(target.requires);
  }

  function getNearestInteraction(position, view = null, expectedId = null) {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    let nearest = null;
    let nearestDistance = Infinity;
    let nearestPriority = Infinity;
    let nearestAimDot = 1;
    zone.targets.forEach((target) => {
      if (!isTargetVisible(target) || (expectedId !== null && target.id !== expectedId)) return;
      const transform = getTargetTransform(target);
      // Les transitions automatiques conservent leur repère F3, mais ne peuvent
      // pas être déclenchées par E ni masquer une interaction manuelle voisine.
      if (transform.automatic) return;
      const distance = Math.hypot(position.x - transform.accessX, position.z - transform.accessZ);
      if (distance > transform.radius) return;
      let aimDot = 1;
      if (view) {
        const aim = getInteractionAim(position, view.yaw || 0, view.pitch || 0, {
          x: transform.x,
          z: transform.z,
          aimY: transform.aimY
        });
        aimDot = aim.dot;
        if (aimDot < INTERACTION_AIM_COSINE) return;
      }
      // Une cible déjà exploitée ne masque pas une nouvelle interaction. À statut
      // égal, la cible la plus centrée dans le cône gagne, puis la plus proche.
      const priority = state.player.hidden && target.action === "hide" ? 0 : isTargetDone(target) ? 1 : 0;
      const preferred = nearest === null || priority < nearestPriority || (priority === nearestPriority && (
        aimDot > nearestAimDot + 0.000001 ||
        (Math.abs(aimDot - nearestAimDot) <= 0.000001 && distance < nearestDistance)
      ));
      if (preferred) {
        nearest = target;
        nearestDistance = distance;
        nearestPriority = priority;
        nearestAimDot = aimDot;
      }
    });
    if (!nearest) return null;
    const transform = getTargetTransform(nearest);
    return {
      target: nearest,
      id: nearest.id,
      label: nearest.label,
      distance: nearestDistance,
      aimDot: nearestAimDot,
      radius: transform.radius,
      accessX: transform.accessX,
      accessZ: transform.accessZ,
      locked: !isTargetEnabled(nearest),
      done: isTargetDone(nearest)
    };
  }

  function getGuidanceTarget() {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    const f = state.flags;
    const target = (id) => zone.targets.find((candidate) => candidate.id === id) || null;
    const synthetic = (id, label, x, z) => ({ id, label, x, z });

    if (state.player.hidden) {
      const hide = zone.targets.find((candidate) => candidate.action === "hide");
      return hide ? { ...hide, label: "RESSORTIR DE LA CACHETTE" } : null;
    }
    if (state.zone === "village") {
      if (f.riteDone && !f.waxKey) return target("chapel-door");
      if (f.riteDone) return target("exit-path");
      if (f.heartCollected || f.heartDeposited) return target("well");
      return target("mill-door");
    }
    if (state.zone === "house1") return target("house1-exit");
    if (state.zone === "house2") return target("house2-exit");
    if (state.zone === "house3") return target("house3-exit");
    if (state.zone === "chapel") return target("chapel-exit");
    if (state.zone === "millPath") return target("mill-path-exit");
    if (state.zone === "millInterior") {
      if (state.pursuit) {
        const hide = target("mill-hide");
        return hide ? { ...hide, label: state.lanternOn ? "ETEINS LA LANTERNE [F] PUIS CACHE-TOI" : "CACHE-TOI SOUS LE PLANCHER" } : null;
      }
      if (!f.puzzleSolved) {
        const expected = solution[state.valves.length] || solution[0];
        const valve = target(`valve-${expected}`);
        return valve ? { ...valve, label: `${valve.label} · ${state.valves.length + 1}/3` } : null;
      }
      return target("arena-door");
    }
    if (state.zone === "arena") {
      if (!f.bossDefeated) return synthetic("mere-des-cendres", "VAINCRE LA MÈRE DES CENDRES", state.boss.x, state.boss.z);
      if (!f.heartCollected) return target("heart-relic");
      return target("arena-return");
    }
    if (state.zone === "exit") {
      if (!f.holeCrossed) return synthetic("exit-hole", "FRANCHIR LE TROU AVEC PAS DE CENDRE [MAJ]", 200, -6);
      if (!f.flameCrossed) return synthetic("exit-flames", "TRAVERSER LES FLAMMES AVEC PAS DE CENDRE [MAJ]", 200, -11);
      return target("exit-finish");
    }
    return zone.targets.find((candidate) => candidate.required && isTargetVisible(candidate) && !isTargetDone(candidate)) || null;
  }

  function formatTime(seconds) {
    const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : null;
    if (value === null) return "--:--";
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  function getObjective() {
    const f = state.flags;
    if (state.player.hidden) return "RESSORTIR DE LA CACHETTE AVEC E";
    if (state.zone === "village") {
      if (f.riteDone && !f.waxKey) return "RECUPERER LA CLEF DE CIRE AVANT DE QUITTER VALMIRE";
      if (f.riteDone) return "REJOINDRE LE CHEMIN DE SORTIE ET TESTER PAS DE CENDRE";
      if (f.heartDeposited) return "ACCOMPLIR LE RITE DU PUITS";
      if (f.heartCollected) return "RAPPORTER LE CŒUR DE CENDRE AU PUITS";
      if (f.bossDefeated) return "RÉCUPÉRER LE CŒUR DE CENDRE DANS LE MOULIN";
      return "REJOINDRE LE MOULIN · EXPLORATION DU VILLAGE FACULTATIVE";
    }
    if (["house1", "house2", "house3", "chapel"].includes(state.zone)) {
      return "EXPLORATION FACULTATIVE · SORTIE TOUJOURS OUVERTE";
    }
    if (state.zone === "millPath") {
      return "SUIVRE LE CHEMIN JUSQU’À SA FIN · LA TRANSITION EST AUTOMATIQUE";
    }
    if (state.zone === "millExterior") {
      if (!f.millBarricade1 || !f.millBarricade2) return "DÉPLACER LES DEUX BARRICADES · AUTRES LECTURES FACULTATIVES";
      return "ENTRER DANS LE MOULIN · LES KILLS NE SONT PAS REQUIS";
    }
    if (state.zone === "millInterior") {
      if (state.pursuit) return "ETEINS TA LANTERNE [F] ET CACHE-TOI SOUS LE PLANCHER";
      if (!f.puzzleSolved) return "VANNES DU REGISTRE : 1 ŒIL → 2 MAIN → 3 CŒUR · AUCUN KILL REQUIS";
      return "ENTRER DANS L’ARÈNE DE LA MÈRE DES CENDRES";
    }
    if (state.zone === "arena") {
      if (!f.bossDefeated) return "VAINCRE LA MÈRE DES CENDRES · FRAPPE LE CŒUR PENDANT LES RÉCUPÉRATIONS";
      if (!f.heartCollected) return "RÉCUPÉRER LE CŒUR DE CENDRE";
      return "RAPPORTER LE CŒUR AU PUITS DE VALMIRE";
    }
    if (state.zone === "exit") {
      if (!f.holeCrossed) return "FRANCHIR LE TROU DE 5 MÈTRES AVEC PAS DE CENDRE [MAJ]";
      if (!f.flameCrossed) return "TRAVERSER LA LIGNE DE FLAMMES AVEC PAS DE CENDRE [MAJ]";
      return "QUITTER VALMIRE";
    }
    return "REJOINDRE LE MOULIN · EXPLORATION FACULTATIVE";
  }

  function getProgress() {
    const required = MISSION1_REQUIRED_FLAGS.filter((name) => flag(name)).length;
    const optional = MISSION1_OPTIONAL_FLAGS.filter((name) => flag(name)).length;
    return { required, requiredTotal: MISSION1_REQUIRED_FLAGS.length, optional, optionalTotal: MISSION1_OPTIONAL_FLAGS.length };
  }

  function getStats() {
    return {
      zone: state.zone,
      activeTime: state.activeTime,
      activeTimeLabel: formatTime(state.activeTime),
      bossTime: state.bossTime,
      bossTimeLabel: formatTime(state.bossTime),
      bossStartedTime: state.bossStartedTime,
      bossFightDuration: state.bossFightDuration,
      bossFightDurationLabel: formatTime(state.bossFightDuration),
      riteTime: state.riteTime,
      riteTimeLabel: formatTime(state.riteTime),
      deaths: state.deaths,
      progress: getProgress(),
      stats: { ...state.stats },
      relicLocation: state.relicLocation,
      ritualStep: state.ritualStep
    };
  }

  // ---------- Géométrie et présentations ----------

  function drawIcon(context, name, ox, oy) {
    const light = "#d2d0d0";
    const mid = "#90827e";
    const dark = "#302822";
    const black = "#000000";
    if (name === "door" || name === "exit") {
      px(context, mid, ox + 7, oy + 3, 18, 26);
      px(context, black, ox + 10, oy + 6, 12, 23);
      px(context, light, ox + 19, oy + 17, 2, 2);
      if (name === "exit") pixelLine(context, light, ox + 2, oy + 16, ox + 28, oy + 16, 2);
    } else if (name === "letter" || name === "registry") {
      px(context, light, ox + 4, oy + 7, 24, 19);
      px(context, dark, ox + 7, oy + 11, 18, 2);
      px(context, dark, ox + 7, oy + 16, 18, 2);
      px(context, dark, ox + 7, oy + 21, 12, 2);
      if (name === "registry") px(context, mid, ox + 2, oy + 5, 3, 23);
    } else if (name === "eye") {
      pixelLine(context, light, ox + 3, oy + 16, ox + 16, oy + 7, 2);
      pixelLine(context, light, ox + 16, oy + 7, ox + 29, oy + 16, 2);
      pixelLine(context, light, ox + 3, oy + 16, ox + 16, oy + 25, 2);
      pixelLine(context, light, ox + 16, oy + 25, ox + 29, oy + 16, 2);
      pixelCircle(context, mid, ox + 16, oy + 16, 4);
      px(context, black, ox + 15, oy + 15, 3, 3);
    } else if (name === "hand") {
      px(context, light, ox + 11, oy + 12, 12, 15);
      for (let index = 0; index < 4; index += 1) px(context, light, ox + 7 + index * 5, oy + 4 + (index % 2) * 2, 3, 13);
      pixelLine(context, light, ox + 11, oy + 18, ox + 4, oy + 12, 3);
    } else if (name === "heart" || name === "boss") {
      pixelCircle(context, light, ox + 11, oy + 12, 7);
      pixelCircle(context, light, ox + 21, oy + 12, 7);
      px(context, light, ox + 5, oy + 12, 22, 8);
      pixelLine(context, light, ox + 6, oy + 18, ox + 16, oy + 28, 4);
      pixelLine(context, light, ox + 26, oy + 18, ox + 16, oy + 28, 4);
      px(context, black, ox + 14, oy + 12, 4, 8);
    } else if (name === "well") {
      px(context, mid, ox + 4, oy + 15, 24, 12);
      px(context, black, ox + 8, oy + 17, 16, 7);
      pixelLine(context, light, ox + 6, oy + 14, ox + 6, oy + 4, 2);
      pixelLine(context, light, ox + 26, oy + 14, ox + 26, oy + 4, 2);
      pixelLine(context, light, ox + 4, oy + 4, ox + 28, oy + 4, 2);
    } else if (name === "fresco") {
      px(context, mid, ox + 3, oy + 3, 26, 26);
      pixelCircle(context, light, ox + 11, oy + 11, 4);
      pixelCircle(context, black, ox + 22, oy + 11, 4);
      pixelLine(context, light, ox + 11, oy + 15, ox + 11, oy + 25, 3);
      pixelLine(context, black, ox + 22, oy + 15, ox + 22, oy + 25, 3);
      pixelLine(context, light, ox + 5, oy + 6, ox + 15, oy + 2, 2);
    } else if (name === "hatch") {
      px(context, mid, ox + 3, oy + 8, 26, 18);
      for (let index = 0; index < 4; index += 1) px(context, black, ox + 6 + index * 6, oy + 10, 2, 14);
      pixelCircle(context, light, ox + 16, oy + 17, 2);
    } else if (name === "lamp" || name === "fire" || name === "flame") {
      px(context, mid, ox + 10, oy + 12, 13, 15);
      px(context, light, ox + 13, oy + 14, 7, 10);
      pixelLine(context, light, ox + 9, oy + 12, ox + 16, oy + 3, 2);
      pixelLine(context, light, ox + 16, oy + 3, ox + 23, oy + 12, 2);
      if (name !== "lamp") pixelLine(context, light, ox + 16, oy + 4, ox + 16, oy + 28, 2);
    } else if (name === "barricade") {
      pixelLine(context, light, ox + 4, oy + 6, ox + 28, oy + 26, 4);
      pixelLine(context, light, ox + 28, oy + 6, ox + 4, oy + 26, 4);
      px(context, mid, ox + 2, oy + 14, 28, 4);
    } else {
      pixelCircle(context, light, ox + 16, oy + 16, 10);
      px(context, black, ox + 13, oy + 11, 6, 6);
      pixelLine(context, mid, ox + 8, oy + 24, ox + 24, oy + 8, 2);
    }
  }

  const iconAtlas = pixelTexture("mission1-icons", 128, 128, (context) => {
    iconNames.forEach((name, index) => {
      drawIcon(context, name, (index % 4) * 32, Math.floor(index / 4) * 32);
    });
  });

  function getIconTexture(name) {
    const index = Math.max(0, iconNames.indexOf(name));
    const texture = iconAtlas.clone();
    texture.repeat.set(0.25, 0.25);
    texture.offset.set((index % 4) * 0.25, 1 - (Math.floor(index / 4) + 1) * 0.25);
    texture.needsUpdate = true;
    return texture;
  }

  function createEmptyTargetModel(zone, target, presentation) {
    const group = new THREE.Group();
    group.name = `mission1-target-${target.id}`;
    group.position.set(target.x, 0, target.z);
    group.userData.presentation = presentation;
    group.userData.targetId = target.id;
    group.userData.procedural3D = false;
    return group;
  }

  function createDigitizedRelicTargetModel(zone, target) {
    const presentation = "digitizedRelic";
    const group = createEmptyTargetModel(zone, target, presentation);
    const baseY = Number.isFinite(target.y) ? target.y : 0.08;
    const height = Number.isFinite(target.size) ? target.size : 0.8;
    const width = height * 17 / 27;
    const centerY = baseY + height / 2;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: mission1HeartRelicPixelTexture(), color: "#ffffff", transparent: true,
      alphaTest: 0.12, depthWrite: false, toneMapped: false
    }));
    sprite.name = `mission1-target-${target.id}-sprite`;
    sprite.scale.set(width, height, 1);
    sprite.position.set(0, centerY, 0);
    sprite.renderOrder = 3;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getGlowTexture(), color: "#f07d28", transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    }));
    halo.name = `mission1-target-${target.id}-halo`;
    halo.scale.set(0.92, 0.92, 1);
    halo.position.set(0, centerY, -0.02);
    halo.renderOrder = 2;
    group.add(halo);
    group.add(sprite);
    group.userData.relicSprite = sprite;
    group.userData.relicHalo = halo;
    group.userData.relicBaseY = baseY;
    group.userData.digitizedRelic = true;
    return group;
  }

  function createLegacyIconTargetModel(zone, target) {
    const presentation = "legacyIcon";
    const material = new THREE.MeshBasicMaterial({
      map: getIconTexture(target.icon),
      color: target.optional ? "#90827e" : "#d2d0d0",
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
      depthWrite: true,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.scale.set(target.size, target.size, 1);
    mesh.position.set(target.x, target.y + target.size / 2, target.z);
    mesh.name = `mission1-target-${target.id}`;
    mesh.userData.presentation = presentation;
    mesh.userData.targetId = target.id;
    mesh.userData.procedural3D = false;
    mesh.userData.legacyIcon = true;
    return mesh;
  }

  function createR2CrossedTargetModel(zone, target, texture, presentation, width, height, tints = ["#9298a6", "#737b88"], planeCount = 2) {
    const group = createEmptyTargetModel(zone, target, presentation);
    group.userData.r2Pattern = true;
    // Le yaw est porté une seule fois par le groupe. Les plans croisés restent
    // locaux, ce qui permet aux barricades de tourner sans double rotation.
    group.rotation.y = target.yaw;
    for (let plane = 0; plane < planeCount; plane += 1) {
      createBillboard(group, [], {
        texture,
        position: [0, 0, 0],
        width,
        height,
        tint: tints[plane],
        yaw: plane * Math.PI / 2,
        parent: group,
        name: `${group.name}-plane-${plane}`
      });
    }
    group.scale.setScalar(target.size);
    return group;
  }

  function createR2GroundTargetModel(zone, target, texture, presentation, width, height) {
    const group = createEmptyTargetModel(zone, target, presentation);
    group.userData.r2Pattern = true;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      color: "#d2d0d0",
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.name = `${group.name}-ground`;
    mesh.rotation.set(-Math.PI / 2, 0, target.yaw);
    mesh.position.y = 0.035;
    mesh.scale.set(width, height, 1);
    mesh.renderOrder = 2;
    group.add(mesh);
    group.scale.setScalar(target.size);
    return group;
  }

  function addR2ZoneProp(group, zone, kind, x, z, options = {}) {
    const definitions = {
      brokenCart: { texture: getBrokenCartTexture(), width: 2.5, height: 1.2, planes: 2 },
      barrel: { texture: getBarrelTexture(), width: 0.85, height: 1.25, planes: 2 },
      brokenBarrel: { texture: getBrokenBarrelTexture(), width: 0.85, height: 1.25, planes: 2 },
      fence: { texture: getPalisadeTexture(true), width: 3, height: 1.4, planes: 1 },
      brokenFence: { texture: getBrokenFenceTexture(), width: 3, height: 1.2, planes: 1 }
    };
    const definition = definitions[kind];
    if (!definition) return null;
    const target = {
      id: `${zone.id}-${kind}-${options.index || 0}`,
      x,
      z,
      yaw: options.yaw || 0,
      size: options.scale || 1
    };
    const model = createEmptyTargetModel(zone, target, `r2:${kind}`);
    model.name = options.name || `mission1-${zone.id}-${kind}-${options.index || 0}`;
    model.userData.kind = kind;
    model.userData.targetId = "";
    model.userData.procedural3D = false;
    model.userData.r2Pattern = true;
    for (let plane = 0; plane < definition.planes; plane += 1) {
      createBillboard(model, [], {
        texture: definition.texture,
        position: [0, 0, 0],
        width: options.width || definition.width,
        height: options.height || definition.height,
        tint: plane === 0 ? "#9298a6" : "#737b88",
        yaw: target.yaw + plane * Math.PI / 2,
        parent: model,
        name: `${model.name}-plane-${plane}`
      });
    }
    model.scale.setScalar(target.size);
    group.add(model);
    return model;
  }

  function createR2HousePatternModel(zone, target, data, presentation) {
    // Reproduit HOUSE_SPRITES dans standalone-app-prefix.js : mêmes textures,
    // mêmes proportions, mêmes teintes et même toit, sans nouveau modèle 3D.
    const group = createEmptyTargetModel(zone, target, presentation);
    group.userData.r2Pattern = true;
    const metrics = getHouseMetrics({ ...data, x: target.x });
    const roofMetrics = getHouseRoofMetrics(data);
    const depth = metrics.depth;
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
      : roofMetrics ? getHouseWallSideTexture(data.variant) : getHouseSideTexture(data.variant);
    const tint = data.ruined ? "#737983" : data.variant === 4 ? "#777f91" : data.variant === 3 ? "#c2c5cd" : "#a2a5b0";
    group.rotation.y = target.yaw;
    createBillboard(group, [], { texture, position: [0, 0, depth / 2], width: data.w, height, tint, parent: group, name: `${group.name}-front` });
    createBillboard(group, [], { texture: roofMetrics ? texture : sideTexture, position: [0, 0, -depth / 2], width: data.w, height, tint: data.ruined ? "#555d67" : "#737983", yaw: Math.PI, parent: group, name: `${group.name}-back` });
    createBillboard(group, [], { texture: sideTexture, position: [-data.w / 2, 0, 0], width: depth, height: wallHeight, tint: data.ruined ? "#4b535d" : "#686f7a", yaw: -Math.PI / 2, parent: group, name: `${group.name}-left` });
    createBillboard(group, [], { texture: sideTexture, position: [data.w / 2, 0, 0], width: depth, height: wallHeight, tint: data.ruined ? "#626a74" : "#7b818b", yaw: Math.PI / 2, parent: group, name: `${group.name}-right` });
    if (roofMetrics) {
      ["left", "right"].forEach((side) => {
        createHouseRoofMesh(group, {
          name: `${group.name}-roof-${side}`,
          width: data.w,
          depth,
          eaveY: wallHeight,
          ridgeY: ridgeHeight,
          overhangX: roofMetrics.overhangX,
          overhangZ: roofMetrics.overhangZ,
          texture: getRoofTexture(data.variant),
          tint: side === "left" ? "#8b929e" : "#a2a5b0",
          side
        });
      });
    }
    group.scale.setScalar(target.size);
    return group;
  }

  function addZoneStructure(group, zone, structure, index) {
    if (structure.kind === "r2House") {
      const target = {
        id: `${zone.id}-structure-${index}`,
        x: structure.x,
        z: structure.z,
        yaw: structure.yaw || 0,
        size: Number.isFinite(structure.scale) ? structure.scale : 1
      };
      const mesh = createR2HousePatternModel(zone, target, {
        w: structure.w,
        h: structure.h,
        variant: structure.variant,
        ruined: Boolean(structure.ruined)
      }, `r2:house:${structure.variant}`);
      const previousName = mesh.name;
      mesh.name = structure.name || `mission1-${zone.id}-structure-${index}`;
      mesh.children.forEach((child) => {
        if (child.name.startsWith(previousName)) child.name = mesh.name + child.name.slice(previousName.length);
      });
      group.add(mesh);
      return mesh;
    }
    if (structure.kind === "r2Prop") {
      return addR2ZoneProp(group, zone, structure.prop, structure.x, structure.z, {
        index,
        name: structure.name || `mission1-${zone.id}-${structure.prop}-${index}`,
        width: structure.width,
        height: structure.height,
        yaw: structure.yaw || 0,
        scale: structure.scale
      });
    }
    return null;
  }

  function createWaxKeyTargetModel(zone, target) {
    const group = createEmptyTargetModel(zone, target, "procedural");
    const metal = "#d2d0d0";
    const dark = "#302822";
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.045, 4, 8),
      new THREE.MeshLambertMaterial({ color: metal })
    );
    bow.name = "mission1-wax-key-bow";
    bow.rotation.x = Math.PI / 2;
    bow.position.set(-0.28, 0.10, 0);
    group.add(bow);
    proceduralBox(group, "mission1-wax-key-shaft", [0.55, 0.07, 0.07], [0.05, 0.10, 0], metal);
    proceduralBox(group, "mission1-wax-key-tooth-1", [0.07, 0.07, 0.18], [0.25, 0.10, 0.07], metal);
    proceduralBox(group, "mission1-wax-key-tooth-2", [0.07, 0.07, 0.13], [0.10, 0.10, 0.05], metal);
    proceduralBox(group, "mission1-wax-key-monastery-left", [0.035, 0.035, 0.16], [-0.32, 0.15, 0], dark);
    proceduralBox(group, "mission1-wax-key-monastery-right", [0.035, 0.035, 0.16], [-0.24, 0.15, 0], dark);
    proceduralBox(group, "mission1-wax-key-monastery-top", [0.11, 0.035, 0.035], [-0.28, 0.15, -0.07], dark);
    group.position.set(target.x, 0, target.z);
    group.userData.procedural3D = true;
    group.userData.temporaryProcedural = true;
    group.userData.waxKey = true;
    return group;
  }

  function createProceduralTargetModel(zone, target, presentation) {
    if (target.icon === "wax-key") return createWaxKeyTargetModel(zone, target);
    const furnishedInterior = ["house1", "house2", "house3", "chapel"].includes(zone.id);
    const kind = presentation === "signpost" || presentation === "fullDoor" ? "door" : presentation === "pew" ? "pew" : target.icon;
    const mesh = createProceduralObjectModel(kind, {
      name: `mission1-target-${target.id}`,
      target,
      scale: target.modelScale,
      yaw: target.yaw,
      interior: furnishedInterior,
      texturedValve: ["valve-eye", "valve-hand", "valve-heart"].includes(target.id),
      staticDoor: target.staticDoor,
      overturned: target.overturned,
      forceFullDoor: presentation === "fullDoor",
      forceSignpost: presentation === "signpost"
    });
    mesh.position.set(target.x, 0, target.z);
    mesh.userData.presentation = presentation;
    mesh.userData.targetId = target.id;
    mesh.userData.procedural3D = true;
    return mesh;
  }

  function createTargetModel(zone, target) {
    const furnishedInterior = ["house1", "house2", "house3", "chapel"].includes(zone.id);
    const proceduralAllowed = furnishedInterior || ["millInterior", "arena"].includes(zone.id);
    const requested = target.hideIcon ? "existingFacade" : target.presentation;
    // Les extérieurs utilisent leurs assets R2 ou une façade existante. Seuls
    // les intérieurs aménagés et les deux salles techniques du moulin recoivent
    // les supports procéduraux nécessaires à des interactions physiques.
    const presentation = requested === "procedural" && !proceduralAllowed ? "legacyIcon" : requested;
    if (presentation === "existingFacade" || presentation === "existingR2") {
      return { mesh: createEmptyTargetModel(zone, target, presentation), presentation };
    }
    if (presentation === "digitizedRelic") {
      return { mesh: createDigitizedRelicTargetModel(zone, target), presentation };
    }
    if (presentation === "legacyIcon") {
      return { mesh: createLegacyIconTargetModel(zone, target), presentation };
    }
    if (presentation === "r2Cart") {
      return { mesh: createR2CrossedTargetModel(zone, target, getBrokenCartTexture(), presentation, 2.5, 1.2), presentation };
    }
    if (presentation === "r2Corpse") {
      return { mesh: createR2GroundTargetModel(zone, target, getCorpseTexture(1), presentation, 2.0, 1.0), presentation };
    }
    if (presentation === "r2Bell") {
      return { mesh: createR2CrossedTargetModel(zone, target, getBellTexture(), presentation, 0.85, 1.0), presentation };
    }
    if (presentation === "r2Barrel") {
      return { mesh: createR2CrossedTargetModel(zone, target, getBarrelTexture(), presentation, 0.85, 1.25), presentation };
    }
    if (presentation === "r2Barricade") {
      return { mesh: createR2CrossedTargetModel(zone, target, getBrokenFenceTexture(), presentation, 5.8, 1.45, ["#9298a6", "#737b88"], 1), presentation };
    }
    if (presentation === "r2CollapsedHouse") {
      const mesh = createR2HousePatternModel(zone, target, { w: 5.8, h: 5.5, variant: 0, ruined: true }, presentation);
      return { mesh, presentation };
    }
    if (presentation === "r2Refuge") {
      const mesh = createR2HousePatternModel(zone, target, { w: 4.8, h: 3.84, variant: 1 }, presentation);
      return { mesh, presentation };
    }
    const mesh = createProceduralTargetModel(zone, target, presentation);
    return { mesh, presentation };
  }

  function addVillageRoadSegment(group, name, width, length, x, z, rotationZ) {
    const texture = getRoadTexture().clone();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, Math.max(1, length / 8));
    texture.needsUpdate = true;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), makeLambert("#777d8c", texture));
    mesh.name = name;
    mesh.rotation.set(-Math.PI / 2, 0, rotationZ);
    mesh.position.set(x, -0.02, z);
    group.add(mesh);
    return mesh;
  }

  function buildVillageMillPath(group) {
    addVillageRoadSegment(group, "village-mill-path", 3.6, 7, 2.5, -27, -Math.PI / 2);
    // Les deux anciens plans se recouvraient sur 6,12 m² à y=-0,02. Le second
    // s'arrête maintenant sur l'arête du premier. La jointure récupère la bande
    // x=[6 ; 6,2] que le premier ne couvre pas : union identique, aucun chevauchement.
    addVillageRoadSegment(group, "village-mill-path-onward", 3.6, 22.2, 4.4, -39.9, 0);
    addVillageRoadSegment(group, "village-mill-path-joint", 0.2, 1.8, 6.1, -27.9, 0);
  }

  function makeLambert(color, map = null, interior = false) {
    return new THREE.MeshLambertMaterial({
      color: interior ? proceduralLinearColor(color) : color,
      map,
      emissive: interior ? proceduralLinearColor(color) : "#11141d",
      emissiveIntensity: interior ? 0.10 : 0.25,
      toneMapped: false
    });
  }

  function addBox(group, rect, height, color = "#454c52", y = null, interior = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(rect.w, height, rect.d), makeLambert(color, getHouseSideTexture(1), interior));
    mesh.position.set(rect.x, y === null ? height / 2 : y, rect.z);
    group.add(mesh);
    return mesh;
  }

  function addZoneModel(group, zone, kind, x, z, options = {}) {
    const model = createProceduralObjectModel(kind, {
      name: options.name || `mission1-${zone.id}-${kind}-${options.index || 0}`,
      id: options.id || "",
      index: options.index || 0,
      width: options.width,
      depth: options.depth,
      height: options.height,
      yaw: options.yaw || 0,
      scale: options.scale,
      color: options.color,
      overturned: options.overturned,
      broken: options.broken,
      interior: ["house1", "house2", "house3", "chapel"].includes(zone.id)
    });
    model.position.set(x, options.y || 0, z);
    group.add(model);
    return model;
  }

  function buildInteriorDetails(zone, group) {
    const [cx, cz] = zone.center;
    const chapel = zone.id === "chapel";
    addZoneModel(group, zone, "rug", cx, cz + (chapel ? -1 : 4), {
      name: `mission1-${zone.id}-rug`,
      width: chapel ? 2.6 : 3.2,
      depth: chapel ? 24 : 4.2,
      color: chapel ? "#4b5848" : "#58483a"
    });
    const wallX = zone.width / 2 - 0.30;
    [-1, 1].forEach((side) => {
      const x = cx + side * wallX;
      proceduralBox(group, `interior-wall-rail-${zone.id}-${side}`, [0.16, 0.18, zone.depth - 1.6], [x, 2.85, cz], "#302822");
      [-zone.depth / 4, zone.depth / 4].forEach((offset, index) => {
        const z = cz + offset;
        proceduralBox(group, `interior-wall-post-${zone.id}-${side}-${index}`, [0.16, 2.85, 0.16], [x, 1.43, z], "#302822");
        proceduralBox(group, `interior-candle-bracket-${zone.id}-${side}-${index}`, [0.34, 0.10, 0.34], [x - side * 0.20, 2.05, z], "#646b6a");
        proceduralCylinder(group, `interior-wall-candle-${zone.id}-${side}-${index}`, 0.055, 0.065, 0.30, 7, [x - side * 0.20, 2.25, z], "#d2d0d0");
        proceduralCone(group, `interior-wall-flame-${zone.id}-${side}-${index}`, 0.07, 0.20, 7, [x - side * 0.20, 2.50, z], "#ffb34d", [0, 0, 0], true);
      });
    });
    [-zone.depth / 4, zone.depth / 4].forEach((offset, index) => {
      proceduralBox(group, `interior-ceiling-beam-${zone.id}-${index}`, [zone.width - 1.0, 0.18, 0.18], [cx, 3.88, cz + offset], "#302822");
    });
  }

  function buildGenericZone(zone, group) {
    const [cx, cz] = zone.center;
    const outdoorPath = zone.id === "millPath";
    const furnishedInterior = ["house1", "house2", "house3", "chapel"].includes(zone.id);
    const interiorHeight = Number.isFinite(zone.interiorHeight) ? zone.interiorHeight : 4.2;
    group.userData.interior = furnishedInterior;
    const floorTexture = getGroundTexture().clone();
    floorTexture.wrapS = THREE.RepeatWrapping;
    floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(Math.max(1, zone.width / 5), Math.max(1, zone.depth / 5));
    floorTexture.needsUpdate = true;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(zone.width, zone.depth), makeLambert("#777d8c", floorTexture, furnishedInterior));
    floor.name = `mission1-${zone.id}-floor`;
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, -0.06, cz);
    group.add(floor);

    if (!zone.outdoor) {
      const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(zone.width, zone.depth), new THREE.MeshBasicMaterial({ color: furnishedInterior ? proceduralLinearColor("#11141b") : "#11141b", side: THREE.DoubleSide, toneMapped: false }));
      ceiling.name = `mission1-${zone.id}-ceiling`;
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(cx, interiorHeight, cz);
      group.add(ceiling);
    }

    const wallColor = zone.id === "chapel" ? "#4b5848" : "#454c52";
    const wallHeight = zone.outdoor ? 1.4 : interiorHeight;
    if (!outdoorPath && !(zone.walkableRects || []).length) {
      const wallRects = [
        { x: cx, z: cz - zone.depth / 2, w: zone.width + 1, d: 0.5 },
        { x: cx, z: cz + zone.depth / 2, w: zone.width + 1, d: 0.5 },
        { x: cx - zone.width / 2, z: cz, w: 0.5, d: zone.depth },
        { x: cx + zone.width / 2, z: cz, w: 0.5, d: zone.depth }
      ];
      wallRects.forEach((rect, index) => {
        const wall = addBox(group, rect, wallHeight, wallColor, null, furnishedInterior);
        wall.name = `mission1-${zone.id}-wall-${index}`;
      });
    }
    (zone.rects || []).forEach((rect, index) => {
      if (rect.visual === false || rect.targetId) return;
      if (rect.kind) {
        addZoneModel(group, zone, rect.kind, rect.x, rect.z, {
          index,
          width: rect.kind === "pew" ? 4.6 : Math.max(0.5, rect.w - 0.4),
          depth: rect.d,
          height: rect.height,
          yaw: rect.yaw || 0,
          scale: rect.scale,
          color: rect.color,
          overturned: rect.overturned,
          broken: rect.broken
        });
        return;
      }
      addBox(group, rect, zone.outdoor ? 1.6 : 2.5, wallColor, null, furnishedInterior);
    });

    (zone.structures || []).forEach((structure, index) => addZoneStructure(group, zone, structure, index));

    (zone.obstacles || []).forEach((obstacle, index) => {
      const pillar = zone.id === "arena" || zone.id === "millInterior";
      if (obstacle.targetId) return;
      if (obstacle.kind && !pillar) {
        const modelOptions = {
          index,
          name: `mission1-${zone.id}-${obstacle.kind}-${index}`,
          width: obstacle.width,
          depth: obstacle.depth,
          height: obstacle.height,
          yaw: obstacle.yaw || 0,
          scale: obstacle.scale,
          color: obstacle.color,
          overturned: obstacle.overturned,
          broken: obstacle.broken
        };
        const r2Model = zone.id === "millPath" ? addR2ZoneProp(group, zone, obstacle.kind, obstacle.x, obstacle.z, modelOptions) : null;
        if (r2Model) return;
        addZoneModel(group, zone, obstacle.kind, obstacle.x, obstacle.z, modelOptions);
        return;
      }
      const geometry = pillar
        ? new THREE.CylinderGeometry(obstacle.r * 0.88, obstacle.r, interiorHeight, 8)
        : new THREE.BoxGeometry(obstacle.r * 1.7, 1.25, obstacle.r * 1.7);
      const mesh = new THREE.Mesh(geometry, makeLambert(pillar ? "#646b6a" : "#58483a", getHouseSideTexture(index % 3), furnishedInterior));
      mesh.position.set(obstacle.x, pillar ? interiorHeight / 2 : 0.625, obstacle.z);
      mesh.name = `mission1-${zone.id}-obstacle-${index}`;
      mesh.userData.role = pillar ? "pillar" : "obstacle";
      group.add(mesh);
    });

    if (["house1", "house2", "house3", "chapel"].includes(zone.id)) buildInteriorDetails(zone, group);

    if (outdoorPath) {
      const outerGroundTexture = getGroundTexture().clone();
      outerGroundTexture.wrapS = THREE.RepeatWrapping;
      outerGroundTexture.wrapT = THREE.RepeatWrapping;
      outerGroundTexture.repeat.set(72, 120);
      outerGroundTexture.needsUpdate = true;
      const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(360, 600), makeLambert("#777d8c", outerGroundTexture));
      outerGround.name = "mission1-mill-outer-ground";
      outerGround.rotation.x = -Math.PI / 2;
      outerGround.position.set(cx, -0.09, cz);
      group.add(outerGround);

      const roadTexture = getRoadTexture().clone();
      roadTexture.wrapS = THREE.RepeatWrapping;
      roadTexture.wrapT = THREE.RepeatWrapping;
      roadTexture.repeat.set(1, Math.max(1, zone.depth / 8));
      roadTexture.needsUpdate = true;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(7.4, zone.depth), makeLambert("#777d8c", roadTexture));
      road.name = "mission1-mill-road";
      road.userData.logicalLength = zone.depth;
      road.rotation.x = -Math.PI / 2;
      road.position.set(cx, -0.025, cz);
      group.add(road);

      const treeLanes = [16, 10, 4, 64, 70, 76];
      let treeIndex = 0;
      for (let row = 0; row < 34; row += 1) {
        const z = 270 - row * 18;
        treeLanes.forEach((x, lane) => {
          const treeTarget = {
            id: `mill-outer-tree-${treeIndex}`,
            x,
            z,
            yaw: (treeIndex * 0.37) % (Math.PI / 2),
            size: 0.90 + (treeIndex % 4) * 0.08
          };
          const tree = createR2CrossedTargetModel(
            zone,
            treeTarget,
            getTreeTexture(),
            "r2Tree",
            2.6 + (treeIndex % 3) * 0.35,
            5.2 + (treeIndex % 4) * 0.45,
            lane % 2 ? ["#626b7d", "#707684"] : ["#8a8d99", "#707684"]
          );
          tree.name = `mission1-mill-outer-tree-${treeIndex}`;
          tree.children.forEach((child, plane) => { child.name = `${tree.name}-plane-${plane}`; });
          group.add(tree);
          treeIndex += 1;
        });
      }

      for (let index = 0; index < 4; index += 1) {
        const light = new THREE.PointLight("#8294b8", 0.62, 95, 2);
        light.position.set(cx, 5.5, cz - zone.depth / 2 + 40 + index * 70);
        group.add(light);
      }
    } else {
      const light = new THREE.PointLight("#8294b8", 0.72, Math.max(zone.width, zone.depth) * 1.4, 2);
      light.position.set(cx, 3.6, cz);
      group.add(light);
    }

    (zone.hazards || []).forEach((hazard) => {
      if (hazard.type === "blackPool") {
        const material = new THREE.MeshBasicMaterial({ map: getPuddleTexture(), transparent: true, alphaTest: 0.08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(hazard.x, 0.025, hazard.z);
        group.add(mesh);
      } else if (hazard.type === "hole") {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(hazard.width, hazard.depth), new THREE.MeshBasicMaterial({ color: "#000000", side: THREE.DoubleSide, toneMapped: false }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(hazard.x, 0.035, hazard.z);
        mesh.name = "mission1-exit-hole-5m";
        group.add(mesh);
      } else if (hazard.type === "flames") {
        for (let index = 0; index < 10; index += 1) {
          const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), color: "#f07d28", transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
          sprite.position.set(hazard.x - hazard.width / 2 + 0.5 + index, 0.65, hazard.z);
          sprite.scale.set(1.1, 1.8, 1);
          sprite.name = `mission1-exit-flame-${index}`;
          group.add(sprite);
        }
      }
    });
  }

  Object.values(MISSION1_ZONE_DEFINITIONS).forEach((zone) => {
    const group = new THREE.Group();
    group.name = `mission1-zone-${zone.id}`;
    root.add(group);
    zoneGroups[zone.id] = group;
    if (!zone.existingEnvironment) buildGenericZone(zone, group);
    if (zone.id === "village") buildVillageMillPath(group);

    zone.targets.forEach((target) => {
      const built = createTargetModel(zone, target);
      const mesh = built.mesh;
      group.add(mesh);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(target.size * 0.52, target.size * 0.60, 24),
        new THREE.MeshBasicMaterial({ color: "#90827e", transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(target.x, 0.045, target.z);
      ring.visible = false;
      group.add(ring);
      targetViews.set(target.id, { target, zone: zone.id, mesh, ring, presentation: built.presentation, legacyIcon: built.presentation === "legacyIcon" });
    });
  });

  const pursuitView = new THREE.Group();
  pursuitView.name = "mission1-sang-noir-pursuit";
  pursuitView.visible = false;
  for (let index = 0; index < 3; index += 1) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5 + index * 0.35, 1.1 + index * 0.25),
      new THREE.MeshBasicMaterial({ map: getPuddleTexture(), color: "#000000", transparent: true, opacity: 0.88, alphaTest: 0.08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    );
    mesh.name = "mission1-sang-noir-pursuit-flow-" + index;
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = index * Math.PI / 3;
    mesh.position.y = 0.035 + index * 0.012;
    pursuitView.add(mesh);
  }
  zoneGroups.millInterior.add(pursuitView);

  // ---------- Rôdeurs : cinq rencontres principales et deux invocations ----------

  const enemyDefinitions = [];
  Object.values(MISSION1_ZONE_DEFINITIONS).forEach((zone) => {
    zone.enemies.forEach((definition) => enemyDefinitions.push(definition));
  });
  enemyDefinitions.push(
    m1Enemy("boss-add-1", "arena", 155, -1, { hp: 25, damage: 8, speed: 1.2, summoned: true, phase: 5 }),
    m1Enemy("boss-add-2", "arena", 165, -1, { hp: 25, damage: 8, speed: 1.2, summoned: true, phase: 6 })
  );

  // Les 60 rasters RLE sont décodés une seule fois et partagés par les sept acteurs.
  // views conserve l'API R2 ; bloodViews indexe les quatre stages par orientation.
  const bloodViews = {};
  ["front", "back", "side"].forEach((view) => {
    bloodViews[view] = { walk: [], attack: [] };
    for (let stage = 0; stage <= 3; stage += 1) {
      bloodViews[view].walk.push(getRodeurTextures(view, false, stage));
      bloodViews[view].attack.push(getRodeurTextures(view, true, stage));
    }
  });

  function createEnemyView(definition) {
    const views = {
      front: { walk: bloodViews.front.walk[0], attack: bloodViews.front.attack[0] },
      back: { walk: bloodViews.back.walk[0], attack: bloodViews.back.attack[0] },
      side: { walk: bloodViews.side.walk[0], attack: bloodViews.side.attack[0] }
    };
    const registry = [];
    const mesh = createBillboard(scene, registry, {
      frames: views.front.walk,
      position: [definition.x, 0, definition.z],
      width: 1.08,
      height: 1.8,
      tint: "#afafb5",
      unlit: true,
      frameRate: 8,
      phase: definition.phase,
      alphaTest: 0.25,
      billboard: true,
      parent: zoneGroups[definition.zone],
      name: `mission1-${definition.id}`
    });
    const actor = {
      definition,
      id: definition.id,
      zone: definition.zone,
      mesh,
      views,
      bloodViews,
      bloodStage: 0,
      hp: definition.hp,
      maxHp: definition.hp,
      state: definition.summoned ? "dormant" : "idle",
      stateTime: 0,
      cooldown: 0.6,
      flash: 0,
      recoil: 0,
      deathTime: 0,
      forward: { x: 0, z: 1 },
      lockedForward: { x: 0, z: 1 },
      radius: 0.38,
      width: 1.08,
      height: 1.8,
      currentView: "front",
      lastFrameKey: ""
    };
    enemyViews.set(definition.id, actor);
    return actor;
  }

  enemyDefinitions.forEach(createEnemyView);

  function living(actor) {
    return actor.hp > 0 && actor.state !== "dead" && actor.state !== "dormant";
  }

  function actorPosition(actor) {
    return actor.mesh.position;
  }

  function resolveCircle(position, obstacle, radius) {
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

  function resolveRect(position, rect, radius) {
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

  function clampToWalkableRects(position, rects, radius) {
    let bestX = position.x;
    let bestZ = position.z;
    let bestDistance = Infinity;
    rects.forEach((rect) => {
      const minX = rect.x - rect.w / 2 + radius;
      const maxX = rect.x + rect.w / 2 - radius;
      const minZ = rect.z - rect.d / 2 + radius;
      const maxZ = rect.z + rect.d / 2 - radius;
      const x = clampNumber(position.x, Math.min(minX, maxX), Math.max(minX, maxX));
      const z = clampNumber(position.z, Math.min(minZ, maxZ), Math.max(minZ, maxZ));
      const distance = Math.hypot(position.x - x, position.z - z);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestX = x;
        bestZ = z;
      }
    });
    if (Number.isFinite(bestDistance) && bestDistance > 0.000001) {
      position.x = bestX;
      position.z = bestZ;
    }
  }

  function clampToZone(position, radius = PLAYER_COLLISION_RADIUS) {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    if (zone.existingEnvironment) {
      position.x = clampNumber(position.x, PLAYER_BOUNDS.minX + radius, PLAYER_BOUNDS.maxX - radius);
      position.z = clampNumber(position.z, PLAYER_BOUNDS.minZ + radius, PLAYER_BOUNDS.maxZ - radius);
      if (position.z > VILLAGE_ENTRY_Z) position.x = clampNumber(position.x, -APPROACH_HALF_WIDTH + radius, APPROACH_HALF_WIDTH - radius);
      return;
    }
    const [cx, cz] = zone.center;
    position.x = clampNumber(position.x, cx - zone.width / 2 + radius, cx + zone.width / 2 - radius);
    position.z = clampNumber(position.z, cz - zone.depth / 2 + radius, cz + zone.depth / 2 - radius);
    if (zone.arenaRadius) {
      const dx = position.x - cx;
      const dz = position.z - cz;
      const distance = Math.hypot(dx, dz);
      const maximum = zone.arenaRadius - radius;
      if (distance > maximum) {
        position.x = cx + (dx / distance) * maximum;
        position.z = cz + (dz / distance) * maximum;
      }
    }
    if ((zone.walkableRects || []).length) clampToWalkableRects(position, zone.walkableRects, radius);
  }

  function constrainZone(position, radius = PLAYER_COLLISION_RADIUS) {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    for (let iteration = 0; iteration < 4; iteration += 1) {
      clampToZone(position, radius);
      getZoneRects(zone).forEach((rect) => resolveRect(position, rect, radius));
      getZoneObstacles(zone).forEach((obstacle) => resolveCircle(position, obstacle, radius));
    }
    clampToZone(position, radius);
    return position;
  }

  function clampPlayer(position) {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    if (zone.existingEnvironment) return false;
    clampToZone(position, PLAYER_COLLISION_RADIUS);
    return true;
  }

  function moveWithCollisions(position, dx, dz, radius = PLAYER_COLLISION_RADIUS, player = false) {
    const distance = Math.hypot(dx, dz);
    const substeps = Math.max(1, Math.ceil(distance / COLLISION_SUBSTEP));
    for (let index = 0; index < substeps; index += 1) {
      position.x += dx / substeps;
      position.z += dz / substeps;
      clampPlayerToWorld(position);
      if (state.zone === "village") {
        // Conserve la résolution R2 du village : les murs priment sur les petits
        // obstacles et plusieurs itérations évitent les repousses en chaîne.
        for (let iteration = 0; iteration < 4; iteration += 1) {
          resolveCircleCollisions(position, radius);
          clampPlayerToWorld(position);
          resolveHouseCollisions(position, radius);
        }
        clampPlayerToWorld(position);
        resolveHouseCollisions(position, radius);
      }
      constrainZone(position, radius);
      if (player && state.zone === "village" && options.rodeurs) options.rodeurs.constrainPlayer(position);
    }
    return position;
  }

  function hasLineOfSight(a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const distance = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(distance / 0.25));
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    for (let index = 1; index < steps; index += 1) {
      const amount = index / steps;
      const x = a.x + dx * amount;
      const z = a.z + dz * amount;
      if (HOUSE_COLLIDERS.some((house) => houseContainsPosition(house, x, z, 0))) return false;
      if (getZoneRects(zone).some((rect) => Math.abs(x - rect.x) < rect.w / 2 && Math.abs(z - rect.z) < rect.d / 2)) return false;
      if (getZoneObstacles(zone).some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.r * 0.88)) return false;
    }
    return true;
  }

  function segmentDistance(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const lengthSq = vx * vx + vz * vz;
    const amount = lengthSq > 0 ? clampNumber(((px - ax) * vx + (pz - az) * vz) / lengthSq, 0, 1) : 0;
    return Math.hypot(px - (ax + vx * amount), pz - (az + vz * amount));
  }

  // ---------- Mère des Cendres et télégraphes ----------

  const MERE_BILLBOARD = Object.freeze({
    width: 4.0,
    height: 5.0,
    // Bounds inclusifs des 895 pixels opaques de la frame dead 64 × 80.
    deadOpaqueBounds: Object.freeze([2, 38, 61, 77])
  });
  const BOSS_SWEEP_JUMP_MIN_HEIGHT = 0.35;
  const BOSS_GROUND_SLAM_DAMAGE = 25;
  const BOSS_GROUND_SLAM_POSE_SECONDS = 0.22;
  const BOSS_HAND_BASE_Y = 0.08;
  const mereFrames = {
    idle: mission1MerePixelTexture("idle"),
    walk: mission1MerePixelTexture("walk"),
    ashRain: mission1MerePixelTexture("ashRain"),
    groundSlam: mission1MerePixelTexture("groundSlam"),
    dead: mission1MerePixelTexture("dead")
  };

  function mereFrameVariant(boss, dead) {
    if (dead) return "dead";
    if (boss.groundSlamPose > 0) return "groundSlam";
    if (boss.state === "windup" && boss.attack) {
      if (boss.attack.type === "groundSlam") return "groundSlam";
      if (["rain", "sweep", "fireline"].includes(boss.attack.type)) return "ashRain";
    }
    return boss.state === "chase" && boss.moving ? "walk" : "idle";
  }
  const mereRegistry = [];
  const mereMesh = createBillboard(scene, mereRegistry, {
    frames: [mereFrames.idle],
    position: [160, 0, -2],
    width: MERE_BILLBOARD.width,
    height: MERE_BILLBOARD.height,
    tint: "#ffffff",
    unlit: true,
    billboard: true,
    parent: zoneGroups.arena,
    name: "mission1-mere-des-cendres"
  });
  const mereHeart = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(), color: "#f07d28", transparent: true, opacity: 0.88,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  }));
  mereHeart.scale.set(1.25, 1.25, 1);
  mereHeart.name = "mission1-coeur-de-cendre";
  zoneGroups.arena.add(mereHeart);

  // Les anciennes mains 3D restent instanciées pour préserver getBossHands(),
  // mais les poses digitisées les remplacent visuellement. Leur texture procédurale
  // et les cibles logiques d’attaque ne sont pas supprimées.
  const bossHandTexture = pixelTexture("mission1-boss-hand-charred", 16, 16, (context) => {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        let color = "#646b6a";
        if (x % 5 === 0 || y % 7 === 0) color = "#90827e";
        if ((x + y * 3) % 11 === 0) color = "#302822";
        if ((x === 3 && y > 3 && y < 12) || (x === 12 && y > 5 && y < 14)) color = "#ac8368";
        px(context, color, x, y);
      }
    }
  });
  bossHandTexture.encoding = THREE.LinearEncoding;
  bossHandTexture.name = "mission1-boss-hand-charred";

  function bossHandBox(group, name, size, position, rotation = [0, 0, 0], ember = false) {
    const material = ember
      ? new THREE.MeshBasicMaterial({ color: "#f07d28", toneMapped: false })
      : new THREE.MeshLambertMaterial({
        color: "#ffffff", map: bossHandTexture, emissive: "#11141d", emissiveIntensity: 0.18, toneMapped: false
      });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.name = `${group.name}-${name}`;
    mesh.position.set(position[0], position[1], position[2]);
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.userData.procedural3D = true;
    mesh.userData.surface = ember ? "fire" : "charred";
    group.add(mesh);
    return mesh;
  }

  function createBossHand(side) {
    const hand = new THREE.Group();
    hand.name = `mission1-boss-hand-${side}`;
    hand.userData.interior = true;
    hand.userData.bossHand = true;
    hand.userData.side = side;
    // L'origine est au centre de la main : à l'impact, y=0,44 donne une base
    // à 0,08 m et un sommet à 0,80 m pour une hauteur totale de 0,72 m.
    bossHandBox(hand, "charred-palm", [0.42, 0.36, 0.22], [0, -0.18, 0]);
    [-0.15, -0.05, 0.05, 0.15].forEach((x, index) => {
      bossHandBox(hand, `charred-finger-${index}`, [0.08, 0.36, 0.10], [x, 0.18, 0]);
    });
    bossHandBox(hand, "ember-crack-a", [0.035, 0.20, 0.012], [-0.08, -0.18, 0.116], [0, 0, -0.35], true);
    bossHandBox(hand, "ember-crack-b", [0.035, 0.14, 0.012], [0.09, -0.20, 0.116], [0, 0, 0.45], true);
    hand.visible = false;
    zoneGroups.arena.add(hand);
    return hand;
  }

  const bossHands = [createBossHand("left"), createBossHand("right")];

  function hideBossHands() {
    bossHands.forEach((hand) => { hand.visible = false; });
  }

  function ringMesh(inner, outer, color) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.07;
    mesh.visible = false;
    zoneGroups.arena.add(mesh);
    return mesh;
  }

  const telegraphs = {
    sweep: ringMesh(0.8, 3.0, "#d2d0d0"),
    groundSlam: [ringMesh(0.68, 0.88, "#f07d28"), ringMesh(0.68, 0.88, "#f07d28")],
    embrace: ringMesh(2.15, 2.35, "#d2d0d0"),
    rain: [ringMesh(1.35, 1.52, "#afafb5"), ringMesh(1.35, 1.52, "#afafb5"), ringMesh(1.35, 1.52, "#afafb5")],
    fireline: new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.035, 1),
      new THREE.MeshBasicMaterial({ color: "#f07d28", transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false })
    )
  };
  telegraphs.fireline.visible = false;
  zoneGroups.arena.add(telegraphs.fireline);

  function hideTelegraphs() {
    telegraphs.sweep.visible = false;
    telegraphs.groundSlam.forEach((mesh) => { mesh.visible = false; });
    telegraphs.embrace.visible = false;
    telegraphs.rain.forEach((mesh) => { mesh.visible = false; });
    telegraphs.fireline.visible = false;
  }

  function resetBoss() {
    purgeHitFeedback();
    state.boss = freshBoss();
    hideTelegraphs();
    hideBossHands();
    enemyViews.forEach((actor) => {
      if (actor.definition.summoned) {
        actor.hp = actor.maxHp;
        actor.bloodStage = 0;
        actor.lastFrameKey = "";
        actor.state = "dormant";
        actor.mesh.visible = false;
      }
    });
  }

  function spawnBossAdds() {
    if (state.boss.addsSpawned) return;
    state.boss.addsSpawned = true;
    ["boss-add-1", "boss-add-2"].forEach((id) => {
      const actor = enemyViews.get(id);
      actor.hp = actor.maxHp;
      actor.bloodStage = 0;
      actor.lastFrameKey = "";
      actor.state = "chase";
      actor.cooldown = 1;
      actor.mesh.visible = true;
    });
    emit("bossAdds", { count: 2 });
  }

  function triggerBossPhase2() {
    const boss = state.boss;
    if (boss.phase !== 1 || boss.hp <= 0) return;
    boss.phase = 2;
    boss.state = "transition";
    boss.timer = 1.6;
    boss.attack = null;
    boss.groundSlamPose = 0;
    hideTelegraphs();
    hideBossHands();
    spawnBossAdds();
    emit("bossPhase", { phase: 2 });
  }

  function killBoss() {
    const boss = state.boss;
    boss.hp = 0;
    boss.state = "dead";
    boss.deathTimer = 0;
    boss.deathYaw = billboardYaw(camera.position, boss.x, boss.z);
    boss.attack = null;
    boss.groundSlamPose = 0;
    setFlag("bossDefeated");
    state.bossTime = state.activeTime;
    state.bossFightDuration = state.bossStartedTime === null ? 0 : Math.max(0, state.activeTime - state.bossStartedTime);
    hideTelegraphs();
    hideBossHands();
    enemyViews.forEach((actor) => {
      if (actor.definition.summoned && living(actor)) {
        actor.hp = 0;
        actor.state = "dead";
        actor.deathTime = 0;
      }
    });
    emit("bossDown", { activeTime: state.activeTime });
  }

  function rayDistance(originX, originZ, dx, dz, maximum = 12) {
    for (let distance = 0.3; distance <= maximum; distance += 0.2) {
      const x = originX + dx * distance;
      const z = originZ + dz * distance;
      const zone = MISSION1_ZONE_DEFINITIONS.arena;
      if (Math.hypot(x - 160, z) > zone.arenaRadius - 0.3) return Math.max(0.3, distance - 0.2);
      if (getZoneObstacles(zone).some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.r + 0.15)) return Math.max(0.3, distance - 0.2);
    }
    return maximum;
  }

  function groundSlamHandTargets() {
    const dx = camera.position.x - state.boss.x;
    const dz = camera.position.z - state.boss.z;
    const distance = Math.hypot(dx, dz) || 1;
    const sideX = -dz / distance;
    const sideZ = dx / distance;
    const zone = MISSION1_ZONE_DEFINITIONS.arena;
    return [-1, 1].map((side) => {
      let x = camera.position.x + sideX * side * 0.72;
      let z = camera.position.z + sideZ * side * 0.72;
      const radialX = x - zone.center[0];
      const radialZ = z - zone.center[1];
      const radial = Math.hypot(radialX, radialZ);
      const maximum = zone.arenaRadius - 0.9;
      if (radial > maximum) {
        x = zone.center[0] + radialX / radial * maximum;
        z = zone.center[1] + radialZ / radial * maximum;
      }
      return { x, z, r: 0.88 };
    });
  }

  function chooseBossAttack() {
    const boss = state.boss;
    const dx = camera.position.x - boss.x;
    const dz = camera.position.z - boss.z;
    const distance = Math.hypot(dx, dz) || 1;
    const nx = dx / distance;
    const nz = dz / distance;
    const angle = Math.atan2(dx, dz);
    const phaseOne = ["sweep", "rain", "embrace", "groundSlam"];
    const phaseTwo = ["sweep", "fireline", "rain", "embrace", "groundSlam"];
    const sequence = boss.phase === 1 ? phaseOne : phaseTwo;
    const type = sequence[boss.attackIndex % sequence.length];
    boss.attackIndex += 1;
    boss.state = "windup";
    if (type === "sweep") {
      boss.timer = 0.9;
      boss.attack = { type, angle, nx, nz, range: 3 };
    } else if (type === "rain") {
      boss.timer = 1.2;
      boss.attack = {
        type,
        circles: [
          { x: camera.position.x, z: camera.position.z, r: 1.5 },
          { x: camera.position.x + 3, z: camera.position.z, r: 1.5 },
          { x: camera.position.x - 3, z: camera.position.z, r: 1.5 }
        ]
      };
    } else if (type === "embrace") {
      boss.timer = 1.1;
      boss.attack = { type, range: 2.3 };
    } else if (type === "groundSlam") {
      boss.timer = 1.1;
      boss.groundSlamPose = 0;
      boss.attack = { type, range: 0.88, duration: boss.timer, hands: groundSlamHandTargets() };
    } else {
      boss.timer = 1;
      const length = rayDistance(boss.x, boss.z, nx, nz, 12);
      boss.attack = { type, x1: boss.x, z1: boss.z, x2: boss.x + nx * length, z2: boss.z + nz * length };
    }
    emit("bossTelegraph", { attack: type, phase: boss.phase, duration: boss.timer });
  }

  function executeBossAttack() {
    const boss = state.boss;
    const attack = boss.attack;
    if (!attack) return;
    let hit = false;
    const dx = camera.position.x - boss.x;
    const dz = camera.position.z - boss.z;
    const distance = Math.hypot(dx, dz);
    if (attack.type === "sweep") {
      const dot = distance > 0 ? (dx * attack.nx + dz * attack.nz) / distance : 1;
      const inSweep = distance <= attack.range && dot >= Math.cos(0.95) && hasLineOfSight(boss, camera.position);
      const jumpedSweep = state.player.jumpHeight >= BOSS_SWEEP_JUMP_MIN_HEIGHT;
      hit = inSweep && !jumpedSweep;
      if (inSweep && jumpedSweep) emit("bossEvaded", { attack: attack.type, reason: "jump" });
    } else if (attack.type === "rain") {
      hit = attack.circles.some((circle) => Math.hypot(camera.position.x - circle.x, camera.position.z - circle.z) <= circle.r);
    } else if (attack.type === "embrace") {
      hit = distance <= attack.range && hasLineOfSight(boss, camera.position);
    } else if (attack.type === "groundSlam") {
      // Les deux impacts sont des zones au sol : le saut ne les neutralise pas.
      hit = attack.hands.some((hand) =>
        Math.hypot(camera.position.x - hand.x, camera.position.z - hand.z) <= hand.r &&
        hasLineOfSight(hand, camera.position)
      );
    } else if (attack.type === "fireline") {
      hit = segmentDistance(camera.position.x, camera.position.z, attack.x1, attack.z1, attack.x2, attack.z2) < 0.65;
    }
    if (hit) emit("playerHit", { damage: attack.type === "groundSlam" || attack.type === "embrace" ? 25 : 18, source: "boss", attack: attack.type });
    emit("bossStrike", { attack: attack.type });
    boss.state = "recovery";
    boss.timer = boss.phase === 1 ? 1.4 : 1.0;
    boss.cooldown = boss.phase === 1 ? 0.45 : 0.3;
    boss.groundSlamPose = attack.type === "groundSlam" ? BOSS_GROUND_SLAM_POSE_SECONDS : 0;
    hideTelegraphs();
    if (attack.type !== "groundSlam") hideBossHands();
  }

  function updateBoss(step) {
    const boss = state.boss;
    boss.moving = false;
    if (state.zone !== "arena" || boss.state === "dormant" || boss.state === "intro") return;
    boss.flash = Math.max(0, boss.flash - step);
    if (flag("bossDefeated") || boss.state === "dead") {
      boss.deathTimer += step;
      hideTelegraphs();
      hideBossHands();
      return;
    }
    boss.cooldown = Math.max(0, boss.cooldown - step);
    if (boss.groundSlamPose > 0) {
      boss.groundSlamPose = Math.max(0, boss.groundSlamPose - step);
      if (boss.groundSlamPose === 0) hideBossHands();
    }
    if (boss.state === "transition") {
      boss.timer -= step;
      if (boss.timer <= 0) {
        boss.state = "chase";
        boss.cooldown = 0.6;
      }
      return;
    }
    const dx = camera.position.x - boss.x;
    const dz = camera.position.z - boss.z;
    const distance = Math.hypot(dx, dz) || 1;
    if (boss.state === "chase") {
      if (state.bossStartedTime === null) state.bossStartedTime = state.activeTime;
      if (distance > 1.9) {
        const speed = boss.phase === 1 ? 0.65 : 0.85;
        const previousX = boss.x;
        const previousZ = boss.z;
        const position = { x: boss.x, z: boss.z };
        moveWithCollisions(position, (dx / distance) * speed * step, (dz / distance) * speed * step, 0.62, false);
        boss.x = position.x;
        boss.z = position.z;
        boss.moving = Math.hypot(boss.x - previousX, boss.z - previousZ) > 0.000001;
      }
      if (boss.cooldown <= 0 && distance < 10) chooseBossAttack();
    } else if (boss.state === "windup") {
      boss.timer -= step;
      if (boss.timer <= 0) executeBossAttack();
    } else if (boss.state === "recovery") {
      boss.timer -= step;
      if (boss.timer <= 0) {
        boss.state = "chase";
        boss.attack = null;
      }
    }
  }

  // ---------- IA des Rôdeurs ----------

  function resetEnemy(actor) {
    const definition = actor.definition;
    actor.hp = actor.maxHp;
    actor.state = definition.summoned ? "dormant" : "idle";
    actor.stateTime = 0;
    actor.cooldown = 0.6;
    actor.flash = 0;
    actor.recoil = 0;
    actor.deathTime = 0;
    actor.forward.x = 0;
    actor.forward.z = 1;
    actor.lockedForward.x = 0;
    actor.lockedForward.z = 1;
    actor.mesh.position.set(definition.x, actor.height / 2, definition.z);
    actor.mesh.rotation.set(0, 0, 0);
    actor.mesh.scale.set(actor.width, actor.height, 1);
    actor.mesh.visible = !definition.summoned;
    actor.mesh.material.map = actor.views.front.walk[0];
    actor.mesh.material.color.set("#afafb5");
    actor.mesh.material.needsUpdate = true;
    actor.bloodStage = 0;
    actor.lastFrameKey = "";
  }

  function resetEnemies() {
    enemyViews.forEach(resetEnemy);
  }

  function facePlayer(actor) {
    const position = actorPosition(actor);
    const dx = camera.position.x - position.x;
    const dz = camera.position.z - position.z;
    const length = Math.hypot(dx, dz) || 1;
    actor.forward.x = dx / length;
    actor.forward.z = dz / length;
  }

  function updateEnemy(actor, step, time, animationEnabled, attackers) {
    const definition = actor.definition;
    if (actor.zone !== state.zone || actor.state === "dormant") return;
    actor.flash = Math.max(0, actor.flash - step);
    actor.recoil = Math.max(0, actor.recoil - step);
    if (actor.state === "dead") {
      actor.deathTime += step;
      return;
    }
    actor.cooldown = Math.max(0, actor.cooldown - step);
    const position = actorPosition(actor);
    const dx = camera.position.x - position.x;
    const dz = camera.position.z - position.z;
    const distance = Math.hypot(dx, dz) || 1;
    if (actor.state === "idle") {
      if (distance <= RODEUR_AGGRO_RANGE && hasLineOfSight(position, camera.position)) {
        actor.state = "chase";
        facePlayer(actor);
        emit("alert", { id: actor.id });
        if (actor.zone === "millPath" && actor.id.startsWith("rodeur-path-") && !flag("pathRodeurTutorialSeen")) {
          setFlag("pathRodeurTutorialSeen");
          emit("pathRodeurTutorial", { id: actor.id });
        }
      }
    }
    if (actor.state === "chase") {
      facePlayer(actor);
      if (distance > RODEUR_ATTACK_RANGE * 0.86) {
        moveWithCollisions(position, actor.forward.x * definition.speed * step, actor.forward.z * definition.speed * step, actor.radius, false);
      }
      if (distance <= RODEUR_ATTACK_RANGE && actor.cooldown <= 0 && attackers < 2 && hasLineOfSight(position, camera.position)) {
        actor.state = "telegraph";
        actor.stateTime = 0;
        actor.lockedForward.x = actor.forward.x;
        actor.lockedForward.z = actor.forward.z;
        emit("telegraph", { id: actor.id, duration: RODEUR_TELEGRAPH_SECONDS });
      }
    } else if (actor.state === "telegraph") {
      actor.stateTime += step;
      if (actor.stateTime >= RODEUR_TELEGRAPH_SECONDS) {
        const currentDistance = Math.hypot(camera.position.x - position.x, camera.position.z - position.z) || 1;
        const dot = ((camera.position.x - position.x) * actor.lockedForward.x + (camera.position.z - position.z) * actor.lockedForward.z) / currentDistance;
        const hit = currentDistance <= RODEUR_ATTACK_RANGE && dot >= Math.cos(Math.PI / 3) && hasLineOfSight(position, camera.position);
        emit("attack", { id: actor.id, hit });
        if (hit) emit("playerHit", { damage: definition.damage, source: actor.id });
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
    updateEnemyVisual(actor, time, animationEnabled);
  }

  function setEnemyFrame(actor, view, attack, frame) {
    const stage = actor.state === "dead" ? 3 : actor.bloodStage;
    const frames = attack ? actor.bloodViews[view].attack[stage] : actor.bloodViews[view].walk[stage];
    const frameKey = `${view}:${attack ? "attack" : frame}:${stage}`;
    actor.currentView = view;
    if (frameKey === actor.lastFrameKey) return;
    actor.mesh.material.map = frames[attack ? 0 : frame % frames.length];
    actor.mesh.material.needsUpdate = true;
    actor.lastFrameKey = frameKey;
  }

  function updateEnemyVisual(actor, time, animationEnabled) {
    const position = actorPosition(actor);
    actor.mesh.rotation.y = billboardYaw(camera.position, position.x, position.z);
    if (actor.state === "dead") {
      actor.mesh.rotation.x = 0;
      actor.bloodStage = 3;
      setEnemyFrame(actor, "front", false, 0);
      actor.mesh.material.color.set(actor.flash > 0 ? "#d2d0d0" : "#afafb5");
      const progress = clampNumber(actor.deathTime / 0.9, 0, 1);
      actor.mesh.rotation.z = (actor.definition.phase % 2 ? 1 : -1) * progress * 1.35;
      actor.mesh.position.y = actor.height / 2 - progress * 0.55;
      actor.mesh.visible = progress < 1;
      return;
    }
    if (actor.state === "dormant") {
      actor.mesh.visible = false;
      actor.mesh.rotation.x = 0;
      return;
    }
    const nextBloodStage = getRodeurBloodStage(actor.hp, actor.maxHp);
    if (nextBloodStage !== actor.bloodStage) {
      actor.bloodStage = nextBloodStage;
      actor.lastFrameKey = "";
    }
    actor.mesh.visible = true;
    actor.mesh.rotation.z = 0;
    actor.mesh.rotation.x = -MISSION1_HIT_RECOIL_TILT * (actor.recoil / MISSION1_HIT_FLASH_SECONDS);
    const moving = actor.state === "chase";
    actor.mesh.position.y = actor.height / 2 + (moving && animationEnabled ? Math.abs(Math.sin(time * 9 + actor.definition.phase)) * 0.035 : 0);
    const toCameraX = camera.position.x - position.x;
    const toCameraZ = camera.position.z - position.z;
    const length = Math.hypot(toCameraX, toCameraZ) || 1;
    const facingDot = (toCameraX * actor.forward.x + toCameraZ * actor.forward.z) / length;
    const view = facingDot > 0.45 ? "front" : facingDot < -0.45 ? "back" : "side";
    const attack = actor.state === "telegraph";
    const walkFrames = actor.bloodViews[view].walk[actor.bloodStage];
    const frame = moving && animationEnabled ? Math.floor(time * 8 + actor.definition.phase) % walkFrames.length : 0;
    tempRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const mirrored = view === "side" && actor.forward.x * tempRight.x + actor.forward.z * tempRight.z > 0;
    actor.mesh.scale.x = actor.width * (mirrored ? -1 : 1);
    actor.mesh.scale.y = actor.height;
    setEnemyFrame(actor, view, attack, frame);
    actor.mesh.material.color.set(actor.flash > 0 || attack ? "#d2d0d0" : "#afafb5");
  }

  function updateEnemies(step, time, animationEnabled) {
    const attackers = [...enemyViews.values()].filter((actor) => actor.zone === state.zone && actor.state === "telegraph").length;
    enemyViews.forEach((actor) => updateEnemy(actor, step, time, animationEnabled, attackers));
  }

  function playerAttack(position, yaw) {
    if (state.player.dashTimer > 0 || state.player.hidden) return { hit: false };
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const minimumDot = Math.cos(PLAYER_SWORD_ARC_DEGREES * Math.PI / 360);
    let hit = false;
    enemyViews.forEach((actor) => {
      if (actor.zone !== state.zone || !living(actor)) return;
      const actorPos = actorPosition(actor);
      const dx = actorPos.x - position.x;
      const dz = actorPos.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > PLAYER_SWORD_RANGE || distance < 0.001) return;
      const dot = (dx * forwardX + dz * forwardZ) / distance;
      if (dot < minimumDot || !hasLineOfSight(position, actorPos)) return;
      actor.hp = Math.max(0, actor.hp - PLAYER_SWORD_DAMAGE);
      actor.bloodStage = getRodeurBloodStage(actor.hp, actor.maxHp);
      actor.lastFrameKey = "";
      actor.flash = MISSION1_HIT_FLASH_SECONDS;
      actor.recoil = MISSION1_HIT_FLASH_SECONDS;
      spawnHitFeedback({
        x: actorPos.x,
        y: actor.mesh.position.y,
        z: actorPos.z,
        zone: actor.zone,
        directionX: dx,
        directionZ: dz,
        source: actor,
        onPurge: () => { actor.flash = 0; actor.recoil = 0; actor.mesh.rotation.x = 0; }
      });
      hit = true;
      emit("hit", { id: actor.id, damage: PLAYER_SWORD_DAMAGE, hp: actor.hp, bloodStage: actor.bloodStage });
      if (actor.hp <= 0) {
        actor.state = "dead";
        actor.deathTime = 0;
        state.stats.enemyKills += 1;
        emit("kill", { id: actor.id });
      }
    });

    const additionalTargets = options.getAdditionalAttackTargets ? options.getAdditionalAttackTargets() : [];
    additionalTargets.forEach((target) => {
      if (!target || target.zone !== state.zone || !target.living()) return;
      const targetPos = target.position;
      const dx = targetPos.x - position.x;
      const dz = targetPos.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > PLAYER_SWORD_RANGE || distance < 0.001) return;
      const dot = (dx * forwardX + dz * forwardZ) / distance;
      if (dot < minimumDot || !hasLineOfSight(position, targetPos)) return;
      const result = target.damage(PLAYER_SWORD_DAMAGE);
      if (!result || result.hit === false) return;
      hit = true;
      emit("pnjHit", { id: target.id, damage: PLAYER_SWORD_DAMAGE, hp: result.hp });
      if (result.killed) emit("pnjKill", { id: target.id });
    });

    const boss = state.boss;
    if (state.zone === "arena" && flag("puzzleSolved") && !flag("bossDefeated") && boss.hp > 0 && !["dormant", "intro", "transition"].includes(boss.state)) {
      const dx = boss.x - position.x;
      const dz = boss.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance <= 2.65 && distance > 0.001) {
        const dot = (dx * forwardX + dz * forwardZ) / distance;
        if (dot >= minimumDot && hasLineOfSight(position, boss)) {
          const heart = boss.state === "recovery" || boss.phase === 2;
          const damage = PLAYER_SWORD_DAMAGE * (heart ? 2 : 1);
          boss.hp = Math.max(0, boss.hp - damage);
          boss.flash = MISSION1_HIT_FLASH_SECONDS;
          spawnHitFeedback({
            x: boss.x,
            y: MERE_BILLBOARD.height / 2,
            z: boss.z,
            zone: "arena",
            directionX: dx,
            directionZ: dz,
            source: boss,
            onPurge: () => { state.boss.flash = 0; }
          });
          state.stats.bossHits += 1;
          hit = true;
          emit("bossHit", { damage, heart, hp: boss.hp });
          if (boss.hp <= 0) killBoss();
          else if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) triggerBossPhase2();
        }
      }
    }
    return { hit };
  }

  // ---------- Checkpoints, transitions et interactions ----------

  function setZoneVisibility() {
    root.visible = systemActive;
    hitParticleRoot.visible = systemActive;
    villageObjects.forEach((object) => {
      object.visible = systemActive && state.zone === "village" ? villageVisibility.get(object) : false;
    });
    Object.entries(zoneGroups).forEach(([id, group]) => {
      group.visible = systemActive && id === state.zone;
      group.traverse((object) => {
        if (object.isLight) object.visible = systemActive && id === state.zone;
      });
    });
    if (!systemActive) {
      mereMesh.visible = false;
      mereHeart.visible = false;
      hideBossHands();
      hideTelegraphs();
      pursuitView.visible = false;
    }
  }

  function setActive(value) {
    systemActive = Boolean(value);
    if (!systemActive) {
      purgeHitFeedback();
      state.player.dashRequested = false;
    }
    setZoneVisibility();
  }

  function setCheckpoint(id, zoneId, spawn, yaw = 0) {
    state.checkpoint = { id, zone: zoneId, x: spawn.x, z: spawn.z, yaw };
    state.player.fioles = 2;
    state.player.healTimer = 0;
    emit("checkpoint", { id, zone: zoneId, maxHp: state.player.maxHp, fioles: 2 });
  }

  function transitionTo(zoneId, spawn, yaw = 0, options = {}) {
    if (!MISSION1_ZONE_DEFINITIONS[zoneId]) return false;
    purgeHitFeedback();
    const spawnYaw = Number.isFinite(spawn.yaw) ? spawn.yaw : (Number.isFinite(yaw) ? yaw : 0);
    state.zone = zoneId;
    state.automaticTransitionLocked = true;
    state.player.hidden = false;
    state.player.dashTimer = 0;
    state.player.dashRequested = false;
    state.player.jumpHeight = 0;
    state.player.verticalVelocity = 0;
    camera.position.set(spawn.x, 1.6, spawn.z);
    setZoneVisibility();
    emit("zone", {
      zone: zoneId,
      title: MISSION1_ZONE_DEFINITIONS[zoneId].title,
      x: spawn.x,
      z: spawn.z,
      yaw: spawnYaw,
      pitch: 0
    });

    if (zoneId === "millExterior" && !options.respawn) setCheckpoint("porte-moulin", zoneId, spawn, spawnYaw);
    if (zoneId === "millInterior" && !options.respawn) setCheckpoint("moulin", zoneId, spawn, spawnYaw);
    if (zoneId === "exit" && !options.respawn) setCheckpoint("sortie", zoneId, spawn, spawnYaw);
    if (zoneId === "arena" && !options.respawn) {
      if (!flag("bossDefeated")) {
        resetBoss();
        state.boss.state = "intro";
        state.bossStartedTime = state.activeTime;
        state.bossFightDuration = null;
      }
      setCheckpoint("arene", zoneId, spawn, spawnYaw);
    }
    if (zoneId === "village" && flag("heartCollected") && !flag("riteDone") && !options.respawn) {
      setCheckpoint("retour-puits", zoneId, spawn, spawnYaw);
    }
    return true;
  }

  function performTransition(target) {
    if (!target || target.action !== "transition" || !target.to || !target.spawn) return null;
    if (target.completeFlag) setFlag(target.completeFlag);
    const spawn = target.spawn;
    const spawnYaw = Number.isFinite(spawn.yaw) ? spawn.yaw : 0;
    transitionTo(target.to, spawn, spawnYaw);
    if (target.completeFlag) setCheckpoint(target.completeFlag, state.zone, spawn, spawnYaw);
    return {
      id: target.dialogueId,
      pages: target.pages,
      teleport: true,
      x: spawn.x,
      z: spawn.z,
      yaw: spawnYaw,
      pitch: 0,
      zone: target.to
    };
  }

  function getAutomaticTransitionDistance(position, transform) {
    // Une transition peut couvrir toute la largeur du chemin. Hors de ce segment,
    // la distance redevient euclidienne autour de son accès, comme pour une zone ronde.
    const outsideX = Math.max(Math.abs(position.x - transform.accessX) - transform.automaticHalfWidth, 0);
    const dz = position.z - transform.accessZ;
    return Math.hypot(outsideX, dz);
  }

  function updateAutomaticTransitions() {
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    const automaticTargets = zone.targets.filter((target) => (
      getTargetTransform(target).automatic && isTargetVisible(target)
    ));
    if (state.automaticTransitionLocked) {
      const remainsInside = automaticTargets.some((target) => {
        const transform = getTargetTransform(target);
        return getAutomaticTransitionDistance(camera.position, transform) <= transform.radius;
      });
      if (!remainsInside) state.automaticTransitionLocked = false;
      return;
    }
    for (const target of automaticTargets) {
      const transform = getTargetTransform(target);
      const distance = getAutomaticTransitionDistance(camera.position, transform);
      if (distance > transform.radius || !isTargetEnabled(target)) continue;
      state.automaticTransitionLocked = true;
      const value = performTransition(target);
      if (value) emit("automaticTransition", { id: target.id, zone: value.zone, x: value.x, z: value.z, yaw: value.yaw });
      return;
    }
  }

  function performRite() {
    if (flag("riteDone")) return;
    setFlag("riteDone");
    state.ritualStep = 1;
    state.relicLocation = "Inventaire du Porteur ; dépôt visuel sur le puits de Valmire";
    state.riteTime = state.activeTime;
    state.player.dashUnlocked = true;
    state.player.maxHp = 125;
    state.player.fioles = 2;
    setCheckpoint("rite", "village", { x: 2.8, z: -20.5 }, 0);
    emit("reward", { ability: "Pas de cendre", maxHp: 125, heal: 25, activeTime: state.activeTime });
  }

  function interact(position, view = null, expectedId = null) {
    const nearest = getNearestInteraction(position, view, expectedId);
    if (!nearest) return null;
    const target = nearest.target;
    if (nearest.locked) return { id: target.id, locked: true, message: lockedMessage(target) };

    if (target.action === "transition") {
      return performTransition(target);
    }

    if (target.action === "hide") {
      if (state.player.hidden) {
        state.player.hidden = false;
        emit("unhidden", { id: target.id });
        return { id: `${target.id}-exit`, pages: [m1Page("Cachette", "Tu sors de sous le plancher. Les bruits du moulin reprennent.")] };
      }
      if (state.pursuit && state.lanternOn) return { id: target.id, locked: true, message: lockedMessage(target) };
      if (state.pursuit) {
        state.pursuit = null;
        state.valves = [];
        setFlag("millHidden");
        emit("pursuitEnd", { id: target.id });
      }
      state.player.hidden = true;
      if (target.id === "house1-hide") setFlag("house1Hidden");
      enemyViews.forEach((actor) => {
        if (actor.zone === state.zone && actor.state !== "dead") {
          actor.state = actor.definition.summoned ? "dormant" : "idle";
          actor.cooldown = 1;
        }
      });
      emit("hidden", { id: target.id });
      return {
        id: `${target.id}-enter`,
        pages: [m1Page("Cachette", state.zone === "house1" ? "[ sous le lit, ta respiration se calme. Ressors avec E lorsque tu es prêt ]" : "[ sous le plancher, le flux passe sans te voir. Les vannes ont été réinitialisées ]")]
      };
    }

    if (target.action === "chime") {
      const expected = chimeSolution[state.chimes.length];
      if (target.chime !== expected) {
        state.chimes = [];
        emit("chimeError", { chime: target.chime });
        return {
          id: "chime-error",
          pages: [m1Page("Phrase brisée", "[ les éclats se taisent. La séquence est réinitialisée. Reprends par le grand éclat, du plus grave au plus aigu ]")]
        };
      }
      state.chimes.push(target.chime);
      emit("chime", { chime: target.chime, step: state.chimes.length });
      const pages = [...target.pages];
      if (state.chimes.length === chimeSolution.length) {
        setFlag("pathChimeSolved");
        setCheckpoint("eclats", "millPath", { x: 40, z: 4, yaw: 0 });
        emit("chimeSolved");
        pages.push(m1Page("Phrase terminée", "[ les trois notes se rejoignent. Ce puzzle facultatif ne bloque pas la route vers le moulin ]"));
      }
      return { id: target.dialogueId, pages };
    }

    if (target.action === "valve") {
      const expected = solution[state.valves.length];
      if (target.valve !== expected) {
        state.valves = [];
        setFlag("millHidden", false);
        state.pursuit = { x: 120, z: -11 };
        emit("valveError", { valve: target.valve, expected: solution[0] });
        emit("pursuit", { valve: target.valve });
        return {
          id: "valve-error",
          pages: [m1Page("Flux de Sang Noir", "[ un flux noir jaillit et te repère. Éteins la lanterne avec F, puis cache-toi sous le plancher. Tu pourras revenir lire le registre de la chapelle ]")]
        };
      }
      state.valves.push(target.valve);
      emit("valve", { valve: target.valve, step: state.valves.length });
      const pages = [...target.pages];
      if (state.valves.length === 3) {
        setFlag("puzzleSolved");
        state.pursuit = null;
        setCheckpoint("vannes", "millInterior", { x: 120, z: 10.5 }, 0);
        emit("puzzleSolved");
        pages.push(m1Page("Cœur exposé", "[ le Sang Noir se retire du moulin. Le Cœur de cendre de la Mère est exposé ]"));
      }
      return { id: target.dialogueId, pages };
    }

    if (target.action === "well") {
      if (flag("heartCollected") && !flag("heartDeposited")) {
        setFlag("heartDeposited");
        state.relicLocation = "Inventaire du Porteur ; dépôt visuel sur le puits de Valmire";
        emit("relicDeposit", { location: "Puits de Valmire" });
        return { id: "well-deposit", pages: [m1Page("Dépôt de la relique", "[ tu déposes le Cœur de cendre sur la margelle. Il reste à prononcer la formule du registre ]")] };
      }
      if (flag("heartDeposited") && !flag("riteDone")) {
        return {
          id: "rite-formula",
          pages: [
            m1Page("Première formule", "Que le sang ouvre la voie."),
            m1Page("Puits apaisé", "[ les flammes noires reculent et le puits se calme. Tu crois avoir accompli une purification ]"),
            m1Page("Capacité débloquée", "Pas de cendre et vie maximale portée à 125. Le rituel est terminé.")
          ]
        };
      }
      if (flag("riteDone")) return { id: "well-calm", pages: [m1Page("Puits apaisé", "Les flammes noires ont reculé. Le puits est calme.")] };
      setFlag("wellReflection");
      emit("wellReflection", { duration: 0.65 });
      return {
        id: "well-reflection",
        pages: [
          m1Page("Reflet du puits", "[ dans l’eau sombre, ton reflet semble avoir les yeux rouges une fraction de seconde ]"),
          m1Page("Lanterne", "[ la lanterne vacille. Le reflet redevient ordinaire. La trace du moulin est maintenant visible ]")
        ]
      };
    }

    if (target.action === "heart") {
      setFlag("heartCollected");
      if (!state.inventory.includes("coeur-de-cendre")) state.inventory.push("coeur-de-cendre");
      state.relicLocation = "Inventaire du Porteur, à rapporter au puits de Valmire";
      emit("relic", { relic: "Cœur de cendre" });
      return { id: "heart-collected", pages: [m1Page("Cœur de cendre", "[ la relique est chaude. Rapporte-la au puits de Valmire pour accomplir le rite ]")] };
    }

    if (target.action === "waxKey") {
      setFlag("waxKey");
      // Ramassage instantané sans page de dialogue : le checkpoint ne peut pas
      // dépendre d’une validation de dialogue que le menu n’a jamais à afficher.
      setCheckpoint("clef-cire", "chapel", { x: -190.5, z: -8 }, 0);
      emit("waxKey", { id: target.id });
      return { id: target.dialogueId, pages: [] };
    }

    if (target.action === "finish") return { id: "ending", pages: [...target.pages] };

    if (target.action === "note") {
      setFlag(target.flag);
      emit("noteRead", { id: target.id });
      return { id: target.dialogueId, pages: target.pages };
    }

    setFlag(target.flag);
    state.stats.clues += 1;
    emit("clue", { id: target.id, optional: target.optional });
    return { id: target.dialogueId, pages: target.pages };
  }

  function completeDialogue(id) {
    if (!id) return;
    if (!state.seen.includes(id)) state.seen.push(id);
    if (id === "registry") setCheckpoint("registre", "chapel", { x: -190.5, z: -8 }, 0);
    else if (id === "boss-intro" && state.zone === "arena" && !flag("bossDefeated")) {
      state.boss.state = "chase";
      if (state.bossStartedTime === null) state.bossStartedTime = state.activeTime;
      state.boss.cooldown = 1.2;
    } else if (id === "well-deposit") setCheckpoint("relique", "village", { x: 2.8, z: -20.5 }, 0);
    else if (id === "rite-formula") performRite();
    else if (id === "wax-key") setCheckpoint("clef-cire", "chapel", { x: -190.5, z: -8 }, 0);
    else if (id === "ending") {
      setFlag("endingSeen");
      emit("complete", getStats());
    }
  }

  function notifyVillageInteraction(id) {
    if (id === "broken-bell") {
      setFlag("brokenBell");
      state.stats.clues += 1;
      emit("clue", { id: "broken-bell", optional: true });
    } else if (id === "broken-cart") {
      setFlag("brokenCart");
      emit("clue", { id: "broken-cart", optional: true });
    } else if (id === "mael") {
      // Témoignage strictement facultatif : aucun objectif, checkpoint ou récompense.
      setFlag("maelOptional");
    }
  }

  function respawn() {
    purgeHitFeedback();
    const checkpoint = state.checkpoint;
    state.deaths += 1;
    state.zone = checkpoint.zone;
    state.automaticTransitionLocked = true;
    state.player = freshPlayer();
    state.player.maxHp = flag("riteDone") ? 125 : 100;
    state.player.dashUnlocked = flag("riteDone");
    state.player.invulnerable = 0.65;
    state.valves = flag("puzzleSolved") ? ["eye", "hand", "heart"] : [];
    state.chimes = flag("pathChimeSolved") ? ["large", "medium", "small"] : [];
    state.pursuit = null;
    resetEnemies();
    if (flag("bossDefeated")) {
      resetBoss();
      state.boss.hp = 0;
      state.boss.state = "dead";
    } else {
      resetBoss();
      if (state.zone === "arena") {
        state.boss.state = "chase";
        state.bossStartedTime = state.activeTime;
        state.bossFightDuration = null;
      }
    }
    camera.position.set(checkpoint.x, 1.6, checkpoint.z);
    setZoneVisibility();
    emit("respawn", { x: checkpoint.x, z: checkpoint.z, yaw: checkpoint.yaw, maxHp: state.player.maxHp, fioles: 2, deaths: state.deaths });
    emit("zone", { zone: state.zone, title: MISSION1_ZONE_DEFINITIONS[state.zone].title });
    return { teleport: true, x: checkpoint.x, z: checkpoint.z, yaw: checkpoint.yaw, zone: state.zone };
  }

  function reset() {
    purgeHitFeedback();
    state.zone = "village";
    state.automaticTransitionLocked = false;
    state.flags = defaultFlags();
    state.player = freshPlayer();
    state.boss = freshBoss();
    state.activeTime = 0;
    state.bossTime = null;
    state.bossStartedTime = null;
    state.bossFightDuration = null;
    state.riteTime = null;
    state.deaths = 0;
    state.checkpoint = { zone: "village", x: 0, z: 38, yaw: 0, id: "entree" };
    state.valves = [];
    state.chimes = [];
    state.pursuit = null;
    state.inventory = [];
    state.tutorialResets = 0;
    state.lanternOn = true;
    state.seen = [];
    state.relicLocation = null;
    state.ritualStep = 0;
    state.stats = { distance: 0, enemyKills: 0, bossHits: 0, damageTaken: 0, healing: 0, dashes: 0, clues: 0 };
    events.length = 0;
    resetEnemies();
    hideTelegraphs();
    camera.position.set(...PLAYER_START);
    setZoneVisibility();
    return { x: PLAYER_START[0], z: PLAYER_START[2], yaw: 0 };
  }

  // ---------- Mouvement, soin, dash et dangers ----------

  function queueDash() {
    if (!state.player.dashUnlocked) return { ok: false, message: "Aucune capacité spéciale n’est encore débloquée." };
    if (state.player.dashCooldown > 0 || state.player.healTimer > 0 || state.player.hidden) return { ok: false, message: "Pas de cendre n’est pas encore disponible." };
    state.player.dashRequested = true;
    return { ok: true };
  }

  function requestHeal(currentHealth = null) {
    const player = state.player;
    if (Number.isFinite(currentHealth) && currentHealth >= player.maxHp) return { ok: false, message: "Ta vie est déjà pleine. La fiole est conservée." };
    if (player.fioles <= 0) return { ok: false, message: "Aucune fiole restante. Les checkpoints les réapprovisionnent." };
    if (player.healTimer > 0 || player.dashTimer > 0 || player.hidden) return { ok: false, message: "Le soin ne peut pas commencer maintenant." };
    player.fioles -= 1;
    player.healTimer = 1;
    emit("healStart", { duration: 1 });
    return { ok: true, message: "Soin en cours · tu restes vulnérable pendant 1 seconde." };
  }

  function notifyDamage(amount) {
    const wasHealing = state.player.healTimer > 0;
    state.player.healTimer = 0;
    state.player.invulnerable = Math.max(state.player.invulnerable, 0.45);
    state.stats.damageTaken += amount;
    if (wasHealing) emit("healInterrupt");
  }

  function canTakeDamage() {
    return !state.player.hidden && state.player.invulnerable <= 0;
  }

  function resetTutorial(kind, position) {
    state.tutorialResets += 1;
    state.player.dashTimer = 0;
    state.player.dashRequested = false;
    state.player.invulnerable = 0.55;
    state.player.jumpHeight = 0;
    state.player.verticalVelocity = 0;
    position.x = 200;
    position.z = 18;
    emit("tutorialReset", { kind, message: kind === "hole" ? "La chute ramène au début du passage. Place-toi au bord et utilise Maj." : "Les flammes ramènent au début du passage. Traverse-les avec Maj." });
  }

  function updatePursuit(step) {
    if (!state.pursuit || state.zone !== "millInterior" || state.player.hidden) return;
    const dx = camera.position.x - state.pursuit.x;
    const dz = camera.position.z - state.pursuit.z;
    const distance = Math.hypot(dx, dz) || 1;
    const speed = state.lanternOn ? 1.85 : 0.45;
    if (distance > 0.55) {
      state.pursuit.x += (dx / distance) * speed * step;
      state.pursuit.z += (dz / distance) * speed * step;
    }
    if (distance < 0.72 && state.lanternOn && canTakeDamage()) emit("playerHit", { damage: 20, source: "pursuit" });
  }

  function checkHazards(position) {
    if (state.zone === "house3") {
      const distance = Math.hypot(position.x + 160, position.z + 1);
      if (!flag("house3PoolApproach") && distance < 1.55) {
        setFlag("house3PoolApproach");
        emit("clue", { id: "black-pool-approach", optional: true });
      } else if (flag("house3PoolApproach") && !flag("house3Pool") && distance > 3.0) {
        setFlag("house3Pool");
        emit("clue", { id: "black-pool", optional: true });
      }
    }
    if (state.zone !== "exit") return;
    const inHole = position.x > 195 && position.x < 205 && position.z < -0.15 && position.z > -5.15;
    if (inHole && state.player.dashTimer <= 0 && state.player.jumpHeight < 0.25) {
      resetTutorial("hole", position);
      return;
    }
    if (position.z < -5.15 && !flag("holeCrossed")) {
      setFlag("holeCrossed");
      emit("tutorialCrossed", { kind: "hole" });
    }
    const inFlames = position.x > 195 && position.x < 205 && Math.abs(position.z + 10) < 0.62;
    if (inFlames && state.player.dashTimer <= 0) {
      resetTutorial("flames", position);
      return;
    }
    if (position.z < -10.65 && !flag("flameCrossed")) {
      setFlag("flameCrossed");
      emit("tutorialCrossed", { kind: "flames" });
    }
  }

  function movePlayer(position, yaw, keys, step, dialogue = false) {
    const next = { x: position.x, y: position.y, z: position.z };
    const player = state.player;
    if (step <= 0 || dialogue || player.hidden) {
      next.y = 1.6 + player.jumpHeight;
      return next;
    }
    const previousX = next.x;
    const previousZ = next.z;

    if (keys.Space && !player.jumpLatch && player.jumpHeight <= 0 && player.dashTimer <= 0) {
      player.verticalVelocity = 4.4;
      player.jumpHeight = 0.001;
      player.jumpLatch = true;
      emit("jump");
    }
    if (!keys.Space) player.jumpLatch = false;
    if (player.jumpHeight > 0) {
      player.verticalVelocity -= 12 * step;
      player.jumpHeight += player.verticalVelocity * step;
      if (player.jumpHeight <= 0) {
        player.jumpHeight = 0;
        player.verticalVelocity = 0;
      }
    }

    if (player.dashRequested) {
      player.dashRequested = false;
      let forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      let side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      if (Math.abs(forward) + Math.abs(side) < 0.1) forward = 1;
      const length = Math.hypot(forward, side) || 1;
      forward /= length;
      side /= length;
      player.dashX = -Math.sin(yaw) * forward + Math.cos(yaw) * side;
      player.dashZ = -Math.cos(yaw) * forward - Math.sin(yaw) * side;
      player.dashTimer = 0.22;
      // 0,22 s de ruée + 0,75 s de récupération après la ruée.
      player.dashCooldown = 0.97;
      player.invulnerable = Math.max(player.invulnerable, 0.16);
      state.stats.dashes += 1;
      emit("dash", { distance: 7, duration: 0.22, invulnerability: 0.16 });
    }

    if (player.dashTimer > 0) {
      const dashStep = Math.min(step, player.dashTimer);
      const speed = 7 / 0.22;
      moveWithCollisions(next, player.dashX * speed * dashStep, player.dashZ * speed * dashStep, PLAYER_COLLISION_RADIUS, true);
      player.dashTimer = Math.max(0, player.dashTimer - dashStep);
    } else {
      let forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      let side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      const length = Math.hypot(forward, side);
      if (length > 1) {
        forward /= length;
        side /= length;
      }
      const speedMultiplier = options.getSpeedMultiplier ? options.getSpeedMultiplier() : 1;
      let speed = GAME_SPEED * (Number.isFinite(speedMultiplier) ? Math.max(0, speedMultiplier) : 1);
      if (player.healTimer > 0) speed *= 0.35;
      if (options.isAttacking && options.isAttacking()) speed *= 0.55;
      const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed * step;
      const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed * step;
      moveWithCollisions(next, dx, dz, PLAYER_COLLISION_RADIUS, true);
    }

    // Les corps vivants bloquent le joueur sans conditionner la progression.
    enemyViews.forEach((actor) => {
      if (actor.zone !== state.zone || !living(actor)) return;
      resolveCircle(next, { x: actor.mesh.position.x, z: actor.mesh.position.z, r: actor.radius }, PLAYER_COLLISION_RADIUS);
    });
    if (state.zone === "arena" && !flag("bossDefeated") && state.boss.state !== "dormant") {
      resolveCircle(next, { x: state.boss.x, z: state.boss.z, r: 0.62 }, PLAYER_COLLISION_RADIUS);
    }
    constrainZone(next, PLAYER_COLLISION_RADIUS);
    state.stats.distance += Math.hypot(next.x - previousX, next.z - previousZ);
    next.y = 1.6 + player.jumpHeight;
    checkHazards(next);
    next.y = 1.6 + player.jumpHeight;
    return next;
  }

  function update(step, time, context = {}) {
    const active = Boolean(context.active);
    const animationEnabled = context.animationEnabled !== false;
    if (context.mode === "playing" && context.timerActive) state.activeTime += Math.max(0, step);
    state.lanternOn = Boolean(context.lanternOn);
    updateHitParticles(step);

    if (active) {
      const player = state.player;
      player.dashCooldown = Math.max(0, player.dashCooldown - step);
      player.invulnerable = Math.max(0, player.invulnerable - step);
      if (player.healTimer > 0) {
        player.healTimer -= step;
        if (player.healTimer <= 0) {
          player.healTimer = 0;
          state.stats.healing += 1;
          emit("healEnd", { amount: 45 });
        }
      }
      updateEnemies(step, time, animationEnabled);
      updateBoss(step);
      updatePursuit(step);
      updateAutomaticTransitions();
    }

    updateVisuals(time, animationEnabled);
    return drainEvents();
  }

  function updateVisuals(time, animationEnabled) {
    pursuitView.visible = systemActive && state.zone === "millInterior" && Boolean(state.pursuit) && !state.player.hidden;
    if (pursuitView.visible && state.pursuit) {
      pursuitView.position.set(state.pursuit.x, 0, state.pursuit.z);
      pursuitView.rotation.y = animationEnabled ? time * 0.8 : 0;
    }
    const guidance = getGuidanceTarget();
    targetViews.forEach((view) => {
      const visible = view.zone === state.zone && isTargetVisible(view.target);
      const transform = getTargetTransform(view.target);
      const done = isTargetDone(view.target);
      const enabled = isTargetEnabled(view.target);
      // hideIcon masque une icône, jamais le meuble ou la porte physique qui
      // porte l'interaction. Les anciens anneaux de guidage ne sont plus affichés.
      view.mesh.visible = visible && !(view.legacyIcon && view.target.hideIcon);
      view.ring.visible = false;
      view.mesh.position.x = transform.x;
      view.mesh.position.z = transform.z;
      if (Number.isFinite((view.target.data || {}).movedYaw)) view.mesh.rotation.y = transform.yaw;
      if (!visible) return;
      if (view.legacyIcon) {
        if (!view.mesh.visible) return;
        view.mesh.rotation.y = billboardYaw(camera.position, transform.x, transform.z);
        view.mesh.material.color.set(done || !enabled ? "#646b6a" : view.target.optional ? "#90827e" : "#d2d0d0");
        view.mesh.position.y = view.target.y + view.target.size / 2;
      } else if (view.mesh.userData.doorSlab) {
        const openIf = (view.target.data || {}).openIf || [];
        setProceduralDoorOpen(view.mesh, done || (openIf.length > 0 && allRequirements(openIf)));
      }
      if (view.mesh.userData.hatchPivot) {
        view.mesh.userData.hatchPivot.rotation.z = state.player.hidden && view.zone === state.zone ? 1.25 : 0;
      }
    });

    enemyViews.forEach((actor) => {
      if (actor.zone === state.zone && actor.state !== "dormant") updateEnemyVisual(actor, time, animationEnabled);
      else actor.mesh.visible = false;
    });

    const boss = state.boss;
    const bossVisible = state.zone === "arena";
    const dead = flag("bossDefeated") || boss.state === "dead";
    mereMesh.visible = bossVisible;
    // Le halo thoracique appartient au boss vivant. Il ne réapparaît jamais
    // sur le cadavre ni sur la relique désormais séparée.
    mereHeart.visible = bossVisible && !dead && !flag("heartCollected") && flag("puzzleSolved");
    if (bossVisible) {
      const mereYaw = dead ? boss.deathYaw : billboardYaw(camera.position, boss.x, boss.z);
      const variant = mereFrameVariant(boss, dead);
      const frame = mereFrames[variant];
      if (mereMesh.material.map !== frame) {
        mereMesh.material.map = frame;
        mereMesh.material.needsUpdate = true;
      }
      mereMesh.material.color.set(boss.flash > 0 ? "#d2d0d0" : "#ffffff");
      if (dead) {
        // La frame dead est déjà affaissée. On la pose sans la dériver ni la
        // faire disparaître, puis on centre ses pixels opaques sur le boss.
        mereMesh.rotation.set(-Math.PI / 2, mereYaw, 0, "YXZ");
        const bounds = MERE_BILLBOARD.deadOpaqueBounds;
        const centerX = (bounds[0] + bounds[2] + 1) / 2;
        const centerY = (bounds[1] + bounds[3] + 1) / 2;
        const offset = new THREE.Vector3(
          (centerX - 32) / 64 * MERE_BILLBOARD.width,
          (40 - centerY) / 80 * MERE_BILLBOARD.height,
          0
        ).applyEuler(mereMesh.rotation);
        mereMesh.position.set(boss.x - offset.x, BOSS_HAND_BASE_Y, boss.z - offset.z);
        hideBossHands();
        hideTelegraphs();
      } else {
        mereMesh.rotation.set(0, mereYaw, 0);
        mereMesh.position.set(boss.x, MERE_BILLBOARD.height / 2, boss.z);
        const heartPixel = MISSION1_MERE_HEART_PIXELS[variant];
        if (!heartPixel) throw new Error("Ancrage cœur absent pour la frame de Mère : " + variant);
        const heartLocalX = (heartPixel[0] + 0.5 - 32) / 64 * MERE_BILLBOARD.width;
        const heartLocalY = (0.5 - (heartPixel[1] + 0.5) / 80) * MERE_BILLBOARD.height;
        mereHeart.position.set(
          boss.x + Math.cos(mereYaw) * heartLocalX + Math.sin(mereYaw) * 0.08,
          mereMesh.position.y + heartLocalY,
          boss.z - Math.sin(mereYaw) * heartLocalX + Math.cos(mereYaw) * 0.08
        );
        mereHeart.material.opacity = animationEnabled ? 0.72 + Math.sin(time * 5) * 0.16 : 0.82;
        updateTelegraphVisuals();
        updateBossHandVisuals();
      }
    } else {
      hideTelegraphs();
      hideBossHands();
    }
  }

  function updateBossHandVisuals() {
    // Les bras sont maintenant dans les frames 64 × 80. Les groups 3D restent
    // disponibles via getBossHands(), sans jamais se superposer aux sprites.
    hideBossHands();
  }

  function updateTelegraphVisuals() {
    hideTelegraphs();
    const boss = state.boss;
    if (state.zone !== "arena" || boss.state !== "windup" || !boss.attack) return;
    const attack = boss.attack;
    if (attack.type === "sweep") {
      telegraphs.sweep.visible = true;
      telegraphs.sweep.position.x = boss.x;
      telegraphs.sweep.position.z = boss.z;
      telegraphs.sweep.rotation.z = -attack.angle;
    } else if (attack.type === "embrace") {
      telegraphs.embrace.visible = true;
      telegraphs.embrace.position.x = boss.x;
      telegraphs.embrace.position.z = boss.z;
    } else if (attack.type === "groundSlam") {
      attack.hands.forEach((hand, index) => {
        const mesh = telegraphs.groundSlam[index];
        mesh.visible = true;
        mesh.position.x = hand.x;
        mesh.position.z = hand.z;
      });
    } else if (attack.type === "rain") {
      attack.circles.forEach((circle, index) => {
        const mesh = telegraphs.rain[index];
        mesh.visible = true;
        mesh.position.x = circle.x;
        mesh.position.z = circle.z;
      });
    } else if (attack.type === "fireline") {
      const dx = attack.x2 - attack.x1;
      const dz = attack.z2 - attack.z1;
      const length = Math.hypot(dx, dz);
      telegraphs.fireline.visible = true;
      telegraphs.fireline.position.set((attack.x1 + attack.x2) / 2, 0.07, (attack.z1 + attack.z2) / 2);
      telegraphs.fireline.scale.set(1, 1, Math.max(0.1, length));
      telegraphs.fireline.rotation.y = Math.atan2(dx, dz);
    }
  }

  function getNearestTelegraph() {
    if (state.zone === "arena" && state.boss.state === "windup" && state.boss.attack) return { type: state.boss.attack.type, source: "boss" };
    let nearest = null;
    let distance = Infinity;
    enemyViews.forEach((actor) => {
      if (actor.zone !== state.zone || actor.state !== "telegraph") return;
      const current = Math.hypot(camera.position.x - actor.mesh.position.x, camera.position.z - actor.mesh.position.z);
      if (current < distance) {
        nearest = { type: "rodeur", source: actor.id };
        distance = current;
      }
    });
    return nearest;
  }

  function getThreatLevel() {
    let threat = 0;
    enemyViews.forEach((actor) => {
      if (actor.zone !== state.zone || !living(actor) || actor.state === "idle") return;
      const distance = Math.hypot(camera.position.x - actor.mesh.position.x, camera.position.z - actor.mesh.position.z);
      threat = Math.max(threat, clampNumber(1 - distance / RODEUR_AGGRO_RANGE, 0, 1));
    });
    if (state.zone === "arena" && !flag("bossDefeated") && !["dormant", "intro"].includes(state.boss.state)) threat = Math.max(threat, 0.85);
    return threat;
  }

  function getHudState(yaw = 0) {
    const guidance = getGuidanceTarget();
    let marker = "";
    if (guidance) {
      const dx = guidance.x - camera.position.x;
      const dz = guidance.z - camera.position.z;
      const distance = Math.hypot(dx, dz);
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const forward = dx * forwardX + dz * forwardZ;
      const right = dx * rightX + dz * rightZ;
      const arrow = Math.abs(forward) > Math.abs(right) ? (forward >= 0 ? "↑" : "↓") : (right >= 0 ? "→" : "←");
      marker = `${guidance.label} · ${Math.round(distance)} M ${arrow}`;
    }
    const bossVisible = state.zone === "arena" && !flag("bossDefeated") && state.boss.state !== "dormant";
    return {
      objective: getObjective(),
      marker,
      progress: getProgress(),
      activeTime: state.activeTime,
      activeTimeLabel: formatTime(state.activeTime),
      bossTimeLabel: formatTime(state.bossTime),
      bossFightDurationLabel: formatTime(state.bossFightDuration),
      riteTimeLabel: formatTime(state.riteTime),
      zone: state.zone,
      zoneTitle: MISSION1_ZONE_DEFINITIONS[state.zone].title,
      maxHp: state.player.maxHp,
      fioles: state.player.fioles,
      healTimer: state.player.healTimer,
      dashUnlocked: state.player.dashUnlocked,
      dashCooldown: state.player.dashCooldown,
      hidden: state.player.hidden,
      pursuit: Boolean(state.pursuit),
      bossVisible,
      bossHp: state.boss.hp,
      bossMaxHp: state.boss.maxHp,
      bossPhase: state.boss.phase,
      stats: getStats()
    };
  }

  // ---------- Sound design : surfaces et sources sonores visibles ----------
  // Ce mapping ne change aucune texture ni aucune collision. Les routes visibles
  // utilisent road-cobbles (pierre) ; les autres planchers génériques visibles
  // utilisent ground-mud (boue), y compris dans les intérieurs et l’arène.
  function audioPointInRect(x, z, cx, cz, width, depth) {
    return Math.abs(x - cx) <= width / 2 + 0.0001 && Math.abs(z - cz) <= depth / 2 + 0.0001;
  }

  function getAudioSurface(position = camera.position, zoneId = state.zone) {
    const x = position && Number.isFinite(position.x) ? position.x : camera.position.x;
    const z = position && Number.isFinite(position.z) ? position.z : camera.position.z;
    if (zoneId === "village") {
      const mainRoad = audioPointInRect(x, z, 0, -2, 7.4, 96);
      const square = audioPointInRect(x, z, 0, -14, 14, 44);
      const millPathFirst = audioPointInRect(x, z, 2.5, -27, 7, 3.6);
      const millPathOnward = audioPointInRect(x, z, 4.4, -39.9, 3.6, 22.2);
      const millPathJoint = audioPointInRect(x, z, 6.1, -27.9, 0.2, 1.8);
      if (mainRoad || square || millPathFirst || millPathOnward || millPathJoint) return "stone";
      return "mud";
    }
    if (zoneId === "millPath") return audioPointInRect(x, z, 40, -20, 7.4, 260) ? "stone" : "mud";
    // buildGenericZone dessine ground-mud sous les maisons, la chapelle,
    // le moulin intérieur et l’arène. Ne pas leur attribuer une matière audio
    // que le joueur ne voit pas ; les autres samples restent disponibles.
    return "mud";
  }

  function isOutdoorZone(zoneId = state.zone) {
    if (zoneId === "village") return true;
    const zone = MISSION1_ZONE_DEFINITIONS[zoneId];
    return Boolean(zone && zone.outdoor);
  }

  function getFireSources(zoneId = state.zone) {
    const zone = MISSION1_ZONE_DEFINITIONS[zoneId];
    if (!zone) return [];
    if (zoneId === "village") {
      return FIRE_SPRITES.map((fire) => ({ x: fire.x, z: fire.z, volume: 1, kind: "fire" }));
    }
    const sources = [];
    (zone.hazards || []).forEach((hazard) => {
      if (hazard.type !== "flames") return;
      for (let index = 0; index < 10; index += 1) {
        sources.push({ x: hazard.x - hazard.width / 2 + 0.5 + index, z: hazard.z, volume: 1, kind: "fire" });
      }
    });
    if (["house1", "house2", "house3", "chapel"].includes(zoneId)) {
      const [cx, cz] = zone.center;
      const wallX = zone.width / 2 - 0.30;
      [-1, 1].forEach((side) => {
        [-zone.depth / 4, zone.depth / 4].forEach((offset) => {
          sources.push({ x: cx + side * (wallX - 0.20), z: cz + offset, volume: 0.22, kind: "candle" });
        });
      });
    }
    // Les flammes des modèles existants ont aussi une source audio. Les cônes
    // intérieur et extérieur d’une même bougie ne forment qu’une seule source.
    [...(zone.rects || []), ...(zone.obstacles || [])].forEach((model) => {
      let offsets = [];
      let volume = 0.22;
      let kind = "candle";
      if (model.kind === "altar") offsets = [-0.82, 0.82];
      else if (model.kind === "candles") offsets = [-0.25, 0, 0.25];
      else if (model.kind === "fire" || model.kind === "flame") {
        offsets = [0];
        volume = 1;
        kind = "fire";
      }
      if (!offsets.length || model.targetId || model.visual === false) return;
      const yaw = model.yaw || 0;
      const scale = Number.isFinite(model.scale) ? model.scale : 1;
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      offsets.forEach((offset) => {
        const x = offset * scale;
        sources.push({ x: model.x + x * cos, z: model.z - x * sin, volume, kind });
      });
    });
    return sources;
  }

  const api = {
    clampPlayer,
    reset,
    respawn,
    update,
    movePlayer,
    playerAttack,
    spawnHitFeedback,
    getHitParticles: () => hitParticles,
    interact,
    completeDialogue,
    notifyVillageInteraction,
    getNearestInteraction,
    getTargetTransform,
    getZoneGeometry: () => {
      const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
      return {
        rects: getZoneRects(zone),
        obstacles: getZoneObstacles(zone),
        walkableRects: zone.walkableRects || []
      };
    },
    getObjective,
    getProgress,
    getStats,
    getAudioSurface,
    isOutdoorZone,
    getFireSources,
    getHudState,
    getNearestTelegraph,
    getThreatLevel,
    setActive,
    getCampaignHandoff: (runtime = {}) => {
      const hp = Number.isFinite(runtime.hp) ? Math.max(1, Math.min(state.player.maxHp, Math.round(runtime.hp))) : state.player.maxHp;
      const flasks = Number.isFinite(runtime.flasks) ? Math.max(0, Math.min(2, Math.round(runtime.flasks))) : state.player.fioles;
      return {
        progression: {
          version: 2,
          mission1Complete: flag("endingSeen"),
          riteDone: flag("riteDone"),
          dashUnlocked: state.player.dashUnlocked,
          waxKey: flag("waxKey"),
          maxHp: state.player.maxHp,
          recoveredRelics: [...state.inventory],
          completedRites: flag("riteDone") ? ["sang"] : [],
          monasteryGateOpen: false
        },
        runtime: { version: 1, hp, maxHp: state.player.maxHp, flasks }
      };
    },
    drainEvents,
    queueDash,
    requestHeal,
    clearRequestedActions: () => { state.player.dashRequested = false; },
    notifyDamage,
    canTakeDamage,
    isDashing: () => state.player.dashTimer > 0,
    getMaxHp: () => state.player.maxHp,
    getFioles: () => state.player.fioles,
    onLanternChanged: (enabled) => {
      state.lanternOn = Boolean(enabled);
      if (!enabled && state.zone === "house1" && flag("house1Lamp")) setFlag("lanternTutorial");
    },
    getState: () => state,
    getZoneGroups: () => zoneGroups,
    getPursuitView: () => pursuitView,
    getTargetViews: () => targetViews,
    getEnemyViews: () => enemyViews,
    getBossMesh: () => mereMesh,
    getBossHeart: () => mereHeart,
    getBossHands: () => bossHands,
    getMereFrames: () => mereFrames,
    getMereBillboard: () => MERE_BILLBOARD,
    getTelegraphs: () => telegraphs
  };

  MISSION1_ACTIVE = api;
  reset();
  return api;
}
