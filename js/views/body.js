/* ---------- body map ---------- */
Views.bodyMode = 'level';
Views.body = root => {
  const mode = Views.bodyMode;
  const { xp, last } = Store.muscleStats();
  const rec = Store.recovery();
  const week = Store.weekMuscleSets();
  const keys = Object.keys(MUSCLES).filter(m => m !== 'cardio');

  const MODES = {
    level: {
      label: 'Level', desc: 'Long-term development. Every working set adds XP — heavier, harder sets add more. The color fills in as each level completes.',
      color: m => muscleColor(xp[m] || 0),
      value: m => { const l = muscleLevelFor(xp[m] || 0); return { txt: l.name, sub: l.next ? `${Math.round(xp[m] || 0)} / ${l.next.xp} XP` : `${Math.round(xp[m] || 0)} XP · max`, frac: l.progress }; },
      legend: MUSCLE_LEVELS.map(l => [l.color, l.name])
    },
    recovery: {
      label: 'Recovery', desc: 'How ready each muscle is right now, based on how many sets you did and how long ago. Green means fully recovered.',
      color: m => recoveryColor(rec[m]),
      value: m => ({ txt: recoveryState(rec[m]).name, sub: Math.round(rec[m] * 100) + '%', frac: rec[m] }),
      legend: RECOVERY_STATES.slice().reverse().map(s => [s.color, s.name]).reverse()
    },
    week: {
      label: 'This week', desc: `Hard sets per muscle since Monday. ${WEEK_TARGET}–${WEEK_MAX} sets a week is the sweet spot for growth.`,
      color: m => weekColor(week[m] || 0),
      value: m => { const n = Math.round((week[m] || 0) * 10) / 10; return { txt: `${n} sets`, sub: n >= WEEK_TARGET ? 'Target hit ✓' : `${Math.max(0, WEEK_TARGET - n).toFixed(n % 1 ? 1 : 0)} to target`, frac: Math.min(1, n / WEEK_TARGET) }; },
      legend: WEEK_LEVELS.map(l => [l.color, `${l.sets}+ ${l.name.toLowerCase()}`])
    }
  };
  const M = MODES[mode];

  root.appendChild(h(`<div class="view-head"><div><h1>Body</h1><div class="sub">Tap any muscle for details</div></div></div>`));
  const seg = h(`<div class="seg">${Object.entries(MODES).map(([k, v]) => `<button data-m="${k}" class="${k === mode ? 'on' : ''}">${v.label}</button>`).join('')}</div>`);
  $$('button', seg).forEach(b => b.onclick = () => { Views.bodyMode = b.dataset.m; App.render(); });
  root.appendChild(seg);

  const colors = {}, titles = {};
  for (const m of keys) { colors[m] = M.color(m); const v = M.value(m); titles[m] = `${MUSCLES[m].name}: ${v.txt} (${v.sub})`; }
  const card = h(`<div class="card"><div class="figs"></div>
    <div class="legend">${M.legend.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>
    <p class="small muted" style="margin-top:12px;text-align:center">${M.desc}</p></div>`);
  Silhouette.render($('.figs', card), 'front', colors, openMuscle, titles);
  Silhouette.render($('.figs', card), 'back', colors, openMuscle, titles);
  root.appendChild(card);

  /* summary */
  if (mode === 'level') {
    const total = keys.reduce((a, m) => a + (xp[m] || 0), 0);
    const avg = keys.filter(m => m !== 'neck').reduce((a, m) => a + muscleLevelFor(xp[m] || 0).idx, 0) / (keys.length - 1);
    const weakest = keys.filter(m => m !== 'neck').sort((a, b) => (xp[a] || 0) - (xp[b] || 0)).slice(0, 3);
    root.appendChild(h(`<div class="grid-2"><div class="stat"><div class="stat-v">${compact(total)}</div><div class="stat-l">Total muscle XP</div></div>
      <div class="stat"><div class="stat-v">${avg.toFixed(1)}</div><div class="stat-l">Average level</div></div></div>`));
    if (total > 0) root.appendChild(h(`<div class="card small"><span class="ink" style="font-weight:700">Lagging:</span> ${weakest.map(m => MUSCLES[m].name).join(', ')} — tap one to see exercises that build it.</div>`));
  } else if (mode === 'week') {
    const hit = keys.filter(m => m !== 'neck' && (week[m] || 0) >= WEEK_TARGET).length;
    root.appendChild(h(`<div class="grid-2"><div class="stat"><div class="stat-v">${hit}<span class="small muted">/${keys.length - 1}</span></div><div class="stat-l">Muscles at target</div></div>
      <div class="stat"><div class="stat-v">${Store.weeklyTotals(1)[0].sets}</div><div class="stat-l">Working sets this week</div></div></div>`));
  }

  /* rows */
  const order = mode === 'recovery' ? keys.slice().sort((a, b) => rec[a] - rec[b]) : mode === 'week' ? keys.slice().sort((a, b) => (week[b] || 0) - (week[a] || 0)) : keys.slice().sort((a, b) => (xp[b] || 0) - (xp[a] || 0));
  const list = h(`<div class="card"><div class="card-title">All muscle groups</div><div></div></div>`);
  order.forEach(m => {
    const v = M.value(m);
    const row = h(`<div class="mrow"><span class="mn">${MUSCLES[m].name}</span><div class="bar thin"><i style="width:${(v.frac * 100).toFixed(0)}%;background:${colors[m] === '#2c2c2a' ? 'transparent' : colors[m]}"></i></div>
      <span class="mv"><span class="ink">${v.txt}</span><br>${v.sub}</span></div>`);
    row.onclick = () => openMuscle(m);
    $('div', list).nextElementSibling.appendChild(row);
  });
  root.appendChild(list);

  function openMuscle(m) {
    const l = muscleLevelFor(xp[m] || 0);
    const r = rec[m], st = recoveryState(r);
    const wk = Math.round((week[m] || 0) * 10) / 10;
    // the user's most-used exercises for this muscle
    const used = {};
    for (const w of Store.workouts()) for (const en of w.entries) { const ex = EXERCISES_BY_ID[en.exId]; if (ex && ex.p.includes(m)) used[ex.id] = (used[ex.id] || 0) + en.sets.length; }
    const mine = Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => EXERCISES_BY_ID[id]);
    const ideas = EXERCISES.filter(ex => ex.p.includes(m) && ex.std && !used[ex.id]).slice(0, 5);
    const s = Sheet.open(`<div>${sheetHead(MUSCLES[m].name, last[m] ? 'Last trained ' + relDay(last[m]).toLowerCase() : 'Not trained yet')}
      <div class="card" style="margin-bottom:10px"><div class="row between"><span class="ink" style="font-weight:700">${l.name}</span><span class="small muted">${Math.round(xp[m] || 0)} XP</span></div>
        <div class="bar" style="margin:8px 0 6px"><i style="width:${(l.progress * 100).toFixed(0)}%;background:${muscleColor(xp[m] || 0)}"></i></div>
        <div class="small muted">${l.next ? `${Math.ceil(l.next.xp - (xp[m] || 0))} XP to ${l.next.name} · about ${Math.ceil((l.next.xp - (xp[m] || 0)) / 15)} hard sets` : 'Maximum level reached 👑'}</div></div>
      <div class="grid-2" style="margin-bottom:10px">
        <div class="stat"><div class="stat-v" style="color:${st.color}">${Math.round(r * 100)}%</div><div class="stat-l">${st.name}</div></div>
        <div class="stat"><div class="stat-v">${wk}<span class="small muted">/${WEEK_TARGET}</span></div><div class="stat-l">Sets this week</div></div></div>
      ${mine.length ? `<div class="card-title" style="margin-top:6px">Your exercises</div><div class="list" id="mm-mine"></div>` : ''}
      ${ideas.length ? `<div class="card-title" style="margin-top:12px">Try these</div><div class="list" id="mm-ideas"></div>` : ''}</div>`);
    wireClose(s);
    const row = ex => { const li = h(`<div class="li tap"><div class="ex-ico">${exAbbr(ex)}</div><div class="li-main"><div class="li-t">${esc(ex.name)}</div><div class="li-s">${equipLabel(ex.equip)}</div></div>${icon('chevR')}</div>`); li.onclick = () => openExercise(ex.id); return li; };
    mine.forEach(ex => $('#mm-mine', s).appendChild(row(ex)));
    ideas.forEach(ex => $('#mm-ideas', s).appendChild(row(ex)));
  }
};
