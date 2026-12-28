(function startMission4(root) {
  "use strict";

  function showBootError(error) {
    const document = root.document;
    if (!document) return;
    const screen = document.getElementById("boot-screen");
    const status = document.getElementById("boot-status");
    const output = document.getElementById("boot-error");
    if (screen) screen.hidden = false;
    if (status) status.textContent = "La mission n’a pas pu démarrer.";
    if (output) {
      output.hidden = false;
      output.textContent = error && error.message ? error.message : String(error);
    }
  }

  function start() {
    try {
      if (!root.Mission4Application || typeof root.Mission4Application.boot !== "function") {
        throw new Error("Le contrôleur de la mission 4 n’a pas été chargé.");
      }
      root.Mission4Application.boot();
    } catch (error) {
      showBootError(error);
      if (root.console && typeof root.console.error === "function") root.console.error("Mission 4 : échec du démarrage", error);
    }
  }

  if (!root.document) {
    showBootError(new Error("Document navigateur absent."));
    return;
  }
  if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})(typeof globalThis !== "undefined" ? globalThis : this);
