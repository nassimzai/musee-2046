import { getState } from "../state.js";

/**
 * Bruitages synthétisés avec la Web Audio API (aucun fichier audio).
 * Coupés par défaut : le visiteur les active avec le bouton « Son ».
 */
let audio = null;

const SOUNDS = {
  coin: [[880, 0.06], [1320, 0.08]],
  flip: [[520, 0.05], [700, 0.05]],
  win: [[660, 0.08], [880, 0.08], [1100, 0.12]],
  lose: [[330, 0.12], [247, 0.18]],
  jackpot: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.09], [784, 0.09], [1047, 0.3]],
};

export function play(name) {
  if (!getState().sound || !SOUNDS[name]) return;
  audio ??= new AudioContext();
  let t = audio.currentTime;
  for (const [frequency, duration] of SOUNDS[name]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "square";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration);
    t += duration;
  }
}
