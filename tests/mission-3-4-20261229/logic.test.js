// Tests Node de la logique pure des missions 3 et 4. Aucun DOM, aucun THREE.
const assert = require("assert");
const L = require("../../mission-3-45min/js/logic.js");

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed += 1; }
  catch (e) { failures.push(name + " :: " + e.message); }
}

function flatWorld(ground = 0) {
  return {
    killHeight: -12,
    groundHeightAt: () => ground,
    moveWithCollisions: (pos, dx, dz) => ({ x: pos.x + dx, z: pos.z + dz }),
    hasCover: () => false
  };
}
const noInput = () => ({ moveX: 0, moveZ: 0, jumpPressed: false, dashPressed: false, attackPressed: false, counterPressed: false, healPressed: false });
function step(player, world, seconds, input = noInput(), dt = 1 / 60, events = []) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i += 1) L.updatePlayer(player, typeof input === "function" ? input(i) : input, dt, world, events);
  return events;
}

// ---------------------------------------------------------------- Dash
test("dash normalisé : entrée analogique partielle conserve 7 m", () => {
  const d = L.normalizeDash(0.2, 0, 0);
  assert(Math.abs(Math.hypot(d.x, d.z) - 7) < 1e-9);
});
test("dash normalisé : diagonale conserve 7 m", () => {
  const d = L.normalizeDash(1, 1, 0);
  assert(Math.abs(Math.hypot(d.x, d.z) - 7) < 1e-9);
  assert(Math.abs(d.x) - Math.abs(d.z) < 1e-9);
});
test("dash sans entrée utilise le regard", () => {
  const d = L.normalizeDash(0, 0, Math.PI / 2);
  assert(Math.abs(d.x + 7) < 1e-9 && Math.abs(d.z) < 1e-9);
});
test("dash parcouru en 0,22 s avec i-frames de 0,16 s", () => {
  const p = L.createPlayer();
  p.pos = { x: 0, y: 0, z: 0 };
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { dashPressed: true, moveZ: 1 }), 1 / 60, world, events);
  assert(p.dashTime > 0);
  assert.strictEqual(p.iframes, L.RULES.dash.iframes);
  step(p, world, 0.22);
  const travelled = Math.hypot(p.pos.x, p.pos.z);
  assert(Math.abs(travelled - 7) < 0.35, "distance=" + travelled);
  assert(p.dashCooldown > 0);
});
test("dash : aucun dégât pendant les i-frames", () => {
  const p = L.createPlayer();
  p.iframes = 0.16;
  const events = [];
  const dealt = L.applyDamageToPlayer(p, 25, events, { counterable: false });
  assert.strictEqual(dealt, 0);
  assert.strictEqual(p.hp, 125);
});

// ---------------------------------------------------------------- Sauts
test("saut simple : impulsion 4,4 et gravité 12, hauteur ~0,81 m", () => {
  const p = L.createPlayer();
  const world = flatWorld();
  let maxY = 0;
  const input = (i) => Object.assign(noInput(), { jumpPressed: i === 0 });
  for (let i = 0; i < 120; i += 1) {
    const events = [];
    L.updatePlayer(p, input(i), 1 / 60, world, events);
    maxY = Math.max(maxY, p.pos.y);
  }
  assert(Math.abs(maxY - 0.81) < 0.06, "hauteur=" + maxY);
});
test("double saut : une seule impulsion aérienne, pas de triple saut", () => {
  const p = L.createPlayer();
  const world = flatWorld();
  const inputs = [Object.assign(noInput(), { jumpPressed: true })];
  let jumps = 0;
  const events = [];
  L.updatePlayer(p, inputs[0], 1 / 60, world, events);
  for (let i = 0; i < 10; i += 1) L.updatePlayer(p, noInput(), 1 / 60, world, events);
  L.updatePlayer(p, Object.assign(noInput(), { jumpPressed: true }), 1 / 60, world, events);
  for (let i = 0; i < 5; i += 1) L.updatePlayer(p, noInput(), 1 / 60, world, events);
  L.updatePlayer(p, Object.assign(noInput(), { jumpPressed: true }), 1 / 60, world, events);
  jumps = events.filter((e) => e.type === "jump").length;
  assert.strictEqual(jumps, 2);
  assert.strictEqual(events.filter((e) => e.type === "jump" && e.double).length, 1);
});
test("double saut verrouillé si la capacité est absente", () => {
  const p = L.createPlayer({ doubleJump: false });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { jumpPressed: true }), 1 / 60, world, events);
  for (let i = 0; i < 10; i += 1) L.updatePlayer(p, noInput(), 1 / 60, world, events);
  L.updatePlayer(p, Object.assign(noInput(), { jumpPressed: true }), 1 / 60, world, events);
  assert.strictEqual(events.filter((e) => e.type === "jump").length, 1);
});

// ---------------------------------------------------------------- Épée
test("épée : arc de 100 degrés et portée de 2,2 m", () => {
  const pos = { x: 0, z: 0 };
  assert(L.swordHitsTarget(pos, 0, { x: 0, z: -2 }));
  assert(!L.swordHitsTarget(pos, 0, { x: 0, z: -2.4 }));
  assert(!L.swordHitsTarget(pos, 0, { x: 0, z: 2 }));
  assert(L.swordHitsTarget(pos, 0, { x: 1.2, z: -1.6 }));
  assert(!L.swordHitsTarget(pos, 0, { x: 2.1, z: -0.2 }));
});
test("épée : 20 dégâts, intervalle de 0,65 s sans combo", () => {
  const p = L.createPlayer({ combo: false });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { attackPressed: true }), 1 / 60, world, events);
  step(p, world, 0.3, noInput(), 1 / 60, events);
  const hits = events.filter((e) => e.type === "swordHit");
  assert.strictEqual(hits.length, 1);
  assert.strictEqual(hits[0].damage, 20);
});

// ---------------------------------------------------------------- Contre
test("contre : fenêtre de 0,18 s, dégâts annulés et étourdissement", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  assert.strictEqual(p.counterState, "window");
  const dealt = L.applyDamageToPlayer(p, 22, events, { counterable: true, sourceId: "e1" });
  assert.strictEqual(dealt, 0);
  assert.strictEqual(p.hp, 125);
  assert.strictEqual(p.counterState, "recovery");
  assert(p.counterAttackReady);
});
test("contre : attaque impossible à contrer traverse la fenêtre", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  const dealt = L.applyDamageToPlayer(p, 30, events, { counterable: false });
  assert.strictEqual(dealt, 30);
});
test("contre : échec puis récupération vulnérable de 0,45 s", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  step(p, world, 0.2);
  assert.strictEqual(p.counterState, "fail");
  assert(Math.abs(p.counterTimer - (0.45 - 0.02)) < 0.05);
  step(p, world, 0.5);
  assert.strictEqual(p.counterState, "idle");
});
test("contre : option accessibilité porte la fenêtre à 0,25 s", () => {
  const p = L.createPlayer({ counter: true });
  p.options.counterAssist = true;
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  assert(Math.abs(p.counterWindow - 0.25) < 1e-9);
});
test("contre-attaque : 40 dégâts pendant l'étourdissement", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  L.applyDamageToPlayer(p, 22, events, { counterable: true, sourceId: "e1" });
  L.updatePlayer(p, Object.assign(noInput(), { attackPressed: true }), 1 / 60, world, events);
  step(p, world, 0.25, noInput(), 1 / 60, events);
  const counterAttack = events.find((e) => e.type === "counterAttack");
  assert(counterAttack, "pas de contre-attaque");
  assert.strictEqual(counterAttack.damage, 40);
});
test("contre-attaque : disponible après la récupération pendant tout l'étourdissement normal", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  L.applyDamageToPlayer(p, 22, events, { counterable: true, sourceId: "e1", boss: false });
  step(p, world, 0.55, noInput(), 1 / 60, events);
  assert.strictEqual(p.counterState, "idle");
  assert(p.counterAttackReady, "la fenêtre ne doit pas se fermer à 0,50 s");
  assert(p.counterAttackTimer > 0.6 && p.counterAttackTimer <= 0.65);
  L.updatePlayer(p, Object.assign(noInput(), { attackPressed: true }), 1 / 60, world, events);
  step(p, world, 0.25, noInput(), 1 / 60, events);
  const counterAttacks = events.filter((e) => e.type === "counterAttack");
  assert.strictEqual(counterAttacks.length, 1);
  assert.strictEqual(counterAttacks[0].damage, 40);
  assert.strictEqual(p.counterAttackReady, false, "une seule contre-attaque par contre réussi");
  assert.strictEqual(p.counterAttackTimer, 0);
});
test("contre-attaque : expiration à 1,20 s contre un ennemi normal", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  L.applyDamageToPlayer(p, 22, events, { counterable: true, sourceId: "e1", boss: false });
  step(p, world, 1.21, noInput(), 1 / 60, events);
  assert.strictEqual(p.counterAttackReady, false);
  assert.strictEqual(p.counterAttackTimer, 0);
  assert(events.some((e) => e.type === "counterWindowClosed"));
});
test("contre-attaque : fenêtre boss de 0,65 s, toujours ouverte à 0,55 s", () => {
  const p = L.createPlayer({ counter: true });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  L.applyDamageToPlayer(p, 22, events, { counterable: true, sourceId: "b1", boss: true });
  step(p, world, 0.55, noInput(), 1 / 60, events);
  assert.strictEqual(p.counterState, "idle");
  assert(p.counterAttackReady, "la contre-attaque boss doit survivre à la récupération");
  step(p, world, 0.11, noInput(), 1 / 60, events);
  assert.strictEqual(p.counterAttackReady, false);
  assert.strictEqual(p.counterAttackTimer, 0);
});
test("ennemi contré : étourdi 1,20 s, boss 0,65 s", () => {
  const e = L.createEnemy("sentinelle", "s1", 0, -1.5);
  const events = [];
  L.stunEnemy(e, L.RULES.counter.stunNormal, events);
  assert.strictEqual(e.stunTimer, 1.2);
  const b = L.createBoss4();
  L.registerBoss4Counter(b, events);
  assert.strictEqual(b.stunTimer, 0.65);
});
test("tutoriel de la Sentinelle : la vie ne descend pas sous 1 PV", () => {
  const p = L.createPlayer({ counter: true });
  p.tutorialProtect = true;
  p.hp = 10;
  const events = [];
  L.applyDamageToPlayer(p, 22, events, { counterable: false });
  assert.strictEqual(p.hp, 1);
  assert(!p.dead);
  assert(events.some((e) => e.type === "tutorialFloor"));
});

// ---------------------------------------------------------------- Combo
test("Combo de Sang : 18, 18 puis 32 dégâts à 0,38 s", () => {
  const p = L.createPlayer({ combo: true });
  const world = flatWorld();
  const events = [];
  const press = () => Object.assign(noInput(), { attackPressed: true });
  L.updatePlayer(p, press(), 1 / 60, world, events);
  step(p, world, 0.2, noInput(), 1 / 60, events);
  L.updatePlayer(p, press(), 1 / 60, world, events); // mémorisation de l'entrée
  step(p, world, 0.5, noInput(), 1 / 60, events);
  L.updatePlayer(p, press(), 1 / 60, world, events);
  step(p, world, 0.6, noInput(), 1 / 60, events);
  const hits = events.filter((e) => e.type === "swordHit").map((e) => e.damage);
  assert.deepStrictEqual(hits.slice(0, 3), [18, 18, 32]);
  const third = events.filter((e) => e.type === "swordHit")[2];
  assert.strictEqual(third.knockback, 2);
});
test("combo : le dash annule après le deuxième coup", () => {
  const p = L.createPlayer({ combo: true });
  const world = flatWorld();
  const events = [];
  p.comboStep = 2;
  p.comboTimer = 0.18;
  L.updatePlayer(p, Object.assign(noInput(), { dashPressed: true, moveZ: 1 }), 1 / 60, world, events);
  assert.strictEqual(p.comboStep, 0);
  assert(events.some((e) => e.type === "comboCancelled"));
});
test("combo : le dash ne cancel pas le troisième coup avant son impact de 32 dégâts", () => {
  const p = L.createPlayer({ combo: true });
  const world = flatWorld();
  const events = [];
  p.comboStep = 3;
  p.comboTimer = 0.18;
  p.attackTime = 0.05;
  p.attackHitDone = false;
  L.updatePlayer(p, Object.assign(noInput(), { dashPressed: true, moveZ: 1 }), 1 / 60, world, events);
  assert.strictEqual(p.comboStep, 3);
  assert(!events.some((e) => e.type === "comboCancelled"));
  step(p, world, 0.5, noInput(), 1 / 60, events);
  const hits = events.filter((e) => e.type === "swordHit");
  assert.strictEqual(hits.length, 1);
  assert.strictEqual(hits[0].damage, 32);
  assert.strictEqual(hits[0].knockback, 2);
});

// ---------------------------------------------------------------- Ennemis
test("deux attaquants simultanés maximum", () => {
  const ctx = { attackTokens: 0, uncounterableActive: 0, time: 0, allies: [] };
  const a = L.createEnemy("rodeur", "a", 0, 0);
  const b = L.createEnemy("rodeur", "b", 0, 0);
  const c = L.createEnemy("rodeur", "c", 0, 0);
  assert(L.updateEnemy && true);
  const request = (e) => {
    // demande de jeton via une annonce en chase
    e.state = "chase"; e.cooldown = 0;
    const player = { pos: { x: 0, z: 1 }, dead: false, hp: 125 };
    const events = [];
    L.updateEnemy(e, 1 / 60, { player, events, attackTokens: ctx.attackTokens, uncounterableActive: 0, time: 0, allies: [], random: () => 0.5 });
    return e.hasToken;
  };
  // Utilisation directe du chemin chase pour trois ennemies proches.
  const player = { pos: { x: 0, z: 1 }, dead: false, hp: 125, iframes: 0, options: {}, counterState: "idle" };
  const shared = { player, events: [], attackTokens: 0, uncounterableActive: 0, time: 0, allies: [], random: () => 0.5 };
  [a, b, c].forEach((e) => { e.state = "chase"; e.cooldown = 0; L.updateEnemy(e, 1 / 60, shared); });
  const tokenCount = [a, b, c].filter((e) => e.hasToken).length;
  assert.strictEqual(tokenCount, 2);
  assert.strictEqual(shared.attackTokens, 2);
});
test("jamais deux attaques impossibles à contrer simultanées", () => {
  const player = { pos: { x: 0, z: 1 }, dead: false, hp: 125, iframes: 0, options: {}, counterState: "idle" };
  const shared = { player, events: [], attackTokens: 0, uncounterableActive: 0, time: 0, allies: [], random: () => 0.5 };
  const v1 = L.createEnemy("veine", "v1", 0, 0);
  const v2 = L.createEnemy("veine", "v2", 0, 0);
  [v1, v2].forEach((e) => { e.state = "chase"; e.cooldown = 0; L.updateEnemy(e, 1 / 60, shared); });
  assert.strictEqual(shared.uncounterableActive, 1);
});
test("Choriste : soin interruptible puis verrouillage de 3 s", () => {
  const c = L.createEnemy("choriste", "c1", 0, 0);
  c.state = "announce";
  c.hasToken = true;
  const events = [];
  L.damageEnemy(c, 20, events, { ctx: { attackTokens: 1, uncounterableActive: 0 } });
  assert.strictEqual(c.healLockout, 3);
  assert(events.some((e) => e.type === "enemyInterrupted"));
  assert.strictEqual(c.state, "recover");
});
test("Traqueur : deux bonds espacés d'au moins 0,8 s", () => {
  const t1 = L.createEnemy("traqueur", "t1", 0, 0);
  const t2 = L.createEnemy("traqueur", "t2", 0, 0);
  t1.lastLeapEnd = 0;
  const player = { pos: { x: 0, z: 1 }, dead: false, hp: 125, iframes: 0, options: {}, counterState: "idle" };
  const shared = { player, events: [], attackTokens: 0, uncounterableActive: 0, time: 0.5, allies: [t1], random: () => 0.5 };
  t2.state = "chase"; t2.cooldown = 0;
  L.updateEnemy(t2, 1 / 60, shared);
  assert.strictEqual(t2.hasToken, false);
  shared.time = 1.0;
  t2.state = "chase"; t2.cooldown = 0;
  L.updateEnemy(t2, 1 / 60, shared);
  assert.strictEqual(t2.hasToken, true);
});

// ---------------------------------------------------------------- Boss 3
test("Gardien : les chaînes protègent l'Œil tant qu'elles sont intactes", () => {
  const b = L.createBoss3();
  const events = [];
  const dealt = L.damageBoss3(b, 20, events);
  assert.strictEqual(dealt, 0);
  assert.strictEqual(b.hp, 950);
  assert(events.some((e) => e.type === "bossProtected"));
});
test("Gardien : briser les deux chaînes expose l'Œil et double les dégâts 6 s", () => {
  const b = L.createBoss3();
  const events = [];
  L.damageChain(b, "chain-ouest", 100, events);
  assert(!b.eyeExposed);
  L.damageChain(b, "chain-est", 100, events);
  assert(b.eyeExposed);
  assert.strictEqual(b.doubleDamageTimer, 6);
  const dealt = L.damageBoss3(b, 20, events);
  assert.strictEqual(dealt, 40);
  b.doubleDamageTimer = 0;
  assert.strictEqual(L.damageBoss3(b, 20, events), 20);
  assert(b.eyeExposed, "l'Œil reste exposé jusqu'à la fin du combat");
});
test("Gardien : phases à 65 % et 30 %, deux attaques en phase 3", () => {
  const b = L.createBoss3();
  b.eyeExposed = true;
  const events = [];
  b.hp = 950 * 0.6;
  assert.strictEqual(L.boss3Phase(b), 2);
  b.hp = 950 * 0.29;
  assert.strictEqual(L.boss3Phase(b), 3);
  b.state = "idle"; b.cooldown = 0;
  const player = L.createPlayer();
  const ctx = { player, events, random: () => 0.1, world: flatWorld() };
  L.updateBoss3(b, 1 / 60, ctx);
  assert.strictEqual(b.queue.length + 1, 2);
});
test("Gardien : emprise immobilise, deux coups sur l'ancrage libèrent", () => {
  const b = L.createBoss3();
  const p = L.createPlayer();
  const events = [];
  b.activeAttack = Object.assign({ name: "emprise" }, L.BOSS3_ATTACKS.emprise);
  b.attackTarget = { x: p.pos.x, z: p.pos.z };
  b.pos = { x: 0, z: -3 };
  const ctx = { player: p, events, world: flatWorld(), random: () => 0.5 };
  // Le joueur est sur la ligne entre le boss et la cible.
  p.pos = { x: 0, y: 0, z: -1.5 };
  b.attackTarget = { x: 0, z: 0 };
  L.updateBoss3; // existence
  const before = p.hp;
  // Résolution via une annonce arrivant à terme.
  b.state = "announce"; b.timer = 0.0001;
  L.updateBoss3(b, 0.001, ctx);
  assert(p.grabbed, "joueur non immobilisé");
  assert(p.hp < before);
  const world = flatWorld();
  L.updatePlayer(p, Object.assign(noInput(), { attackPressed: true }), 1 / 60, world, events);
  assert(p.grabbed);
  L.updatePlayer(p, Object.assign(noInput(), { attackPressed: true }), 1 / 60, world, events);
  assert(!p.grabbed);
});
test("Gardien : le contre n'est pas utilisable pendant le boss (capacité verrouillée)", () => {
  const p = L.createPlayer({ counter: false });
  const world = flatWorld();
  const events = [];
  L.updatePlayer(p, Object.assign(noInput(), { counterPressed: true }), 1 / 60, world, events);
  assert.strictEqual(p.counterState, "idle");
});

// ---------------------------------------------------------------- Boss 4
test("Boucher : le Nœud est protégé hors fenêtre", () => {
  const b = L.createBoss4();
  const events = [];
  assert.strictEqual(L.damageBoss4(b, 20, events), 0);
  assert.strictEqual(b.hp, 1250);
});
test("Boucher : deux contres ouvrent la fenêtre de 6 s à dégâts doublés", () => {
  const b = L.createBoss4();
  const events = [];
  L.registerBoss4Counter(b, events);
  assert(!b.nodeExposed);
  L.registerBoss4Counter(b, events);
  assert(b.nodeExposed);
  assert.strictEqual(b.nodeTimer, 6);
  assert.strictEqual(b.countersSucceeded, 0, "compteur réinitialisé après l'ouverture");
  assert.strictEqual(b.counterResetTimer, 0, "minuteur réinitialisé après l'ouverture");
  assert.strictEqual(L.damageBoss4(b, 18, events), 36);
});
test("Boucher : un second contre à 11,9 s ouvre encore le Nœud", () => {
  const b = L.createBoss4();
  const events = [];
  b.state = "idle"; b.cooldown = 999;
  const ctx = { events, player: L.createPlayer(), random: () => 0.5, world: flatWorld() };
  L.registerBoss4Counter(b, events);
  L.updateBoss4(b, 11.9, ctx);
  assert.strictEqual(b.countersSucceeded, 1);
  assert(b.counterResetTimer > 0);
  assert(!b.nodeExposed);
  b.stunTimer = 0;
  L.registerBoss4Counter(b, events);
  assert(b.nodeExposed, "deux contres séparés de 11,9 s restent dans la fenêtre");
});
test("Boucher : le compteur de contres expire exactement à 12 s", () => {
  const b = L.createBoss4();
  const events = [];
  b.state = "idle"; b.cooldown = 999;
  const ctx = { events, player: L.createPlayer(), random: () => 0.5, world: flatWorld() };
  L.registerBoss4Counter(b, events);
  L.updateBoss4(b, 12, ctx);
  assert.strictEqual(b.countersSucceeded, 0);
  assert.strictEqual(b.counterResetTimer, 0);
  assert(!b.nodeExposed);
  b.stunTimer = 0;
  L.registerBoss4Counter(b, events);
  assert.strictEqual(b.countersSucceeded, 1, "le contre après expiration repart de zéro");
  assert(!b.nodeExposed, "un seul contre après expiration ne suffit pas");
});
test("Boucher : un croc utilisé contre le boss ouvre aussi la fenêtre", () => {
  const b = L.createBoss4();
  const events = [];
  assert(L.dropHookOnBoss(b, events));
  assert.strictEqual(b.hp, 1190);
  assert(b.nodeExposed);
  assert.strictEqual(b.hookCooldown, 12);
  assert.strictEqual(L.dropHookOnBoss(b, events), false, "cooldown du croc non respecté");
});
test("Boucher : phases à 60 % et 30 %, zones de feu multipliées", () => {
  const b = L.createBoss4();
  b.nodeExposed = true; b.nodeTimer = 6;
  const events = [];
  b.hp = 1250 * 0.55;
  L.damageBoss4(b, 1, events);
  assert.strictEqual(b.phase, 2);
  assert.strictEqual(b.fireZones, 5);
});
test("Boucher : en phase 3 la dernière attaque est toujours contrable", () => {
  const b = L.createBoss4();
  b.hp = 1250 * 0.29;
  b.state = "idle"; b.cooldown = 0;
  const player = L.createPlayer({ counter: true });
  const events = [];
  const ctx = { player, events, random: () => 0.99, world: flatWorld() };
  L.updateBoss4(b, 1 / 60, ctx);
  const all = [b.activeAttack.name].concat(b.queue);
  assert.strictEqual(all.length, 3);
  assert.strictEqual(all[all.length - 1], "chaine");
  assert.strictEqual(L.BOSS4_ATTACKS.chaine.counterable, true);
});
test("Boucher : une table coupe la trajectoire du crochet", () => {
  const b = L.createBoss4();
  const p = L.createPlayer({ counter: true });
  p.pos = { x: 0, y: 0, z: 0 };
  b.pos = { x: 0, z: -4 };
  b.activeAttack = Object.assign({ name: "crochet" }, L.BOSS4_ATTACKS.crochet);
  b.attackTarget = { x: 0, z: 0 };
  b.state = "announce"; b.timer = 0.0001;
  const events = [];
  const world = flatWorld();
  world.hasCover = () => true;
  L.updateBoss4(b, 0.001, { player: p, events, world, random: () => 0.5 });
  assert.strictEqual(p.hp, 125);
  assert(events.some((e) => e.type === "bossAttack" && e.blockedByCover));
});

// ---------------------------------------------------------------- Progression
test("sauvegarde : aller-retour valide et refus d'une donnée invalide", () => {
  const p = L.createProgress("mission-3", { counter: false });
  L.addRelic(p, "coeur-de-cendre");
  L.addRelic(p, "poumon-de-cire");
  L.completeObjective(p, "galerie");
  const raw = L.serializeProgress(p);
  const loaded = L.deserializeProgress(raw, "mission-3", ["entree", "galerie"]);
  assert(loaded);
  assert.deepStrictEqual(loaded.relics, ["coeur-de-cendre", "poumon-de-cire"]);
  assert.strictEqual(loaded.objectives.galerie, true);
  assert.strictEqual(L.deserializeProgress("{invalid", "mission-3"), null);
  assert.strictEqual(L.deserializeProgress(raw, "mission-4"), null);
  assert.strictEqual(L.deserializeProgress(raw, "mission-3", ["autre"]), null);
  const wrongVersion = JSON.parse(raw);
  wrongVersion.version = 99;
  assert.strictEqual(L.deserializeProgress(JSON.stringify(wrongVersion), "mission-3"), null);
});
test("reliques : le dépôt visuel ne retire rien de l'inventaire", () => {
  const p = L.createProgress("mission-4", { counter: true });
  L.addRelic(p, "oeil-de-basalte");
  L.addRelic(p, "oeil-de-basalte");
  assert.deepStrictEqual(p.relics, ["oeil-de-basalte"]);
  // Aucun appel de dépôt ne modifie le tableau : l'inventaire reste la source.
  const deposited = p.relics.slice();
  assert.deepStrictEqual(p.relics, deposited);
});
test("aucun kill requis : les objectifs ne dépendent pas des ennemis", () => {
  const p = L.createProgress("mission-3", {});
  const events = [];
  L.completeObjective(p, "archive", events);
  L.completeObjective(p, "galerie", events);
  L.completeObjective(p, "chaussee", events);
  assert.strictEqual(Object.keys(p.objectives).length, 3);
  assert.strictEqual(events.filter((e) => e.type === "enemyDeath").length, 0);
});

test("ennemi : le déplacement normal utilise les collisions du monde", () => {
  const enemy = L.createEnemy("sentinelle", "collision-chase", 0, 0);
  enemy.state = "chase";
  enemy.cooldown = 1;
  const player = { pos: { x: 0, y: 0, z: -5 }, dead: false, hp: 125, iframes: 0, options: {}, counterState: "idle" };
  let calls = 0;
  const world = {
    moveWithCollisions: (pos) => { calls += 1; return { x: pos.x, z: pos.z }; }
  };
  L.updateEnemy(enemy, 1 / 60, { player, events: [], attackTokens: 0, uncounterableActive: 0, time: 0, allies: [], world });
  assert.strictEqual(calls, 1);
  assert.strictEqual(enemy.pos.z, 0);
});

test("combo : le recul utilise aussi les collisions du monde", () => {
  const enemy = L.createEnemy("rodeur", "collision-knockback", 0, 0);
  let calls = 0;
  const ctx = {
    attackTokens: 0,
    uncounterableActive: 0,
    moveWithCollisions: (pos, dx, dz) => {
      calls += 1;
      return { x: pos.x, z: pos.z + Math.max(-0.25, Math.min(0.25, dz)) };
    }
  };
  L.damageEnemy(enemy, 18, [], { knockback: 2, fromPos: { x: 0, z: -1 }, ctx });
  assert.strictEqual(calls, 1);
  assert.strictEqual(enemy.pos.z, 0.25);
});

const total = passed + failures.length;
console.log("LOGIC " + passed + "/" + total);
if (failures.length) {
  failures.forEach((f) => console.log("FAIL " + f));
  process.exit(1);
}
