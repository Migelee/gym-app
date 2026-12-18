/* ---------- home dashboard ---------- */
Views.home = root => {
  const p = Store.profile();
  const ws = Store.workouts();
  const scores = Store.exerciseScores();
  const ov = overallRank(scores);
  const hour = new Date().getHours();
  const greet = hour < 5 ? 'Late session' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  root.appendChild(h(`<div class="view-head"><div><div class="sub">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
    <h1>${greet}, ${esc(Store.displayName())}</h1></div></div>`));

  /* active session banner */
  const act = Store.active();
  if (act) {
    const b = h(`<div class="card suggest row" style="cursor:pointer"><div class="grow"><div class="ink" style="font-weight:700">${act.mode === 'edit' ? 'Editing a past workout' : 'Workout in progress'}</div>
      <div class="small muted">${esc(act.name || 'Workout')} · ${act.entries.length} exercise${act.entries.length === 1 ? '' : 's'}${act.mode === 'live' ? ' · <span id="hb-t"></span>' : ''}</div></div>
      <button class="btn btn-good btn-sm">Resume ${icon('chevR')}</button></div>`);
    b.onclick = () => App.go('workout');
    root.appendChild(b);
    const t = $('#hb-t', b);
    if (t) { const tick = () => t.textContent = fmtDur((Date.now() - act.startedAt) / 1000); tick(); const iv = setInterval(tick, 1000); Views.cleanup = () => clearInterval(iv); }
  }

  /* rank hero */
  const r = ov.rank;
  const hero = h(`<div class="card rank-hero" style="cursor:pointer"><div class="glow" style="background:${r.color}"></div>
    <div class="card-title" style="margin-bottom:6px">Overall strength rank ${icon('chevR')}</div>
    <div class="rank-name" style="color:${ov.rankIdx ? r.color : 'var(--ink)'}">${r.name}</div>
    ${ov.patterns < 2
      ? `<p class="small muted" style="margin-top:6px">Log lifts from at least 2 movement patterns (squat, hinge, push, pull…) to get ranked. ${ov.patterns}/2 so far.</p>`
      : `<div class="bar gold" style="margin:12px 0 6px"><i style="width:${(nextRankProgress(ov.score) * 100).toFixed(0)}%"></i></div>
         <div class="small muted">${ov.rankIdx < 5 ? `${Math.round(nextRankProgress(ov.score) * 100)}% to <b class="ink">${RANKS[ov.rankIdx + 1].name}</b>` : 'Top tier — legendary'} · ${ov.patterns}/7 patterns ranked</div>`}
  </div>`);
  hero.onclick = () => App.go('progress');
  root.appendChild(hero);

  /* weekly stats */
  const done = Store.workoutsThisWeek(), goal = p.weeklyGoal;
  const wk = Store.weeklyTotals(1)[0];
  const streak = Store.weekStreak();
  root.appendChild(h(`<div class="card row" style="gap:16px">
    ${ring(done, goal, done >= goal ? 'var(--good)' : 'var(--accent)', `${done}/${goal}`, 'this week')}
    <div class="grow" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div><div class="stat-v">${streak}<span class="small muted"> wk</span></div><div class="stat-l">${icon('flame', 'gold')} Streak</div></div>
      <div><div class="stat-v">${wk.sets}</div><div class="stat-l">Sets this week</div></div>
      <div><div class="stat-v">${compact(Store.fromKg(wk.volume))}</div><div class="stat-l">Volume (${Store.units()})</div></div>
      <div><div class="stat-v">${ws.length}</div><div class="stat-l">Workouts total</div></div>
    </div></div>`));

  /* start */
  if (!act) {
    const sg = Workout.suggest();
    const start = h(`<div class="stack" style="gap:10px">
      <button class="btn btn-primary btn-lg btn-block" id="h-empty">${icon('plus')} Start empty workout</button>
      ${sg ? `<div class="routine suggest" id="h-sug"><div class="row between"><div class="small" style="color:#5fd65f;font-weight:700">${icon('zap')} RECOMMENDED TODAY</div><span class="chip">${sg.items.length} exercises</span></div>
        <h3 style="margin-top:6px">${esc(sg.name)}</h3><div class="r-ex">${sg.why}</div>
        <button class="btn btn-good btn-sm" style="margin-top:10px">${icon('play')} Start</button></div>` : ''}
    </div>`);
    root.appendChild(start);
    $('#h-empty', start).onclick = () => Workout.start('', []);
    if (sg) $('#h-sug', start).onclick = () => Workout.start(sg.name, sg.items);
  }

  /* recovery mini map */
  const rec = Store.recovery();
  const colors = {}, titles = {};
  for (const m in MUSCLES) { colors[m] = recoveryColor(rec[m]); titles[m] = `${MUSCLES[m].name}: ${recoveryState(rec[m]).name} (${Math.round(rec[m] * 100)}%)`; }
  const ready = Object.keys(MUSCLES).filter(m => m !== 'cardio' && m !== 'neck' && rec[m] < 0.85);
  const mc = h(`<div class="card" style="cursor:pointer"><div class="card-title">Muscle recovery ${icon('chevR')}</div>
    <div class="row" style="align-items:center;gap:14px"><div class="figs mini" style="flex:0 0 150px;margin:0"></div>
    <div class="grow small">${ready.length
      ? `<div class="ink" style="font-weight:650;margin-bottom:6px">Still recovering</div>${ready.slice(0, 6).map(m => `<div class="row between" style="margin-bottom:3px"><span>${MUSCLES[m].name}</span><span style="color:${recoveryColor(rec[m])}">${Math.round(rec[m] * 100)}%</span></div>`).join('')}`
      : `<div class="ink" style="font-weight:650">Everything is fresh ✅</div><div class="muted" style="margin-top:4px">All muscle groups are recovered — train whatever you like.</div>`}
    </div></div></div>`);
  Silhouette.render($('.figs', mc), 'front', colors, null, titles, { label: false });
  Silhouette.render($('.figs', mc), 'back', colors, null, titles, { label: false });
  mc.onclick = () => { Views.bodyMode = 'recovery'; App.go('body'); };
  root.appendChild(mc);

  /* recent PRs */
  const seenPR = new Set();
  const prs = Store.personalRecords(20).filter(pr => { const k = pr.ex.id + pr.date; if (seenPR.has(k)) return false; seenPR.add(k); return true; }).slice(0, 4);
  if (prs.length) {
    const c = h(`<div class="card"><div class="card-title">Recent records <button id="h-allpr">All</button></div><div class="list"></div></div>`);
    prs.forEach(pr => {
      const li = h(`<div class="li tap"><div class="ex-ico" style="background:var(--gold-soft);color:var(--gold)">${icon('trophy')}</div>
        <div class="li-main"><div class="li-t">${esc(pr.ex.name)}</div><div class="li-s">${setLabel(pr.ex, pr.set)} · ${relDay(pr.date)}</div></div>
        <div class="li-r small"><div class="ink">${fmtPerf(pr.ex, pr.perf)}</div>${pr.ex.type === 'w' ? `<div class="good">+${Store.fmtNum(pr.perf - pr.prev)}</div>` : ''}</div></div>`);
      li.onclick = () => openExercise(pr.ex.id);
      $('.list', c).appendChild(li);
    });
    $('#h-allpr', c).onclick = () => { Views.progressTab = 'records'; App.go('progress'); };
    root.appendChild(c);
  }

  /* last workout */
  if (ws.length) {
    const w = ws[ws.length - 1];
    const c = h(`<div class="card" style="cursor:pointer"><div class="card-title">Last workout ${icon('chevR')}</div>${Workout.summaryRow(w)}</div>`);
    c.onclick = () => Workout.showDetail(w.id);
    root.appendChild(c);
  } else {
    const c = h(`<div class="card"><div class="empty" style="padding:10px"><div class="e">🏋️</div><div class="ink" style="font-weight:700;margin-bottom:4px">Your first workout starts here</div>
      Pick a ready-made program or build your own routine.</div><button class="btn btn-block" id="h-prog">${icon('log')} Browse programs</button>
      <button class="btn btn-ghost btn-block" id="h-sample" style="margin-top:6px">Just exploring? Load 12 weeks of sample data</button></div>`);
    $('#h-prog', c).onclick = () => App.go('workout');
    $('#h-sample', c).onclick = () => { Sample.load(); toast('Sample data loaded'); App.render(); };
    root.appendChild(c);
  }
};
