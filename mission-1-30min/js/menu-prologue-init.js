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
  const dialogueElement = byId("dialogue");
  const dialogueTitle = byId("dialogue-title");
  const dialogueText = byId("dialogue-text");
  const closeDialogueButton = byId("close-dialogue");
  const menuScreen = byId("menu-screen");
  const newGameButton = byId("new-game");
  const exploreButton = byId("explore-village");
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
  const mission = createMission1System(scene, camera, {
    villageObjects,
    rodeurs,
    isAttacking: () => attackHitPending
  });
  arrival.attachInteriors(mission.getZoneGroups());

  const keys = {};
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
  let lanternOn = true;
  let animationEnabled = true;
  let retroEnabled = true;
  let soundEnabled = true;
  let shakeEnabled = true;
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
  let lastPrologueDraw = -1;
  let blackoutRemaining = 0;
  let nextHeartbeat = 0;
  let nearestFireDistance = 99;
  let blackoutNext = "start";
  let currentDialogueId = null;
  let missionComplete = false;
  let zoneBannerRemaining = 0;

  function updateToggle(button, active) {
    button.setAttribute("aria-pressed", String(active));
    button.querySelector(".state").textContent = active ? "OUI" : "NON";
  }

  function clearInput() {
    Object.keys(keys).forEach((key) => { keys[key] = false; });
    dragging = false;
    attackRequested = false;
    attackHitPending = false;
    mission.clearRequestedActions();
  }

  function exitPointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
  }

  function syncScreens() {
    const prologueBehindPanel = (mode === "paused" && pauseReturnMode === "prologue")
      || (mode === "options" && optionsReturnMode === "paused" && pauseReturnMode === "prologue");
    menuScreen.classList.toggle("hidden", mode !== "menu");
    prologueScreen.classList.toggle("hidden", mode !== "prologue" && !prologueBehindPanel);
    pauseScreen.classList.toggle("hidden", mode !== "paused");
    optionsScreen.classList.toggle("hidden", mode !== "options");
    blackout.classList.toggle("hidden", mode !== "blackout");
    hud.classList.toggle("hidden", mode !== "playing" && !(mode === "paused" && pauseReturnMode === "playing"));
    startOverlay.classList.toggle("hidden", !(mode === "playing" && !started && !dialogue));
    helpOverlay.classList.toggle("hidden", !(mode === "playing" && started && !dialogue));
    dialogueElement.classList.toggle("hidden", !(mode === "playing" && dialogue));
    if (mode !== "playing" || dialogue) attackWarning.classList.add("hidden");
    const reticleVisible = mode === "playing" && started && !dialogue;
    reticle.classList.toggle("hidden", !reticleVisible);
    if (!reticleVisible) {
      reticle.classList.remove("is-interactable");
      reticle.setAttribute("data-interaction", "");
      interactionPrompt.textContent = "";
    }
    grain.classList.toggle("hidden", !retroEnabled || mode === "blackout" || mode === "prologue");
    lanternStatus.textContent = lanternOn ? "LANTERNE · ALLUMÉE" : "LANTERNE · ÉTEINTE";
    document.body.classList.toggle("large-subtitles", subtitleLarge);
    document.body.classList.toggle("reduced-flicker", reducedFlicker);
    document.body.setAttribute("data-mode", mode);
  }

  function ensureAudio() {
    return audio.ensure();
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

  function updateAudio(time, nearestFireDistance = 99) {
    let audioMode = mode;
    if (mode === "options") audioMode = optionsReturnMode === "menu" ? "menu" : "paused";
    if (mode === "paused") audioMode = pauseReturnMode === "prologue" ? "prologue" : "paused";
    audio.update(time, audioMode, nearestFireDistance, Math.max(rodeurs.getThreatLevel(), mission.getThreatLevel()));
  }

  function updateHealthView() {
    const maximum = mission ? mission.getMaxHp() : 100;
    view.updateBlood(playerHealth, maximum);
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

  function triggerDeath() {
    if (mode !== "playing") return;
    audio.playDeath();
    mode = "blackout";
    blackoutNext = "respawn";
    blackoutRemaining = PROLOGUE_BLACKOUT_SECONDS;
    attackHitPending = false;
    clearInput();
    exitPointerLock();
    showCombatMessage("");
    syncScreens();
  }

  function respawnPlayer() {
    const value = mission.respawn();
    camera.position.set(value.x, 1.6, value.z);
    yaw = value.yaw;
    pitch = 0;
    playerHealth = mission.getMaxHp();
    attackTime = -10;
    attackHitPending = false;
    attackRequested = false;
    mode = "playing";
    started = false;
    blackoutNext = "start";
    handleGameEvents(mission.drainEvents());
    updateHealthView();
    updateMissionHud();
    syncScreens();
  }

  function handleGameEvents(events) {
    let incomingDamage = 0;
    let confirmedHits = 0;
    let confirmedKills = 0;
    let heartHits = 0;
    events.forEach((event) => {
      if (event.type === "alert" || event.type === "bossPhase") audio.playRodeurAlert();
      else if (event.type === "telegraph" || event.type === "bossTelegraph") audio.playRodeurTelegraph();
      else if (event.type === "attack" || event.type === "bossStrike") audio.playRodeurAttack();
      else if (event.type === "playerHit") {
        if (mission.canTakeDamage()) {
          incomingDamage += event.damage;
          mission.notifyDamage(event.damage);
        } else if (mission.isDashing()) {
          showCombatMessage("PAS DE CENDRE · ATTAQUE ÉVITÉE", 0.55);
        }
      } else if (event.type === "hit" || event.type === "bossHit") {
        confirmedHits += 1;
        if (event.type === "bossHit" && event.heart) heartHits += 1;
      } else if (event.type === "kill") confirmedKills += 1;
      else if (event.type === "healStart") showCombatMessage("SOIN EN COURS · 1 SECONDE VULNÉRABLE", 1);
      else if (event.type === "healInterrupt") showCombatMessage("SOIN INTERROMPU · FIOLE PERDUE", 1.2);
      else if (event.type === "healEnd") {
        playerHealth = Math.min(mission.getMaxHp(), playerHealth + event.amount);
        showCombatMessage("SOIN TERMINÉ · +45 VIE", 0.9);
        updateHealthView();
      } else if (event.type === "checkpoint") {
        playerHealth = event.maxHp;
        showCombatMessage(`CHECKPOINT · ${event.id.toUpperCase()} · FIALES RECHARGÉES`, 1.5);
        updateHealthView();
      } else if (event.type === "respawn") {
        camera.position.set(event.x, 1.6, event.z);
        yaw = event.yaw;
        playerHealth = event.maxHp;
        showCombatMessage(`RETOUR AU CHECKPOINT · MORT ${event.deaths}`, 1.8);
        updateHealthView();
      } else if (event.type === "reward") {
        playerHealth = Math.min(event.maxHp, playerHealth + event.heal);
        showCombatMessage("PAS DE CENDRE DÉBLOQUÉ · VIE MAXIMALE 125", 2.4);
        audio.playTransition();
        updateHealthView();
      } else if (event.type === "zone") {
        zoneBanner.textContent = event.title.toUpperCase();
        zoneBannerRemaining = 2.2;
      } else if (event.type === "dialogue") {
        setDialogue(event.value);
      } else if (event.type === "tutorialReset") {
        showCombatMessage(event.message, 2.2);
        audio.playHurt();
      } else if (event.type === "tutorialCrossed") {
        showCombatMessage(event.kind === "hole" ? "TROU FRANCHI" : "FLAMMES FRANCHIES", 0.9);
      } else if (event.type === "dash") {
        audio.playStep();
      } else if (event.type === "hidden") {
        showCombatMessage("CACHÉ · LES CRÉATURES PERDENT TA TRACE", 1.2);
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
      } else if (event.type === "pursuit") {
        showCombatMessage("MAUVAISE VANNE · ÉTEINS F PUIS CACHE-TOI", 2);
        audio.playRodeurAlert();
      } else if (event.type === "pursuitEnd") {
        showCombatMessage("LE FLUX PASSE · VANNES RÉINITIALISÉES", 1.5);
      } else if (event.type === "puzzleSolved") {
        showCombatMessage("ŒIL · MAIN · CŒUR · LE PASSAGE EST OUVERT", 1.8);
        audio.playTransition();
      } else if (event.type === "bossDown") {
        showCombatMessage(`MÈRE DES CENDRES VAINCUE · ${missionTimeLabel(event.activeTime)}`, 2.6);
        audio.playBell();
      } else if (event.type === "relic" || event.type === "relicDeposit") {
        audio.playTransition();
      } else if (event.type === "wellReflection") {
        audio.playHeartbeat();
      } else if (event.type === "complete") {
        missionComplete = true;
        showCombatMessage("VERTICAL SLICE TERMINÉE · CONSULTES LES STATISTIQUES EN PAUSE", 3);
      }
    });
    if (confirmedHits > 0) {
      audio.playImpact();
      showCombatMessage(heartHits > 0 ? `CŒUR TOUCHÉ · ${heartHits} COUP(S) RENFORCÉ(S)` : confirmedKills > 0 ? "RÔDEUR ABATTU" : "COUP CONFIRMÉ", 0.65);
    }
    if (incomingDamage > 0 && mode === "playing") {
      playerHealth = Math.max(0, playerHealth - incomingDamage);
      audio.playHurt();
      showCombatMessage("COUP REÇU", 0.8);
      updateHealthView();
      if (playerHealth <= 0) triggerDeath();
    }
  }

  function renderDialoguePage() {
    if (!dialogue) return;
    const page = dialoguePages[dialoguePageIndex] || { title: dialogue.title, text: dialogue.text };
    dialogueTitle.textContent = page.title || dialogue.title || "";
    dialogueText.textContent = page.text || "";
    closeDialogueButton.textContent = dialoguePageIndex < dialoguePages.length - 1 ? "Continuer [E]" : "Fermer [E]";
  }

  function setDialogue(value) {
    dialogue = value;
    currentDialogueId = value && value.id ? value.id : null;
    if (value && value.teleport) {
      camera.position.set(value.x, 1.6, value.z);
      if (Number.isFinite(value.yaw)) {
        yaw = value.yaw;
        pitch = 0;
      }
    }
    dialoguePages = value
      ? (Array.isArray(value.pages) && value.pages.length ? value.pages : [{ title: value.title, text: value.text }])
      : [];
    dialoguePageIndex = 0;
    if (value) {
      renderDialoguePage();
      clearInput();
      // Le dialogue gèle les commandes sans quitter la capture du pointeur.
      // E fait défiler puis referme le texte sans imposer un clic de reprise.
    }
    syncScreens();
  }

  function finishDialogue(completed = true) {
    const completedId = currentDialogueId;
    clearInput();
    setDialogue(null);
    if (completed && completedId) {
      mission.completeDialogue(completedId);
      handleGameEvents(mission.drainEvents());
    }
    updateMissionHud();
  }

  function advanceDialogue() {
    if (!dialogue) return;
    if (dialoguePageIndex < dialoguePages.length - 1) {
      dialoguePageIndex += 1;
      renderDialoguePage();
      return;
    }
    finishDialogue();
  }

  function getInteractionChoice() {
    const missionTarget = mission.getNearestInteraction(camera.position);
    const legacyTarget = mission.getState().zone === "village"
      ? interactions.getNearestInteraction(camera.position)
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
    const visible = mode === "playing" && started && !dialogue;
    const active = visible ? (target || null) : null;
    reticle.classList.toggle("hidden", !visible);
    reticle.classList.toggle("is-interactable", Boolean(active));
    reticle.setAttribute("data-interaction", active ? active.id : "");
    interactionPrompt.textContent = active ? `E · ${active.label}${active.locked ? " · VERROUILLÉ" : ""}` : "";
  }

  function handleInteract() {
    if (mode !== "playing" || !started || dialogue) return false;
    const choice = getInteractionChoice();
    const value = choice.mission
      ? mission.interact(camera.position)
      : choice.legacy
        ? interactions.interact(camera.position)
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
    view.lanternMesh.visible = lanternOn;
    mission.onLanternChanged(lanternOn);
    updateToggle(lanternButton, lanternOn);
    syncScreens();
  }

  function resetCombatState() {
    playerHealth = mission ? mission.getMaxHp() : 100;
    attackTime = -10;
    attackHitPending = false;
    attackRequested = false;
    stepDistance = 0;
    combatMessageRemaining = 0;
    nearestFireDistance = 99;
    rodeurs.reset();
    attackWarning.classList.add("hidden");
    combatMessage.textContent = "";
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
    ensureAudio();
    playBell();
    clearInput();
    exitPointerLock();
    dialogue = null;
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

  function startPlaying() {
    clearInput();
    dialogue = null;
    dialoguePages = [];
    dialoguePageIndex = 0;
    started = false;
    arrivalSeen = false;
    const spawn = mission.reset();
    currentDialogueId = null;
    missionComplete = false;
    blackoutNext = "start";
    camera.position.set(spawn.x, 1.6, spawn.z);
    yaw = spawn.yaw;
    pitch = 0;
    resetCombatState();
    objective.textContent = "REJOINDRE LE MOULIN · EXPLORATION FACULTATIVE";
    mode = "playing";
    arrival.reset();
    interactions.reset();
    view.weaponRoot.visible = true;
    view.lanternMesh.visible = lanternOn;
    updatePlayer(0, 0);
    arrival.update(0, 0);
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

  function finishPrologue() {
    if (mode !== "prologue") return;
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
    pauseReturnMode = mode;
    mode = "paused";
    clearInput();
    exitPointerLock();
    if (pauseReturnMode === "playing") started = false;
    pauseKicker.textContent = pauseReturnMode === "prologue" ? "Prologue interrompu" : "Pause";
    updateMissionHud();
    syncScreens();
  }

  function resumeGame() {
    if (mode !== "paused") return;
    mode = pauseReturnMode;
    if (mode === "playing") started = false;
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
    clearInput();
    exitPointerLock();
    dialogue = null;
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
    syncScreens();
  }

  function resetPosition() {
    startPlaying();
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    audio.setEnabled(soundEnabled);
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
    if (mode !== "playing" || dialogue || event.button !== 0) return;
    ensureAudio();
    const resumeOnly = !started;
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
    if (mode !== "playing" || !started || dialogue) return;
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

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    clearInput();
    if (mode === "playing" || mode === "prologue") pauseGame();
  }

  function onPointerLockChange() {
    if (!document.pointerLockElement && mode === "playing" && started && !dialogue) {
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
    nearestFireDistance = Math.min(...FIRE_SPRITES.map((fire) => Math.hypot(camera.position.x - fire.x, camera.position.z - fire.z)));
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
    const controlActive = started && !dialogue;
    const next = mission.movePlayer(camera.position, yaw, keys, controlActive ? step : 0, !controlActive);
    const traveled = Math.hypot(next.x - previousX, next.z - previousZ);
    camera.position.set(next.x, next.y, next.z);
    if (traveled > 0.0001 && !dialogue) {
      stepDistance += traveled;
      if (stepDistance >= 1.45) {
        stepDistance %= 1.45;
        audio.playStep();
      }
    }
    if (!arrivalSeen && mission.getState().zone === "village" && next.z <= VILLAGE_ENTRY_Z) {
      arrivalSeen = true;
      arrival.trigger();
      playBell();
    }

    if (attackRequested && started && !dialogue) {
      attackRequested = false;
      if (time - attackTime >= PLAYER_SWORD_COOLDOWN) {
        attackTime = time;
        attackHitPending = true;
        audio.playSword();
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

    const zone = mission.getState().zone;
    if (zone === "village") {
      nearestFireDistance = Math.min(...FIRE_SPRITES.map((fire) => Math.hypot(camera.position.x - fire.x, camera.position.z - fire.z)));
    } else if (zone === "exit") {
      nearestFireDistance = Math.hypot(camera.position.x - 200, camera.position.z + 10);
    } else {
      nearestFireDistance = 99;
    }
    const dread = clampNumber(1 - nearestFireDistance / 7, 0, 1);
    const tick = Math.floor(time * 12);
    if (shakeEnabled) {
      camera.rotation.z = (noise(tick + 71) - 0.5) * (0.002 + dread * 0.008 + attackPose.shake * 0.012);
      camera.rotation.x = pitch + (noise(tick + 91) - 0.5) * dread * 0.004;
    }
    view.weaponRoot.visible = true;
    view.weaponRoot.position.copy(camera.position);
    view.weaponRoot.quaternion.copy(camera.quaternion);
    view.lanternMesh.visible = lanternOn && !mission.getState().player.hidden;
    view.lanternLight.position.copy(camera.position);
    view.lanternLight.intensity = lanternOn && !mission.getState().player.hidden ? 2.7 + noise(tick + 907) * 0.55 : 0;
  }

  function updateCombatHud(step) {
    const telegraph = mission.getNearestTelegraph();
    const labels = {
      rodeur: "! · BRAS LEVÉ · RECULE",
      sweep: "! · BALAYAGE · SORS DU CONE",
      rain: "! · PLUIE DE CENDRE · QUITTE LES ANNEAUX",
      embrace: "! · ÉTREINTE · ÉLOIGNE-TOI",
      fireline: "! · LIGNE DE FEU · CHANGE D’AXE"
    };
    attackWarning.textContent = telegraph ? labels[telegraph.type] || labels.rodeur : "";
    attackWarning.classList.toggle("hidden", !(mode === "playing" && started && !dialogue && telegraph));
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
    fioleStatus.textContent = `R · FIALES ${state.fioles}/2${state.healTimer > 0 ? ` · SOIN ${state.healTimer.toFixed(1)} S` : ""}`;
    dashStatus.textContent = state.dashUnlocked
      ? `MAJ · PAS DE CENDRE${state.dashCooldown > 0 ? ` · ${state.dashCooldown.toFixed(2)} S` : " · PRÊT"}`
      : "MAJ · CAPACITÉ VERROUILLÉE";
    bossHud.classList.toggle("hidden", !state.bossVisible);
    if (state.bossVisible) {
      bossPhase.textContent = `MÈRE DES CENDRES · PHASE ${state.bossPhase}`;
      bossHealthFill.style.width = `${clampNumber(state.bossHp / state.bossMaxHp * 100, 0, 100)}%`;
    }
    pauseStats.textContent = missionComplete
      ? `Mission terminée · temps actif ${state.activeTimeLabel} · combat ${state.bossFightDurationLabel} · rite ${state.riteTimeLabel} · morts ${state.stats.deaths} · distance ${Math.round(state.stats.distance)} m.`
      : `Temps actif ${state.activeTimeLabel} · combat ${state.bossFightDurationLabel} · rite ${state.riteTimeLabel} · morts ${state.stats.deaths} · checkpoints de session uniquement.`;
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
  exploreButton.addEventListener("click", startPlaying);
  menuOptionsButton.addEventListener("click", () => openOptions("menu"));
  resumeButton.addEventListener("click", resumeGame);
  pauseOptionsButton.addEventListener("click", () => openOptions("paused"));
  restartPrologueButton.addEventListener("click", startPrologue);
  resetButton.addEventListener("click", resetPosition);
  returnMenuButton.addEventListener("click", returnToMenu);
  closeOptionsButton.addEventListener("click", closeOptions);
  closeDialogueButton.addEventListener("click", advanceDialogue);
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
      arrival.update(step, time);
      interactions.update(time, animationEnabled);
      mission.update(0, time, { active: false, mode: "menu", timerActive: false, lanternOn, animationEnabled });
      mission.drainEvents();
      arrival.updateInteriors(time, animationEnabled);
      environment.update(camera, time, animationEnabled);
      renderer.render(scene, camera);
    } else if (mode === "prologue") {
      updatePrologue(step);
    } else if (mode === "blackout") {
      blackoutRemaining -= step;
      if (blackoutRemaining <= 0) {
        if (blackoutNext === "respawn") respawnPlayer();
        else startPlaying();
      }
    } else if (mode === "playing") {
      updatePlayer(step, time);
      const timerActive = started && !dialogue;
      const missionEvents = mission.update(step, time, {
        active: timerActive,
        mode,
        timerActive,
        lanternOn,
        animationEnabled
      });
      handleGameEvents(missionEvents);
      if (mode !== "playing") {
        updateAudio(time, nearestFireDistance);
        return;
      }
      const inVillage = mission.getState().zone === "village";
      // Les fuyards poursuivent leur course hors écran. Leurs sprites extérieurs
      // restent masqués dans les autres zones, mais leurs états intérieur/extérieur
      // restent cohérents si le joueur entre avant la fin de la fuite.
      const closedDoors = arrival.update(step, time, inVillage, inVillage);
      if (inVillage && closedDoors > 0) playDoorSlam(closedDoors);
      arrival.updateInteriors(time, animationEnabled);
      if (inVillage) interactions.update(time, animationEnabled);
      updateReticle(getCurrentInteraction());
      updateCombatHud(step);
      updateMissionHud();
      if (inVillage) environment.update(camera, time, animationEnabled);
      renderer.render(scene, camera);
    } else if ((mode === "paused" || mode === "options") && pauseReturnMode === "playing") {
      mission.update(0, time, { active: false, mode, timerActive: false, lanternOn, animationEnabled });
      mission.drainEvents();
      arrival.updateInteriors(time, animationEnabled);
      if (mission.getState().zone === "village") {
        interactions.update(time, animationEnabled);
        environment.update(camera, time, animationEnabled);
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
