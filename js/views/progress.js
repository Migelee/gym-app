/* ---------- progress: ranks, charts, lifts, records, bodyweight ---------- */
Views.progressTab = 'overview';
Views.progress = root => {
  const tab = Views.progressTab;
  const TABS = { overview: 'Overview', lifts: 'Lifts', records: 'Records', body: 'Bodyweight' };
  root.appendChild(h(`<div class="view-head"><div><h1>Progress</h1><div class="sub">Ranks, records and trends</div></div></div>`));
  const seg = h(`<div class="seg">${Object.entries(TABS).map(([k, v]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${v}</button>`).join('')}</div>`);
  $$('button', seg).forEach(b => b.onclick = () => { Views.progressTab = b.dataset.t; App.render(); });
  root.appendChild(seg);
  ({ overview: prOverview, lifts: prLifts, records: prRecords, body: prBody })[tab](root);
};

const PATTERN_NAMES = { squat: 'Squat', hinge: 'Hinge', 'h-push': 'Horizontal push', 'v-push': 'Vertical push', pull: 'Pull', arms: 'Arms', core: 'Core' };

function prOverview(root) {
  const p = Store.profile();
  const best = Store.bestPerformances();
  const scores = Store.exerciseScores();
  const ov = overallRank(scores);

  /* overall rank + patterns */
  const rc = h(`<div class="card rank-hero"><div class="glow" style="background:${ov.rank.color}"></div>
    <div class="row between"><div><div class="card-title" style="margin-bottom:4px">Overall rank</div><div class="rank-name" style="color:${ov.rankIdx ? ov.rank.color : 'var(--ink)'}">${ov.rank.name}</div></div>
    ${ov.patterns >= 2 ? ring(nextRankProgress(ov.score), 1, ov.rank.color, Math.round(ov.score * 100), 'score') : ''}</div>
    <p class="small muted" style="margin:8px 0 12px">Average of your best lift in each movement pattern, compared with strength standards for ${Store.fmtW(p.bodyweight)} ${p.sex === 'f' ? 'women' : 'men'}.</p>
    <div class="list"></div></div>`);
  for (const [pat, ids] of Object.entries(PATTERNS)) {
    let bestId = null;
    for (const id of ids) if (scores[id] != null && (bestId == null || scores[id] > scores[bestId])) bestId = id;
    const ri = bestId ? rankFromScore(scores[bestId]) : 0;
    const row = h(`<div class="li ${bestId ? 'tap' : ''}" style="min-height:46px;padding:8px 2px"><div class="li-main"><div class="li-t" style="font-size:.92rem">${PATTERN_NAMES[pat]}</div>
      <div class="li-s">${bestId ? `${esc(EXERCISES_BY_ID[bestId].name)} · ${fmtPerf(EXERCISES_BY_ID[bestId], best[bestId])}` : 'Not logged — e.g. ' + esc(EXERCISES_BY_ID[ids[0]].name)}</div></div>
      <div class="li-r">${bestId ? rankBadge(ri) : '<span class="tiny muted">—</span>'}</div></div>`);
    if (bestId) row.onclick = () => openExercise(bestId);
    $('.list', rc).appendChild(row);
  }
  root.appendChild(rc);

  /* calendar heatmap */
  const daily = Store.dailySets();
  const weeks = 20, today = Store.todayStr();
  const startD = Store.dateOffset(Store.weekStart(today), -7 * (weeks - 1));
  let cells = '', active = 0;
  for (let i = 0; i < weeks * 7; i++) {
    const d = Store.dateOffset(startD, i);
    const n = daily[d] || 0; if (n) active++;
    const c = d > today ? 'transparent' : n ? weekColor(Math.min(20, 5 + n / 2)) : '';
    cells += `<i title="${fmtDate(d)}: ${n} sets" data-d="${d}" class="${d === today ? 'today' : ''}" style="${c ? 'background:' + c : ''}"></i>`;
  }
  const cal = h(`<div class="card"><div class="card-title">Training calendar <span class="muted" style="text-transform:none;letter-spacing:0">${active} days in ${weeks} weeks</span></div>
    <div class="cal-wrap"><div class="cal-days"><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></div><div class="cal">${cells}</div></div></div>`);
  $$('.cal i', cal).forEach(c => c.onclick = () => { const w = Store.workouts().filter(x => x.date === c.dataset.d); if (w.length) Workout.showDetail(w[w.length - 1].id); });
  root.appendChild(cal);
  requestAnimationFrame(() => { const g = $('.cal', cal); g.scrollLeft = g.scrollWidth; });

  /* weekly charts */
  const wk = Store.weeklyTotals(12);
  const ch = h(`<div class="card"><div class="card-title">Weekly volume <div class="seg" style="padding:2px"><button class="on" data-c="sets" style="padding:4px 10px">Sets</button><button data-c="vol" style="padding:4px 10px">${Store.units()}</button><button data-c="wo" style="padding:4px 10px">Workouts</button></div></div><div class="chart"><canvas></canvas></div></div>`);
  const draw = k => Charts.bars($('canvas', ch), wk.map(w => ({ label: w.label, value: k === 'sets' ? w.sets : k === 'vol' ? Store.fromKg(w.volume) : w.workouts, sub: `${w.workouts} workouts · ${w.sets} sets` })), { yFmt: v => compact(v) });
  $$('[data-c]', ch).forEach(b => b.onclick = () => { $$('[data-c]', ch).forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.c); });
  root.appendChild(ch);
  requestAnimationFrame(() => draw('sets'));

  /* big totals */
  const ws = Store.workouts();
  const tot = ws.reduce((a, w) => { const t = Store.workoutVolume(w); a.s += t.sets; a.v += t.volume; a.d += w.duration || 0; return a; }, { s: 0, v: 0, d: 0 });
  root.appendChild(h(`<div class="grid-2"><div class="stat"><div class="stat-v">${ws.length}</div><div class="stat-l">Workouts</div></div>
    <div class="stat"><div class="stat-v">${compact(tot.s)}</div><div class="stat-l">Working sets</div></div>
    <div class="stat"><div class="stat-v">${compact(Store.fromKg(tot.v))}</div><div class="stat-l">Total ${Store.units()} lifted</div></div>
    <div class="stat"><div class="stat-v">${tot.d ? Math.round(tot.d / 3600) + 'h' : '—'}</div><div class="stat-l">Time tracked</div></div></div>`));
}

function prLifts(root) {
  const best = Store.bestPerformances();
  const p = Store.profile();
  const lastDate = {};
  for (const w of Store.workouts()) for (const en of w.entries) lastDate[en.exId] = w.date;
  const mine = Object.keys(lastDate).map(id => EXERCISES_BY_ID[id]).filter(Boolean).sort((a, b) => lastDate[b.id].localeCompare(lastDate[a.id]));
  const c = h(`<div class="card"><div class="card-title">Your lifts <span class="muted" style="text-transform:none;letter-spacing:0">${mine.length}</span></div><div class="list"></div></div>`);
  if (!mine.length) $('.list', c).appendChild(h(`<div class="empty small">Exercises you log appear here with their rank and best.</div>`));
  mine.forEach(ex => {
    const ev = best[ex.id] ? evaluateExercise(ex, best[ex.id], p.bodyweight, p.sex) : null;
    const li = h(`<div class="li tap"><div class="ex-ico">${exAbbr(ex)}</div><div class="li-main"><div class="li-t">${esc(ex.name)}</div>
      <div class="li-s">${best[ex.id] ? fmtPerf(ex, best[ex.id]) + ' · ' : ''}${relDay(lastDate[ex.id])}</div></div>
      <div class="li-r">${ev ? rankBadge(ev.rankIdx) : ''}</div></div>`);
    li.onclick = () => openExercise(ex.id);
    $('.list', c).appendChild(li);
  });
  root.appendChild(c);
  const lib = h(`<button class="btn btn-block">${icon('search')} Browse all ${EXERCISES.length} exercises</button>`);
  lib.onclick = () => pickExercise(ex => openExercise(ex.id), { title: 'Exercise library' });
  root.appendChild(lib);
}

function prRecords(root) {
  const prs = Store.personalRecords(60);
  const c = h(`<div class="card"><div class="card-title">Personal records</div><div class="list"></div></div>`);
  if (!prs.length) $('.list', c).appendChild(h(`<div class="empty"><div class="e">🏆</div>Beat one of your previous bests and it shows up here.</div>`));
  prs.forEach(pr => {
    const li = h(`<div class="li tap"><div class="ex-ico" style="background:var(--gold-soft);color:var(--gold)">${icon('trophy')}</div>
      <div class="li-main"><div class="li-t">${esc(pr.ex.name)}</div><div class="li-s">${setLabel(pr.ex, pr.set)} · ${relDay(pr.date)}</div></div>
      <div class="li-r small"><div class="ink">${fmtPerf(pr.ex, pr.perf)}</div><div class="good">+${pr.ex.type === 'w' ? Store.fmtNum(pr.perf - pr.prev) : Math.round(pr.perf - pr.prev)}</div></div></div>`);
    li.onclick = () => openExercise(pr.ex.id);
    $('.list', c).appendChild(li);
  });
  root.appendChild(c);

  const ach = Store.achievements();
  const a = h(`<div class="card"><div class="card-title">Achievements <span class="muted" style="text-transform:none;letter-spacing:0">${ach.filter(x => x.got).length}/${ach.length}</span></div>
    <div class="ach">${ach.map(x => `<div class="ach-i ${x.got ? 'got' : ''}"><div class="e">${x.icon}</div><div class="n">${x.name}</div><div class="d">${x.desc}</div>
      ${x.got ? '' : `<div class="bar thin" style="margin-top:8px"><i style="width:${(x.prog * 100).toFixed(0)}%"></i></div>`}</div>`).join('')}</div></div>`);
  root.appendChild(a);
}

function prBody(root) {
  const log = Store.bwLog();
  const u = Store.units();
  const f = h(`<div class="card"><div class="card-title">Log bodyweight</div><div class="row">
    <input type="date" id="bw-d" value="${Store.todayStr()}" max="${Store.todayStr()}" style="flex:0 0 150px">
    <input type="text" inputmode="decimal" id="bw-v" placeholder="${Store.round(Store.fromKg(Store.profile().bodyweight), 1)} ${u}">
    <button class="btn btn-primary" id="bw-s">Save</button></div>
    <p class="tiny muted" style="margin-top:8px">Your latest bodyweight is used for strength standards.</p></div>`);
  $('#bw-s', f).onclick = () => {
    const v = parseFloat($('#bw-v', f).value.replace(',', '.'));
    if (!(v > 20 && v < 700)) { toast('Enter a valid bodyweight'); return; }
    Store.logBodyweight($('#bw-d', f).value, Store.toKg(v)); toast('Bodyweight saved'); App.render();
  };
  root.appendChild(f);

  if (log.length) {
    const first = log[0].kg, lastK = log[log.length - 1].kg, d = lastK - first;
    root.appendChild(h(`<div class="grid-2"><div class="stat"><div class="stat-v">${Store.fmtW(lastK)}</div><div class="stat-l">Current</div></div>
      <div class="stat"><div class="stat-v">${d > 0 ? '+' : ''}${Store.fmtW(d)}</div><div class="stat-l">Since ${fmtDate(log[0].date)}</div></div></div>`));
    const ch = h(`<div class="card"><div class="card-title">Trend</div><div class="chart"><canvas></canvas></div></div>`);
    root.appendChild(ch);
    requestAnimationFrame(() => Charts.line($('canvas', ch), log.map(e => ({ x: new Date(e.date + 'T12:00:00').getTime(), y: Store.fromKg(e.kg), label: '' })), { yFmt: v => Store.round(v, 1) + '' }));
    const l = h(`<div class="card"><div class="card-title">Entries</div><div class="list"></div></div>`);
    log.slice().reverse().slice(0, 30).forEach(e => {
      const li = h(`<div class="li"><div class="li-main"><div class="li-t">${Store.fmtW(e.kg)}</div><div class="li-s">${fmtDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })}</div></div>
        <button class="icon-btn" aria-label="Delete entry">${icon('trash')}</button></div>`);
      $('button', li).onclick = () => { if (log.length === 1) { toast('Keep at least one entry'); return; } Store.deleteBodyweight(e.date); App.render(); };
      $('.list', l).appendChild(li);
    });
    root.appendChild(l);
  }
}
