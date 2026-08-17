/* Headless sim of The Loo Yard. Run: node scripts/sim-test.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "www");
const store = {};
const sandbox = {
  console,
  Math,
  Number,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
  },
};
vm.createContext(sandbox);
for (const f of ["data.js", "state.js", "game.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), sandbox, { filename: f });
}

const Game = vm.runInContext("Game", sandbox);
const State = vm.runInContext("State", sandbox);
const UNIT_TYPES = vm.runInContext("UNIT_TYPES", sandbox);
let fails = 0;
function assert(cond, msg) {
  if (!cond) {
    fails++;
    console.error("FAIL", msg);
  } else {
    console.log("ok  ", msg);
  }
}

function integrity(s, label) {
  const n = s.units.length;
  const c = State.counts(s);
  const sum = c.ready + c.dirty + c.graffiti + c.broken + c.onsite;
  assert(sum === n, `${label}: statuses ${sum} === units ${n}`);
  const onsiteIds = new Set(s.units.filter((u) => u.status === "onsite").map((u) => u.id));
  const listed = new Set(s.contracts.flatMap((c) => c.unitIds));
  assert(onsiteIds.size === listed.size, `${label}: onsite matches contracts`);
}

const s = Game.newGame();
assert(s.units.length === 1, "starts with one cabin");
assert(s.money === 6000, "starting cash");
assert(s.jobs.length >= 2, "jobs on the board");
integrity(s, "start");

const one = s.jobs.find((j) => j.units === 1) || s.jobs.sort((a, b) => a.units - b.units)[0];
if (one.units === 1) {
  const r = Game.takeJob(s, one.id);
  assert(r.ok, "take 1-cabin job");
  assert(State.counts(s).onsite === 1, "one cabin onsite");
} else {
  const buy = Game.buyUnit(s, "standard");
  assert(buy.ok, "bought extra cabin to fill first job");
  const r = Game.takeJob(s, one.id);
  assert(r.ok, "take first job after buying");
}
integrity(s, "after take");

const huge = Game.takeJob(s, (s.jobs.find((j) => j.units >= 6) || { id: -1 }).id);
assert(!huge.ok, "cannot take oversized job");

const poor = State.snapshot(s);
poor.money = 10;
assert(!Game.buyUnit(poor, "luxury").ok, "cannot afford luxury");

assert(Game.hire(s, "cleaner").ok, "hire cleaner");
assert(Game.hire(s, "tech").ok, "hire tech");
assert(Game.buyEnzymes(s).ok, "buy enzymes");
assert(s.enzymes === 5, "5 enzyme doses");

for (let i = 0; i < 18; i++) {
  const week = Game.nextWeek(s);
  assert(week.ok || s.over, "week " + s.week);
  integrity(s, "week " + s.week);
  Game.cleanYard(s);
  Game.pumpTanks(s);
  Game.cleanGraffiti(s);
  Game.repairBroken(s);
  const cheap = s.jobs.find((j) => j.units <= State.readyUnits(s).length && j.units <= State.truckCap(s) - State.truckUsed(s));
  if (cheap && !s.over) Game.takeJob(s, cheap.id);
  if (s.money > 4000 && s.units.length < 6) Game.buyUnit(s, "standard");
  if (s.over) break;
}

assert(s.week >= 2, "time advanced");
assert(s.log.length > 0, "log written");

const broke = Game.newGame();
broke.money = 5;
broke.cleaners = 8;
broke.techs = 4;
const end = Game.nextWeek(broke);
assert(broke.over && broke.money < 0, "wages can bankrupt");
assert(end.report.some((x) => /BANKRUPT/i.test(x)), "report says bankrupt");

if (fails) {
  console.error(fails + " failed");
  process.exit(1);
}
console.log("all checks passed");
