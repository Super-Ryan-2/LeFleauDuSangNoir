"use strict";

module.exports = [
  {
    name: "audio-m2-instancie-pendant-m1",
    expectedTest: "Relais M1 réel",
    transforms: {
      "mission-2-40min/js/mission-2-campaign.js": [[
        "      if (!isMission2()) return false;\n      return ensureRuntime().ensureAudio();",
        "      if (false) return false;\n      return ensureRuntime().ensureAudio();"
      ]]
    }
  },
  {
    name: "double-degat-m2-dans-le-menu",
    expectedTest: "Attaques menu",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "        playerHealth = Number.isFinite(event.hp) ? event.hp : Math.max(0, playerHealth - event.damage);",
        "        playerHealth = (Number.isFinite(event.hp) ? event.hp : playerHealth) - event.damage;"
      ]]
    }
  },
  {
    name: "retour-aux-choix-supprime",
    expectedTest: "Choix Elianor",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "    if (returnToChoices && isMission2Active() && mode === \"playing\") setDialogue(returnToChoices);",
        "    if (false) setDialogue(returnToChoices);"
      ]]
    }
  },
  {
    name: "analogique-ignore",
    expectedTest: "Analogique diagonal",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "!controlActive, analog, devSpeedMultiplier);",
        "!controlActive, null, devSpeedMultiplier);"
      ]]
    }
  },
  {
    name: "multiplicateur-dev-ignore",
    expectedTest: "Analogique diagonal",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "!controlActive, analog, devSpeedMultiplier);",
        "!controlActive, analog);"
      ]]
    }
  },
  {
    name: "pas-audio-duplique",
    expectedTest: "Audio M2",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "    if (!isMission2Active() && traveled > 0.0001 && !dialogue) {",
        "    if (traveled > 0.0001 && !dialogue) {"
      ]]
    }
  },
  {
    name: "epee-audio-dupliquee",
    expectedTest: "Audio M2",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "        if (!isMission2Active()) audio.playSword();",
        "        audio.playSword();"
      ]]
    }
  },
  {
    name: "checkpoint-clef-supprime",
    expectedTest: "Relais M1 réel",
    transforms: {
      "mission-1-30min/js/mission-1-system.js": [[
        "      setCheckpoint(\"clef-cire\", \"chapel\", { x: -190.5, z: -8 }, 0);\n      emit(\"waxKey\", { id: target.id });",
        "      emit(\"waxKey\", { id: target.id });"
      ]]
    }
  },
  {
    name: "lettre-absente-recomptee-dans-le-hud",
    expectedTest: "Objectifs facultatifs",
    transforms: {
      "mission-2-40min/js/mission-2-runtime.js": [[
        "      const optionalFlags = [\"secretFound\", \"eastGalleryShortcut\"];",
        "      const optionalFlags = [\"secretFound\", \"eastGalleryShortcut\", \"eastGalleryLetterRead\"];"
      ]]
    }
  },
  {
    name: "redemarrage-apres-continuer-casse",
    expectedTest: "Continuer puis redémarrer",
    transforms: {
      "mission-2-40min/js/mission-2-campaign.js": [[
        "      const handoff = handoffForRestart(isMission2());",
        "      const handoff = currentMission1Handoff();"
      ]]
    }
  },
  {
    name: "f3-zero-pv-ne-declenche-pas-la-mort",
    expectedTest: "F3 zéro PV en mission 2",
    transforms: {
      "mission-1-30min/js/menu-prologue-init.js": [[
        "    if (playerHealth <= 0 && mode === \"playing\") {",
        "    if (false) {"
      ]]
    }
  }
];
