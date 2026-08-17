/* Sensible-player path: expand slowly, don't over-hire. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.join(__dirname, "..", "www");
const sandbox = { console, Math, Number, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
vm.createContext(sandbox);
for (const f of ["data.js", "state.js", "game.js"]) {
  vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), sandbox, { filename: f });
}
const Game = vm.runInContext("Game", sandbox);
const State = vm.runInContext("State", sandbox);

const s = Game.newGame();
Game.hire(s, "cleaner");

for (let i = 0; i < 30 && !s.over; i++) {
  Game.cleanYard(s);
  Game.pumpTanks(s);
  Game.cleanGraffiti(s);
  Game.repairBroken(s);
  if (s.units.filter((u) => u.status !== "onsite").some((u) => u.wear > 55)) Game.maintain(s);
  if (s.enzymes < 3 && s.money > 800) Game.buyEnzymes(s);
  if (s.cleaners === 1 && s.units.length >= 4 && s.money > 2000) Game.hire(s, "cleaner");
  if (s.techs === 0 && s.units.length >= 5 && s.money > 3000) Game.hire(s, "tech");
  if (s.trucks === 1 && s.units.length >= 5 && s.money > 5000) Game.buyTruck(s);
  if (s.money > 3500 && State.readyUnits(s).length < 2 && s.units.length < 8) {
    Game.buyUnit(s, s.rep >= 55 && s.money > 5000 ? "deluxe" : "standard");
  }
  const cap = State.truckCap(s) - State.truckUsed(s);
  const ready = State.readyUnits(s).length;
  const job = s.jobs
    .filter((j) => j.units <= ready && j.units <= cap)
    .sort((a, b) => b.pay * b.units / b.weeks - a.pay * a.units / a.weeks)[0];
  if (job) Game.takeJob(s, job.id);
  Game.nextWeek(s);
}

console.log(
  JSON.stringify(
    {
      week: s.week,
      money: s.money,
      rep: s.rep,
      units: s.units.length,
      over: s.over,
      won: s.won,
      seasonDone: s.seasonDone,
      contracts: s.contracts.length,
      last: s.log.slice(0, 8).map((l) => l.msg),
    },
    null,
    2
  )
);
if (s.over && s.week < 10) process.exit(1);
