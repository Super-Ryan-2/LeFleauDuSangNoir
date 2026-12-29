// Interface, entrées et bootstrap navigateur des missions 3 et 4.
// PC : pointer lock, clavier/souris remappables. Tactile : Pointer Events multi-touch,
// joystick, glissement caméra et boutons, sans pointer lock. Aucune voix : tout est
// en sous-titres. Les options de confort incluent la fenêtre de contre élargie et
// la réduction des dégâts ennemis prévues par la bible.

const GalliaUI = (() => {
  const DEFAULT_BINDINGS = {
    forward: "KeyW", back: "KeyS", left: "KeyA", right: "KeyD",
    attack: "Mouse0", counter: "Mouse2", interact: "KeyE", dash: "ShiftLeft",
    jump: "Space", heal: "KeyR", lantern: "KeyF", pause: "Escape"
  };

  function boot(content) {
    const $ = (id) => document.getElementById(id);
    const dom = {
      game: $("game"), hud: $("hud"), objective: $("objective"), timer: $("mission-timer"),
      progress: $("mission-progress"), zone: $("zone-banner"), prompt: $("interaction-prompt"),
      reticle: $("reticle"), fiole: $("fiole-status"), capacity: $("dash-status"),
      healthFill: $("health-fill"), bossHud: $("boss-hud"), bossPhase: $("boss-phase"), bossFill: $("boss-health-fill"),
      warning: $("attack-warning"), combat: $("combat-message"), subtitle: $("witness-subtitle"),
      menu: $("menu-screen"), pause: $("pause-screen"), options: $("options-screen"),
      dialogue: $("dialogue"), dialogueTitle: $("dialogue-title"), dialogueText: $("dialogue-text"),
      dialogueSpeaker: $("dialogue-speaker"), dialogueChoices: $("dialogue-choices"),
      blackout: $("blackout"), start: $("start-overlay"), death: $("death-screen"), end: $("end-screen"),
      endText: $("end-text"), vision: $("vision-screen"), visionCanvas: $("vision-canvas"), visionText: $("vision-text"),
      touch: $("touch-controls"), fatal: $("fatal"), continueButton: $("continue-game"),
      mobileContinueButton: $("mobile-continue-game"), pauseStats: $("pause-stats")
    };

    const game = GalliaEngine.createGame(content);
    GalliaRuntime.create(game);
    game.options = loadOptions();
    game.bindings = loadBindings();

    // ------------------------------------------------------------- Three.js
    let renderer = null;
    let scene = null;
    let camera = null;
    let lantern = null;
    let swordMesh = null;
    let swordAttackTime = -1;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
      renderer.setPixelRatio(1);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.domElement.id = "gl";
      dom.game.insertBefore(renderer.domElement, dom.game.firstChild);
      scene = new THREE.Scene();
      scene.background = new THREE.Color(content.skyColor || DA.night);
      scene.fog = new THREE.Fog(new THREE.Color(content.fogColor || DA.night), content.fogNear || 8, content.fogFar || 46);
      camera = new THREE.PerspectiveCamera(game.options.fov || 68, window.innerWidth / window.innerHeight, 0.05, 120);
      camera.userData.persistent = true;
      scene.add(camera);
      const ambient = new THREE.AmbientLight(new THREE.Color(content.ambientColor || DA.basaltLight), content.ambientIntensity || 0.42);
      ambient.userData.persistent = true;
      scene.add(ambient);
      const moon = new THREE.DirectionalLight(new THREE.Color(DA.basaltPale), 0.35);
      moon.position.set(12, 24, 8);
      moon.userData.persistent = true;
      scene.add(moon);
      lantern = new THREE.PointLight(new THREE.Color(DA.fireLight), 2.4, 16, 1.6);
      lantern.position.set(0.2, -0.1, 0.1);
      camera.add(lantern);
      // Épée à la première personne, texture procédurale DA.
      const swordTexture = pixelTexture("m34-sword", 8, 64, (context) => {
        px(context, DA.metalLight, 3, 0, 2, 44);
        px(context, DA.white, 3, 0, 1, 44);
        px(context, DA.metalDark, 2, 44, 4, 3);
        px(context, DA.woodDark, 3, 47, 2, 12);
        px(context, DA.gold, 2, 58, 4, 3);
      });
      const swordMaterial = new THREE.MeshBasicMaterial({ map: swordTexture.texture, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
      const swordGeometry = new THREE.PlaneGeometry(0.14, 1.05);
      swordMesh = new THREE.Mesh(swordGeometry, swordMaterial);
      swordMesh.position.set(0.42, -0.42, -0.85);
      swordMesh.rotation.set(0.1, -0.2, -0.35);
      camera.add(swordMesh);
      game.setScene(scene);
      game.scene = scene;
      game.camera = camera;
    } catch (e) {
      dom.fatal.classList.remove("hidden");
      dom.fatal.textContent = "WebGL indisponible : " + e.message;
    }

    // ------------------------------------------------------------- Options et saves
    function loadOptions() {
      const base = { sound: true, shake: true, flicker: false, subtitleLarge: false, fov: 68, counterAssist: false, enemyDamageReduction: false, lantern: true };
      try {
        const raw = localStorage.getItem("gallia.options.v1");
        if (raw) return Object.assign(base, JSON.parse(raw));
      } catch (e) { /* options par défaut */ }
      return base;
    }
    function saveOptions() {
      try { localStorage.setItem("gallia.options.v1", JSON.stringify(game.options)); } catch (e) { /* ignoré */ }
      applyOptions();
    }
    function loadBindings() {
      try {
        const raw = localStorage.getItem("gallia.bindings.v1");
        if (raw) return Object.assign(Object.assign({}, DEFAULT_BINDINGS), JSON.parse(raw));
      } catch (e) { /* défaut */ }
      return Object.assign({}, DEFAULT_BINDINGS);
    }
    function saveBindings() {
      try { localStorage.setItem("gallia.bindings.v1", JSON.stringify(game.bindings)); } catch (e) { /* ignoré */ }
    }
    function applyOptions() {
      GalliaAudio.setEnabled(game.options.sound);
      if (camera) camera.fov = game.options.fov;
      if (camera) camera.updateProjectionMatrix();
      if (lantern) lantern.visible = game.options.lantern;
      document.body.classList.toggle("subtitles-large", !!game.options.subtitleLarge);
      document.body.classList.toggle("reduce-flicker", !!game.options.flicker);
    }

    function refreshContinue() {
      let valid = null;
      try { valid = GalliaLogic.deserializeProgress(localStorage.getItem(content.saveKey), content.id, content.checkpoints.map((c) => c.id)); } catch (e) { valid = null; }
      const label = valid ? "Checkpoint : " + (content.checkpoints.find((c) => c.id === valid.checkpoint) || {}).label : "Aucune sauvegarde";
      [dom.continueButton, dom.mobileContinueButton].forEach((button) => {
        if (!button) return;
        button.disabled = !valid;
        const small = button.querySelector("small");
        if (small) small.textContent = label;
      });
    }

    function loadedProgress() {
      try { return GalliaLogic.deserializeProgress(localStorage.getItem(content.saveKey), content.id, content.checkpoints.map((c) => c.id)); }
      catch (e) { return null; }
    }

    function updateStartOverlay() {
      if (!dom.start) return;
      const visible = !game.tactile && game.mode === "playing" && !game.pointerLocked;
      dom.start.classList.toggle("hidden", !visible);
    }

    // ------------------------------------------------------------- HUD
    const ui = {
      setObjective(text) { if (dom.objective) dom.objective.textContent = text; },
      setProgress(text) { if (dom.progress) dom.progress.textContent = text; },
      showCombatMessage(text, duration = 2.6) {
        if (!dom.combat) return;
        dom.combat.textContent = text;
        dom.combat.classList.remove("hidden");
        clearTimeout(ui._combatTimer);
        ui._combatTimer = setTimeout(() => dom.combat.classList.add("hidden"), duration * 1000);
      },
      showZoneBanner(name) {
        if (!dom.zone) return;
        dom.zone.textContent = name;
        dom.zone.classList.remove("hidden");
        clearTimeout(ui._zoneTimer);
        ui._zoneTimer = setTimeout(() => dom.zone.classList.add("hidden"), 2600);
      },
      showAttackWarning(text) {
        if (!dom.warning) return;
        dom.warning.textContent = text;
        dom.warning.classList.remove("hidden");
        clearTimeout(ui._warningTimer);
        ui._warningTimer = setTimeout(() => dom.warning.classList.add("hidden"), 1200);
      },
      flashDamage() {
        document.body.classList.add("damage-flash");
        setTimeout(() => document.body.classList.remove("damage-flash"), 160);
        if (game.options.shake) game.shakeTimer = 0.25;
      },
      showBossHud(boss) {
        if (!dom.bossHud) return;
        dom.bossHud.classList.remove("hidden");
        ui.updateBossHud(boss);
      },
      updateBossHud(boss) {
        if (!boss || !dom.bossHud) return;
        const phaseLabel = game.bossKind === "boss3"
          ? (boss.face === "red" ? "VISAGE ROUGE" : "VISAGE MÉTALLIQUE")
          : (boss.nodeExposed ? "NŒUD EXPOSÉ" : "NŒUD PROTÉGÉ");
        dom.bossPhase.textContent = boss.name.toUpperCase() + " · PHASE " + boss.phase + " · " + phaseLabel;
        dom.bossFill.style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + "%";
      },
      hideBossHud() { if (dom.bossHud) dom.bossHud.classList.add("hidden"); },
      showDeathScreen() { if (dom.death) dom.death.classList.remove("hidden"); },
      hideDeathScreen() { if (dom.death) dom.death.classList.add("hidden"); },
      showEndScreen(nextLabel) {
        if (!dom.end) return;
        dom.end.classList.remove("hidden");
        if (dom.endText) dom.endText.textContent = content.endText(nextLabel, game);
        if (document.pointerLockElement) document.exitPointerLock();
      },
      animateSword() { swordAttackTime = 0; },
      showSubtitle(text, duration = 3.4) {
        if (!dom.subtitle) return;
        dom.subtitle.textContent = text;
        dom.subtitle.classList.remove("hidden");
        clearTimeout(ui._subtitleTimer);
        ui._subtitleTimer = setTimeout(() => dom.subtitle.classList.add("hidden"), duration * 1000);
      },
      updateHud(g, dt) {
        if (dom.timer) {
          const total = Math.floor(g.playTime);
          const mm = String(Math.floor(total / 60)).padStart(2, "0");
          const ss = String(total % 60).padStart(2, "0");
          dom.timer.textContent = "ACTIF " + mm + ":" + ss + " · MORTS " + g.deaths;
        }
        if (dom.fiole) dom.fiole.textContent = "FIOLES " + g.player.fioles + "/" + g.player.maxFioles;
        if (dom.capacity) {
          const caps = [];
          caps.push(g.player.capabilities.dash ? "MAJ · PAS DE CENDRE" : "MAJ · VERROUILLÉ");
          if (g.player.capabilities.counter) caps.push("CLIC DROIT · CONTRE");
          if (g.player.capabilities.combo) caps.push("COMBO DE SANG");
          dom.capacity.textContent = caps.join(" · ");
        }
        if (dom.healthFill) dom.healthFill.style.width = Math.max(0, (g.player.hp / g.player.maxHp) * 100) + "%";
        const interaction = g.currentInteraction();
        if (dom.prompt && dom.reticle) {
          if (interaction && g.mode === "playing") {
            dom.prompt.textContent = interaction.prompt;
            dom.prompt.classList.remove("hidden");
            dom.reticle.classList.remove("hidden");
          } else {
            dom.prompt.classList.add("hidden");
            dom.reticle.classList.add("hidden");
          }
        }
        if (g.boss && !g.boss.dead) ui.updateBossHud(g.boss);
      },
      startDialogue(id) {
        const dialogue = content.dialogues[id];
        if (!dialogue) return;
        game.mode = "dialogue";
        // Copie de travail des pages : les choix insérés ne mutent pas le contenu canonique.
        game.dialogueState = { id, page: 0, pages: dialogue.pages.slice(), selectedChoice: 0 };
        // Le pointer lock reste actif : seule une pause volontaire le libère.
        dom.dialogue.classList.remove("hidden");
        if (dom.touch) dom.touch.classList.add("hidden");
        renderDialoguePage();
      },
      startVision(id) {
        const vision = content.visions[id];
        if (!vision) return;
        game.mode = "vision";
        game.visionState = { id, line: 0, timer: 0 };
        dom.vision.classList.remove("hidden");
        if (dom.touch) dom.touch.classList.add("hidden");
        drawVisionFrame(vision, 0);
        renderVisionLine();
      }
    };
    game.ui = ui;

    function renderDialoguePage() {
      const state = game.dialogueState;
      const dialogue = content.dialogues[state.id];
      const pages = state.pages || dialogue.pages;
      const page = pages[state.page];
      dom.dialogueTitle.textContent = dialogue.title;
      if (dom.dialogueSpeaker) dom.dialogueSpeaker.textContent = page.speaker || "";
      dom.dialogueText.textContent = page.text;
      dom.dialogueChoices.innerHTML = "";
      const last = state.page >= pages.length - 1;
      if (page.choices && page.choices.length) {
        if (state.selectedChoice >= page.choices.length) state.selectedChoice = 0;
        page.choices.forEach((choice, index) => {
          const button = document.createElement("button");
          button.className = "menu-button dialogue-choice" + (index === state.selectedChoice ? " selected" : "");
          button.type = "button";
          button.dataset.choiceIndex = String(index);
          button.setAttribute("aria-pressed", index === state.selectedChoice ? "true" : "false");
          button.textContent = (index + 1) + ". " + choice.label;
          button.addEventListener("click", () => chooseDialogueChoice(index));
          dom.dialogueChoices.appendChild(button);
        });
      } else {
        state.selectedChoice = 0;
      }
      const close = $("close-dialogue");
      if (close) {
        const choiceHint = page.choices && page.choices.length ? " · 1/2 ou flèches + Entrée" : "";
        close.textContent = (last ? "Fermer [E]" : "Suite [E]") + choiceHint;
      }
    }

    function chooseDialogueChoice(index) {
      const state = game.dialogueState;
      if (!state) return;
      const dialogue = content.dialogues[state.id];
      const pages = state.pages || dialogue.pages;
      const page = pages[state.page];
      if (!page.choices || !page.choices[index]) return;
      const choice = page.choices[index];
      state.selectedChoice = index;
      GalliaAudio.play("ui");
      if (choice.flag) game.flag(choice.flag, true);
      if (choice.pages && choice.pages.length) {
        pages.splice(state.page + 1, 0, ...choice.pages);
        state.page += 1;
        state.selectedChoice = 0;
        renderDialoguePage();
      } else {
        advanceDialogue(true);
      }
    }

    function moveDialogueChoice(delta) {
      const state = game.dialogueState;
      if (!state) return;
      const dialogue = content.dialogues[state.id];
      const pages = state.pages || dialogue.pages;
      const page = pages[state.page];
      if (!page.choices || !page.choices.length) return;
      state.selectedChoice = (state.selectedChoice + delta + page.choices.length) % page.choices.length;
      renderDialoguePage();
    }

    function advanceDialogue(force) {
      const state = game.dialogueState;
      if (!state) return;
      const dialogue = content.dialogues[state.id];
      const pages = state.pages || dialogue.pages;
      const page = pages[state.page];
      if (!force && page.choices && page.choices.length) return; // un choix est requis
      if (state.page < pages.length - 1) {
        state.page += 1;
        renderDialoguePage();
        return;
      }
      closeDialogue();
    }

    function closeDialogue() {
      const state = game.dialogueState;
      dom.dialogue.classList.add("hidden");
      game.dialogueState = null;
      game.mode = "playing";
      if (game.tactile && dom.touch) dom.touch.classList.remove("hidden");
      updateStartOverlay();
      if (state) {
        if (game.progress && !game.progress.dialogues.includes(state.id)) game.progress.dialogues.push(state.id);
        if (content.onDialogueEnd) content.onDialogueEnd(state.id, game.api);
        game.save();
      }
    }

    function renderVisionLine() {
      const state = game.visionState;
      const vision = content.visions[state.id];
      const line = vision.lines[state.line];
      dom.visionText.textContent = (line.speaker ? line.speaker + " : " : "") + line.text;
    }

    function drawVisionFrame(vision, lineIndex) {
      const canvas = dom.visionCanvas;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      context.imageSmoothingEnabled = false;
      const draw = content.visionDraw ? content.visionDraw[vision.draw] : null;
      if (draw) draw(context, canvas.width, canvas.height, lineIndex, { px, pxDither, pixelLine, DA, daNoise });
    }

    function advanceVision() {
      const state = game.visionState;
      if (!state) return;
      const vision = content.visions[state.id];
      if (state.line < vision.lines.length - 1) {
        state.line += 1;
        drawVisionFrame(vision, state.line);
        renderVisionLine();
        GalliaAudio.play("whisper");
      } else {
        dom.vision.classList.add("hidden");
        game.visionState = null;
        game.mode = "playing";
        if (game.tactile && dom.touch) dom.touch.classList.remove("hidden");
        updateStartOverlay();
        if (content.onVisionEnd) content.onVisionEnd(state.id, game.api);
        game.save();
      }
    }

    // ------------------------------------------------------------- Entrées
    function bindingPressed(code) {
      const b = game.bindings;
      return code === b.forward || code === b.back || code === b.left || code === b.right ||
        code === b.attack || code === b.counter || code === b.interact || code === b.dash ||
        code === b.jump || code === b.heal || code === b.lantern || code === b.pause;
    }

    window.addEventListener("keydown", (event) => {
      if (game.mode === "dead" && (event.code === "Enter" || event.code === "Space" || event.code === game.bindings.interact)) {
        event.preventDefault();
        game.respawn();
        updateStartOverlay();
        return;
      }
      if (game.mode === "dialogue") {
        if (event.code === "ArrowDown" || event.code === "ArrowRight" || event.code === "ArrowUp" || event.code === "ArrowLeft") {
          event.preventDefault();
          moveDialogueChoice(event.code === "ArrowDown" || event.code === "ArrowRight" ? 1 : -1);
          return;
        }
        if (/^Digit[1-9]$/.test(event.code)) {
          event.preventDefault();
          chooseDialogueChoice(Number(event.code.slice(5)) - 1);
          return;
        }
        if (event.code === game.bindings.interact || event.code === "Enter" || event.code === "Space") {
          event.preventDefault();
          const state = game.dialogueState;
          const dialogue = state && content.dialogues[state.id];
          const pages = state && (state.pages || dialogue.pages);
          const page = pages && pages[state.page];
          if (page && page.choices && page.choices.length) chooseDialogueChoice(state.selectedChoice || 0);
          else advanceDialogue();
          return;
        }
      }
      if (game.mode === "vision" && (event.code === "Enter" || event.code === "Space" || event.code === game.bindings.interact)) {
        event.preventDefault();
        advanceVision();
        return;
      }
      if (event.code === game.bindings.pause) {
        togglePause();
        return;
      }
      if (game.mode !== "playing") return;
      game.keys[event.code] = true;
      if (event.code === game.bindings.jump) game.input.jumpPressed = true;
      if (event.code === game.bindings.dash) game.input.dashPressed = true;
      if (event.code === game.bindings.heal) game.input.healPressed = true;
      if (event.code === game.bindings.interact) game.input.interactPressed = true;
      if (event.code === game.bindings.lantern) {
        game.options.lantern = !game.options.lantern;
        saveOptions();
      }
      if (bindingPressed(event.code)) event.preventDefault();
    });
    window.addEventListener("keyup", (event) => { game.keys[event.code] = false; });

    window.addEventListener("mousedown", (event) => {
      if (game.mode !== "playing") return;
      if (!game.pointerLocked && !game.tactile) { requestControl(); return; }
      const code = "Mouse" + event.button;
      if (code === game.bindings.attack) game.input.attackPressed = true;
      if (code === game.bindings.counter) game.input.counterPressed = true;
    });
    window.addEventListener("contextmenu", (event) => { if (game.mode === "playing") event.preventDefault(); });
    window.addEventListener("mousemove", (event) => {
      if (!game.pointerLocked || game.mode !== "playing") return;
      game.yaw -= event.movementX * 0.0022;
      game.pitch = Math.max(-1.2, Math.min(1.2, game.pitch - event.movementY * 0.0022));
    });
    document.addEventListener("pointerlockchange", () => {
      game.pointerLocked = !!renderer && document.pointerLockElement === renderer.domElement;
      updateStartOverlay();
    });

    function requestControl() {
      GalliaAudio.start();
      applyOptions();
      if (game.tactile || !renderer) { updateStartOverlay(); return; }
      try {
        const promise = renderer.domElement.requestPointerLock();
        if (promise && promise.catch) promise.catch(() => { updateStartOverlay(); });
      } catch (e) {
        // Sans pointer lock, le bouton de reprise reste visible et cliquable.
        updateStartOverlay();
      }
    }

    function togglePause() {
      if (game.mode === "playing") {
        game.mode = "paused";
        dom.pause.classList.remove("hidden");
        if (document.pointerLockElement) document.exitPointerLock();
        if (dom.touch) dom.touch.classList.add("hidden");
        if (dom.pauseStats) dom.pauseStats.textContent = "Temps actif " + Math.floor(game.playTime / 60) + " min · morts " + game.deaths + ". Sauvegarde au dernier checkpoint.";
        updateStartOverlay();
      } else if (game.mode === "paused") {
        game.mode = "playing";
        dom.pause.classList.add("hidden");
        if (game.tactile && dom.touch) dom.touch.classList.remove("hidden");
        updateStartOverlay();
        requestControl();
      }
    }

    // ------------------------------------------------------------- Tactile
    function setupTouch() {
      const moveZone = $("touch-move-zone");
      const stick = $("touch-move-stick");
      const cameraZone = $("touch-camera-zone");
      if (!moveZone || !cameraZone) return;
      let moveId = null;
      let cameraId = null;
      let lastX = 0;
      let lastY = 0;
      const setStick = (dx, dy) => {
        const length = Math.hypot(dx, dy);
        const max = 46;
        const norm = length > max ? max / length : 1;
        stick.style.transform = "translate(" + dx * norm + "px," + dy * norm + "px)";
        game.touchMove = { x: dx / max, z: dy / max };
      };
      moveZone.addEventListener("pointerdown", (event) => {
        moveId = event.pointerId;
        moveZone.setPointerCapture(event.pointerId);
        const rect = moveZone.getBoundingClientRect();
        setStick(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2));
      });
      moveZone.addEventListener("pointermove", (event) => {
        if (event.pointerId !== moveId) return;
        const rect = moveZone.getBoundingClientRect();
        setStick(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2));
      });
      const endMove = (event) => {
        if (event.pointerId !== moveId) return;
        moveId = null;
        game.touchMove = { x: 0, z: 0 };
        stick.style.transform = "translate(0,0)";
      };
      moveZone.addEventListener("pointerup", endMove);
      moveZone.addEventListener("pointercancel", endMove);
      cameraZone.addEventListener("pointerdown", (event) => {
        cameraId = event.pointerId;
        cameraZone.setPointerCapture(event.pointerId);
        lastX = event.clientX;
        lastY = event.clientY;
      });
      cameraZone.addEventListener("pointermove", (event) => {
        if (event.pointerId !== cameraId || game.mode !== "playing") return;
        game.yaw -= (event.clientX - lastX) * 0.005;
        game.pitch = Math.max(-1.2, Math.min(1.2, game.pitch - (event.clientY - lastY) * 0.005));
        lastX = event.clientX;
        lastY = event.clientY;
      });
      const endCamera = (event) => { if (event.pointerId === cameraId) cameraId = null; };
      cameraZone.addEventListener("pointerup", endCamera);
      cameraZone.addEventListener("pointercancel", endCamera);
      const bind = (id, fn) => {
        const button = $(id);
        if (button) button.addEventListener("pointerdown", (event) => { event.preventDefault(); GalliaAudio.start(); fn(); });
      };
      bind("touch-attack", () => { game.input.attackPressed = true; });
      bind("touch-counter", () => { game.input.counterPressed = true; });
      bind("touch-interact", () => { game.input.interactPressed = true; });
      bind("touch-jump", () => { game.input.jumpPressed = true; });
      bind("touch-dash", () => { game.input.dashPressed = true; });
      bind("touch-heal", () => { game.input.healPressed = true; });
      bind("touch-lantern", () => { game.options.lantern = !game.options.lantern; saveOptions(); });
      bind("touch-pause", () => togglePause());
    }

    // ------------------------------------------------------------- Menus
    function showMenu() {
      game.mode = "menu";
      dom.menu.classList.remove("hidden");
      dom.hud.classList.add("hidden");
      dom.pause.classList.add("hidden");
      dom.options.classList.add("hidden");
      dom.death.classList.add("hidden");
      dom.end.classList.add("hidden");
      if (dom.start) dom.start.classList.add("hidden");
      if (dom.touch) dom.touch.classList.add("hidden");
      if (document.pointerLockElement) document.exitPointerLock();
      GalliaAudio.musicState("exploration");
      refreshContinue();
    }

    function startGame(loaded, tactile) {
      GalliaAudio.start();
      game.tactile = !!tactile;
      applyOptions();
      dom.menu.classList.add("hidden");
      dom.options.classList.add("hidden");
      dom.pause.classList.add("hidden");
      dom.end.classList.add("hidden");
      dom.death.classList.add("hidden");
      if (dom.start) dom.start.classList.add("hidden");
      dom.hud.classList.remove("hidden");
      if (dom.touch) dom.touch.classList.toggle("hidden", !game.tactile);
      document.body.classList.toggle("tactile", game.tactile);
      game.startMission(loaded || null);
      if (!game.tactile) {
        updateStartOverlay();
        requestControl();
      }
      game.music("exploration");
    }

    const bindClick = (id, fn) => {
      const element = $(id);
      if (element) element.addEventListener("click", () => { GalliaAudio.start(); GalliaAudio.play("ui"); fn(); });
    };
    bindClick("new-game", () => startGame(null, false));
    bindClick("explore-mission", () => startGame(null, false));
    bindClick("mobile-game", () => startGame(null, true));
    bindClick("continue-game", () => {
      const loaded = loadedProgress();
      if (loaded) startGame(loaded, false);
    });
    bindClick("mobile-continue-game", () => {
      const loaded = loadedProgress();
      if (loaded) startGame(loaded, true);
    });
    bindClick("menu-options", () => { dom.options.classList.remove("hidden"); });
    bindClick("pause-options", () => { dom.options.classList.remove("hidden"); });
    bindClick("close-options", () => { dom.options.classList.add("hidden"); saveOptions(); });
    bindClick("resume-game", () => togglePause());
    bindClick("reset-position", () => {
      // Retour au dernier checkpoint sans effacer la sauvegarde ni compter une mort.
      dom.pause.classList.add("hidden");
      game.returnToCheckpoint();
      if (game.tactile && dom.touch) dom.touch.classList.remove("hidden");
      updateStartOverlay();
      if (!game.tactile) requestControl();
    });
    bindClick("return-menu", () => showMenu());
    bindClick("close-dialogue", () => advanceDialogue());
    bindClick("respawn-button", () => { game.respawn(); updateStartOverlay(); });
    bindClick("end-return-menu", () => showMenu());
    bindClick("vision-next", () => advanceVision());
    if (dom.vision) dom.vision.addEventListener("click", (event) => { if (event.target === dom.vision || event.target === dom.visionCanvas) advanceVision(); });
    if (dom.start) dom.start.addEventListener("click", () => requestControl());
    if (renderer) renderer.domElement.addEventListener("click", () => { if (game.mode === "playing" && !game.pointerLocked && !game.tactile) requestControl(); });

    // Options : cases à cocher et curseurs.
    const toggleIds = {
      "toggle-sound": "sound", "toggle-shake": "shake", "toggle-flicker": "flicker",
      "toggle-lantern": "lantern", "toggle-counter-assist": "counterAssist", "toggle-damage-reduction": "enemyDamageReduction"
    };
    Object.keys(toggleIds).forEach((id) => {
      const element = $(id);
      if (!element) return;
      const key = toggleIds[id];
      const render = () => {
        element.setAttribute("aria-pressed", game.options[key] ? "true" : "false");
        const state = element.querySelector(".state");
        if (state) state.textContent = game.options[key] ? "OUI" : "NON";
      };
      render();
      element.addEventListener("click", () => { game.options[key] = !game.options[key]; render(); saveOptions(); });
    });
    const subtitleSelect = $("subtitle-size");
    if (subtitleSelect) {
      subtitleSelect.value = game.options.subtitleLarge ? "large" : "normal";
      subtitleSelect.addEventListener("change", () => { game.options.subtitleLarge = subtitleSelect.value === "large"; saveOptions(); });
    }
    const fovRange = $("fov-range");
    if (fovRange) {
      fovRange.value = game.options.fov;
      const output = $("fov-value");
      if (output) output.textContent = game.options.fov;
      fovRange.addEventListener("input", () => {
        game.options.fov = Number(fovRange.value);
        if (output) output.textContent = fovRange.value;
        saveOptions();
      });
    }
    setupRemapping();
    setupTouch();
    applyOptions();
    showMenu();

    function setupRemapping() {
      const container = $("remap-list");
      if (!container) return;
      const labels = { forward: "Avancer", back: "Reculer", left: "Gauche", right: "Droite", attack: "Épée", counter: "Contre", interact: "Interagir", dash: "Pas de cendre", jump: "Saut", heal: "Soin", lantern: "Lanterne", pause: "Pause" };
      container.innerHTML = "";
      Object.keys(labels).forEach((action) => {
        const row = document.createElement("div");
        row.className = "remap-row";
        const name = document.createElement("span");
        name.textContent = labels[action];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "text-button";
        button.textContent = game.bindings[action];
        button.addEventListener("click", () => {
          button.textContent = "Appuie sur une touche…";
          const listener = (event) => {
            event.preventDefault();
            event.stopPropagation();
            const code = event.code || ("Mouse" + event.button);
            game.bindings[action] = code;
            button.textContent = code;
            saveBindings();
            window.removeEventListener("keydown", listener, true);
            window.removeEventListener("mousedown", listener, true);
          };
          window.addEventListener("keydown", listener, true);
          window.addEventListener("mousedown", listener, true);
        });
        row.appendChild(name);
        row.appendChild(button);
        container.appendChild(row);
      });
    }

    // ------------------------------------------------------------- Boucle de rendu
    let lastFrame = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      // Lecture des déplacements clavier et tactile.
      if (game.mode === "playing") {
        const b = game.bindings;
        let mx = 0;
        let mz = 0;
        if (game.keys[b.forward]) mz += 1;
        if (game.keys[b.back]) mz -= 1;
        if (game.keys[b.left]) mx -= 1;
        if (game.keys[b.right]) mx += 1;
        if (game.touchMove) { mx += game.touchMove.x; mz -= game.touchMove.z; }
        game.input.moveX = mx;
        game.input.moveZ = mz;
        if (game.input.interactPressed) {
          const interaction = game.currentInteraction();
          if (interaction) game.useInteraction(interaction);
          game.input.interactPressed = false;
        }
      }
      game.update(dt);
      if (camera && game.player) {
        const shake = game.shakeTimer > 0 && game.options.shake ? game.shakeTimer * 0.06 : 0;
        if (game.shakeTimer > 0) game.shakeTimer -= dt;
        camera.position.set(
          game.player.pos.x + (Math.random() - 0.5) * shake,
          game.player.pos.y + 1.6 + (Math.random() - 0.5) * shake,
          game.player.pos.z + (Math.random() - 0.5) * shake
        );
        camera.rotation.order = "YXZ";
        camera.rotation.y = game.yaw;
        camera.rotation.x = game.pitch;
        if (swordMesh) {
          if (swordAttackTime >= 0) {
            swordAttackTime += dt;
            const t = Math.min(1, swordAttackTime / 0.32);
            swordMesh.rotation.z = -0.35 - Math.sin(t * Math.PI) * 1.1;
            swordMesh.position.x = 0.42 - Math.sin(t * Math.PI) * 0.45;
            if (t >= 1) { swordAttackTime = -1; swordMesh.rotation.z = -0.35; swordMesh.position.x = 0.42; }
          }
          swordMesh.material.color = new THREE.Color(DA.white);
          swordMesh.visible = game.mode === "playing" || game.mode === "paused";
          if (lantern && !game.options.flicker) lantern.intensity = 2.4 + Math.sin(now / 90) * 0.12;
        }
      }
      if (renderer && scene && camera) renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    window.addEventListener("resize", () => {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    return { game, ui, showMenu, startGame };
  }

  return { boot, DEFAULT_BINDINGS };
})();
