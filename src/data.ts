export type Committee = 'ECON' | 'TRAN' | 'ENVI' | 'DEFE';
export const COMMITTEES: Committee[] = ['ECON', 'TRAN', 'ENVI', 'DEFE'];

export interface Faction {
  id: number;
  name: string;
  color: string;
  exclusive: { name: string; cooldown: number; desc: string };
}

// Index 6 is "The Public": the neutral sponsor of laws that help people.
export const FACTIONS: Faction[] = [
  { id: 0, name: 'Automotive', color: '#e0a33c', exclusive: { name: 'Gift a fleet', cooldown: 90, desc: 'A car for every MEP. +favour all round.' } },
  { id: 1, name: 'Defence', color: '#c0504a', exclusive: { name: 'Start a war', cooldown: 120, desc: 'Conflict minerals demand "strengthen the borders". +expendables, +contracts.' } },
  { id: 2, name: 'Oil & Gas', color: '#8a6db1', exclusive: { name: 'Crank gas prices', cooldown: 80, desc: 'Almost no repercussions. Big money, big bribes, +warming.' } },
  { id: 3, name: 'Mining', color: '#7a7a52', exclusive: { name: 'Block the mine', cooldown: 100, desc: 'Impede mining and hurt everyone else. Rivals lose money.' } },
  { id: 4, name: 'Big Tech', color: '#4a8ac0', exclusive: { name: 'The algorithm', cooldown: 70, desc: 'Shape public opinion and make sensitive emails "get lost".' } },
  { id: 5, name: 'Pharma', color: '#4aa06a', exclusive: { name: 'Face masks', cooldown: 90, desc: 'Masks at incredible prices, vaccines "redirected" for a favour.' } },
];
export const PUBLIC = 6;

export interface LawTemplate {
  title: string;
  committee: Committee;
  publicInterest?: boolean;
  effect: string;
  slogan: string;
}

export const LAWS: LawTemplate[] = [
  { title: 'Surveillance everything act', committee: 'ECON', effect: '+tech points, +network', slogan: 'But think of the children!' },
  { title: 'Tax cuts for high performers', committee: 'ECON', effect: '+money, +warming', slogan: 'Well-earned.' },
  { title: 'AI unbounded boom', committee: 'TRAN', effect: '+tech points', slogan: 'Move fast and regulate never.' },
  { title: 'Border hardening package', committee: 'DEFE', effect: '+expendables', slogan: 'Vacation ended for another batch.' },
  { title: 'Emissions accounting trick', committee: 'ENVI', effect: '+money, +warming', slogan: 'It is only accounting.' },
  { title: 'Mine on protected land', committee: 'ENVI', effect: '+mining, +warming', slogan: 'Jobs first.' },
  { title: 'Car-free city centre', committee: 'TRAN', publicInterest: true, effect: 'auto loses, public gains', slogan: 'A bus for everyone!' },
  { title: 'Universal childcare', committee: 'ECON', publicInterest: true, effect: 'public gains', slogan: 'For the children, really.' },
  { title: 'Union rights restore', committee: 'ECON', publicInterest: true, effect: 'public gains', slogan: 'Workers unite.' },
  { title: 'Clean air directive', committee: 'ENVI', publicInterest: true, effect: 'public gains, warming down', slogan: 'Breathe!' },
  { title: 'Vaccine transparency', committee: 'DEFE', publicInterest: true, effect: 'pharma loses', slogan: 'Show the data.' },
  { title: 'Big Tech breakup', committee: 'TRAN', publicInterest: true, effect: 'tech loses', slogan: 'No more the algorithm.' },
];

export const NPC_NAMES = [
  'Von Turnip', 'Meta Krüger', 'Hans Dampf', 'Greta Tonnage', 'Bertie Brass', 'Lux Fill',
  'Marine Le Boat', 'Sigrid Plural', 'Emmanuel Macroni', 'Giorgia Melon', 'Roberta Metsola-cola',
  'Ursula von More', 'Olaf Scholzeneck', 'Victor Orban-express', 'Robert Habeck-up', 'António Costa Brava',
  'Fredrik Reineck', 'Marius Navale', 'Igor Smirnov', 'Dimitar Kovachev', 'Ana Costa Verde',
  'Pierre Brique', 'Laura Ferrari', 'Tom Noodle',
];

export const MASH = [
  'Think of the children!', 'My cousin works here!', 'It is about jobs!', 'National interest!',
  'Freedom!', 'Small is beautiful!', 'The market decides!', 'Never regulate!', 'Grow, grow, grow!',
];

export interface EventDef {
  name: string;
  faction: number;
  good: boolean;
  log: string;
  warming?: number;
  expendables?: number;
  money?: number;
  points?: number;
}

// Positive and negative pair per faction; one is drawn at random.
export const EVENTS: EventDef[] = [
  { name: 'Oil shock', faction: 2, good: true, log: 'Oil shock! Prices triple. Oil says it is "a temporary correction".', money: 40, warming: 6 },
  { name: 'Deepwater spillage', faction: 2, good: false, log: 'Oil spillage. The sea is black, the press is polite.', warming: -2, money: -20 },
  { name: 'AI boom', faction: 4, good: true, log: 'AI boom! Big tech sells the future by the gigabyte.', points: 12 },
  { name: 'Chip crunch', faction: 4, good: false, log: 'Chip crunch. Everyone wants a GPU, nobody wants a regulation.', points: -8 },
  { name: 'Peace negotiated', faction: 1, good: false, log: 'Peace negotiated. Defence stocks sigh quietly.', points: -10 },
  { name: 'Border crisis', faction: 1, good: true, log: 'Border crisis. "Strengthen the borders", says everyone with a contract.', expendables: 8, points: 12 },
  { name: 'Pandemic', faction: 5, good: true, log: 'Pandemic. Pharma sells masks at incredible prices.', money: 30, expendables: 5 },
  { name: 'Patent expired', faction: 5, good: false, log: 'Patent expired. Pharma rebrands the same pill.', points: -10 },
  { name: 'SUV boom', faction: 0, good: true, log: 'SUV boom! Bigger is safer, says the ad.', money: 25, warming: 4 },
  { name: 'Asian cars flood in', faction: 0, good: false, log: 'Asian cars flood in. Automotive discovers "the small car".', points: -8 },
  { name: 'New minerals discovered', faction: 3, good: true, log: 'New minerals discovered. A forest is now a "strategic asset".', money: 25, warming: 5 },
  { name: 'Blood-diamond protest', faction: 3, good: false, log: 'Protest against blood diamonds. Mining adds a charity page.', points: -8 },
];

export const SUCCESS_SLOGANS = [
  'High performers protected.', 'Well-earned.', 'Growth at any cost.', 'It is only accounting.',
  'The market decides.', 'Never mind the facts.', 'Business as usual.', 'Delivered as promised.',
];