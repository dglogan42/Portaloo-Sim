const UNIT_TYPES = {
  standard: {
    id: "standard",
    name: "Standard",
    short: "Std",
    cost: 1200,
    payMod: 1,
    dirtyMod: 1,
    wearMod: 1,
    tankMod: 1,
    blurb: "Blue cabin. Workhorse of the yard.",
  },
  deluxe: {
    id: "deluxe",
    name: "Deluxe",
    short: "Dlx",
    cost: 2400,
    payMod: 1.28,
    dirtyMod: 0.82,
    wearMod: 0.78,
    tankMod: 0.9,
    blurb: "Hi-vis cabin. Clients pay more and it holds up better.",
  },
  luxury: {
    id: "luxury",
    name: "Luxury Suite",
    short: "Lux",
    cost: 4800,
    payMod: 1.75,
    dirtyMod: 0.68,
    wearMod: 0.62,
    tankMod: 0.8,
    blurb: "Flush, sink, vanity. Weddings and corporate days.",
  },
};

const STAFF = {
  cleaner: { name: "Cleaner", hire: 800, wage: 180, cleanPerWeek: 2 },
  tech: { name: "Technician", hire: 1100, wage: 240, repairPerWeek: 1, maintainBonus: 12 },
};

const TRUCK = { cost: 2800, capacity: 4 };
const ENZYME_PACK = { cost: 140, doses: 5 };
const INSURANCE = { weekly: 160 };
const PUMP_COST = 45;
const GRAFFITI_COST = 80;
const REPAIR_COST = 150;
const MAINTAIN_COST = 55;

const CLIENTS = [
  { name: "Tradie Yard", type: "tradie", pay: 280, units: 1, weeks: 2, dirtyChance: 0.4, grafChance: 0.06, minRep: 0 },
  { name: "Rural Sale Yards", type: "tradie", pay: 320, units: 2, weeks: 2, dirtyChance: 0.48, grafChance: 0.08, minRep: 0 },
  { name: "Kumeu Market", type: "market", pay: 360, units: 2, weeks: 1, dirtyChance: 0.5, grafChance: 0.12, minRep: 20 },
  { name: "School Gala", type: "market", pay: 300, units: 2, weeks: 1, dirtyChance: 0.42, grafChance: 0.1, minRep: 25 },
  { name: "Civil Site", type: "builder", pay: 420, units: 3, weeks: 3, dirtyChance: 0.58, grafChance: 0.1, minRep: 30 },
  { name: "Subdivision Build", type: "builder", pay: 460, units: 4, weeks: 4, dirtyChance: 0.62, grafChance: 0.12, minRep: 40 },
  { name: "A&P Show", type: "market", pay: 520, units: 4, weeks: 1, dirtyChance: 0.66, grafChance: 0.22, minRep: 45 },
  { name: "Vineyard Harvest", type: "tradie", pay: 480, units: 3, weeks: 3, dirtyChance: 0.5, grafChance: 0.08, minRep: 48 },
  { name: "Farm Wedding", type: "wedding", pay: 700, units: 2, weeks: 1, dirtyChance: 0.35, grafChance: 0.05, minRep: 55, preferLuxury: true },
  { name: "Food Fair", type: "market", pay: 400, units: 2, weeks: 1, dirtyChance: 0.55, grafChance: 0.16, minRep: 35 },
  { name: "Festival Satellite", type: "festival", pay: 780, units: 5, weeks: 2, dirtyChance: 0.78, grafChance: 0.38, minRep: 58 },
  { name: "Music Fest", type: "festival", pay: 1100, units: 6, weeks: 1, dirtyChance: 0.88, grafChance: 0.48, minRep: 65 },
  { name: "Stadium Concert", type: "festival", pay: 980, units: 8, weeks: 1, dirtyChance: 0.84, grafChance: 0.42, minRep: 72 },
  { name: "Council Event", type: "council", pay: 640, units: 4, weeks: 2, dirtyChance: 0.45, grafChance: 0.1, minRep: 70 },
  { name: "Transmission Works", type: "builder", pay: 540, units: 4, weeks: 5, dirtyChance: 0.64, grafChance: 0.1, minRep: 50 },
  { name: "Fishing Contest", type: "market", pay: 340, units: 2, weeks: 1, dirtyChance: 0.52, grafChance: 0.14, minRep: 22 },
];

const EVENTS = [
  {
    id: "clear",
    title: "Clear skies",
    text: "Ordinary week. No excuses.",
    dirtyMul: 1,
    tankMul: 1,
    wearMul: 1,
    grafMul: 1,
  },
  {
    id: "heatwave",
    title: "Heatwave",
    text: "Everyone drinks more. Tanks fill faster and cabins get filthy.",
    dirtyMul: 1.35,
    tankMul: 1.45,
    wearMul: 1.1,
    grafMul: 1,
  },
  {
    id: "southerly",
    title: "Southerly blast",
    text: "Doors slam, seals split. Wear jumps.",
    dirtyMul: 1,
    tankMul: 1,
    wearMul: 1.5,
    grafMul: 1.1,
  },
  {
    id: "mud",
    title: "Mud week",
    text: "Sites are a bog. Extra dirt and tank strain.",
    dirtyMul: 1.4,
    tankMul: 1.2,
    wearMul: 1.2,
    grafMul: 0.8,
  },
  {
    id: "longweekend",
    title: "Long weekend rush",
    text: "Extra jobs hit the board. Don't leave the yard empty.",
    dirtyMul: 1.1,
    tankMul: 1.15,
    wearMul: 1,
    grafMul: 1.15,
    extraJobs: 2,
  },
  {
    id: "inspection",
    title: "Council inspection",
    text: "If onsite cabins are tagged, overflowing, or broken — expect a fine.",
    dirtyMul: 1,
    tankMul: 1,
    wearMul: 1,
    grafMul: 1,
    inspect: true,
  },
  {
    id: "wedding",
    title: "Wedding season",
    text: "Luxury suites earn a bonus this week if they're on a posh job.",
    dirtyMul: 0.9,
    tankMul: 1,
    wearMul: 0.95,
    grafMul: 0.7,
    luxuryBonus: 0.2,
  },
];

const SAVE_KEY = "looyard_v1";
const START_MONEY = 6000;
const SEASON_WEEKS = 26;
const WIN_MONEY = 28000;
const WIN_REP = 72;
