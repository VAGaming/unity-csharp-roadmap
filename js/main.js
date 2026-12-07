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
  const hud = document.querySelector('.hud');

  // Keep the picture still between pages. Each page opens at the top and the text above the picture differs in
  // height, so clicking a link in the picture would make the whole screen jump. Remember where the picture sat on
  // screen when the link was clicked, and scroll the next page so it sits in the same place.
  const sceneBox = document.querySelector('.scene');
  const ANCHOR_KEY = 'unity-roadmap-scene-top';
  if (sceneBox) {
    sceneBox.addEventListener('click', e => {
      if (!e.target.closest('a') || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      try { sessionStorage.setItem(ANCHOR_KEY, String(sceneBox.getBoundingClientRect().top)); } catch (err) {}
    });
    let anchor = null;
    try { anchor = sessionStorage.getItem(ANCHOR_KEY); sessionStorage.removeItem(ANCHOR_KEY); } catch (err) {}
    if (anchor !== null) {
      let userScrolled = false;
      ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { userScrolled = true; }, {once: true, passive: true}));
      const place = () => {
        if (!userScrolled) scrollTo({top: scrollY + sceneBox.getBoundingClientRect().top - Number(anchor), behavior: 'instant'});
      };
      place();
      // Web fonts arrive after the first layout and change the title's height, so re-place whenever the page
      // resizes in its first two seconds. This runs before the browser paints, so the picture never visibly moves.
      const settle = new ResizeObserver(place);
      settle.observe(document.body);
      setTimeout(() => settle.disconnect(), 2000);
    }
  }
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const VIEW_KEY = 'unity-roadmap-view';
  const sceneLabel = svg ? svg.getAttribute('aria-label') : '';
  let view = 'scene';
  try { if (localStorage.getItem(VIEW_KEY) === 'game') view = 'game'; } catch (e) {}
  const COL = {done: ['#7fb2ff', '#3f7fe0', '#2c5fb0'], now: ['#eceef1', '#b7bbc2', '#8b8f97'], todo: ['#5b5e66', '#43464d', '#36383e']};
  // Light comes from the upper left (left faces are brighter), so shadows fall right and slightly back.
  // Screen offset of a shadow per pixel of cube height.
  const SHADOW = [.62, -.14];
  // Convex hull (monotone chain), used to turn a cube's footprint plus its displaced top into one shadow shape.
  const hull = pts => {
    pts = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
    const half = list => {
      const out = [];
      for (const p of list) {
        while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
        out.push(p);
      }
      out.pop();
      return out;
    };
    return [...half(pts), ...half(pts.reverse())];
  };
  console.assert(hull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]).length === 4, 'hull should drop interior points');
  const stateOf = i => st[i].d === st[i].n ? 'done' : i === cur ? 'now' : 'todo';

  // Scene view: the editor's iso staircase, with the move gizmo on the selected stage.
  const drawScene = (W, H) => {
    const n = STAGES.length;
    const sel = pageStage >= 0 ? pageStage : cur;
    const mL = W * .05, s = W * .9 / n, a = Math.min(s * .4, 72, H * .14), b = a / 2, cy = H - 22 - b;
    const narrow = s < 88, hMax = cy - b - (narrow ? 62 : 76), hMin = Math.max(14, hMax * .12);
    const hz = Math.round(H * .3), d = Math.max(16, a * .9);
    const hOf = i => hMin + (hMax - hMin) * i / (n - 1), xOf = i => mL + s * (i + .5);
    let grid = '', shade = '', blocks = '', labels = '';
    for (let c = -W / 2; c < H - hz; c += d) grid += `M0 ${hz + c}L${W} ${hz + c + W / 2}`;
    for (let c = 0; c < H - hz + W / 2; c += d) grid += `M0 ${hz + c}L${W} ${hz + c - W / 2}`;
    STAGES.forEach((stage, i) => {
      const k = stateOf(i), [t, l, r] = COL[k], cx = xOf(i), h = hOf(i);
      const foot = [[cx, cy - b], [cx + a, cy], [cx, cy + b], [cx - a, cy]];
      const cast = foot.map(([x, y]) => [x + h * SHADOW[0], y + h * SHADOW[1]]);
      shade += `<path d="M${hull([...foot, ...cast]).map(p => p.join(' ')).join('L')}Z"/>`;
      blocks += `<a href="${url(i)}" aria-label="Stage ${i + 1}: ${esc(stage.name)}"><title>Stage ${i + 1}: ${esc(stage.name)}</title>` +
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
      `<linearGradient id="shd" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".05"/></linearGradient>` +
      `<clipPath id="floor"><rect y="${hz}" width="${W}" height="${H - hz}"/></clipPath>` +
      mk('mx', '#ef5a5f') + mk('my', '#5cc66a') + mk('mz', '#4d93ff') + `</defs>` +
      `<rect width="${W}" height="${hz}" fill="url(#sky)"/><rect y="${hz}" width="${W}" height="${H - hz}" fill="#24262a"/>` +
      `<path clip-path="url(#floor)" d="${grid}" stroke="#3b3e45" fill="none"/>` +
      `<rect y="${hz}" width="${W}" height="${(H - hz) * .45}" fill="url(#fog)"/>` +
      `<g fill="url(#shd)">${shade}</g>${blocks}` +
      `<g class="giz${lastSel >= 0 && sel !== lastSel ? ' pop' : ''}" stroke-width="3" stroke-linecap="round" aria-hidden="true">` +
      `<path d="M${gx} ${gy}l24 12" stroke="#ef5a5f" marker-end="url(#mx)"/>` +
      `<path d="M${gx} ${gy}l24 -12" stroke="#4d93ff" marker-end="url(#mz)"/>` +
      `<path d="M${gx} ${gy}v-30" stroke="#5cc66a" marker-end="url(#my)"/>` +
      `<rect x="${gx - 4}" y="${gy - 4}" width="8" height="8" fill="#fff" stroke="none"/></g>` +
      `<g aria-hidden="true">${labels}</g>`;
    lastSel = sel;
  };

  // Game view: the player's camera. A side-on level of seven platforms. The capsule stands on the stage you're viewing
  // (on the home page, your current stage) and jumps to a platform when you click it.
  let game = null, jumping = false;
  const GAME_COL = {done: ['#9cc4ff', '#2c5fb0', '#234c8d', '#fff'], now: ['#ffffff', '#b7bbc2', '#8b8f97', '#1c1d21'], todo: ['#6b6f77', '#43464d', '#36383e', '#d0d3d8']};
  const drawGame = (W, H) => {
    const n = STAGES.length, mL = W * .05, s = W * .9 / n, pw = s * .72, dep = Math.min(10, s * .12);
    const groundY = H - 18;
    const hudBottom = hud && !hud.hidden ? hud.offsetTop + hud.offsetHeight : 44;
    // Leave room above the tallest platform for the capsule and the goal flag, clear of the HUD.
    const hMax = Math.max(48, groundY - hudBottom - 50), hMin = Math.max(24, hMax * .16);
    const hOf = i => hMin + (hMax - hMin) * i / (n - 1), xOf = i => mL + s * i + (s - pw) / 2;
    const hill = (base, amp, f, ph) => {
      let d = `M0 ${groundY}`;
      for (let x = 0; x <= W + 8; x += 8) d += `L${x} ${(groundY - base - amp * Math.sin(x * f + ph) - amp * .5 * Math.sin(x * f * 2.7 + ph * 2)).toFixed(1)}`;
      return d + `L${W} ${groundY}Z`;
    };
    const cloud = (cx, cy, r) => `<g fill="#fff" opacity=".7"><ellipse cx="${cx}" cy="${cy}" rx="${r * 1.6}" ry="${r * .7}"/>` +
      `<ellipse cx="${cx - r * .5}" cy="${cy - r * .35}" rx="${r * .8}" ry="${r * .6}"/><ellipse cx="${cx + r * .45}" cy="${cy - r * .45}" rx="${r * .9}" ry="${r * .7}"/></g>`;
    let plats = '', contact = '';
    STAGES.forEach((stage, i) => {
      const [t, f, sd, tx] = GAME_COL[stateOf(i)], x = xOf(i), h = hOf(i), top = groundY - h;
      // Light comes from the left, so each block shades the ground to its right. The shadow is exactly as deep as the
      // block (front edge to back edge), and taller blocks cast longer ones, stopping short of the next block.
      const L = Math.min((s - pw) * .9, h * .4);
      contact += `<path d="M${x + pw} ${groundY}l${dep} ${-dep}h${L}l${-dep} ${dep}Z"/>`;
      // On a stage page, outline that stage's platform so a click visibly lands somewhere new.
      const ol = i === pageStage ? ' stroke="#fff" stroke-width="2.5" stroke-linejoin="round"' : '';
      plats += `<a href="${url(i)}" aria-label="Stage ${i + 1}: ${esc(stage.name)}"><title>Stage ${i + 1}: ${esc(stage.name)}</title>` +
        `<path fill="${sd}"${ol} d="M${x + pw} ${top}l${dep} ${-dep}V${groundY - dep}L${x + pw} ${groundY}Z"/>` +
        `<path fill="${t}"${ol} d="M${x} ${top}l${dep} ${-dep}h${pw}l${-dep} ${dep}Z"/>` +
        `<rect x="${x}" y="${top}" width="${pw}" height="${h}" fill="${f}"${ol}/>` +
        `<text class="num" x="${x + pw / 2}" y="${top + 18}" fill="${tx}">${i + 1}</text></a>`;
    });
    const last = n - 1, fx = xOf(last) + pw * .8, fy = groundY - hOf(last) - dep / 2;
    const flag = `<g aria-hidden="true"><path d="M${fx} ${fy}V${fy - 40}" stroke="#e6e7ea" stroke-width="2.5"/><path d="M${fx} ${fy - 40}l22 7l-22 7Z" fill="#e5484d"/></g>`;
    // Where the capsule stands on platform i: centred, or left of the flag on the last one.
    const spot = i => [xOf(i) + pw * (i === last ? .36 : .5), groundY - hOf(i) - dep / 2];
    const at = pageStage >= 0 ? pageStage : cur, [px, py] = spot(at), cw = Math.min(18, pw * .4), ch = cw * 2;
    game = {spot, at};
    const hero = `<g aria-hidden="true"><ellipse class="shadow" cx="${px}" cy="${py}" rx="${cw * .75}" ry="2.5" fill="rgba(0,0,0,.3)"/><g class="lift"><g class="capsule">` +
      `<rect x="${px - cw / 2}" y="${py - ch}" width="${cw}" height="${ch}" rx="${cw / 2}" fill="url(#cap)"/>` +
      `<rect x="${px + cw * .02}" y="${py - ch + cw * .55}" width="${cw * .38}" height="${cw * .2}" rx="${cw * .1}" fill="#1c1d21"/></g></g></g>`;
    svg.innerHTML =
      `<defs><linearGradient id="gsky" x2="0" y2="1"><stop offset="0" stop-color="#3e6fa8"/><stop offset="1" stop-color="#a9c6e2"/></linearGradient>` +
      `<linearGradient id="cap" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9bdc4"/></linearGradient>` +
      `<linearGradient id="gshd" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>` +
      `<rect width="${W}" height="${groundY}" fill="url(#gsky)"/>` +
      cloud(W * .14, hudBottom + 34, 16) + cloud(W * .47, hudBottom + 22, 12) + cloud(W * .74, hudBottom + 46, 14) +
      `<path d="${hill(H * .2, H * .04, .009, 1)}" fill="#86a9cb"/><path d="${hill(H * .1, H * .035, .014, 3)}" fill="#6a8fb5"/>` +
      // The ground's top surface recedes behind the blocks so their back edges rest on it, then its front face.
      `<rect y="${groundY - 3 * dep}" width="${W}" height="${3 * dep}" fill="#4a5059"/>` +
      `<rect y="${groundY}" width="${W}" height="${H - groundY}" fill="#2f3238"/><path d="M0 ${groundY}H${W}" stroke="#5c636d"/>` +
      `<g fill="url(#gshd)">${contact}</g>` + plats + flag + hero;
  };

  // Hop the capsule along an arc from its platform to platform `to`, then call done (which opens that page).
  const jump = (to, done) => {
    const lift = svg.querySelector('.lift'), shadow = svg.querySelector('.shadow');
    if (!game || !lift || to === game.at || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const [x0, y0] = game.spot(game.at), [x1, y1] = game.spot(to);
    const ms = Math.min(800, 320 + 90 * Math.abs(to - game.at)), arc = 30 + Math.abs(y1 - y0) * .5, t0 = performance.now();
    jumping = true;
    let finished = false;
    const finish = () => { if (!finished) { finished = true; jumping = false; done(); } };
    const frame = now => {
      const t = Math.min(1, (now - t0) / ms), dx = (x1 - x0) * t, dy = (y1 - y0) * t;
      lift.setAttribute('transform', `translate(${dx} ${dy - arc * 4 * t * (1 - t)})`);
      shadow.setAttribute('transform', `translate(${dx} ${dy})`);
      if (t < 1) return requestAnimationFrame(frame);
      setTimeout(finish, 120); // a beat on landing before the page changes
    };
    requestAnimationFrame(frame);
    setTimeout(finish, ms + 400); // browsers pause animation frames in background tabs; still open the page
  };

  const draw = () => {
    if (!svg) return;
    const W = svg.clientWidth, H = svg.clientHeight;
    if (!W || !H) return;
    if (view === 'game') drawGame(W, H); else drawScene(W, H);
  };

  const applyView = () => {
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    if (hud) hud.hidden = view !== 'game';
    if (svg) svg.setAttribute('aria-label', view === 'game'
      ? 'Game view: the seven stages as platforms. Your character stands on the stage you are viewing, or on your current stage on the home page. Each platform links to its stage page.'
      : sceneLabel);
    lastSel = -1;
    draw();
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
    if (hud) {
      const x = st[cur], go = hud.querySelector('.hud-go');
      hud.querySelector('.hud-st').textContent = all ? 'All 7 stages done' : `Stage ${cur + 1}`;
      hud.querySelector('.hud-nm').textContent = all ? '' : `: ${STAGES[cur].name}`;
      hud.querySelector('.hud-bar i').style.width = Math.round(x.d / x.n * 100) + '%';
      hud.querySelector('.hud-n').textContent = all ? '' : `${x.d}/${x.n}`;
      go.textContent = all ? 'Review' : x.d ? 'Continue' : 'Start';
      go.href = url(cur);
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

  // In the Game view, a plain click on a platform makes the capsule jump there before the page opens.
  // Ctrl, Shift, Alt and middle clicks keep the browser's own behaviour, such as opening a new tab.
  if (svg) svg.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (view !== 'game' || !a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (jumping) return;
    const href = a.getAttribute('href');
    jump([...svg.querySelectorAll('a')].indexOf(a), () => { location.href = href; });
  });

  viewButtons.forEach(b => b.addEventListener('click', () => {
    view = b.dataset.view;
    try { localStorage.setItem(VIEW_KEY, view); } catch (e) {}
    applyView();
  }));

  update();
  applyView();
  if (svg) {
    const sceneObserver = new ResizeObserver(draw);
    sceneObserver.observe(svg);
  }
}
