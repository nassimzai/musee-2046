import Phaser from "phaser";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/700.css";
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "./styles.css";
import { MuseumScene } from "./game/MuseumScene.js";
import { attachScene, interact } from "./router.js";
import { initKonami } from "./fx/konami.js";
import { isModalOpen } from "./ui/dom.js";
import { announceRoom, initHud, showPrompt } from "./ui/hud.js";
import { initTitle, isTitleActive } from "./ui/title.js";
import { isViewerOpen } from "./ui/viewer.js";
import { initMinimap, isBigmapOpen, updatePlayerOnMap } from "./ui/minimap.js";

const scene = new MuseumScene({
  isBusy: () => isModalOpen() || isTitleActive() || isViewerOpen() || isBigmapOpen(),
  onMove: updatePlayerOnMap,
  onNearby: showPrompt,
  onInteract: interact,
  onEnterRoom: announceRoom,
});
attachScene(scene);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#07050c",
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
  physics: { default: "arcade", arcade: { debug: false } },
  scene: [scene],
});

initHud();
initMinimap();
initKonami();
initTitle(scene);
