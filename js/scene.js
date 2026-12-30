/* 青绿山水画师：程序生成的山、水、舟、村。首页的主山脊就是真实的损失曲线。 */
(function () {
  'use strict';
  const { S, $, clamp, lerp, range, off, themeFns, isNight, view, tween, loop, calm, num, html } = LLM;
  const DAY = { sky: ['#e8bf7c', '#f6e2b8'], far: ['#8fb3b4', '#c7cfb0'], hi: '#17557f', up: '#2f7ea3', mid: '#3c9a80', lo: '#93bd8c', base: '#e2bb7d', line: '#0f3b59', gold: '#ffe9b0', water: ['#dcd9b4', '#a9cbbd'], wave: '#2f7ea3', wall: '#fff7e6', roof: '#2b3a42', sun: '#d8452c', red: '#d8452c', bird: '#0f3b59', moss: '#174f4d', path: '#fff3d0' };
  const NIGHT = { sky: ['#0b242e', '#1b4a55'], far: ['#1d4d5b', '#235560'], hi: '#2d86b3', up: '#1f6b8d', mid: '#22766a', lo: '#2c6d62', base: '#173f49', line: '#061319', gold: '#a9dccb', water: ['#123640', '#0e2a33'], wave: '#6fb9cf', wall: '#e9d9b0', roof: '#050d11', sun: '#f4ecd2', red: '#b9492f', bird: '#a9cfd6', moss: '#08262a', path: '#f4ecd2' };

  function setup(cv, w, h) { const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; return g; }
  const fade = (hex, a) => hex + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0');

  function brushKit(g, R, C) {
    const noise = () => { const a = range(64, () => R()); return x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return lerp(a[i & 63], a[(i + 1) & 63], s); }; };
    /* 一座山：顶是石青，腰是石绿，脚是赭石，最后化进雾里 */
    function peak(cx, top, base, half, { a = 1, far = false, dense = 1, foot = 1 } = {}) {
      const n1 = noise(), n2 = noise(), sk = R() * .44 - .22, pw = 1.15 + R() * .75, H = base - top, n = 54, L = [];
      for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = u < sk ? (sk - u) / (1 + sk) : (u - sk) / (1 - sk); let k = 1 - Math.pow(v, pw); k += ((n1(u * 3.2 + 9) - .5) * .26 + (n2(u * 9 + 20) - .5) * .09) * Math.min(1, v * 4) * (1 - v); L.push([cx + u * half, base - H * clamp(k, 0, 1)]); }
      const body = () => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineTo(L[n][0], base + 2); g.lineTo(L[0][0], base + 2); g.closePath(); };
      const f = g.createLinearGradient(0, top, 0, base);
      if (far) { f.addColorStop(0, fade(C.far[0], a)); f.addColorStop(1, fade(C.far[1], 0)); body(); g.fillStyle = f; g.fill(); return; }
      f.addColorStop(0, fade(C.hi, a)); f.addColorStop(.24, fade(C.up, a)); f.addColorStop(.52, fade(C.mid, a)); f.addColorStop(.78, fade(C.lo, a)); f.addColorStop(1, fade(C.base, foot * a));
      body(); g.fillStyle = f; g.fill();
      g.save(); body(); g.clip();
      // 背光面
      const sh = g.createLinearGradient(cx + sk * half, 0, cx + half, 0); sh.addColorStop(0, fade(C.line, 0)); sh.addColorStop(1, fade(C.line, .3 * a)); g.fillStyle = sh; g.fillRect(cx + sk * half, top, half * 2, H);
      // 皴：从山脊往下的褶
      const m = Math.round((half / 9 + 4) * dense);
      for (let j = 0; j < m; j++) {
        const i0 = 4 + Math.floor(R() * (n - 8)), p = L[i0], u = i0 / n * 2 - 1, len = H * (.25 + R() * .5), dir = (u - sk) * half * .55;
        const c1 = p[0] + dir * .25 + (R() - .5) * 8, c2 = p[0] + dir * .8, y1 = p[1] + len;
        g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(c1, p[1] + len * .5, c2, y1); g.strokeStyle = fade(C.line, (.14 + R() * .22) * a); g.lineWidth = .7 + R() * 1.3; g.stroke();
        if (R() < .4) { g.beginPath(); g.moveTo(p[0] - 3, p[1] + 5); g.quadraticCurveTo(c1 - 4, p[1] + len * .4, c2 - 5, y1 * .55 + p[1] * .45); g.strokeStyle = fade(C.gold, .3 * a); g.lineWidth = 1; g.stroke(); }
      }
      g.restore();
      g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = fade(C.line, .55 * a); g.lineWidth = 1.3; g.stroke();
      g.beginPath(); L.forEach((p, i) => { if (i > 5 && i < n - 5) i === 6 ? g.moveTo(p[0], p[1] + 2.4) : g.lineTo(p[0], p[1] + 2.4); }); g.strokeStyle = fade(C.gold, .75 * a); g.lineWidth = 1; g.stroke();
      // 点苔
      for (let j = 0; j < m * 1.6; j++) { const i = 5 + Math.floor(R() * (n - 10)), p = L[i]; g.beginPath(); g.arc(p[0] + (R() - .5) * 6, p[1] + R() * 7, .8 + R() * 1.5, 0, 7); g.fillStyle = fade(C.moss, .75 * a); g.fill(); }
    }
    const mist = (y, h, w, a = .8, c = C.sky[1]) => { const f = g.createLinearGradient(0, y - h, 0, y + h * .5); f.addColorStop(0, fade(c, 0)); f.addColorStop(.7, fade(c, a)); f.addColorStop(1, fade(c, 0)); g.fillStyle = f; g.fillRect(0, y - h, w, h * 1.5); };
    function water(y, w, h) { const f = g.createLinearGradient(0, y, 0, h); f.addColorStop(0, C.water[0]); f.addColorStop(1, C.water[1]); g.fillStyle = f; g.fillRect(0, y, w, h - y + 1);
      for (let r = 0, yy = y + 8; yy < h; r++, yy += 7 + r * .8) { for (let x = -20 + (r % 2) * 23; x < w; x += 46 + r * 3) { if (R() < .28) continue; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + 11, yy - 4, x + 22, yy); g.quadraticCurveTo(x + 32, yy + 3, x + 42, yy); g.strokeStyle = fade(C.wave, .28); g.lineWidth = 1; g.stroke(); } } }
    function house(x, y, s) { g.fillStyle = C.wall; g.fillRect(x, y - 9 * s, 22 * s, 9 * s); g.fillStyle = C.roof; g.beginPath(); g.moveTo(x - 4 * s, y - 8.5 * s); g.quadraticCurveTo(x + 4 * s, y - 11 * s, x + 7 * s, y - 16 * s); g.lineTo(x + 15 * s, y - 16 * s); g.quadraticCurveTo(x + 18 * s, y - 11 * s, x + 26 * s, y - 8.5 * s); g.closePath(); g.fill(); g.fillRect(x + 8.5 * s, y - 6 * s, 4 * s, 6 * s); }
    function boat(x, y, s) { g.strokeStyle = C.roof; g.fillStyle = C.roof; g.beginPath(); g.moveTo(x - 24 * s, y - 4 * s); g.quadraticCurveTo(x, y + 7 * s, x + 26 * s, y - 6 * s); g.quadraticCurveTo(x, y + 1 * s, x - 24 * s, y - 4 * s); g.fill(); g.beginPath(); g.moveTo(x - 9 * s, y - 1 * s); g.quadraticCurveTo(x - 1 * s, y - 14 * s, x + 9 * s, y - 1 * s); g.fill(); g.lineWidth = 1.3 * s; g.beginPath(); g.moveTo(x + 13 * s, y - 24 * s); g.lineTo(x + 21 * s, y + 7 * s); g.stroke(); g.beginPath(); g.moveTo(x + 12 * s, y - 2 * s); g.lineTo(x + 14 * s, y - 13 * s); g.lineTo(x + 18 * s, y - 2 * s); g.fill(); g.beginPath(); g.arc(x + 14.5 * s, y - 15 * s, 2.2 * s, 0, 7); g.fill(); }
    function pine(x, y, s) { g.strokeStyle = C.roof; g.lineWidth = 1.8 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3 * s, y - 12 * s, x - 1 * s, y - 24 * s); g.stroke(); g.fillStyle = C.moss; for (const [a, b, r] of [[-7, -17, 7], [6, -20, 7], [-1, -26, 7.5]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, r * s, 3.2 * s, 0, 0, 7); g.fill(); } }
    function peach(x, y, s) { g.strokeStyle = C.roof; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1 * s, y - 12 * s); g.moveTo(x, y - 6 * s); g.lineTo(x - 6 * s, y - 14 * s); g.moveTo(x, y - 8 * s); g.lineTo(x + 7 * s, y - 15 * s); g.stroke(); for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(x + (R() - .5) * 24 * s, y - 15 * s + (R() - .5) * 13 * s, (1.3 + R() * 1.6) * s, 0, 7); g.fillStyle = ['#ef8f86', '#f7bcb2', '#d95a4a'][Math.floor(R() * 3)]; g.fill(); } }
    function birds(x, y, n) { g.strokeStyle = fade(C.bird, .8); g.lineWidth = 1.4; for (let i = 0; i < n; i++) { const a = x + i * 17 + R() * 8, b = y + Math.abs(i - n / 2) * 6 + R() * 5; g.beginPath(); g.moveTo(a - 6, b - 2); g.quadraticCurveTo(a - 2, b - 4, a, b); g.quadraticCurveTo(a + 2, b - 4, a + 6, b - 2); g.stroke(); } }
    /* 帆船：竹条撑起的硬帆，两桅或三桅 */
    function ship(x, y, s, far = 0) { const ink = far ? fade(C.line, 1 - far) : C.roof, L = 34 * s; g.fillStyle = ink; g.beginPath(); g.moveTo(x - L, y - 9 * s); g.quadraticCurveTo(x - L * .5, y - 2 * s, x + L * .45, y - 3 * s); g.quadraticCurveTo(x + L * .8, y - 5 * s, x + L * 1.02, y - 13 * s); g.quadraticCurveTo(x + L * .92, y + 4 * s, x + L * .55, y + 7 * s); g.lineTo(x - L * .62, y + 7 * s); g.quadraticCurveTo(x - L * .92, y + 2 * s, x - L, y - 9 * s); g.fill();
      for (const [dx, H, W] of [[-17, 27, 13], [3, 38, 17], [21, 22, 11]]) { const mx = x + dx * s, b = y - 6 * s, t = b - H * s; g.strokeStyle = ink; g.lineWidth = Math.max(.8, 1.3 * s); g.beginPath(); g.moveTo(mx, b + 3 * s); g.lineTo(mx, t - 4 * s); g.stroke(); g.beginPath(); g.moveTo(mx - W * .35 * s, t); g.quadraticCurveTo(mx + W * .5 * s, t - 1 * s, mx + W * .82 * s, t + H * .2 * s); g.quadraticCurveTo(mx + W * s, t + H * .6 * s, mx + W * .74 * s, b - 1 * s); g.lineTo(mx - W * .52 * s, b - 1 * s); g.quadraticCurveTo(mx - W * .28 * s, t + H * .5 * s, mx - W * .35 * s, t); g.closePath(); g.fillStyle = far ? fade(C.path, 1 - far) : C.path; g.fill(); g.strokeStyle = far ? fade(C.red, 1 - far) : C.red; g.lineWidth = Math.max(.6, 1 * s); g.stroke(); for (let k = 1; k < 5; k++) { const yy = lerp(t + H * .1 * s, b, k / 5); g.beginPath(); g.moveTo(mx - W * .36 * s, yy); g.lineTo(mx + W * .8 * s, yy - 1.5 * s); g.stroke(); } } }
    /* 三层高楼 */
    function tower(x, y, s) { g.fillStyle = C.roof; g.fillRect(x - 40 * s, y - 7 * s, 80 * s, 7 * s); let yy = y - 7 * s; for (let i = 0; i < 3; i++) { const q = (27 - i * 6) * s, H = (19 - i * 2) * s; g.fillStyle = C.wall; g.fillRect(x - q, yy - H, q * 2, H); g.fillStyle = C.red; for (let k = 0; k <= 4; k++) g.fillRect(x - q + k * (q * 2 - 2.4 * s) / 4, yy - H, 2.4 * s, H); g.fillStyle = C.roof; g.fillRect(x - q - 3 * s, yy - 4 * s, q * 2 + 6 * s, 1.6 * s); const r = yy - H; g.beginPath(); g.moveTo(x - q - 13 * s, r - 1 * s); g.quadraticCurveTo(x - q - 1 * s, r - 2 * s, x - q + 6 * s, r - 10 * s); g.lineTo(x + q - 6 * s, r - 10 * s); g.quadraticCurveTo(x + q + 1 * s, r - 2 * s, x + q + 13 * s, r - 1 * s); g.lineTo(x + q + 11 * s, r + 2.4 * s); g.lineTo(x - q - 11 * s, r + 2.4 * s); g.closePath(); g.fill(); yy = r - 9 * s; } g.fillRect(x - 9 * s, yy - 3 * s, 18 * s, 3 * s); }
    const sky = (w, h) => { const f = g.createLinearGradient(0, 0, 0, h * .8); f.addColorStop(0, C.sky[0]); f.addColorStop(1, C.sky[1]); g.fillStyle = f; g.fillRect(0, 0, w, h); };
    return { peak, mist, water, house, boat, ship, tower, pine, peach, birds, sky };
  }

  /* 旅人：斗笠、红袍、竹杖 */
  const traveler = (x, y, s = 1) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s})"><ellipse cx="1" cy="0" rx="13" ry="3" fill="#0b222e" opacity=".28"/><path d="M13 -31L15 1" stroke="#2a1c12" stroke-width="2" stroke-linecap="round"/><path d="M-5 -22C-11 -14 -12 -6 -11 0L10 0C11 -8 9 -16 5 -22Z" fill="#cf3520" stroke="#fff6e0" stroke-width="1.6"/><path d="M3 -18C7 -15 10 -14 14 -15L14 -11C9 -10 5 -11 2 -13Z" fill="#a92515"/><path d="M-11 0L-3 0L-4 -20C-9 -14 -12 -6 -11 0Z" fill="#a92515"/><circle cx="1" cy="-25" r="5" fill="#f4d6b4"/><path d="M-12 -26Q1 -41 14 -26Q1 -30 -12 -26Z" fill="#7d4a1f" stroke="#fff6e0" stroke-width="1.2"/></g>`;

  /* ---- 首页 ---- */
  const RUN = globalThis.RUN;
  const U = t => Math.log(1 + t / 7) / Math.log(1 + RUN.steps / 7);           // 步数 → 0..1（对数刻度，前期看得清）
  const at = (arr, t) => { const T = RUN.t; let i = 0; while (i < T.length - 1 && T[i + 1] <= t) i++; if (i >= T.length - 1) return arr[T.length - 1]; const k = (U(t) - U(T[i])) / (U(T[i + 1]) - U(T[i])); return lerp(arr[i], arr[i + 1], k); };
  const TI = t => { let b = 0; RUN.t.forEach((x, i) => { if (Math.abs(U(x) - U(t)) < Math.abs(U(RUN.t[b]) - U(t))) b = i; }); return b; };
  const MARKS = [[0, '瞎猜', ''], [48, '学会常用字', ''], [130, '学会断句', ''], [313, '学会成对的词', ''], [1100, '整首背下来', '']];

  function home() {
    LLM.$$('.hero svg.over').forEach(x => x.remove());
    const box = $('.hero'), cv = $('canvas', box), st = { u: 0 }, s = { id: 'hero', n: 0, vis: true, view: box, side: box, off };
    let geo;
    const G = (w, h) => { const rb = $('.row', box), small = w <= 760, y0 = small ? h - 262 : Math.max(h * .55, rb.offsetTop + rb.offsetHeight + rb.offsetParent.offsetTop + 74), y1 = small ? h - 44 : h * .9, gut = small ? 26 : Math.max(w * .045, (w - 1200) / 2), x0 = gut + 8, x1 = w - gut - 20;
      const Y = t => lerp(y1, y0, at(RUN.train, t) / RUN.train[0]), X = t => lerp(x0, x1, U(t)), inv = x => { const u = clamp((x - x0) / (x1 - x0), 0, 1); return 7 * (Math.pow(1 + RUN.steps / 7, u) - 1); }; return { w, h, small, x0, x1, y0, y1, X, Y, inv }; };
    const paint = () => {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; geo = G(w, h); const g = setup(cv, w, h), night = isNight(), C = night ? NIGHT : DAY, R = NN.rng(20), K = brushKit(g, R, C), { x0, x1, y0, y1, X, Y, small } = geo;
      K.sky(w, h);
      const mid = !small && w < 960, pm = $('.poem', box), sx = w * (small ? .86 : mid ? .7 : .57), sy = small ? y0 + 6 : mid ? pm.offsetTop + pm.offsetHeight + 74 : h * .27; g.beginPath(); g.arc(sx, sy, small ? 20 : 34, 0, 7); g.fillStyle = C.sun; g.fill();
      const span = y1 - y0, unit = small ? w / 5 : w / 11;
      for (let i = 0; i < 9; i++) K.peak(w * (i + .5) / 9 + (R() - .5) * 60, y0 + span * (.05 + R() * .28) - (i > 4 ? span * .12 : 0), y1, unit * (1.1 + R() * .7), { far: true, a: .55 });
      K.mist(y0 + span * .75, span * .5, w, .55);
      for (let i = 0; i < 6; i++) K.peak(lerp(w * .46, w * 1.02, i / 5) + (R() - .5) * 40, y0 + span * (.42 + R() * .2), y1 + 6, unit * (.75 + R() * .4), { a: .62 });
      K.mist(y1 - span * .12, span * .4, w, .8);
      K.water(y1 - span * .02, w, h);
      // 主山：轮廓严格等于损失曲线
      const ridge = []; ridge.push([-4, Y(0) + 26]); for (let i = 0; i <= 160; i++) { const x = lerp(x0, x1, i / 160); ridge.push([x, Y(geo.inv(x))]); }
      const yEnd = Y(RUN.steps); ridge.push([w + 4, yEnd + 6]);
      const top = x => { for (let i = 1; i < ridge.length; i++) if (x <= ridge[i][0]) { const a = ridge[i - 1], b = ridge[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return yEnd; };
      const shape = () => { g.beginPath(); g.moveTo(-6, h + 6); ridge.forEach(p => g.lineTo(...p)); g.lineTo(w + 6, h + 6); g.closePath(); };
      const f = g.createLinearGradient(0, y0, 0, y1 + 10); f.addColorStop(0, C.hi); f.addColorStop(.3, C.up); f.addColorStop(.62, C.mid); f.addColorStop(.9, C.lo); f.addColorStop(1, C.base);
      g.save(); shape(); g.clip(); g.fillStyle = f; g.fillRect(0, y0 - 40, w, y1 - y0 + 50);
      const q = [];
      for (let r = 0; r < 4; r++) { const n = Math.round((small ? 6 : 13) * (1 + r * .12)); for (let i = 0; i < n; i++) { const x = (i + .15 + R() * .7) / n * w * .93, t = top(x), room = y1 + 16 - t; if (room < 34) continue; q.push([t + room * (.05 + r * .2 + R() * .1), x, unit * (.42 + R() * .3) * (1 - r * .07)]); } }
      q.sort((a, b) => a[0] - b[0]).forEach(([t, x, hw]) => K.peak(x, t, y1 + 22, hw, { dense: .9 }));
      K.mist(y1 + 6, span * .16, w, .75, night ? C.base : C.water[0]);
      g.restore();
      K.water(y1 + 12, w, h);
      g.beginPath(); ridge.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = C.line; g.lineWidth = 5; g.stroke(); g.strokeStyle = C.path; g.lineWidth = 2.4; g.stroke();
      const hx = small ? w * .7 : w * .8; K.house(hx, y1 + 9, small ? .8 : 1.15); K.house(hx + (small ? 26 : 38), y1 + 14, small ? .7 : 1); for (let i = 0; i < 4; i++) K.peach(hx - 26 + i * (small ? 25 : 36), y1 + 13 + (i % 2) * 5, small ? .8 : 1.2);
      K.boat(small ? w * .34 : w * .6, y1 + (small ? 27 : 44), small ? .8 : 1.2);
      for (const [x, k] of [[.12, 1], [.2, .8], [.31, .9], [.43, .8]]) { const px = w * x; K.pine(px, top(px) + 2, (small ? .7 : 1.05) * k); }
      if (!small) K.birds(w * (mid ? .8 : .5), h * .4, 5);
    };
    const poem = $('.poem', box), show = i => {
      const c = [...RUN.s[i][0]], cols = range(4, k => c.slice(k * 6, k * 6 + 6).join('')), lines = RUN.s[i][0].split(/[，。]/).filter(Boolean), src = lines.map(l => POEMS.lineOf.get(l)), same = src.length === 4 && src.every(p => p && p === src[0]);
      poem.innerHTML = cols.map(t => `<span>${t || '　'}</span>`).join('') + `<div class="seal">损失<b>${num(RUN.train[i], 2)}</b>第 ${RUN.t[i]} 步</div>` + (same ? `<p class="src">这一首是背出来的：${src[0].author}《${src[0].title.split('·')[0]}》</p>` : '');
    };
    let last = -1;
    const o = view(s, { into: box, h: () => box.clientHeight, label: '损失曲线山脊。拖动旅人查看不同训练步数时模型写出的诗', free: false,
      draw(w, h) {
        const q = geo && geo.w === w && geo.h === h ? geo : (paint(), geo), t = q.inv(lerp(q.x0, q.x1, st.u)), x = q.X(t), y = q.Y(t), i = TI(t); if (i !== last) { last = i; show(i); }
        let r = '';
        for (const [m, name] of MARKS) { const a = q.X(m), b = q.Y(m); r += S.c(a, b, 4.5, '', 'fill="#fff3d0" stroke="#0f3b59" stroke-width="2"'); if (!q.small || m !== 130) { const n = [...name].length * 15 + 16, yy = b - (q.small ? (m === 313 ? 61 : 32) : 40), xx = clamp(a - 4, 4, w - n - 4); if (x + 37 < xx || x - 37 > xx + n || y + 16 < yy - 10 || y - 56 > yy + 15) r += S.l(a, b - 6, a, yy + 14, '', 1.5, 'stroke="#0f3b59"') + `<rect x="${xx}" y="${yy - 10}" width="${n}" height="25" rx="3" fill="#fff3d0" stroke="#0f3b59"/><text x="${xx + n / 2}" y="${yy + 7.5}" class="mid" style="font-size:15px;fill:#13222b;font-weight:600">${name}</text>`; } }
        for (const m of q.small ? [0, 10, 100, 1000] : [0, 10, 30, 100, 300, 1000, 3000]) r += S.t(q.X(m), h - 12, m === 0 ? '第 0 步' : m, 'mid axis b');
        return r + `<g data-drag="walk" tabindex="0" role="slider" aria-label="训练步数" aria-valuemin="0" aria-valuemax="3000" aria-valuenow="${Math.round(t)}"><rect x="${x - 34}" y="${y - 62}" width="68" height="84" fill="transparent"/><circle cx="${x}" cy="${y - 20}" r="33" fill="#fff3d0" opacity=".5"/>${traveler(x, y - 1, q.small ? 1.05 : 1.35)}</g>`;
      },
      drag: { walk(x) { auto.stop(); st.u = clamp((x - geo.x0) / (geo.x1 - geo.x0), 0, 1); } }, key(_, dx, dy) { auto.stop(); st.u = clamp(st.u + (dx - dy) * .015, 0, 1); } });
    o.svg.classList.add('over');
    const auto = loop(s, dt => { st.u = Math.min(1, st.u + dt / 17); o.now(); if (st.u >= 1) return false; });
    themeFns.add(paint); const ro = new ResizeObserver(() => { paint(); o.now(); }); ro.observe(box); off(() => { ro.disconnect(); themeFns.delete(paint); });
    const io = new IntersectionObserver(e => { s.vis = e[0].isIntersecting; }); io.observe(box); off(() => io.disconnect());
    if (calm) { st.u = U(110); o.now(); } else auto.start();
    $('#replay').onclick = () => { st.u = 0; auto.start(); };
    const vols = $('#vols'); if (!vols.childElementCount) vols.innerHTML = range(LLM.VOLS.length - 1, i => i + 1).map(v => `<section class="vol" data-vol="${v}"><div class="in gut"><div><h2>${LLM.VOLS[v][1]}</h2><p>${['', '先不谈语言。只用一条直线、一个下坡和几个小网络，把“学习”两个字拆到底。', '把“会学习的函数”改造成能读写文字的样子，一直搭到完整的 Transformer。', '备料，试风，远航，靠岸。喂数据、算损失、拧旋钮，重复百万次。你会在浏览器里亲手训练一个。', '预训练出来的底座只会接话。这一段教它回答、分好坏、先想再答、动手办事，再对照九个公开模型的配方。', '模型的背后是机器。显卡、网络、机房、调度、推理服务，一层一层拆开，看一万块显卡怎样像一块那样转。', '登上楼顶，把整条路从头看一遍。公式、词汇和出处都在这里。'][v]}</p></div><ol>${LLM.chapters.filter(c => c.vol === v).map(c => `<li><a href="#${c.id}"><b>${c.title}</b><span>${c.topic}</span></a></li>`).join('')}</ol></div></section>`).join('');
  }

  /* ---- 章首小景：越往后，山越低，水越近 ---- */
  function opener(cv, c, total) {
    const box = cv.parentNode;
    const paint = () => {
      const w = box.clientWidth, h = box.clientHeight; if (!w) return; const g = setup(cv, w, h), night = isNight(), C = night ? NIGHT : DAY, R = NN.rng(300 + c.no * 17), K = brushKit(g, R, C), small = w < 900, k = (c.no - 1) / Math.max(1, total - 1), bg = LLM.col('v' + c.vol);
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const m = bg.match(/[\d.]+/g).map(Number), hex = '#' + m.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
      const L = small ? 0 : w * .44, W = w - L;
      if (c.vol === 5) { // 入海：一章比一章船多
        const y0 = small ? h - 104 : h * .54, n = c.no - LLM.chapters.find(x => x.vol === 5).no + 1, sx = L + W * (.58 + .1 * Math.sin(n));
        g.beginPath(); g.arc(sx, y0 - (small ? 4 : 10), small ? 20 : 34, 0, 7); g.fillStyle = C.sun; g.fill();
        for (let i = 0; i < 5; i++) K.peak(L + W * (.1 + i * .21) + (R() - .5) * 40, y0 - (small ? 14 : 24) - R() * (small ? 26 : 48), y0 + 3, W * (.07 + R() * .08), { far: true, a: .85 });
        const s0 = small ? .62 : 1; K.peak(L + W * .95, y0 - 74 * s0, y0 + 8, W * .1, { dense: .7 }); K.peak(L + W * 1.03, y0 - 50 * s0, y0 + 12, W * .12, { dense: .7 }); K.water(y0, w, h);
        g.save(); g.globalAlpha = .5; g.fillStyle = C.sun; for (let i = 0; i < 9; i++) { const q = (1 - i / 10) * (small ? 17 : 30) * (.75 + R() * .5); g.fillRect(sx - q + (R() - .5) * 8, y0 + 5 + i * (small ? 6 : 11), q * 2, small ? 1.4 : 2.2); } g.restore();
        const F = [[.34, .74, 1.5], [.72, .44, .98], [.14, .4, .86], [.52, .2, .6], [.86, .82, 1.4], [.24, .13, .46], [.68, .1, .4], [.8, .23, .56], [.42, .07, .32], [.9, .14, .4]].slice(0, n === 7 ? 10 : n + (n > 3 ? 1 : 0)); F.sort((a, b) => a[1] - b[1]).forEach(([a, b, z]) => K.ship(L + W * a, y0 + (h - y0) * b, z * s0 * 1.12, b < .16 ? .25 : 0));
        if (!small) { const f = g.createLinearGradient(L - 60, 0, L + W * .16, 0); f.addColorStop(0, hex); f.addColorStop(1, hex + '00'); g.fillStyle = f; g.fillRect(0, 0, L + W * .16, h); K.birds(L + W * .3, h * .16, 5); }
        return;
      }
      const y1 = h - 26, hi = small ? h - 150 : lerp(h * .1, h * .42, k);
      const sun = [L + W * (.62 + .2 * R()), small ? h - 150 : h * .2]; g.beginPath(); g.arc(...sun, small ? 15 : 24, 0, 7); g.fillStyle = C.sun; g.fill();
      for (let i = 0; i < 6; i++) K.peak(L + W * (.12 + i * .17) + (R() - .5) * 30, lerp(hi, y1, .12 + R() * .3), y1, W * (.13 + R() * .08), { far: true, a: .6 });
      K.mist(y1 - 20, h * .22, w, .8, hex);
      const n = small ? 5 : 7, q = range(n, i => { const u = (i + .5) / n, e = Math.sin(u * Math.PI) * .75 + R() * .35; return [lerp(y1, hi, clamp(e, .25, 1)), L + W * (.14 + u * .8) + (R() - .5) * 20, W * (.1 + R() * .07)]; });
      q.sort((a, b) => a[0] - b[0]).forEach(([t, x, hw]) => K.peak(x, t, y1 + 12, hw));
      for (let i = 0; i < n; i++) K.peak(L + W * (.1 + .85 * (i + R()) / n), lerp(y1, hi, .16 + R() * .22), y1 + 14, W * (.08 + R() * .05));
      K.mist(y1 + 8, 40, w, .85, hex);
      if (!small) { const f = g.createLinearGradient(L - 40, 0, L + W * .2, 0); f.addColorStop(0, hex); f.addColorStop(1, hex + '00'); g.fillStyle = f; g.fillRect(0, 0, L + W * .2, h); }
      if (c.vol >= 3) { g.save(); g.globalAlpha = .9; K.water(y1 + 2, w, h); g.restore(); K.boat(L + W * .3, y1 + 12, .9); }
      if (c.vol === 4) { const a = L + W * .66; K.house(a, y1 + 4, 1.1); K.house(a + 34, y1 + 8, .95); for (let i = 0; i < 6; i++) K.peach(L + W * (.4 + i * .1), y1 + 6 + (i % 2) * 4, 1.15); }
      else if (c.vol === 6) { K.tower(L + W * .6, y1 + 6, small ? 1.15 : 1.75); for (const a of [.38, .46, .76]) K.pine(L + W * a, y1 + 4, 1.05); }
      else for (let i = 0; i < 4; i++) K.pine(L + W * (.2 + i * .2 + R() * .06), y1 + 2, .9);
      if (!small && c.vol < 3) K.birds(L + W * .28, h * .2, 4);
    };
    paint(); const ro = new ResizeObserver(paint); ro.observe(box); themeFns.add(paint); off(() => { ro.disconnect(); themeFns.delete(paint); });
  }

  LLM.home = home; LLM.scene = { opener, traveler }; LLM.runAt = at; LLM.runU = U; LLM.runI = TI;
})();
