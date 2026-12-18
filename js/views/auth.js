/* ---------- login / register ---------- */
Views.auth = root => {
  let mode = Store.userList().length ? 'login' : 'register';
  let units = 'kg', sex = 'm';
  const el = h(`<div class="auth"><div class="auth-inner">
    <div class="brand"><img src="assets/icon-192.png" alt=""><div class="brand-name">Iron<span>Rank</span></div></div>
    <p class="auth-tag">Log every lift, climb the strength ranks and watch your body map light up. Free — no ads, no AI, no subscription.</p>
    <div class="auth-card">
      <div class="seg" style="margin-bottom:14px"><button data-m="login">Log in</button><button data-m="register">Create account</button></div>
      <form id="af" autocomplete="on"></form>
    </div>
    <div class="auth-feats"><span>🔒 Stays on this device</span><span>🏋️ ${EXERCISES.length} exercises</span><span>📈 Ranks & PRs</span><span>📱 Add to Home Screen</span></div>
  </div></div>`);
  root.appendChild(el);
  const form = $('#af', el);

  const draw = () => {
    $$('.seg button', el).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    const known = Store.userList();
    form.innerHTML = mode === 'login' ? `
      <div class="form-error hidden"></div>
      <label class="field">Username<input name="u" autocomplete="username" autocapitalize="off" required></label>
      <label class="field">Passcode<input name="p" type="password" autocomplete="current-password" required></label>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Log in</button>
      ${known.length ? `<div class="known">On this device: ${known.map(k => `<button type="button" data-u="${esc(k)}">${esc(k)}</button>`).join('')}</div>` : ''}`
    : `
      <div class="form-error hidden"></div>
      <label class="field">Username<input name="u" autocomplete="username" autocapitalize="off" required maxlength="24"></label>
      <label class="field">Passcode <span style="font-weight:400">(4+ characters)</span><input name="p" type="password" autocomplete="new-password" required minlength="4"></label>
      <div class="row" style="align-items:flex-start">
        <label class="field grow">Bodyweight<input name="bw" type="number" inputmode="decimal" step="0.1" min="25" max="300" required placeholder="${units === 'kg' ? '75' : '165'}"></label>
        <div class="field" style="flex:0 0 116px"><span>Units</span><div class="seg" id="un" style="margin-top:6px"><button type="button" data-v="kg">kg</button><button type="button" data-v="lb">lb</button></div></div>
      </div>
      <div class="field"><span>Strength standards</span><div class="seg" id="sx" style="margin-top:6px"><button type="button" data-v="m">Male</button><button type="button" data-v="f">Female</button></div></div>
      <button class="btn btn-primary btn-block btn-lg" type="submit">Create account</button>
      <p class="tiny muted" style="margin-top:10px">Your account lives only in this browser. Use Profile → Export to move it to another device.</p>`;
    $$('[data-u]', form).forEach(b => b.onclick = () => { form.u.value = b.dataset.u; form.p.focus(); });
    const segs = () => {
      $$('#un button', form).forEach(b => b.classList.toggle('on', b.dataset.v === units));
      $$('#sx button', form).forEach(b => b.classList.toggle('on', b.dataset.v === sex));
    };
    $$('#un button', form).forEach(b => b.onclick = () => { units = b.dataset.v; segs(); form.bw.placeholder = units === 'kg' ? '75' : '165'; });
    $$('#sx button', form).forEach(b => b.onclick = () => { sex = b.dataset.v; segs(); });
    segs();
  };
  $$('.seg button', el).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });

  form.onsubmit = async e => {
    e.preventDefault();
    const err = $('.form-error', form);
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      let key;
      if (mode === 'login') key = await Store.login(form.u.value, form.p.value);
      else {
        const bw = parseFloat(form.bw.value);
        if (!(bw > 0)) throw new Error('Enter your bodyweight.');
        key = await Store.register(form.u.value, form.p.value, { bodyweight: units === 'lb' ? bw * 0.45359237 : bw, sex, units });
      }
      App.login(key);
      toast(mode === 'login' ? `Welcome back, ${esc(Store.displayName())} 👋` : 'Account created — let’s lift 💪');
    } catch (ex) {
      err.textContent = ex.message; err.classList.remove('hidden'); btn.disabled = false;
    }
  };
  draw();
};
