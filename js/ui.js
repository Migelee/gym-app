/* ============================================================
   Shared UI helpers, icons, sheets and cross-view components.
   ============================================================ */

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const Views = {};

/* ---------- icons (24px stroke set) ---------- */
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
  body: 'M12 5.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 8.5l6 1 6-1M12 9.5v5M9 22l3-7.5 3 7.5M7.5 13l1-4M16.5 13l-1-4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM3.5 21a8.5 8.5 0 0 1 17 0',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5 10 17.5 19 7',
  x: 'M6 6l12 12M18 6 6 18',
  timer: 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 10v4l2.5 1.5M9.5 2h5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  chevR: 'M9 6l6 6-6 6',
  chevL: 'M15 6l-6 6 6 6',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3',
  flame: 'M12 22c4 0 7-2.7 7-7 0-3.5-2.5-6-4-8-.5 2-1.5 3-3 3 0-3-1-6-4-8 0 4-3 6-3 10 0 5 3 10 7 10z',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  scale: 'M4 4h16v16H4zM8.5 10a4 4 0 0 1 7 0M12 10l1.5-2',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  play: 'M7 4v16l13-8z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  swap: 'M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  note: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01',
  log: 'M4 5h16M4 12h16M4 19h10',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7z',
  heart: 'M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z'
};
function icon(name, cls = '') { return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`; }

/* ---------- toasts ---------- */
function toast(msg, cls = '', ms = 2600) {
  const el = h(`<div class="toast ${cls}">${msg}</div>`);
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; }, ms);
  setTimeout(() => el.remove(), ms + 400);
}

/* ---------- sheets ---------- */
const Sheet = (() => {
  const stack = [];
  function open(content, opts = {}) {
    const back = h(`<div class="sheet-back" role="dialog" aria-modal="true"><div class="sheet"><div class="sheet-grip"></div></div></div>`);
    const sheet = back.firstElementChild;
    sheet.appendChild(typeof content === 'string' ? h(content) : content);
    back.addEventListener('click', e => { if (e.target === back && !opts.locked) close(); });
    document.body.appendChild(back);
    document.body.style.overflow = 'hidden';
    stack.push({ back, onClose: opts.onClose });
    return sheet;
  }
  function close() {
    const top = stack.pop(); if (!top) return;
    top.back.remove();
    if (!stack.length) document.body.style.overflow = '';
    top.onClose && top.onClose();
  }
  function closeAll() { while (stack.length) close(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) close(); });
  return { open, close, closeAll, get depth() { return stack.length; } };
})();

function sheetHead(title, sub = '') {
  return `<div class="sheet-head"><div class="grow"><h2>${title}</h2>${sub ? `<div class="small muted" style="margin-top:3px">${sub}</div>` : ''}</div>
    <button class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>`;
}
function wireClose(el) { $$('[data-close]', el).forEach(b => b.onclick = () => Sheet.close()); }

function confirmSheet(title, body, okLabel = 'Confirm', danger = false) {
  return new Promise(resolve => {
    let done = false;
    const s = Sheet.open(`<div><h2 style="margin-bottom:8px">${title}</h2><p class="muted" style="margin-bottom:18px">${body}</p>
      <div class="row"><button class="btn grow" data-no>Cancel</button><button class="btn grow ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${okLabel}</button></div></div>`,
      { onClose: () => { if (!done) resolve(false); } });
    $('[data-no]', s).onclick = () => Sheet.close();
    $('[data-ok]', s).onclick = () => { done = true; Sheet.close(); resolve(true); };
  });
}

/* ---------- formatting ---------- */
function fmtDate(d, opts = { month: 'short', day: 'numeric' }) {
  const date = new Date(d + 'T12:00:00');
  const o = { ...opts }; if (date.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
  return date.toLocaleDateString(undefined, o);
}
function relDay(d) {
  const t = Store.todayStr();
  if (d === t) return 'Today';
  if (d === Store.dateOffset(t, -1)) return 'Yesterday';
  const diff = Math.round((new Date(t) - new Date(d)) / 864e5);
  if (diff < 7 && diff > 0) return new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' });
  return fmtDate(d);
}
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const hh = Math.floor(sec / 3600), mm = Math.floor(sec % 3600 / 60), ss = sec % 60;
  return hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}
function fmtDurWords(sec) { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`; }
function fmtPerf(ex, perf) {
  if (ex.type === 'w') return Store.fmtW(perf) + ' e1RM';
  if (ex.type === 'bw') return Math.round(perf) + ' reps';
  if (ex.type === 't') return Math.round(perf) + 's';
  return '';
}
function setLabel(ex, s) {
  if (ex.type === 'w') return `${Store.fmtNum(s.weight)} × ${s.reps}`;
  if (ex.type === 'bw') return `${s.reps}` + (s.weight ? ` (+${Store.fmtNum(s.weight)})` : '') + ' reps';
  if (ex.type === 't') return `${s.secs}s`;
  return `${s.mins || 0} min` + (s.km ? ` · ${s.km} km` : '');
}
function compact(n) { return n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : Math.round(n).toLocaleString(); }
const equipLabel = e => e.charAt(0).toUpperCase() + e.slice(1);
function exAbbr(ex) {
  const w = ex.name.replace(/\(.*?\)/g, '').split(/[\s-]+/).filter(x => x && !/^(the|of|and|&)$/i.test(x));
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
}
function rankBadge(i) {
  const r = RANKS[i] || RANKS[0];
  return `<span class="badge"><span class="dot-c" style="background:${r.color}"></span>${r.name}</span>`;
}
function ring(value, max, color = 'var(--accent)', label = '', sub = '') {
  const r = 31, c = 2 * Math.PI * r, f = Math.min(1, max ? value / max : 0);
  return `<div class="ring-wrap"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="8"/>
    <circle cx="37" cy="37" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}"/></svg>
    <div class="ring-t">${label}<small>${sub}</small></div></div>`;
}
function nextRankProgress(score) { return score >= 1 ? 1 : (score % 0.2) / 0.2; }

/* ---------- exercise picker ---------- */
function pickExercise(onPick, opts = {}) {
  const recent = [];
  const seen = new Set();
  for (let i = Store.workouts().length - 1; i >= 0 && recent.length < 8; i--)
    for (const en of Store.workouts()[i].entries) if (!seen.has(en.exId)) { seen.add(en.exId); recent.push(en.exId); }
  const groups = ['all', 'chest', 'lats', 'upper-back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'forearms', 'cardio'];
  let muscle = opts.muscle || 'all';
  const s = Sheet.open(`<div>${sheetHead(opts.title || 'Add exercise', `${EXERCISES.length} exercises`)}
    <div class="row" style="margin-bottom:10px"><div style="position:relative;flex:1">
      <input type="search" placeholder="Search exercises" id="pk-q" style="padding-left:38px" autocomplete="off">
      <span style="position:absolute;left:12px;top:12px;color:var(--muted)">${icon('search')}</span></div></div>
    <div class="chips" id="pk-m" style="margin-bottom:6px">${groups.map(g => `<span class="chip ${g === muscle ? 'on' : ''}" data-m="${g}">${g === 'all' ? 'All' : MUSCLES[g].name}</span>`).join('')}</div>
    <div id="pk-list" class="list"></div></div>`);
  wireClose(s);
  const list = $('#pk-list', s), q = $('#pk-q', s);
  const row = ex => {
    const r = h(`<div class="li tap"><div class="ex-ico">${exAbbr(ex)}</div><div class="li-main"><div class="li-t">${esc(ex.name)}</div>
      <div class="li-s">${ex.p.map(m => MUSCLES[m].name).join(', ')} · ${equipLabel(ex.equip)}</div></div><span class="muted">${icon('plus')}</span></div>`);
    r.onclick = () => { Sheet.close(); onPick(ex); };
    return r;
  };
  const refresh = () => {
    const term = q.value.trim().toLowerCase();
    list.innerHTML = '';
    if (!term && muscle === 'all' && recent.length) {
      list.appendChild(h(`<div class="card-title" style="margin:8px 0 0">Recent</div>`));
      recent.forEach(id => list.appendChild(row(EXERCISES_BY_ID[id])));
      list.appendChild(h(`<div class="card-title" style="margin:14px 0 0">All exercises</div>`));
    }
    const words = term.split(/\s+/).filter(Boolean);
    const match = EXERCISES.filter(ex => words.every(w => (ex.name + ' ' + ex.equip).toLowerCase().includes(w)) &&
      (muscle === 'all' || ex.p.includes(muscle) || (muscle !== 'cardio' && (ex.s || []).includes(muscle) && term)));
    match.slice(0, 120).forEach(ex => list.appendChild(row(ex)));
    if (!match.length) list.appendChild(h(`<div class="empty">No exercises match “${esc(term)}”.</div>`));
  };
  q.oninput = refresh;
  $$('#pk-m .chip', s).forEach(c => c.onclick = () => { muscle = c.dataset.m; $$('#pk-m .chip', s).forEach(x => x.classList.toggle('on', x === c)); refresh(); });
  refresh();
  if (window.matchMedia('(min-width: 760px)').matches) q.focus();
}

/* ---------- exercise detail ---------- */
function openExercise(exId) {
  const ex = EXERCISES_BY_ID[exId];
  const p = Store.profile();
  const sets = Store.setsOf(exId);
  const best = sets.reduce((m, s) => Math.max(m, s.perf), 0);
  const ev = best ? evaluateExercise(ex, best, p.bodyweight, p.sex) : null;
  const th = exThresholds(ex, p.sex);
  let tab = 'stats';

  const s = Sheet.open(`<div>${sheetHead(esc(ex.name), `${equipLabel(ex.equip)} · ${ex.p.map(m => MUSCLES[m].name).join(', ')}${ex.s?.length ? ' <span style="opacity:.6">+ ' + ex.s.map(m => MUSCLES[m].name).join(', ') + '</span>' : ''}`)}
    <div class="seg" style="margin-bottom:14px"><button data-t="stats" class="on">Progress</button><button data-t="std">Standards</button><button data-t="hist">History</button>${CUES[exId] ? '<button data-t="how">How to</button>' : ''}</div>
    <div id="ex-body"></div></div>`);
  wireClose(s);
  const body = $('#ex-body', s);

  const render = () => {
    body.innerHTML = '';
    if (tab === 'stats') {
      if (ex.std) {
        const r = ev ? ev.rankIdx : 0;
        const next = ev && r < 5 ? ev.targets[r] : null;
        body.appendChild(h(`<div class="card" style="margin-bottom:12px"><div class="row between"><div>${rankBadge(r)}</div>
          <div class="small muted">${best ? 'Best ' + fmtPerf(ex, best) : 'Not logged yet'}</div></div>
          ${ev && r < 5 ? `<div class="bar gold" style="margin:12px 0 6px"><i style="width:${(nextRankProgress(ev.score) * 100).toFixed(0)}%"></i></div>
          <div class="small muted">Next: <b class="ink">${RANKS[r + 1].name}</b> at ${th.kind === 'w' ? Store.fmtW(next) + ' e1RM' : th.kind === 'r' ? next + ' reps' : next + 's'}</div>` : ev ? '<div class="small gold" style="margin-top:8px">👑 Elite level reached</div>' : ''}</div>`));
      }
      if (sets.length) {
        const byDay = {};
        for (const x of sets) byDay[x.date] = Math.max(byDay[x.date] || 0, ex.type === 'c' ? (x.set.mins || 0) : x.perf);
        const pts = Object.entries(byDay).map(([d, v]) => ({ x: new Date(d + 'T12:00:00').getTime(), y: ex.type === 'w' ? Store.fromKg(v) : v, label: fmtDate(d) })).sort((a, b) => a.x - b.x);
        const yl = ex.type === 'w' ? 'Estimated 1RM (' + Store.units() + ')' : ex.type === 'bw' ? 'Best set (reps)' : ex.type === 't' ? 'Longest hold (s)' : 'Minutes';
        const cc = h(`<div class="card" style="margin-bottom:12px"><div class="card-title">${yl}</div><div class="chart"><canvas></canvas></div></div>`);
        body.appendChild(cc);
        requestAnimationFrame(() => Charts.line($('canvas', cc), pts, { yFmt: v => String(Math.round(v)) }));
        if (ex.type === 'w') {
          const prs = Store.repPRs(exId);
          const rows = [1, 3, 5, 8, 10, 12].filter(r => prs[r]).map(r => `<tr><td>${r} rep${r > 1 ? 's' : ''}</td><td class="r ink">${Store.fmtW(prs[r].weight)}</td><td class="r muted">${fmtDate(prs[r].date)}</td></tr>`).join('');
          if (rows) body.appendChild(h(`<div class="card"><div class="card-title">Rep-range records</div><table class="tbl"><tbody>${rows}</tbody></table></div>`));
        }
      } else body.appendChild(h(`<div class="empty"><div class="e">📈</div>Log this exercise to see your progress chart.</div>`));
    } else if (tab === 'std') {
      if (!th) { body.appendChild(h(`<div class="empty">This exercise is tracked by volume only — no strength standard.</div>`)); return; }
      const rows = th.v.map((v, i) => {
        const val = th.kind === 'w' ? Store.fmtW(v * p.bodyweight, 0) : th.kind === 'r' ? v + ' reps' : v + 's';
        const on = ev && ev.rankIdx === i + 1;
        return `<tr style="${on ? 'background:var(--surface-2)' : ''}"><td><span class="dot-c" style="background:${RANKS[i + 1].color};margin-right:8px"></span>${RANKS[i + 1].name}${on ? ' <span class="chip on" style="margin-left:6px">you</span>' : ''}</td><td class="r ink">${val}</td>${th.kind === 'w' ? `<td class="r muted">${(v).toFixed(2)}× bw</td>` : ''}</tr>`;
      }).join('');
      body.appendChild(h(`<div class="card"><table class="tbl"><tbody>${rows}</tbody></table>
        <p class="tiny muted" style="margin-top:10px">${th.kind === 'w' ? `One-rep-max targets for ${Store.fmtW(p.bodyweight)} bodyweight, ${p.sex === 'f' ? 'female' : 'male'} standards. Any set counts via estimated 1RM.` : `Best single set, ${p.sex === 'f' ? 'female' : 'male'} standards.`}</p></div>`));
    } else if (tab === 'hist') {
      if (!sets.length) { body.appendChild(h(`<div class="empty">No sets logged yet.</div>`)); return; }
      const byW = {};
      for (const x of sets) (byW[x.wid] ||= { date: x.date, sets: [] }).sets.push(x);
      const list = h(`<div class="list"></div>`);
      Object.values(byW).reverse().slice(0, 30).forEach(g => list.appendChild(h(`<div class="li"><div class="li-main"><div class="li-t">${relDay(g.date)}</div>
        <div class="li-s" style="white-space:normal">${g.sets.map(x => setLabel(ex, x.set)).join(' · ')}</div></div>
        ${ex.type === 'w' ? `<div class="li-r small muted">${Store.fmtW(Math.max(...g.sets.map(x => x.perf)))}</div>` : ''}</div>`)));
      body.appendChild(list);
    } else {
      body.appendChild(h(`<div class="card"><div class="card-title">Form cues</div><ol style="padding-left:20px;display:flex;flex-direction:column;gap:8px;color:var(--ink)">
        ${CUES[exId].map(c => `<li>${esc(c)}</li>`).join('')}</ol></div>`));
    }
  };
  $$('.seg button', s).forEach(b => b.onclick = () => { tab = b.dataset.t; $$('.seg button', s).forEach(x => x.classList.toggle('on', x === b)); render(); });
  render();
}
