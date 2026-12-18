/* ============================================================
   App shell: session bootstrap, tab router, tab bar.
   ============================================================ */

const App = (() => {
  const TABS = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'workout', label: 'Workout', icon: 'dumbbell' },
    { id: 'body', label: 'Body', icon: 'body' },
    { id: 'progress', label: 'Progress', icon: 'chart' },
    { id: 'profile', label: 'Profile', icon: 'user' }
  ];
  let tab = 'home';
  const root = () => $('#root');

  function start() {
    const u = Store.session();
    if (u) {
      try { Store.load(u); } catch { Store.logout(); return auth(); }
      const hash = location.hash.slice(1);
      tab = TABS.some(t => t.id === hash) ? hash : (Store.active() ? 'workout' : 'home');
      shell();
    } else auth();
  }

  function auth() {
    Sheet.closeAll();
    root().innerHTML = '';
    Views.auth(root());
  }

  function shell() {
    root().innerHTML = '';
    const app = h(`<div class="app"><main id="view"></main>
      <nav class="tabbar" aria-label="Main"><div class="tabbar-inner">${TABS.map(t =>
        `<button class="tab" data-tab="${t.id}" aria-label="${t.label}">${icon(t.icon)}<span>${t.label}</span></button>`).join('')}</div></nav></div>`);
    root().appendChild(app);
    $$('.tab', app).forEach(b => b.onclick = () => go(b.dataset.tab));
    render();
  }

  function go(t, opts = {}) {
    if (t === tab && !opts.force) { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    tab = t;
    history.replaceState(null, '', '#' + t);
    render();
    if (!opts.keepScroll) window.scrollTo(0, 0);
  }

  function render() {
    const main = $('#view'); if (!main) return;
    Views.cleanup && Views.cleanup(); Views.cleanup = null;
    main.innerHTML = '';
    const v = h(`<div class="view"></div>`);
    main.appendChild(v);
    Views[tab](v);
    tabbar();
  }

  function tabbar() {
    $$('.tab').forEach(b => {
      b.classList.toggle('on', b.dataset.tab === tab);
      b.querySelector('.dot')?.remove();
      if (b.dataset.tab === 'workout' && Store.active()) b.appendChild(h('<span class="dot"></span>'));
    });
  }

  function login(user) { Store.load(user); tab = Store.active() ? 'workout' : 'home'; shell(); }
  function logout() { Views.cleanup && Views.cleanup(); Views.cleanup = null; Store.logout(); history.replaceState(null, '', location.pathname); auth(); }

  return { start, go, render, tabbar, login, logout, get tab() { return tab; } };
})();

document.addEventListener('DOMContentLoaded', () => {
  App.start();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});
