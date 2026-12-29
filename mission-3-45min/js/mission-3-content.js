// Mission 3 : Les Ruines Anciennes. Contenu et script de progression.
// Canon : docs/bible-canonique.md sections 7, 14 (contre parfait), 15, 16 (boss 3),
// 17 (plan) et 18 (souvenir jouable des fresques). Dialogues repris à l'identique,
// apostrophes typographiques comprises. Choix de travail réversibles W3-01 à W3-07
// listés dans mission-3-45min/README.md.

const Mission3Content = (() => {
  const APPROACHES = ["galerie", "archive", "chaussee"];
  const CHECKPOINTS = [
    { id: "entree", label: "Entrée des ruines", x: 0, z: 46, yaw: 0 },
    { id: "galerie", label: "Galerie inondée", x: -26, z: 14, yaw: Math.PI / 2 },
    { id: "archive", label: "Archive effondrée", x: 26, z: 14, yaw: -Math.PI / 2 },
    { id: "chaussee", label: "Chaussée extérieure", x: -26, z: -20, yaw: 0 },
    { id: "porte-sanctuaire", label: "Porte du sanctuaire", x: 0, z: 11, yaw: 0 },
    { id: "apres-rite", label: "Après le rite du Regard", x: 0, z: -18, yaw: 0 }
  ];

  const content = {
    id: "mission-3",
    num: 3,
    title: "Les Ruines Anciennes",
    saveKey: "gallia.mission3.save.v1",
    skyColor: DA.night,
    fogColor: "#0d111a",
    fogNear: 10,
    fogFar: 52,
    ambientColor: DA.basaltLight,
    ambientIntensity: 0.5,
    killHeight: -6,
    bounds: { minX: -62, maxX: 62, minZ: -60, maxZ: 58 },
    spawn: { x: 0, z: 46, yaw: 0 },
    checkpoints: CHECKPOINTS,
    entry: {
      capabilities: { dash: true, run: true, doubleJump: true, counter: false, combo: false },
      relics: ["coeur-de-cendre", "poumon-de-cire"],
      fioles: 2
    },
    bossArena: { x: 0, z: 0, entryX: 0, entryZ: 9 },
    objectiveInitial: () => "EXPLORER LES RUINES · TROIS APPROCHES, TROIS VERROUS",
    progressText: (api) => {
      const done = APPROACHES.filter((id) => api.objectiveDone(id)).length;
      const relic = api.progress.relics.includes("oeil-de-basalte") ? " · ŒIL DE BASALTE" : "";
      return "VERROUS " + done + "/3" + (api.objectiveDone("boss") ? " · GARDIEN VAINCU" : "") +
        (api.objectiveDone("rite") ? " · RITE DU REGARD" : "") +
        (api.objectiveDone("tutoriel-contre") ? " · CONTRE APPRIS" : "") + relic;
    },
    endText: (nextLabel) => "Mission 3 terminée · Les Ruines Anciennes.\nRelique : Œil de basalte · Étape : le Regard.\nCapacité acquise : contre parfait.\n" + nextLabel + " se joue dans sa propre page.",

    dialogues: {},
    visions: {
      archive: {
        draw: "archive",
        lines: [
          { speaker: "", text: "[Vision dans l’archive effondrée : des soldats abandonnés.]" },
          { speaker: "Le roi", text: "Tu as désobéi. Tes hommes seront sacrifiés pour sauver la couronne." },
          { speaker: "Le champion", text: "Je n’abandonnerai pas mes hommes." },
          { speaker: "", text: "[Une porte qui se ferme.]" },
          { speaker: "Lucian", text: "Le roi a parlé. Rend ton épée." },
          { speaker: "Le champion", text: "Alors souviens-toi de ce serment." },
          { speaker: "", text: "[Une main gantée qui brise une épée.]" },
          { speaker: "Le roi", text: "Scelle-le. Que Gallia oublie son nom." },
          { speaker: "Lucian", text: "Je le ferai. Mais je reviendrai." }
        ]
      },
      galerie: {
        draw: "galerie",
        lines: [
          { speaker: "", text: "[Fresque : le champion reçoit une couronne de sang noir. Son visage a été gratté.]" },
          { speaker: "Le champion", text: "Je reviendrai avec plus qu’une épée" },
          { speaker: "", text: "Le Porteur ne purifie pas. Il se souvient." }
        ]
      },
      chaussee: {
        draw: "chaussee",
        lines: [
          { speaker: "", text: "[Fresque : le roi ferme les portes sur les soldats. Un second chevalier se tient derrière le trône.]" },
          { speaker: "Le roi", text: "Fermez les portes. Qu’ils apprennent à mourir sans nous" }
        ]
      },
      sanctuaire: {
        draw: "sanctuaire",
        lines: [
          { speaker: "", text: "[Fresque du sanctuaire : deux chevaliers, dont l’un a le visage gratté.]" },
          { speaker: "Lucian", text: "Pardonne-moi. Je crois encore pouvoir te sauver" }
        ]
      }
    },

    visionDraw: {
      archive: (context, w, h, line, helpers) => drawFresco(context, w, h, line, helpers, "archive"),
      galerie: (context, w, h, line, helpers) => drawFresco(context, w, h, line, helpers, "galerie"),
      chaussee: (context, w, h, line, helpers) => drawFresco(context, w, h, line, helpers, "chaussee"),
      sanctuaire: (context, w, h, line, helpers) => drawFresco(context, w, h, line, helpers, "sanctuaire")
    },

    enemyStyle: (type) => {
      if (type === "sentinelle") return { cloth: DA.basalt, clothDark: DA.basaltDark, metal: DA.metal, skin: DA.basaltPale, shield: true, weapon: "sword", bulk: 1.2, eyes: null };
      if (type === "traqueur") return { cloth: DA.moss, clothDark: DA.mossLight, skin: DA.skinDark, eyes: DA.signalRed, hood: true, bulk: 0.85 };
      if (type === "choriste") return { cloth: DA.fresco, clothDark: DA.frescoMid, skin: DA.boneDark, hood: true, eyes: null };
      if (type === "veine") return { cloth: DA.black, clothDark: DA.black, skin: DA.black, eyes: DA.signalRed, bulk: 0.7 };
      return { cloth: DA.moss, clothDark: DA.mossLight, skin: DA.skinDark, eyes: DA.signalRed };
    },

    chainTargets: (api) => [
      { id: "chain-ouest", x: -6, z: 0, broken: api.state.boss ? api.state.boss.chains[0].broken : false },
      { id: "chain-est", x: 6, z: 0, broken: api.state.boss ? api.state.boss.chains[1].broken : false }
    ],

    build: (api) => buildWorld(api),
    onEvent: (event, api) => onGameEvent(event, api),
    onBossSpawn: (api, boss) => {
      api.setZone("Sanctuaire central · Gardien aux Deux Visages");
      api.subtitle("Lucian : Pardonne-moi. Je crois encore pouvoir te sauver", 4.5);
      buildChains(api, boss);
    },
    onChainBroken: (api, chainId) => {
      const mesh = api.state.flags["mesh-" + chainId];
      if (mesh) mesh.visible = false;
    },
    onBossDefeated: (api) => {
      api.completeObjective("boss");
      setupRelic(api);
    },
    updateBossVisuals: (api, boss, dt) => {
      const player = api.player;
      const dx = player.pos.x - boss.pos.x;
      const dz = player.pos.z - boss.pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 3.2 && boss.state !== "intro" && boss.stunTimer <= 0) {
        const speed = boss.phase === 3 ? 1.8 : 1.2;
        const step = speed * dt;
        const moved = api.state.moveWithCollisions(boss.pos, (dx / distance) * step, (dz / distance) * step, 1.0);
        boss.pos.x = Math.max(-11, Math.min(11, moved.x));
        boss.pos.z = Math.max(-11, Math.min(11, moved.z));
      }
      const mesh = api.flag("mesh-boss");
      if (mesh) {
        mesh.position.set(boss.pos.x, 3, boss.pos.z);
        const frames = api.flag("frames-boss");
        if (frames) {
          const key = boss.face === "red" ? "red" : "metal";
          if (mesh.material.map !== frames[key].texture) {
            mesh.material.map = frames[key].texture;
            mesh.material.needsUpdate = true;
          }
        }
      }
    },
    onDialogueEnd: () => {},
    onVisionEnd: (id, api) => {
      if (id === "archive") api.flag("vision-archive", true);
      // Les trois verrous ne cèdent qu'après la dernière ligne du souvenir.
      // Un rechargement pendant la vision laisse donc l'approche à rejouer.
      if (APPROACHES.includes(id)) completeApproach(api, id);
    },
    restore: (api) => {
      APPROACHES.forEach((id) => {
        if (api.objectiveDone(id)) api.setColliderEnabled("lock-" + id, false);
      });
      if (APPROACHES.every((id) => api.objectiveDone(id))) api.setColliderEnabled("sanctuary-door", false);
      // Fiole temporaire des catacombes : elle est réappliquée au chargement.
      if (api.objectiveDone("catacombes-fiole")) {
        api.player.maxFioles += 1;
        api.player.fioles = api.player.maxFioles;
      }
      if (api.objectiveDone("boss")) setupRelic(api);
      if (api.objectiveDone("rite")) {
        api.setColliderEnabled("sanctuary-north-door", false);
        ["chain-ouest", "chain-est"].forEach((id) => {
          const mesh = api.state.flags["mesh-" + id];
          if (mesh) mesh.visible = false;
        });
      }
      const sentinel = api.state.enemies.find((e) => e.id === "tutorial-sentinel");
      if (sentinel) sentinel.invulnerable = !api.objectiveDone("tutoriel-contre");
      api.setColliderEnabled("tutorial-barrier", !api.objectiveDone("tutoriel-contre"));
      if (api.objectiveDone("inscription")) addExitTrigger(api);
    },
    restoreObjective: (api) => {
      if (api.objectiveDone("inscription")) return "TRAVERSER LA CITÉ-NOIRE";
      if (api.objectiveDone("tutoriel-contre")) return "LIRE L’INSCRIPTION PLUS ANCIENNE";
      if (api.objectiveDone("rite")) return "SORTIR DU SANCTUAIRE PAR LE NORD · APPRENDRE LE CONTRE";
      if (api.progress.relics.includes("oeil-de-basalte")) return "PLACER L’ŒIL SUR L’AUTEL DU SANCTUAIRE";
      if (api.objectiveDone("boss")) return "PRENDRE L’ŒIL DE BASALTE";
      const done = APPROACHES.filter((id) => api.objectiveDone(id)).length;
      if (done === 3) return "ENTRER DANS LE SANCTUAIRE CENTRAL";
      return "EXPLORER LES RUINES · " + done + "/3 VERROUS OUVERTS";
    }
  };

  // ---------------------------------------------------------------- Rite et sortie
  function setupRelic(api) {
    if (api.progress.relics.includes("oeil-de-basalte")) {
      if (!api.objectiveDone("rite")) addRiteInteraction(api);
      return;
    }
    if (api.state.interactions.some((i) => i.id === "oeil-relic")) return;
    const relicPos = api.state.boss ? api.state.boss.pos : { x: 0, z: 0 };
    api.setObjective("PRENDRE L’ŒIL DE BASALTE");
    api.addInteraction({
      id: "oeil-relic", x: relicPos.x, z: relicPos.z, aimY: 1, radius: 3.4, prompt: "Prendre l’Œil de basalte", once: true,
      onUse: (a) => {
        a.addRelic("oeil-de-basalte");
        a.sound("relic");
        a.message("Relique récupérée · Œil de basalte", 3);
        a.setObjective("PLACER L’ŒIL SUR L’AUTEL DU SANCTUAIRE");
        a.setProgressText();
        addRiteInteraction(a);
      }
    });
  }

  function addRiteInteraction(api) {
    if (api.state.interactions.some((i) => i.id === "autel-rite")) return;
    api.addInteraction({
      id: "autel-rite", x: 0, z: -6, aimY: 1.1, radius: 3, prompt: "Accomplir le rite du Regard", once: true,
      onUse: (a) => {
        a.sound("rite");
        a.subtitle("Que le regard brise la chaîne.", 4);
        a.completeObjective("rite");
        a.giveReward("counter");
        a.setCheckpoint("apres-rite");
        // Les chaînes du sanctuaire se brisent : le joueur croit avoir libéré les ruines.
        ["chain-ouest", "chain-est"].forEach((id) => {
          const mesh = a.state.flags["mesh-" + id];
          if (mesh) mesh.visible = false;
        });
        a.setColliderEnabled("sanctuary-north-door", false);
        a.sound("door");
        a.setObjective("SORTIR DU SANCTUAIRE PAR LE NORD · UNE SENTINELLE ATTEND");
        a.setProgressText();
        a.message("Le passage nord du sanctuaire s’ouvre", 3);
      }
    });
  }

  function addExitTrigger(api) {
    if (api.state.triggers.some((t) => t.id === "exit-mission")) return;
    api.addTrigger({
      id: "exit-mission", x: 44, z: -30, radius: 3, once: true,
      onEnter: (a) => a.endMission("Mission 4 : La Cité-Noire")
    });
  }

  // ---------------------------------------------------------------- Décors de vision
  function drawFresco(context, w, h, line, helpers, kind) {
    const { px, pxDither, pixelLine, DA: C, daNoise } = helpers;
    px(context, C.basaltDark, 0, 0, w, h);
    pxDither(context, C.fresco, C.frescoMid, 8, 8, w - 16, h - 16, 0.4);
    px(context, C.basaltDark, 12, 12, w - 24, h - 24);
    const centerX = Math.floor(w / 2);
    const groundY = h - 40;
    if (kind === "archive" || kind === "sanctuaire") {
      px(context, C.frescoPale, centerX - 60, groundY - 34, 16, 34);
      px(context, C.frescoPale, centerX - 64, groundY - 44, 24, 10);
      px(context, C.frescoMid, centerX - 10, groundY - 20, 26, 20);
      px(context, C.frescoPale, centerX - 6, groundY - 32, 14, 12);
      px(context, C.frescoMid, centerX + 44, groundY - 40, 14, 40);
      px(context, C.frescoPale, centerX + 46, groundY - 50, 10, 10);
      if (line >= 6) pixelLine(context, C.white, centerX + 10, groundY - 26, centerX + 40, groundY - 44, 2);
      if (line >= 7) {
        pixelLine(context, C.frescoPale, centerX + 10, groundY - 26, centerX + 22, groundY - 34, 2);
        pixelLine(context, C.frescoPale, centerX + 26, groundY - 40, centerX + 40, groundY - 44, 2);
      }
    } else if (kind === "galerie") {
      px(context, C.frescoPale, centerX - 20, groundY - 30, 22, 30);
      px(context, C.frescoPale, centerX - 16, groundY - 42, 14, 12);
      // Couronne de Sang Noir strictement noir (#000000).
      px(context, C.black, centerX - 18, groundY - 50, 18, 6);
      for (let i = 0; i < 4; i += 1) px(context, C.black, centerX - 18 + i * 5, groundY - 56, 3, 6);
    } else {
      px(context, C.frescoPale, centerX - 50, groundY - 40, 16, 40);
      px(context, C.frescoPale, centerX - 54, groundY - 50, 24, 10);
      px(context, C.basaltDark, centerX - 10, groundY - 46, 60, 46);
      for (let i = 0; i < 5; i += 1) px(context, C.frescoMid, centerX - 60 + i * 12, groundY - 16, 8, 16);
    }
    // Visage gratté du champion.
    for (let i = 0; i < 26; i += 1) {
      const x = centerX - 64 + Math.floor(daNoise(i * 7) * 24);
      const y = groundY - 44 + Math.floor(daNoise(i * 13) * 10);
      px(context, C.basaltDark, x, y, 2, 1);
    }
  }

  // ---------------------------------------------------------------- Monde
  function buildWorld(api) {
    // Arrivée et parvis sud : le sanctuaire central est visible depuis l'arrivée.
    api.floor({ x: 0, z: 44, w: 30, d: 24, texture: "basaltFloor", id: "floor-arrivee" });
    api.floor({ x: 0, z: 20, w: 44, d: 24, texture: "basaltFloor", id: "floor-parvis" });
    api.floor({ x: 0, z: 0, w: 28, d: 28, texture: "basaltFloor", id: "floor-sanctuaire" });
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2;
      api.column({ x: Math.cos(angle) * 12.5, z: Math.sin(angle) * 12.5, radius: 0.6, h: 7, texture: "basalt" });
    }
    // Murs du sanctuaire : porte sud verrouillée par les trois approches,
    // porte nord ouverte par le rite du Regard.
    api.box({ x: -14, z: 0, w: 1, d: 28, h: 8, texture: "basalt", id: "sanctuary-west" });
    api.box({ x: 14, z: 0, w: 1, d: 28, h: 8, texture: "basalt", id: "sanctuary-east" });
    api.box({ x: -8, z: -14, w: 12, d: 1, h: 8, texture: "basalt", id: "sanctuary-north-west" });
    api.box({ x: 8, z: -14, w: 12, d: 1, h: 8, texture: "basalt", id: "sanctuary-north-east" });
    api.box({ x: 0, z: -14, w: 4, d: 1, h: 8, texture: "basalt", id: "sanctuary-north-door", enabled: true });
    api.box({ x: -8, z: 14, w: 12, d: 1, h: 8, texture: "basalt", id: "sanctuary-south-west" });
    api.box({ x: 8, z: 14, w: 12, d: 1, h: 8, texture: "basalt", id: "sanctuary-south-east" });
    api.box({ x: 0, z: 14, w: 4, d: 1, h: 8, texture: "basalt", id: "sanctuary-door", enabled: true });

    // Trois verrous lumineux distincts des chaînes du boss, placés sur les approches.
    [["galerie", -18, 14], ["archive", 18, 14], ["chaussee", -22, 6]].forEach(([id, x, z]) => {
      api.box({ x, z, w: 1.2, d: 1.2, h: 2.4, texture: "fresco", id: "lock-" + id, collide: false });
      api.addInteraction({
        id: "lock-read-" + id, x, z, aimY: 1.4, radius: 3, prompt: "Examiner le verrou", once: false,
        onUse: (a) => a.message("Verrou " + (a.objectiveDone(id) ? "ouvert" : "scellé") + " · " + lockLabel(id), 2.4)
      });
    });

    buildGalerie(api);
    buildArchive(api);
    buildChaussee(api);
    buildSanctuaire(api);
    buildSortie(api);

    CHECKPOINTS.forEach((cp) => {
      api.addTrigger({
        id: "cp-" + cp.id, x: cp.x, z: cp.z, radius: 2.4, once: false,
        onEnter: (a) => {
          if (!a.state.progress || a.state.progress.checkpoint === cp.id) return;
          if (cp.id === "porte-sanctuaire" && !APPROACHES.every((id) => a.objectiveDone(id))) return;
          if (cp.id === "apres-rite" && !a.objectiveDone("rite")) return;
          a.setCheckpoint(cp.id);
        }
      });
    });

    api.addTrigger({ id: "zone-arrivee", x: 0, z: 44, radius: 8, once: true, onEnter: (a) => a.setZone("Les Ruines Anciennes · parvis d’arrivée") });
    api.addTrigger({ id: "zone-galerie", x: -30, z: 14, radius: 6, once: true, onEnter: (a) => a.setZone("Galerie inondée · verrou ouest") });
    api.addTrigger({ id: "zone-archive", x: 30, z: 14, radius: 6, once: true, onEnter: (a) => a.setZone("Archive effondrée · verrou est") });
    api.addTrigger({ id: "zone-chaussee", x: -26, z: -10, radius: 6, once: true, onEnter: (a) => a.setZone("Chaussée extérieure · verrou nord") });
  }

  function lockLabel(id) {
    return id === "galerie" ? "ouest, galerie inondée" : id === "archive" ? "est, archive effondrée" : "nord, chaussée extérieure";
  }

  function completeApproach(api, id) {
    if (api.objectiveDone(id)) return;
    api.completeObjective(id);
    api.setColliderEnabled("lock-" + id, false);
    api.sound("chainBreak");
    api.message("Verrou ouvert · " + lockLabel(id), 3);
    api.setCheckpoint(id);
    const done = APPROACHES.filter((x) => api.objectiveDone(x)).length;
    if (done === 3) {
      api.setColliderEnabled("sanctuary-door", false);
      api.completeObjective("sanctuaire");
      api.sound("door");
      api.setObjective("ENTRER DANS LE SANCTUAIRE CENTRAL");
      api.message("Les trois verrous sont ouverts · le sanctuaire s’ouvre", 4);
    } else {
      api.setObjective("EXPLORER LES RUINES · " + done + "/3 VERROUS OUVERTS");
    }
    api.setProgressText();
  }

  // Galerie inondée : plateformes avec course, dash et double saut (W3-02).
  function buildGalerie(api) {
    api.floor({ x: -22, z: 14, w: 12, d: 8, texture: "basaltFloor" });
    api.floor({ x: -32, z: 14, w: 8, d: 8, texture: "basaltFloor" });
    api.water({ x: -46, z: 10, w: 30, d: 24, y: -0.5 });
    const platforms = [
      { x: -38, z: 14, w: 4, d: 4, top: 0.4 },
      { x: -43, z: 14, w: 3, d: 3, top: 0.8 },
      { x: -47.5, z: 14, w: 3, d: 3, top: 0.8 },
      { x: -52, z: 14, w: 3, d: 3, top: 1.2 },
      { x: -52, z: 10, w: 4, d: 6, top: 1.8 }
    ];
    platforms.forEach((p, i) => api.floor({ x: p.x, z: p.z, w: p.w, d: p.d, top: p.top, texture: "basalt", id: "galerie-platform-" + i }));
    api.floor({ x: -52, z: 3, w: 12, d: 10, top: 1.8, texture: "basaltFloor", id: "galerie-fresque" });
    api.box({ x: -52, z: -2.5, w: 12, d: 1, h: 6, y: 1.8, texture: "fresco", collide: true });
    api.addTrigger({
      id: "galerie-fresque-trigger", x: -52, z: 4, radius: 2.6, once: true,
      onEnter: (a) => {
        a.vision("galerie");
      }
    });
    // Catacombes optionnelles : fiole supplémentaire temporaire (W3-05).
    api.floor({ x: -34, z: 20, w: 6, d: 4, top: 0, texture: "basaltFloor" });
    api.floor({ x: -34, z: 25, w: 6, d: 8, top: 0, texture: "basaltFloor" });
    api.floor({ x: -34, z: 31, w: 6, d: 6, top: -1.5, texture: "basaltFloor" });
    api.floor({ x: -34, z: 37, w: 10, d: 8, top: -3, texture: "basaltFloor", id: "catacombes" });
    api.addInteraction({
      id: "catacombes-fiole", x: -34, z: 37, aimY: -2, radius: 2.6, prompt: "Prendre la fiole supplémentaire", once: true,
      condition: (a) => !a.objectiveDone("catacombes-fiole"),
      onUse: (a) => {
        a.player.maxFioles += 1;
        a.player.fioles += 1;
        a.completeObjective("catacombes-fiole");
        a.sound("heal");
        a.message("Fiole supplémentaire temporaire · valable pour cette mission", 3.4);
      }
    });
    api.addTrigger({ id: "zone-catacombes", x: -34, z: 37, radius: 4, once: true, onEnter: (a) => a.setZone("Catacombes · zone optionnelle") });
  }

  // Archive effondrée : deux Sentinelles et un Choriste, fresque et vision canonique.
  function buildArchive(api) {
    api.floor({ x: 22, z: 14, w: 12, d: 8, texture: "basaltFloor" });
    api.floor({ x: 30, z: 14, w: 4, d: 8, texture: "basaltFloor" });
    api.floor({ x: 44, z: 14, w: 24, d: 22, texture: "basaltFloor", id: "floor-archive" });
    api.box({ x: 44, z: 2.5, w: 24, d: 1, h: 7, texture: "fresco" });
    api.box({ x: 44, z: 25.5, w: 24, d: 1, h: 7, texture: "basalt" });
    api.box({ x: 33, z: 6.5, w: 1, d: 7, h: 7, texture: "basalt" });
    api.box({ x: 33, z: 21.5, w: 1, d: 7, h: 7, texture: "basalt" });
    api.box({ x: 55, z: 14, w: 1, d: 22, h: 7, texture: "basalt" });
    [[38, 8], [50, 8], [38, 20], [50, 20]].forEach(([x, z], i) => api.column({ x, z, radius: 0.5, h: i % 2 ? 2.5 : 6, texture: "basalt" }));
    api.addEnemy("sentinelle", "archive-sentinel-1", 40, 10);
    api.addEnemy("sentinelle", "archive-sentinel-2", 48, 18);
    api.addEnemy("choriste", "archive-choriste", 52, 8);
    api.addTrigger({
      id: "archive-vision-trigger", x: 44, z: 5.5, radius: 3, once: true,
      onEnter: (a) => {
        a.vision("archive");
      }
    });
  }

  // Chaussée extérieure : course contre trois Traqueurs et une Veine (W3-03).
  // La chaussée monte par paliers de 0,4 m franchissables sans saut.
  function buildChaussee(api) {
    api.floor({ x: -22, z: 6, w: 8, d: 8, texture: "basaltFloor" });
    api.floor({ x: -26, z: 0, w: 8, d: 8, texture: "basaltFloor" });
    api.floor({ x: -26, z: -16, w: 6, d: 26, texture: "basaltFloor", id: "chaussee-couloir" });
    api.floor({ x: -26, z: -32, w: 6, d: 8, top: 0.4, texture: "basaltFloor" });
    api.floor({ x: -26, z: -40, w: 6, d: 8, top: 0.8, texture: "basaltFloor" });
    api.floor({ x: -26, z: -49, w: 14, d: 12, top: 1.2, texture: "basaltFloor", id: "chaussee-porte" });
    api.box({ x: -26, z: -55.5, w: 14, d: 1, h: 6, y: 1.2, texture: "fresco" });
    api.addEnemy("traqueur", "chaussee-traqueur-1", -26, -8);
    api.addEnemy("traqueur", "chaussee-traqueur-2", -26, -16);
    api.addEnemy("traqueur", "chaussee-traqueur-3", -26, -24);
    api.addEnemy("veine", "chaussee-veine", -24, -28);
    api.addTrigger({
      id: "chaussee-fresque-trigger", x: -26, z: -52, radius: 3, once: true,
      onEnter: (a) => {
        a.vision("chaussee");
      }
    });
  }

  function buildSanctuaire(api) {
    api.floor({ x: -8, z: -8, w: 5, d: 5, top: 1.8, texture: "basalt", id: "arena-platform-1" });
    api.floor({ x: 8, z: 8, w: 5, d: 5, top: 1.8, texture: "basalt", id: "arena-platform-2" });
    api.column({ x: -8, z: 8, radius: 0.5, h: 7, texture: "basalt" });
    api.column({ x: 8, z: -8, radius: 0.5, h: 7, texture: "basalt" });
    api.box({ x: 0, z: -6, w: 2.4, d: 1.4, h: 1.1, texture: "stone", id: "autel", collide: true });
    api.addTrigger({
      id: "boss-trigger", x: 0, z: 4, radius: 3.4, once: true,
      onEnter: (a) => {
        if (!APPROACHES.every((id) => a.objectiveDone(id))) return;
        if (a.objectiveDone("boss")) return;
        a.setCheckpoint("porte-sanctuaire");
        a.vision("sanctuaire");
        a.spawnBoss("boss3");
        a.setObjective("BRISER LES DEUX CHAÎNES · GARDIEN AUX DEUX VISAGES");
      }
    });
  }

  function buildChains(api, boss) {
    const textures = daTextures();
    [["chain-ouest", -6, 0], ["chain-est", 6, 0]].forEach(([id, x, z]) => {
      api.box({ x, z, w: 1, d: 1, h: 2.6, texture: "stone", id: "anchor-" + id, collide: true });
      const sprite = api.sprite({ textureEntry: textures.chain, x: x / 2, y: 1.6, z, w: Math.abs(x), h: 0.5 });
      api.flag("mesh-" + id, sprite);
    });
    const redFrames = daHumanoidTexture("m34-gardien-red", { cloth: DA.basalt, clothDark: DA.basaltDark, metal: DA.metal, skin: DA.basaltPale, bulk: 2.2, width: 48, height: 64, eyes: DA.signalRed });
    const metalFrames = daHumanoidTexture("m34-gardien-metal", { cloth: DA.metalDark, clothDark: DA.basaltDark, metal: DA.metalLight, skin: DA.metal, bulk: 2.2, width: 48, height: 64, eyes: DA.white });
    api.flag("frames-boss", { red: redFrames.idle, metal: metalFrames.idle });
    const bossSprite = api.sprite({ textureEntry: redFrames.idle, x: 0, y: 3, z: 0, w: 5, h: 7 });
    api.flag("mesh-boss", bossSprite);
  }

  function buildSortie(api) {
    // Sortie nord après le rite : couloir, puis Sentinelle isolée derrière une
    // barrière. Les collisions l'en empêchent de la franchir ; les deux acteurs
    // peuvent se tenir à portée de part et d'autre pour apprendre le contre (W3-06).
    api.floor({ x: 0, z: -20, w: 6, d: 12, texture: "basaltFloor" });
    api.floor({ x: 0, z: -30, w: 6, d: 10, texture: "basaltFloor" });
    api.floor({ x: 12, z: -30, w: 18, d: 6, texture: "basaltFloor" });
    api.floor({ x: 22, z: -30, w: 4, d: 6, texture: "basaltFloor" });
    api.floor({ x: 30, z: -30, w: 14, d: 14, texture: "basaltFloor", id: "floor-tutoriel" });
    api.box({ x: 30, z: -30, w: 1, d: 14, h: 5, texture: "basalt", id: "tutorial-barrier", enabled: true });
    const sentinel = api.addEnemy("sentinelle", "tutorial-sentinel", 34, -30, { tutorial: true });
    sentinel.def = Object.assign({}, sentinel.def, { announce: 1.2, cooldown: 1.8, damage: 22, aggro: 7 });
    // Tant que le tutoriel n'est pas réussi, la Sentinelle ne peut pas être tuée.
    sentinel.invulnerable = true;
    api.addTrigger({
      id: "tutorial-zone", x: 27, z: -30, radius: 6, once: false,
      condition: (a) => a.objectiveDone("rite") && !a.objectiveDone("tutoriel-contre"),
      onEnter: (a) => {
        a.setZone("Sortie · apprentissage du contre");
        a.setTutorialProtect(true);
        a.subtitle("Signal blanc : attaque contrable. Clic droit au bon moment.", 4.5);
        a.setObjective("APPRENDRE LE CONTRE PARFAIT · LA VIE NE DESCEND PAS SOUS 1 PV");
      }
    });
    // Inscription plus ancienne, texte canonique exact.
    api.addInteraction({
      id: "inscription-finale", x: 34, z: -34, aimY: 1.2, radius: 3, prompt: "Lire l’inscription plus ancienne", once: true,
      condition: (a) => a.objectiveDone("tutoriel-contre"),
      onUse: (a) => {
        a.subtitle("Ce que le Porteur récupère, Gallia le perd.", 5);
        a.completeObjective("inscription");
        a.setObjective("TRAVERSER LA CITÉ-NOIRE");
        a.setProgressText();
        addExitTrigger(a);
        a.message("Le chemin vers la Cité-Noire est ouvert à l’est", 3);
      }
    });
    api.floor({ x: 38, z: -30, w: 4, d: 6, texture: "basaltFloor" });
    api.floor({ x: 44, z: -30, w: 10, d: 10, texture: "basaltFloor", id: "floor-exit" });
  }

  // ---------------------------------------------------------------- Événements de script
  function onGameEvent(event, api) {
    if (event.type === "counterSuccess" && event.sourceId === "tutorial-sentinel") {
      if (!api.objectiveDone("tutoriel-contre")) {
        api.completeObjective("tutoriel-contre");
        api.setTutorialProtect(false);
        const sentinel = api.state.enemies.find((e) => e.id === "tutorial-sentinel");
        if (sentinel) sentinel.invulnerable = false;
        api.setColliderEnabled("tutorial-barrier", false);
        api.sound("chainBreak");
        api.message("Contre réussi · la barrière s’ouvre", 3.4);
        api.setObjective("LIRE L’INSCRIPTION PLUS ANCIENNE");
        api.setProgressText();
      }
    }
    if (event.type === "bossDeath") {
      const mesh = api.flag("mesh-boss");
      if (mesh) mesh.visible = false;
    }
    if (event.type === "playerDeath") api.setTutorialProtect(false);
  }

  return content;
})();

if (typeof module !== "undefined" && module.exports) module.exports = Mission3Content;
