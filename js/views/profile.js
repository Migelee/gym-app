/* ---------- profile, settings, tools, data ---------- */
Views.profile = root => {
  const p = Store.profile();
  const ws = Store.workouts();
  const name = Store.displayName();
  root.appendChild(h(`<div class="card row" style="gap:14px"><div class="ex-ico" style="width:56px;height:56px;border-radius:50%;font-size:1.3rem;background:var(--accent-soft);color:var(--ink)">${esc(name.slice(0, 1).toUpperCase())}</div>
    <div class="grow"><h2>${esc(name)}</h2><div class="small muted">Member since ${fmtDate(p.created || Store.todayStr(), { month: 'long', year: 'numeric' })} · ${ws.length} workouts</div></div>
    <div>${rankBadge(overallRank(Store.exerciseScores()).rankIdx)}</div></div>`));

  /* settings */
  const st = h(`<div class="card"><div class="card-title">Settings</div>
    <div class="li"><div class="li-main"><div class="li-t">Bodyweight</div><div class="li-s">Used for strength standards</div></div><button class="btn btn-sm" id="pf-bw">${Store.fmtW(p.bodyweight)} ${icon('chevR')}</button></div>
    <div class="li"><div class="li-main"><div class="li-t">Units</div></div><div class="seg" id="pf-un" style="width:120px"><button data-v="kg">kg</button><button data-v="lb">lb</button></div></div>
    <div class="li"><div class="li-main"><div class="li-t">Strength standards</div></div><div class="seg" id="pf-sx" style="width:160px"><button data-v="m">Male</button><button data-v="f">Female</button></div></div>
    <div class="li"><div class="li-main"><div class="li-t">Weekly goal</div><div class="li-s">Workouts per week</div></div>
      <div class="row" style="gap:4px"><button class="icon-btn" data-g="-1" aria-label="Fewer">−</button><b class="ink" style="min-width:22px;text-align:center" id="pf-g">${p.weeklyGoal}</b><button class="icon-btn" data-g="1" aria-label="More">+</button></div></div>
    <div class="li"><div class="li-main"><div class="li-t">Default rest timer</div><div class="li-s">Starts when you tick off a set</div></div>
      <select id="pf-rest" style="width:110px">${[0, 60, 90, 120, 150, 180, 240, 300].map(o => `<option value="${o}" ${o === p.restSecs ? 'selected' : ''}>${o ? fmtDur(o) : 'Off'}</option>`).join('')}</select></div></div>`);
  const segs = () => {
    $$('#pf-un button', st).forEach(b => b.classList.toggle('on', b.dataset.v === p.units));
    $$('#pf-sx button', st).forEach(b => b.classList.toggle('on', b.dataset.v === p.sex));
  };
  $$('#pf-un button', st).forEach(b => b.onclick = () => { if (Store.active()) { toast('Finish your workout before switching units'); return; } p.units = b.dataset.v; Store.save(); App.render(); });
  $$('#pf-sx button', st).forEach(b => b.onclick = () => { p.sex = b.dataset.v; Store.save(); segs(); toast('Standards updated'); });
  $$('[data-g]', st).forEach(b => b.onclick = () => { p.weeklyGoal = Math.min(7, Math.max(1, p.weeklyGoal + +b.dataset.g)); Store.save(); $('#pf-g', st).textContent = p.weeklyGoal; });
  $('#pf-rest', st).onchange = e => { p.restSecs = +e.target.value; Store.save(); };
  $('#pf-bw', st).onclick = () => { Views.progressTab = 'body'; App.go('progress'); };
  segs();
  root.appendChild(st);

  /* tools */
  const tools = h(`<div class="card"><div class="card-title">Tools</div><div class="list">
    <div class="li tap" data-t="plates"><span class="ex-ico">${icon('dumbbell')}</span><div class="li-main"><div class="li-t">Plate calculator</div><div class="li-s">Which plates to load on each side</div></div>${icon('chevR')}</div>
    <div class="li tap" data-t="orm"><span class="ex-ico">${icon('calc')}</span><div class="li-main"><div class="li-t">1RM & percentage calculator</div><div class="li-s">Estimate your max and training weights</div></div>${icon('chevR')}</div>
    <div class="li tap" data-t="rank"><span class="ex-ico">${icon('trophy')}</span><div class="li-main"><div class="li-t">Rank simulator</div><div class="li-s">See what rank a lift would give you</div></div>${icon('chevR')}</div>
    <div class="li tap" data-t="warm"><span class="ex-ico">${icon('flame')}</span><div class="li-main"><div class="li-t">Warm-up builder</div><div class="li-s">Ramp-up sets for any working weight</div></div>${icon('chevR')}</div></div></div>`);
  $$('[data-t]', tools).forEach(r => r.onclick = () => Tools[r.dataset.t]());
  root.appendChild(tools);

  /* data */
  const data = h(`<div class="card"><div class="card-title">Your data</div>
    <p class="small muted" style="margin-bottom:12px">Everything is saved in this browser only — nothing is sent anywhere. Export a backup to move to another phone or browser.</p>
    <div class="grid-2"><button class="btn" id="pf-exp">${icon('download')} Export</button><button class="btn" id="pf-imp">${icon('upload')} Import</button></div>
    ${ws.length ? '' : `<button class="btn btn-ghost btn-block" id="pf-sample" style="margin-top:8px">Load 12 weeks of sample data</button>`}
    <input type="file" id="pf-file" accept=".json,application/json" class="hidden"></div>`);
  $('#pf-exp', data).onclick = () => {
    const blob = new Blob([Store.exportData()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ironrank-${Store.currentUser()}-${Store.todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup downloaded');
  };
  $('#pf-imp', data).onclick = () => $('#pf-file', data).click();
  $('#pf-file', data).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!(await confirmSheet('Replace your data?', 'Importing replaces all workouts and settings of this account with the backup file.', 'Import', true))) return;
    try { Store.importData(await f.text()); toast('Backup imported'); App.render(); } catch (err) { toast(esc(err.message)); }
  };
  const sb = $('#pf-sample', data); if (sb) sb.onclick = () => { Sample.load(); toast('Sample data loaded'); App.go('home'); };
  root.appendChild(data);

  /* install */
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!standalone) root.appendChild(h(`<div class="card small"><div class="card-title">Install as an app</div>
    <p class="muted">On iPhone: tap <b class="ink">Share</b> → <b class="ink">Add to Home Screen</b>. IronRank then opens full-screen like a normal app and works offline.</p></div>`));

  /* account */
  const acc = h(`<div class="card"><div class="card-title">Account</div><div class="stack" style="gap:8px">
    <button class="btn btn-block" id="pf-pass">${icon('gear')} Change passcode</button>
    <button class="btn btn-block" id="pf-out">Log out</button>
    <button class="btn btn-ghost btn-danger btn-block" id="pf-del">${icon('trash')} Delete account</button></div></div>`);
  $('#pf-out', acc).onclick = () => { Workout.stopRest(); App.logout(); };
  $('#pf-pass', acc).onclick = () => {
    const s = Sheet.open(`<div>${sheetHead('Change passcode')}<div class="form-error hidden"></div>
      <label class="field">Current passcode<input type="password" id="cp-o" autocomplete="current-password"></label>
      <label class="field">New passcode<input type="password" id="cp-n" autocomplete="new-password" minlength="4"></label>
      <button class="btn btn-primary btn-block" id="cp-s">Save</button></div>`);
    wireClose(s);
    $('#cp-s', s).onclick = async () => {
      try { await Store.changePass($('#cp-o', s).value, $('#cp-n', s).value); Sheet.close(); toast('Passcode changed'); }
      catch (e) { const er = $('.form-error', s); er.textContent = e.message; er.classList.remove('hidden'); }
    };
  };
  $('#pf-del', acc).onclick = async () => {
    if (await confirmSheet('Delete account?', `This permanently deletes <b>${esc(name)}</b> and every workout on this device. Export a backup first if you want to keep it.`, 'Delete forever', true)) {
      Workout.stopRest(); Store.deleteAccount(); App.logout(); toast('Account deleted');
    }
  };
  root.appendChild(acc);
  root.appendChild(h(`<p class="tiny muted" style="text-align:center">IronRank · free & open · no ads, no AI, no tracking</p>`));
};

/* ---------- tools ---------- */
const Tools = {
  plates() {
    const u = Store.units();
    const PL = u === 'kg' ? [[25, '#d03b3b'], [20, '#3987e5'], [15, '#fab219'], [10, '#0ca30c'], [5, '#e8e8e8'], [2.5, '#555'], [1.25, '#999']] : [[45, '#3987e5'], [35, '#fab219'], [25, '#0ca30c'], [10, '#e8e8e8'], [5, '#555'], [2.5, '#999']];
    const s = Sheet.open(`<div>${sheetHead('Plate calculator')}<div class="row"><label class="field grow">Target weight (${u})<input type="text" inputmode="decimal" id="pc-w" value="${u === 'kg' ? 100 : 225}"></label>
      <label class="field" style="flex:0 0 110px">Bar<select id="pc-b">${(u === 'kg' ? [20, 15, 10] : [45, 35, 25]).map(b => `<option>${b}</option>`).join('')}</select></label></div>
      <div class="plates" id="pc-v"></div><div id="pc-t" class="small muted" style="text-align:center"></div></div>`);
    wireClose(s);
    const calc = () => {
      const w = parseFloat($('#pc-w', s).value.replace(',', '.')) || 0, bar = +$('#pc-b', s).value;
      let side = (w - bar) / 2; const used = [];
      if (side < 0) { $('#pc-v', s).innerHTML = ''; $('#pc-t', s).textContent = 'Less than the empty bar.'; return; }
      for (const [pw, c] of PL) while (side >= pw - 1e-9) { used.push([pw, c]); side -= pw; }
      const loaded = bar + 2 * used.reduce((a, x) => a + x[0], 0);
      $('#pc-v', s).innerHTML = `<div class="barbar"></div><div class="sleeve"></div>` + used.map(([pw, c], i) => `<div class="pl" style="background:${c};height:${40 + pw / PL[0][0] * 70}px;width:${pw >= 10 ? 18 : 12}px">${pw}</div>`).join('');
      $('#pc-t', s).innerHTML = used.length ? `Per side: <b class="ink">${used.map(x => x[0]).join(' + ')}</b>${Math.abs(loaded - w) > 0.01 ? `<br>Closest possible: ${loaded} ${u}` : ''}` : 'Just the bar.';
    };
    $('#pc-w', s).oninput = calc; $('#pc-b', s).onchange = calc; calc();
  },
  orm() {
    const u = Store.units();
    const s = Sheet.open(`<div>${sheetHead('1RM calculator')}<div class="row"><label class="field grow">Weight (${u})<input type="text" inputmode="decimal" id="or-w" value="${u === 'kg' ? 80 : 185}"></label>
      <label class="field grow">Reps<input type="text" inputmode="numeric" id="or-r" value="5"></label></div><div id="or-o"></div></div>`);
    wireClose(s);
    const calc = () => {
      const w = parseFloat($('#or-w', s).value.replace(',', '.')) || 0, r = parseInt($('#or-r', s).value) || 0;
      const m = epley1RM(w, r);
      if (!m) { $('#or-o', s).innerHTML = ''; return; }
      const reps = { 100: 1, 95: 2, 90: 4, 85: 6, 80: 8, 75: 10, 70: 12, 65: 15, 60: 18 };
      $('#or-o', s).innerHTML = `<div class="card" style="text-align:center;margin-bottom:10px"><div class="small muted">Estimated one-rep max</div><div class="rank-name">${Store.round(m, 1)} ${u}</div></div>
        <table class="tbl"><thead><tr><th>%</th><th class="r">Weight</th><th class="r">≈ Reps</th></tr></thead><tbody>${Object.keys(reps).sort((a, b) => b - a).map(pc => `<tr><td>${pc}%</td><td class="r ink">${Store.round(m * pc / 100, 1)} ${u}</td><td class="r">${reps[pc]}</td></tr>`).join('')}</tbody></table>`;
    };
    $('#or-w', s).oninput = calc; $('#or-r', s).oninput = calc; calc();
  },
  rank() {
    let ex = EXERCISES_BY_ID['barbell-bench-press'];
    const u = Store.units();
    const s = Sheet.open(`<div>${sheetHead('Rank simulator', 'Try a lift and see where it would place you')}
      <button class="btn btn-block" id="rs-ex" style="justify-content:space-between;margin-bottom:12px"></button><div id="rs-in"></div><div id="rs-o"></div></div>`);
    wireClose(s);
    const draw = () => {
      $('#rs-ex', s).innerHTML = `<span>${esc(ex.name)}</span>${icon('chevR')}`;
      $('#rs-in', s).innerHTML = ex.type === 'w' ? `<div class="row"><label class="field grow">Weight (${u})<input type="text" inputmode="decimal" id="rs-w" value="${u === 'kg' ? 80 : 185}"></label><label class="field grow">Reps<input type="text" inputmode="numeric" id="rs-r" value="5"></label></div>`
        : ex.type === 't' ? `<label class="field">Seconds<input type="text" inputmode="numeric" id="rs-r" value="60"></label>` : `<label class="field">Reps<input type="text" inputmode="numeric" id="rs-r" value="10"></label>`;
      $$('#rs-in input', s).forEach(i => i.oninput = calc); calc();
    };
    const calc = () => {
      const p = Store.profile();
      const w = Store.toKg(parseFloat(($('#rs-w', s)?.value || '0').replace(',', '.')) || 0), r = parseInt($('#rs-r', s).value) || 0;
      const perf = performanceOfSet(ex, ex.type === 'w' ? { weight: w, reps: r } : ex.type === 't' ? { secs: r } : { reps: r });
      const ev = evaluateExercise(ex, perf, p.bodyweight, p.sex);
      const cur = Store.bestPerformances()[ex.id];
      const evc = cur ? evaluateExercise(ex, cur, p.bodyweight, p.sex) : null;
      $('#rs-o', s).innerHTML = ev ? `<div class="card" style="text-align:center"><div class="small muted">This lift would rank</div>
        <div class="rank-name" style="color:${ev.rank.color};margin:4px 0">${ev.rank.name}</div>
        <div class="bar gold" style="margin:10px 0 6px"><i style="width:${(nextRankProgress(ev.score) * 100).toFixed(0)}%"></i></div>
        <div class="small muted">${ev.rankIdx < 5 ? `Next: ${RANKS[ev.rankIdx + 1].name} at ${ev.kind === 'w' ? Store.fmtW(ev.targets[ev.rankIdx]) + ' 1RM' : ev.targets[ev.rankIdx] + (ex.type === 't' ? 's' : ' reps')}` : 'Elite!'}
        ${evc ? `<br>Your current: ${RANKS[evc.rankIdx].name} (${fmtPerf(ex, cur)})` : ''}</div></div>` : `<div class="empty small">Enter a lift to see its rank.</div>`;
    };
    $('#rs-ex', s).onclick = () => pickExercise(x => { if (!x.std) { toast('That exercise has no strength standard'); return; } ex = x; draw(); }, { title: 'Pick a ranked exercise' });
    draw();
  },
  warm() {
    const u = Store.units();
    const s = Sheet.open(`<div>${sheetHead('Warm-up builder')}<label class="field">Working weight (${u})<input type="text" inputmode="decimal" id="wu-w" value="${u === 'kg' ? 100 : 225}"></label><div id="wu-o"></div></div>`);
    wireClose(s);
    const calc = () => {
      const w = parseFloat($('#wu-w', s).value.replace(',', '.')) || 0;
      const bar = u === 'kg' ? 20 : 45, step = u === 'kg' ? 2.5 : 5;
      const rows = [['Empty bar', bar, '10'], ['40%', w * 0.4, '5'], ['60%', w * 0.6, '3'], ['80%', w * 0.8, '2'], ['90%', w * 0.9, '1']]
        .map(([n, x, r]) => [n, Math.max(bar, Math.round(x / step) * step), r]);
      $('#wu-o', s).innerHTML = w > bar ? `<table class="tbl"><thead><tr><th>Step</th><th class="r">Weight</th><th class="r">Reps</th></tr></thead><tbody>${rows.map(([n, x, r]) => `<tr><td>${n}</td><td class="r ink">${x} ${u}</td><td class="r">${r}</td></tr>`).join('')}
        <tr><td class="ink"><b>Working sets</b></td><td class="r ink"><b>${w} ${u}</b></td><td class="r">—</td></tr></tbody></table><p class="tiny muted" style="margin-top:8px">Rest about a minute between warm-up sets. Warm-ups don't count toward ranks or XP.</p>` : '';
    };
    $('#wu-w', s).oninput = calc; calc();
  }
};

/* ---------- sample data (12 weeks, 3 days/week, steady progression) ---------- */
const Sample = {
  load() {
    const plan = [
      { day: 0, name: 'Push & Pull', items: [['barbell-bench-press', 50, 1.5, 3, 5], ['barbell-row', 45, 1.25, 3, 8], ['overhead-press', 30, 0.75, 3, 5], ['dumbbell-curl', 10, 0.25, 2, 10], ['cable-pushdown-rope', 20, 0.5, 2, 12]] },
      { day: 2, name: 'Legs', items: [['back-squat', 60, 2.5, 3, 5], ['romanian-deadlift', 50, 1.5, 3, 8], ['leg-press', 100, 3, 3, 10], ['standing-calf-raise-machine', 40, 1, 3, 12], ['plank', 0, 0, 3, 0]] },
      { day: 4, name: 'Full Body', items: [['conventional-deadlift', 80, 2.5, 2, 5], ['pull-up', 0, 0, 3, 0], ['incline-dumbbell-press', 16, 0.5, 3, 8], ['lat-pulldown-wide', 40, 1, 3, 10], ['hanging-knee-raise', 0, 0, 3, 0]] }
    ];
    const r25 = x => Math.round(x / 2.5) * 2.5;
    const today = Store.todayStr();
    const start = Store.dateOffset(Store.weekStart(today), -7 * 12);
    for (let wk = 0; wk <= 12; wk++) for (const d of plan) {
      const date = Store.dateOffset(start, wk * 7 + d.day);
      if (date >= today) continue;
      const entries = d.items.filter(([id]) => EXERCISES_BY_ID[id]).map(([id, w0, inc, sets, reps]) => {
        const ex = EXERCISES_BY_ID[id], s = [];
        if (ex.type === 'w' && ex.equip === 'barbell' && wk % 2 === 0) s.push({ weight: r25((w0 + inc * wk) * 0.5), reps: 8, type: 'w' });
        for (let i = 0; i < sets; i++) {
          if (ex.type === 'w') s.push({ weight: ex.equip === 'dumbbell' ? Math.round(w0 + inc * wk) : r25(w0 + inc * wk), reps });
          else if (ex.type === 'bw') s.push({ reps: Math.min(4 + Math.floor(wk / 2), 15) + (i === 0 ? 1 : 0) });
          else if (ex.type === 't') s.push({ secs: 40 + wk * 8 });
        }
        return { exId: id, sets: s };
      });
      const end = new Date(date + 'T18:55:00').getTime();
      Store.addWorkout({ date, name: d.name, entries, duration: 3000 + ((wk * 7 + d.day) % 5) * 300, endedAt: end });
    }
    const bw0 = Store.profile().bodyweight;
    for (let wk = 0; wk <= 12; wk += 2) { const d = Store.dateOffset(start, wk * 7); if (d <= today) Store.logBodyweight(d, Store.round(bw0 - 1.5 + wk * 0.12, 1)); }
    Store.logBodyweight(today, bw0);
  }
};
