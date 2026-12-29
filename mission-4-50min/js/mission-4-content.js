// Mission 4 : La Cité-Noire. Contenu et script de progression.
// Canon : docs/bible-canonique.md sections 8, 14 (Combo de Sang), 15, 16 (boss 4),
// 17 (plan) et 18 (conversation complète avec le capitaine Rovan, ordre royal).
// Dialogues repris à l'identique, apostrophes typographiques comprises. Rovan
// n'est jamais tuable : sa fuite est requise. Choix de travail réversibles W4-01
// à W4-09 listés dans mission-4-50min/README.md. W4-09 : intervalle de base de
// 0,45 s après le Combo, valeur réversible en attente d'équilibrage par playtest.

const Mission4Content = (() => {
  const QUARTERS = ["caserne", "aqueduc", "marche", "cathedrale"];
  // Sortie technique de Rovan par le couloir sud, sur des planchers continus.
  // L’ancienne cible (0, -58) traversait la fontaine, la porte fermée de
  // l’abattoir et le vide au-delà de la citerne. Cette cible reste avant la
  // grille de l’aqueduc et ne dépend donc d’aucun objectif du joueur (W4-07).
  const ROVAN_ESCAPE_TARGET = { x: 0, z: 30 };
  const CHECKPOINTS = [
    { id: "fontaine", label: "Fontaine centrale", x: 0, z: 6, yaw: 0 },
    { id: "caserne", label: "Caserne", x: -34, z: 0, yaw: Math.PI / 2 },
    { id: "aqueduc", label: "Aqueduc", x: 0, z: 30, yaw: 0 },
    { id: "marche", label: "Marché", x: 34, z: 0, yaw: -Math.PI / 2 },
    { id: "cathedrale", label: "Cathédrale", x: -20, z: -30, yaw: 0 },
    { id: "rovan", label: "Rencontre avec Rovan", x: 0, z: 6, yaw: 0 },
    { id: "entree-abattoir", label: "Entrée de l’abattoir", x: 0, z: -10, yaw: 0 },
    { id: "apres-rite", label: "Après le rite de la Chair", x: 0, z: -40, yaw: 0 }
  ];

  const content = {
    id: "mission-4",
    num: 4,
    title: "La Cité-Noire",
    saveKey: "gallia.mission4.save.v1",
    skyColor: "#0d0b10",
    fogColor: "#131119",
    fogNear: 8,
    fogFar: 44,
    ambientColor: DA.rustLight,
    ambientIntensity: 0.42,
    killHeight: -6,
    bounds: { minX: -64, maxX: 64, minZ: -60, maxZ: 60 },
    spawn: { x: 0, z: 8, yaw: 0 },
    checkpoints: CHECKPOINTS,
    entry: {
      capabilities: { dash: true, run: true, doubleJump: true, counter: true, combo: false },
      relics: ["coeur-de-cendre", "poumon-de-cire", "oeil-de-basalte"],
      fioles: 2
    },
    bossArena: { x: 0, z: -24, entryX: 0, entryZ: -16 },
    objectiveInitial: () => "ATTEINDRE L’ABATTOIR CENTRAL · QUATRE QUARTIERS, ORDRE LIBRE",
    progressText: (api) => {
      const done = QUARTERS.filter((id) => api.objectiveDone(id)).length;
      return "QUARTIERS " + done + "/4 · CLEF " + (api.objectiveDone("clef") ? "OUI" : "NON") +
        (api.objectiveDone("boss") ? " · BOUCHER VAINCU" : "") +
        (api.objectiveDone("rite") ? " · RITE DE LA CHAIR" : "") +
        (api.progress.relics.includes("noeud-de-chair") ? " · NŒUD DE CHAIR" : "");
    },
    endText: (nextLabel) => "Mission 4 terminée · La Cité-Noire.\nRelique : Nœud de chair · Étape : la Chair.\nCapacité acquise : Combo de Sang et vitesse d’attaque augmentée.\n" + nextLabel + " se joue dans sa propre page.",

    dialogues: {
      rovan: {
        title: "Capitaine Rovan",
        pages: [
          { speaker: "Rovan", text: "Arrête. Pose ton épée." },
          { speaker: "Joueur", text: "Je cherche le Boucher." },
          { speaker: "Rovan", text: "Bien sûr. C’est ce que tu dis à chaque fois." },
          { speaker: "Joueur", text: "Tu me connais ?" },
          { speaker: "Rovan", text: "Je sais qui tu n’es pas." },
          { speaker: "Rovan", text: "Tu marches comme lui. C’est pour cela que le roi t’a laissé entrer." },
          { speaker: "Joueur", text: "De qui parles-tu ?" },
          {
            speaker: "Rovan", text: "Le Boucher t’attend. Si tu es vraiment son ennemi, prouve-le-moi.",
            choices: [
              {
                label: "Le roi m’envoie",
                flag: "rovan-choix-roi",
                pages: [
                  { speaker: "Rovan", text: "Alors il a choisi de te perdre aussi." },
                  { speaker: "Rovan", text: "Cours au palais. Tu verras bien lequel de nous il attend." }
                ]
              },
              // W4-02 : libellé d'interface, pas une réplique canonique. Il évite
              // de forcer la question « Le roi m'envoie », optionnelle dans la bible.
              { label: "Ne rien demander", pages: [] }
            ]
          }
        ]
      },
      "ordre-royal": {
        title: "Archives de la caserne · ordre royal",
        pages: [
          { speaker: "", text: "Le chevalier du roi est autorisé à entrer dans le palais. L’autre doit être arrêté avant son arrivée." },
          { speaker: "", text: "[Le joueur pense que « l’autre » est le Boucher.]" }
        ]
      }
    },
    visions: {},
    visionDraw: {},

    enemyStyle: (type) => {
      if (type === "sentinelle") return { cloth: DA.stone, clothDark: DA.basaltDark, metal: DA.metalLight, skin: DA.skin, shield: true, weapon: "sword", bulk: 1.15, eyes: null };
      if (type === "traqueur") return { cloth: DA.rustDark, clothDark: DA.woodDark, skin: DA.skinDark, eyes: DA.signalRed, hood: true, bulk: 0.85 };
      if (type === "choriste") return { cloth: DA.rust, clothDark: DA.rustDark, skin: DA.boneDark, hood: true, eyes: null };
      if (type === "veine") return { cloth: DA.black, clothDark: DA.black, skin: DA.black, eyes: DA.signalRed, bulk: 0.7 };
      if (type === "colosse") return { cloth: DA.rustDark, clothDark: DA.black, metal: DA.metalDark, skin: DA.rustLight, bulk: 2.1, width: 40, height: 56, eyes: DA.signalRed };
      return { cloth: DA.rustDark, clothDark: DA.woodDark, skin: DA.skinDark, eyes: DA.signalRed };
    },

    build: (api) => buildWorld(api),
    onEvent: (event, api) => onGameEvent(event, api),
    update: (api, dt) => updateWorld(api, dt),
    onDialogueEnd: (id, api) => {
      if (id === "rovan") {
        api.completeObjective("rovan");
        api.setCheckpoint("rovan");
        api.flag("rovan-fuite", true);
        api.removeInteraction("rovan-talk");
        const trigger = api.state.triggers.find((t) => t.id === "rovan-trigger");
        if (trigger) trigger.enabled = false;
        if (canOpenAbattoir(api)) {
          api.setColliderEnabled("abattoir-door", false);
          api.completeObjective("abattoir-ouvert");
          api.setObjective("ENTRER DANS L’ABATTOIR CENTRAL");
          api.message("Rovan fuit prévenir les autorités · L’abattoir est ouvert", 4);
        } else {
          api.message("Rovan fuit vers le palais pour prévenir les autorités", 3.4);
        }
      }
      if (id === "ordre-royal") {
        api.completeObjective("ordre-royal");
        if (api.objectiveDone("rite")) api.setObjective("ENTRER DANS LE PALAIS DE GALLIA");
        api.setProgressText();
      }
    },
    onVisionEnd: () => {},
    onBossSpawn: (api, boss) => {
      api.setZone("Abattoir central · Boucher de la Cité-Noire");
      buildBossVisuals(api, boss);
    },
    updateBossVisuals: (api, boss, dt) => {
      const player = api.player;
      const dx = player.pos.x - boss.pos.x;
      const dz = player.pos.z - boss.pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 2.6 && boss.state !== "intro" && boss.stunTimer <= 0) {
        const speed = boss.phase === 3 ? 1.9 : boss.phase === 2 ? 1.4 : 1.0; // W4-01
        const step = speed * dt;
        const moved = api.state.moveWithCollisions(boss.pos, (dx / distance) * step, (dz / distance) * step, 1.2);
        boss.pos.x = Math.max(-11, Math.min(11, moved.x));
        boss.pos.z = Math.max(-32, Math.min(-16, moved.z));
      }
      const mesh = api.flag("mesh-boss");
      if (mesh) {
        mesh.position.set(boss.pos.x, 3.2, boss.pos.z);
        const frames = api.flag("frames-boss");
        if (frames) {
          const key = boss.stunTimer > 0 ? "stun" : boss.state === "announce" ? "announce" : boss.state === "attack" ? "attack" : "idle";
          if (mesh.material.map !== frames[key].texture) {
            mesh.material.map = frames[key].texture;
            mesh.material.needsUpdate = true;
          }
        }
      }
    },
    onBossDefeated: (api) => {
      api.completeObjective("boss");
      api.setColliderEnabled("citerne-gate", false);
      api.sound("door");
      extinguishFires(api);
      setupRelicAndRite(api);
    },
    onChainBroken: () => {},
    restore: (api) => {
      if (api.objectiveDone("caserne")) api.setColliderEnabled("shortcut-caserne", false);
      if (api.objectiveDone("aqueduc")) {
        api.setColliderEnabled("aqueduc-gate", false);
        api.setColliderEnabled("shortcut-egout", false);
      }
      if (api.objectiveDone("marche")) {
        api.setColliderEnabled("barricade-collider", false);
        const barricade = api.state.breakables.find((b) => b.id === "barricade");
        if (barricade) {
          barricade.destroyed = true;
          if (barricade.mesh) barricade.mesh.visible = false;
        }
      }
      if (api.objectiveDone("cathedrale")) openRooftopShortcut(api, true);
      if (canOpenAbattoir(api)) api.setColliderEnabled("abattoir-door", false);
      if (api.objectiveDone("boss")) {
        api.setColliderEnabled("citerne-gate", false);
        extinguishFires(api);
        setupRelicAndRite(api);
      }
      if (api.objectiveDone("rite")) {
        openExitRooftops(api);
        hideBlackBlood(api);
        buildPantins(api);
      }
      if (api.objectiveDone("rovan")) api.flag("rovan-gone", true);
      else maybeSpawnRovan(api);
    },
    restoreObjective: (api) => {
      if (api.objectiveDone("rite")) {
        return api.objectiveDone("pantins")
          ? "REJOINDRE LA SORTIE DES TOITS · DÉPART VERS LE PALAIS"
          : "REJOINDRE LES TOITS · RÉPÉTER LE COMBO SUR LES PANTINS";
      }
      if (api.progress.relics.includes("noeud-de-chair")) return "APPORTER LE NŒUD À LA CITERNE RITUELLE";
      if (api.objectiveDone("boss")) return "PRENDRE LE NŒUD DE CHAIR";
      if (canOpenAbattoir(api)) return "ENTRER DANS L’ABATTOIR CENTRAL";
      if (quartersReady(api)) return "REJOINDRE LE CAPITAINE ROVAN À LA FONTAINE CENTRALE";
      const done = QUARTERS.filter((id) => api.objectiveDone(id)).length;
      return "ATTEINDRE L’ABATTOIR CENTRAL · " + done + "/4 QUARTIERS" + (api.objectiveDone("clef") ? " · CLEF ACQUISE" : "");
    }
  };

  function canOpenAbattoir(api) {
    // La fuite de Rovan est nécessaire pour prévenir Lucian (bible, section 18).
    return QUARTERS.every((id) => api.objectiveDone(id)) && api.objectiveDone("clef") && api.objectiveDone("rovan");
  }

  function quartersReady(api) {
    return QUARTERS.every((id) => api.objectiveDone(id)) && api.objectiveDone("clef");
  }

  function quartersDone(api) {
    return QUARTERS.filter((id) => api.objectiveDone(id)).length;
  }

  function quarterDone(api, id) {
    if (api.objectiveDone(id)) return;
    api.completeObjective(id);
    api.sound("chainBreak");
    const done = quartersDone(api);
    api.message("Quartier terminé · " + quarterLabel(id) + " · " + done + "/4", 3.2);
    api.setCheckpoint(id);
    if (id === "caserne") {
      api.setColliderEnabled("shortcut-caserne", false);
      api.message("Raccourci ouvert · passage entre la caserne et la fontaine", 3);
    }
    if (id === "aqueduc") {
      api.setColliderEnabled("shortcut-egout", false);
      api.message("Raccourci ouvert · égout reliant l’aqueduc au marché", 3);
    }
    if (id === "cathedrale") openRooftopShortcut(api, false);
    api.setProgressText();
    if (canOpenAbattoir(api)) {
      api.setColliderEnabled("abattoir-door", false);
      api.completeObjective("abattoir-ouvert");
      api.sound("door");
      api.setObjective("ENTRER DANS L’ABATTOIR CENTRAL");
      api.message("Les quatre quartiers sont terminés · l’abattoir s’ouvre", 4);
    } else if (quartersReady(api)) {
      api.setObjective("REJOINDRE LE CAPITAINE ROVAN À LA FONTAINE CENTRALE");
    } else {
      api.setObjective("ATTEINDRE L’ABATTOIR CENTRAL · " + done + "/4 QUARTIERS" + (api.objectiveDone("clef") ? " · CLEF ACQUISE" : ""));
    }
    maybeSpawnRovan(api);
  }

  function quarterLabel(id) {
    return id === "caserne" ? "caserne" : id === "aqueduc" ? "aqueduc" : id === "marche" ? "marché" : "cathédrale";
  }

  function openRooftopShortcut(api, silent) {
    ["toit-raccourci-marche", "toit-raccourci-1", "toit-raccourci-2", "toit-raccourci-3"].forEach((id) => api.setColliderEnabled(id, true));
    api.setColliderEnabled("toit-raccourci-gate", false);
    if (!silent) api.message("Raccourci obtenu · toits reliant la cathédrale à la citerne", 3.2);
  }

  function openExitRooftops(api) {
    ["toit-sortie-1", "toit-sortie-2", "toit-sortie-3", "toit-pantins", "toit-exit"].forEach((id) => api.setColliderEnabled(id, true));
    api.setColliderEnabled("toit-sortie-gate", false);
  }

  function hideBlackBlood(api) {
    ["sang-fontaine-1", "sang-fontaine-2", "sang-fontaine-3"].forEach((id) => {
      const mesh = api.flag(id);
      if (mesh) mesh.visible = false;
    });
  }

  function extinguishFires(api) {
    api.state.decorations.forEach((zone) => {
      if (zone.id && zone.id.indexOf("feu") === 0) {
        zone.enabled = false;
        if (zone.mesh) zone.mesh.visible = false;
      }
    });
  }

  // Rovan apparaît après deux quartiers terminés, puis fuit : il n'est jamais tuable.
  function maybeSpawnRovan(api) {
    if (quartersDone(api) < 2 || api.flag("rovan-spawned") || api.objectiveDone("rovan")) return;
    api.flag("rovan-spawned", true);
    // Position fixe sur le plancher de la fontaine : un spawn relatif au joueur
    // pouvait apparaître dans un mur ou au-dessus du vide selon le quartier.
    const x = 0;
    const z = 9;
    const y = 1.1;
    const frames = daHumanoidTexture("m34-rovan", { cloth: DA.stone, clothDark: DA.basaltDark, metal: DA.metalLight, skin: DA.skin, bulk: 1.1, weapon: "sword", eyes: null });
    const sprite = api.sprite({ textureEntry: frames.idle, x, y, z, w: 1.3, h: 2.2 });
    api.flag("rovan-sprite", sprite);
    api.flag("rovan-pos", { x, z });
    api.flag("rovan-y", y);
    api.addInteraction({
      id: "rovan-talk", x, z, aimY: y, radius: 3.4, prompt: "Parler au capitaine Rovan", once: true,
      onUse: (a) => a.dialogue("rovan")
    });
    api.addTrigger({
      id: "rovan-trigger", x, z, radius: 3, once: true,
      onEnter: (a) => {
        if (a.flag("rovan-fuite") || a.objectiveDone("rovan")) return;
        a.dialogue("rovan");
      }
    });
    api.setZone("Capitaine Rovan · patrouille royale");
    api.setObjective("PARLER AU CAPITAINE ROVAN · FONTAINE CENTRALE");
    api.subtitle("Rovan : Arrête. Pose ton épée.", 3.4);
  }

  function setupRelicAndRite(api) {
    if (api.progress.relics.includes("noeud-de-chair")) {
      if (!api.objectiveDone("rite")) addCiterneInteraction(api);
      return;
    }
    if (api.state.interactions.some((i) => i.id === "noeud-relic")) return;
    const relicPos = api.state.boss ? api.state.boss.pos : { x: 0, z: -24 };
    api.setObjective("PRENDRE LE NŒUD DE CHAIR");
    api.addInteraction({
      id: "noeud-relic", x: relicPos.x, z: relicPos.z, aimY: 1.2, radius: 3.6, prompt: "Prendre le Nœud de chair", once: true,
      onUse: (a) => {
        a.addRelic("noeud-de-chair");
        a.sound("relic");
        a.message("Relique récupérée · Nœud de chair", 3);
        a.setObjective("APPORTER LE NŒUD À LA CITERNE RITUELLE");
        a.setProgressText();
        addCiterneInteraction(a);
      }
    });
  }

  function addCiterneInteraction(api) {
    if (api.state.interactions.some((i) => i.id === "citerne-rite")) return;
    api.addInteraction({
      id: "citerne-rite", x: 0, z: -42, aimY: 1.1, radius: 3.4, prompt: "Accomplir le rite de la Chair", once: true,
      onUse: (a) => {
        a.sound("rite");
        a.subtitle("Que la chair se souvienne.", 4);
        a.completeObjective("rite");
        a.giveReward("combo");
        a.setCheckpoint("apres-rite");
        // Le Sang Noir se retire des fontaines.
        hideBlackBlood(a);
        a.message("Le Sang Noir se retire des fontaines", 3.4);
        openExitRooftops(a);
        buildPantins(a);
        a.setObjective("REJOINDRE LES TOITS · RÉPÉTER LE COMBO SUR LES PANTINS");
        a.setProgressText();
      }
    });
  }

  // Trois pantins de sang sur les toits : répétition sans risque du Combo de Sang (W4-08).
  function buildPantins(api) {
    if (api.flag("pantins-built")) return;
    api.flag("pantins-built", true);
    [[32, -26], [34, -24], [36, -22]].forEach(([x, z], index) => {
      const frames = daHumanoidTexture("m34-pantin-" + index, { cloth: DA.black, clothDark: DA.black, skin: DA.black, eyes: DA.signalRedDark, bulk: 0.9 });
      const sprite = api.sprite({ textureEntry: frames.idle, x, y: 4.4, z, w: 1.1, h: 2 });
      const pantin = api.addBreakable({ id: "pantin-" + index, x, z, hp: 68, radius: 1.2, aimY: 4.4, training: true, mesh: sprite });
      pantin.respawnTimer = 0;
    });
    api.message("Trois pantins de sang · enchaîne les trois coups sans risque", 4);
  }

  // ---------------------------------------------------------------- Monde
  function buildWorld(api) {
    // Fontaine centrale, hub de la ville ouverte soumis au couvre-feu.
    api.floor({ x: 0, z: 0, w: 26, d: 26, texture: "rustFloor", id: "floor-fontaine" });
    api.column({ x: 0, z: 0, radius: 1.6, h: 1.2, texture: "stone" });
    api.water({ x: 0, z: 0, w: 5, d: 5, y: 1.21 });
    const blood = daTextures().blackBlood;
    [[2.4, 0], [-2.4, 0.6], [0, -2.6]].forEach(([x, z], i) => {
      const sprite = api.sprite({ textureEntry: blood, x, y: 0.08, z, w: 2.4, h: 2.4 });
      api.flag("sang-fontaine-" + (i + 1), sprite);
    });
    // Affiches canoniques : silhouette sombre sous le mot PORTEUR.
    const poster = daTextures().poster;
    [[-8, -8], [8, -8], [-8, 8], [8, 8], [-32, 6], [44, 6]].forEach(([x, z], i) => {
      api.box({ x, z, w: 3, d: 0.4, h: 4, texture: "rust", id: "poster-wall-" + i });
      api.sprite({ textureEntry: poster, x, y: 2.2, z: z + (z > 0 ? -0.3 : 0.3), w: 1.6, h: 2 });
    });

    buildCaserne(api);
    buildAqueduc(api);
    buildMarche(api);
    buildCathedrale(api);
    buildAbattoir(api);
    buildToits(api);

    // Patrouilles royales sur les places.
    api.addEnemy("sentinelle", "patrouille-1", 7, 7);
    api.addEnemy("traqueur", "patrouille-2", -7, -7);

    CHECKPOINTS.forEach((cp) => {
      api.addTrigger({
        id: "cp-" + cp.id, x: cp.x, z: cp.z, radius: 2.6, once: false,
        onEnter: (a) => {
          if (!a.state.progress || a.state.progress.checkpoint === cp.id) return;
          if (cp.id === "entree-abattoir" && !canOpenAbattoir(a)) return;
          if (cp.id === "apres-rite" && !a.objectiveDone("rite")) return;
          if (QUARTERS.includes(cp.id) && !a.objectiveDone(cp.id)) return;
          if (cp.id === "rovan" && !a.objectiveDone("rovan")) return;
          a.setCheckpoint(cp.id);
        }
      });
    });

    api.addTrigger({ id: "zone-fontaine", x: 0, z: 6, radius: 7, once: true, onEnter: (a) => a.setZone("La Cité-Noire · fontaine centrale · couvre-feu") });
    api.addTrigger({ id: "zone-caserne", x: -40, z: 0, radius: 8, once: true, onEnter: (a) => a.setZone("Caserne · désactiver les trois cloches d’alarme") });
    api.addTrigger({ id: "zone-aqueduc", x: 0, z: 31, radius: 7, once: true, onEnter: (a) => a.setZone("Aqueduc · ouvrir la vanne et traverser la rivière") });
    api.addTrigger({ id: "zone-marche", x: 42, z: 0, radius: 8, once: true, onEnter: (a) => a.setZone("Marché · briser la barricade") });
    api.addTrigger({ id: "zone-cathedrale", x: -20, z: -38, radius: 8, once: true, onEnter: (a) => a.setZone("Cathédrale · récupérer la clef de l’abattoir") });

    // Sortie vers le palais, sur les toits après le rite.
    api.addTrigger({
      id: "exit-mission", x: 42, z: -24, radius: 3, once: true,
      condition: (a) => a.objectiveDone("rite"),
      onEnter: (a) => {
        a.setObjective("ENTRER DANS LE PALAIS DE GALLIA");
        a.endMission("Mission 5 : Le Palais de Gallia");
      }
    });
  }

  function buildCaserne(api) {
    // Chemin long par le sud-ouest ; raccourci direct ouvert après le quartier.
    api.floor({ x: -14, z: 12, w: 8, d: 8, texture: "rustFloor" });
    api.floor({ x: -20, z: 14, w: 18, d: 6, texture: "rustFloor" });
    api.floor({ x: -32, z: 10, w: 6, d: 16, texture: "rustFloor" });
    api.floor({ x: -20, z: 0, w: 16, d: 6, texture: "rustFloor" });
    // Jonction du long chemin avec l'ouverture est de la caserne. Sans ce
    // plancher, le joueur tombait entre x=-32 et x=-28 avant le raccourci.
    api.floor({ x: -30, z: 0, w: 4, d: 8, texture: "rustFloor", id: "caserne-approche-est" });
    api.box({ x: -16, z: 0, w: 1, d: 6, h: 4, texture: "rust", id: "shortcut-caserne", enabled: true });
    api.floor({ x: -44, z: 0, w: 24, d: 24, texture: "rustFloor", id: "floor-caserne" });
    api.box({ x: -44, z: -12.5, w: 24, d: 1, h: 6, texture: "rust" });
    api.box({ x: -56.5, z: 0, w: 1, d: 24, h: 6, texture: "rust" });
    api.box({ x: -44, z: 12.5, w: 24, d: 1, h: 6, texture: "rust" });
    api.box({ x: -31.5, z: -8, w: 1, d: 8, h: 6, texture: "rust" });
    api.box({ x: -31.5, z: 8, w: 1, d: 8, h: 6, texture: "rust" });
    [[-50, -6], [-44, 6], [-38, -6]].forEach(([x, z], i) => {
      api.box({ x, z, w: 1.2, d: 1.2, h: 2.6, texture: "stone", id: "cloche-socle-" + i });
      api.addInteraction({
        id: "cloche-" + i, x, z, aimY: 2.2, radius: 2.8, prompt: "Désactiver la cloche d’alarme", once: true,
        condition: (a) => !a.objectiveDone("cloche-" + i),
        onUse: (a) => {
          a.sound("bell");
          a.completeObjective("cloche-" + i);
          const done = [0, 1, 2].filter((n) => a.objectiveDone("cloche-" + n)).length;
          a.message("Cloche d’alarme désactivée · " + done + "/3", 2.6);
          if (done === 3) quarterDone(a, "caserne");
          a.setProgressText();
        }
      });
    });
    api.addEnemy("sentinelle", "caserne-s1", -48, -4);
    api.addEnemy("sentinelle", "caserne-s2", -38, 4);
    api.addEnemy("traqueur", "caserne-t1", -42, 8);
    api.addEnemy("traqueur", "caserne-t2", -52, 4);
    // Archives de la caserne : ordre royal canonique, lecture facultative.
    api.box({ x: -52, z: -10, w: 4, d: 1, h: 2, texture: "wood", id: "archives-table" });
    api.addInteraction({
      id: "ordre-royal", x: -52, z: -10, aimY: 1.4, radius: 3, prompt: "Lire l’ordre royal", once: true,
      condition: (a) => !a.objectiveDone("ordre-royal"),
      onUse: (a) => a.dialogue("ordre-royal")
    });
  }

  function buildAqueduc(api) {
    api.floor({ x: 0, z: 20, w: 8, d: 16, texture: "rustFloor" });
    api.floor({ x: 0, z: 31, w: 26, d: 6, texture: "rustFloor", id: "floor-aqueduc" });
    api.water({ x: 0, z: 41.5, w: 26, d: 15, y: -0.5 });
    // Vanne puis traversée de la rivière souterraine sur trois plateformes.
    api.box({ x: -9, z: 31, w: 1.4, d: 1.4, h: 1.6, texture: "stone", id: "vanne-socle" });
    api.addInteraction({
      id: "vanne-aqueduc", x: -9, z: 31, aimY: 1.4, radius: 3, prompt: "Ouvrir la vanne", once: true,
      condition: (a) => !a.objectiveDone("vanne"),
      onUse: (a) => {
        a.sound("door");
        a.setColliderEnabled("aqueduc-gate", false);
        a.completeObjective("vanne");
        a.message("Vanne ouverte · la rivière souterraine peut être traversée", 3.2);
      }
    });
    api.box({ x: 0, z: 34.5, w: 26, d: 1, h: 4, texture: "rust", id: "aqueduc-gate", enabled: true });
    api.floor({ x: 0, z: 36, w: 3, d: 4, top: 0.2, texture: "stone", id: "aqueduc-platform-0" });
    api.floor({ x: 0, z: 41, w: 3, d: 4, top: 0.6, texture: "stone", id: "aqueduc-platform-1" });
    api.floor({ x: 0, z: 46.5, w: 3, d: 5, top: 0.3, texture: "stone", id: "aqueduc-platform-2" });
    api.floor({ x: 0, z: 52, w: 26, d: 6, texture: "rustFloor", id: "floor-aqueduc-nord" });
    api.addTrigger({
      id: "aqueduc-traversee", x: 0, z: 52, radius: 3.4, once: true,
      condition: (a) => a.objectiveDone("vanne"),
      onEnter: (a) => quarterDone(a, "aqueduc")
    });
    api.addEnemy("veine", "aqueduc-v1", 9, 31);
    api.addEnemy("veine", "aqueduc-v2", -9, 52);
    api.addEnemy("veine", "aqueduc-v3", 9, 52);
    // Égout reliant l'aqueduc au marché, ouvert après le quartier.
    api.floor({ x: 24, z: 52, w: 22, d: 6, texture: "rustFloor" });
    api.box({ x: 14, z: 52, w: 1, d: 6, h: 4, texture: "rust", id: "shortcut-egout", enabled: true });
    api.floor({ x: 38, z: 42, w: 6, d: 20, texture: "rustFloor" });
    api.floor({ x: 40, z: 27, w: 10, d: 10, texture: "rustFloor" });
    api.floor({ x: 44, z: 17, w: 6, d: 10, texture: "rustFloor" });
    // Colosse optionnel dans les égouts : réapprovisionnement de fioles (W4-06).
    api.addEnemy("colosse", "egout-colosse", 26, 52, { optional: true });
    api.addInteraction({
      id: "egout-fioles", x: 30, z: 52, aimY: 1, radius: 2.8, prompt: "Réapprovisionner les fioles", once: false,
      onUse: (a) => {
        a.player.fioles = a.player.maxFioles;
        a.sound("heal");
        a.message("Fioles réapprovisionnées", 2.4);
      }
    });
  }

  function buildMarche(api) {
    api.floor({ x: 20, z: 0, w: 16, d: 6, texture: "rustFloor" });
    api.floor({ x: 30, z: 0, w: 4, d: 6, texture: "rustFloor" });
    api.floor({ x: 44, z: 0, w: 24, d: 24, texture: "rustFloor", id: "floor-marche" });
    // Mur sud percé pour l'égout, mur est plein.
    api.box({ x: 36.5, z: 12.5, w: 9, d: 1, h: 6, texture: "rust" });
    api.box({ x: 51.5, z: 12.5, w: 9, d: 1, h: 6, texture: "rust" });
    api.box({ x: 56.5, z: 0, w: 1, d: 24, h: 6, texture: "rust" });
    [[38, 6], [50, 6], [38, -6], [50, -6]].forEach(([x, z]) => api.box({ x, z, w: 2.4, d: 1.4, h: 1, texture: "wood", cover: true }));
    api.addEnemy("traqueur", "marche-t1", 38, 4);
    api.addEnemy("traqueur", "marche-t2", 46, 4);
    api.addEnemy("traqueur", "marche-t3", 50, -4);
    api.addEnemy("choriste", "marche-choriste", 52, 8);
    // Grande rue vers l'abattoir, bloquée par la barricade à briser.
    api.floor({ x: 38, z: -13, w: 8, d: 6, texture: "rustFloor" });
    api.floor({ x: 20, z: -13, w: 30, d: 5, texture: "rustFloor" });
    api.floor({ x: 0, z: -10, w: 12, d: 8, texture: "rustFloor" });
    const barricade = api.box({ x: 20, z: -13, w: 2, d: 5, h: 3, texture: "wood", id: "barricade-collider" });
    api.addBreakable({ id: "barricade", x: 20, z: -13, hp: 60, radius: 2.6, aimY: 1.4, mesh: barricade.mesh, collider: barricade });
    api.addInteraction({
      id: "barricade-read", x: 20, z: -13, aimY: 1.4, radius: 3, prompt: "Examiner la barricade", once: false,
      condition: (a) => !a.objectiveDone("marche"),
      onUse: (a) => a.message("Barricade de bois · l’épée la brisera", 2.2)
    });
  }

  function buildCathedrale(api) {
    api.floor({ x: -16, z: -12, w: 8, d: 6, texture: "rustFloor" });
    api.floor({ x: -20, z: -20, w: 8, d: 18, texture: "rustFloor" });
    api.floor({ x: -20, z: -40, w: 26, d: 22, texture: "rustFloor", id: "floor-cathedrale" });
    api.box({ x: -20, z: -51.5, w: 26, d: 1, h: 8, texture: "stone" });
    api.box({ x: -33.5, z: -40, w: 1, d: 22, h: 8, texture: "stone" });
    // Mur est percé d'un passage vers les toits de la citerne.
    api.box({ x: -6.5, z: -47, w: 1, d: 8, h: 8, texture: "stone" });
    api.box({ x: -6.5, z: -33, w: 1, d: 8, h: 8, texture: "stone" });
    api.box({ x: -6.5, z: -40, w: 1, d: 6, h: 8, texture: "stone", id: "toit-raccourci-gate", enabled: true });
    [[-28, -34], [-12, -34], [-28, -46], [-12, -46]].forEach(([x, z]) => api.column({ x, z, radius: 0.6, h: 8, texture: "stone" }));
    api.box({ x: -20, z: -47, w: 3, d: 1.6, h: 1.2, texture: "stone", id: "autel-clef" });
    api.addInteraction({
      id: "clef-abattoir", x: -20, z: -47, aimY: 1.4, radius: 3, prompt: "Prendre la clef de l’abattoir", once: true,
      condition: (a) => !a.objectiveDone("clef"),
      onUse: (a) => {
        a.completeObjective("clef");
        a.sound("relic");
        a.message("Clef de la porte principale de l’abattoir", 3);
        quarterDone(a, "cathedrale");
        a.setProgressText();
      }
    });
    const elite = api.addEnemy("sentinelle", "cathedrale-elite", -20, -42);
    elite.hp = 180;
    elite.maxHp = 180;
    api.addEnemy("choriste", "cathedrale-c1", -26, -36);
    api.addEnemy("choriste", "cathedrale-c2", -14, -36);
  }

  function buildAbattoir(api) {
    api.floor({ x: 0, z: -24, w: 26, d: 20, texture: "rustFloor", id: "floor-abattoir" });
    api.box({ x: -13.5, z: -24, w: 1, d: 20, h: 7, texture: "rust" });
    // Mur est percé pour les toits de sortie, mur nord percé pour la citerne.
    api.box({ x: 13.5, z: -30.5, w: 1, d: 7, h: 7, texture: "rust" });
    api.box({ x: 13.5, z: -17.5, w: 1, d: 7, h: 7, texture: "rust" });
    api.box({ x: 13.5, z: -24, w: 1, d: 6, h: 7, texture: "rust", id: "toit-sortie-gate", enabled: true });
    api.box({ x: -8, z: -34.5, w: 10, d: 1, h: 7, texture: "rust" });
    api.box({ x: 8, z: -34.5, w: 10, d: 1, h: 7, texture: "rust" });
    api.box({ x: -8, z: -13.5, w: 12, d: 1, h: 7, texture: "rust" });
    api.box({ x: 8, z: -13.5, w: 12, d: 1, h: 7, texture: "rust" });
    api.box({ x: 0, z: -13.5, w: 4, d: 1, h: 7, texture: "rust", id: "abattoir-door", enabled: true });
    // Tables de protection et crocs suspendus.
    [[-6, -24], [6, -24], [0, -30]].forEach(([x, z], i) => {
      api.box({ x, z, w: 3.2, d: 1.6, h: 1.1, texture: "wood", cover: true, id: "table-" + i });
    });
    const chain = daTextures().chain;
    [[-8, -20], [8, -20], [0, -32]].forEach(([x, z], i) => {
      api.sprite({ textureEntry: chain, x, y: 3.4, z, w: 0.5, h: 3 });
      api.addInteraction({
        id: "croc-" + i, x, z, aimY: 2.4, radius: 2.8, prompt: "Abaisser le croc sur le Boucher", once: false,
        condition: (a) => {
          const boss = a.state.boss;
          if (!boss || boss.dead || boss.hookCooldown > 0) return false;
          return Math.hypot(boss.pos.x - x, boss.pos.z - z) <= 3.2;
        },
        onUse: (a) => {
          if (a.dropHook()) a.message("Le croc s’abat sur le Boucher · Nœud exposé 6 s", 3);
        }
      });
    });
    // Trois zones de feu initiales, portées à cinq en phase 2 (W4-04).
    [[-6, -28], [6, -28], [0, -19]].forEach(([x, z], i) => api.fireZone({ x, z, radius: 1.2, id: "feu-" + i, damage: 12 }));
    [[-6, -18], [6, -18]].forEach(([x, z], i) => api.fireZone({ x, z, radius: 1.2, id: "feu-sup-" + i, damage: 12, enabled: false }));
    // Citerne rituelle au nord, ouverte après le boss.
    api.floor({ x: 0, z: -35, w: 6, d: 4, texture: "rustFloor" });
    api.box({ x: 0, z: -35, w: 6, d: 1, h: 4, texture: "rust", id: "citerne-gate", enabled: true });
    api.floor({ x: 0, z: -41, w: 14, d: 10, texture: "rustFloor", id: "floor-citerne" });
    api.box({ x: 0, z: -42, w: 3, d: 3, h: 1.2, texture: "stone", id: "citerne" });
    api.addTrigger({
      id: "boss-trigger", x: 0, z: -18, radius: 3.4, once: true,
      onEnter: (a) => {
        if (a.objectiveDone("boss")) return;
        a.setCheckpoint("entree-abattoir");
        a.spawnBoss("boss4");
        a.setObjective("BOUCHER DE LA CITÉ-NOIRE · CONTRER LES BALAYAGES DE CHAÎNE");
      }
    });
  }

  function buildToits(api) {
    // Raccourci cathédrale -> citerne, obtenu avec le quartier (W4-03).
    api.floor({ x: -18, z: -36, w: 4, d: 4, top: 1.8, texture: "wood", id: "toit-raccourci-marche", enabled: false });
    api.floor({ x: -14, z: -38, w: 4, d: 4, top: 3.4, texture: "wood", id: "toit-raccourci-1", enabled: false });
    api.floor({ x: -9, z: -40, w: 4, d: 4, top: 3.4, texture: "wood", id: "toit-raccourci-2", enabled: false });
    api.floor({ x: -4, z: -40, w: 4, d: 4, top: 3.4, texture: "wood", id: "toit-raccourci-3", enabled: false });
    // Toits de sortie après le rite : marche à 1,8 m puis toits à 3,4 m (double saut).
    api.floor({ x: 16, z: -24, w: 4, d: 4, top: 1.8, texture: "wood", id: "toit-sortie-1", enabled: false });
    api.floor({ x: 21, z: -24, w: 5, d: 5, top: 3.4, texture: "wood", id: "toit-sortie-2", enabled: false });
    api.floor({ x: 27, z: -24, w: 5, d: 5, top: 3.4, texture: "wood", id: "toit-sortie-3", enabled: false });
    api.floor({ x: 34, z: -24, w: 10, d: 10, top: 3.4, texture: "wood", id: "toit-pantins", enabled: false });
    api.floor({ x: 42, z: -24, w: 8, d: 8, top: 3.4, texture: "wood", id: "toit-exit", enabled: false });
  }

  function buildBossVisuals(api, boss) {
    const frames = daHumanoidTexture("m34-boucher", { cloth: DA.rustDark, clothDark: DA.black, metal: DA.metalDark, skin: DA.rustLight, bulk: 2.4, width: 56, height: 72, weapon: "cleaver", eyes: DA.signalRed });
    const sprite = api.sprite({ textureEntry: frames.idle, x: boss.pos.x, y: 3.2, z: boss.pos.z, w: 5.4, h: 7 });
    api.flag("mesh-boss", sprite);
    api.flag("frames-boss", frames);
  }

  // ---------------------------------------------------------------- Mise à jour continue
  function updateWorld(api, dt) {
    // Fuite de Rovan vers le palais : il n'est jamais une cible (W4-07).
    if (api.flag("rovan-fuite") && !api.flag("rovan-gone")) {
      const sprite = api.flag("rovan-sprite");
      const pos = api.flag("rovan-pos");
      const y = api.flag("rovan-y") || 1.1;
      if (sprite && pos) {
        const dx = ROVAN_ESCAPE_TARGET.x - pos.x;
        const dz = ROVAN_ESCAPE_TARGET.z - pos.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 1.2) {
          api.flag("rovan-gone", true);
          sprite.visible = false;
        } else {
          pos.x += (dx / distance) * 4.6 * dt;
          pos.z += (dz / distance) * 4.6 * dt;
          sprite.position.set(pos.x, y, pos.z);
        }
      } else {
        api.flag("rovan-gone", true);
      }
    }
    // Pantins : ils se relèvent après chaque séquence pour permettre la répétition.
    api.state.breakables.forEach((b) => {
      if (!b.training || !b.destroyed) return;
      b.respawnTimer -= dt;
      if (b.respawnTimer <= 0) {
        b.destroyed = false;
        b.hp = b.maxHp;
        b.comboProgress = 0;
        if (b.mesh) b.mesh.visible = true;
      }
    });
    // Zones de feu supplémentaires en phase 2 du Boucher.
    const boss = api.state.boss;
    if (boss && !boss.dead && boss.fireZones >= 5) {
      api.state.decorations.forEach((zone) => {
        if (zone.id && zone.id.indexOf("feu-sup") === 0 && !zone.enabled) {
          zone.enabled = true;
          if (zone.mesh) zone.mesh.visible = true;
        }
      });
    }
  }

  // ---------------------------------------------------------------- Événements de script
  function onGameEvent(event, api) {
    if (event.type === "breakableDestroyed") {
      if (event.id === "barricade") {
        quarterDone(api, "marche");
        api.message("Barricade brisée · grande rue vers l’abattoir ouverte", 3.4);
      } else if (event.id.indexOf("pantin-") === 0) {
        const pantin = api.state.breakables.find((b) => b.id === event.id);
        if (pantin) pantin.respawnTimer = 2.5;
        if (event.comboComplete) {
          const count = (api.flag("pantins-count") || 0) + 1;
          api.flag("pantins-count", count);
          api.sound("impact");
          api.message("Séquence du Combo de Sang répétée · " + count, 2);
          if (count >= 3 && !api.objectiveDone("pantins")) {
            api.completeObjective("pantins");
            api.setObjective("REJOINDRE LA SORTIE DES TOITS · DÉPART VERS LE PALAIS");
          }
          api.setProgressText();
        }
      }
    }
    if (event.type === "breakableHurt") api.sound("impact");
    if (event.type === "bossDeath") {
      const mesh = api.flag("mesh-boss");
      if (mesh) mesh.visible = false;
    }
    if (event.type === "objectiveComplete") maybeSpawnRovan(api);
  }

  return content;
})();

if (typeof module !== "undefined" && module.exports) module.exports = Mission4Content;
