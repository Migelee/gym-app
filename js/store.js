/* ============================================================
   IronRank store: accounts + training data in localStorage.
   No server, no tracking; everything stays in this browser.
   Passcodes are stored as salted SHA-256 hashes.
   ------------------------------------------------------------
   localStorage layout (unchanged from v1, only extended):
     ironrank.users            {username: {passHash, salt, created, display}}
     ironrank.data.<username>  {profile, workouts, templates, bwLog, active}
     ironrank.session          username currently logged in
   Workout: { id, date, name, duration?, notes?, entries:[
     { exId, note?, sets:[{weight?, reps?, secs?, mins?, km?, type?}] } ] }
   Set type: undefined = normal, 'w' warm-up (not counted), 'd' drop, 'f' failure.
   Weights are stored in kg.
   ============================================================ */

const Store = (() => {
  const LS_USERS = 'ironrank.users';
  const LS_SESSION = 'ironrank.session';
  const dataKey = u => 'ironrank.data.' + u;
  const KG_PER_LB = 0.45359237;

  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function writeJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

  /* ---------- hashing ---------- */
  async function hash(text) {
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'fnv' + h.toString(16);
  }

  /* ---------- accounts ---------- */
  function users() { return readJSON(LS_USERS, {}); }

  async function register(name, pass, profile) {
    const key = name.toLowerCase().trim();
    if (!key) throw new Error('Pick a username.');
    if (pass.length < 4) throw new Error('Passcode must be at least 4 characters.');
    const all = users();
    if (all[key]) throw new Error('That username already exists on this device.');
    const salt = Math.random().toString(36).slice(2, 10);
    all[key] = { passHash: await hash(salt + pass), salt, created: Date.now(), display: name.trim() };
    writeJSON(LS_USERS, all);
    writeJSON(dataKey(key), {
      profile: { bodyweight: profile.bodyweight, sex: profile.sex, units: profile.units,
        created: todayStr(), weeklyGoal: 3, restSecs: 120 },
      workouts: [], templates: [], bwLog: [{ date: todayStr(), kg: profile.bodyweight }], active: null
    });
    localStorage.setItem(LS_SESSION, key);
    return key;
  }

  async function login(name, pass) {
    const key = name.toLowerCase().trim();
    const rec = users()[key];
    if (!rec) throw new Error('No account with that username on this device.');
    if (await hash(rec.salt + pass) !== rec.passHash) throw new Error('Wrong passcode.');
    localStorage.setItem(LS_SESSION, key);
    return key;
  }

  async function changePass(oldPass, newPass) {
    const all = users();
    const rec = all[_user];
    if (await hash(rec.salt + oldPass) !== rec.passHash) throw new Error('Current passcode is wrong.');
    if (newPass.length < 4) throw new Error('New passcode must be at least 4 characters.');
    rec.passHash = await hash(rec.salt + newPass);
    writeJSON(LS_USERS, all);
  }

  function logout() { localStorage.removeItem(LS_SESSION); _user = null; _data = null; }
  function session() { return localStorage.getItem(LS_SESSION); }
  function userList() { return Object.entries(users()).map(([k, v]) => v.display || k); }
  function deleteAccount() {
    const all = users(); delete all[_user]; writeJSON(LS_USERS, all);
    localStorage.removeItem(dataKey(_user)); localStorage.removeItem('ironrank.draft.' + _user);
    logout();
  }

  /* ---------- per-user data ---------- */
  let _user = null, _data = null;

  function load(user) {
    if (!users()[user]) throw new Error('Unknown user');
    _user = user;
    _data = readJSON(dataKey(user), null) || { profile: { bodyweight: 75, sex: 'm', units: 'kg' }, workouts: [] };
    migrate();
    return _data;
  }

  /* bring v1 data up to the current shape (idempotent) */
  function migrate() {
    const d = _data, p = d.profile;
    d.workouts ||= []; d.templates ||= []; d.bwLog ||= []; d.active ||= null;
    p.weeklyGoal ||= 3; p.restSecs ||= 120;
    if (!d.bwLog.length && p.bodyweight) d.bwLog.push({ date: p.created || todayStr(), kg: p.bodyweight });
    // v1 kept an unsaved workout draft under its own key: turn it into the live session
    const dk = 'ironrank.draft.' + _user;
    const draft = readJSON(dk, null);
    if (draft?.entries?.length && !d.active) {
      d.active = { name: draft.name || '', date: draft.date || todayStr(), startedAt: Date.now(),
        editingId: draft.editingId || null, mode: draft.editingId ? 'edit' : 'live',
        entries: draft.entries.map(en => ({ exId: en.exId, sets: en.sets.map(s => ({ ...s, done: false })) })) };
    }
    localStorage.removeItem(dk);
    save();
  }

  function save() { if (_user) writeJSON(dataKey(_user), _data); }
  function data() { return _data; }
  function profile() { return _data.profile; }
  function currentUser() { return _user; }
  function displayName() { return users()[_user]?.display || _user; }

  /* ---------- units ---------- */
  function units() { return profile().units; }
  function toKg(v) { return units() === 'lb' ? v * KG_PER_LB : v; }
  function fromKg(v) { return units() === 'lb' ? v / KG_PER_LB : v; }
  function round(v, d = 1) { const m = 10 ** d; return Math.round(v * m) / m; }
  function fmtW(kg, digits = 1) { return round(fromKg(kg), digits).toLocaleString() + ' ' + units(); }
  function fmtNum(kg) { return round(fromKg(kg), 1).toLocaleString(); }

  /* ---------- workouts ---------- */
  const sortW = () => _data.workouts.sort((a, b) => a.date.localeCompare(b.date) || (a.id > b.id ? 1 : -1));
  function addWorkout(w) { w.id = 'w' + Date.now() + Math.random().toString(36).slice(2, 6); _data.workouts.push(w); sortW(); save(); return w; }
  function updateWorkout(w) { const i = _data.workouts.findIndex(x => x.id === w.id); if (i >= 0) _data.workouts[i] = w; sortW(); save(); }
  function deleteWorkout(id) { _data.workouts = _data.workouts.filter(w => w.id !== id); save(); }
  function workouts() { return _data.workouts; }
  function workout(id) { return _data.workouts.find(w => w.id === id); }

  const counts = s => s.type !== 'w'; // warm-ups never count toward ranks, XP or volume
  const workingSets = en => en.sets.filter(counts);

  /* ---------- templates (routines) ---------- */
  function templates() { return _data.templates; }
  function saveTemplate(t) {
    if (t.id) { const i = _data.templates.findIndex(x => x.id === t.id); if (i >= 0) _data.templates[i] = t; }
    else { t.id = 't' + Date.now(); _data.templates.push(t); }
    save(); return t;
  }
  function deleteTemplate(id) { _data.templates = _data.templates.filter(t => t.id !== id); save(); }

  /* ---------- bodyweight log ---------- */
  function bwLog() { return [..._data.bwLog].sort((a, b) => a.date.localeCompare(b.date)); }
  function logBodyweight(date, kg) {
    _data.bwLog = _data.bwLog.filter(e => e.date !== date);
    _data.bwLog.push({ date, kg: round(kg, 2) });
    const latest = bwLog().at(-1);
    if (latest) profile().bodyweight = latest.kg;
    save();
  }
  function deleteBodyweight(date) {
    _data.bwLog = _data.bwLog.filter(e => e.date !== date);
    const latest = bwLog().at(-1); if (latest) profile().bodyweight = latest.kg;
    save();
  }

  /* ---------- live session ---------- */
  function active() { return _data.active; }
  function setActive(a) { _data.active = a; save(); }

  /* ---------- derived stats ---------- */
  function* allSets(filterEx) {
    for (const w of _data.workouts) for (const en of w.entries) {
      if (filterEx && en.exId !== filterEx) continue;
      const ex = EXERCISES_BY_ID[en.exId]; if (!ex) continue;
      for (const s of workingSets(en)) yield { w, en, ex, s };
    }
  }

  function setsOf(exId) {
    const out = [];
    for (const { w, ex, s } of allSets(exId)) out.push({ date: w.date, wid: w.id, set: s, perf: performanceOfSet(ex, s) });
    return out;
  }

  /* the most recent session's sets of an exercise (warm-ups included), for "previous" columns */
  function lastSessionSets(exId, beforeId) {
    for (let i = _data.workouts.length - 1; i >= 0; i--) {
      const w = _data.workouts[i];
      if (w.id === beforeId) continue;
      const en = w.entries.find(e => e.exId === exId);
      if (en) return { date: w.date, sets: en.sets };
    }
    return null;
  }

  function bestPerformances(excludeWid) {
    const best = {};
    for (const { w, ex, en, s } of allSets()) {
      if (w.id === excludeWid) continue;
      const p = performanceOfSet(ex, s);
      if (p > (best[en.exId] || 0)) best[en.exId] = p;
    }
    return best;
  }

  function exerciseScores() {
    const best = bestPerformances(), scores = {};
    for (const [exId, perf] of Object.entries(best)) {
      const ev = evaluateExercise(EXERCISES_BY_ID[exId], perf, profile().bodyweight, profile().sex);
      if (ev) scores[exId] = ev.score;
    }
    return scores;
  }

  /* XP multiplier 0.5x–3.5x: harder sets relative to the strength standards earn more. */
  function setXpMult(ex, s) {
    const ev = evaluateExercise(ex, performanceOfSet(ex, s), profile().bodyweight, profile().sex);
    if (!ev) return 1;
    return Math.min(3.5, Math.max(0.5, 0.5 + 2.5 * Math.min(ev.score, 1.2)));
  }

  /* per-entry credit: XP units and raw set count */
  function entryCredit(ex, en) {
    const sets = workingSets(en);
    if (ex.type === 'c') { const u = sets.reduce((a, s) => a + (s.mins || 0), 0) / 10; return { units: u, sets: u }; }
    return { units: sets.reduce((a, s) => a + setXpMult(ex, s), 0), sets: sets.length };
  }

  /* Muscle XP (all time), sets in the last 30 days and last trained date. */
  function muscleStats(excludeWid) {
    const xp = {}, heat = {}, last = {};
    for (const m of Object.keys(MUSCLES)) { xp[m] = 0; heat[m] = 0; last[m] = null; }
    const cutoff = dateOffset(todayStr(), -30);
    for (const w of _data.workouts) {
      if (w.id === excludeWid) continue;
      for (const en of w.entries) {
        const ex = EXERCISES_BY_ID[en.exId]; if (!ex) continue;
        const { units, sets } = entryCredit(ex, en);
        if (!sets) continue;
        const credit = (m, f) => {
          xp[m] += 10 * f * units;
          if (w.date >= cutoff) heat[m] += f * sets;
          if (!last[m] || w.date > last[m]) last[m] = w.date;
        };
        ex.p.forEach(m => credit(m, 1));
        (ex.s || []).forEach(m => credit(m, 0.5));
      }
    }
    return { xp, heat, last };
  }

  /* Recovery: each set adds fatigue that decays linearly over the muscle's
     recovery window. readiness 1 = fully fresh. Workouts are dated by day,
     so a session counts as finished at 18:00 that day unless it has endedAt. */
  function recovery() {
    const now = Date.now(), fatigue = {};
    for (const m of Object.keys(MUSCLES)) fatigue[m] = 0;
    const cutoff = dateOffset(todayStr(), -5);
    for (const w of _data.workouts) {
      if (w.date < cutoff) continue;
      const t = w.endedAt || new Date(w.date + 'T18:00:00').getTime();
      const hours = Math.max(0, (now - t) / 3600000);
      for (const en of w.entries) {
        const ex = EXERCISES_BY_ID[en.exId]; if (!ex || ex.type === 'c') continue;
        const n = workingSets(en).length;
        const add = (m, f) => { const R = RECOVERY_HOURS[m] || 48; fatigue[m] += f * n * Math.max(0, 1 - hours / R); };
        ex.p.forEach(m => add(m, 1));
        (ex.s || []).forEach(m => add(m, 0.5));
      }
    }
    const out = {};
    for (const m of Object.keys(MUSCLES)) out[m] = Math.max(0, Math.min(1, 1 - fatigue[m] / 10));
    return out;
  }

  /* working sets per muscle in the current Mon–Sun week (secondary = half) */
  function weekMuscleSets() {
    const start = weekStart(todayStr()), sets = {};
    for (const m of Object.keys(MUSCLES)) sets[m] = 0;
    for (const w of _data.workouts) {
      if (w.date < start) continue;
      for (const en of w.entries) {
        const ex = EXERCISES_BY_ID[en.exId]; if (!ex) continue;
        const n = entryCredit(ex, en).sets;
        ex.p.forEach(m => sets[m] += n);
        (ex.s || []).forEach(m => sets[m] += 0.5 * n);
      }
    }
    return sets;
  }

  function workoutVolume(w) {
    let v = 0, n = 0;
    for (const en of w.entries) for (const s of workingSets(en)) { n++; v += (s.weight || 0) * (s.reps || 0); }
    return { volume: v, sets: n };
  }

  function weeklyTotals(nWeeks = 12) {
    const weeks = [];
    const start0 = weekStart(todayStr());
    for (let i = nWeeks - 1; i >= 0; i--) {
      const start = dateOffset(start0, -7 * i), end = dateOffset(start, 6);
      const d = new Date(start + 'T12:00:00');
      weeks.push({ start, end, label: (d.getMonth() + 1) + '/' + d.getDate(), sets: 0, volume: 0, workouts: 0 });
    }
    for (const w of _data.workouts) {
      const wk = weeks.find(x => w.date >= x.start && w.date <= x.end); if (!wk) continue;
      const t = workoutVolume(w); wk.sets += t.sets; wk.volume += t.volume; wk.workouts++;
    }
    return weeks;
  }

  function dailySets() {
    const map = {};
    for (const w of _data.workouts) map[w.date] = (map[w.date] || 0) + workoutVolume(w).sets;
    return map;
  }

  function workoutsThisWeek() { const s = weekStart(todayStr()); return _data.workouts.filter(w => w.date >= s).length; }

  function weekStreak() {
    if (!_data.workouts.length) return 0;
    const weeks = new Set(_data.workouts.map(w => weekStart(w.date)));
    let d = weekStart(todayStr()), streak = 0;
    if (!weeks.has(d)) d = dateOffset(d, -7); // the current week isn't over yet
    while (weeks.has(d)) { streak++; d = dateOffset(d, -7); }
    return streak;
  }

  /* PR events in chronological order (each new best of an exercise) */
  function prEvents() {
    const best = {}, prs = [];
    for (const { w, ex, en, s } of allSets()) {
      if (ex.type === 'c') continue;
      const p = performanceOfSet(ex, s);
      if (p > (best[en.exId] || 0)) {
        if (best[en.exId]) prs.push({ date: w.date, wid: w.id, ex, set: s, perf: p, prev: best[en.exId] });
        else prs.push({ date: w.date, wid: w.id, ex, set: s, perf: p, prev: 0, first: true });
        best[en.exId] = p;
      }
    }
    return prs;
  }
  function personalRecords(limit = 8) { return prEvents().filter(p => !p.first).reverse().slice(0, limit); }

  /* rep-range bests for a weight exercise: heaviest weight lifted for at least N reps */
  function repPRs(exId) {
    const ranges = [1, 3, 5, 8, 10, 12], out = {};
    for (const { w, s } of allSets(exId)) {
      if (!s.weight || !s.reps) continue;
      for (const r of ranges) if (s.reps >= r && (!out[r] || s.weight > out[r].weight)) out[r] = { weight: s.weight, reps: s.reps, date: w.date };
    }
    return out;
  }

  /* ---------- achievements ---------- */
  function achievements() {
    const ws = _data.workouts, n = ws.length;
    const scores = exerciseScores();
    const maxRank = Math.max(0, ...Object.values(scores).map(s => rankFromScore(Math.min(s, 1))));
    const totalSets = ws.reduce((a, w) => a + workoutVolume(w).sets, 0);
    const bestVol = Math.max(0, ...ws.map(w => workoutVolume(w).volume));
    const { xp } = muscleStats();
    const trained = Object.keys(MUSCLES).filter(m => m !== 'cardio' && m !== 'neck' && xp[m] > 0).length;
    const streak = weekStreak();
    const prs = personalRecords(9999).length;
    const A = (id, icon, name, desc, got, prog) => ({ id, icon, name, desc, got: !!got, prog: Math.min(1, prog ?? (got ? 1 : 0)) });
    return [
      A('first', '🏁', 'First rep', 'Log your first workout', n >= 1, n),
      A('w10', '💪', 'Regular', 'Log 10 workouts', n >= 10, n / 10),
      A('w50', '🏋️', 'Committed', 'Log 50 workouts', n >= 50, n / 50),
      A('w100', '🦾', 'Iron addict', 'Log 100 workouts', n >= 100, n / 100),
      A('s4', '🔥', 'On fire', '4-week training streak', streak >= 4, streak / 4),
      A('s12', '☄️', 'Unstoppable', '12-week training streak', streak >= 12, streak / 12),
      A('pr1', '📈', 'New best', 'Beat a personal record', prs >= 1, prs),
      A('pr25', '🚀', 'Record breaker', 'Set 25 personal records', prs >= 25, prs / 25),
      A('all', '🧍', 'Complete physique', 'Train all 16 muscle groups', trained >= 16, trained / 16),
      A('sets1k', '🧱', 'Thousand sets', 'Log 1,000 working sets', totalSets >= 1000, totalSets / 1000),
      A('vol10', '🏗️', 'Heavy session', 'Move 10,000 kg in one workout', bestVol >= 10000, bestVol / 10000),
      A('int', '🎖️', 'Intermediate', 'Reach Intermediate on any lift', maxRank >= 3, maxRank / 3),
      A('adv', '🏅', 'Advanced', 'Reach Advanced on any lift', maxRank >= 4, maxRank / 4),
      A('elite', '👑', 'Elite', 'Reach Elite on any lift', maxRank >= 5, maxRank / 5)
    ];
  }

  /* ---------- export / import ---------- */
  function exportData() {
    return JSON.stringify({ app: 'ironrank', version: 2, user: _user, exported: new Date().toISOString(), data: { ..._data, active: null } }, null, 2);
  }
  function importData(json) {
    const obj = JSON.parse(json);
    if (obj.app !== 'ironrank' || !obj.data?.workouts) throw new Error('Not an IronRank export file.');
    _data = obj.data; migrate();
  }

  /* ---------- dates ---------- */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function todayStr() { return iso(new Date()); }
  function dateOffset(dateStr, days) { const d = new Date(dateStr + 'T12:00:00'); d.setDate(d.getDate() + days); return iso(d); }
  function weekStart(dateStr) { const d = new Date(dateStr + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }

  return {
    register, login, logout, session, userList, changePass, deleteAccount,
    load, save, data, profile, currentUser, displayName,
    units, toKg, fromKg, round, fmtW, fmtNum,
    addWorkout, updateWorkout, deleteWorkout, workouts, workout, workoutVolume,
    templates, saveTemplate, deleteTemplate,
    bwLog, logBodyweight, deleteBodyweight,
    active, setActive,
    setsOf, lastSessionSets, bestPerformances, exerciseScores, setXpMult, muscleStats, recovery, weekMuscleSets,
    weeklyTotals, dailySets, workoutsThisWeek, weekStreak, prEvents, personalRecords, repPRs, achievements,
    exportData, importData, todayStr, dateOffset, weekStart, iso
  };
})();
