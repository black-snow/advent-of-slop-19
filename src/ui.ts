import { audio } from './audio';
import { FACTIONS, PUBLIC } from './data';
import { lobby } from './gag';
import {
  COST, digDirt, exclusive, hire, hireCost, installMarionette, marCost, mash, pour, publish, queue, recall, trapRival, type GameState,
} from './game';

const el = <T extends HTMLElement>(tag: string, cls = ''): T => {
  const n = document.createElement(tag) as T;
  if (cls) n.className = cls;
  return n;
};

export interface Ui {
  refresh(st: GameState): void;
  pick(onFaction: (f: number) => void): void;
}

export function mountUi(root: HTMLElement, canvas: HTMLCanvasElement, onState: (s: GameState) => void): Ui {
  root.innerHTML = '';
  const style = el('style');
  style.textContent = CSS;
  root.append(style);

  const wrap = el('div', 'wrap');
  root.append(wrap);

  const top = el('div', 'top');
  const title = el('h1');
  title.innerHTML = lobby('Lobbyism Simulator: EU Parliament');
  const legend = el('div', 'legend');
  legend.textContent = 'Influence race: the bars are points; the first faction to 100 wins. Meters rise and fall with your moves.';
  const hud = el('div', 'hud');
  top.append(title, legend, hud);
  wrap.append(top);

  const main = el('div', 'main');
  const left = el('div', 'left');
  const mid = el('div', 'mid');
  mid.append(canvas);
  const right = el('div', 'right');
  const toolsBox = el('div', 'tools');
  let exclBtn: HTMLButtonElement | null = null;
  const lawsBox = el('div', 'laws');
  const lh = el('h3');
  lh.textContent = 'Laws on the table';
  right.append(toolsBox, lh, lawsBox);
  main.append(left, mid, right);
  wrap.append(main);

  const logBox = el('div', 'log');
  wrap.append(logBox);
  const toast = el('div', 'toast hidden');
  wrap.append(toast);
  let toastAt = 0;
  let toastMsg = '';

  const overlay = el('div', 'overlay hidden');
  root.append(overlay);

  const nameOf = (i: number): string => (i === PUBLIC ? 'The Public' : FACTIONS[i]?.name ?? '?');
  const colorOf = (i: number): string => (i === PUBLIC ? '#7fd08a' : FACTIONS[i]?.color ?? '#888');

  let s: GameState | null = null;
  let sigLeft = '';
  let sigTools = '';
  let sigLaws = '';
  let sigLog = '';
  let sigVote = '';
  let sigOver = '';

  // Persistent HUD pieces (no buttons here are rebuilt per frame).
  const hudMoney = el('span', 'money');
  const hudRaces = el('div', 'races');
  const hudMeters = el('div', 'meters');
  const speeds = el('div', 'speeds');
  hud.append(hudMoney, hudRaces, hudMeters, speeds);
  for (const sp of [0, 1, 2, 5]) {
    const b = el('button');
    b.textContent = sp === 0 ? '⏸' : `${sp}x`;
    b.onclick = () => {
      if (s !== null) s.speed = sp;
      refresh();
    };
    speeds.append(b);
  }
  const snd = el('button');
  snd.textContent = audio.enabled ? '🔊' : '🔇';
  snd.onclick = () => {
    audio.toggle();
    snd.textContent = audio.enabled ? '🔊' : '🔇';
  };
  speeds.append(snd);

  const btn = (label: string, fn: () => void, disabled = false): HTMLButtonElement => {
    const b = el<HTMLButtonElement>('button', 'act');
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = () => {
      audio.blip('click');
      fn();
      refresh();
    };
    return b;
  };

  const buildPicker = (onFaction: (f: number) => void): void => {
    overlay.innerHTML = '';
    const box = el('div', 'picker');
    const h = el('h2');
    h.innerHTML = lobby('Choose your industry');
    box.append(h);
    const grid = el('div', 'grid');
    for (const f of FACTIONS) {
      const b = el('button', 'card');
      b.style.borderColor = f.color;
      b.innerHTML = `<b style="color:${f.color}">${f.name}</b><span>${f.exclusive.name}: ${f.exclusive.desc}</span>`;
      b.onclick = () => onFaction(f.id);
      grid.append(b);
    }
    box.append(grid);
    overlay.append(box);
  };

  const pick = (onFaction: (f: number) => void): void => {
    overlay.classList.remove('hidden');
    overlay.innerHTML = '';
    const splash = el('div', 'splash');
    const img = el<HTMLImageElement>('img');
    img.src = `${import.meta.env.BASE_URL}cover.jpg`;
    img.alt = 'Lobbyism Simulator cover';
    const panel = el('div', 'splashpanel');
    const h = el('h1');
    h.innerHTML = lobby('Lobbyism Simulator');
    const sub = el('p');
    sub.textContent = 'EU Parliament. Your industry. Their problem.';
    const b = el('button', 'mash');
    b.textContent = 'Enter the Parliament';
    b.onclick = () => buildPicker(onFaction);
    panel.append(h, sub, b);
    splash.append(img, panel);
    overlay.append(splash);
  };

  // Vote overlay built once per law; only its numbers update afterwards.
  let vFill: HTMLElement | null = null;
  let vLabel: HTMLElement | null = null;
  let vTime: HTMLElement | null = null;
  const buildVote = (): void => {
    if (s === null || s.vote === null) return;
    overlay.classList.remove('hidden');
    overlay.innerHTML = '';
    const box = el('div', 'vote');
    const h = el('h2');
    h.textContent = `VOTE: ${s.vote.law.title}`;
    box.append(h);
    const meter = el('div', 'vmeter');
    vFill = el('i');
    vLabel = el('b');
    meter.append(vFill, vLabel);
    box.append(meter);
    vTime = el('p');
    box.append(vTime);
    const row = el('div', 'mashrow');
    for (let i = 0; i < 3; i++) {
      const b = el('button', 'mash');
      b.textContent = s.vote.law.slogan;
      b.onclick = () => {
        audio.blip('mash');
        mash(s!);
        refresh();
      };
      row.append(b);
    }
    box.append(row);
    const pourRow = el('div', 'pourrow');
    for (const amt of [10, 25, 50]) {
      const b = el('button');
      b.textContent = `Pour €${amt}`;
      b.onclick = () => {
        audio.blip('coin');
        pour(s!, amt);
        refresh();
      };
      pourRow.append(b);
    }
    box.append(pourRow);
    overlay.append(box);
  };

  const refresh = (st?: GameState): void => {
    if (st !== undefined) s = st;
    if (s === null) return;
    onState(s);

    hudMoney.textContent = `€${Math.floor(s.money)} (+${2 + s.lobbyists.length}/min)`;
    let races = '';
    for (let i = 0; i < s.points.length; i++) {
      if (i === PUBLIC) continue;
      races += `<div class="race"><i style="width:${Math.min(100, (s.points[i]! / s.threshold) * 100)}%;background:${colorOf(i)}"></i><em>${nameOf(i)}</em></div>`;
    }
    hudRaces.innerHTML = races;
    const idle = s.lobbyists.filter((l) => l.job === null).length;
    hudMeters.innerHTML = `<span>🌡 warming ${Math.round(s.warming)}/100</span><span> expendables ${Math.round(s.expendables)}/100</span><span> network ${Math.round(s.network)}/100</span><span> 🪑 ${s.marionettes.reduce((a, b) => a + b, 0)}/${s.seats}</span><span> 👔 idle ${idle}/${s.lobbyists.length}</span>`;

    const npc = s.selected !== null ? s.npcs.find((n) => n.id === s!.selected) : undefined;
    const lbSel = s.selLobbyist;
    const lb = lbSel !== null ? s.lobbyists[lbSel] : undefined;
    const rlSel = s.selRival;
    const rl = rlSel !== null ? s.rivalLobbyists[rlSel] : undefined;
    const nextLeft =
      rl !== undefined
        ? `rv${rlSel}|${rl.job === null ? 'idle' : rl.job.npc}`
        : lb !== undefined
          ? `lb${lbSel}|${lb.job === null ? 'idle' : `${lb.job.npc}:${lb.job.action}`}`
          : npc === undefined
            ? 'none'
            : `${npc.id}|${npc.favour}|${npc.dirt}`;
    if (nextLeft !== sigLeft) {
      sigLeft = nextLeft;
      left.innerHTML = '';
      if (rl !== undefined) {
        const h = el('h3');
        h.textContent = `${FACTIONS[rl.faction]?.name} lobbyist`;
        left.append(h);
        const job = el('p');
        const target = rl.job !== null ? s.npcs.find((n) => n.id === rl.job?.npc) : undefined;
        job.textContent = rl.job === null ? 'Idle.' : `Courting ${target?.name ?? '?'}.`;
        left.append(job);
        const box = el('div', 'acts');
        box.append(btn('Trap in conversation', () => { void trapRival(s!); }, rl.job === null));
        left.append(box);
      } else if (lb !== undefined) {
        const h = el('h3');
        h.textContent = `Lobbyist ${(lbSel ?? 0) + 1}`;
        left.append(h);
        const job = el('p');
        const target = lb.job !== null ? s.npcs.find((n) => n.id === lb.job?.npc) : undefined;
        job.textContent = lb.job === null ? 'Idle.' : `Courting ${target?.name ?? '?'} (${lb.job.action}).`;
        left.append(job);
        const box = el('div', 'acts');
        box.append(btn('Recall', () => { void recall(s!); }, lb.job === null));
        left.append(box);
      } else if (npc === undefined) {
        const p = el('p', 'hint');
        p.textContent = 'Click a politician, clerk, or your lobbyist.';
        left.append(p);
      } else {
        const h = el('h3');
        h.textContent = `${npc.name} (${npc.role}, ${npc.committee})`;
        left.append(h);
        const fav = el('p');
        fav.textContent = `favour ${npc.favour}${npc.dirt ? ' · has dirt' : ''} · likes ${npc.likes.join(', ')}`;
        left.append(fav);
        const box = el('div', 'acts');
        box.append(btn('Hand draft (free)', () => { void queue(s!, 'draft'); }));
        box.append(btn(`Bribe €${COST.bribe}`, () => { void queue(s!, 'bribe'); }));
        box.append(btn(`Invite to dinner €${COST.dinner}`, () => { void queue(s!, 'dinner'); }));
        box.append(btn(`Party €${COST.party}`, () => { void queue(s!, 'party'); }));
        box.append(btn('Chat (free)', () => { void queue(s!, 'chat'); }));
        box.append(btn('Pressure (dirt)', () => { void queue(s!, 'pressure'); }, !npc.dirt));
        box.append(btn(`Golden toilet €${COST.toilet}`, () => { void queue(s!, 'toilet'); }));
        if (npc.role === 'Clerk') box.append(btn('Delay rival (3 favour)', () => { void queue(s!, 'agenda'); }, npc.favour < 3));
        left.append(box);
      }
    }

    const nextTools = `${hireCost(s)}|${marCost(s)}`;
    if (nextTools !== sigTools) {
      sigTools = nextTools;
      toolsBox.innerHTML = '';
      exclBtn = null;
      toolsBox.append(btn(`Hire lobbyist €${hireCost(s)}`, () => { void hire(s!); }));
      exclBtn = btn(FACTIONS[s.faction]!.exclusive.name, () => { void exclusive(s!); }, s.cooldowns[s.faction]! > 0);
      toolsBox.append(exclBtn);
      toolsBox.append(btn(`Install marionette €${marCost(s)}`, () => { void installMarionette(s!); }));
      toolsBox.append(btn(`Dig dirt €${COST.dig}`, () => { void digDirt(s!); }));
      toolsBox.append(btn(`Publish article €${COST.article}`, () => { void publish(s!); }));
    }
    if (exclBtn !== null) {
      const cd = s.cooldowns[s.faction]!;
      exclBtn.disabled = cd > 0;
      exclBtn.textContent = cd > 0 ? `${FACTIONS[s.faction]!.exclusive.name} (${Math.ceil(cd)}s)` : FACTIONS[s.faction]!.exclusive.name;
    }
    if (s.log[0] !== undefined && s.log[0] !== toastMsg) {
      toastMsg = s.log[0];
      toast.textContent = toastMsg;
      toast.classList.remove('hidden');
      toastAt = performance.now();
    } else if (!toast.classList.contains('hidden') && performance.now() - toastAt > 4000) {
      toast.classList.add('hidden');
    }

    const nextLaws = s.laws.map((l) => `${l.id}:${Math.floor(l.support)}:${Math.ceil(l.deadline)}`).join(',');
    if (nextLaws !== sigLaws) {
      sigLaws = nextLaws;
      lawsBox.innerHTML = '';
      for (const l of s.laws) {
        const d = el('div', 'law');
        d.style.borderColor = colorOf(l.sponsor);
        d.innerHTML = `<b>${l.title}</b><span>${nameOf(l.sponsor)} · ${l.committee} · ${Math.max(0, Math.ceil(l.deadline))}m · support ${Math.floor(l.support)}/${l.required}</span>`;
        lawsBox.append(d);
      }
    }

    const nextLog = s.log.slice(0, 6).join('\n');
    if (nextLog !== sigLog) {
      sigLog = nextLog;
      logBox.innerHTML = '';
      for (const line of s.log.slice(0, 6)) {
        const d = el('div', 'line');
        d.textContent = line;
        logBox.append(d);
      }
    }

    if (s.over) {
      if (sigOver !== 'over') {
        if (s.winner === s.faction) audio.win();
        else audio.lose();
        sigOver = 'over';
        overlay.classList.remove('hidden');
        overlay.innerHTML = '';
        const box = el('div', 'vote');
        const h = el('h2');
        h.textContent = s.winner === s.faction ? 'You win. The committee thanks you.' : `${nameOf(s.winner ?? 0)} wins. Your industry weeps.`;
        box.append(h);
        const p = el('p');
        p.textContent = `influence ${Math.floor(s.points[s.faction] ?? 0)}/100 · warming ${Math.round(s.warming)}/100 · expendables ${Math.round(s.expendables)}/100`;
        box.append(p);
        const b = el('button', 'mash');
        b.textContent = 'Play again';
        b.onclick = () => location.reload();
        box.append(b);
        overlay.append(box);
      }
      return;
    }
    if (s.vote !== null) {
      audio.setMode('vote');
      const vsig = `${s.vote.law.id}`;
      if (vsig !== sigVote) {
        sigVote = vsig;
        buildVote();
      }
      if (vFill !== null && vLabel !== null && vTime !== null) {
        const total = Math.max(1, s.vote.yes + s.vote.no);
        (vFill as HTMLElement).style.width = `${(s.vote.yes / total) * 100}%`;
        vLabel.textContent = `${s.vote.law.sponsor === s.faction ? 'YES' : 'NO'} ${Math.floor(s.vote.yes)} vs ${Math.floor(s.vote.no)}`;
        vTime.textContent = `${Math.ceil(s.vote.timeLeft)}s — ${s.vote.law.sponsor === s.faction ? 'push it over!' : 'block it!'}`;
      }
    } else {
      audio.setMode('menu');
      sigVote = '';
      overlay.classList.add('hidden');
    }
  };

  return { refresh, pick };
}

const CSS = `
:root{color-scheme:dark}
body{margin:0;background:#0d0f16;color:#e8e8f0;font-family:monospace}
.wrap{max-width:1100px;margin:0 auto;padding:8px}
.top{display:flex;flex-direction:column;gap:4px}
h1{font-size:16px;margin:4px 0}
h1 s{color:#888}
.hud{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.money{color:#7fd08a;font-weight:bold}
.races{display:flex;gap:4px;flex-wrap:wrap}
.race{position:relative;width:90px;height:12px;background:#222;border:1px solid #444}
.race i{position:absolute;inset:0 auto 0 0}
.race em{position:absolute;left:2px;top:0;font-size:9px;font-style:normal;color:#fff}
.meters{display:flex;gap:8px;font-size:11px}
.speeds{display:flex;gap:2px}
.speeds button{background:#222;color:#eee;border:1px solid #444;cursor:pointer}
.main{display:flex;gap:8px;margin-top:8px}
.left,.right{width:200px;flex:none}
.mid{flex:1}
canvas{display:block;background:#14161f;border:1px solid #333}
.acts,.tools{display:flex;flex-direction:column;gap:4px}
.act{background:#2a2f42;color:#eee;border:1px solid #444;padding:4px;cursor:pointer;text-align:left;font-size:11px}
.act:disabled{opacity:.4;cursor:default}
.law{border-left:3px solid;margin:4px 0;padding:2px 4px;font-size:11px}
.law span{display:block;color:#9aa0b4}
.log{margin-top:8px;font-size:11px;color:#c9c9d4}
.line{border-bottom:1px dotted #333;padding:2px 0}
.hint{color:#888}
.toast{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;background:#2a2f42;border:1px solid #777;padding:6px 10px;font-size:12px;z-index:9;max-width:80%}
.toast.hidden{display:none}
.legend{font-size:10px;color:#888}
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;z-index:10}
.overlay.hidden{display:none}
.picker,.vote{background:#171a26;border:1px solid #444;padding:16px;max-width:700px}
.splash{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden}
.splash img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.splashpanel{position:relative;background:rgba(13,15,22,.88);padding:24px 32px;text-align:center;max-width:520px}
.splashpanel p{color:#9aa0b4;margin:8px 0 16px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.card{background:#101320;color:#eee;border:2px solid;padding:8px;cursor:pointer;text-align:left}
.card span{display:block;font-size:10px;color:#9aa0b4;margin-top:4px}
.vmeter{position:relative;height:22px;background:#333;margin:8px 0}
.vmeter i{position:absolute;inset:0 auto 0 0;background:#4aa06a}
.vmeter b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px}
.mashrow,.pourrow{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.mash{background:#c0504a;color:#fff;border:0;padding:8px;cursor:pointer;font-weight:bold}
.pourrow button{background:#2a2f42;color:#eee;border:1px solid #444;padding:6px;cursor:pointer}
`;