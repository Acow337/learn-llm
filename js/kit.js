/* 组件库：路由、公式、舞台（可交互画面）、滑杆、播放器、坐标轴。所有章节共用。 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', doc = document, root = doc.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q, r = doc) => r.querySelector(q), $$ = (q, r = doc) => [...r.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mix = (A, u) => { const i = clamp(Math.floor(u), 0, A.length - 1), a = A[i], b = A[Math.min(A.length - 1, i + 1)], f = u - i; return a.map ? a.map((x, k) => x + (b[k] - x) * f) : a + (b - a) * f; };   // 在记录之间插值
  const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
  const html = s => { const t = doc.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };

  /* ---- 数字 ---- */
  const num = (x, k = 2) => { if (!isFinite(x)) return isNaN(x) ? '—' : (x > 0 ? '∞' : '−∞'); const s = Math.abs(x).toFixed(k); return (x < 0 && +s !== 0 ? '−' : '') + s; };
  const trim = (v, k) => { const a = Math.abs(v), d = k ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2); return num(v, d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); };
  const cn = (x, k) => { for (const [u, n] of [['万亿', 1e12], ['亿', 1e8], ['万', 1e4]]) if (Math.abs(x) >= n * .99995) return trim(x / n, k) + ' ' + u; return trim(x, k); };
  const sup = n => String(n).replace(/[-\d]/g, c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
  const sci = (x, k = 1) => { if (!x) return '0'; let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e; if (+m.toFixed(k) >= 10) { m /= 10; e++; } return num(m, k) + '×10' + sup(e); };

  /* ---- 公式：KaTeX 异步加载；没到之前（或断网时）用下面这个小排版器顶上 ---- */
  const MAC = { '\\da': '\\htmlClass{k-da}{#1}', '\\pa': '\\htmlClass{k-pa}{#1}', '\\er': '\\htmlClass{k-er}{#1}', '\\pr': '\\htmlClass{k-pr}{#1}' };
  const SYM = { theta: 'θ', times: '×', partial: '∂', '|': '‖', pi: 'π', sum: '∑', nabla: '∇', beta: 'β', eta: 'η', cdot: '·', leftarrow: ' ← ', approx: ' ≈ ', top: '⊤', cdots: '⋯', mid: ' | ', delta: 'δ', sigma: 'σ', dots: '…', Delta: 'Δ', alpha: 'α', propto: ' ∝ ', star: '⋆', tau: 'τ', Rightarrow: ' ⇒ ', varphi: 'φ', phi: 'φ', odot: ' ⊙ ', epsilon: 'ε', lVert: '‖', rVert: '‖', lambda: 'λ', succ: ' ≻ ', ell: 'ℓ', ne: ' ≠ ', ge: ' ≥ ', le: ' ≤ ', infty: '∞', cap: ' ∩ ', cup: ' ∪ ', in: ' ∈ ', sim: ' ~ ', to: ' → ', ',': ' ', ';': ' ', ' ': ' ', '!': '', quad: '　', qquad: '　　', left: '', right: '', bigl: '', bigr: '', Bigl: '', Bigr: '' };
  const plain = s => {
    let i = 0; const run = end => { let o = ''; while (i < s.length && s[i] !== end) o += one(); return o; }, skip = () => { while (s[i] === ' ') i++; };
    const arg = () => { skip(); return one(); }, raw = () => { skip(); if (s[i] !== '{') return esc(s[i++]); const a = ++i; let d = 1; while (d && i < s.length) { d += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0; i++; } return esc(s.slice(a, i - 1)); };
    const fr = (a, b, c = '') => `<span class="fr${c}"><span>${a}</span><span>${b}</span></span>`;
    function one() {
      const c = s[i++]; if (c === '{') { const r = run('}'); i++; return r; } if (c === '^' || c === '_') { const t = c === '^' ? 'sup' : 'sub'; return `<${t}>${arg()}</${t}>`; }
      if (c === '&') return '　'; if (c === '=') return ' = '; if (c === '-') return '−'; if (c !== '\\') return /[a-zA-Z]/.test(c) ? `<i>${c}</i>` : esc(c);
      const m = /^(?:[a-zA-Z]+|[\s\S])/.exec(s.slice(i))[0]; i += m.length;
      if (MAC['\\' + m]) return `<span class="k-${m}">${arg()}</span>`; if (m === 'frac' || m === 'tfrac') { const a = arg(); return fr(a, arg()); } if (m === 'sqrt') return `√<span class="rt">${arg()}</span>`;
      if (m === 'text' || m === 'mathrm' || m === 'mathbb') return raw(); if (m === 'operatorname') return raw() + ' ';
      if (m === 'underbrace') { const a = arg(); skip(); if (s[i] !== '_') return a; i++; return fr(a, arg(), ' ub'); }
      if (m === 'hat' || m === 'bar') return `<span class="${m}">${arg()}</span>`; if (m === 'begin') return (raw() === 'pmatrix' ? '(' : '') + '<span class="mx">'; if (m === 'end') return '</span>' + (raw() === 'pmatrix' ? ')' : ''); if (m === '\\') return '<br>';
      return m in SYM ? SYM[m] : ` ${m} `;
    }
    return run();
  };
  let ready = false;
  const tex = (s, d) => ready ? katex.renderToString(s, { displayMode: !!d, throwOnError: false, strict: false, trust: true, macros: { ...MAC } }) : `<span class="tex" data-d="${d ? 1 : ''}" data-t="${esc(s)}">${plain(s)}</span>`;
  const rich = s => s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => tex(t, true)).replace(/\$([^$\n]+?)\$/g, (_, t) => tex(t));
  const upgrade = () => { ready = true; $$('.tex').forEach(c => { const w = doc.createElement('span'); w.innerHTML = tex(c.dataset.t, c.dataset.d); c.replaceWith(...w.childNodes); }); };
  (function load(urls) { if (!urls.length || ready) return; let n = 0, gone = false; const next = () => { if (!gone && n < 2) { gone = true; load(urls.slice(1)); } }, l = doc.createElement('link'), s = doc.createElement('script'); l.rel = 'stylesheet'; l.href = urls[0] + 'katex.min.css'; s.src = urls[0] + 'katex.min.js'; for (const e of [l, s]) { e.onload = () => { if (++n === 2 && !ready) upgrade(); }; e.onerror = next; doc.head.append(e); } setTimeout(next, 6000); })
    (['https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.21/', 'https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/']);
  $$('link[media=print]').forEach(l => { l.media = 'all'; });

  /* ---- 颜色：画布需要解析后的颜色 ---- */
  const probe = html('<i hidden></i>'); doc.body.append(probe); let cache = {};
  const col = n => cache[n] || (probe.style.color = `var(--${n})`, cache[n] = getComputedStyle(probe).color);
  const rgb = n => (cache['#' + n] ||= (() => { const c = doc.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = col(n); x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); })());
  const isNight = () => { const a = rgb('paper'); return a[0] + a[1] + a[2] < 380; };
  /* 热力图格子上的字：按格子的实际颜色选黑或白，两种主题都看得清 */
  const tone = (v, k = 'qing') => { const p = Math.round(Math.min(1, Math.abs(v)) * 50) * 2; return cache[`~${k}${p}`] ||= (() => { probe.style.color = `color-mix(in oklab,var(--${k}) ${p}%,var(--paper))`; const c = doc.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = getComputedStyle(probe).color; x.fillRect(0, 0, 1, 1); const [r, g, b] = [...x.getImageData(0, 0, 1, 1).data].map(n => (n /= 255) <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return `style="fill:${.2126 * r + .7152 * g + .0722 * b > .179 ? '#000' : '#fff'}"`; })(); };
  const themeFns = new Set(), rethem = () => { cache = {}; themeFns.forEach(f => f()); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', rethem);
  new MutationObserver(rethem).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---- 生命周期：离开章节时全部停掉 ---- */
  let ctx = [];
  const off = f => { ctx.push(f); return f; };
  const leave = () => { const c = ctx; ctx = []; c.forEach(f => { try { f(); } catch (e) { console.error(e); } }); };

  /* ---- SVG 小助手 ---- */
  const N = x => typeof x === 'number' ? +x.toFixed(2) : x;
  const S = {
    t: (x, y, s, c = '', a = '') => `<text x="${N(x)}" y="${N(y)}" class="${c}" ${a}>${s}</text>`,
    l: (a, b, x, y, c = 's-ink', w = 1.5, o = '') => `<line x1="${N(a)}" y1="${N(b)}" x2="${N(x)}" y2="${N(y)}" class="${c}" stroke-width="${w}" stroke-linecap="round" ${o}/>`,
    r: (x, y, w, h, c = 'f-ink', a = '') => `<rect x="${N(x)}" y="${N(y)}" width="${N(Math.max(0, w))}" height="${N(Math.max(0, h))}" class="${c}" ${a}/>`,
    c: (x, y, r, c = 'f-ink', a = '') => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" class="${c}" ${a}/>`,
    p: (d, c = 's-ink f-none', w = 2, a = '') => `<path d="${d}" class="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${a}/>`,
    path: pts => pts.map((p, i) => (i ? 'L' : 'M') + N(p[0]) + ' ' + N(p[1])).join(''),
    arrow(x1, y1, x2, y2, k = 'ink', w = 2, a = '') {
      const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return '';
      const u = (x2 - x1) / L, v = (y2 - y1) / L, s = Math.min(5 + w * 2.2, L * .6), bx = x2 - u * s, by = y2 - v * s, q = s * .5;
      return `<g ${a}><line x1="${N(x1)}" y1="${N(y1)}" x2="${N(bx)}" y2="${N(by)}" class="s-${k}" stroke-width="${w}" stroke-linecap="round"/><path d="M${N(x2)} ${N(y2)}L${N(bx - v * q)} ${N(by + u * q)}L${N(bx + v * q)} ${N(by - u * q)}Z" class="f-${k}"/></g>`;
    },
    g: (s, a = '') => `<g ${a}>${s}</g>`,
    /* 活字块 */
    zi: (x, y, w, s, c = 'f-paper', tc = '', o = '') => { const h = w * 1.06, d = Math.max(3, w * .1); return `<g ${o}><rect x="${N(x)}" y="${N(y + d)}" width="${N(w)}" height="${N(h)}" rx="3" class="f-ink"/><rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" rx="3" class="${c} s-ink" stroke-width="1"/><text x="${N(x + w / 2)}" y="${N(y + h * .5)}" dominant-baseline="central" class="mid ${tc || (c === 'f-huang' ? 'f-dk' : '')}" style="font:700 ${N([...String(s)].length > 1 ? w * 1.05 / [...String(s)].length : w * .6)}px var(--song)">${s}</text></g>`; },
    hit: (n, label = '') => `data-hit="${n}" tabindex="0" role="button" aria-label="${esc(label || n)}"`,
    drag: (n, label = '') => `data-drag="${n}" tabindex="0" role="slider" aria-label="${esc(label || n)}"`,
    knob: (x, y, k, n, label = '', r = 11) => `<g data-drag="${n}" tabindex="0" role="slider" aria-label="${esc(label || n)}"><circle cx="${N(x)}" cy="${N(y)}" r="22" fill="transparent"/><circle cx="${N(x)}" cy="${N(y)}" r="${r}" class="f-${k} s-paper" stroke-width="3"/></g>`,
  };

  /* 热力格颜色：v 在 −1..1，正数用指定颜料，负数用墨色 */
  const heat = (v, k = 'qing') => `style="fill:color-mix(in oklab,var(--${v < 0 ? 'ink' : k}) ${(Math.min(1, Math.abs(v)) * 100).toFixed(0)}%,var(--paper))"`;

  /* 坐标轴。返回换算函数和画好的 svg 字符串 */
  function axes({ w, h, yl = '', xl = '', l = 46, r = 14, t = yl ? 32 : 16, b = xl ? 42 : 36, x, y, xt = [], yt = [], logx, logy, fx = trim, fy = trim, grid = true }) {
    const U = logx ? v => Math.log(v / x[0]) / Math.log(x[1] / x[0]) : v => (v - x[0]) / (x[1] - x[0]);
    const V = logy ? v => Math.log(v / y[0]) / Math.log(y[1] / y[0]) : v => (v - y[0]) / (y[1] - y[0]);
    const X = v => l + U(v) * (w - l - r), Y = v => h - b - V(v) * (h - t - b);
    const iX = p => { const u = (p - l) / (w - l - r); return logx ? x[0] * (x[1] / x[0]) ** u : x[0] + u * (x[1] - x[0]); };
    const iY = p => { const u = (h - b - p) / (h - t - b); return logy ? y[0] * (y[1] / y[0]) ** u : y[0] + u * (y[1] - y[0]); };
    let s = '';
    for (const v of yt) s += (grid ? S.l(l, Y(v), w - r, Y(v), 's-rule', 1) : '') + S.t(l - 8, Y(v) + 5, fy(v), 'end sm f-ink2');
    s += S.l(l, h - b, w - r, h - b, 's-ink', 1.5);
    for (const v of xt) s += S.l(X(v), h - b, X(v), h - b + 5, 's-ink', 1) + S.t(X(v), h - b + 20, fx(v), 'mid sm f-ink2');
    if (xl) s += S.t(w - r, h - 2, xl, 'end sm b');
    if (yl) s += S.t(0, 13, yl, 'sm b');
    return { X, Y, iX, iY, svg: s, l, r, t, b, w, h };
  }

  /* ---- 舞台 ---- */
  let sid = 0;
  function stage(el, { title, hint = '', wide = false } = {}) {
    el.classList.add('stage'); if (wide) el.classList.add('wide');
    el.innerHTML = `<div class="in gut">${title ? `<div class="hd"><h3>${title}</h3>${hint ? `<p>${rich(hint)}</p>` : ''}</div>` : ''}<div class="view"></div><div class="side"></div></div>`;
    const s = { el, id: 'v' + (++sid), n: 0, view: $('.view', el), side: $('.side', el), vis: true, off };
    const io = new IntersectionObserver(e => { s.vis = e[0].isIntersecting; if (s.vis && s.onshow) { const f = s.onshow; s.onshow = null; f(); } }, { threshold: .12 }); io.observe(el); off(() => io.disconnect());
    s.ctl = () => s._c || (s._c = s.side.appendChild(html('<div class="ctl"></div>')));
    s.say = t => { s._s ||= s.side.appendChild(html('<p class="say" aria-live="polite"></p>')); const r = rich(t); if (s._t !== r) { s._t = r; s._s.innerHTML = r; } };
    return s;
  }
  const place = (s, el, into) => { (into || s.ctl()).append(el); return el; };

  const first = (paint, box) => { try { paint(); } catch { queueMicrotask(() => { try { paint(); } catch (e) { console.error('画面出错', e); box.innerHTML = '<p>这个画面没能加载，正文不受影响。</p>'; } }); } };
  function view(s, { h: H, draw, drag = {}, hit = {}, key, label = '', free = false, into }) {
    const svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', label); if (free) svg.classList.add('free'); if (drag.bg) svg.classList.add('pan');
    (into || s.view).append(svg);
    const api = { svg, w: 0, h: 0 }; let q = 0, held = null;
    const paint = () => {
      q = 0; const w = (into || s.view).clientWidth; if (!w) return; const h = typeof H === 'function' ? H(w) : H;
      if (w !== api.w || h !== api.h) { svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px'; api.w = w; api.h = h; }
      const a = doc.activeElement, f = a && svg.contains(a) && (a.dataset.drag ? `[data-drag="${a.dataset.drag}"]` : a.dataset.hit ? `[data-hit="${a.dataset.hit}"]` : '');
      svg.innerHTML = draw(w, h); if (f) $(f, svg)?.focus({ preventScroll: true });
    };
    api.draw = () => { if (doc.hidden) paint(); else if (!q) q = requestAnimationFrame(paint); };
    api.now = paint;
    const at = e => { const b = svg.getBoundingClientRect(), k = api.w / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
    /* 拖动。手指按住把手，就归画面管，页面不跟着滚；按在空白处先看方向：横着走是拖，竖着走仍是滚动页面，点一下就跳到那里。
       touch-action 管不到 svg 里面的元素（Chrome），所以另外拦一次 touchstart / touchmove；重画会换掉手指下的节点，拦截要直接挂在它身上。 */
    let pid = null, last = null, tap = null;
    const grab = (n, x, y) => { const [k, ...r] = n.split(':'); held = [k, r.join(':')]; last = [x, y]; drag[k](x, y, held[1], 'down'); api.draw(); };
    svg.addEventListener('pointerdown', e => {
      const d = e.target.closest('[data-drag]'), n = d ? d.dataset.drag : (drag.bg && !e.target.closest('[data-hit]') ? 'bg' : null);
      if (!n || !drag[n.split(':')[0]] || (held && !e.isPrimary)) return;
      held = tap = null; pid = e.pointerId; try { svg.setPointerCapture(pid); } catch { } const [x, y] = at(e);
      if (!d && e.pointerType === 'touch') { tap = [x, y]; return; }
      e.preventDefault(); d?.focus?.({ preventScroll: true }); grab(n, x, y);
    });
    svg.addEventListener('pointermove', e => {
      if (e.pointerId !== pid || !(held || tap)) return; const [x, y] = at(e);
      if (tap && Math.hypot(x - tap[0], y - tap[1]) > 4) { const t = tap; tap = null; if (Math.abs(x - t[0]) > Math.abs(y - t[1])) grab('bg', ...t); }
      if (held) { last = [x, y]; drag[held[0]](x, y, held[1], 'move'); api.draw(); }
    });
    const drop = e => {
      if (e.pointerId !== pid) return; if (tap && e.type === 'pointerup') grab('bg', ...tap); tap = null;
      if (held) { const k = held, [x, y] = e.type === 'pointerup' ? at(e) : last; held = null; drag[k[0]](x, y, k[1], 'up'); api.draw(); }
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => svg.addEventListener(t, drop));
    if (Object.keys(drag).length) {
      const stop = e => { if (held && e.cancelable) e.preventDefault(); }, now = { passive: false };
      svg.addEventListener('touchstart', e => { stop(e); e.target.addEventListener('touchmove', stop, now); }, now); svg.addEventListener('touchmove', stop, now);
    }
    const doHit = n => { const [k, ...r] = n.split(':'); if (hit[k]) { hit[k](r.join(':')); api.draw(); } };
    svg.addEventListener('click', e => { const g = e.target.closest('[data-hit]'); if (g) doHit(g.dataset.hit); });
    svg.addEventListener('keydown', e => {
      const g = e.target.closest?.('[data-hit]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); doHit(g.dataset.hit); return; }
      const d = e.target.closest?.('[data-drag]'), m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (d && m && key) { e.preventDefault(); e.stopPropagation(); key(d.dataset.drag, ...m); api.draw(); }
    });
    const ro = new ResizeObserver(() => { if ((into || s.view).clientWidth !== api.w) paint(); }); ro.observe(into || s.view); off(() => { ro.disconnect(); cancelAnimationFrame(q); });
    first(paint, into || s.view); return api;
  }

  function canvas(s, { h: H, draw, into, label = '' }) {
    const c = doc.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); (into || s.view).append(c);
    const api = { el: c, w: 0, h: 0 }; let q = 0;
    const paint = () => { q = 0; const w = (into || s.view).clientWidth; if (!w) return; const h = typeof H === 'function' ? H(w) : H, d = Math.min(2, devicePixelRatio || 1);
      if (w !== api.w || h !== api.h || c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; api.w = w; api.h = h; }
      const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); draw(g, w, h); };
    api.draw = () => { if (doc.hidden) paint(); else if (!q) q = requestAnimationFrame(paint); }; api.now = paint;
    const ro = new ResizeObserver(() => { if ((into || s.view).clientWidth !== api.w) paint(); }); ro.observe(into || s.view); themeFns.add(paint); off(() => { ro.disconnect(); themeFns.delete(paint); cancelAnimationFrame(q); });
    first(paint, into || s.view); return api;
  }

  function loop(s, fn) {
    let id = 0, last = 0, on = false;
    const tick = t => { id = 0; if (!on) return; const dt = clamp((t - last) / 1000, 0, .05); last = t; if (s.vis && fn(dt) === false) { on = false; return; } id = requestAnimationFrame(tick); };
    const a = { start() { if (on) return; on = true; last = performance.now(); id = requestAnimationFrame(tick); }, stop() { on = false; cancelAnimationFrame(id); }, get on() { return on; } };
    off(a.stop); return a;
  }
  function tween(ms, fn, done) {
    if (calm || ms <= 0 || doc.hidden) { fn(1); done?.(); return { stop() { } }; }
    let t0 = 0, id; const step = t => { t0 ||= t; const u = Math.min(1, (t - t0) / ms); fn(ease(u)); if (u < 1) id = requestAnimationFrame(step); else done?.(); };
    id = requestAnimationFrame(step); const a = { stop() { cancelAnimationFrame(id); } }; off(a.stop); return a;
  }

  /* ---- 双栏与叠层 ---- */
  const split = (s, c = 'two') => { const d = html(`<div class="${c}"><div></div><div></div></div>`); s.view.append(d); return [...d.children]; };
  /* 青绿等高线：level(x像素, y像素) → 0..1，0 是谷底 */
  function relief(w, h, level, bands = 14) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const ramp = (isNight() ? ['#e6d6a2', '#7dbb9c', '#2f8573', '#1f5f80', '#0d2f45'] : ['#f6e7bd', '#a9d2a6', '#4fa88b', '#2f7ea3', '#16527c']).map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    const c = doc.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), V = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) V[y * w + x] = clamp(level(x, y), 0, 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = V[i], b = Math.floor(v * bands), r = x + 1 < w ? V[i + 1] : v, d = y + 1 < h ? V[i + w] : v, edge = Math.floor(r * bands) !== b || Math.floor(d * bands) !== b;
      const q = Math.min(.9999, (b + .5) / bands) * 4, k = Math.floor(q), f = q - k, sh = clamp(1 + (v - r + (v - d)) * -9, .82, 1.15) * (edge ? .8 : 1);
      for (let j = 0; j < 3; j++) im.data[i * 4 + j] = clamp((ramp[k][j] + (ramp[k + 1][j] - ramp[k][j]) * f) * sh, 0, 255); im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  /* ---- 控件 ---- */
  function slider(s, { label, min, max, step = .01, value, fmt = v => num(v), k = 'ink', on, log, into }) {
    const el = html(`<label class="sl"><span>${rich(label)}</span><output></output><input type="range" id="${s.id}-${++s.n}"></label>`), i = $('input', el), o = $('output', el);
    const R = 1000, enc = v => log ? Math.round(R * Math.log(v / min) / Math.log(max / min)) : v, dec = v => log ? min * (max / min) ** (v / R) : +v;
    i.min = log ? 0 : min; i.max = log ? R : max; i.step = log ? 1 : step; i.style.setProperty('--c', `var(--${k})`);
    const show = () => { i.style.setProperty('--p', 100 * (i.value - i.min) / (i.max - i.min) + '%'); o.textContent = fmt(api.v); i.setAttribute('aria-valuetext', o.textContent); };
    const api = { v: value, el, input: i, set(v) { api.v = v; i.value = enc(v); show(); }, range(a, b) { min = a; max = b; i.min = a; i.max = b; show(); } };
    i.addEventListener('input', () => { api.v = dec(i.value); show(); on?.(api.v); }); api.set(value); place(s, el, into); return api;
  }
  const row = (s, into) => place(s, html('<div class="row"></div>'), into);
  const btn = (r, text, fn, c = '') => { const b = html(`<button type="button" class="${c}">${text}</button>`); b.addEventListener('click', () => fn(b)); r.append(b); return b; };
  function seg(s, { label = '', opts, value, on, into }) {
    const el = html(`<div class="seg${opts.length > 3 ? ' full' : ''}" role="group" aria-label="${esc(label.replace(/<[^>]+>/g, ''))}">${label ? `<span>${rich(label)}</span>` : ''}</div>`), api = { v: value, el, set(v) { api.v = v; bs.forEach(([k, b]) => b.setAttribute('aria-pressed', k === v)); } };
    const bs = opts.map(([k, t]) => { const b = html(`<button type="button">${rich(t)}</button>`); b.addEventListener('click', () => { api.set(k); on?.(k); }); el.append(b); return [k, b]; });
    api.set(value); place(s, el, into); return api;
  }
  function nums(s, items) {
    const el = html(`<div class="nums">${items.map(([k, t, c]) => `<div><b class="${c ? 'k-' + c : ''}" data-k="${k}">—</b>${rich(t)}</div>`).join('')}</div>`); s.side.append(el);
    const m = Object.fromEntries($$('b', el).map(b => [b.dataset.k, b])); return o => { for (const k in o) if (m[k].innerHTML !== String(o[k])) m[k].innerHTML = o[k]; };
  }
  /* 窄屏上画面比屏幕宽，让镜头跟着步骤走。C[k] 是第 k 步该看的横向位置（占画面宽度的比例） */
  const follow = (box, C) => t => { const W = box.clientWidth, w = box.scrollWidth; if (w <= W + 2) return; const k = clamp(Math.ceil(t - 1e-6), 0, C.length - 1), a = C[Math.max(0, k - 1)], u = ease(clamp((t - k + 1) / .4, 0, 1)); box.scrollLeft = clamp((a + (C[k] - a) * u) * w - W / 2, 0, w - W); };
  /* 分步播放器：画面是时间 t 的纯函数，可以播放，也可以拖着看 */
  function player(s, { n, on, cap, sec = 1.1, hold = 1.5, auto = true, start = 0 }) {
    const el = html(`<div class="pl full"><div class="row"><button type="button" aria-label="上一步">◀</button><button type="button" class="go">播放</button><button type="button" aria-label="下一步">▶</button></div><input type="range" min="0" step="0.01" aria-label="拖动进度" id="${s.id}-t"></div>`);
    const [pv, pb, nx] = $$('button', el), i = $('input', el); let to = 0, wait = 0, mine = false; const api = { t: start, n, el };
    const show = () => { i.max = api.n; i.value = api.t; i.style.setProperty('--p', 100 * api.t / api.n + '%'); if (cap) s.say(cap(Math.min(api.n, Math.ceil(api.t - .02)))); on(api.t); };
    const L = loop(s, dt => { if (wait > 0) { wait -= dt; return; } api.t = Math.min(to, api.t + dt / sec); show(); if (api.t >= to - 1e-6) { api.t = to; if (!api.play || to >= api.n) { stop(); return false; } wait = hold; to++; } });
    const stop = () => { api.play = false; pb.textContent = api.t >= api.n ? '重播' : '播放'; };
    /* 读者可能在画面完全露出之前就动手：这时照样把数据取来，只是不再自动播放 */
    const first = () => { const f = s.onshow; s.onshow = null; if (f && f !== api.run) { mine = true; f(); } };
    api.stop = () => { first(); stop(); L.stop(); };
    api.auto = () => { if (mine) show(); else if (calm) api.go(api.n); else { show(); api.run(); } };
    api.go = v => { api.stop(); api.t = clamp(v, 0, api.n); show(); };
    api.to = v => { api.stop(); v = clamp(v, 0, api.n); if (calm || doc.hidden) return api.go(v); if (v > api.t) { to = v; wait = 0; L.start(); } else api.go(v); };
    api.run = () => { first(); if (api.t >= api.n) api.t = 0; api.play = true; pb.textContent = '暂停'; to = Math.floor(api.t + 1e-6) + 1; wait = 0; L.start(); };
    api.reset = m => { api.stop(); if (m) api.n = m; api.t = 0; show(); };
    pb.onclick = () => { mine = true; if (api.play) api.stop(); else api.run(); }; nx.onclick = () => { mine = true; api.to(Math.floor(api.t + 1e-6) + 1); }; pv.onclick = () => { mine = true; api.go(Math.ceil(api.t - 1e-6) - 1); };
    i.oninput = () => { mine = true; api.stop(); api.t = +i.value; show(); };
    place(s, el); show(); if (auto && !calm) s.onshow = api.run; return api;
  }

  /* ---- 代码高亮 ---- */
  const code = (t) => { const e = esc(t.replace(/^\n+|\s+$/g, '')); return `<div class="code"><button type="button" data-copy>复制</button><pre><code>${e.replace(/(#[^\n]*)|(&quot;[^\n]*?&quot;|&#39;[^\n]*?&#39;)|\b(def|return|for|in|if|else|elif|while|import|from|as|class|lambda|not|and|or|with|None|True|False|print|range|len|sum|max|min|zip)\b|\b(\d[\d_.]*(?:e-?\d+)?)\b/g, (m, c, q, k, n) => c ? `<span class="c">${c}</span>` : q ? `<span class="s">${q}</span>` : k ? `<span class="k">${k}</span>` : `<span class="n">${n}</span>`)}</code></pre></div>`; };
  doc.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (!b) return; const t = $('code', b.parentNode).textContent; const ok = () => { b.textContent = '已复制'; setTimeout(() => { b.textContent = '复制'; }, 1500); }; try { navigator.clipboard.writeText(t).then(ok, () => { b.textContent = '请手动选中'; }); } catch { b.textContent = '请手动选中'; } });

  /* ---- 章节与路由 ---- */
  const chapters = [], VOLS = [null, ['山巅', '机器怎么“学”'], ['山腰', '造一台会接话的机器'], ['山谷', '预训练：从零读起'], ['江岸', '后训练：从会接话到会帮忙'], ['入海', '让一万块显卡一起转'], ['登楼', '回头看全程']];
  const read = { get() { try { return JSON.parse(localStorage.getItem('llm-read') || '[]'); } catch { return []; } }, add(id) { try { const a = this.get(); if (!a.includes(id)) localStorage.setItem('llm-read', JSON.stringify([...a, id])); } catch { } } };
  const chapter = c => { c.no = chapters.length + 1; chapters.push(c); };
  const main = $('#main'), home = $('#home');

  function nav(cur) {
    const done = read.get();
    $('.trail').innerHTML = chapters.map((c, i) => `<a href="#${c.id}" title="第 ${c.no} 章　${c.title}" aria-label="第 ${c.no} 章 ${c.title}" class="${c === cur ? 'on' : done.includes(c.id) ? 'done' : ''} ${i && chapters[i - 1].vol !== c.vol ? 'gap' : ''}"></a>`).join('');
    $('.toc').innerHTML = range(VOLS.length - 1, i => i + 1).map(v => `<section data-vol="${v}"><h3>${VOLS[v][0]}　${VOLS[v][1]}</h3>${chapters.filter(c => c.vol === v).map(c => `<a href="#${c.id}" class="${c === cur ? 'on' : ''}"><i>${c.no}</i><span><b>${c.title}</b><small>${c.topic}${done.includes(c.id) ? '（读过）' : ''}</small></span></a>`).join('')}</section>`).join('');
  }
  function render(c) {
    const pv = chapters[c.no - 2], nx = chapters[c.no], el = doc.createElement('article'); el.dataset.vol = c.vol;
    el.innerHTML = `<header class="open"><canvas aria-hidden="true"></canvas><div class="in gut"><p>第 ${c.no} 章　${c.topic}</p><h1>${c.title}</h1><p class="ask">${c.ask}</p></div></header>${rich(c.html)}
      ${c.sum ? `<section class="sum"><div class="gut"><h2>带走三句话</h2><ol>${c.sum.map(x => `<li>${rich(x)}</li>`).join('')}</ol></div></section>` : ''}
      ${c.quiz ? '<section class="quiz"></section>' : ''}
      <nav class="turn">${pv ? `<a class="pv" href="#${pv.id}"><small>上一章</small><b>${pv.title}</b></a>` : `<a class="pv" href="#home"><small>回到</small><b>首页</b></a>`}${nx ? `<a class="nx" href="#${nx.id}"><small>下一章</small><b>${nx.title}</b></a>` : `<a class="nx" href="#home"><small>走完了</small><b>回到首页</b></a>`}</nav>`;
    main.replaceChildren(el);
    try { LLM.scene?.opener($('.open canvas', el), c, chapters.length); } catch (e) { console.error(e); }
    for (const d of $$('[data-code]', el)) d.innerHTML = code(c.code[d.dataset.code]);
    if (c.quiz) quiz($('.quiz', el), c.quiz);
    for (const f of $$('[data-viz]', el)) { const fn = c.viz?.[f.dataset.viz]; if (!fn) { console.warn('缺少画面', c.id, f.dataset.viz); continue; } try { fn(f); } catch (e) { console.error(c.id, f.dataset.viz, e); f.innerHTML = '<div class="in gut"><p>这个画面没能加载，正文不受影响。</p></div>'; } }
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) read.add(c.id); }); io.observe($('.turn', el)); off(() => io.disconnect());
  }
  function quiz(el, { q, opts, right, why }) {
    el.innerHTML = `<div class="in gut"><h2>考考你</h2><div><p>${rich(q)}</p>${opts.map(o => `<button type="button">${rich(o)}</button>`).join('')}<p class="why" hidden aria-live="polite">${rich(why)}</p></div></div>`;
    $$('button', el).forEach((b, i) => { b.onclick = () => { b.classList.add(i === right ? 'ok' : 'no'); if (i === right) $('.why', el).hidden = false; }; });
  }
  function route() {
    const id = location.hash.slice(1), c = chapters.find(c => c.id === id); leave(); $('dialog').close?.();
    home.hidden = !!c; main.hidden = !c; main.replaceChildren(); nav(c); doc.title = c ? c.title + ' · 从零训练大模型' : '从零训练大模型';
    if (c) render(c); else LLM.home?.(); scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.closest?.('svg,dialog')) return; const c = chapters.find(c => c.id === location.hash.slice(1)); if (!c) return; const n = e.key === 'ArrowRight' ? chapters[c.no] : e.key === 'ArrowLeft' ? chapters[c.no - 2] : null; if (n) location.hash = n.id; });
  $('#toc').onclick = () => $('dialog').showModal(); $('dialog').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-close]') || e.target.closest('a')) $('dialog').close(); });

  /* 按需加载大文件（权重） */
  const got = {}; const need = src => got[src] ||= new Promise((ok, no) => { const s = doc.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete got[src]; no(new Error('加载失败：' + src)); }; doc.head.append(s); });

  /* 在线版更新时页面会自动刷新：记下读到哪儿、改过哪些输入框，刷新后放回去 */
  const start = () => {
    route(); const hot = window.claude?.hot; if (!hot) return;
    const box = () => main.hidden ? home : main, fields = () => $$('input:not([type=range]),textarea', box());
    addEventListener('input', e => { if (e.isTrusted) e.target.edited = true; }, true);
    hot.snapshot?.(() => ({ at: location.hash, y: scrollY, f: fields().flatMap((e, i) => e.edited ? [[i, e.value]] : []) }));
    hot.ready?.(d => {
      if (!d || typeof d.at !== 'string') return; if (d.at !== location.hash) { history.replaceState(null, '', d.at || '#home'); route(); }
      const all = fields(); for (const [i, v] of d.f || []) { const e = all[i]; if (!e) continue; e.value = v; e.edited = true; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); }
      scrollTo(0, d.y || 0);
    });
  };

  window.LLM = { chapter, chapters, VOLS, start, $, $$, esc, clamp, lerp, ease, mix, range, html, num, trim, cn, sup, sci, tex, rich, col, rgb, isNight, themeFns, off, S, heat, tone, axes, stage, view, canvas, loop, tween, split, relief, slider, row, btn, seg, nums, player, follow, code, need, calm, read };
})();
