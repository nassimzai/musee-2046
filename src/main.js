import Phaser from "phaser";
import "./styles.css";
import { MuseumScene } from "./game/MuseumScene.js";
import { attachScene, interact } from "./router.js";
import { getState } from "./state.js";
import { initKonami } from "./fx/konami.js";
import { isModalOpen } from "./ui/dom.js";
import { announceRoom, initHud, showPrompt } from "./ui/hud.js";
import { openWelcome } from "./ui/welcome.js";

const scene = new MuseumScene({
  isBusy: isModalOpen,
  onNearby: showPrompt,
  onInteract: interact,
  onEnterRoom: announceRoom,
});
attachScene(scene);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#0b1620",
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
  physics: { default: "arcade", arcade: { debug: false } },
  scene: [scene],
});

initHud();
initKonami();
document.getElementById("game").focus();
if (!getState().welcomed) openWelcome();
