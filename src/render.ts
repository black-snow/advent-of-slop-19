import { FACTIONS } from './data';
import { ROOMS, type GameState } from './game';

const W = 480;
const H = 270;

const COMMITTEE_COLOR: Record<string, string> = { ECON: '#4a8ac0', TRAN: '#4aa06a', ENVI: '#9aa03a', DEFE: '#c0504a' };
const committeeColor = (c: string): string => COMMITTEE_COLOR[c] ?? '#888';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private scale: number;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (ctx === null) throw new Error('no 2d context');
    this.ctx = ctx;
    this.scale = 2;
    canvas.width = W * this.scale;
    canvas.height = H * this.scale;
    canvas.style.width = '100%';
    canvas.style.aspectRatio = `${W} / ${H}`;
    canvas.style.imageRendering = 'pixelated';
  }

  toLogical(clientX: number, clientY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * W, ((clientY - r.top) / r.height) * H];
  }

  draw(s: GameState): void {
    const c = this.ctx;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#14161f';
    c.fillRect(0, 0, W, H);

    for (const r of ROOMS) {
      c.fillStyle = r.color;
      c.fillRect(r.x, r.y, r.w, r.h);
      c.strokeStyle = '#000';
      c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      c.fillStyle = '#9aa0b4';
      c.font = '8px monospace';
      c.fillText(r.label, r.x + 4, r.y + 10);
    }

    const skins = ['#f0d0b0', '#d9a878', '#a87850'];
    for (const n of s.npcs) {
      const isSel = s.selected === n.id;
      c.fillStyle = `hsl(${n.hue}, 55%, 62%)`;
      c.fillRect(n.x - 3, n.y - 3, 6, 8);
      c.fillStyle = skins[n.hue % 3 | 0] ?? '#f0d0b0';
      c.fillRect(n.x - 2, n.y - 7, 4, 4);
      // Role marker in committee colour: tie for MEPs, cap for clerks.
      c.fillStyle = committeeColor(n.committee);
      if (n.role === 'MEP') c.fillRect(n.x - 1, n.y - 2, 2, 4);
      else c.fillRect(n.x - 2, n.y - 8, 4, 2);
      if (n.dirt) {
        c.fillStyle = '#e0b040';
        c.fillRect(n.x - 1, n.y - 11, 2, 2);
      }
      if (isSel) {
        c.strokeStyle = '#fff';
        c.strokeRect(n.x - 4.5, n.y - 8.5, 9, 12);
      }
    }

    const col = FACTIONS[s.faction]?.color ?? '#ff0';
    s.lobbyists.forEach((lb, i) => {
      c.fillStyle = col;
      c.fillRect(lb.x - 3, lb.y - 3, 6, 8);
      c.fillStyle = '#fff';
      c.fillRect(lb.x - 2, lb.y - 7, 4, 4);
      c.fillStyle = '#000';
      c.font = '7px monospace';
      c.fillText(String(i + 1), lb.x - 2, lb.y + 9);
      if (s.selLobbyist === i) {
        c.strokeStyle = '#fff';
        c.strokeRect(lb.x - 4.5, lb.y - 8.5, 9, 12);
      }
      if (lb.job !== null) {
        const t = s.npcs.find((n) => n.id === lb.job?.npc);
        if (t !== undefined) {
          c.strokeStyle = col;
          c.beginPath();
          c.moveTo(lb.x, lb.y);
          c.lineTo(t.x, t.y);
          c.stroke();
        }
      }
    });

    for (const rl of s.rivalLobbyists) {
      const col = FACTIONS[rl.faction]?.color ?? '#888';
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(rl.x, rl.y - 4);
      c.lineTo(rl.x + 4, rl.y);
      c.lineTo(rl.x, rl.y + 4);
      c.lineTo(rl.x - 4, rl.y);
      c.closePath();
      c.fill();
      if (rl.job !== null) {
        const t = s.npcs.find((n) => n.id === rl.job?.npc);
        if (t !== undefined) {
          c.strokeStyle = col;
          c.beginPath();
          c.moveTo(rl.x, rl.y);
          c.lineTo(t.x, t.y);
          c.stroke();
        }
      }
    }
  }
}