const Game = (() => {
  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function log(state, msg, kind) {
    state.log.unshift({ week: state.week, msg, kind: kind || "info" });
    if (state.log.length > 80) state.log.length = 80;
  }

  function canAct(state) {
    return !state.over;
  }

  function spend(state, amount, label) {
    if (state.money < amount) return { ok: false, msg: "Not enough cash" };
    state.money -= amount;
    if (label) log(state, label);
    return { ok: true };
  }

  function offerFrom(state, c) {
    const jitter = 0.9 + Math.random() * 0.25;
    state.jobs.push({
      id: state.jobSeq++,
      name: c.name,
      type: c.type,
      pay: Math.round(c.pay * jitter),
      units: c.units,
      weeks: c.weeks,
      dirtyChance: c.dirtyChance,
      grafChance: c.grafChance,
      preferLuxury: !!c.preferLuxury,
      minRep: c.minRep,
    });
  }

  function generateJobs(state, extra) {
    const pool = CLIENTS.filter((c) => state.rep >= c.minRep);
    if (!pool.length) return;
    const n = (extra || 0) + 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) offerFrom(state, pick(pool));
    if (state.units.length <= 3 && !state.jobs.some((j) => j.units === 1)) {
      const small = CLIENTS.find((c) => c.units === 1 && state.rep >= c.minRep);
      if (small) offerFrom(state, small);
    }
    if (state.jobs.length > 8) state.jobs = state.jobs.slice(-8);
  }

  function buyUnit(state, typeId) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const t = UNIT_TYPES[typeId];
    if (!t) return { ok: false, msg: "Unknown cabin" };
    const r = spend(state, t.cost);
    if (!r.ok) return r;
    state.units.push(State.makeUnit(typeId));
    log(state, `Bought ${t.name} (-$${t.cost})`, "buy");
    return { ok: true, msg: `Bought ${t.name}` };
  }

  function hire(state, role) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const s = STAFF[role];
    if (!s) return { ok: false, msg: "Unknown role" };
    const r = spend(state, s.hire);
    if (!r.ok) return r;
    if (role === "cleaner") state.cleaners++;
    else state.techs++;
    log(state, `Hired ${s.name} (-$${s.hire}, $${s.wage}/wk)`, "buy");
    return { ok: true, msg: `Hired ${s.name}` };
  }

  function buyTruck(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const r = spend(state, TRUCK.cost);
    if (!r.ok) return r;
    state.trucks++;
    log(state, `Bought truck (-$${TRUCK.cost}, +${TRUCK.capacity} deploy)`, "buy");
    return { ok: true };
  }

  function buyEnzymes(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const r = spend(state, ENZYME_PACK.cost);
    if (!r.ok) return r;
    state.enzymes += ENZYME_PACK.doses;
    log(state, `Bought ${ENZYME_PACK.doses} enzyme doses (-$${ENZYME_PACK.cost})`, "buy");
    return { ok: true };
  }

  function toggleInsurance(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    state.insured = !state.insured;
    log(state, state.insured ? "Insurance on" : "Insurance off");
    return { ok: true };
  }

  function takeJob(state, jobId) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const job = state.jobs.find((j) => j.id === jobId);
    if (!job) return { ok: false, msg: "Job gone" };
    const ready = State.readyUnits(state);
    if (ready.length < job.units) return { ok: false, msg: `Need ${job.units} ready cabins` };
    const used = State.truckUsed(state);
    if (used + job.units > State.truckCap(state)) {
      return { ok: false, msg: `Need more truck space (${used}/${State.truckCap(state)})` };
    }
    let pool = ready.slice();
    if (job.preferLuxury) {
      pool.sort((a, b) => Number(b.type === "luxury") - Number(a.type === "luxury"));
    }
    const chosen = pool.slice(0, job.units);
    for (const u of chosen) {
      u.status = "onsite";
      u.jobId = job.id;
    }
    state.contracts.push({
      ...job,
      remaining: job.weeks,
      unitIds: chosen.map((u) => u.id),
    });
    state.jobs = state.jobs.filter((j) => j.id !== jobId);
    log(state, `Took ${job.name} (${job.units}u, ${job.weeks}w)`, "job");
    return { ok: true };
  }

  function setYardStatus(unit, status) {
    unit.status = status;
    unit.jobId = null;
  }

  function cleanYard(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const dirty = state.units.filter((u) => u.status === "dirty");
    if (!dirty.length) return { ok: false, msg: "Nothing dirty in the yard" };
    if (state.cleaners <= 0) return { ok: false, msg: "Hire a cleaner" };
    let cap = state.cleaners * STAFF.cleaner.cleanPerWeek;
    let usedEnzyme = false;
    if (state.enzymes > 0) {
      const bonus = Math.min(state.enzymes * 2, dirty.length - cap + 2);
      if (bonus > 0) {
        cap += bonus;
        const spent = Math.min(state.enzymes, Math.max(1, Math.ceil(bonus / 3)));
        state.enzymes -= spent;
        usedEnzyme = true;
      }
    }
    const n = Math.min(dirty.length, Math.max(0, cap));
    for (let i = 0; i < n; i++) {
      dirty[i].tank = 0;
      dirty[i].wear = Math.max(0, dirty[i].wear - (usedEnzyme ? 2 : 0));
      setYardStatus(dirty[i], "ready");
    }
    log(state, `Cleaned ${n} cabin${n === 1 ? "" : "s"}${usedEnzyme ? " (enzyme)" : ""}`, "work");
    return { ok: true, n };
  }

  function cleanGraffiti(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const tagged = state.units.filter((u) => u.status === "graffiti");
    if (!tagged.length) return { ok: false, msg: "No graffiti in the yard" };
    if (state.cleaners <= 0) return { ok: false, msg: "Hire a cleaner" };
    const n = tagged.length;
    const cost = n * GRAFFITI_COST;
    const r = spend(state, cost);
    if (!r.ok) return r;
    for (const u of tagged) setYardStatus(u, "ready");
    log(state, `Scrubbed graffiti on ${n} (-$${cost})`, "work");
    return { ok: true };
  }

  function repairBroken(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const broken = state.units.filter((u) => u.status === "broken");
    if (!broken.length) return { ok: false, msg: "Nothing broken" };
    if (state.techs <= 0) return { ok: false, msg: "Hire a technician" };
    const n = Math.min(broken.length, state.techs * STAFF.tech.repairPerWeek);
    const cost = n * REPAIR_COST;
    const r = spend(state, cost);
    if (!r.ok) return r;
    for (let i = 0; i < n; i++) {
      broken[i].wear = Math.min(broken[i].wear, 35);
      setYardStatus(broken[i], "ready");
    }
    log(state, `Repaired ${n} (-$${cost})`, "work");
    return { ok: true };
  }

  function maintain(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const yard = state.units.filter((u) => u.status !== "onsite");
    if (!yard.length) return { ok: false, msg: "No cabins in the yard" };
    const cost = yard.length * MAINTAIN_COST;
    const r = spend(state, cost);
    if (!r.ok) return r;
    const drop = 38 + state.techs * STAFF.tech.maintainBonus;
    for (const u of yard) u.wear = Math.max(0, u.wear - drop);
    log(state, `Serviced yard fleet (-$${cost})`, "work");
    return { ok: true };
  }

  function pumpTanks(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over" };
    const full = state.units.filter((u) => u.status !== "onsite" && u.tank >= 40);
    if (!full.length) return { ok: false, msg: "No tanks need pumping" };
    const cost = full.length * PUMP_COST;
    const r = spend(state, cost);
    if (!r.ok) return r;
    for (const u of full) u.tank = 0;
    log(state, `Pumped ${full.length} tank${full.length === 1 ? "" : "s"} (-$${cost})`, "work");
    return { ok: true };
  }

  function rollEvent() {
    const weights = [3, 1, 1, 1, 1, 1, 1];
    let t = weights.reduce((a, b) => a + b, 0) * Math.random();
    for (let i = 0; i < EVENTS.length; i++) {
      t -= weights[i];
      if (t <= 0) return EVENTS[i];
    }
    return EVENTS[0];
  }

  function applyInspection(state, report) {
    const dirtyOnsite = state.units.filter((u) => u.status === "onsite" && u.tank >= 80);
    const taggedOnsite = state.units.some((u) => u.status === "onsite" && u.tank >= 90);
    if (dirtyOnsite.length || taggedOnsite) {
      const fine = 350 + dirtyOnsite.length * 80;
      state.money -= fine;
      state.rep = clamp(state.rep - 8, 0, 100);
      const msg = `Inspection fail. Fine $${fine}`;
      log(state, msg, "bad");
      report.push(msg);
    } else {
      state.rep = clamp(state.rep + 4, 0, 100);
      log(state, "Inspection passed. +4 rep", "good");
      report.push("Inspection passed");
    }
  }

  function nextWeek(state) {
    if (!canAct(state)) return { ok: false, msg: "Game over", report: [] };
    state.week++;
    const ev = rollEvent();
    state.event = ev;
    const report = [`Week ${state.week}: ${ev.title}`];
    log(state, ev.title + " — " + ev.text, "event");

    const wages = state.cleaners * STAFF.cleaner.wage + state.techs * STAFF.tech.wage;
    if (wages) {
      state.money -= wages;
      log(state, `Wages $${wages}`);
      report.push(`Wages $${wages}`);
    }
    if (state.insured) {
      state.money -= INSURANCE.weekly;
      log(state, `Insurance $${INSURANCE.weekly}`);
    }
    if (state.units.length) {
      const upkeep = state.units.length * 12;
      state.money -= upkeep;
      log(state, `Yard upkeep $${upkeep}`);
    }

    const finished = [];
    for (const c of state.contracts) {
      const assigned = state.units.filter((u) => u.jobId === c.id);
      const mod =
        assigned.reduce((sum, u) => sum + UNIT_TYPES[u.type].payMod, 0) / Math.max(1, assigned.length);
      let luxuryExtra = 1;
      if (ev.luxuryBonus && assigned.some((u) => u.type === "luxury")) luxuryExtra += ev.luxuryBonus;
      const weekly = Math.round(c.pay * assigned.length * mod * luxuryExtra);
      state.money += weekly;
      log(state, `${c.name} hire +$${weekly}`, "good");
      report.push(`${c.name} +$${weekly}`);

      for (const u of assigned) {
        const spec = UNIT_TYPES[u.type];
        if (Math.random() < c.dirtyChance * ev.dirtyMul * spec.dirtyMod) {
          u.tank = clamp(u.tank + 18, 0, 100);
        }
        u.tank = clamp(u.tank + Math.round(10 * ev.tankMul * spec.tankMod), 0, 100);
        u.wear = clamp(u.wear + Math.round((5 + (u.tank > 70 ? 2 : 0)) * ev.wearMul * spec.wearMod), 0, 100);
        if (Math.random() < c.grafChance * ev.grafMul) {
          u._graf = true;
        }
        if (u.tank >= 100 && !u._overflowed) {
          u._overflowed = true;
          state.rep = clamp(state.rep - 2, 0, 100);
          log(state, `Overflow at ${c.name}`, "bad");
          report.push(`Overflow at ${c.name}`);
        }
      }
      c.remaining--;
      if (c.remaining <= 0) finished.push(c);
    }

    for (const c of finished) {
      const assigned = state.units.filter((u) => u.jobId === c.id);
      const mod =
        assigned.reduce((sum, u) => sum + UNIT_TYPES[u.type].payMod, 0) / Math.max(1, assigned.length);
      let luxuryExtra = 1;
      if (c.preferLuxury && assigned.some((u) => u.type === "luxury")) luxuryExtra += 0.15;
      const bonus = Math.round(c.pay * assigned.length * 0.3 * mod * luxuryExtra);
      state.money += bonus;
      const messy = assigned.filter((u) => u.tank >= 70 || u._graf || u.wear >= 85).length;
      const repGain = clamp(4 - messy, 0, 5);
      state.rep = clamp(state.rep + repGain, 0, 100);
      for (const u of assigned) {
        if (u.wear >= 92 || (u.wear >= 80 && Math.random() < 0.35)) {
          setYardStatus(u, "broken");
        } else if (u._graf) {
          setYardStatus(u, "graffiti");
        } else if (u.tank >= 35) {
          setYardStatus(u, "dirty");
        } else {
          setYardStatus(u, "ready");
        }
        delete u._graf;
        delete u._overflowed;
      }
      log(state, `Finished ${c.name} bonus +$${bonus}`, "good");
      report.push(`${c.name} done +$${bonus}`);
    }
    state.contracts = state.contracts.filter((c) => c.remaining > 0);

    for (const u of state.units) {
      if (u.status === "onsite") continue;
      u.wear = clamp(u.wear + Math.round(3 * ev.wearMul * UNIT_TYPES[u.type].wearMod), 0, 100);
    }

    const breakdownChance = state.insured ? 0.18 : 0.42;
    if (Math.random() < breakdownChance) {
      const candidates = state.units.filter((u) => u.status === "ready" && u.wear >= 78);
      if (candidates.length) {
        const u = pick(candidates);
        u.status = "broken";
        state.rep = clamp(state.rep - (state.insured ? 2 : 5), 0, 100);
        const msg = `Breakdown: ${UNIT_TYPES[u.type].name} #${u.id}`;
        log(state, msg, "bad");
        report.push(msg);
      }
    }

    if (ev.inspect) applyInspection(state, report);

    state.jobs = [];
    generateJobs(state, ev.extraJobs || 0);
    report.push(`${state.jobs.length} jobs on the board`);

    if (state.money < 0) {
      state.over = true;
      state.won = false;
      log(state, "BANKRUPT. The yard is locked.", "bad");
      report.push("BANKRUPT");
    } else if (!state.seasonDone && state.week >= SEASON_WEEKS && state.money >= WIN_MONEY && state.rep >= WIN_REP) {
      state.seasonDone = true;
      state.won = true;
      log(state, "Season cleared — Loo Baron.", "good");
      report.push("Season goal hit. Keep going if you want.");
    }

    return { ok: true, report };
  }

  function newGame() {
    const s = State.fresh();
    generateJobs(s, 1);
    log(s, "Yard open. One tired Standard is already on the gravel.");
    return s;
  }

  return {
    log,
    generateJobs,
    buyUnit,
    hire,
    buyTruck,
    buyEnzymes,
    toggleInsurance,
    takeJob,
    cleanYard,
    cleanGraffiti,
    repairBroken,
    maintain,
    pumpTanks,
    nextWeek,
    newGame,
  };
})();
