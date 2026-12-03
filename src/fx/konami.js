import { ECONOMY } from "../data/museum.js";
import { addJetons, getState, update } from "../state.js";
import { toast } from "../ui/dom.js";
import { celebrate } from "./jackpot.js";

/** Easter egg : ↑ ↑ ↓ ↓ ← → ← → B A déclenche un « 777 » (une seule fois par visiteur). */
const SEQUENCE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "KeyB", "KeyA"];

export function initKonami() {
  let position = 0;
  window.addEventListener("keydown", (event) => {
    position = event.code === SEQUENCE[position] ? position + 1 : event.code === SEQUENCE[0] ? 1 : 0;
    if (position < SEQUENCE.length) return;
    position = 0;
    if (getState().konami) {
      toast("Fortuna sourit : le 777 ne tombe qu'une fois.");
      return;
    }
    update((s) => (s.konami = true));
    addJetons(ECONOMY.konami);
    celebrate("7 7 7", `Code secret trouvé : +${ECONOMY.konami} jetons de mémoire`);
  });
}
