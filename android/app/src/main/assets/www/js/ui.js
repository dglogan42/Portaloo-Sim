const UI = (() => {
  let state = null;
  let tab = "yard";

  const $ = (id) => document.getElementById(id);

  function money(n) {
    return Math.round(n).toLocaleString("en-NZ");
  }

  function showScreen(id) {
    document.querySelectorAll("#app > section").forEach((el) => el.classList.add("hidden"));
    $(id).classList.remove("hidden");
  }

  function setTab(name) {
    tab = name;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    ["yard", "jobs", "depot", "crew"].forEach((t) => {
      $("tab-" + t).classList.toggle("hidden", t !== name);
    });
  }

  function looMarkup(u) {
    return `
      <div class="loo-card ${u.status}">
        <div class="loo ${u.type} ${u.status}">
          <div class="loo-roof"></div>
          <div class="loo-body"><div class="loo-vent"></div><div class="loo-door"></div></div>
        </div>
        <div class="loo-meta">
          <strong>${UNIT_TYPES[u.type].short} #${u.id}</strong>
          ${u.status}${u.jobId ? " · job" : ""}
        </div>
        <div class="bars">
          <div class="bar wear" title="Wear"><i style="width:${u.wear}%"></i></div>
          <div class="bar tank" title="Tank"><i style="width:${u.tank}%"></i></div>
        </div>
      </div>`;
  }

  function renderYard() {
    const c = State.counts(state);
    $("yard-sub").textContent =
      `${c.ready} ready · ${c.onsite} onsite · ${c.dirty} dirty · ${c.graffiti} tagged · ${c.broken} broken · trucks ${State.truckUsed(state)}/${State.truckCap(state)}`;
    $("yard").innerHTML = state.units.map(looMarkup).join("") || `<div class="empty">Yard is empty. Buy a cabin.</div>`;
  }

  function renderJobs() {
    if (!state.jobs.length) {
      $("jobs").innerHTML = `<div class="empty">Board is quiet. Advance a week.</div>`;
    } else {
      $("jobs").innerHTML = state.jobs
        .map(
          (j) => `
        <div class="job">
          <div>
            <b>${j.name}</b>
            <small>
              <span class="pill">${j.type}</span>
              ${j.units} cabins · ${j.weeks}w · $${j.pay}/u/wk
              ${j.preferLuxury ? " · wants luxury" : ""}
            </small>
          </div>
          <button class="btn small primary" data-take="${j.id}">Take</button>
        </div>`
        )
        .join("");
    }
    if (!state.contracts.length) {
      $("contracts").innerHTML = `<div class="empty">Nothing on hire.</div>`;
    } else {
      $("contracts").innerHTML = state.contracts
        .map(
          (c) => `
        <div class="job">
          <div>
            <b>${c.name}</b>
            <small>${c.units} onsite · ${c.remaining}w left · $${c.pay}/u/wk</small>
          </div>
        </div>`
        )
        .join("");
    }
  }

  function renderDepot() {
    const cards = Object.values(UNIT_TYPES)
      .map(
        (t) => `
      <div class="shop-card">
        <h3>${t.name}</h3>
        <p class="sub">${t.blurb}</p>
        <div class="price">$${money(t.cost)}</div>
        <button class="btn primary" data-buy-unit="${t.id}">Buy cabin</button>
      </div>`
      )
      .join("");
    $("depot").innerHTML =
      cards +
      `
      <div class="shop-card">
        <h3>Truck</h3>
        <p class="sub">+${TRUCK.capacity} onsite slots. You have ${state.trucks}.</p>
        <div class="price">$${money(TRUCK.cost)}</div>
        <button class="btn primary" id="buy-truck">Buy truck</button>
      </div>
      <div class="shop-card">
        <h3>Enzyme pack</h3>
        <p class="sub">${ENZYME_PACK.doses} doses. Stronger wash, a little less wear.</p>
        <div class="price">$${money(ENZYME_PACK.cost)}</div>
        <button class="btn primary" id="buy-enz">Buy enzymes</button>
      </div>`;
  }

  function renderCrew() {
    $("crew").innerHTML = `
      <div class="shop-card">
        <h3>Cleaner</h3>
        <p class="sub">Washes ${STAFF.cleaner.cleanPerWeek} dirty cabins per action. Wage $${STAFF.cleaner.wage}/wk. On payroll: ${state.cleaners}.</p>
        <div class="price">Hire $${money(STAFF.cleaner.hire)}</div>
        <button class="btn primary" data-hire="cleaner">Hire</button>
      </div>
      <div class="shop-card">
        <h3>Technician</h3>
        <p class="sub">Repairs ${STAFF.tech.repairPerWeek} broken cabin per action. Helps servicing. Wage $${STAFF.tech.wage}/wk. On payroll: ${state.techs}.</p>
        <div class="price">Hire $${money(STAFF.tech.hire)}</div>
        <button class="btn primary" data-hire="tech">Hire</button>
      </div>
      <div class="shop-card">
        <h3>Insurance</h3>
        <p class="sub">$${INSURANCE.weekly}/wk. Fewer nasty breakdowns. Currently ${state.insured ? "ON" : "OFF"}.</p>
        <button class="btn ${state.insured ? "orange" : "primary"}" id="btn-insure">${state.insured ? "Cancel cover" : "Take cover"}</button>
      </div>`;
  }

  function renderLog() {
    const ev = state.event || EVENTS[0];
    $("event-banner").innerHTML = `<b>${ev.title}</b><br>${ev.text}`;
    $("log").innerHTML = state.log
      .map((l) => `<div class="${l.kind || ""}"><span class="wk">W${l.week}</span>${l.msg}</div>`)
      .join("");
  }

  function renderHud() {
    const c = State.counts(state);
    $("hud-week").textContent = state.week;
    $("hud-money").textContent = money(state.money);
    $("hud-rep").textContent = state.rep;
    $("hud-fleet").textContent = `${c.ready}/${c.total}`;
    $("hud-trucks").textContent = `${State.truckUsed(state)}/${State.truckCap(state)}`;
    $("hud-crew").textContent = `${state.cleaners}c/${state.techs}t`;
    $("hud-enz").textContent = state.enzymes;
    $("btn-week").disabled = state.over;
  }

  function render() {
    if (!state) return;
    renderHud();
    renderYard();
    renderJobs();
    renderDepot();
    renderCrew();
    renderLog();
  }

  function toast(msg) {
    if (!msg) return;
    Game.log(state, msg);
    renderLog();
  }

  function showModal(title, lines) {
    $("modal-title").textContent = title;
    $("modal-list").innerHTML = (lines || []).map((x) => `<li>${x}</li>`).join("");
    $("overlay").classList.remove("hidden");
  }

  function hideModal() {
    $("overlay").classList.add("hidden");
  }

  function persist() {
    State.save(state);
  }

  function apply(result) {
    if (!result) return;
    if (!result.ok && result.msg) toast(result.msg);
    persist();
    render();
    return result;
  }

  function bind() {
    $("btn-new").onclick = () => {
      state = Game.newGame();
      persist();
      setTab("yard");
      showScreen("screen-game");
      render();
    };
    $("btn-continue").onclick = () => {
      const loaded = State.load();
      if (!loaded) return;
      state = loaded;
      setTab("yard");
      showScreen("screen-game");
      render();
    };
    $("btn-howto").onclick = () => showScreen("screen-howto");
    $("btn-howto-back").onclick = () => showScreen("screen-title");
    $("btn-title").onclick = () => {
      persist();
      refreshContinue();
      showScreen("screen-title");
    };
    $("btn-week").onclick = () => {
      const r = Game.nextWeek(state);
      persist();
      render();
      if (r.report) {
        const title = state.over ? "Yard closed" : state.won && state.week === SEASON_WEEKS ? "Season done" : "Week report";
        showModal(title, r.report);
      }
    };
    $("btn-modal").onclick = hideModal;
    $("btn-clean").onclick = () => apply(Game.cleanYard(state));
    $("btn-graf").onclick = () => apply(Game.cleanGraffiti(state));
    $("btn-pump").onclick = () => apply(Game.pumpTanks(state));
    $("btn-repair").onclick = () => apply(Game.repairBroken(state));
    $("btn-maint").onclick = () => apply(Game.maintain(state));

    document.querySelectorAll(".tab").forEach((b) => {
      b.onclick = () => setTab(b.dataset.tab);
    });

    $("jobs").addEventListener("click", (e) => {
      const id = e.target.dataset.take;
      if (!id) return;
      apply(Game.takeJob(state, Number(id)));
    });
    $("depot").addEventListener("click", (e) => {
      const t = e.target.dataset.buyUnit;
      if (t) apply(Game.buyUnit(state, t));
      if (e.target.id === "buy-truck") apply(Game.buyTruck(state));
      if (e.target.id === "buy-enz") apply(Game.buyEnzymes(state));
    });
    $("crew").addEventListener("click", (e) => {
      const role = e.target.dataset.hire;
      if (role) apply(Game.hire(state, role));
      if (e.target.id === "btn-insure") apply(Game.toggleInsurance(state));
    });

    document.addEventListener("keydown", (e) => {
      if (e.target.matches("input, textarea")) return;
      if (e.key === "n" || e.key === "N") {
        if (!$("screen-game").classList.contains("hidden")) $("btn-week").click();
      }
      if (e.key === "Escape") hideModal();
    });
  }

  function refreshContinue() {
    const loaded = State.load();
    $("btn-continue").disabled = !loaded;
  }

  function start() {
    bind();
    refreshContinue();
    showScreen("screen-title");
    window.gameBack = function () {
      if (!$("overlay").classList.contains("hidden")) {
        hideModal();
        return;
      }
      if (!$("screen-howto").classList.contains("hidden")) {
        showScreen("screen-title");
        return;
      }
      if (!$("screen-game").classList.contains("hidden")) {
        persist();
        refreshContinue();
        showScreen("screen-title");
        return;
      }
      if (window.Android && Android.closeApp) Android.closeApp();
    };
  }

  return { start, render, getState: () => state };
})();
