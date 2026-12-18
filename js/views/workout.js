/* ============================================================
   Workout tab: routines, programs, history and the live session
   ============================================================ */

const Workout = (() => {
  const A = () => Store.active();
  const persist = () => Store.setActive(A());
  const LB = 0.45359237;
  const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  const toDisp = kg => kg == null ? null : Store.round(Store.fromKg(kg), 2);
  const defaultName = () => { const hr = new Date().getHours(); return hr < 11 ? 'Morning workout' : hr < 17 ? 'Afternoon workout' : 'Evening workout'; };

  /* ---------- starting sessions ---------- */
  function start(name, items, opts = {}) {
    if (A()) { toast('Finish or discard the current workout first'); App.go('workout'); return; }
    const entries = items.filter(([id]) => EXERCISES_BY_ID[id]).map(([exId, n, reps]) => ({ exId, target: reps || null, sets: Array.from({ length: n || 3 }, () => ({ done: false })) }));
    Store.setActive({ name: name || defaultName(), date: Store.todayStr(), startedAt: Date.now(), mode: 'live', units: Store.units(), editingId: null, notes: '', entries });
    App.go('workout', { force: true });
  }
  function fromWorkout(w, mode) {
    return w.entries.map(en => ({ exId: en.exId, note: en.note || '', sets: en.sets.map(s => ({
      ...(s.weight != null ? { weight: toDisp(s.weight) } : {}), ...(s.reps != null ? { reps: s.reps } : {}),
      ...(s.secs != null ? { secs: s.secs } : {}), ...(s.mins != null ? { mins: s.mins } : {}), ...(s.km != null ? { km: s.km } : {}),
      ...(s.type ? { type: s.type } : {}), done: mode === 'edit' })) }));
  }
  function edit(id) {
    if (A()) { toast('Finish or discard the current workout first'); App.go('workout'); return; }
    const w = Store.workout(id);
    Store.setActive({ name: w.name || '', date: w.date, startedAt: Date.now(), mode: 'edit', units: Store.units(), editingId: id, notes: w.notes || '', entries: fromWorkout(w, 'edit') });
    Sheet.closeAll(); App.go('workout', { force: true });
  }
  function repeat(id) {
    const w = Store.workout(id);
    start(w.name, []);
    const a = A(); if (!a) return;
    a.entries = w.entries.map(en => ({ exId: en.exId, sets: en.sets.map(s => ({ ...(s.type ? { type: s.type } : {}), done: false })) }));
    persist(); Sheet.closeAll(); App.render();
  }
  function logPast() {
    if (A()) { toast('Finish or discard the current workout first'); return; }
    const s = Sheet.open(`<div>${sheetHead('Log a past workout', 'Add a session you did not track live')}
      <label class="field">Date<input type="date" id="lp-d" max="${Store.todayStr()}" value="${Store.dateOffset(Store.todayStr(), -1)}"></label>
      <label class="field">Name<input id="lp-n" placeholder="e.g. Push day"></label>
      <button class="btn btn-primary btn-block" id="lp-go">Continue</button></div>`);
    wireClose(s);
    $('#lp-go', s).onclick = () => {
      const d = $('#lp-d', s).value; if (!d) return;
      Store.setActive({ name: $('#lp-n', s).value.trim() || 'Workout', date: d, startedAt: Date.now(), mode: 'edit', units: Store.units(), editingId: null, notes: '', entries: [] });
      Sheet.close(); App.go('workout', { force: true });
    };
  }

  /* ---------- routine helpers ---------- */
  function allRoutines() {
    const out = Store.templates().map(t => ({ name: t.name, items: t.items, tpl: true }));
    for (const p of PROGRAMS) for (const d of p.days) out.push({ name: d.name, items: d.items, prog: p.id });
    return out;
  }
  function suggest() {
    const rec = Store.recovery(), ws = Store.workouts();
    if (!ws.length) { const d = PROGRAMS[0].days[0]; return { name: d.name, items: d.items, why: 'A balanced first session that hits every major muscle group.' }; }
    const recent = ws.slice(-6).map(w => (w.name || '').toLowerCase());
    const last = recent[recent.length - 1];
    let best = null;
    for (const r of allRoutines()) {
      const mus = [...new Set(r.items.flatMap(([id]) => EXERCISES_BY_ID[id]?.p || []))].filter(m => m !== 'cardio');
      if (!mus.length) continue;
      let score = mus.reduce((a, m) => a + rec[m], 0) / mus.length;
      if (r.tpl) score += 0.08;
      if (r.prog && PROGRAMS.find(p => p.id === r.prog).days.some(d => recent.includes(d.name.toLowerCase()))) score += 0.1;
      if (r.name.toLowerCase() === last) score -= 0.3;
      if (!best || score > best.score) best = { ...r, score, mus };
    }
    if (!best) return null;
    const fresh = best.mus.filter(m => rec[m] >= 0.85).slice(0, 3).map(m => MUSCLES[m].name);
    best.why = fresh.length ? `${fresh.join(', ')} ${fresh.length > 1 ? 'are' : 'is'} fully recovered and ready to train.` : 'The best fit for how recovered you are right now.';
    return best;
  }

  /* ---------- summary rows / detail ---------- */
  function summaryRow(w) {
    const t = Store.workoutVolume(w);
    const exs = w.entries.map(en => EXERCISES_BY_ID[en.exId]).filter(Boolean);
    return `<div class="row between"><div class="li-t">${esc(w.name || 'Workout')}</div><div class="small muted">${relDay(w.date)}</div></div>
      <div class="row small muted" style="gap:14px;margin:4px 0 6px">${w.duration ? `<span>${icon('timer')} ${fmtDurWords(w.duration)}</span>` : ''}<span>${t.sets} sets</span>${t.volume ? `<span>${Store.fmtW(t.volume, 0)}</span>` : ''}</div>
      <div class="small" style="color:var(--ink-2)">${exs.slice(0, 4).map(ex => esc(ex.name)).join(' · ')}${exs.length > 4 ? ` <span class="muted">+${exs.length - 4} more</span>` : ''}</div>`;
  }
  function showDetail(id) {
    const w = Store.workout(id); if (!w) return;
    const t = Store.workoutVolume(w);
    const prIds = new Set(Store.prEvents().filter(p => p.wid === id && !p.first).map(p => p.ex.id));
    const s = Sheet.open(`<div>${sheetHead(esc(w.name || 'Workout'), fmtDate(w.date, { weekday: 'long', month: 'long', day: 'numeric' }))}
      <div class="grid-2" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
        <div class="stat"><div class="stat-v">${w.duration ? fmtDurWords(w.duration) : '—'}</div><div class="stat-l">Duration</div></div>
        <div class="stat"><div class="stat-v">${t.sets}</div><div class="stat-l">Sets</div></div>
        <div class="stat"><div class="stat-v">${compact(Store.fromKg(t.volume))}</div><div class="stat-l">Volume ${Store.units()}</div></div></div>
      ${w.notes ? `<div class="card small" style="margin-bottom:12px">${esc(w.notes)}</div>` : ''}
      <div class="list">${w.entries.map(en => { const ex = EXERCISES_BY_ID[en.exId]; if (!ex) return ''; return `<div class="li tap" data-ex="${ex.id}"><div class="li-main">
        <div class="li-t">${esc(ex.name)} ${prIds.has(ex.id) ? '<span class="chip" style="background:var(--gold-soft);color:var(--gold)">PR</span>' : ''}</div>
        <div class="li-s" style="white-space:normal">${en.sets.map(x => (x.type === 'w' ? '<span style="color:var(--warning)">W</span> ' : '') + setLabel(ex, x)).join(' · ')}</div>${en.note ? `<div class="tiny muted">📝 ${esc(en.note)}</div>` : ''}</div></div>`; }).join('')}</div>
      <div class="grid-2" style="margin-top:14px"><button class="btn" id="wd-rep">${icon('play')} Repeat</button><button class="btn" id="wd-edit">${icon('edit')} Edit</button>
      <button class="btn" id="wd-tpl">${icon('copy')} Save as routine</button><button class="btn btn-danger" id="wd-del">${icon('trash')} Delete</button></div></div>`);
    wireClose(s);
    $$('[data-ex]', s).forEach(r => r.onclick = () => openExercise(r.dataset.ex));
    $('#wd-rep', s).onclick = () => repeat(id);
    $('#wd-edit', s).onclick = () => edit(id);
    $('#wd-tpl', s).onclick = () => { saveAsRoutine(w); };
    $('#wd-del', s).onclick = async () => {
      if (await confirmSheet('Delete workout?', 'This removes it from your history, ranks and body map.', 'Delete', true)) {
        Store.deleteWorkout(id); Sheet.closeAll(); toast('Workout deleted'); App.render();
      }
    };
  }
  function saveAsRoutine(w) {
    const items = w.entries.map(en => {
      const ws = en.sets.filter(s => s.type !== 'w');
      const reps = ws.map(s => s.reps || s.secs).filter(Boolean);
      return [en.exId, Math.max(1, ws.length), reps.length ? Math.round(reps.reduce((a, b) => a + b, 0) / reps.length) : null];
    });
    editRoutine({ name: w.name || 'My routine', items });
  }

  /* ---------- routine editor ---------- */
  function editRoutine(t) {
    const r = { id: t?.id, name: t?.name || '', items: (t?.items || []).map(x => [...x]) };
    const s = Sheet.open(`<div>${sheetHead(r.id ? 'Edit routine' : 'New routine')}
      <label class="field">Name<input id="re-n" value="${esc(r.name)}" placeholder="e.g. Push day"></label>
      <div id="re-list" class="list"></div>
      <button class="btn btn-block" id="re-add" style="margin:10px 0">${icon('plus')} Add exercise</button>
      <div class="row">${r.id ? `<button class="btn btn-danger" id="re-del">${icon('trash')}</button>` : ''}<button class="btn btn-primary grow" id="re-save">Save routine</button></div></div>`);
    wireClose(s);
    const list = $('#re-list', s);
    const draw = () => {
      list.innerHTML = r.items.length ? '' : `<div class="empty small">No exercises yet.</div>`;
      r.items.forEach((it, i) => {
        const ex = EXERCISES_BY_ID[it[0]]; if (!ex) return;
        const row = h(`<div class="li" style="gap:8px"><div class="li-main"><div class="li-t">${esc(ex.name)}</div>
          <div class="row small muted" style="gap:6px;margin-top:4px"><input type="text" inputmode="numeric" value="${it[1]}" style="width:52px;min-height:34px;padding:4px;text-align:center" data-k="1"> sets ×
          <input type="text" inputmode="numeric" value="${it[2] ?? ''}" placeholder="—" style="width:52px;min-height:34px;padding:4px;text-align:center" data-k="2"> ${ex.type === 't' ? 'sec' : ex.type === 'c' ? 'min' : 'reps'}</div></div>
          <button class="icon-btn" data-a="up" aria-label="Move up">${icon('up')}</button><button class="icon-btn" data-a="rm" aria-label="Remove">${icon('x')}</button></div>`);
        $$('input', row).forEach(inp => inp.oninput = () => { const v = parseInt(inp.value); it[+inp.dataset.k] = isFinite(v) ? v : (inp.dataset.k === '1' ? 1 : null); });
        $('[data-a=up]', row).onclick = () => { if (i) { [r.items[i - 1], r.items[i]] = [r.items[i], r.items[i - 1]]; draw(); } };
        $('[data-a=rm]', row).onclick = () => { r.items.splice(i, 1); draw(); };
        list.appendChild(row);
      });
    };
    $('#re-add', s).onclick = () => pickExercise(ex => { r.items.push([ex.id, 3, ex.type === 't' ? 30 : ex.type === 'c' ? 20 : 10]); draw(); });
    $('#re-save', s).onclick = () => {
      r.name = $('#re-n', s).value.trim();
      if (!r.name) { toast('Give the routine a name'); return; }
      if (!r.items.length) { toast('Add at least one exercise'); return; }
      Store.saveTemplate({ id: r.id, name: r.name, items: r.items });
      Sheet.closeAll(); toast('Routine saved'); if (App.tab === 'workout' && !A()) App.render();
    };
    if (r.id) $('#re-del', s).onclick = async () => {
      if (await confirmSheet('Delete routine?', `“${esc(r.name)}” will be removed. Your logged workouts stay.`, 'Delete', true)) { Store.deleteTemplate(r.id); Sheet.closeAll(); App.render(); }
    };
    draw();
  }
  function openProgram(p) {
    const s = Sheet.open(`<div>${sheetHead(esc(p.name), `${p.level} · ${p.freq}`)}<p class="muted" style="margin-bottom:12px">${esc(p.desc)}</p>
      ${p.days.map((d, i) => `<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:6px"><h3>${esc(d.name)}</h3><button class="btn btn-primary btn-sm" data-d="${i}">${icon('play')} Start</button></div>
        ${d.items.map(([id, n, r]) => `<div class="row between small" style="padding:3px 0"><span class="ink">${esc(EXERCISES_BY_ID[id].name)}</span><span class="muted">${n} × ${r}${EXERCISES_BY_ID[id].type === 't' ? 's' : ''}</span></div>`).join('')}</div>`).join('')}
      <button class="btn btn-block" id="pg-copy">${icon('copy')} Copy to my routines</button></div>`);
    wireClose(s);
    $$('[data-d]', s).forEach(b => b.onclick = () => { const d = p.days[+b.dataset.d]; Sheet.closeAll(); start(d.name, d.items); });
    $('#pg-copy', s).onclick = () => { p.days.forEach(d => Store.saveTemplate({ name: d.name, items: d.items.map(x => [...x]) })); Sheet.closeAll(); toast(`${p.days.length} routines added`); App.render(); };
  }

  /* ---------- rest timer ---------- */
  const rest = { end: 0, total: 0, iv: null, el: null };
  let actx = null;
  function beep() {
    try {
      actx ||= new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22].forEach(t => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.18);
        o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2);
      });
    } catch { /* audio unavailable */ }
    navigator.vibrate && navigator.vibrate([180, 80, 180]);
  }
  function unlockAudio() { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.state === 'suspended' && actx.resume(); } catch { } }
  function startRest(secs) {
    if (!secs) return;
    rest.total = secs; rest.end = Date.now() + secs * 1000;
    if (!rest.el) {
      rest.el = h(`<div class="rest"><div class="rest-inner"><div class="rest-fill"></div>${icon('timer')}<div class="rest-time">0:00</div><div class="grow small muted">Rest</div>
        <button class="btn btn-sm" data-r="-15">−15</button><button class="btn btn-sm" data-r="15">+15</button><button class="btn btn-sm btn-primary" data-r="skip">Skip</button></div></div>`);
      $$('[data-r]', rest.el).forEach(b => b.onclick = () => {
        if (b.dataset.r === 'skip') return stopRest();
        const d = +b.dataset.r; rest.end += d * 1000; rest.total = Math.max(1, rest.total + d); tickRest();
      });
      document.body.appendChild(rest.el);
    }
    clearInterval(rest.iv); rest.iv = setInterval(tickRest, 250); tickRest();
  }
  function tickRest() {
    const left = (rest.end - Date.now()) / 1000;
    if (left <= 0) { stopRest(); beep(); toast('Rest over — next set 💪'); return; }
    $('.rest-time', rest.el).textContent = fmtDur(Math.ceil(left));
    $('.rest-fill', rest.el).style.width = (100 * (1 - left / rest.total)) + '%';
  }
  function stopRest() { clearInterval(rest.iv); rest.iv = null; rest.el?.remove(); rest.el = null; }

  /* ---------- finishing ---------- */
  const filled = (ex, s) => ex.type === 'w' ? (s.reps > 0) : ex.type === 'bw' ? s.reps > 0 : ex.type === 't' ? s.secs > 0 : s.mins > 0;
  function scoresFrom(best) {
    const p = Store.profile(), out = {};
    for (const id in best) { const ev = evaluateExercise(EXERCISES_BY_ID[id], best[id], p.bodyweight, p.sex); if (ev) out[id] = ev; }
    return out;
  }
  function choose(title, body, options) {
    return new Promise(res => {
      let done = false;
      const s = Sheet.open(`<div><h2 style="margin-bottom:8px">${title}</h2><p class="muted" style="margin-bottom:16px">${body}</p>
        <div class="stack" style="gap:8px">${options.map((o, i) => `<button class="btn btn-block ${o.cls || ''}" data-i="${i}">${o.label}</button>`).join('')}</div></div>`, { onClose: () => { if (!done) res(null); } });
      $$('[data-i]', s).forEach(b => b.onclick = () => { done = true; Sheet.close(); res(options[+b.dataset.i].v); });
    });
  }
  async function finish() {
    const a = A(), isEdit = a.mode === 'edit';
    const toKg = v => v == null ? undefined : Store.round(a.units === 'lb' ? v * LB : v, 3);
    let unchecked = 0, checked = 0;
    for (const en of a.entries) { const ex = EXERCISES_BY_ID[en.exId]; for (const s of en.sets) if (filled(ex, s)) s.done ? checked++ : unchecked++; }
    let include = isEdit;
    if (!isEdit && unchecked) {
      const v = await choose(`${unchecked} set${unchecked > 1 ? 's are' : ' is'} not checked`, 'You filled these in but did not tick them off. Should they count?',
        [{ label: 'Count them', v: 'yes', cls: 'btn-primary' }, { label: 'Leave them out', v: 'no' }, { label: 'Keep logging', v: null, cls: 'btn-ghost' }]);
      if (!v) return; include = v === 'yes';
    }
    if (!checked && !(include && unchecked)) {
      if (await confirmSheet('Nothing logged yet', 'There are no completed sets. Discard this workout?', 'Discard', true)) discard(true);
      return;
    }
    const entries = a.entries.map(en => {
      const ex = EXERCISES_BY_ID[en.exId];
      const sets = en.sets.filter(s => filled(ex, s) && (s.done || include)).map(s => {
        const o = {};
        if (ex.type === 'w' || ex.type === 'bw') { if (s.weight != null && (ex.type === 'w' || s.weight)) o.weight = toKg(s.weight) || 0; o.reps = s.reps; }
        if (ex.type === 't') { o.secs = s.secs; if (s.weight) o.weight = toKg(s.weight); }
        if (ex.type === 'c') { o.mins = s.mins; if (s.km) o.km = s.km; }
        if (s.type) o.type = s.type;
        return o;
      });
      return { exId: en.exId, sets, ...(en.note ? { note: en.note } : {}) };
    }).filter(en => en.sets.length);

    const exclude = a.editingId || '__none__';
    const bestBefore = Store.bestPerformances(exclude);
    const evBefore = scoresFrom(bestBefore);
    const xpBefore = Store.muscleStats(exclude).xp;
    const ovBefore = overallRank(Object.fromEntries(Object.entries(evBefore).map(([k, v]) => [k, v.score])));

    let w;
    if (a.editingId) {
      const old = Store.workout(a.editingId);
      w = { ...old, name: a.name.trim() || 'Workout', date: a.date, notes: a.notes || '', entries };
      Store.updateWorkout(w);
    } else {
      w = { name: a.name.trim() || 'Workout', date: a.date, notes: a.notes || '', entries,
        ...(a.mode === 'live' ? { duration: Math.round((Date.now() - a.startedAt) / 1000), endedAt: Date.now() } : {}) };
      w = Store.addWorkout(w);
    }
    Store.setActive(null); stopRest();

    const evAfter = scoresFrom(Store.bestPerformances());
    const xpAfter = Store.muscleStats().xp;
    const ovAfter = overallRank(Store.exerciseScores());
    const prs = [], rankUps = [];
    for (const en of entries) {
      const ex = EXERCISES_BY_ID[en.exId]; if (ex.type === 'c') continue;
      const top = Math.max(...en.sets.filter(s => s.type !== 'w').map(s => performanceOfSet(ex, s)), 0);
      if (bestBefore[en.exId] && top > bestBefore[en.exId]) prs.push({ ex, top, prev: bestBefore[en.exId] });
      const rb = evBefore[en.exId]?.rankIdx || 0, ra = evAfter[en.exId]?.rankIdx || 0;
      if (ra > rb) rankUps.push({ ex, from: rb, to: ra });
    }
    const gains = Object.keys(MUSCLES).map(m => ({ m, d: (xpAfter[m] || 0) - (xpBefore[m] || 0), before: xpBefore[m] || 0, after: xpAfter[m] || 0 }))
      .filter(g => g.d > 0.5).sort((x, y) => y.d - x.d);
    App.go(isEdit ? 'workout' : 'home', { force: true });
    summary(w, { prs, rankUps, gains, ovBefore, ovAfter, edited: !!a.editingId });
  }
  function summary(w, r) {
    const t = Store.workoutVolume(w);
    const big = r.ovAfter.rankIdx > r.ovBefore.rankIdx;
    const s = Sheet.open(`<div><div style="text-align:center;padding:6px 0 14px"><div style="font-size:2.6rem">${big || r.rankUps.length ? '🏆' : r.prs.length ? '🔥' : '✅'}</div>
      <h2>${r.edited ? 'Workout updated' : 'Workout complete!'}</h2><div class="muted small">${esc(w.name)} · ${relDay(w.date)}</div></div>
      <div class="grid-2" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
        <div class="stat"><div class="stat-v">${w.duration ? fmtDurWords(w.duration) : '—'}</div><div class="stat-l">Duration</div></div>
        <div class="stat"><div class="stat-v">${t.sets}</div><div class="stat-l">Sets</div></div>
        <div class="stat"><div class="stat-v">${compact(Store.fromKg(t.volume))}</div><div class="stat-l">Volume ${Store.units()}</div></div></div>
      ${big ? `<div class="card" style="margin-bottom:12px;border-color:${r.ovAfter.rank.color}"><div class="card-title">Overall rank up</div><div class="row">${rankBadge(r.ovBefore.rankIdx)} ${icon('chevR')} ${rankBadge(r.ovAfter.rankIdx)}</div></div>` : ''}
      ${r.rankUps.length ? `<div class="card" style="margin-bottom:12px"><div class="card-title">Lift rank ups</div>${r.rankUps.map(u => `<div class="row between" style="padding:4px 0"><span class="ink small">${esc(u.ex.name)}</span><span>${rankBadge(u.to)}</span></div>`).join('')}</div>` : ''}
      ${r.prs.length ? `<div class="card" style="margin-bottom:12px"><div class="card-title">Personal records</div>${r.prs.map(p => `<div class="row between" style="padding:4px 0"><span class="ink small">🏆 ${esc(p.ex.name)}</span><span class="small"><b class="ink">${fmtPerf(p.ex, p.top)}</b> <span class="good">+${p.ex.type === 'w' ? Store.fmtNum(p.top - p.prev) : Math.round(p.top - p.prev)}</span></span></div>`).join('')}</div>` : ''}
      ${r.gains.length ? `<div class="card" style="margin-bottom:12px"><div class="card-title">Muscle XP gained</div>${r.gains.slice(0, 8).map(g => {
        const lb = muscleLevelFor(g.before), la = muscleLevelFor(g.after);
        return `<div style="padding:5px 0"><div class="row between small"><span class="ink">${MUSCLES[g.m].name}${la.idx > lb.idx ? ` <span class="chip" style="background:${la.color};color:#111">Level up → ${la.name}</span>` : ''}</span><span class="good">+${Math.round(g.d)} XP</span></div>
          <div class="bar thin" style="margin-top:4px"><i style="width:${(la.progress * 100).toFixed(0)}%;background:${muscleColor(g.after)}"></i></div></div>`; }).join('')}</div>` : ''}
      <div class="row"><button class="btn grow" id="sm-tpl">${icon('copy')} Save as routine</button><button class="btn btn-primary grow" data-close>Done</button></div></div>`);
    wireClose(s);
    $('#sm-tpl', s).onclick = () => saveAsRoutine(w);
  }
  async function discard(skipConfirm) {
    const a = A();
    if (!skipConfirm && !(await confirmSheet(a.mode === 'edit' && a.editingId ? 'Discard changes?' : 'Discard workout?', a.mode === 'edit' && a.editingId ? 'The saved workout stays as it was.' : 'Everything logged in this session will be lost.', 'Discard', true))) return;
    Store.setActive(null); stopRest(); App.render();
  }

  /* ---------- live session view ---------- */
  function renderSession(root) {
    const a = A(), isEdit = a.mode === 'edit';
    const u = a.units;
    const bestBefore = Store.bestPerformances(a.editingId || '__none__');
    const sessionBest = {};

    const top = h(`<div class="wk-top"><div class="row"><div class="grow"><input class="wk-name" id="wk-n" value="${esc(a.name)}" aria-label="Workout name">
      <div class="wk-meta">${isEdit ? `<input type="date" id="wk-d" value="${a.date}" max="${Store.todayStr()}" style="min-height:0;padding:2px 6px;width:auto;font-size:.82rem">` : `<span>${icon('timer')} <b id="wk-el">0:00</b></span>`}
      <span><b id="wk-sets">0</b> sets</span><span><b id="wk-vol">0</b> ${u}</span></div></div>
      ${isEdit ? '' : `<button class="icon-btn" id="wk-rest" aria-label="Rest timer">${icon('timer')}</button>`}
      <button class="btn ${isEdit ? 'btn-primary' : 'btn-good'} btn-sm" id="wk-fin">${isEdit ? 'Save' : 'Finish'}</button></div></div>`);
    root.appendChild(top);
    $('#wk-n', top).oninput = e => { a.name = e.target.value; persist(); };
    if (isEdit) $('#wk-d', top).onchange = e => { if (e.target.value) { a.date = e.target.value; persist(); } };
    $('#wk-fin', top).onclick = finish;
    if (!isEdit) {
      const el = $('#wk-el', top);
      const tick = () => el.textContent = fmtDur((Date.now() - a.startedAt) / 1000);
      tick(); const iv = setInterval(tick, 1000); Views.cleanup = () => clearInterval(iv);
      $('#wk-rest', top).onclick = () => {
        const cur = Store.profile().restSecs;
        const opts = [0, 60, 90, 120, 150, 180, 240, 300];
        const s = Sheet.open(`<div>${sheetHead('Rest timer', 'Starts automatically when you tick off a set')}
          <div class="grid-2" style="grid-template-columns:repeat(4,1fr)">${opts.map(o => `<button class="btn ${o === cur ? 'btn-primary' : ''}" data-s="${o}">${o ? fmtDur(o) : 'Off'}</button>`).join('')}</div></div>`);
        wireClose(s);
        $$('[data-s]', s).forEach(b => b.onclick = () => { Store.profile().restSecs = +b.dataset.s; Store.save(); Sheet.close(); toast(+b.dataset.s ? `Rest timer: ${fmtDur(+b.dataset.s)}` : 'Rest timer off'); });
      };
    }
    const totals = () => {
      let n = 0, v = 0;
      for (const en of a.entries) { const ex = EXERCISES_BY_ID[en.exId]; for (const s of en.sets) if ((s.done || isEdit) && s.type !== 'w' && filled(ex, s)) { n++; v += (s.weight || 0) * (ex.type === 'w' ? s.reps || 0 : 0); } }
      $('#wk-sets', top).textContent = n; $('#wk-vol', top).textContent = compact(v);
    };

    if (!a.entries.length) root.appendChild(h(`<div class="empty"><div class="e">🏋️</div><div class="ink" style="font-weight:700">Add your first exercise</div>Search ${EXERCISES.length} exercises or pick from recent ones.</div>`));

    a.entries.forEach((en, ei) => {
      const ex = EXERCISES_BY_ID[en.exId]; if (!ex) return;
      const last = Store.lastSessionSets(en.exId, a.editingId);
      const prev = last ? last.sets : [];
      const ev = bestBefore[ex.id] ? evaluateExercise(ex, bestBefore[ex.id], Store.profile().bodyweight, Store.profile().sex) : null;
      const card = h(`<div class="exc"><div class="exc-head"><div class="grow"><div class="exc-name">${esc(ex.name)}</div>
        <div class="exc-sub">${ex.p.map(m => MUSCLES[m].name).join(', ')}${ev ? ` · ${RANKS[ev.rankIdx].name}` : ''}${bestBefore[ex.id] && ex.type !== 'c' ? ` · best ${fmtPerf(ex, bestBefore[ex.id])}` : ''}</div></div>
        <button class="icon-btn" data-menu aria-label="Exercise options">${icon('more')}</button></div>
        ${en.note != null && en.note !== '' || en.showNote ? `<input class="exc-note" placeholder="Note (seat height, grip, how it felt…)" value="${esc(en.note || '')}">` : ''}
        <table class="sets"><thead><tr><th style="width:36px">Set</th><th>Previous</th>${cols(ex, u).map(c => `<th style="width:${ex.type === 'c' || ex.type === 't' ? 76 : 64}px">${c.h}</th>`).join('')}${isEdit ? '' : '<th style="width:42px"></th>'}</tr></thead><tbody></tbody></table>
        <button class="add-set">${icon('plus')} Add set</button></div>`);
      $('.exc-name', card).onclick = () => openExercise(ex.id);
      const note = $('.exc-note', card); if (note) note.oninput = () => { en.note = note.value; persist(); };
      $('[data-menu]', card).onclick = () => exerciseMenu(en, ei);
      $('.add-set', card).onclick = () => {
        const lastSet = en.sets[en.sets.length - 1];
        const ns = { done: false };
        if (lastSet) for (const k of ['weight', 'reps', 'secs', 'mins', 'km']) if (lastSet[k] != null) ns[k] = lastSet[k];
        if (lastSet?.type === 'd') ns.type = 'd';
        en.sets.push(ns); persist(); App.render();
      };
      const tb = $('tbody', card);
      let wn = 0;
      en.sets.forEach((s, si) => {
        if (s.type !== 'w') wn++;
        const p = prev[si];
        const tagTxt = s.type === 'w' ? 'W' : s.type === 'd' ? 'D' : s.type === 'f' ? 'F' : wn;
        const tr = h(`<tr class="set ${s.done && !isEdit ? 'done' : ''}"><td><button class="set-tag ${s.type ? 't-' + s.type : ''}" aria-label="Set type">${tagTxt}</button></td>
          <td class="prev">${p ? prevLabel(ex, p) : '—'}</td>
          ${cols(ex, u).map(c => `<td><input type="text" inputmode="${c.int ? 'numeric' : 'decimal'}" data-k="${c.k}" value="${s[c.k] ?? ''}" placeholder="${placeholder(ex, c.k, p, en) ?? ''}" aria-label="${c.h}"></td>`).join('')}
          ${isEdit ? '' : `<td><button class="chk ${s.done ? 'on' : ''}" aria-label="Complete set">${icon('check')}</button></td>`}</tr>`);
        const info = h(`<tr><td colspan="6"><div class="set-info"></div></td></tr>`);
        const showInfo = () => {
          const el = $('.set-info', info);
          if (!(s.done || isEdit) || !filled(ex, s) || s.type === 'w' || ex.type === 'c') { el.innerHTML = ''; return; }
          const sv = { ...s, weight: s.weight != null ? (u === 'lb' ? s.weight * LB : s.weight) : s.weight };
          const perf = performanceOfSet(ex, sv);
          const isPR = bestBefore[ex.id] && perf > bestBefore[ex.id] && perf >= (sessionBest[ex.id] || 0);
          if (perf > (sessionBest[ex.id] || 0)) sessionBest[ex.id] = perf;
          el.innerHTML = (isPR ? '<span class="gold" style="font-weight:800">🏆 New PR · </span>' : '') + (ex.type === 'w' ? `e1RM ${Store.fmtW(perf)}` : '');
        };
        $$('input', tr).forEach(inp => {
          inp.oninput = () => { const v = num(inp.value); if (v == null) delete s[inp.dataset.k]; else s[inp.dataset.k] = v; persist(); totals(); showInfo(); };
          inp.onfocus = () => inp.select();
        });
        $('.prev', tr).onclick = () => { if (!p) return; fillFrom(ex, s, p, u); persist(); App.render(); };
        $('.set-tag', tr).onclick = () => setMenu(en, si);
        const chk = $('.chk', tr);
        if (chk) chk.onclick = () => {
          unlockAudio();
          if (!s.done) {
            for (const c of cols(ex, u)) if (s[c.k] == null) { const ph = placeholder(ex, c.k, p, en); if (ph != null && ph !== '') s[c.k] = num(ph); }
            if (!filled(ex, s)) { toast(ex.type === 't' ? 'Enter the seconds first' : ex.type === 'c' ? 'Enter the minutes first' : 'Enter your reps first'); return; }
            s.done = true;
            $$('input', tr).forEach(inp => inp.value = s[inp.dataset.k] ?? '');
            navigator.vibrate && navigator.vibrate(15);
            startRest(Store.profile().restSecs);
          } else s.done = false;
          tr.classList.toggle('done', s.done); chk.classList.toggle('on', s.done);
          persist(); totals(); showInfo();
          if (s.done && $('.set-info', info).textContent.includes('PR')) toast(`🏆 New PR on ${esc(ex.name)}!`, 'gold');
        };
        tb.appendChild(tr); tb.appendChild(info); showInfo();
      });
      root.appendChild(card);
    });
    totals();

    root.appendChild(h(`<button class="btn btn-primary btn-block btn-lg" id="wk-add">${icon('plus')} Add exercise</button>`));
    root.appendChild(h(`<textarea id="wk-notes" placeholder="Workout notes (optional)">${esc(a.notes || '')}</textarea>`));
    root.appendChild(h(`<button class="btn btn-ghost btn-danger btn-block" id="wk-x">${isEdit && a.editingId ? 'Discard changes' : 'Discard workout'}</button>`));
    $('#wk-add', root).onclick = () => pickExercise(ex => {
      const last = Store.lastSessionSets(ex.id, a.editingId);
      const n = last ? Math.min(6, Math.max(1, last.sets.length)) : 3;
      a.entries.push({ exId: ex.id, sets: Array.from({ length: n }, (_, i) => ({ done: isEdit, ...(last?.sets[i]?.type === 'w' ? { type: 'w' } : {}) })) });
      persist(); App.render({ keepScroll: true });
      requestAnimationFrame(() => $$('.exc').at(-1)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    });
    $('#wk-notes', root).oninput = e => { a.notes = e.target.value; persist(); };
    $('#wk-x', root).onclick = () => discard();
  }

  function cols(ex, u) {
    if (ex.type === 'w') return [{ k: 'weight', h: u }, { k: 'reps', h: 'Reps', int: true }];
    if (ex.type === 'bw') return [{ k: 'weight', h: '+' + u }, { k: 'reps', h: 'Reps', int: true }];
    if (ex.type === 't') return [{ k: 'secs', h: 'Sec', int: true }];
    return [{ k: 'mins', h: 'Min' }, { k: 'km', h: 'Km' }];
  }
  function prevLabel(ex, p) {
    if (ex.type === 'w') return `${toDisp(p.weight) ?? 0} × ${p.reps}`;
    if (ex.type === 'bw') return (p.weight ? `+${toDisp(p.weight)} × ` : '') + `${p.reps}`;
    if (ex.type === 't') return `${p.secs}s`;
    return `${p.mins || 0}m${p.km ? ' · ' + p.km + 'km' : ''}`;
  }
  function placeholder(ex, k, p, en) {
    if (k === 'weight') return p?.weight != null ? toDisp(p.weight) : (ex.type === 'bw' ? '' : '');
    if (k === 'reps') return en.target && ex.type !== 't' ? en.target : p?.reps ?? '';
    if (k === 'secs') return en.target || p?.secs || '';
    if (k === 'mins') return en.target || p?.mins || '';
    if (k === 'km') return p?.km ?? '';
    return '';
  }
  function fillFrom(ex, s, p) {
    if (p.weight != null) s.weight = toDisp(p.weight);
    for (const k of ['reps', 'secs', 'mins', 'km']) if (p[k] != null) s[k] = p[k];
  }
  function setMenu(en, si) {
    const s0 = en.sets[si];
    const opts = [['', 'Normal set', 'Counts toward ranks, XP and volume'], ['w', 'Warm-up', 'Not counted in ranks, XP or volume'], ['d', 'Drop set', 'Lighter set straight after'], ['f', 'To failure', 'Pushed until no more reps']];
    const s = Sheet.open(`<div>${sheetHead('Set ' + (si + 1))}<div class="list">${opts.map(([v, n, d]) => `<div class="li tap" data-v="${v}"><span class="set-tag ${v ? 't-' + v : ''}" style="display:inline-flex;align-items:center;justify-content:center">${v ? v.toUpperCase() : '1'}</span><div class="li-main"><div class="li-t">${n}</div><div class="li-s">${d}</div></div>${(s0.type || '') === v ? icon('check') : ''}</div>`).join('')}
      <div class="li tap" data-del style="color:#ff8a8a"><span class="icon-btn">${icon('trash')}</span><div class="li-main"><div class="li-t" style="color:#ff8a8a">Delete set</div></div></div></div></div>`);
    wireClose(s);
    $$('[data-v]', s).forEach(r => r.onclick = () => { if (r.dataset.v) s0.type = r.dataset.v; else delete s0.type; persist(); Sheet.close(); App.render({ keepScroll: true }); });
    $('[data-del]', s).onclick = () => { en.sets.splice(si, 1); persist(); Sheet.close(); App.render({ keepScroll: true }); };
  }
  function exerciseMenu(en, ei) {
    const a = A(), ex = EXERCISES_BY_ID[en.exId];
    const s = Sheet.open(`<div>${sheetHead(esc(ex.name))}<div class="list">
      <div class="li tap" data-a="info"><span class="icon-btn">${icon('info')}</span><div class="li-main li-t">History, records & form</div></div>
      <div class="li tap" data-a="note"><span class="icon-btn">${icon('note')}</span><div class="li-main li-t">Add a note</div></div>
      <div class="li tap" data-a="swap"><span class="icon-btn">${icon('swap')}</span><div class="li-main li-t">Replace exercise</div></div>
      ${ex.type === 'w' ? `<div class="li tap" data-a="warm"><span class="icon-btn">${icon('flame')}</span><div class="li-main"><div class="li-t">Add warm-up sets</div><div class="li-s">Built from your first working weight</div></div></div>` : ''}
      ${ei > 0 ? `<div class="li tap" data-a="up"><span class="icon-btn">${icon('up')}</span><div class="li-main li-t">Move up</div></div>` : ''}
      ${ei < a.entries.length - 1 ? `<div class="li tap" data-a="down"><span class="icon-btn">${icon('down')}</span><div class="li-main li-t">Move down</div></div>` : ''}
      <div class="li tap" data-a="rm"><span class="icon-btn" style="color:#ff8a8a">${icon('trash')}</span><div class="li-main li-t" style="color:#ff8a8a">Remove exercise</div></div></div></div>`);
    wireClose(s);
    const act = {
      info: () => { Sheet.close(); openExercise(ex.id); },
      note: () => { en.showNote = true; Sheet.close(); App.render({ keepScroll: true }); },
      swap: () => { Sheet.close(); pickExercise(nx => { en.exId = nx.id; en.sets = en.sets.map(x => ({ done: false, ...(x.type ? { type: x.type } : {}) })); persist(); App.render({ keepScroll: true }); }, { title: 'Replace with' }); },
      warm: () => {
        const work = en.sets.find(x => x.type !== 'w' && x.weight) || {};
        let wt = work.weight;
        if (!wt) { const last = Store.lastSessionSets(ex.id, a.editingId); const ls = last?.sets.find(x => x.type !== 'w' && x.weight); if (ls) wt = toDisp(ls.weight); }
        if (!wt) { toast('Enter a working weight first'); return; }
        const bar = a.units === 'lb' ? 45 : 20, step = a.units === 'lb' ? 5 : 2.5;
        const ws = [[0.4, 8], [0.6, 5], [0.8, 3]].map(([f, r]) => ({ weight: Math.max(ex.equip === 'barbell' ? bar : 0, Math.round(wt * f / step) * step), reps: r, type: 'w', done: false }));
        en.sets = en.sets.filter(x => x.type !== 'w'); en.sets.unshift(...ws); persist(); Sheet.close(); App.render({ keepScroll: true });
      },
      up: () => { [a.entries[ei - 1], a.entries[ei]] = [a.entries[ei], a.entries[ei - 1]]; persist(); Sheet.close(); App.render({ keepScroll: true }); },
      down: () => { [a.entries[ei + 1], a.entries[ei]] = [a.entries[ei], a.entries[ei + 1]]; persist(); Sheet.close(); App.render({ keepScroll: true }); },
      rm: async () => { Sheet.close(); if (en.sets.some(x => filled(ex, x)) && !(await confirmSheet('Remove exercise?', `${esc(ex.name)} and its sets will be removed from this workout.`, 'Remove', true))) return; a.entries.splice(ei, 1); persist(); App.render({ keepScroll: true }); }
    };
    $$('[data-a]', s).forEach(r => r.onclick = () => act[r.dataset.a]());
  }

  /* ---------- routines / history view ---------- */
  let histShown = 15;
  function renderHome(root) {
    root.appendChild(h(`<div class="view-head"><div><h1>Workout</h1><div class="sub">Start a session, pick a routine or follow a program</div></div></div>`));
    const st = h(`<div class="stack" style="gap:10px"><button class="btn btn-primary btn-lg btn-block" id="w-empty">${icon('plus')} Start empty workout</button>
      <button class="btn btn-block" id="w-past">${icon('calendar')} Log a past workout</button></div>`);
    root.appendChild(st);
    $('#w-empty', st).onclick = () => start('', []);
    $('#w-past', st).onclick = logPast;

    const sg = suggest();
    const mine = h(`<div class="card"><div class="card-title">My routines <button id="w-new">+ New</button></div><div class="stack" style="gap:8px"></div></div>`);
    const box = $('.stack', mine);
    if (sg) {
      const r = h(`<div class="routine suggest"><div class="row between"><div class="small" style="color:#5fd65f;font-weight:700">${icon('zap')} RECOMMENDED</div></div>
        <h3 style="margin-top:4px">${esc(sg.name)}</h3><div class="r-ex">${sg.why}</div></div>`);
      r.onclick = () => start(sg.name, sg.items);
      box.appendChild(r);
    }
    Store.templates().forEach(t => {
      const r = h(`<div class="routine"><div class="row between"><h3>${esc(t.name)}</h3><button class="icon-btn" data-ed aria-label="Edit routine">${icon('edit')}</button></div>
        <div class="r-ex">${t.items.map(([id]) => EXERCISES_BY_ID[id]?.name).filter(Boolean).map(esc).join(' · ')}</div></div>`);
      r.onclick = e => { if (e.target.closest('[data-ed]')) return editRoutine(t); start(t.name, t.items); };
      box.appendChild(r);
    });
    if (!Store.templates().length) box.appendChild(h(`<div class="small muted" style="padding:4px 2px">Save your own routines here — or copy one from the programs below.</div>`));
    $('#w-new', mine).onclick = () => editRoutine(null);
    root.appendChild(mine);

    const pg = h(`<div class="card"><div class="card-title">Programs</div><div class="stack" style="gap:8px"></div></div>`);
    PROGRAMS.forEach(p => {
      const r = h(`<div class="routine"><div class="row between"><h3>${esc(p.name)}</h3><span class="chip">${p.level}</span></div>
        <div class="r-ex">${p.freq} · ${p.days.length} day${p.days.length > 1 ? 's' : ''} — ${esc(p.desc)}</div></div>`);
      r.onclick = () => openProgram(p);
      $('.stack', pg).appendChild(r);
    });
    root.appendChild(pg);

    const ws = Store.workouts();
    const hist = h(`<div class="card"><div class="card-title">History <span class="muted" style="text-transform:none;letter-spacing:0">${ws.length} workouts</span></div><div class="list"></div></div>`);
    const list = $('.list', hist);
    if (!ws.length) list.appendChild(h(`<div class="empty small">Finished workouts show up here.</div>`));
    let month = '';
    ws.slice().reverse().slice(0, histShown).forEach(w => {
      const m = new Date(w.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      if (m !== month) { month = m; list.appendChild(h(`<div class="tiny muted" style="padding:12px 2px 2px;font-weight:700;text-transform:uppercase;letter-spacing:.06em">${m}</div>`)); }
      const li = h(`<div class="li tap" style="display:block">${summaryRow(w)}</div>`);
      li.onclick = () => showDetail(w.id);
      list.appendChild(li);
    });
    if (ws.length > histShown) {
      const more = h(`<button class="btn btn-block btn-sm" style="margin-top:8px">Show more</button>`);
      more.onclick = () => { histShown += 30; App.render({ keepScroll: true }); };
      hist.appendChild(more);
    }
    root.appendChild(hist);
  }

  return { start, edit, repeat, logPast, suggest, summaryRow, showDetail, editRoutine, renderSession, renderHome, stopRest, allRoutines };
})();

Views.workout = root => { if (Store.active()) Workout.renderSession(root); else Workout.renderHome(root); };
