// Shared script for every page: progress ticks, the Scene picture, code highlighting and Copy buttons.
{
  // One entry per stage page. `total` must match the number of checkboxes on that page (checked below).
  const STAGES = [
    {slug: 'csharp', name: 'C# fundamentals', short: 'C# basics', total: 9},
    {slug: 'editor', name: 'the Unity Editor', short: 'Editor', total: 9},
    {slug: 'scripting', name: 'Unity scripting', short: 'Scripting', total: 10},
    {slug: 'small-games', name: 'small finished games', short: 'Small games', total: 8},
    {slug: 'architecture', name: 'architecture and tools', short: 'Architecture', total: 10},
    {slug: 'specialize', name: 'a specialty', short: 'Specialize', total: 4},
    {slug: 'portfolio', name: 'portfolio and job search', short: 'Portfolio & job', total: 8},
  ];
  const KEY = 'unity-roadmap-v1';
  const root = document.body.dataset.root || '';
  const pageStage = document.body.dataset.stage ? +document.body.dataset.stage - 1 : -1;
  const url = i => `${root}stages/${STAGES[i].slug}.html`;
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  let saved = {};
  const load = () => { try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };
  load();

  const boxes = [...document.querySelectorAll('.checks input')];
  if (pageStage >= 0) {
    const want = Array.from({length: STAGES[pageStage].total}, (_, j) => `c${pageStage + 1}-${j + 1}`).join();
    console.assert(boxes.map(b => b.id).join() === want, 'Checklist ids on this page do not match STAGES total', boxes.map(b => b.id));
  }

  let st = [], cur = 0, lastSel = -1;
  const svg = $('scn');
  const COL = {done: ['#7fb2ff', '#3f7fe0', '#2c5fb0'], now: ['#eceef1', '#b7bbc2', '#8b8f97'], todo: ['#5b5e66', '#43464d', '#36383e']};
  const stateOf = i => st[i].d === st[i].n ? 'done' : i === cur ? 'now' : 'todo';

  const draw = () => {
    if (!svg) return;
    const W = svg.clientWidth, H = svg.clientHeight, n = STAGES.length;
    if (!W || !H) return;
    const sel = pageStage >= 0 ? pageStage : cur;
    const mL = W * .05, s = W * .9 / n, a = Math.min(s * .4, 72, H * .14), b = a / 2, cy = H - 22 - b;
    const narrow = s < 88, hMax = cy - b - (narrow ? 62 : 76), hMin = Math.max(14, hMax * .12);
    const hz = Math.round(H * .3), d = Math.max(16, a * .9);
    const hOf = i => hMin + (hMax - hMin) * i / (n - 1), xOf = i => mL + s * (i + .5);
    let grid = '', shade = '', blocks = '', labels = '';
    for (let c = -W / 2; c < H - hz; c += d) grid += `M0 ${hz + c}L${W} ${hz + c + W / 2}`;
    for (let c = 0; c < H - hz + W / 2; c += d) grid += `M0 ${hz + c}L${W} ${hz + c - W / 2}`;
    STAGES.forEach((stage, i) => {
      const k = stateOf(i), [t, l, r] = COL[k], cx = xOf(i), h = hOf(i), L = h * .45;
      shade += `<path d="M${cx - a} ${cy}L${cx} ${cy + b}L${cx - L} ${cy + b + L * .15}L${cx - a - L} ${cy + L * .15}Z"/>`;
      blocks += `<a href="${url(i)}" aria-label="Stage ${i + 1}: ${esc(stage.name)}">` +
        `<path fill="${l}" d="M${cx - a} ${cy - h}L${cx} ${cy + b - h}V${cy + b}L${cx - a} ${cy}Z"/>` +
        `<path fill="${r}" d="M${cx} ${cy + b - h}L${cx + a} ${cy - h}V${cy}L${cx} ${cy + b}Z"/>` +
        `<path fill="${t}" stroke="rgba(255,255,255,.35)" d="M${cx} ${cy - b - h}L${cx + a} ${cy - h}L${cx} ${cy + b - h}L${cx - a} ${cy - h}Z"/></a>`;
      labels += `<text class="${k}" x="${cx}" y="${i === sel ? cy - h - 46 : cy - b - h - 12}">${narrow ? i + 1 : esc(stage.short)}</text>`;
    });
    const gx = xOf(sel), gy = cy - hOf(sel);
    const mk = (id, c) => `<marker id="${id}" viewBox="0 0 10 10" refX="3" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`;
    svg.innerHTML =
      `<defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#3b3f47"/><stop offset="1" stop-color="#2b2d32"/></linearGradient>` +
      `<linearGradient id="fog" x2="0" y2="1"><stop offset="0" stop-color="#2b2d32"/><stop offset="1" stop-color="#2b2d32" stop-opacity="0"/></linearGradient>` +
      `<clipPath id="floor"><rect y="${hz}" width="${W}" height="${H - hz}"/></clipPath>` +
      mk('mx', '#ef5a5f') + mk('my', '#5cc66a') + mk('mz', '#4d93ff') + `</defs>` +
      `<rect width="${W}" height="${hz}" fill="url(#sky)"/><rect y="${hz}" width="${W}" height="${H - hz}" fill="#24262a"/>` +
      `<path clip-path="url(#floor)" d="${grid}" stroke="#3b3e45" fill="none"/>` +
      `<rect y="${hz}" width="${W}" height="${(H - hz) * .45}" fill="url(#fog)"/>` +
      `<g fill="rgba(0,0,0,.32)">${shade}</g>${blocks}` +
      `<g class="giz${lastSel >= 0 && sel !== lastSel ? ' pop' : ''}" stroke-width="3" stroke-linecap="round" aria-hidden="true">` +
      `<path d="M${gx} ${gy}l24 12" stroke="#ef5a5f" marker-end="url(#mx)"/>` +
      `<path d="M${gx} ${gy}l24 -12" stroke="#4d93ff" marker-end="url(#mz)"/>` +
      `<path d="M${gx} ${gy}v-30" stroke="#5cc66a" marker-end="url(#my)"/>` +
      `<rect x="${gx - 4}" y="${gy - 4}" width="8" height="8" fill="#fff" stroke="none"/></g>` +
      `<g aria-hidden="true">${labels}</g>`;
    lastSel = sel;
  };

  const update = () => {
    st = STAGES.map((stage, i) => {
      let d = 0;
      for (let j = 1; j <= stage.total; j++) if (saved[`c${i + 1}-${j}`]) d++;
      return {d, n: stage.total};
    });
    const first = st.findIndex(x => x.d < x.n), all = first < 0;
    cur = all ? STAGES.length - 1 : first;
    document.querySelectorAll('[data-stage]').forEach(el => {
      const i = +el.dataset.stage - 1;
      el.dataset.state = stateOf(i);
      el.querySelectorAll('.count').forEach(c => { c.textContent = `${st[i].d} of ${st[i].n} ticked`; });
    });
    if ($('pct')) {
      const d = st.reduce((t, x) => t + x.d, 0), n = st.reduce((t, x) => t + x.n, 0), p = Math.round(d / n * 100);
      $('pct').textContent = p;
      $('bar').style.width = p + '%';
      $('ptext').textContent = `${d} of ${n} skills ticked`;
      $('now').textContent = all ? 'the job hunt: every stage is done' : `Stage ${cur + 1}, ${STAGES[cur].name}`;
      $('now').href = url(all ? STAGES.length - 1 : cur);
    }
    draw();
  };

  const syncBoxes = () => boxes.forEach(bx => { bx.checked = !!saved[bx.id]; });
  syncBoxes();
  boxes.forEach(bx => bx.addEventListener('change', () => {
    if (bx.checked) saved[bx.id] = 1; else delete saved[bx.id];
    save();
    update();
  }));

  // Coming back with the Back button restores the old page from cache, so re-read ticks made on other pages.
  window.addEventListener('pageshow', e => { if (e.persisted) { load(); syncBoxes(); update(); } });

  const reset = $('reset');
  if (reset) {
    let armed = false, timer;
    reset.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        reset.textContent = 'Click again to clear';
        timer = setTimeout(() => { armed = false; reset.textContent = 'Reset progress'; }, 3000);
        return;
      }
      clearTimeout(timer);
      armed = false;
      reset.textContent = 'Reset progress';
      saved = {};
      save();
      syncBoxes();
      update();
    });
  }

  // Light C# highlighting: comments, strings, keywords, then capitalised type names.
  const KW = 'using|namespace|public|private|protected|internal|static|readonly|const|class|struct|interface|enum|void|int|float|bool|string|var|new|return|typeof|if|else|for|foreach|while|in|out|ref|true|false|null|this|base|event|async|await|yield|override|virtual|abstract|get|set|break|continue';
  const TOKENS = new RegExp(`(\\/\\/.*$)|(\\$?&quot;[^\\n]*?&quot;)|\\b(${KW})\\b|\\b([A-Z][A-Za-z0-9]*)\\b`, 'gm');
  const hl = t => esc(t).replace(TOKENS, (m, c, q, k, ty) =>
    c ? `<span class="c">${c}</span>` : q ? `<span class="s">${q}</span>` : k ? `<span class="k">${k}</span>` : `<span class="t">${ty}</span>`);
  document.querySelectorAll('code[data-hl]').forEach(el => { el.innerHTML = hl(el.textContent); });

  document.querySelectorAll('.copy').forEach(btn => btn.addEventListener('click', async () => {
    const el = btn.closest('.codebox').querySelector('code');
    try {
      await navigator.clipboard.writeText(el.textContent);
      btn.textContent = 'Copied';
    } catch (e) {
      const r = document.createRange();
      r.selectNodeContents(el);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      btn.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
  }));

  update();
  if (svg) {
    const sceneObserver = new ResizeObserver(draw);
    sceneObserver.observe(svg);
  }
}
