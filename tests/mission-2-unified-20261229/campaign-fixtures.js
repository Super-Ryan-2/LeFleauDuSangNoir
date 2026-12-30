"use strict";

const CONTENT = require("../../mission-2-40min/js/mission-2-content.js");
const CORE = require("../../mission-2-40min/js/mission-2-core.js");

function expectOk(result, label) {
  if (!result || result.ok !== true) throw new Error(`${label}: ${JSON.stringify(result)}`);
  return result;
}

function validCampaign() {
  return {
    version: 2,
    mission1Complete: true,
    riteDone: true,
    dashUnlocked: true,
    waxKey: true,
    maxHp: CONTENT.entry.maxHp,
    recoveredRelics: ["coeur-de-cendre"],
    completedRites: ["sang"],
    monasteryGateOpen: false
  };
}

function newCampaign() {
  return CORE.createCampaignHandoff(validCampaign());
}

function fullProgress() {
  const state = newCampaign();
  expectOk(CORE.setDoor(state, "monasteryGate", true), "porte");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "avertissement");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "présentation");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "checkpoint scriptorium");
  expectOk(CORE.readLore(state, "royalBook"), "livre royal");
  expectOk(CORE.readLore(state, "originalBook"), "livre original");
  expectOk(CORE.completeDialogue(state, "elianor-archives"), "dialogue archives");
  expectOk(CORE.setStoryFlags(state, ["catacombsCrossed", "catacombsExitOpen"]), "catacombes");
  expectOk(CORE.setCheckpoint(state, "catacombs-exit", { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 }), "checkpoint tour");
  expectOk(CORE.setStoryFlag(state, "westTowerCrossed"), "tour ouest");
  expectOk(CORE.setCheckpoint(state, "bell-tower-base", { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 }), "checkpoint clocher");
  expectOk(CORE.completeDialogue(state, "elianor-bell-door"), "briefing");
  expectOk(CORE.setStoryFlag(state, "bossIntroSeen"), "introduction boss");
  expectOk(CORE.setCheckpoint(state, "arena-door", { zone: "arena", x: 0, y: 12, z: 10, yaw: 0 }), "checkpoint arène");
  return state;
}

function bellTowerProgress() {
  const state = newCampaign();
  expectOk(CORE.setDoor(state, "monasteryGate", true), "porte");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "avertissement");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "présentation");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "checkpoint scriptorium");
  expectOk(CORE.readLore(state, "royalBook"), "livre royal");
  expectOk(CORE.readLore(state, "originalBook"), "livre original");
  expectOk(CORE.completeDialogue(state, "elianor-archives"), "dialogue archives");
  expectOk(CORE.setStoryFlags(state, ["catacombsCrossed", "catacombsExitOpen"]), "catacombes");
  expectOk(CORE.setCheckpoint(state, "catacombs-exit", { zone: "westTower", x: 0, y: 0, z: 8, yaw: 0 }), "checkpoint tour");
  expectOk(CORE.setStoryFlag(state, "westTowerCrossed"), "tour ouest");
  expectOk(CORE.setCheckpoint(state, "bell-tower-base", { zone: "bellTower", x: 0, y: 12, z: 8, yaw: 0 }), "checkpoint clocher");
  return state;
}

function bossDefeatedProgress() {
  const state = fullProgress();
  expectOk(CORE.setStoryFlag(state, "bossDefeated"), "boss vaincu");
  return state;
}

function scriptoriumProgress() {
  const state = newCampaign();
  expectOk(CORE.setDoor(state, "monasteryGate", true), "porte");
  expectOk(CORE.setStoryFlag(state, "entranceCrossed"), "entrée");
  expectOk(CORE.completeDialogue(state, "bells-warning"), "avertissement");
  expectOk(CORE.completeDialogue(state, "elianor-intro"), "présentation");
  expectOk(CORE.setCheckpoint(state, "scriptorium", { zone: "scriptorium", x: 0, y: 0, z: 7, yaw: 0 }), "checkpoint scriptorium");
  return state;
}

function riteReadyProgress() {
  const state = fullProgress();
  expectOk(CORE.setStoryFlag(state, "bossDefeated"), "boss vaincu");
  expectOk(CORE.recoverRelic(state, "poumon-de-cire"), "poumon");
  expectOk(CORE.activateChapelReliquary(state), "reliquaire");
  expectOk(CORE.completeSouffleRite(state), "rite");
  expectOk(CORE.setCheckpoint(state, "after-rite", { zone: "chapel", x: 0, y: 0, z: -5.2, yaw: 0 }), "checkpoint rite");
  return state;
}

function rewardedProgress() {
  const state = riteReadyProgress();
  expectOk(CORE.unlockMission2Reward(state), "récompense");
  expectOk(CORE.setCheckpoint(state, "after-reward", { zone: "exitGallery", x: 0, y: 0, z: 0.35, yaw: 0 }), "checkpoint récompense");
  return state;
}

function runtimeSave(hp = CONTENT.entry.maxHp, flasks = CONTENT.entry.flasks) {
  return { version: 1, hp, maxHp: CONTENT.entry.maxHp, flasks };
}

function saveText(state, runtime = runtimeSave()) {
  return CORE.serializeSession(state, runtime);
}

function initialStorage(state, runtime = runtimeSave()) {
  return { [CONTENT.storageKeys.progression]: saveText(state, runtime) };
}

module.exports = {
  CONTENT,
  CORE,
  validCampaign,
  newCampaign,
  fullProgress,
  bellTowerProgress,
  bossDefeatedProgress,
  scriptoriumProgress,
  riteReadyProgress,
  rewardedProgress,
  runtimeSave,
  saveText,
  initialStorage
};
