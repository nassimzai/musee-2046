import { closeModal } from "./ui/dom.js";
import { openBluffTable } from "./ui/bluff.js";
import { openExhibit } from "./ui/exhibit.js";
import { openWelcome } from "./ui/welcome.js";
import { openWheel } from "./ui/wheel.js";

/**
 * Point de passage unique entre le monde (carte) et l'interface (fenêtres HTML).
 * La carte comme le plan appellent interact() : les deux chemins mènent au même contenu.
 */
let scene = null;

export function attachScene(museumScene) {
  scene = museumScene;
}

export function interact(item) {
  switch (item.kind) {
    case "exhibit": return openExhibit(item);
    case "bluff": return openBluffTable();
    case "wheel": return openWheel();
    case "fortuna": return openWelcome();
    default: return undefined;
  }
}

/** Ferme la fenêtre et place le visiteur devant l'objet sur la carte. */
export function goTo(item) {
  closeModal();
  scene?.teleportTo(item);
}
