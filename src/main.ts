import { audio } from './audio';
import { newGame, tick, type GameState } from './game';
import { Renderer } from './render';
import { mountUi } from './ui';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const canvas = document.createElement('canvas');
let state: GameState | null = null;
let last = performance.now();
let uiAcc = 0;

const renderer = new Renderer(canvas);
const ui = mountUi(app, canvas, (s) => {
  state = s;
});

const loop = (now: number): void => {
  const realDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state !== null) {
    tick(state, realDt, realDt);
    renderer.draw(state);
    uiAcc += realDt;
    if (uiAcc > 0.12) {
      uiAcc = 0;
      ui.refresh(state);
    }
  }
  requestAnimationFrame(loop);
};

canvas.addEventListener('pointerdown', (e) => {
  audio.start();
  if (state === null || state.over || state.vote !== null) return;
  const [x, y] = renderer.toLogical(e.clientX, e.clientY);
  let bestLb: number | null = null;
  let bestLbD = 9;
  state.lobbyists.forEach((lb, i) => {
    const d = Math.hypot(lb.x - x, lb.y - y);
    if (d < bestLbD) {
      bestLbD = d;
      bestLb = i;
    }
  });
  if (bestLb !== null) {
    state.selLobbyist = bestLb;
    state.selected = null;
    state.selRival = null;
    ui.refresh(state);
    return;
  }
  let bestRl: number | null = null;
  let bestRlD = 7;
  state.rivalLobbyists.forEach((rl, i) => {
    const d = Math.hypot(rl.x - x, rl.y - y);
    if (d < bestRlD) {
      bestRlD = d;
      bestRl = i;
    }
  });
  if (bestRl !== null) {
    state.selRival = bestRl;
    state.selected = null;
    state.selLobbyist = null;
    ui.refresh(state);
    return;
  }
  let best: number | null = null;
  let bestD = 10;
  for (const n of state.npcs) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = n.id;
    }
  }
  if (best !== null) {
    state.selected = best;
    state.selLobbyist = null;
    state.selRival = null;
  }
  ui.refresh(state);
});

ui.pick((faction) => {
  state = newGame(faction);
  audio.start();
  audio.setMode('menu');
  ui.refresh(state);
});

requestAnimationFrame(loop);