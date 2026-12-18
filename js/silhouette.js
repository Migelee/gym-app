/* ============================================================
   IronRank body map: anatomical front/back muscle figure.
   viewBox 200 x 430. Shapes marked mirror:true are drawn for the
   figure's right side and mirrored around x = 100.
   Each muscle group is a <g class="muscle" data-muscle=...> whose
   fill is set from the caller's color map.
   ============================================================ */

const Silhouette = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const SKIN = '#1f1f1e';      // un-mapped body parts (head, hands, knees, feet)
  const GAP = '#0d0d0d';       // separation lines between muscles

  function el(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }

  /* body base shared by both views */
  const BASE = [
    'M100,6 C112,6 119,16 119,29 C119,40 113,50 100,51 C87,50 81,40 81,29 C81,16 88,6 100,6 Z',        // head
    'M90,44 L110,44 L112,64 L88,64 Z',                                                                       // neck
    'M66,64 C80,60 120,60 134,64 C150,68 156,82 154,98 L150,140 C148,160 140,176 136,190 L136,212 L64,212 L64,190 C60,176 52,160 50,140 L46,98 C44,82 50,68 66,64 Z', // torso
    'M52,74 C40,80 36,100 37,122 L39,152 C38,168 34,186 33,204 L44,207 C48,188 54,170 58,152 L62,112 Z',     // R arm
    'M148,74 C160,80 164,100 163,122 L161,152 C162,168 166,186 167,204 L156,207 C152,188 146,170 142,152 L138,112 Z', // L arm
    'M38,204 C30,210 29,222 34,230 C40,234 46,228 46,218 L45,206 Z',                                          // R hand
    'M162,204 C170,210 171,222 166,230 C160,234 154,228 154,218 L155,206 Z',                                  // L hand
    'M64,206 L99,206 L97,302 C96,330 92,370 90,400 L72,400 C70,370 66,330 66,302 C62,270 62,236 64,206 Z',   // R leg
    'M136,206 L101,206 L103,302 C104,330 108,370 110,400 L128,400 C130,370 134,330 134,302 C138,270 138,236 136,206 Z', // L leg
    'M71,398 C66,402 62,410 66,414 L92,414 C93,408 92,402 90,398 Z',                                         // R foot
    'M129,398 C134,402 138,410 134,414 L108,414 C107,408 108,402 110,398 Z'                                  // L foot
  ];

  const FRONT = [
    { m: 'neck',      d: 'M92,46 L108,46 L110,60 C104,64 96,64 90,60 Z' },
    { m: 'traps',     mirror: true, d: 'M91,58 C86,63 76,66 64,67 C74,70 85,70 94,67 Z' },
    { m: 'shoulders', mirror: true, d: 'M63,67 C50,68 43,80 43,95 C43,103 45,109 47,113 C52,103 57,95 65,88 C70,81 70,72 63,67 Z' },
    { m: 'chest',     mirror: true, d: 'M98,70 C88,68 76,70 68,78 C62,86 60,96 63,105 C71,113 88,113 98,109 Z' },
    { m: 'biceps',    mirror: true, d: 'M49,114 C45,124 44,138 46,149 C49,154 55,154 58,149 C61,136 62,121 60,110 C57,104 52,106 49,114 Z' },
    { m: 'forearms',  mirror: true, d: 'M45,157 C39,171 36,188 36,203 C39,208 44,208 46,205 C51,190 55,174 57,158 C54,152 48,152 45,157 Z' },
    { m: 'obliques',  mirror: true, d: 'M86,115 C78,117 72,123 70,133 C70,147 72,161 76,174 C80,178 86,176 87,170 Z' },
    { m: 'abs',       d: 'M89,114 C94,111 106,111 111,114 L112,170 C108,184 92,184 88,170 Z' },
    { m: 'quads',     mirror: true, d: 'M70,208 C62,224 60,248 62,272 C64,288 70,298 78,303 C85,301 90,292 92,280 C94,262 94,238 90,215 C84,207 76,204 70,208 Z' },
    { m: 'adductors', mirror: true, d: 'M93,211 C96,213 99,216 99,221 L98,258 C96,264 93,263 92,257 C91,241 91,226 93,211 Z' },
    { m: 'calves',    mirror: true, d: 'M72,317 C66,331 65,351 68,372 C70,385 74,392 78,394 C82,388 84,376 85,360 C86,344 84,326 80,316 C78,311 74,311 72,317 Z' }
  ];

  const BACK = [
    { m: 'neck',       d: 'M92,44 L108,44 L109,56 C104,58 96,58 91,56 Z' },
    { m: 'upper-back', mirror: true, d: 'M70,75 C79,79 88,87 94,99 L98,115 C88,117 76,115 68,109 C64,99 64,85 70,75 Z' },
    { m: 'traps',      d: 'M100,48 C94,56 82,62 66,67 C78,72 88,80 94,96 L100,113 L106,96 C112,80 122,72 134,67 C118,62 106,56 100,48 Z' },
    { m: 'shoulders',  mirror: true, d: 'M63,67 C50,68 43,80 43,95 C43,103 45,109 47,113 C52,103 57,95 65,88 C70,81 70,72 63,67 Z' },
    { m: 'lats',       mirror: true, d: 'M67,111 C77,118 85,120 89,120 L89,157 C86,165 82,171 78,174 C71,161 65,141 63,124 C63,118 65,113 67,111 Z' },
    { m: 'lower-back', d: 'M91,122 C95,120 105,120 109,122 L112,186 C106,191 94,191 88,186 Z' },
    { m: 'triceps',    mirror: true, d: 'M49,112 C45,122 44,136 46,148 C49,153 55,153 58,148 C61,135 62,119 59,106 C55,101 51,104 49,112 Z' },
    { m: 'forearms',   mirror: true, d: 'M45,157 C39,171 36,188 36,203 C39,208 44,208 46,205 C51,190 55,174 57,158 C54,152 48,152 45,157 Z' },
    { m: 'glutes',     mirror: true, d: 'M99,191 C91,187 79,187 71,194 C65,202 65,216 69,226 C77,234 91,234 99,228 Z' },
    { m: 'hamstrings', mirror: true, d: 'M70,232 C64,250 64,274 68,293 C72,301 78,303 82,301 C87,291 91,273 93,253 C94,242 93,237 91,234 C84,237 76,236 70,232 Z' },
    { m: 'adductors',  mirror: true, d: 'M94,238 C97,240 99,243 99,247 L98,272 C96,276 94,275 93,271 C93,260 93,248 94,238 Z' },
    { m: 'calves',     mirror: true, d: 'M72,312 C64,326 64,346 70,363 C74,373 80,375 84,369 C88,355 88,331 84,317 C80,309 76,309 72,312 Z' }
  ];

  /* decorative definition lines (drawn over muscles, never block taps) */
  const DETAIL = {
    front: ['M100,113 L100,180', 'M90,130 L110,130', 'M90,145 L110,145', 'M89,159 L111,159', 'M100,72 L100,110'],
    back: ['M100,120 L100,188', 'M100,50 L100,112']
  };

  /**
   * render(container, view, colors, onClick, titles, opts)
   *   view: 'front' | 'back'; colors / titles: {muscleKey: value}
   *   opts.label: show FRONT/BACK caption (default true)
   */
  function render(container, view, colors, onClick, titles = {}, opts = {}) {
    const svg = el('svg', { viewBox: '0 0 200 430', class: 'silhouette', role: 'img',
      'aria-label': (view === 'front' ? 'Front' : 'Back') + ' muscle map' });
    const base = el('g', { fill: SKIN });
    BASE.forEach(d => base.appendChild(el('path', { d })));
    svg.appendChild(base);

    for (const spec of (view === 'front' ? FRONT : BACK)) {
      const g = el('g', { class: 'muscle', 'data-muscle': spec.m, tabindex: onClick ? 0 : -1 });
      g.style.fill = colors[spec.m] || '#2c2c2a';
      g.appendChild(el('path', { d: spec.d }));
      if (spec.mirror) g.appendChild(el('path', { d: spec.d, transform: 'translate(200,0) scale(-1,1)' }));
      const t = el('title', {}); t.textContent = titles[spec.m] || MUSCLES[spec.m].name; g.appendChild(t);
      if (onClick) {
        g.addEventListener('click', () => onClick(spec.m));
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(spec.m); } });
      }
      svg.appendChild(g);
    }
    const det = el('g', { stroke: GAP, 'stroke-width': 1.4, fill: 'none', 'pointer-events': 'none', 'stroke-linecap': 'round' });
    DETAIL[view].forEach(d => det.appendChild(el('path', { d })));
    svg.appendChild(det);

    if (opts.label !== false) {
      const label = el('text', { x: 100, y: 428, 'text-anchor': 'middle', class: 'silhouette-label' });
      label.textContent = view === 'front' ? 'FRONT' : 'BACK';
      svg.appendChild(label);
    }
    container.appendChild(svg);
    return svg;
  }

  return { render };
})();
