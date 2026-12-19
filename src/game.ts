import { COMMITTEES, EVENTS, FACTIONS, LAWS, MASH, NPC_NAMES, PUBLIC, SUCCESS_SLOGANS, type Committee, type LawTemplate } from './data';

const ALLACTS = ['bribe', 'party', 'pressure', 'toilet', 'chat'];

export interface Room {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

// Logical canvas is 480x270, scaled up by the renderer.
export const ROOMS: Room[] = [
  { id: 'lobby', label: 'Lobby', x: 8, y: 8, w: 120, h: 56, color: '#3a3f52' },
  { id: 'bar', label: 'Bar', x: 8, y: 72, w: 120, h: 56, color: '#4a3f52' },
  { id: 'garden', label: 'Garden', x: 8, y: 136, w: 120, h: 126, color: '#2f4a3a' },
  { id: 'chamber', label: 'Chamber', x: 136, y: 8, w: 200, h: 120, color: '#3f3a52' },
  { id: 'ECON', label: 'ECON', x: 344, y: 8, w: 128, h: 56, color: '#3a4a52' },
  { id: 'TRAN', label: 'TRAN', x: 344, y: 72, w: 128, h: 56, color: '#3a524a' },
  { id: 'ENVI', label: 'ENVI', x: 344, y: 136, w: 128, h: 60, color: '#4a523a' },
  { id: 'DEFE', label: 'DEFE', x: 344, y: 204, w: 128, h: 58, color: '#523a3a' },
];

export const roomOf = (id: string): Room => ROOMS.find((r) => r.id === id) ?? ROOMS[0]!;
const anchor = (id: string): [number, number] => {
  const r = roomOf(id);
  return [r.x + r.w / 2, r.y + r.h / 2];
};
// A NPC's personal spot inside its current room, so they spread out instead of stacking.
const spotFor = (n: { target: string; nx: number; ny: number }): [number, number] => {
  const r = roomOf(n.target);
  return [r.x + r.w / 2 + n.nx * (r.w / 2 - 8), r.y + r.h / 2 + n.ny * (r.h / 2 - 8)];
};

export interface Npc {
  id: number;
  name: string;
  role: 'MEP' | 'Clerk';
  committee: Committee;
  x: number;
  y: number;
  target: string;
  favour: number;
  dirt: boolean;
  forLaw: number | null;
  nx: number;
  ny: number;
  hue: number;
  likes: string[];
}

export interface RivalLobbyist {
  faction: number;
  x: number;
  y: number;
  job: { npc: number } | null;
  cd: number;
}

export interface Law {
  id: number;
  title: string;
  committee: Committee;
  sponsor: number;
  support: number;
  required: number;
  deadline: number;
  publicInterest: boolean;
  slogan: string;
}

export interface Lobbyist {
  x: number;
  y: number;
  job: { npc: number; action: string } | null;
}

export interface Vote {
  law: Law;
  yes: number;
  no: number;
  timeLeft: number;
}

export interface GameState {
  time: number;
  speed: number;
  faction: number;
  money: number;
  points: number[];
  seats: number;
  marionettes: number[];
  npcs: Npc[];
  laws: Law[];
  lobbyists: Lobbyist[];
  warming: number;
  expendables: number;
  network: number;
  log: string[];
  selected: number | null;
  selLobbyist: number | null;
  selRival: number | null;
  rivalLobbyists: RivalLobbyist[];
  vote: Vote | null;
  lawTimer: number;
  eventTimer: number;
  cooldowns: number[];
  nextId: number;
  over: boolean;
  winner: number | null;
  threshold: number;
}

export const COST = {
  bribe: 10,
  dinner: 20,
  party: 40,
  toilet: 60,
  dig: 15,
  article: 25,
  hire: 50,
  marionette: 80,
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]!;

// Costs climb with what you already own, so buying your way to the top stalls.
export const hireCost = (s: GameState): number => Math.round(COST.hire * Math.pow(1.6, s.lobbyists.length - 1));
export const marCost = (s: GameState): number => Math.round(COST.marionette * Math.pow(1.5, s.marionettes[s.faction] ?? 0));

export function newGame(faction: number): GameState {
  const npcs: Npc[] = [];
  let id = 1;
  for (const name of NPC_NAMES) {
    const role = npcs.filter((n) => n.role === 'MEP').length < 14 ? 'MEP' : 'Clerk';
    const committee = pick(COMMITTEES);
    const [ax, ay] = anchor(role === 'Clerk' ? committee : pick(['chamber', committee]));
    const nx = Math.random() * 2 - 1;
    const ny = Math.random() * 2 - 1;
    npcs.push({
      id: id++,
      name,
      role,
      committee,
      x: ax + nx * 20,
      y: ay + ny * 12,
      target: role === 'Clerk' ? committee : 'chamber',
      favour: 0,
      dirt: false,
      forLaw: null,
      nx,
      ny,
      hue: (id * 137.5) % 360,
      likes: [ALLACTS[Math.floor(Math.random() * ALLACTS.length)]!, ALLACTS[Math.floor(Math.random() * ALLACTS.length)]!].filter((v, i, a) => a.indexOf(v) === i),
    });
  }
  const s: GameState = {
    time: 0,
    speed: 1,
    faction,
    money: 100,
    points: [0, 0, 0, 0, 0, 0, 0],
    seats: 20,
    marionettes: [0, 0, 0, 0, 0, 0, 0],
    npcs,
    laws: [],
    lobbyists: [{ x: 40, y: 30, job: null }],
    warming: 20,
    expendables: 20,
    network: 10,
    log: [],
    selected: null,
    selLobbyist: null,
    selRival: null,
    rivalLobbyists: FACTIONS.filter((f) => f.id !== faction)
      .slice(0, 3)
      .map((f) => ({ faction: f.id, x: 40, y: 40, job: null, cd: 10 })),
    vote: null,
    lawTimer: 5,
    eventTimer: 40,
    cooldowns: [0, 0, 0, 0, 0, 0],
    nextId: 100,
    over: false,
    winner: null,
    threshold: 100,
  };
  for (let i = 0; i < 3; i++) spawnLaw(s, i === 0 ? faction : pick([0, 1, 2, 3, 4, 5]));
  return s;
}

function spawnLaw(s: GameState, sponsor: number): void {
  const t: LawTemplate = pick(LAWS);
  const law: Law = {
    id: s.nextId++,
    title: t.title,
    committee: t.committee,
    sponsor,
    support: sponsor === s.faction ? 0 : 2,
    required: 4,
    deadline: 60 + Math.random() * 40,
    publicInterest: t.publicInterest === true,
    slogan: t.slogan,
  };
  s.laws.push(law);
}

export function log(s: GameState, msg: string): void {
  s.log.unshift(msg);
  if (s.log.length > 40) s.log.pop();
}

const npcById = (s: GameState, id: number): Npc | undefined => s.npcs.find((n) => n.id === id);

// Player-initiated action on the selected NPC. Returns a message for the log.
export function act(s: GameState, action: string, npcId: number): string {
  const npc = npcById(s, npcId);
  if (npc === undefined) return 'Nobody there.';
  const law = s.laws.find((l) => l.sponsor === s.faction && l.committee === npc.committee && !s.laws.some((x) => x.id === npc.forLaw));
  const pay = (c: number): boolean => {
    if (s.money < c) {
      log(s, 'Not enough euros.');
      return false;
    }
    s.money -= c;
    return true;
  };
  const liked = npc.likes.includes(action);
  if (action === 'draft') {
    if (npc.role !== 'MEP') return 'Clerks do not vote on drafts.';
    if (law === undefined) return 'No draft of yours is in their committee.';
    if (npc.favour < 3) return `${npc.name} suggests talking about your ideas over dinner.`;
    npc.forLaw = law.id;
    law.support += 1;
    return `${npc.name} tables your draft. +support.`;
  }
  if (action === 'bribe') {
    if (!pay(COST.bribe)) return '';
    npc.favour += liked ? 2 : 1;
    if (law !== undefined && npc.forLaw === law.id) law.support += 1;
    return `Bribe delivered to ${npc.name}. Envelope empty, conscience untouched.`;
  }
  if (action === 'dinner') {
    if (!pay(COST.dinner)) return '';
    npc.favour += liked ? 3 : 2;
    return `Invited ${npc.name} to dinner. They talked about the weather and the budget.`;
  }
  if (action === 'pressure') {
    if (!npc.dirt) return 'No dirt on them yet.';
    npc.dirt = false;
    if (law !== undefined) law.support += 3;
    npc.favour += 3;
    return `Dirt deployed on ${npc.name}. They suddenly see your side.`;
  }
  if (action === 'toilet') {
    if (!pay(COST.toilet)) return '';
    npc.favour += liked ? 7 : 5;
    return `Golden toilet installed for ${npc.name}. Pure luxury.`;
  }
  if (action === 'chat') {
    npc.favour += liked ? 2 : 1;
    return `A long chat with ${npc.name} about nothing in particular.`;
  }
  if (action === 'party') {
    if (!pay(COST.party)) return '';
    for (const o of s.npcs) if (o.target === npc.target || o.committee === npc.committee) o.favour += o.likes.includes('party') ? 2 : 1;
    return `A party in the ${npc.target} room. Hot dogs and champagne.`;
  }
  if (action === 'agenda') {
    if (npc.role !== 'Clerk') return 'Only clerks move the agenda.';
    if (npc.favour < 3) return `${npc.name} needs more favours.`;
    npc.favour -= 3;
    const rival = s.laws.find((l) => l.sponsor !== s.faction && l.sponsor !== PUBLIC);
    if (rival !== undefined) rival.deadline += 40;
    return `Clerk ${npc.name} loses the agenda. A rival law is delayed.`;
  }
  return 'Nothing.';
}

// Tell an idle lobbyist to court the selected NPC with an action.
export function queueTo(s: GameState, action: string, npcId: number): string {
  const lb = s.lobbyists.find((l) => l.job === null);
  if (lb === undefined) return 'All lobbyists are busy.';
  lb.job = { npc: npcId, action };
  const npc = npcById(s, npcId);
  return `Lobbyist sent to ${npc?.name ?? 'someone'}.`;
}

export function queue(s: GameState, action: string): string {
  if (s.selected === null) return 'Select someone first.';
  return queueTo(s, action, s.selected);
}

export function trapRival(s: GameState): string {
  if (s.selRival === null) return 'No rival selected.';
  const rl = s.rivalLobbyists[s.selRival];
  if (rl === undefined || rl.job === null) return 'They are not working anyone.';
  const msg = queueTo(s, 'chat', rl.job.npc);
  if (msg.startsWith('Lobbyist')) {
    rl.job = null;
    rl.cd = 40;
    s.points[s.faction]! += 2;
    return `Trapped a ${FACTIONS[rl.faction]?.name} lobbyist in conversation. +2.`;
  }
  return msg;
}

// Send the selected lobbyist home.
export function recall(s: GameState): string {
  if (s.selLobbyist === null) return 'No lobbyist selected.';
  const lb = s.lobbyists[s.selLobbyist];
  if (lb === undefined || lb.job === null) return 'Already idle.';
  lb.job = null;
  return `Lobbyist ${s.selLobbyist + 1} recalled.`;
}

export function digDirt(s: GameState): string {
  if (s.money < COST.dig) return 'Not enough euros.';
  s.money -= COST.dig;
  const npc = pick(s.npcs);
  npc.dirt = true;
  return `Dirt dug up on ${npc.name}. Someone was "too close" to someone.`;
}

export function publish(s: GameState): string {
  if (s.money < COST.article) return 'Not enough euros.';
  const npc = s.selected !== null ? npcById(s, s.selected) : undefined;
  if (npc === undefined) return 'Select a target.';
  s.money -= COST.article;
  npc.dirt = true;
  return `Yellow-press piece runs: ${npc.name}, exposed. The algorithm approves.`;
}

export function hire(s: GameState): string {
  const cost = hireCost(s);
  if (s.money < cost) return 'Not enough euros.';
  s.money -= cost;
  s.lobbyists.push({ x: 40, y: 30, job: null });
  return 'New lobbyist hired. They already own better shoes.';
}

function applyExclusive(s: GameState, f: number): string {
  s.cooldowns[f] = FACTIONS[f]!.exclusive.cooldown;
  if (f === 0) {
    for (const n of s.npcs) n.favour += 1;
    return 'A fleet of cars is gifted. Everyone now drives the future.';
  }
  if (f === 1) {
    s.expendables += 10;
    s.points[f]! += 10;
    return 'Borders "strengthened". Contracts signed, boats redirected.';
  }
  if (f === 2) {
    s.points[f]! += 12;
    s.warming += 5;
    return 'Gas prices cranked. Big money, almost no repercussions.';
  }
  if (f === 3) {
    for (let i = 0; i < s.points.length; i++) if (i !== f) s.points[i]! -= 4;
    return 'The mine is blocked. Everyone else loses out.';
  }
  if (f === 4) {
    s.network += 8;
    s.points[f]! += 8;
    return 'The algorithm shifts. Opinion, adjusted.';
  }
  s.points[f]! += 10;
  return 'Masks at incredible prices. Vaccines "redirected".';
}

export function exclusive(s: GameState): string {
  if (s.cooldowns[s.faction]! > 0) return 'Signature move on cooldown.';
  const msg = applyExclusive(s, s.faction);
  log(s, msg);
  return msg;
}

export function installMarionette(s: GameState): string {
  const free = s.seats - s.marionettes.reduce((a, b) => a + b, 0);
  if (free <= 0) return 'No free seats. Push a "more seats" law.';
  const cost = marCost(s);
  if (s.money < cost) return 'Not enough euros.';
  s.money -= cost;
  s.marionettes[s.faction]! += 1;
  return 'A political marionette installed. They vote exactly as told.';
}

function resolveVote(s: GameState): void {
  const v = s.vote;
  if (v === null) return;
  const pass = v.yes > v.no;
  const law = v.law;
  s.laws = s.laws.filter((l) => l.id !== law.id);
  s.vote = null;
  if (pass) {
    if (law.sponsor === s.faction) {
      s.points[s.faction]! += 10;
      s.money += 8;
      s.warming += 2;
      log(s, `PASSED: ${law.title}. ${pick(SUCCESS_SLOGANS)}`);
    } else if (law.sponsor === PUBLIC) {
      s.points[s.faction]! -= 8;
      s.warming -= 5;
      log(s, `PASSED: ${law.title}. The people win this one. ${law.slogan}`);
    } else {
      s.points[law.sponsor]! += 8;
      log(s, `PASSED (rival): ${law.title}.`);
    }
  } else {
    log(s, `BLOCKED: ${law.title}. ${law.slogan}`);
  }
  checkWin(s);
}

function checkWin(s: GameState): void {
  for (let i = 0; i < s.points.length; i++) {
    if (s.points[i]! >= s.threshold) {
      s.over = true;
      s.winner = i;
    }
  }
}

export function tick(s: GameState, dt: number, realDt: number): void {
  if (s.over) return;
  if (s.vote !== null) {
    const v = s.vote;
    v.timeLeft -= realDt;
    // Sponsor AI pushes yes; non-player votes get AI opposition for public laws.
    if (v.law.sponsor !== s.faction) v.yes += realDt * 1.2;
    if (v.law.sponsor === PUBLIC) v.no += realDt * 0.6;
    if (v.timeLeft <= 0) resolveVote(s);
    return;
  }
  const g = dt * s.speed;
  s.time += g;
  for (let i = 0; i < s.cooldowns.length; i++) s.cooldowns[i] = Math.max(0, s.cooldowns[i]! - g);

  // Passive income from lobbyists and rivals.
  s.points[s.faction]! += s.lobbyists.length * 0.05 * g;
  s.money += (2 + s.lobbyists.length) * g;
  for (let i = 0; i < FACTIONS.length; i++) if (i !== s.faction) s.points[i]! += 0.1 * g;

  // Lobbyists walk to their assignment and act on arrival.
  for (const lb of s.lobbyists) {
    if (lb.job === null) continue;
    const npc = npcById(s, lb.job.npc);
    if (npc === undefined) {
      lb.job = null;
      continue;
    }
    const dx = npc.x - lb.x;
    const dy = npc.y - lb.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) {
      const msg = act(s, lb.job.action, lb.job.npc);
      if (msg) log(s, msg);
      lb.job = null;
    } else {
      lb.x += (dx / d) * 40 * g;
      lb.y += (dy / d) * 40 * g;
    }
  }

  // NPCs wander to personal spots.
  for (const n of s.npcs) {
    const [ax, ay] = spotFor(n);
    const dx = ax - n.x;
    const dy = ay - n.y;
    const d = Math.hypot(dx, dy);
    if (d > 3) {
      n.x += (dx / d) * 12 * g;
      n.y += (dy / d) * 12 * g;
    } else if (Math.random() < 0.002 * g) {
      n.target = pick(ROOMS).id;
    }
  }
  // Keep a minimum gap so figures never share a tile.
  for (let i = 0; i < s.npcs.length; i++) {
    for (let j = i + 1; j < s.npcs.length; j++) {
      const a = s.npcs[i]!;
      const b = s.npcs[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 8) {
        const push = ((8 - d) / 2 / d) * 1;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
  }

  // Rival lobbyists court NPCs and get trapped by yours.
  for (const rl of s.rivalLobbyists) {
    rl.cd = Math.max(0, rl.cd - g);
    if (rl.job === null) {
      if (rl.cd <= 0) rl.job = { npc: pick(s.npcs).id };
    } else {
      const t = npcById(s, rl.job.npc);
      if (t === undefined) rl.job = null;
      else {
        const dx = t.x - rl.x;
        const dy = t.y - rl.y;
        const d = Math.hypot(dx, dy);
        if (d < 3) {
          const law = s.laws.find((l) => l.sponsor === rl.faction && l.committee === t.committee);
          if (law !== undefined) law.support += 1;
          t.favour += 1;
          rl.job = null;
          rl.cd = 20 + Math.random() * 20;
        } else {
          rl.x += (dx / d) * 30 * g;
          rl.y += (dy / d) * 30 * g;
        }
      }
      if (rl.job !== null && s.lobbyists.some((l) => l.job !== null && l.job.npc === rl.job?.npc)) {
        rl.job = null;
        rl.cd = 40;
        s.points[s.faction]! += 2;
        log(s, `Trapped a ${FACTIONS[rl.faction]?.name} lobbyist in conversation. +2.`);
      }
    }
  }

  // Rival factions use their signature moves on cooldown.
  for (const f of FACTIONS) {
    if (f.id === s.faction) continue;
    if (s.cooldowns[f.id]! <= 0 && Math.random() < 0.002 * g) log(s, applyExclusive(s, f.id));
  }

  // Laws: deadlines and rival/public support growth.
  for (const l of s.laws) {
    l.deadline -= g;
    if (l.sponsor !== s.faction) l.support += 0.05 * g;
  }
  const due = s.laws.find((l) => l.deadline <= 0);
  if (due !== undefined) {
    s.vote = { law: due, yes: due.support, no: 1, timeLeft: 8 };
    return;
  }

  s.lawTimer -= g;
  if (s.lawTimer <= 0) {
    s.lawTimer = Math.max(15, 30 - s.time / 10);
    spawnLaw(s, Math.random() < 0.5 ? s.faction : pick([0, 1, 2, 3, 4, 5]));
  }

  s.eventTimer -= g;
  if (s.eventTimer <= 0) {
    s.eventTimer = 60 + Math.random() * 40;
    const e = pick(EVENTS);
    s.warming += e.warming ?? 0;
    s.expendables += e.expendables ?? 0;
    s.money += e.faction === s.faction ? e.money ?? 0 : 0;
    if (e.points !== undefined) s.points[e.faction]! += e.points;
    log(s, e.log);
  }

  checkWin(s);
}

export function mash(s: GameState): void {
  if (s.vote === null) return;
  if (s.vote.law.sponsor === s.faction) s.vote.yes += 1;
  else s.vote.no += 1;
}

export function pour(s: GameState, amount: number): void {
  if (s.vote === null) return;
  const cost = amount;
  if (s.money < cost) return;
  s.money -= cost;
  if (s.vote.law.sponsor === s.faction) s.vote.yes += amount / 5;
  else s.vote.no += amount / 5;
}

export const mashSlogans = MASH;