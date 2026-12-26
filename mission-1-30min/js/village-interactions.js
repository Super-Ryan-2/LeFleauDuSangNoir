// Villageois aveugle et interactions de ce prototype. Témoin optionnel, sans mission ni récompense ;
// les cinq pages sont un texte de travail non validé, à réécrire par Ryan.
const MAEL_HIT_FLASH_SECONDS = 0.16;
const MAEL_HIT_RECOIL_TILT = 0.14;

const MAEL_DIALOGUE_PAGES = Object.freeze([
  Object.freeze({
    title: "Villageois aveugle · prototype",
    text: "Approche. Je t’entends respirer. Les autres ne font que te regarder et fermer leurs portes."
  }),
  Object.freeze({
    title: "Villageois aveugle · prototype",
    text: "Moi, je ne vois pas ce qu’ils voient. Alors je peux encore te parler."
  }),
  Object.freeze({
    title: "Villageois aveugle · prototype",
    text: "Ils sont venus pendant la nuit. Des habitants, d’abord. Leur sang avait noirci et leurs yeux brillaient dans le noir. La cloche a sonné une fois, puis les toits se sont effondrés."
  }),
  Object.freeze({
    title: "Villageois aveugle · prototype",
    text: "J’ai voulu rejoindre les miens, mais le sang m’a sorti des yeux. Ce bandeau sale ne me rend pas la vue. Il empêche seulement les autres de regarder ma blessure."
  }),
  Object.freeze({
    title: "Villageois aveugle · prototype",
    text: "Ceux qui restent ont peur de toi. Ne les poursuis pas. La chapelle est vide et la cloche ne sonnera plus. Si tu cherches une trace, cherche parmi les cendres."
  })
]);

function createVillageInteractionSystem(scene, camera, environment) {
  const registry = [];
  const views = {
    front: getMaelTextures("front"),
    back: getMaelTextures("back"),
    side: getMaelTextures("side")
  };
  const width = 1.30;
  const height = 1.62;
  const mesh = createBillboard(scene, registry, {
    frames: views.front,
    position: MAEL_POSITION,
    width,
    height,
    tint: "#aaa79f",
    frameRate: 2,
    alphaTest: 0.30,
    billboard: true,
    name: "mael-blesse"
  });
  const mael = {
    mesh,
    item: registry[registry.length - 1],
    views,
    width,
    height,
    hp: PNJ_MAX_HP,
    maxHp: PNJ_MAX_HP,
    state: "alive",
    deathTime: 0,
    flash: 0,
    recoil: 0,
    forward: { x: 0, z: 1 },
    currentView: "front",
    mirrored: false,
    lastMirrored: false,
    lastFrameKey: ""
  };

  function living() {
    return mael.state !== "dead" && mael.hp > 0;
  }

  function damageMael(amount) {
    if (!living()) return { hit: false, hp: mael.hp, killed: false };
    const damage = Math.max(0, Number(amount) || 0);
    if (damage <= 0) return { hit: false, hp: mael.hp, killed: false };
    mael.hp = Math.max(0, mael.hp - damage);
    mael.flash = MAEL_HIT_FLASH_SECONDS;
    mael.recoil = MAEL_HIT_FLASH_SECONDS;
    const killed = mael.hp <= 0;
    if (killed) {
      mael.state = "dead";
      mael.deathTime = 0;
      current = null;
    }
    if (MISSION1_ACTIVE && typeof MISSION1_ACTIVE.spawnHitFeedback === "function") {
      MISSION1_ACTIVE.spawnHitFeedback({
        x: mesh.position.x,
        y: mesh.position.y,
        z: mesh.position.z,
        zone: "village",
        color: "#d2d0d0",
        directionX: mesh.position.x - camera.position.x,
        directionZ: mesh.position.z - camera.position.z,
        source: mael,
        onPurge: () => { mael.flash = 0; mael.recoil = 0; mesh.rotation.x = 0; }
      });
    }
    return { hit: true, hp: mael.hp, killed };
  }

  function getAttackTargets() {
    if (!living() || !mesh.visible) return [];
    return [{
      id: "mael",
      zone: "village",
      position: mesh.position,
      living: () => living() && mesh.visible,
      damage: damageMael
    }];
  }

  function propPosition(kind) {
    const prop = PROP_SPRITES.find((candidate) => candidate.kind === kind);
    if (!prop) throw new Error("Prop interactable introuvable : " + kind);
    return [prop.x, 0, prop.z];
  }

  const targets = [
    {
      id: "mael",
      kind: "person",
      label: "PARLER AU VILLAGEOIS AVEUGLE",
      position: MAEL_POSITION,
      radius: MAEL_INTERACTION_DISTANCE,
      aimY: 0.9,
      pages: MAEL_DIALOGUE_PAGES
    },
    {
      id: "broken-bell",
      kind: "object",
      label: "EXAMINER LA CLOCHE",
      position: BROKEN_BELL_POSITION,
      radius: 1.8,
      aimY: 1.0,
      pages: [Object.freeze({
        title: "Cloche brisée · prototype",
        text: "Le battant est arraché. Une trace noire court du métal jusqu’aux marches de la chapelle. L’impact semble récent."
      })]
    },
    {
      id: "broken-cart",
      kind: "object",
      label: "EXAMINER LE CHARIOT",
      position: propPosition("brokenCart"),
      radius: 2.25,
      aimY: 0.8,
      pages: [Object.freeze({
        title: "Chariot brisé · prototype",
        text: "Le chariot a été renversé pendant l’attaque. Une roue est encore fumante et les débris encombrent la rue."
      })]
    }
  ];

  let current = null;
  const cameraRight = new THREE.Vector3();

  function getNearestInteraction(position, view = null, expectedId = null) {
    let nearest = null;
    let nearestDistance = Infinity;
    targets.forEach((target) => {
      if (target.id === "mael" && !living()) return;
      if (expectedId !== null && target.id !== expectedId) return;
      const distance = Math.hypot(position.x - target.position[0], position.z - target.position[2]);
      if (distance > target.radius || distance >= nearestDistance) return;
      if (view) {
        const aim = getInteractionAim(position, view.yaw || 0, view.pitch || 0, {
          x: target.position[0],
          z: target.position[2],
          aimY: target.aimY
        });
        if (aim.dot < INTERACTION_AIM_COSINE) return;
      }
      nearest = target;
      nearestDistance = distance;
    });
    return nearest;
  }

  function setMaelFrame(view, frame) {
    const frameKey = view + ":" + frame;
    cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const screenDirection = mael.forward.x * cameraRight.x + mael.forward.z * cameraRight.z;
    const mirrored = view === "side" && screenDirection > 0;
    mesh.scale.x = width * (mirrored ? -1 : 1);
    mael.mirrored = mirrored;
    mael.currentView = view;
    if (frameKey !== mael.lastFrameKey || mirrored !== mael.lastMirrored) {
      mesh.material.map = views[view][frame];
      mesh.material.needsUpdate = true;
      mael.lastFrameKey = frameKey;
      mael.lastMirrored = mirrored;
    }
  }

  function update(time, animationEnabled = true, step = 0) {
    mael.flash = Math.max(0, mael.flash - step);
    mael.recoil = Math.max(0, mael.recoil - step);
    if (!living()) {
      mesh.rotation.x = 0;
      mael.deathTime += Math.max(0, step);
      const progress = clampNumber(mael.deathTime / PNJ_DEATH_SECONDS, 0, 1);
      mesh.visible = progress < 1;
      mesh.position.set(MAEL_POSITION[0], height / 2 - progress * 0.45, MAEL_POSITION[2]);
      mesh.rotation.y = billboardYaw(camera.position, MAEL_POSITION[0], MAEL_POSITION[2]);
      mesh.rotation.z = -progress * 1.35;
      mesh.material.color.set(mael.flash > 0 ? "#d2d0d0" : "#aaa79f");
      current = null;
      return null;
    }
    const toCameraX = camera.position.x - MAEL_POSITION[0];
    const toCameraZ = camera.position.z - MAEL_POSITION[2];
    const length = Math.hypot(toCameraX, toCameraZ) || 1;
    const facingDot = toCameraZ / length;
    const view = facingDot > 0.45 ? "front" : facingDot < -0.45 ? "back" : "side";
    const frame = animationEnabled ? Math.floor(time * 2) % views[view].length : 0;
    mesh.visible = true;
    mesh.position.set(MAEL_POSITION[0], height / 2 + (animationEnabled ? Math.sin(time * 2) * 0.012 : 0), MAEL_POSITION[2]);
    mesh.rotation.x = -MAEL_HIT_RECOIL_TILT * (mael.recoil / MAEL_HIT_FLASH_SECONDS);
    mesh.rotation.z = 0;
    mesh.rotation.y = billboardYaw(camera.position, MAEL_POSITION[0], MAEL_POSITION[2]);
    mesh.material.color.set(mael.flash > 0 ? "#d2d0d0" : "#aaa79f");
    mael.item.x = MAEL_POSITION[0];
    mael.item.z = MAEL_POSITION[2];
    setMaelFrame(view, frame);
    current = getNearestInteraction(camera.position, { yaw: camera.rotation.y, pitch: camera.rotation.x });
    return current;
  }

  function interact(position, view = null, expectedId = null) {
    const target = getNearestInteraction(position, view, expectedId);
    if (!target) return null;
    return {
      id: target.id,
      kind: target.kind,
      pages: target.pages
    };
  }

  function reset() {
    current = null;
    mael.hp = mael.maxHp;
    mael.state = "alive";
    mael.deathTime = 0;
    mael.flash = 0;
    mael.recoil = 0;
    mael.currentView = "front";
    mael.mirrored = false;
    mael.lastMirrored = false;
    mael.lastFrameKey = "front:0";
    mesh.visible = true;
    mesh.position.set(MAEL_POSITION[0], height / 2, MAEL_POSITION[2]);
    mesh.scale.set(width, height, 1);
    mesh.rotation.set(0, 0, 0);
    mesh.material.color.set("#aaa79f");
    mesh.material.map = views.front[0];
    mesh.material.needsUpdate = true;
    mael.item.x = MAEL_POSITION[0];
    mael.item.z = MAEL_POSITION[2];
    mael.item.lastFrame = -1;
  }

  reset();
  return {
    update,
    interact,
    reset,
    targets,
    mael,
    getAttackTargets,
    getNearestInteraction,
    getCurrent: () => current
  };
}
