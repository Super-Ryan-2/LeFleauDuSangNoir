"use strict";

try {
  GalliaUI.boot(Mission3Content);
} catch (error) {
  const fatal = document.getElementById("fatal");
  if (fatal) {
    fatal.classList.remove("hidden");
    fatal.textContent = "Initialisation impossible : " + error.message;
  }
  throw error;
}
