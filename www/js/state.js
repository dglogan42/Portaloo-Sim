const State = (() => {
  let uid = 1;

  function makeUnit(type, extras) {
    return Object.assign(
      {
        id: uid++,
        type,
        status: "ready",
        wear: 0,
        tank: 0,
        jobId: null,
      },
      extras || {}
    );
  }

  function fresh() {
    uid = 1;
    return {
      money: START_MONEY,
      week: 1,
      rep: 50,
      cleaners: 0,
      techs: 0,
      trucks: 1,
      enzymes: 0,
      insured: false,
      units: [makeUnit("standard", { wear: 8 })],
      jobs: [],
      contracts: [],
      log: [],
      event: EVENTS[0],
      over: false,
      won: false,
      seasonDone: false,
      jobSeq: 1,
    };
  }

  function snapshot(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.units)) return null;
      const maxId = s.units.reduce((m, u) => Math.max(m, u.id || 0), 0);
      uid = Math.max(maxId + 1, s.jobSeq || 1);
      return s;
    } catch (e) {
      return null;
    }
  }

  function save(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore quota */
    }
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function counts(state) {
    const c = { ready: 0, dirty: 0, graffiti: 0, broken: 0, onsite: 0, total: state.units.length };
    for (const u of state.units) c[u.status] = (c[u.status] || 0) + 1;
    return c;
  }

  function truckUsed(state) {
    return state.units.filter((u) => u.status === "onsite").length;
  }

  function truckCap(state) {
    return state.trucks * TRUCK.capacity;
  }

  function readyUnits(state) {
    return state.units.filter((u) => u.status === "ready");
  }

  return { makeUnit, fresh, snapshot, load, save, clearSave, counts, truckUsed, truckCap, readyUnits };
})();
