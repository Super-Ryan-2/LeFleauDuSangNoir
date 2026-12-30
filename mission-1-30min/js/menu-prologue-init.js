function init() {
  const byId = (id) => document.getElementById(id);
  const mount = byId("game");
  const hud = byId("hud");
  const objective = byId("objective");
  const reticle = byId("reticle");
  const interactionPrompt = byId("interaction-prompt");
  const startOverlay = byId("start-overlay");
  const helpOverlay = byId("help");
  const lanternStatus = byId("lantern-status");
  const attackWarning = byId("attack-warning");
  const combatMessage = byId("combat-message");
  const witnessSubtitle = byId("witness-subtitle");
  const dialogueElement = byId("dialogue");
  const dialogueTitle = byId("dialogue-title");
  const dialogueText = byId("dialogue-text");
  const closeDialogueButton = byId("close-dialogue");
  const dialogueChoiceContainer = byId("dialogue-choices");
  const menuScreen = byId("menu-screen");
  const newGameButton = byId("new-game");
  const continueGameButton = byId("continue-game");
  const continueGameLabel = continueGameButton ? continueGameButton.querySelector("small") : null;
  const exploreButton = byId("explore-village");
  const mobileGameButton = byId("mobile-game");
  const touchControls = byId("touch-controls");
  const touchMoveZone = byId("touch-move-zone");
  const touchMoveStick = byId("touch-move-stick");
  const touchCameraZone = byId("touch-camera-zone");
  const touchAttackButton = byId("touch-attack");
  const touchInteractButton = byId("touch-interact");
  const touchJumpButton = byId("touch-jump");
  const touchDashButton = byId("touch-dash");
  const touchHealButton = byId("touch-heal");
  const touchLanternButton = byId("touch-lantern");
  const touchPauseButton = byId("touch-pause");
  const menuOptionsButton = byId("menu-options");
  const prologueScreen = byId("prologue-screen");
  const prologueCanvas = byId("prologue-canvas");
  const prologueText = byId("prologue-text");
  const blackout = byId("blackout");
  const pauseScreen = byId("pause-screen");
  const pauseKicker = byId("pause-kicker");
  const resumeButton = byId("resume-game");
  const pauseOptionsButton = byId("pause-options");
  const restartPrologueButton = byId("restart-prologue");
  const resetButton = byId("reset-position");
  const returnMenuButton = byId("return-menu");
  const optionsScreen = byId("options-screen");
  const soundButton = byId("toggle-sound");
  const lanternButton = byId("toggle-lantern");
  const animationButton = byId("toggle-animation");
  const retroButton = byId("toggle-retro");
  const shakeButton = byId("toggle-shake");
  const flickerButton = byId("toggle-flicker");
  const fovRange = byId("fov-range");
  const fovValue = byId("fov-value");
  const subtitleSize = byId("subtitle-size");
  const closeOptionsButton = byId("close-options");
  const grain = byId("grain");
  const fatal = byId("fatal");
  const missionMarker = byId("mission-marker");
  const missionTimer = byId("mission-timer");
  const missionProgress = byId("mission-progress");
  const fioleStatus = byId("fiole-status");
  const dashStatus = byId("dash-status");
  const zoneBanner = byId("zone-banner");
  const bossHud = byId("boss-hud");
  const bossPhase = byId("boss-phase");
  const bossHealthFill = byId("boss-health-fill");
  const pauseStats = byId("pause-stats");
  const devPanel = byId("dev-panel");
  const devWorldLabels = byId("dev-world-labels");
  const devSpeed = byId("dev-speed");
  const devSpeedValue = byId("dev-speed-value");
  const devLanternPower = byId("dev-lantern-power");
  const devLanternPowerValue = byId("dev-lantern-power-value");
  const devLanternDistance = byId("dev-lantern-distance");
  const devLanternDistanceValue = byId("dev-lantern-distance-value");
  const devHealth = byId("dev-health");
  const devHealthValue = byId("dev-health-value");
  const devHealthApply = byId("dev-health-apply");
  const devReset = byId("dev-reset");
  const devStats = byId("dev-stats");
  const devToggleInputs = {
    collisions: byId("dev-toggle-collisions"),
    interactions: byId("dev-toggle-interactions"),
    attacks: byId("dev-toggle-attacks"),
    sword: byId("dev-toggle-sword"),
    pnjs: byId("dev-toggle-pnjs")
  };
  const defaultHelpText = helpOverlay.textContent;
  const mobileHelpText = "Joystick déplacer · Glisser regarder · Épée · E interagir · Saut · Dash · Soin · Lampe · II pause";

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(0.32);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor("#050811", 1);
  renderer.domElement.classList.add("webgl-canvas");
  renderer.domElement.setAttribute("aria-label", "Valmire en sprites 2D dans un monde 3D");
  renderer.domElement.tabIndex = 0;
  mount.insertBefore(renderer.domElement, mount.firstChild);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 110);
  camera.position.set(...PLAYER_START);
  camera.rotation.order = "YXZ";
  const environment = buildEnvironment(scene);
  const arrival = createArrivalSystem(scene, camera, environment);
  const interactions = createVillageInteractionSystem(scene, camera, environment);
  const rodeurs = createRodeurSystem(scene, camera);
  const audio = createAudioSystem();
  const view = createFirstPersonView(scene);
  view.weaponRoot.visible = false;
  const villageObjects = scene.children.filter((object) => object !== view.weaponRoot && object !== view.lanternLight);
  const DEV_DEFAULTS = Object.freeze({ speed: 1, lanternPower: 2.7, lanternDistance: 11 });
  let devSpeedMultiplier = DEV_DEFAULTS.speed;
  const mission1 = createMission1System(scene, camera, {
    villageObjects,
    rodeurs,
    isAttacking: () => attackHitPending,
    getSpeedMultiplier: () => devSpeedMultiplier,
    getAdditionalAttackTargets: () => [
      ...arrival.getAttackTargets(),
      ...interactions.getAttackTargets()
    ]
  });
  arrival.attachInteriors(mission1.getZoneGroups(), mission1);
  const mission = typeof GalliaMission2Campaign !== "undefined"
    ? GalliaMission2Campaign.createCampaignController({
      mission1,
      scene,
      camera,
      legacyAudio: audio,
      getListener: () => ({ position: camera.position, yaw }),
      isAttacking: () => attackHitPending,
      soundEnabled: () => soundEnabled
    })
    : mission1;

  // Cette racine est créée après le snapshot du village : les transitions de zone
  // ne peuvent donc pas masquer les repères de développement avec le décor.
  const devDebugRoot = new THREE.Group();
  devDebugRoot.name = "development-debug-root";
  devDebugRoot.visible = false;
  scene.add(devDebugRoot);
  const devDebugGroups = {};
  ["collisions", "interactions", "attacks", "sword", "pnjs"].forEach((name) => {
    const group = new THREE.Group();
    group.name = `development-${name}`;
    group.visible = false;
    devDebugRoot.add(group);
    devDebugGroups[name] = group;
  });

  const keys = {};
  let mobileMode = false;
  const touchMove = { pointerId: null, centerX: 0, centerY: 0, radius: 40, x: 0, y: 0 };
  const touchCamera = { pointerId: null, x: 0, y: 0 };
  let touchJumpPulse = 0;
  let mode = "menu";
  let pauseReturnMode = "playing";
  let optionsReturnMode = "menu";
  let yaw = 0;
  let pitch = 0;
  let dragging = false;
  let lastPointer = [0, 0];
  let attackRequested = false;
  let attackTime = -10;
  let attackHitPending = false;
  let playerHealth = 100;
  let stepDistance = 0;
  let combatMessageRemaining = 0;
  let witnessSubtitleRemaining = 0;
  let lanternOn = true;
  let animationEnabled = true;
  let retroEnabled = true;
  let soundEnabled = true;
  let shakeEnabled = true;
  const BOSS_SHAKE_DURATION = 0.32;
  const RITE_FADE_SECONDS = 2.4;
  const RITE_BLACK_HOLD_SECONDS = 0.8;
  let bossShakeRemaining = 0;
  let reducedFlicker = false;
  let subtitleLarge = false;
  let dialogue = null;
  let dialoguePages = [];
  let dialoguePageIndex = 0;
  let started = false;
  let arrivalSeen = false;
  let prologueIndex = 0;
  let prologuePanelTime = 0;
  let prologueTime = 0;
  let worldTime = 0;
  let lastPrologueDraw = -1;
  let blackoutRemaining = 0;
  let riteFadeElapsed = 0;
  let nextHeartbeat = 0;
  let nearestFireDistance = 99;
  let nearestFirePan = 0;
  let nearestFireVolume = 1;
  let currentSurface = "mud";
  let nextRodeurBreath = 0;
  let blackoutNext = "start";
  let currentDialogueId = null;
  let dialogueChoicesRoot = null;
  let missionComplete = false;
  let zoneBannerRemaining = 0;
  let devOpen = false;
  // Le panneau et les repères ont des cycles de vie distincts : fermer F3
  // ne doit pas effacer le diagnostic actif pendant la même session.
  let devOverlaysEngaged = false;
  let devReturnStarted = false;
  let devResumePending = false;
  let devLanternIntensity = DEV_DEFAULTS.lanternPower;
  let devLanternRange = DEV_DEFAULTS.lanternDistance;
  let devRefreshRemaining = 0;
  // Brouillon distinct de la santé réelle : le rafraîchissement F3 ne doit
  // jamais réécrire une valeur en cours de saisie ou perdue au changement de focus.
  let devHealthDraft = null;
  let devLabelEntries = [];
  const devOverlayState = { collisions: false, interactions: true, attacks: false, sword: false, pnjs: false };
  const devLabels = new Map();
  const devProjectVector = new THREE.Vector3();
  const devDirectionVector = new THREE.Vector3();
  const devCameraForward = new THREE.Vector3();

  function campaignAvailable() {
    return mission !== mission1 && typeof mission.isMission2 === "function";
  }

  function isMission2Active() {
    return campaignAvailable() && mission.isMission2();
  }

  function currentEyeHeight() {
    return isMission2Active() && typeof mission.getEyeHeight === "function" ? mission.getEyeHeight() : 1.6;
  }

  function syncContinueButton() {
    if (!continueGameButton) return;
    const available = campaignAvailable() && typeof mission.hasSave === "function" && mission.hasSave();
    continueGameButton.disabled = !available;
    if (continueGameLabel) continueGameLabel.textContent = available ? "Mission 2 · sauvegarde locale" : "Aucune sauvegarde";
  }

  function showZoneBanner(title) {
    zoneBanner.textContent = String(title || "").toUpperCase();
    zoneBannerRemaining = title ? 2.2 : 0;
    zoneBanner.classList.toggle("hidden", !title);
  }

  function updateToggle(button, active) {
    button.setAttribute("aria-pressed", String(active));
    button.querySelector(".state").textContent = active ? "OUI" : "NON";
  }

  function resetTouchMove() {
    touchMove.pointerId = null;
    touchMove.x = 0;
    touchMove.y = 0;
    keys.KeyW = false;
    keys.KeyA = false;
    keys.KeyS = false;
    keys.KeyD = false;
    touchMoveStick.style.transform = "translate(0px, 0px)";
  }

  function resetTouchInput() {
    resetTouchMove();
    touchCamera.pointerId = null;
    touchJumpPulse += 1;
  }

  function touchControlActive() {
    return mobileMode && mode === "playing" && started && !dialogue && !devOpen && !devResumePending;
  }

  function updateTouchMove(event) {
    const dx = event.clientX - touchMove.centerX;
    const dy = event.clientY - touchMove.centerY;
    const distance = Math.hypot(dx, dy);
    const scale = distance > touchMove.radius ? touchMove.radius / distance : 1;
    const x = dx * scale;
    const y = dy * scale;
    touchMove.x = x / touchMove.radius;
    touchMove.y = y / touchMove.radius;
    touchMoveStick.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    const deadZone = 0.22;
    keys.KeyW = touchMove.y < -deadZone;
    keys.KeyS = touchMove.y > deadZone;
    keys.KeyA = touchMove.x < -deadZone;
    keys.KeyD = touchMove.x > deadZone;
  }

  function captureTouchPointer(element, event) {
    if (!element.setPointerCapture) return;
    try { element.setPointerCapture(event.pointerId); } catch (_) {}
  }

  function releaseTouchPointer(element, pointerId) {
    if (!element.releasePointerCapture) return;
    try { element.releasePointerCapture(pointerId); } catch (_) {}
  }

  function clearInput() {
    Object.keys(keys).forEach((key) => { keys[key] = false; });
    resetTouchInput();
    dragging = false;
    attackRequested = false;
    attackHitPending = false;
    mission.clearRequestedActions();
  }

  function exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  }

  function hasActiveDevOverlays() {
    return devOverlaysEngaged && Object.values(devOverlayState).some(Boolean);
  }

  function syncDevOverlayVisibility() {
    const visible = mode === "playing" && hasActiveDevOverlays();
    devDebugRoot.visible = visible;
    Object.entries(devDebugGroups).forEach(([name, group]) => {
      group.visible = visible && Boolean(devOverlayState[name]);
    });
    const labelsVisible = visible && devLabels.size > 0
      && (devOverlayState.interactions || devOverlayState.pnjs);
    devWorldLabels.classList.toggle("hidden", !labelsVisible);
  }

  function resetRiteFade() {
    riteFadeElapsed = 0;
    // Effacer la propriété inline rend au blackout classique son opacité CSS
    // opaque ; seul le fondu du rite définit explicitement une opacité partielle.
    blackout.style.opacity = "";
  }

  function syncScreens() {
    const prologueBehindPanel = (mode === "paused" && pauseReturnMode === "prologue")
      || (mode === "options" && optionsReturnMode === "paused" && pauseReturnMode === "prologue");
    menuScreen.classList.toggle("hidden", mode !== "menu");
    prologueScreen.classList.toggle("hidden", mode !== "prologue" && !prologueBehindPanel);
    pauseScreen.classList.toggle("hidden", mode !== "paused");
    restartPrologueButton.classList.toggle("hidden", mobileMode);
    optionsScreen.classList.toggle("hidden", mode !== "options");
    blackout.classList.toggle("hidden", mode !== "blackout" && mode !== "rite-fade");
    hud.classList.toggle("hidden", mode !== "playing" && mode !== "rite-fade" && !(mode === "paused" && pauseReturnMode === "playing"));
    startOverlay.classList.toggle("hidden", !(mode === "playing" && !mobileMode && !started && !dialogue && !devOpen && !devResumePending));
    const helpVisible = mode === "playing" && !dialogue && !devOpen && (started || devResumePending);
    helpOverlay.classList.toggle("hidden", !helpVisible);
    const currentHelpText = mobileMode ? mobileHelpText : defaultHelpText;
    helpOverlay.textContent = devResumePending ? `Clique pour reprendre · ${currentHelpText}` : currentHelpText;
    dialogueElement.classList.toggle("hidden", !(mode === "playing" && dialogue));
    const touchVisible = mobileMode && mode === "playing" && started && !dialogue && !devOpen && !devResumePending;
    touchControls.classList.toggle("hidden", !touchVisible);
    touchInteractButton.textContent = dialogue ? "Suite" : "E";
    touchLanternButton.setAttribute("aria-pressed", String(lanternOn));
    if (mode !== "playing" || dialogue || devOpen) attackWarning.classList.add("hidden");
    const reticleVisible = mode === "playing" && started && !dialogue && !devOpen;
    reticle.classList.toggle("hidden", !reticleVisible);
    if (!reticleVisible) {
      reticle.classList.remove("is-interactable");
      reticle.setAttribute("data-interaction", "");
      interactionPrompt.textContent = "";
    }
    grain.classList.toggle("hidden", !retroEnabled || mode === "blackout" || mode === "rite-fade" || mode === "prologue");
    lanternStatus.textContent = lanternOn ? "LANTERNE · ALLUMÉE" : "LANTERNE · ÉTEINTE";
    devPanel.classList.toggle("hidden", !devOpen);
    syncDevOverlayVisibility();
    document.body.classList.toggle("mode-mobile", mobileMode);
    document.body.classList.toggle("large-subtitles", subtitleLarge);
    document.body.classList.toggle("reduced-flicker", reducedFlicker);
    document.body.classList.toggle("dev-open", devOpen);
    document.body.setAttribute("data-mode", mode);
  }

  function ensureAudio() {
    const legacy = audio.ensure();
    const mission2 = campaignAvailable() && typeof mission.ensureAudio === "function" ? mission.ensureAudio() : false;
    return Boolean(legacy || mission2);
  }

  function playBell() {
    audio.playBell();
  }

  function playHeartbeat() {
    audio.playHeartbeat();
  }

  function playDoorSlam(closedCount = 1) {
    audio.playDoorSlam(closedCount);
  }

  function spatialAudioOptions(position, maximum = 14) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return { maxDistance: maximum };
    const dx = position.x - camera.position.x;
    const dz = position.z - camera.position.z;
    const distance = Math.hypot(dx, dz);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const side = distance > 0.0001 ? (dx * rightX + dz * rightZ) / distance : 0;
    const pan = clampNumber(side * Math.min(1, distance / 2), -1, 1);
    return { distance, pan, maxDistance: maximum };
  }

  function eventAudioPosition(event) {
    if (event && (event.source === "boss" || String(event.type || "").startsWith("boss"))) {
      const boss = mission.getState().boss;
      return boss && Number.isFinite(boss.x) && Number.isFinite(boss.z) ? boss : null;
    }
    if (!event || !event.id) return null;
    const actor = mission.getEnemyViews().get(event.id);
    if (actor) return actor.mesh.position;
    if (isMission2Active()) return null;
    const target = arrival.getAttackTargets().find((item) => item.id === event.id);
    if (target) return target.position;
    const match = /^arrival-villager-(\d+)$/.exec(event.id);
    if (match) {
      const index = Number(match[1]);
      const exterior = arrival.actors[index];
      if (exterior) return exterior.mesh.position;
      const interior = arrival.getInteriorActors().find((entry) => entry.index === index);
      if (interior) return interior.mesh.position;
    }
    return null;
  }

  function updateNearestFire(zoneId = mission.getState().zone) {
    const sources = typeof mission.getFireSources === "function"
      ? mission.getFireSources(zoneId)
      : zoneId === "village" ? FIRE_SPRITES : [];
    let nearest = null;
    let nearestDistance = Infinity;
    sources.forEach((source) => {
      const distance = Math.hypot(camera.position.x - source.x, camera.position.z - source.z);
      if (distance < nearestDistance) {
        nearest = source;
        nearestDistance = distance;
      }
    });
    if (!nearest) {
      nearestFireDistance = 99;
      nearestFirePan = 0;
      nearestFireVolume = 1;
      return;
    }
    nearestFireDistance = nearestDistance;
    nearestFirePan = spatialAudioOptions(nearest, 9).pan || 0;
    nearestFireVolume = Number.isFinite(nearest.volume) ? nearest.volume : 1;
  }

  function playVillagerArrivalCries() {
    const candidates = arrival.actors
      .filter((actor) => !actor.hidden && actor.hp > 0 && actor.mesh.visible)
      .map((actor) => ({
        actor,
        distance: Math.hypot(camera.position.x - actor.mesh.position.x, camera.position.z - actor.mesh.position.z)
      }))
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 3);
    candidates.forEach((entry, index) => {
      audio.playVillagerCry(index % 3, {
        ...spatialAudioOptions(entry.actor.mesh.position, 18),
        delay: 0.12 + index * 0.17
      });
    });
  }

  function updateRodeurBreath(time) {
    if (time < nextRodeurBreath) return;
    const zone = mission.getState().zone;
    let nearest = null;
    let nearestDistance = Infinity;
    mission.getEnemyViews().forEach((actor) => {
      if (actor.zone !== zone || actor.hp <= 0 || actor.state === "dead" || actor.state === "dormant") return;
      const distance = Math.hypot(camera.position.x - actor.mesh.position.x, camera.position.z - actor.mesh.position.z);
      if (distance <= 7 && distance < nearestDistance) {
        nearest = actor;
        nearestDistance = distance;
      }
    });
    if (!nearest) {
      nextRodeurBreath = time + 0.5;
      return;
    }
    audio.playRodeurBreath(spatialAudioOptions(nearest.mesh.position, 7));
    const phase = nearest.definition && Number.isFinite(nearest.definition.phase) ? nearest.definition.phase : 0;
    nextRodeurBreath = time + 3.8 + (phase % 3) * 0.35;
  }

  function updateAudio(time, nearestFireDistance = 99) {
    if (isMission2Active()) {
      // Le runtime M2 pilote son propre mix. Les boucles legacy sont coupées,
      // tandis que ses relais ponctuels (pas, épée, impact) restent audibles.
      audio.update(time, "mission2", 99, 0, { outdoor: false, firePan: 0, fireVolume: 0 });
      return;
    }
    let audioMode = mode;
    if (mode === "options") audioMode = optionsReturnMode === "menu" ? "menu" : "paused";
    if (mode === "paused") audioMode = pauseReturnMode === "prologue" ? "prologue" : "paused";
    // Le fondu du rite réutilise le niveau sonore du blackout existant, sans
    // ajouter de nouveau cue ni modifier le mixage de audio-system.js.
    if (mode === "rite-fade") audioMode = "blackout";
    const zone = mission.getState().zone;
    const outdoor = typeof mission.isOutdoorZone === "function" ? mission.isOutdoorZone(zone) : zone === "village";
    audio.update(time, audioMode, nearestFireDistance, Math.max(rodeurs.getThreatLevel(), mission.getThreatLevel()), {
      outdoor,
      firePan: nearestFirePan,
      fireVolume: nearestFireVolume
    });
  }

  function updateHealthView() {
    const maximum = mission ? mission.getMaxHp() : 100;
    view.updateBlood(playerHealth, maximum);
  }

  function clearDevGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[group.children.length - 1];
      group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => material.dispose());
      }
    }
  }

  function clearDevLabels() {
    devLabels.forEach((label) => {
      if (label.parentNode === devWorldLabels) devWorldLabels.removeChild(label);
    });
    devLabels.clear();
    devLabelEntries = [];
  }

  function clearDevDebug() {
    Object.values(devDebugGroups).forEach(clearDevGroup);
    Object.values(devDebugGroups).forEach((group) => { group.visible = false; });
    devDebugRoot.visible = false;
    clearDevLabels();
    devWorldLabels.classList.add("hidden");
  }

  function devLine(group, points, color) {
    if (points.length < 2) return null;
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    line.renderOrder = 2002;
    group.add(line);
    return line;
  }

  function devCircle(group, x, z, radius, color, y = 0.09, segments = 32) {
    const points = [];
    for (let index = 0; index <= segments; index += 1) {
      const angle = index / segments * Math.PI * 2;
      points.push(new THREE.Vector3(x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius));
    }
    return devLine(group, points, color);
  }

  function devSector(group, x, z, direction, radius, halfAngle, color, y = 0.11) {
    const length = Math.hypot(direction.x, direction.z);
    if (length <= 0.0001 || radius <= 0) return null;
    const centerAngle = Math.atan2(direction.x / length, direction.z / length);
    const points = [new THREE.Vector3(x, y, z)];
    for (let index = 0; index <= 20; index += 1) {
      const angle = centerAngle - halfAngle + index / 20 * halfAngle * 2;
      points.push(new THREE.Vector3(x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius));
    }
    points.push(new THREE.Vector3(x, y, z));
    return devLine(group, points, color);
  }

  function devBox(group, x, y, z, width, height, depth, yaw, color) {
    const material = new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: 0.58,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2001;
    group.add(mesh);
    return mesh;
  }

  function devBoxHelper(group, object, color) {
    const helper = new THREE.BoxHelper(object, color);
    helper.material.transparent = true;
    helper.material.opacity = 0.72;
    helper.material.depthTest = false;
    helper.material.depthWrite = false;
    helper.renderOrder = 2003;
    group.add(helper);
    return helper;
  }

  function devTargetVisible(target, flags) {
    const visible = (target.visibleIf || []).every((name) => Boolean(flags[name]));
    const hidden = (target.hiddenIf || []).some((name) => Boolean(flags[name]));
    return visible && !hidden;
  }

  function getDevSnapshot() {
    if (isMission2Active()) return mission.getDevSnapshot();
    const state = mission.getState();
    const zone = MISSION1_ZONE_DEFINITIONS[state.zone];
    const targets = [...mission.getTargetViews().values()]
      .filter((view) => view.zone === state.zone && devTargetVisible(view.target, state.flags))
      .map((view) => {
        const transform = mission.getTargetTransform(view.target);
        return {
          id: view.target.id,
          label: view.target.label,
          x: transform.x,
          y: transform.aimY,
          z: transform.z,
          radius: transform.radius,
          size: view.target.size,
          accessX: transform.accessX,
          accessZ: transform.accessZ,
          automatic: transform.automatic
        };
      });
    if (state.zone === "village") {
      interactions.targets.forEach((target) => {
        targets.push({
          id: target.id,
          label: target.label,
          x: target.position[0],
          y: target.aimY,
          z: target.position[2],
          radius: target.radius,
          size: 1.15,
          accessX: target.position[0],
          accessZ: target.position[2],
          automatic: false
        });
      });
    }
    const enemies = [...mission.getEnemyViews().values()]
      .filter((actor) => actor.zone === state.zone && actor.state !== "dormant")
      .map((actor) => ({
        actor,
        id: actor.id,
        living: actor.hp > 0 && actor.state !== "dead",
        x: actor.mesh.position.x,
        y: actor.mesh.position.y,
        z: actor.mesh.position.z,
        radius: actor.radius,
        width: actor.width,
        height: actor.height,
        state: actor.state,
        forward: actor.forward,
        lockedForward: actor.lockedForward,
        visible: actor.mesh.visible
      }));
    return { state, zone, targets, enemies, boss: state.boss, geometry: mission.getZoneGeometry() };
  }

  function syncDevLabels(entries) {
    const wanted = new Set(entries.map((entry) => entry.key));
    devLabels.forEach((label, key) => {
      if (wanted.has(key)) return;
      if (label.parentNode === devWorldLabels) devWorldLabels.removeChild(label);
      devLabels.delete(key);
    });
    entries.forEach((entry) => {
      if (devLabels.has(entry.key)) return;
      const label = document.createElement("span");
      label.classList.add("dev-world-label");
      label.textContent = `#${entry.id}`;
      devWorldLabels.appendChild(label);
      devLabels.set(entry.key, label);
    });
    devLabelEntries = entries;
  }

  function updateDevLabelPositions() {
    if (!devOverlaysEngaged || mode !== "playing" || devLabelEntries.length === 0) return;
    if (!devOverlayState.interactions && !devOverlayState.pnjs) return;
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    camera.updateMatrixWorld();
    devCameraForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    devLabelEntries.forEach((entry) => {
      const label = devLabels.get(entry.key);
      if (!label) return;
      devDirectionVector.set(entry.x - camera.position.x, entry.y - camera.position.y, entry.z - camera.position.z);
      const distance = devDirectionVector.length();
      devProjectVector.set(entry.x, entry.y, entry.z).project(camera);
      const visible = distance <= entry.maxDistance && devDirectionVector.dot(devCameraForward) > 0
        && devProjectVector.z > -1 && devProjectVector.z < 1
        && Math.abs(devProjectVector.x) <= 1 && Math.abs(devProjectVector.y) <= 1;
      label.style.display = visible ? "block" : "none";
      if (!visible) return;
      label.style.left = `${(devProjectVector.x * 0.5 + 0.5) * width}px`;
      label.style.top = `${(-devProjectVector.y * 0.5 + 0.5) * height}px`;
    });
  }

  function rebuildMission2DevDebug(snapshot, labelEntries) {
    const content = GalliaMission2Content;
    const state = snapshot.state;
    const boss = snapshot.boss;
    const resonators = state.zone === "arena" && boss && Array.isArray(boss.resonators) ? boss.resonators : [];
    const livingResonators = resonators.filter((resonator) => resonator.active && !boss.dead);

    if (devOverlayState.collisions) {
      const group = devDebugGroups.collisions;
      (snapshot.geometry.walls || []).forEach((wall) => {
        devBox(group, wall.x, wall.y + wall.h / 2, wall.z, wall.w, wall.h, wall.d, 0, "#90827e");
      });
      (snapshot.geometry.floors || []).forEach((floor) => {
        devBox(group, floor.x, floor.y - 0.09, floor.z, floor.w, 0.18, floor.d, 0, "#646b6a");
      });
      snapshot.enemies.filter((entry) => entry.living).forEach((entry) => {
        devCircle(group, entry.x, entry.z, entry.radius, "#90827e", entry.y + 0.12);
      });
      livingResonators.forEach((resonator) => {
        devCircle(group, resonator.x, resonator.z, resonator.radius, "#90827e", resonator.y + 0.12);
      });
      if (state.zone === "arena" && boss && !boss.dead && boss.state !== "dormant") {
        devCircle(group, boss.x, boss.z, boss.radius, "#90827e", boss.y + 0.12);
      }
      devCircle(group, camera.position.x, camera.position.z, content.player.radius, "#d2d0d0", camera.position.y - content.player.eyeHeight + 0.12);
    }

    if (devOverlayState.interactions) {
      snapshot.targets.forEach((target) => {
        devCircle(devDebugGroups.interactions, target.accessX, target.accessZ, target.radius, "#afafb5", target.y + 0.10);
        labelEntries.push({
          key: `interaction:${target.id}`,
          id: target.id,
          x: target.x,
          y: target.y + 0.35,
          z: target.z,
          maxDistance: 40
        });
      });
    }

    if (devOverlayState.attacks) {
      const group = devDebugGroups.attacks;
      snapshot.enemies.filter((entry) => entry.living).forEach((entry) => {
        const definition = content.enemies[entry.actor.type] || {};
        const range = Number.isFinite(definition.attackRange) ? definition.attackRange : 2;
        devCircle(group, entry.x, entry.z, range, "#c84c1d", entry.y + 0.12);
        if (entry.state === "telegraph") {
          devSector(group, entry.x, entry.z, entry.forward, range, Math.PI / 3, "#c84c1d", entry.y + 0.13);
        }
      });
      if (state.zone === "arena" && boss && boss.state === "windup" && boss.currentAttack) {
        const attack = boss.currentAttack;
        if (attack.type === "wave") {
          devCircle(group, boss.x, boss.z, content.boss.waveRadius, "#c84c1d", boss.y + 0.14);
        } else if (attack.type === "bell") {
          devCircle(group, attack.targetX, attack.targetZ, content.boss.bellRadius, "#c84c1d", attack.targetY + 0.14);
        } else if (attack.type === "lance") {
          devLine(group, [
            new THREE.Vector3(attack.originX, boss.y + 0.14, attack.originZ),
            new THREE.Vector3(attack.targetX, attack.targetY + 0.14, attack.targetZ)
          ], "#c84c1d");
        }
      }
    }

    if (devOverlayState.sword) {
      const group = devDebugGroups.sword;
      devBoxHelper(group, view.sword, "#d2d0d0");
      devSector(group, camera.position.x, camera.position.z,
        { x: -Math.sin(yaw), z: -Math.cos(yaw) },
        content.player.swordRange, content.player.swordArcDegrees * Math.PI / 360, "#d2d0d0",
        camera.position.y - content.player.eyeHeight + 0.15);
    }

    if (devOverlayState.pnjs) {
      const group = devDebugGroups.pnjs;
      snapshot.enemies.forEach((entry) => {
        if (!entry.visible) return;
        devBox(group, entry.x, entry.y + entry.height / 2, entry.z, entry.width, entry.height, 0.24, entry.actor.yaw || 0, "#90827e");
        labelEntries.push({ key: `pnj:${entry.id}`, id: entry.id, x: entry.x, y: entry.y + entry.height + 0.25, z: entry.z, maxDistance: 28 });
      });
      livingResonators.forEach((resonator) => {
        devBox(group, resonator.x, resonator.y + resonator.height / 2, resonator.z, resonator.radius * 2, resonator.height, 0.24, 0, "#90827e");
        labelEntries.push({ key: `pnj:${resonator.id}`, id: resonator.id, x: resonator.x, y: resonator.y + resonator.height + 0.25, z: resonator.z, maxDistance: 32 });
      });
      if (state.zone === "arena" && boss && !boss.dead && boss.state !== "dormant") {
        devBox(group, boss.x, boss.y + boss.height / 2, boss.z, boss.radius * 2, boss.height, 0.35, 0, "#90827e");
        labelEntries.push({ key: "pnj:choeur-ecorche", id: "choeur-ecorche", x: boss.x, y: boss.y + boss.height + 0.25, z: boss.z, maxDistance: 36 });
      }
    }
  }

  function rebuildDevDebug() {
    const snapshot = getDevSnapshot();
    const { state, zone } = snapshot;
    Object.values(devDebugGroups).forEach(clearDevGroup);
    Object.entries(devDebugGroups).forEach(([name, group]) => { group.visible = Boolean(devOverlayState[name]); });
    scene.updateMatrixWorld(true);
    const labelEntries = [];

    if (isMission2Active()) {
      rebuildMission2DevDebug(snapshot, labelEntries);
      syncDevLabels(labelEntries);
      syncDevPanel(snapshot);
      syncDevOverlayVisibility();
      updateDevLabelPositions();
      return;
    }

    if (devOverlayState.collisions) {
      const group = devDebugGroups.collisions;
      if (zone.existingEnvironment) {
        HOUSE_COLLIDERS.forEach((house) => {
          devBox(group, house.x, 1.5, house.z, house.halfX * 2, 3, house.halfZ * 2, house.yaw, "#90827e");
        });
        OBSTACLES.forEach((obstacle) => devCircle(group, obstacle.x, obstacle.z, obstacle.r, "#90827e"));
        devLine(group, [
          new THREE.Vector3(PLAYER_BOUNDS.minX, 0.07, PLAYER_BOUNDS.minZ),
          new THREE.Vector3(PLAYER_BOUNDS.maxX, 0.07, PLAYER_BOUNDS.minZ),
          new THREE.Vector3(PLAYER_BOUNDS.maxX, 0.07, PLAYER_BOUNDS.maxZ),
          new THREE.Vector3(PLAYER_BOUNDS.minX, 0.07, PLAYER_BOUNDS.maxZ),
          new THREE.Vector3(PLAYER_BOUNDS.minX, 0.07, PLAYER_BOUNDS.minZ)
        ], "#646b6a");
        [-APPROACH_HALF_WIDTH, APPROACH_HALF_WIDTH].forEach((x) => {
          devLine(group, [
            new THREE.Vector3(x, 0.07, VILLAGE_ENTRY_Z),
            new THREE.Vector3(x, 0.07, PLAYER_BOUNDS.maxZ)
          ], "#646b6a");
        });
      } else {
        const [cx, cz] = zone.center;
        const wallHeight = zone.outdoor ? 1.6 : 2.5;
        snapshot.geometry.rects.forEach((rect) => {
          devBox(group, rect.x, wallHeight / 2, rect.z, rect.w, wallHeight, rect.d, 0, "#90827e");
        });
        snapshot.geometry.obstacles.forEach((obstacle) => devCircle(group, obstacle.x, obstacle.z, obstacle.r, "#90827e"));
        const boundaryRects = snapshot.geometry.walkableRects.length
          ? snapshot.geometry.walkableRects
          : [{ x: cx, z: cz, w: zone.width, d: zone.depth }];
        boundaryRects.forEach((rect) => {
          devLine(group, [
            new THREE.Vector3(rect.x - rect.w / 2, 0.07, rect.z - rect.d / 2),
            new THREE.Vector3(rect.x + rect.w / 2, 0.07, rect.z - rect.d / 2),
            new THREE.Vector3(rect.x + rect.w / 2, 0.07, rect.z + rect.d / 2),
            new THREE.Vector3(rect.x - rect.w / 2, 0.07, rect.z + rect.d / 2),
            new THREE.Vector3(rect.x - rect.w / 2, 0.07, rect.z - rect.d / 2)
          ], "#646b6a");
        });
        if (zone.arenaRadius) devCircle(group, cx, cz, zone.arenaRadius, "#646b6a", 0.08);
      }
      snapshot.enemies.filter((entry) => entry.living).forEach((entry) => {
        devCircle(group, entry.x, entry.z, entry.radius, "#90827e");
      });
      if (state.zone === "arena" && state.boss.state !== "dormant" && !state.flags.bossDefeated) {
        devCircle(group, state.boss.x, state.boss.z, 0.62, "#90827e");
      }
      devCircle(group, camera.position.x, camera.position.z, PLAYER_COLLISION_RADIUS, "#d2d0d0", 0.12);
    }

    if (devOverlayState.interactions) {
      snapshot.targets.forEach((target) => {
        devCircle(devDebugGroups.interactions, target.accessX, target.accessZ, target.radius, "#afafb5", 0.10);
        labelEntries.push({
          key: `interaction:${target.id}`,
          id: target.id,
          x: target.x,
          y: target.y + 0.35,
          z: target.z,
          maxDistance: 40
        });
      });
    }

    if (devOverlayState.attacks) {
      const group = devDebugGroups.attacks;
      snapshot.enemies.filter((entry) => entry.living).forEach((entry) => {
        devCircle(group, entry.x, entry.z, RODEUR_AGGRO_RANGE, "#646b6a", 0.075);
        devCircle(group, entry.x, entry.z, RODEUR_ATTACK_RANGE, "#c84c1d", 0.12);
        if (entry.state === "telegraph") {
          devSector(group, entry.x, entry.z, entry.lockedForward, RODEUR_ATTACK_RANGE, Math.PI / 3, "#c84c1d", 0.13);
        }
      });
      if (state.zone === "arena" && state.boss.state === "windup" && state.boss.attack) {
        const attack = state.boss.attack;
        if (attack.type === "sweep") {
          devSector(group, state.boss.x, state.boss.z, { x: attack.nx, z: attack.nz }, attack.range, 0.95, "#c84c1d", 0.14);
        } else if (attack.type === "rain") {
          attack.circles.forEach((circle) => devCircle(group, circle.x, circle.z, circle.r, "#c84c1d", 0.14));
        } else if (attack.type === "groundSlam") {
          attack.hands.forEach((hand) => devCircle(group, hand.x, hand.z, hand.r, "#c84c1d", 0.14));
        } else if (attack.type === "fireline") {
          const dx = attack.x2 - attack.x1;
          const dz = attack.z2 - attack.z1;
          const length = Math.hypot(dx, dz) || 1;
          const nx = -dz / length * 0.65;
          const nz = dx / length * 0.65;
          [-1, 0, 1].forEach((side) => {
            devLine(group, [
              new THREE.Vector3(attack.x1 + nx * side, 0.14, attack.z1 + nz * side),
              new THREE.Vector3(attack.x2 + nx * side, 0.14, attack.z2 + nz * side)
            ], "#c84c1d");
          });
        }
      }
    }

    if (devOverlayState.sword) {
      const group = devDebugGroups.sword;
      devBoxHelper(group, view.sword, "#d2d0d0");
      devSector(group, camera.position.x, camera.position.z,
        { x: -Math.sin(yaw), z: -Math.cos(yaw) },
        PLAYER_SWORD_RANGE, PLAYER_SWORD_ARC_DEGREES * Math.PI / 360, "#d2d0d0", 0.15);
    }

    if (devOverlayState.pnjs) {
      const group = devDebugGroups.pnjs;
      if (state.zone === "village") {
        arrival.actors.forEach((actor, index) => {
          if (actor.hidden || !actor.mesh.visible) return;
          const position = actor.mesh.position;
          devBox(group, position.x, position.y, position.z, actor.width, actor.height, 0.24, actor.mesh.rotation.y, "#90827e");
          labelEntries.push({ key: `pnj:arrival-${index}`, id: `arrival-villager-${index}`, x: position.x, y: position.y + actor.height / 2 + 0.25, z: position.z, maxDistance: 28 });
        });
        const maelPosition = interactions.mael.mesh.position;
        if (interactions.mael.mesh.visible) {
          devBox(group, maelPosition.x, maelPosition.y, maelPosition.z, 1.30, 1.62, 0.24, interactions.mael.mesh.rotation.y, "#90827e");
          labelEntries.push({ key: "pnj:mael", id: "mael", x: maelPosition.x, y: maelPosition.y + 1.05, z: maelPosition.z, maxDistance: 28 });
        }
      }
      arrival.getInteriorActors().forEach((entry) => {
        if (!entry.actor.hidden || !entry.mesh.visible || entry.parent !== mission.getZoneGroups()[state.zone]) return;
        const position = entry.mesh.position;
        devBox(group, position.x, position.y, position.z, entry.actor.width, entry.actor.height, 0.24, entry.mesh.rotation.y, "#90827e");
        labelEntries.push({ key: `pnj:${entry.interiorZone}`, id: `arrival-interior-${entry.interiorZone}`, x: position.x, y: position.y + entry.actor.height / 2 + 0.25, z: position.z, maxDistance: 28 });
      });
      snapshot.enemies.forEach((entry) => {
        if (!entry.visible) return;
        devBox(group, entry.x, entry.y, entry.z, entry.width, entry.height, 0.24, entry.actor.mesh.rotation.y, "#90827e");
        labelEntries.push({ key: `pnj:${entry.id}`, id: entry.id, x: entry.x, y: entry.y + entry.height / 2 + 0.25, z: entry.z, maxDistance: 28 });
      });
      const bossMesh = mission.getBossMesh();
      if (state.zone === "arena" && bossMesh.visible) {
        devBoxHelper(group, bossMesh, "#90827e");
        labelEntries.push({ key: "pnj:mere", id: "mere-des-cendres", x: state.boss.x, y: 5.4, z: state.boss.z, maxDistance: 32 });
      }
    }

    syncDevLabels(labelEntries);
    syncDevPanel(snapshot);
    syncDevOverlayVisibility();
    updateDevLabelPositions();
  }

  function syncDevPanel(snapshot = getDevSnapshot()) {
    const maximum = mission.getMaxHp();
    const nearest = getCurrentInteraction();
    devSpeed.value = String(devSpeedMultiplier);
    devSpeedValue.textContent = `×${devSpeedMultiplier.toFixed(2)}`;
    devLanternPower.value = String(devLanternIntensity);
    devLanternPowerValue.textContent = devLanternIntensity.toFixed(1);
    devLanternDistance.value = String(devLanternRange);
    devLanternDistanceValue.textContent = String(Math.round(devLanternRange));
    devHealth.max = String(maximum);
    devHealthValue.textContent = `${Math.round(playerHealth)} / ${maximum}`;
    const healthFieldValue = devHealthDraft === null ? String(Math.round(playerHealth)) : devHealthDraft;
    if (devHealth.value !== healthFieldValue) devHealth.value = healthFieldValue;
    const livingEnemies = snapshot.enemies.filter((entry) => entry.living).length;
    devStats.textContent = `Zone : ${snapshot.state.zone}\nPosition : ${camera.position.x.toFixed(2)}, ${camera.position.z.toFixed(2)}\nPV : ${Math.round(playerHealth)} / ${maximum} · Ennemis vivants : ${livingEnemies}\nInteraction : ${nearest ? `#${nearest.id}` : "aucune"}\nVitesse : ×${devSpeedMultiplier.toFixed(2)} · Lanterne : ${devLanternIntensity.toFixed(1)} / ${Math.round(devLanternRange)} m`;
  }

  function setDevHealth(value) {
    if (value === null || value === undefined || (typeof value === "string" && value.trim() === "")) return false;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return false;
    const maximum = mission.getMaxHp();
    playerHealth = clampNumber(numeric, 0, maximum);
    if (isMission2Active() && typeof mission.setHealth === "function") mission.setHealth(playerHealth);
    devHealthDraft = null;
    updateHealthView();
    syncDevPanel();
    if (playerHealth <= 0 && mode === "playing") {
      clearDevModeState();
      triggerDeath();
    }
    return true;
  }

  function resetDevSettings() {
    devHealthDraft = null;
    devSpeedMultiplier = DEV_DEFAULTS.speed;
    devLanternIntensity = DEV_DEFAULTS.lanternPower;
    devLanternRange = DEV_DEFAULTS.lanternDistance;
    Object.keys(devOverlayState).forEach((name) => {
      devOverlayState[name] = name === "interactions";
      devToggleInputs[name].checked = devOverlayState[name];
    });
    devRefreshRemaining = 0;
    syncDevPanel();
  }

  function clearDevModeState() {
    // Ferme uniquement le panneau et ses verrous de saisie. Les géométries
    // cochées restent en mémoire pour la pause, la mort et le respawn.
    devHealthDraft = null;
    devOpen = false;
    devReturnStarted = false;
    devResumePending = false;
    devRefreshRemaining = 0;
  }

  function clearDevSession() {
    // Nouvelle partie, reset et retour au menu : c'est ici que le diagnostic
    // de session est réellement détruit et que les réglages reparent à zéro.
    clearDevModeState();
    devOverlaysEngaged = false;
    devSpeedMultiplier = DEV_DEFAULTS.speed;
    devLanternIntensity = DEV_DEFAULTS.lanternPower;
    devLanternRange = DEV_DEFAULTS.lanternDistance;
    Object.keys(devOverlayState).forEach((name) => {
      devOverlayState[name] = name === "interactions";
      devToggleInputs[name].checked = devOverlayState[name];
    });
    clearDevDebug();
  }

  function openDevMode() {
    if (mode !== "playing" || dialogue || devOpen) return;
    devHealthDraft = null;
    devReturnStarted = started;
    devOpen = true;
    devOverlaysEngaged = true;
    devResumePending = false;
    devRefreshRemaining = 0;
    clearInput();
    exitPointerLock();
    syncDevPanel();
    syncScreens();
  }

  function closeDevMode(allowResume = true) {
    if (!devOpen) return;
    const resume = allowResume && devReturnStarted;
    devOpen = false;
    devReturnStarted = false;
    devResumePending = resume && !mobileMode;
    started = mobileMode ? resume : false;
    clearInput();
    exitPointerLock();
    syncScreens();
    updateDevLabelPositions();
  }

  function toggleDevMode() {
    if (devOpen) closeDevMode(true);
    else openDevMode();
  }

  function updateDevMode(step) {
    if (!devOverlaysEngaged || mode !== "playing") return;
    devRefreshRemaining -= step;
    if (devRefreshRemaining <= 0) {
      rebuildDevDebug();
      devRefreshRemaining = 0.1;
    }
    updateDevLabelPositions();
  }

  function missionTimeLabel(seconds) {
    if (!Number.isFinite(seconds)) return "--:--";
    const value = Math.max(0, Math.floor(seconds));
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  function showCombatMessage(text, duration = 0.8) {
    combatMessage.textContent = text;
    combatMessageRemaining = text ? duration : 0;
  }

  function showWitnessSubtitle(text, duration = 0) {
    witnessSubtitle.textContent = text;
    witnessSubtitleRemaining = text ? duration : 0;
    witnessSubtitle.classList.toggle("hidden", !text);
  }

  function updateWitnessSubtitle(step) {
    if (witnessSubtitleRemaining <= 0) return;
    witnessSubtitleRemaining = Math.max(0, witnessSubtitleRemaining - Math.max(0, step));
    if (witnessSubtitleRemaining === 0) showWitnessSubtitle("");
  }

  function handleWitnessEvents(events) {
    events.forEach((event) => {
      if (event.type === "witnessSubtitle") showWitnessSubtitle(event.text, event.duration);
      else if (event.type === "witnessSlam") playDoorSlam(1);
    });
  }

  function triggerDeath() {
    if (mode !== "playing") return;
    clearDevModeState();
    resetRiteFade();
    audio.playDeath();
    mode = "blackout";
    blackoutNext = "respawn";
    blackoutRemaining = PROLOGUE_BLACKOUT_SECONDS;
    attackHitPending = false;
    clearInput();
    exitPointerLock();
    showCombatMessage("");
    if (!isMission2Active()) arrival.updateWitness(0, worldTime, false, false, animationEnabled);
    showWitnessSubtitle("");
    syncScreens();
  }

  function respawnPlayer() {
    clearDevModeState();
    resetRiteFade();
    const value = mission.respawn();
    camera.position.set(value.x, Number.isFinite(value.y) ? value.y : currentEyeHeight(), value.z);
    yaw = Number.isFinite(value.yaw) ? value.yaw : 0;
    pitch = 0;
    playerHealth = Number.isFinite(value.hp) ? value.hp : mission.getMaxHp();
    attackTime = -10;
    attackHitPending = false;
    attackRequested = false;
    bossShakeRemaining = 0;
    mode = "playing";
    started = mobileMode;
    blackoutNext = "start";
    handleGameEvents(mission.drainEvents());
    updateHealthView();
    updateMissionHud();
    if (devOverlaysEngaged) rebuildDevDebug();
    syncScreens();
  }

  function handleMission2Events(events) {
    let zoneChanged = false;
    let confirmedHits = 0;
    let confirmedKills = 0;
    let heartHits = 0;
    let confirmedHitPosition = null;
    let confirmedHitDistance = Infinity;
    events.forEach((event) => {
      if (event.type === "mission2PlayerHit") {
        playerHealth = Number.isFinite(event.hp) ? event.hp : Math.max(0, playerHealth - event.damage);
        audio.playHurt();
        showCombatMessage("COUP REÇU", 0.8);
        updateHealthView();
      } else if (event.type === "mission2PlayerDeath") {
        playerHealth = 0;
        updateHealthView();
        triggerDeath();
      } else if (event.type === "mission2FallRecovered") {
        camera.position.set(event.x, Number.isFinite(event.y) ? event.y : currentEyeHeight(), event.z);
        yaw = Number.isFinite(event.yaw) ? event.yaw : yaw;
        pitch = 0;
        playerHealth = Number.isFinite(event.hp) ? event.hp : playerHealth;
        showCombatMessage("CHUTE · RETOUR AU CHECKPOINT · PROGRESSION CONSERVÉE", 1.8);
        updateHealthView();
      } else if (event.type === "hit" || event.type === "bossHit") {
        confirmedHits += 1;
        if (event.type === "bossHit" && event.heart) heartHits += 1;
        const hitPosition = eventAudioPosition(event);
        if (hitPosition) {
          const hitDistance = Math.hypot(camera.position.x - hitPosition.x, camera.position.z - hitPosition.z);
          if (hitDistance < confirmedHitDistance) {
            confirmedHitPosition = hitPosition;
            confirmedHitDistance = hitDistance;
          }
        }
      } else if (event.type === "kill") {
        confirmedKills += 1;
      } else if (event.type === "healStart") {
        showCombatMessage("SOIN EN COURS · TU RESTES VULNÉRABLE", 1);
      } else if (event.type === "healInterrupt") {
        showCombatMessage("SOIN INTERROMPU · FIOLE PERDUE", 1.2);
      } else if (event.type === "healEnd") {
        playerHealth = Number.isFinite(event.hp) ? event.hp : Math.min(mission.getMaxHp(), playerHealth + event.amount);
        showCombatMessage(`SOIN TERMINÉ · +${event.amount} VIE`, 0.9);
        updateHealthView();
      } else if (event.type === "checkpoint") {
        playerHealth = Number.isFinite(event.hp) ? event.hp : event.maxHp;
        showCombatMessage(`CHECKPOINT · ${event.id.toUpperCase()} · FIOLES RECHARGÉES`, 1.5);
        updateHealthView();
      } else if (event.type === "respawn") {
        camera.position.set(event.x, Number.isFinite(event.y) ? event.y : currentEyeHeight(), event.z);
        yaw = Number.isFinite(event.yaw) ? event.yaw : 0;
        playerHealth = Number.isFinite(event.hp) ? event.hp : event.maxHp;
        showCombatMessage(`RETOUR AU CHECKPOINT · MORT ${event.deaths}`, 1.8);
        updateHealthView();
      } else if (event.type === "reward") {
        playerHealth = Number.isFinite(event.hp) ? event.hp : Math.min(event.maxHp, playerHealth + (event.heal || 0));
        showCombatMessage(event.message || "COURSE ET DOUBLE SAUT DÉBLOQUÉS", 2.4);
        updateHealthView();
      } else if (event.type === "zone") {
        zoneChanged = true;
        devRefreshRemaining = 0;
        if (Number.isFinite(event.x) && Number.isFinite(event.z)) {
          camera.position.set(event.x, Number.isFinite(event.y) ? event.y : currentEyeHeight(), event.z);
        }
        if (Number.isFinite(event.yaw)) {
          yaw = event.yaw;
          pitch = Number.isFinite(event.pitch) ? event.pitch : 0;
          clearInput();
        }
        showZoneBanner(event.title);
      } else if (event.type === "dialogue") {
        setDialogue(event.value);
      } else if (event.type === "message") {
        showCombatMessage(event.text, Number.isFinite(event.duration) ? event.duration : 1.2);
      } else if (event.type === "bossStrike") {
        bossShakeRemaining = BOSS_SHAKE_DURATION;
      } else if (event.type === "bossDown") {
        showCombatMessage(`${event.name || "CHŒUR ÉCORCHÉ"} VAINCU · ${missionTimeLabel(event.activeTime)}`, 2.6);
      } else if (event.type === "relic") {
        showCombatMessage("RELIQUE CONSERVÉE DANS L’INVENTAIRE", 1.8);
        audio.playTransition();
      } else if (event.type === "relicDeposit") {
        showCombatMessage("EMPREINTE DÉPOSÉE · RELIQUE CONSERVÉE", 1.8);
        audio.playTransition();
      } else if (event.type === "complete") {
        missionComplete = true;
        showCombatMessage(event.message || "MISSION 2 TERMINÉE · PROCHAINE ÉTAPE : LES RUINES ANCIENNES", 3);
      }
    });
    if (confirmedHits > 0 && mode === "playing") {
      audio.playImpact(spatialAudioOptions(confirmedHitPosition, 12));
      showCombatMessage(heartHits > 0 ? `POUMON TOUCHÉ · ${heartHits} COUP(S)` : confirmedKills > 0 ? "ENNEMI ABATTU" : "COUP CONFIRMÉ", 0.65);
    }
    if (zoneChanged && mode === "playing" && devOverlaysEngaged) rebuildDevDebug();
  }

  function handleGameEvents(events) {
    if (isMission2Active()) {
      handleMission2Events(events);
      return;
    }
    let zoneChanged = false;
    let incomingDamage = 0;
    let confirmedHits = 0;
    let confirmedKills = 0;
    let confirmedPnjKills = 0;
    let heartHits = 0;
    let confirmedHitPosition = null;
    let confirmedHitDistance = Infinity;
    events.forEach((event) => {
      if (event.type === "alert" || event.type === "bossPhase") audio.playRodeurAlert(spatialAudioOptions(eventAudioPosition(event), 14));
      else if (event.type === "pathRodeurTutorial") {
        showCombatMessage(mobileMode
          ? "FACULTATIF · TOUCHE LE RÔDEUR AVEC LE BOUTON ÉPÉE · AUCUN KILL REQUIS"
          : "FACULTATIF · TOUCHE LE RÔDEUR AVEC L’ÉPÉE [CLIC] · AUCUN KILL REQUIS", 4.2);
      } else if (event.type === "telegraph" || event.type === "bossTelegraph") audio.playRodeurTelegraph(spatialAudioOptions(eventAudioPosition(event), 14));
      else if (event.type === "attack") audio.playRodeurAttack(spatialAudioOptions(eventAudioPosition(event), 14));
      else if (event.type === "bossStrike") {
        audio.playRodeurAttack(spatialAudioOptions(eventAudioPosition(event), 14));
        // Remplacer l’impulsion, jamais l’additionner, borne le tremblement.
        bossShakeRemaining = BOSS_SHAKE_DURATION;
      } else if (event.type === "bossEvaded" && event.reason === "jump") {
        showCombatMessage("BALAYAGE ÉVITÉ · SAUT", 0.65);
      } else if (event.type === "playerHit") {
        if (mission.canTakeDamage()) {
          incomingDamage += event.damage;
          mission.notifyDamage(event.damage);
        } else if (mission.isDashing()) {
          showCombatMessage("PAS DE CENDRE · ATTAQUE ÉVITÉE", 0.55);
        }
      } else if (event.type === "hit" || event.type === "bossHit" || event.type === "pnjHit") {
        confirmedHits += 1;
        const hitPosition = eventAudioPosition(event);
        if (hitPosition) {
          const hitDistance = Math.hypot(camera.position.x - hitPosition.x, camera.position.z - hitPosition.z);
          if (hitDistance < confirmedHitDistance) {
            confirmedHitPosition = hitPosition;
            confirmedHitDistance = hitDistance;
          }
        }
        if (event.type === "bossHit" && event.heart) heartHits += 1;
      } else if (event.type === "kill") confirmedKills += 1;
      else if (event.type === "pnjKill") confirmedPnjKills += 1;
      else if (event.type === "waxKey") {
        showCombatMessage("CLEF DE CIRE ACQUISE", 1.8);
        audio.playTransition();
      } else if (event.type === "pursuit") {
        showCombatMessage("FLUX DE SANG NOIR · ETEINS LA LANTERNE ET CACHE-TOI", 2.4);
        audio.playRodeurAlert({ maxDistance: 14 });
      } else if (event.type === "pursuitEnd") {
        showCombatMessage("LE FLUX PASSE SANS TE VOIR · VANNES RÉINITIALISÉES", 2);
      } else if (event.type === "tutorialReset") {
        showCombatMessage(event.message, 2.2);
      } else if (event.type === "tutorialCrossed") {
        showCombatMessage(event.kind === "hole" ? "TROU FRANCHI · PAS DE CENDRE" : "FLAMMES FRANCHIES · PAS DE CENDRE", 1.4);
        audio.playTransition();
      } else if (event.type === "healStart") showCombatMessage("SOIN EN COURS · 1 SECONDE VULNÉRABLE", 1);
      else if (event.type === "healInterrupt") showCombatMessage("SOIN INTERROMPU · FIOLE PERDUE", 1.2);
      else if (event.type === "healEnd") {
        playerHealth = Math.min(mission.getMaxHp(), playerHealth + event.amount);
        showCombatMessage("SOIN TERMINÉ · +45 VIE", 0.9);
        updateHealthView();
      } else if (event.type === "checkpoint") {
        playerHealth = Number.isFinite(event.hp) ? event.hp : event.maxHp;
        showCombatMessage(`CHECKPOINT · ${event.id.toUpperCase()} · FIOLES RECHARGÉES`, 1.5);
        updateHealthView();
      } else if (event.type === "respawn") {
        camera.position.set(event.x, Number.isFinite(event.y) ? event.y : 1.6, event.z);
        yaw = event.yaw;
        playerHealth = Number.isFinite(event.hp) ? event.hp : event.maxHp;
        showCombatMessage(`RETOUR AU CHECKPOINT · MORT ${event.deaths}`, 1.8);
        updateHealthView();
      } else if (event.type === "reward") {
        playerHealth = Math.min(event.maxHp, playerHealth + event.heal);
        showCombatMessage("PAS DE CENDRE DÉBLOQUÉ · VIE MAXIMALE 125", 2.4);
        audio.playTransition();
        updateHealthView();
      } else if (event.type === "zone") {
        zoneChanged = true;
        devRefreshRemaining = 0;
        if (Number.isFinite(event.x) && Number.isFinite(event.z)) camera.position.set(event.x, Number.isFinite(event.y) ? event.y : 1.6, event.z);
        if (Number.isFinite(event.yaw)) {
          yaw = event.yaw;
          pitch = Number.isFinite(event.pitch) ? event.pitch : 0;
          clearInput();
        }
        zoneBanner.textContent = event.title.toUpperCase();
        zoneBannerRemaining = 2.2;
      } else if (event.type === "dialogue") {
        setDialogue(event.value);
      } else if (event.type === "dash") {
        audio.playStep(currentSurface);
      } else if (event.type === "hidden") {
        showCombatMessage("CACHÉ · TA RESPIRATION SE CALME", 1.2);
      } else if (event.type === "unhidden") {
        showCombatMessage("TU SORS DE TA CACHETTE", 0.8);
      } else if (event.type === "chime") {
        audio.playChime(event.chime);
      } else if (event.type === "chimeError") {
        showCombatMessage("PHRASE BRISÉE · REPRENDS PAR LE GRAND ÉCLAT", 1.8);
        audio.playChime(event.chime, true);
      } else if (event.type === "chimeSolved") {
        showCombatMessage("GRAND · MOYEN · PETIT · PHRASE TERMINÉE", 1.8);
        audio.playTransition();
      } else if (event.type === "valveError") {
        showCombatMessage("VANNES RÉINITIALISÉES · ŒIL PUIS MAIN PUIS CŒUR", 1.8);
        audio.playDoorSlam(1);
      } else if (event.type === "puzzleSolved") {
        showCombatMessage("ŒIL · MAIN · CŒUR · LE PASSAGE EST OUVERT", 1.8);
        audio.playTransition();
      } else if (event.type === "bossDown") {
        showCombatMessage(`${event.name ? event.name + " VAINCU" : "MÈRE DES CENDRES VAINCUE"} · ${missionTimeLabel(event.activeTime)}`, 2.6);
        audio.playBell();
      } else if (event.type === "relic" || event.type === "relicDeposit") {
        audio.playTransition();
      } else if (event.type === "wellReflection") {
        audio.playHeartbeat();
      } else if (event.type === "complete") {
        missionComplete = true;
        showCombatMessage("MISSION 1 TERMINÉE", 3);
      }
    });
    if (confirmedHits > 0) {
      audio.playImpact(spatialAudioOptions(confirmedHitPosition, 12));
      showCombatMessage(heartHits > 0 ? `CŒUR TOUCHÉ · ${heartHits} COUP(S) RENFORCÉ(S)` : confirmedKills > 0 ? "RÔDEUR ABATTU" : confirmedPnjKills > 0 ? "PNJ ABATTU" : "COUP CONFIRMÉ", 0.65);
    }
    if (zoneChanged && mode === "playing" && devOverlaysEngaged) rebuildDevDebug();
    if (incomingDamage > 0 && mode === "playing") {
      playerHealth = Math.max(0, playerHealth - incomingDamage);
      audio.playHurt();
      showCombatMessage("COUP REÇU", 0.8);
      updateHealthView();
      if (playerHealth <= 0) triggerDeath();
    }
  }

  function clearDialogueChoices() {
    if (!dialogueChoiceContainer) return;
    while (dialogueChoiceContainer.firstChild) dialogueChoiceContainer.removeChild(dialogueChoiceContainer.firstChild);
    dialogueChoiceContainer.classList.add("hidden");
  }

  function renderDialogueChoices(choices) {
    clearDialogueChoices();
    if (!dialogueChoiceContainer || !Array.isArray(choices) || choices.length === 0) return;
    dialogueChoiceContainer.classList.remove("hidden");
    choices.forEach((choice) => {
      const button = document.createElement("button");
      button.type = "button";
      button.classList.add("text-button", "dialogue-choice");
      button.setAttribute("data-choice-id", choice.id);
      button.textContent = choice.label;
      button.addEventListener("click", () => selectDialogueChoice(choice.id));
      dialogueChoiceContainer.appendChild(button);
    });
  }

  function renderDialoguePage() {
    if (!dialogue) return;
    const choiceRoot = Array.isArray(dialogue.choices) && dialogue.choices.length > 0 && dialoguePages.length === 0;
    if (choiceRoot) {
      dialogueTitle.textContent = dialogue.title || "";
      dialogueText.textContent = dialogue.text || "";
      closeDialogueButton.textContent = mobileMode ? "Fermer" : "Fermer [Échap]";
      renderDialogueChoices(dialogue.choices);
      return;
    }
    renderDialogueChoices(null);
    const page = dialoguePages[dialoguePageIndex] || { title: dialogue.title, text: dialogue.text };
    const lastPage = dialoguePageIndex >= dialoguePages.length - 1;
    const returnsToChoices = lastPage && dialogueChoicesRoot && dialogueChoicesRoot.id !== currentDialogueId;
    dialogueTitle.textContent = page.title || dialogue.title || "";
    dialogueText.textContent = page.text || "";
    closeDialogueButton.textContent = mobileMode
      ? (!lastPage ? "Suite" : returnsToChoices ? "Choix" : "Fermer")
      : (!lastPage ? "Continuer [E]" : returnsToChoices ? "Retour aux choix [E]" : "Fermer [E]");
  }

  function setDialogue(value, preserveChoiceRoot = false) {
    // Une transition peut transporter le joueur sans contenir de texte. Le
    // téléport et les événements de mission restent donc traités dans tous les
    // cas, mais aucune page vide ne doit devenir un dialogue « Fermer [E] ».
    if (value && value.teleport) {
      camera.position.set(value.x, Number.isFinite(value.y) ? value.y : currentEyeHeight(), value.z);
      if (Number.isFinite(value.yaw)) {
        yaw = value.yaw;
        pitch = 0;
      }
    }
    const hasChoices = Boolean(value && Array.isArray(value.choices) && value.choices.length > 0);
    if (!preserveChoiceRoot) dialogueChoicesRoot = hasChoices ? value : null;
    const rawPages = value
      ? hasChoices
        ? (Array.isArray(value.pages) ? value.pages : [])
        : (Array.isArray(value.pages) && value.pages.length
          ? value.pages
          : [{ title: value.title, text: value.text }])
      : [];
    const pages = rawPages.filter((page) => Boolean(
      page && (String(page.title || "").trim() || String(page.text || "").trim())
    ));
    dialoguePageIndex = 0;
    if (!value || (pages.length === 0 && !hasChoices)) {
      dialogue = null;
      currentDialogueId = null;
      dialoguePages = [];
      dialogueChoicesRoot = null;
      clearDialogueChoices();
      syncScreens();
      return;
    }
    dialogue = value;
    currentDialogueId = value.id || null;
    dialoguePages = pages;
    renderDialoguePage();
    clearInput();
    // Le dialogue gèle les commandes sans quitter la capture du pointeur.
    syncScreens();
  }

  function selectDialogueChoice(choiceId) {
    if (!dialogue || !Array.isArray(dialogue.choices) || typeof mission.chooseDialogue !== "function") return false;
    const choice = dialogue.choices.find((item) => item.id === choiceId);
    if (!choice) return false;
    const value = mission.chooseDialogue(choice.id);
    if (!value) return false;
    setDialogue(value, true);
    handleGameEvents(mission.drainEvents());
    updateMissionHud();
    return true;
  }

  function startRiteFade() {
    if (mode !== "playing") return;
    clearDevModeState();
    clearInput();
    exitPointerLock();
    riteFadeElapsed = 0;
    blackout.style.opacity = "0";
    started = false;
    attackHitPending = false;
    showCombatMessage("");
    mode = "rite-fade";
    syncScreens();
  }

  function finishDialogue(completed = true) {
    const completedId = currentDialogueId;
    const choicesRoot = dialogueChoicesRoot;
    const returnToChoices = completed && choicesRoot && completedId !== choicesRoot.id ? choicesRoot : null;
    clearInput();
    setDialogue(null);
    if (completed && completedId) {
      mission.completeDialogue(completedId);
      handleGameEvents(mission.drainEvents());
    } else if (!completed && completedId && typeof mission.cancelDialogue === "function") {
      mission.cancelDialogue(completedId);
      if (choicesRoot && choicesRoot.id !== completedId) mission.cancelDialogue(choicesRoot.id);
    }
    if (returnToChoices && isMission2Active() && mode === "playing") setDialogue(returnToChoices);
    updateMissionHud();
    if (completed && completedId === "ending" && mission.getState().flags.endingSeen) {
      startRiteFade();
    }
  }

  function advanceDialogue() {
    if (!dialogue) return;
    if (Array.isArray(dialogue.choices) && dialogue.choices.length > 0 && dialoguePages.length === 0) {
      finishDialogue(false);
      return;
    }
    if (dialoguePageIndex < dialoguePages.length - 1) {
      dialoguePageIndex += 1;
      renderDialoguePage();
      return;
    }
    finishDialogue();
  }

  function getInteractionChoice() {
    const view = { yaw, pitch };
    const missionTarget = mission.getNearestInteraction(camera.position, view);
    const legacyTarget = !isMission2Active() && mission.getState().zone === "village"
      ? interactions.getNearestInteraction(camera.position, view)
      : null;
    if (!missionTarget) return { mission: null, legacy: legacyTarget };
    if (!legacyTarget) return { mission: missionTarget, legacy: null };
    const legacyDistance = Math.hypot(
      camera.position.x - legacyTarget.position[0],
      camera.position.z - legacyTarget.position[2]
    );
    // À distance égale, la cible de mission reste prioritaire. Une cible déjà
    // exploitée cède toutefois la place à un PNJ ou à un prop plus proche.
    const missionScore = missionTarget.distance + (missionTarget.done ? 0.65 : 0);
    return legacyDistance < missionScore
      ? { mission: null, legacy: legacyTarget }
      : { mission: missionTarget, legacy: null };
  }

  function getCurrentInteraction() {
    const choice = getInteractionChoice();
    return choice.mission || choice.legacy;
  }

  function updateReticle(target) {
    const visible = mode === "playing" && started && !dialogue && !devOpen;
    const active = visible ? (target || null) : null;
    reticle.classList.toggle("hidden", !visible);
    reticle.classList.toggle("is-interactable", Boolean(active));
    reticle.setAttribute("data-interaction", active ? active.id : "");
    interactionPrompt.textContent = active ? `${active.label}${active.locked ? " · VERROUILLÉ" : ""}` : "";
  }

  function handleInteract() {
    if (mode !== "playing" || !started || dialogue || devOpen || devResumePending) return false;
    const choice = getInteractionChoice();
    const view = { yaw, pitch };
    const value = choice.mission
      ? mission.interact(camera.position, view, choice.mission.id)
      : choice.legacy
        ? interactions.interact(camera.position, view, choice.legacy.id)
        : null;
    if (!value) return false;
    if (!choice.mission && value.id) mission.notifyVillageInteraction(value.id);
    if (value.locked) {
      showCombatMessage(value.message, 2.2);
      handleGameEvents(mission.drainEvents());
      return true;
    }
    setDialogue(value);
    handleGameEvents(mission.drainEvents());
    updateMissionHud();
    return true;
  }

  function toggleLantern() {
    lanternOn = !lanternOn;
    view.lanternMesh.visible = !isMission2Active() && lanternOn;
    mission.onLanternChanged(lanternOn);
    updateToggle(lanternButton, lanternOn);
    syncScreens();
  }

  function resetCombatState() {
    resetRiteFade();
    playerHealth = mission ? mission.getMaxHp() : 100;
    attackTime = -10;
    attackHitPending = false;
    attackRequested = false;
    stepDistance = 0;
    combatMessageRemaining = 0;
    nearestFireDistance = 99;
    nearestFirePan = 0;
    nearestFireVolume = 1;
    currentSurface = "mud";
    nextRodeurBreath = 0;
    bossShakeRemaining = 0;
    if (!isMission2Active()) rodeurs.reset();
    attackWarning.classList.add("hidden");
    combatMessage.textContent = "";
    showWitnessSubtitle("");
    updateHealthView();
  }

  function showProloguePanel(index) {
    prologueIndex = index;
    prologuePanelTime = 0;
    lastPrologueDraw = 0;
    prologueText.textContent = PROLOGUE_TEXTS[index];
    prologueText.style.opacity = "0";
    drawPrologueFrame(prologueCanvas, index, 0, reducedFlicker);
    nextHeartbeat = prologueTime + 0.4;
  }

  function startPrologue() {
    mobileMode = false;
    clearDevSession();
    ensureAudio();
    playBell();
    clearInput();
    exitPointerLock();
    dialogue = null;
    dialogueChoicesRoot = null;
    clearDialogueChoices();
    dialoguePages = [];
    dialoguePageIndex = 0;
    interactions.reset();
    mission.reset();
    currentDialogueId = null;
    missionComplete = false;
    started = false;
    arrivalSeen = false;
    prologueTime = 0;
    resetCombatState();
    mode = "prologue";
    view.weaponRoot.visible = false;
    showProloguePanel(0);
    syncScreens();
  }

  function startMobilePlaying() {
    mobileMode = true;
    startPlaying();
  }

  function startPcPlaying() {
    mobileMode = false;
    startPlaying();
  }

  function startPlaying() {
    clearDevSession();
    clearInput();
    dialogue = null;
    dialogueChoicesRoot = null;
    clearDialogueChoices();
    dialoguePages = [];
    dialoguePageIndex = 0;
    started = false;
    arrivalSeen = false;
    worldTime = 0;
    const spawn = mission.reset();
    currentDialogueId = null;
    missionComplete = false;
    blackoutNext = "start";
    camera.position.set(spawn.x, Number.isFinite(spawn.y) ? spawn.y : 1.6, spawn.z);
    yaw = Number.isFinite(spawn.yaw) ? spawn.yaw : 0;
    pitch = 0;
    resetCombatState();
    objective.textContent = "REJOINDRE LE MOULIN · EXPLORATION FACULTATIVE";
    mode = "playing";
    if (mobileMode) started = true;
    arrival.reset();
    interactions.reset();
    view.weaponRoot.visible = true;
    view.lanternMesh.visible = lanternOn;
    updatePlayer(0, 0);
    arrival.update(0, 0, false, true, null, animationEnabled);
    arrival.updateInteriors(0, animationEnabled);
    interactions.update(0, animationEnabled);
    updateReticle(getCurrentInteraction());
    updateCombatHud(0);
    updateMissionHud();
    environment.update(camera, 0, animationEnabled);
    renderer.render(scene, camera);
    ensureAudio();
    audio.playTransition();
    syncScreens();
  }

  function applyMission2State(spawn, result = null) {
    const state = mission.getState();
    const point = spawn || (state.player && state.player.eyePosition) || { x: 0, y: currentEyeHeight(), z: 0, yaw: 0 };
    camera.position.set(point.x, Number.isFinite(point.y) ? point.y : currentEyeHeight(), point.z);
    yaw = Number.isFinite(point.yaw) ? point.yaw : (state.player && Number.isFinite(state.player.yaw) ? state.player.yaw : 0);
    pitch = 0;
    playerHealth = result && Number.isFinite(result.hp)
      ? result.hp
      : Number.isFinite(state.player.hp) ? state.player.hp : mission.getMaxHp();
    missionComplete = Boolean(state.flags && state.flags.missionComplete);
    attackTime = -10;
    attackHitPending = false;
    attackRequested = false;
    bossShakeRemaining = 0;
    showZoneBanner(state.zoneTitle || "");
    updateHealthView();
    updatePlayer(0, worldTime);
    updateMissionHud();
    if (devOverlaysEngaged) rebuildDevDebug();
  }

  function enterMission2(start) {
    if (!campaignAvailable()) return false;
    clearDevSession();
    clearInput();
    exitPointerLock();
    setDialogue(null);
    const result = start();
    if (!result || result.ok === false) return false;
    const spawn = result.spawn || result;
    worldTime = 0;
    arrivalSeen = true;
    missionComplete = false;
    blackoutNext = "start";
    mode = "playing";
    started = mobileMode;
    resetCombatState();
    applyMission2State(spawn, result);
    ensureAudio();
    syncContinueButton();
    syncScreens();
    renderer.render(scene, camera);
    return true;
  }

  function startMission2FromCampaign() {
    if (!campaignAvailable()) {
      returnToMenu();
      return false;
    }
    return enterMission2(() => mission.startMission2({
      version: 1,
      hp: playerHealth,
      maxHp: mission1.getMaxHp(),
      flasks: mission1.getFioles()
    }));
  }

  function restartMission2FromMenu() {
    return enterMission2(() => mission.restartMission2());
  }

  function continueMission2() {
    if (!campaignAvailable() || typeof mission.loadMission2 !== "function" || !mission.hasSave()) {
      syncContinueButton();
      return false;
    }
    mobileMode = false;
    try {
      const entered = enterMission2(() => mission.loadMission2());
      if (!entered) {
        syncContinueButton();
        if (continueGameLabel) continueGameLabel.textContent = "Sauvegarde illisible";
      }
      return entered;
    } catch (error) {
      syncContinueButton();
      if (continueGameLabel) continueGameLabel.textContent = "Sauvegarde illisible";
      return false;
    }
  }

  function finishRiteFade() {
    if (campaignAvailable()) startMission2FromCampaign();
    else returnToMenu();
  }

  function finishPrologue() {
    if (mode !== "prologue") return;
    resetRiteFade();
    mode = "blackout";
    blackoutNext = "start";
    blackoutRemaining = PROLOGUE_BLACKOUT_SECONDS;
    clearInput();
    exitPointerLock();
    audio.playTransition();
    syncScreens();
  }

  function pauseGame() {
    if ((mode !== "playing" && mode !== "prologue") || dialogue) return;
    clearDevModeState();
    pauseReturnMode = mode;
    mode = "paused";
    clearInput();
    exitPointerLock();
    if (pauseReturnMode === "playing") started = false;
    if (!isMission2Active()) handleWitnessEvents(arrival.updateWitness(0, worldTime, false, false, animationEnabled));
    showWitnessSubtitle("");
    const pausedMission2 = isMission2Active();
    pauseKicker.textContent = pauseReturnMode === "prologue"
      ? "Prologue interrompu"
      : pausedMission2 ? "Mission 2 · Le Monastère des Veines" : "Pause";
    resetButton.querySelector("span").textContent = pausedMission2 ? "Recommencer la mission 2" : "Recommencer la mission";
    resetButton.querySelector("small").textContent = "Réinitialise la progression et le chronomètre";
    returnMenuButton.querySelector("small").textContent = pausedMission2 ? "Sauvegarde locale M2 conservée" : "Sans sauvegarde";
    restartPrologueButton.querySelector("span").textContent = pausedMission2 ? "Recommencer la campagne" : "Recommencer le prologue";
    restartPrologueButton.querySelector("small").textContent = pausedMission2 ? "Depuis le prologue, puis la mission 1" : "Depuis le premier tableau";
    updateMissionHud();
    syncScreens();
  }

  function resumeGame() {
    if (mode !== "paused") return;
    mode = pauseReturnMode;
    if (mode === "playing") started = mobileMode;
    syncScreens();
  }

  function openOptions(returnMode) {
    optionsReturnMode = returnMode;
    mode = "options";
    clearInput();
    exitPointerLock();
    syncScreens();
  }

  function closeOptions() {
    if (mode !== "options") return;
    mode = optionsReturnMode;
    syncScreens();
  }

  function returnToMenu() {
    mobileMode = false;
    clearDevSession();
    clearInput();
    exitPointerLock();
    dialogue = null;
    dialogueChoicesRoot = null;
    clearDialogueChoices();
    started = false;
    arrivalSeen = false;
    dialoguePages = [];
    dialoguePageIndex = 0;
    arrival.reset();
    interactions.reset();
    mission.reset();
    currentDialogueId = null;
    missionComplete = false;
    resetCombatState();
    prologueIndex = 0;
    prologuePanelTime = 0;
    prologueText.style.opacity = "0";
    objective.textContent = "REJOINDRE LE MOULIN · EXPLORATION FACULTATIVE";
    view.weaponRoot.visible = false;
    view.lanternLight.intensity = 0;
    mode = "menu";
    syncContinueButton();
    syncScreens();
  }

  function resetPosition() {
    if (isMission2Active()) restartMission2FromMenu();
    else startPlaying();
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    audio.setEnabled(soundEnabled);
    if (campaignAvailable() && typeof mission.setSoundEnabled === "function") mission.setSoundEnabled(soundEnabled);
    updateToggle(soundButton, soundEnabled);
  }

  function onKeyDown(event) {
    if (event.code === "KeyM" && !event.repeat && (!event.target || !["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName))) {
      event.preventDefault();
      toggleSound();
      return;
    }
    if (mode === "prologue") {
      if (event.code === "Escape") {
        event.preventDefault();
        pauseGame();
      } else if (event.code === "Enter" || event.code === "Space") {
        event.preventDefault();
      }
      return;
    }
    if (mode === "paused") {
      if (event.code === "Escape") {
        event.preventDefault();
        resumeGame();
      }
      return;
    }
    if (mode === "options") {
      if (event.code === "Escape") {
        event.preventDefault();
        closeOptions();
      }
      return;
    }
    if (mode !== "playing") return;
    if (event.code === "F3" && !event.repeat && !dialogue) {
      event.preventDefault();
      toggleDevMode();
      return;
    }
    if (devOpen) {
      if (event.code === "Escape") {
        event.preventDefault();
        closeDevMode(true);
      }
      // Les flèches restent disponibles sur les reglages du panneau.
      return;
    }
    if (dialogue) {
      if (event.code === "Escape") {
        event.preventDefault();
        finishDialogue(false);
      } else if (event.code === "KeyE") {
        event.preventDefault();
        if (!event.repeat) advanceDialogue();
      }
      return;
    }
    if (event.code === "Escape") {
      event.preventDefault();
      pauseGame();
      return;
    }
    // Tant que le clic de reprise n’a pas eu lieu, les touches de jeu sont
    // ignorées. Cela évite de reprendre le chronomètre sans contrôle souris.
    if (!started) return;
    keys[event.code] = true;
    if (event.code === "KeyF" && !event.repeat) {
      event.preventDefault();
      toggleLantern();
    }
    if (event.code === "KeyE" && !event.repeat) {
      event.preventDefault();
      handleInteract();
    }
    if (event.code === "KeyR" && !event.repeat) {
      event.preventDefault();
      const result = mission.requestHeal(playerHealth);
      if (!result.ok) showCombatMessage(result.message, 1.4);
      handleGameEvents(mission.drainEvents());
    }
    if ((event.code === "ShiftLeft" || event.code === "ShiftRight") && !event.repeat) {
      event.preventDefault();
      const result = mission.queueDash();
      if (!result.ok) showCombatMessage(result.message, 1.4);
    }
  }

  function onKeyUp(event) {
    keys[event.code] = false;
  }

  function onMouseDown(event) {
    if (mobileMode || mode !== "playing" || dialogue || event.button !== 0) return;
    ensureAudio();
    if (devOpen) closeDevMode(true);
    const resumeOnly = !started || devResumePending;
    devResumePending = false;
    started = true;
    syncScreens();
    dragging = true;
    lastPointer = [event.clientX, event.clientY];
    // Le clic qui rend le contrôle ne doit pas aussi donner un coup d’épée.
    attackRequested = !resumeOnly;
    const dom = renderer.domElement;
    if (document.pointerLockElement !== dom && dom.requestPointerLock) {
      try {
        const request = dom.requestPointerLock();
        if (request && request.catch) request.catch(() => {});
      } catch (_) {
        dragging = true;
      }
    }
  }

  function onMouseUp() {
    dragging = false;
  }

  function onMouseMove(event) {
    if (mobileMode || mode !== "playing" || !started || dialogue || devOpen || devResumePending) return;
    let dx = 0;
    let dy = 0;
    if (document.pointerLockElement === renderer.domElement) {
      dx = event.movementX;
      dy = event.movementY;
    } else if (dragging) {
      dx = event.clientX - lastPointer[0];
      dy = event.clientY - lastPointer[1];
      lastPointer = [event.clientX, event.clientY];
    } else {
      return;
    }
    yaw -= dx * 0.0025;
    pitch = clampNumber(pitch - dy * 0.002, -1.1, 1.1);
  }

  function onTouchMoveStart(event) {
    if (!touchControlActive() || touchMove.pointerId !== null) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    const rect = touchMoveZone.getBoundingClientRect ? touchMoveZone.getBoundingClientRect() : null;
    touchMove.pointerId = event.pointerId;
    if (rect && rect.width > 0 && rect.height > 0) {
      touchMove.centerX = rect.left + rect.width / 2;
      touchMove.centerY = rect.top + rect.height / 2;
      touchMove.radius = Math.max(22, Math.min(rect.width, rect.height) * 0.28);
    } else {
      touchMove.centerX = event.clientX;
      touchMove.centerY = event.clientY;
      touchMove.radius = 40;
    }
    captureTouchPointer(touchMoveZone, event);
    updateTouchMove(event);
  }

  function onTouchMoveMove(event) {
    if (touchMove.pointerId !== event.pointerId) return;
    event.preventDefault();
    if (touchControlActive()) updateTouchMove(event);
  }

  function onTouchMoveEnd(event) {
    if (touchMove.pointerId !== event.pointerId) return;
    event.preventDefault();
    const pointerId = touchMove.pointerId;
    resetTouchMove();
    releaseTouchPointer(touchMoveZone, pointerId);
  }

  function onTouchCameraStart(event) {
    if (!touchControlActive() || touchCamera.pointerId !== null) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    touchCamera.pointerId = event.pointerId;
    touchCamera.x = event.clientX;
    touchCamera.y = event.clientY;
    captureTouchPointer(touchCameraZone, event);
  }

  function onTouchCameraMove(event) {
    if (touchCamera.pointerId !== event.pointerId) return;
    event.preventDefault();
    if (!touchControlActive()) return;
    const dx = event.clientX - touchCamera.x;
    const dy = event.clientY - touchCamera.y;
    touchCamera.x = event.clientX;
    touchCamera.y = event.clientY;
    yaw -= dx * 0.004;
    pitch = clampNumber(pitch - dy * 0.003, -1.1, 1.1);
  }

  function onTouchCameraEnd(event) {
    if (touchCamera.pointerId !== event.pointerId) return;
    event.preventDefault();
    const pointerId = touchCamera.pointerId;
    touchCamera.pointerId = null;
    releaseTouchPointer(touchCameraZone, pointerId);
  }

  function onTouchPointerEnd(event) {
    if (touchMove.pointerId === event.pointerId) onTouchMoveEnd(event);
    if (touchCamera.pointerId === event.pointerId) onTouchCameraEnd(event);
  }

  function touchAttack() {
    if (!touchControlActive()) return;
    ensureAudio();
    attackRequested = true;
  }

  function touchInteract() {
    if (!mobileMode || mode !== "playing" || !started || devOpen || devResumePending) return;
    if (dialogue) {
      advanceDialogue();
      return;
    }
    handleInteract();
  }

  function touchJump() {
    if (!touchControlActive()) return;
    const pulse = ++touchJumpPulse;
    keys.Space = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (pulse === touchJumpPulse) keys.Space = false;
      });
    });
  }

  function touchDash() {
    if (!touchControlActive()) return;
    const result = mission.queueDash();
    if (!result.ok) showCombatMessage(result.message, 1.4);
  }

  function touchHeal() {
    if (!touchControlActive()) return;
    const result = mission.requestHeal(playerHealth);
    if (!result.ok) showCombatMessage(result.message, 1.4);
    handleGameEvents(mission.drainEvents());
  }

  function touchLantern() {
    if (!touchControlActive()) return;
    toggleLantern();
  }

  function touchPause() {
    if (!mobileMode || mode !== "playing" || dialogue) return;
    pauseGame();
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    clearInput();
    if (mode === "playing" || mode === "prologue") pauseGame();
  }

  function onPointerLockChange() {
    if (!mobileMode && !document.pointerLockElement && mode === "playing" && started && !dialogue && !devOpen && !devResumePending) {
      pauseGame();
    }
  }

  function resize() {
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function updateMenuCamera(time) {
    const tick = Math.floor(time * 8);
    camera.position.set(
      Math.sin(time * 0.13) * 0.18,
      1.66 + Math.sin(time * 0.17) * 0.015,
      7.15 + Math.sin(time * 0.09) * 0.22
    );
    camera.rotation.order = "YXZ";
    camera.rotation.y = Math.sin(time * 0.07) * 0.06;
    camera.rotation.x = -0.035;
    camera.rotation.z = shakeEnabled ? (noise(tick + 77) - 0.5) * 0.0015 : 0;
    updateNearestFire("village");
    view.weaponRoot.visible = false;
    view.lanternLight.intensity = 0;
  }

  function updatePlayer(step, time) {
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
    const previousX = camera.position.x;
    const previousZ = camera.position.z;
    const controlActive = started && !dialogue && !devOpen && !devResumePending;
    const analog = mobileMode && Math.hypot(touchMove.x, touchMove.y) > 0.0001
      ? { x: touchMove.x, y: touchMove.y }
      : null;
    const next = mission.movePlayer(camera.position, yaw, keys, controlActive ? step : 0, !controlActive, analog, devSpeedMultiplier);
    const traveled = Math.hypot(next.x - previousX, next.z - previousZ);
    camera.position.set(next.x, next.y, next.z);
    currentSurface = typeof mission.getAudioSurface === "function" ? mission.getAudioSurface(next) : "mud";
    if (!isMission2Active() && traveled > 0.0001 && !dialogue) {
      stepDistance += traveled;
      if (stepDistance >= 1.45) {
        stepDistance %= 1.45;
        audio.playStep(currentSurface);
      }
    }
    if (!isMission2Active() && controlActive && !arrivalSeen && mission.getState().zone === "village" && next.z <= VILLAGE_ENTRY_Z) {
      arrivalSeen = true;
      arrival.trigger();
      playBell();
      playVillagerArrivalCries();
    }

    if (attackRequested && controlActive) {
      attackRequested = false;
      if (time - attackTime >= PLAYER_SWORD_COOLDOWN) {
        attackTime = time;
        attackHitPending = true;
        if (!isMission2Active()) audio.playSword();
      }
    }
    const attackPose = sampleSwordAttack(time, attackTime);
    view.swing.position.set(attackPose.x, attackPose.y, attackPose.z);
    view.swing.rotation.set(attackPose.rx, attackPose.ry, attackPose.rz);
    const dyingTremor = shakeEnabled
      ? clampNumber((0.25 - playerHealth / mission.getMaxHp()) / 0.25, 0, 1)
      : 0;
    if (dyingTremor > 0) {
      const tremorTick = Math.floor(time * 18);
      view.swing.position.x += (noise(tremorTick + 1201) - 0.5) * 0.018 * dyingTremor;
      view.swing.position.y += (noise(tremorTick + 1213) - 0.5) * 0.014 * dyingTremor;
      view.swing.rotation.z += (noise(tremorTick + 1229) - 0.5) * 0.035 * dyingTremor;
    }
    if (attackHitPending && controlActive && time - attackTime >= 0.20) {
      attackHitPending = false;
      mission.playerAttack(camera.position, yaw);
      handleGameEvents(mission.drainEvents());
    }

    updateNearestFire();
    const dread = clampNumber(1 - nearestFireDistance / 7, 0, 1);
    const tick = Math.floor(time * 12);
    if (shakeEnabled) {
      camera.rotation.z = (noise(tick + 71) - 0.5) * (0.002 + dread * 0.008 + attackPose.shake * 0.012);
      camera.rotation.x = pitch + (noise(tick + 91) - 0.5) * dread * 0.004;
    }
    if (shakeEnabled && bossShakeRemaining > 0) {
      const envelope = Math.pow(bossShakeRemaining / BOSS_SHAKE_DURATION, 2);
      const bossTick = Math.floor(time * 36);
      camera.rotation.z += (noise(bossTick + 1301) - 0.5) * 0.12 * envelope;
      camera.rotation.x += (noise(bossTick + 1319) - 0.5) * 0.07 * envelope;
      camera.rotation.y += (noise(bossTick + 1327) - 0.5) * 0.05 * envelope;
    }
    bossShakeRemaining = shakeEnabled ? Math.max(0, bossShakeRemaining - step) : 0;
    view.weaponRoot.visible = true;
    view.weaponRoot.position.copy(camera.position);
    view.weaponRoot.quaternion.copy(camera.quaternion);
    view.lanternMesh.visible = !isMission2Active() && lanternOn && !mission.getState().player.hidden;
    view.lanternLight.position.copy(camera.position);
    view.lanternLight.distance = devLanternRange;
    const lanternFlicker = noise(tick + 907) * 0.55 * (devLanternIntensity / DEV_DEFAULTS.lanternPower);
    view.lanternLight.intensity = !isMission2Active() && lanternOn && !mission.getState().player.hidden ? devLanternIntensity + lanternFlicker : 0;
  }

  function updateCombatHud(step) {
    const telegraph = mission.getNearestTelegraph();
    const labels = {
      rodeur: "! · BRAS LEVÉ · RECULE",
      sweep: "! · BALAYAGE · SAUTE OU SORS DU CÔNE",
      rain: "! · PLUIE DE CENDRE · QUITTE LES ANNEAUX",
      groundSlam: "! · FRAPPE DES DEUX MAINS · QUITTE LES CERCLES",
      embrace: "! · ÉTREINTE · PASSE DERRIÈRE UN PILIER",
      fireline: "! · LIGNE DE FEU · CHANGE D’AXE",
      wave: "! · TROIS NOTES · ONDE SONORE · QUITTE LA ZONE",
      lance: "! · NOTE COURTE · LANCES · CHANGE D’AXE",
      bell: "! · CHŒUR · COURS · QUITTE L’ANNEAU",
      "held-note": "! · NOTE TENUE · INTERROMS LE CHORISTE",
      "stalker-leap": "! · TRAQUEUR · ÉVITE LA ZONE D’ATTERRISSAGE"
    };
    attackWarning.textContent = telegraph ? labels[telegraph.type] || labels.rodeur : "";
    attackWarning.classList.toggle("hidden", !(mode === "playing" && started && !dialogue && !devOpen && !devResumePending && telegraph));
    if (combatMessageRemaining > 0) {
      combatMessageRemaining = Math.max(0, combatMessageRemaining - step);
      if (combatMessageRemaining === 0) combatMessage.textContent = "";
    }
    if (zoneBannerRemaining > 0) {
      zoneBannerRemaining = Math.max(0, zoneBannerRemaining - step);
      zoneBanner.classList.toggle("hidden", zoneBannerRemaining === 0);
    }
  }

  function updateMissionHud() {
    if (!mission) return;
    const state = mission.getHudState(yaw);
    objective.textContent = state.objective;
    missionMarker.textContent = state.marker;
    missionTimer.textContent = `ACTIF ${state.activeTimeLabel} · COMBAT ${state.bossFightDurationLabel} · RITE ${state.riteTimeLabel}`;
    missionProgress.textContent = `PROGRESSION ${state.progress.required}/${state.progress.requiredTotal} · SECONDAIRES ${state.progress.optional}/${state.progress.optionalTotal}`;
    const healLabel = mobileMode ? "SOIN" : "R";
    const dashLabel = mobileMode ? "DASH" : "MAJ";
    fioleStatus.textContent = `${healLabel} · FIOLES ${state.fioles}/2${state.healTimer > 0 ? ` · SOIN ${state.healTimer.toFixed(1)} S` : ""}`;
    dashStatus.textContent = state.dashUnlocked
      ? `${dashLabel} · PAS DE CENDRE${state.dashCooldown > 0 ? ` · ${state.dashCooldown.toFixed(2)} S` : " · PRÊT"}`
      : `${dashLabel} · CAPACITÉ VERROUILLÉE`;
    bossHud.classList.toggle("hidden", !state.bossVisible);
    if (state.bossVisible) {
      bossPhase.textContent = `${state.bossName || "MÈRE DES CENDRES"} · PHASE ${state.bossPhase}`;
      bossHealthFill.style.width = `${clampNumber(state.bossHp / state.bossMaxHp * 100, 0, 100)}%`;
    }
    pauseStats.textContent = missionComplete
      ? `Mission terminée · temps actif ${state.activeTimeLabel} · combat ${state.bossFightDurationLabel} · rite ${state.riteTimeLabel} · morts ${state.stats.deaths} · distance ${Math.round(state.stats.distance)} m.`
      : `Temps actif ${state.activeTimeLabel} · combat ${state.bossFightDurationLabel} · rite ${state.riteTimeLabel} · morts ${state.stats.deaths} · ${isMission2Active() ? "sauvegarde locale automatique" : "checkpoints de session uniquement"}.`;
  }

  function updatePrologue(step) {
    prologueTime += step;
    prologuePanelTime += step;
    const duration = PROLOGUE_DURATIONS[prologueIndex];
    const drawFrame = Math.floor(prologuePanelTime * 12);
    if (drawFrame !== lastPrologueDraw) {
      drawPrologueFrame(prologueCanvas, prologueIndex, prologuePanelTime, reducedFlicker);
      lastPrologueDraw = drawFrame;
    }
    const textFade = Math.min(
      clampNumber(prologuePanelTime / 0.8, 0, 1),
      clampNumber((duration - prologuePanelTime) / 0.8, 0, 1)
    );
    prologueText.style.opacity = textFade.toFixed(3);
    if (prologueIndex === 2 && prologueTime >= nextHeartbeat) {
      playHeartbeat();
      nextHeartbeat = prologueTime + 1.35;
    }
    if (prologuePanelTime >= duration) {
      if (prologueIndex < PROLOGUE_TEXTS.length - 1) {
        showProloguePanel(prologueIndex + 1);
        audio.playTransition();
      } else {
        finishPrologue();
      }
    }
  }

  newGameButton.addEventListener("click", startPrologue);
  continueGameButton.addEventListener("click", continueMission2);
  exploreButton.addEventListener("click", startPcPlaying);
  mobileGameButton.addEventListener("click", startMobilePlaying);
  menuOptionsButton.addEventListener("click", () => openOptions("menu"));
  resumeButton.addEventListener("click", resumeGame);
  pauseOptionsButton.addEventListener("click", () => openOptions("paused"));
  restartPrologueButton.addEventListener("click", startPrologue);
  resetButton.addEventListener("click", resetPosition);
  returnMenuButton.addEventListener("click", returnToMenu);
  closeOptionsButton.addEventListener("click", closeOptions);
  closeDialogueButton.addEventListener("click", advanceDialogue);
  touchMoveZone.addEventListener("pointerdown", onTouchMoveStart);
  touchMoveZone.addEventListener("pointermove", onTouchMoveMove);
  touchMoveZone.addEventListener("pointerup", onTouchMoveEnd);
  touchMoveZone.addEventListener("pointercancel", onTouchMoveEnd);
  touchMoveZone.addEventListener("lostpointercapture", onTouchMoveEnd);
  touchCameraZone.addEventListener("pointerdown", onTouchCameraStart);
  touchCameraZone.addEventListener("pointermove", onTouchCameraMove);
  touchCameraZone.addEventListener("pointerup", onTouchCameraEnd);
  touchCameraZone.addEventListener("pointercancel", onTouchCameraEnd);
  touchCameraZone.addEventListener("lostpointercapture", onTouchCameraEnd);
  window.addEventListener("pointerup", onTouchPointerEnd);
  window.addEventListener("pointercancel", onTouchPointerEnd);
  [
    [touchAttackButton, touchAttack],
    [touchInteractButton, touchInteract],
    [touchJumpButton, touchJump],
    [touchDashButton, touchDash],
    [touchHealButton, touchHeal],
    [touchLanternButton, touchLantern],
    [touchPauseButton, touchPause]
  ].forEach(([button, handler]) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      handler();
    });
  });
  lanternButton.addEventListener("click", toggleLantern);
  animationButton.addEventListener("click", () => {
    animationEnabled = !animationEnabled;
    updateToggle(animationButton, animationEnabled);
  });
  retroButton.addEventListener("click", () => {
    retroEnabled = !retroEnabled;
    updateToggle(retroButton, retroEnabled);
    syncScreens();
  });
  shakeButton.addEventListener("click", () => {
    shakeEnabled = !shakeEnabled;
    updateToggle(shakeButton, shakeEnabled);
  });
  flickerButton.addEventListener("click", () => {
    reducedFlicker = !reducedFlicker;
    updateToggle(flickerButton, reducedFlicker);
    lastPrologueDraw = -1;
    syncScreens();
  });
  soundButton.addEventListener("click", toggleSound);
  fovRange.addEventListener("input", () => {
    camera.fov = clampNumber(Number(fovRange.value), 60, 90);
    camera.updateProjectionMatrix();
    fovValue.textContent = String(camera.fov);
  });
  subtitleSize.addEventListener("change", () => {
    subtitleLarge = subtitleSize.value === "large";
    syncScreens();
  });

  devSpeed.addEventListener("input", () => {
    devSpeedMultiplier = clampNumber(Number(devSpeed.value) || DEV_DEFAULTS.speed, 0.25, 4);
    syncDevPanel();
  });
  devLanternPower.addEventListener("input", () => {
    devLanternIntensity = clampNumber(Number(devLanternPower.value) || 0, 0, 8);
    syncDevPanel();
  });
  devLanternDistance.addEventListener("input", () => {
    devLanternRange = clampNumber(Number(devLanternDistance.value) || DEV_DEFAULTS.lanternDistance, 1, 30);
    syncDevPanel();
  });
  devHealth.addEventListener("input", () => {
    devHealthDraft = devHealth.value;
  });
  devHealth.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.code !== "Enter") return;
    event.preventDefault();
    setDevHealth(devHealthDraft === null ? devHealth.value : devHealthDraft);
  });
  devHealthApply.addEventListener("click", () => {
    setDevHealth(devHealthDraft === null ? devHealth.value : devHealthDraft);
  });
  [["dev-health-minus-25", -25], ["dev-health-minus-5", -5], ["dev-health-plus-5", 5], ["dev-health-plus-25", 25]].forEach(([id, delta]) => {
    byId(id).addEventListener("click", () => setDevHealth(playerHealth + delta));
  });
  Object.entries(devToggleInputs).forEach(([name, input]) => {
    input.addEventListener("change", () => {
      devOverlayState[name] = input.checked;
      if (input.checked) devOverlaysEngaged = true;
      devRefreshRemaining = 0;
      if (mode === "playing" && devOverlaysEngaged) rebuildDevDebug();
      else syncDevOverlayVisibility();
    });
  });
  devReset.addEventListener("click", () => {
    resetDevSettings();
    if (mode === "playing" && devOverlaysEngaged) rebuildDevDebug();
    else syncDevOverlayVisibility();
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("resize", resize);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  renderer.domElement.addEventListener("mousedown", onMouseDown);
  renderer.domElement.addEventListener("contextmenu", onContextMenu);
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    fatal.textContent = "Le contexte WebGL a été perdu. Recharge cette page pour relancer le prototype.";
    fatal.classList.remove("hidden");
  });

  updateToggle(soundButton, soundEnabled);
  updateToggle(lanternButton, lanternOn);
  updateToggle(animationButton, animationEnabled);
  updateToggle(retroButton, retroEnabled);
  updateToggle(shakeButton, shakeEnabled);
  updateToggle(flickerButton, reducedFlicker);
  fovValue.textContent = String(camera.fov);
  syncContinueButton();
  syncScreens();
  resize();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const step = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    if (mode === "menu" || (mode === "options" && optionsReturnMode === "menu")) {
      updateMenuCamera(time);
      if (!isMission2Active()) {
        arrival.update(step, time, false, true, null, animationEnabled);
        interactions.update(time, animationEnabled);
      }
      mission.update(0, time, { active: false, mode: "menu", timerActive: false, lanternOn, animationEnabled, dialogueOpen: false });
      mission.drainEvents();
      if (!isMission2Active()) {
        arrival.updateInteriors(worldTime, animationEnabled);
        environment.update(camera, time, animationEnabled);
      }
      renderer.render(scene, camera);
    } else if (mode === "prologue") {
      updatePrologue(step);
    } else if (mode === "blackout") {
      if (isMission2Active()) {
        const events = mission.update(0, time, { active: false, mode: "blackout", timerActive: false, lanternOn, animationEnabled, dialogueOpen: false });
        handleGameEvents(events);
      }
      blackoutRemaining -= step;
      if (blackoutRemaining <= 0) {
        if (blackoutNext === "respawn") respawnPlayer();
        else startPlaying();
      }
    } else if (mode === "rite-fade") {
      riteFadeElapsed += step;
      const opacity = clampNumber(riteFadeElapsed / RITE_FADE_SECONDS, 0, 1);
      blackout.style.opacity = opacity.toFixed(3);
      renderer.render(scene, camera);
      if (riteFadeElapsed >= RITE_FADE_SECONDS + RITE_BLACK_HOLD_SECONDS) finishRiteFade();
    } else if (mode === "playing") {
      const mission2Active = isMission2Active();
      const worldRunning = !devOpen && !devResumePending;
      const timerActive = started && !dialogue && worldRunning;
      const worldStep = worldRunning ? step : 0;
      worldTime += worldStep;
      updatePlayer(worldStep, worldTime);
      const missionEvents = mission.update(worldStep, worldTime, {
        active: timerActive,
        mode,
        timerActive,
        lanternOn,
        animationEnabled,
        dialogueOpen: Boolean(dialogue)
      });
      handleGameEvents(missionEvents);
      if (mode !== "playing") {
        if (isMission2Active()) {
          mission.update(0, time, { active: false, mode: "blackout", timerActive: false, lanternOn, animationEnabled, dialogueOpen: false });
          mission.drainEvents();
        }
        updateAudio(time, nearestFireDistance);
        return;
      }
      if (!mission2Active) {
        if (timerActive) updateRodeurBreath(worldTime);
        const inVillage = mission.getState().zone === "village";
        // Les fuyards poursuivent leur course hors écran. Leurs sprites extérieurs
        // restent masqués dans les autres zones, mais leurs états intérieur/extérieur
        // restent cohérents si le joueur entre avant la fin de la fuite.
        const closedDoors = arrival.update(
          worldStep,
          worldTime,
          inVillage && worldRunning,
          inVillage,
          worldRunning ? mission.getState().zone : null,
          animationEnabled
        );
        if (inVillage && closedDoors > 0) playDoorSlam(closedDoors);
        handleWitnessEvents(arrival.updateWitness(worldStep, worldTime, inVillage && timerActive, inVillage, animationEnabled));
        updateWitnessSubtitle(timerActive ? worldStep : 0);
        arrival.updateInteriors(worldTime, animationEnabled, worldStep, worldRunning ? mission.getState().zone : null);
        if (inVillage) interactions.update(worldTime, animationEnabled, worldStep);
      }
      updateReticle(getCurrentInteraction());
      updateCombatHud(worldStep);
      updateMissionHud();
      if (!mission2Active && mission.getState().zone === "village") environment.update(camera, worldTime, animationEnabled);
      updateDevMode(step);
      renderer.render(scene, camera);
    } else if ((mode === "paused" || mode === "options") && pauseReturnMode === "playing") {
      const events = mission.update(0, time, { active: false, mode, timerActive: false, lanternOn, animationEnabled, dialogueOpen: Boolean(dialogue) });
      if (isMission2Active()) handleGameEvents(events);
      else mission.drainEvents();
      if (!isMission2Active()) {
        arrival.updateInteriors(worldTime, animationEnabled);
        if (mission.getState().zone === "village") {
          interactions.update(time, animationEnabled);
          environment.update(camera, time, animationEnabled);
        }
      }
      renderer.render(scene, camera);
    }
    updateAudio(time, nearestFireDistance);
  }
  animate();
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  try {
    init();
  } catch (error) {
    const fatal = document.getElementById("fatal");
    const startOverlay = document.getElementById("start-overlay");
    if (startOverlay) startOverlay.classList.add("hidden");
    if (fatal) {
      fatal.textContent = "Impossible de démarrer le prototype WebGL : " + error.message;
      fatal.classList.remove("hidden");
    }
    console.error(error);
  }
}
