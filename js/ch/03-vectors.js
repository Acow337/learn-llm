LLM.chapter({
  id: 'vectors', vol: 1, title: '一排数字，就是一个方向', topic: '向量、点积、矩阵', ask: '旋钮和数据都成千上万，怎样成批地算？',
  html: String.raw`
<section class="part gut"><h2>向量：一排数字，也是一支箭</h2>
<div class="note"><p>同一个东西，两种看法：动手算时当作一排数字，动脑想时当作一支箭。</p></div>
<p>描述一杯奶茶，可以写成（甜度，冰度）＝（0.9，0.2）。几个数排成一排，就是一个<dfn>向量</dfn>（vector）。把第一个数当横坐标，第二个数当纵坐标，它也是平面上的一支箭。</p>
<p>两个数只够画在纸上。大模型描述一个字要用几千个数，Llama 3 的 8B 版本用 4096 个。4096 维的空间谁也画不出来，好在规则和平面上一模一样。比如箭的长度，仍然是勾股定理：</p>
<div class="eq">$$\|\da{a}\|=\sqrt{a_1^2+a_2^2+\cdots+a_n^2}$$</div></section>
<section class="part gut"><h2>点积：两支箭有多合拍</h2>
<p>你的口味是（0.9，0.2），爱甜、不太爱冰。店里有两款新品：A 是（0.8，0.1），B 是（0.1，0.9）。哪款更合你？对应位置相乘，再加起来：A 得 $0.9\times0.8+0.2\times0.1=0.74$，B 得 $0.27$。A 胜出。这个“匹配分”就是<dfn>点积</dfn>（dot product）：</p>
<div class="eq">$$\da{a}\cdot\da{b}=\sum_i a_i b_i=\|\da{a}\|\,\|\da{b}\|\cos\theta$$</div>
<p class="read">对应位置相乘再相加；也等于两支箭的长度相乘，再乘以夹角的余弦。</p>
<p>后面最重要的注意力机制，核心就是在算这种匹配分。先用手感受一下：</p></section>
<figure data-viz="dot"></figure>
<section class="part gut"><h2>两种算法为什么相等</h2>
<p>左边是乘乘加加，右边是长度和角度，看上去毫不相干。用余弦定理三行就能证明：</p>
<ol class="steps"><li>两个箭头尖端之间的距离，用余弦定理写$$\|a-b\|^2=\|a\|^2+\|b\|^2-2\|a\|\|b\|\cos\theta$$</li><li>同一个距离，按坐标展开$$\|a-b\|^2=\sum_i(a_i-b_i)^2=\|a\|^2+\|b\|^2-2\sum_i a_ib_i$$</li><li>两式相等，划掉相同的部分$$\sum_i a_ib_i=\|a\|\|b\|\cos\theta$$</li></ol></section>
<section class="part gut"><h2>还上一章的债：负梯度为什么最陡</h2>
<p>步子很小时，山坡在脚下几乎是平的，高度变化约等于梯度和这一步 $d$ 的点积：</p>
<div class="eq">$$\er{\Delta L}\approx\er{\nabla L}\cdot d=\|\er{\nabla L}\|\,\|d\|\cos\varphi$$</div>
<p>步长固定，能选的只有方向，也就是夹角 $\varphi$。余弦最小是 −1，出现在和梯度正好相反的方向。所以负梯度就是下降最快的方向。转一圈验证：</p></section>
<figure data-viz="steep"></figure>
<section class="part gut"><h2>矩阵：把许多次点积排成表</h2>
<div class="note"><p>记形状的口诀：中间两个数必须一样，乘完就消失，剩下两头。</p></div>
<p>一次点积得到一个匹配分。如果有几百种口味要和几百款饮品两两打分，就把每种口味写成一行、每款饮品写成一列，排成两张表，一次全算完。这就是<dfn>矩阵乘法</dfn>：</p>
<div class="eq">$$Y=\pa{W}\da{X},\qquad Y_{ij}=\sum_k \pa{W_{ik}}\,\da{X_{kj}}$$</div>
<p class="read">结果的第 i 行第 j 列，等于 W 的第 i 行和 X 的第 j 列做一次点积。</p></section>
<figure data-viz="matmul"></figure>
<section class="part gut"><h2>训练的算力都花在这里</h2>
<p>形状是 $m\times n$ 和 $n\times p$ 的两个矩阵相乘，得到 $m\times p$，要做 $m\times n\times p$ 次乘法和差不多同样多次加法。训练大模型的绝大部分算力都花在这一个运算上。它的每个格子互不依赖，可以同时算，而显卡正好有成千上万个小计算单元，所以深度学习离不开显卡。</p></section>
<section class="part gut"><h2>矩阵也是一次变形</h2>
<p>换个角度看：矩阵乘一支箭，会得到另一支箭。对平面上每个点都这么做，整张网格就被拉伸、旋转、压扁。矩阵的第一列，正是横轴单位箭头被送到的位置；第二列是纵轴单位箭头的去处。拖动这两个箭头，就是在直接改矩阵：</p></section>
<figure data-viz="warp"></figure>
<section class="part gut"><h2>变形叠变形，还是一次变形</h2>
<p>先转 30 度再转 40 度，等于一次转 70 度。先用 $W_1$ 变形、再用 $W_2$ 变形，也总能找到一个矩阵一步做完：</p>
<div class="eq">$$\pa{W_2}(\pa{W_1}\da{x})=(\pa{W_2}\pa{W_1})\,\da{x}$$</div>
<p>这个性质很漂亮，也很要命：只靠矩阵相乘，叠一百层和叠一层没有区别，直线永远是直线。下一章要给它加上最关键的一“折”。</p></section>`,
  sum: ['向量是一排数字，也是一支箭。点积衡量两支箭有多合拍：同向为正，垂直为零，反向为负。', '矩阵乘法就是成批的点积。形状 m×n 乘 n×p 得 m×p，要做 m·n·p 次乘法。', '负梯度是下降最快的方向，因为余弦在反方向取到最小值 −1。'],
  quiz: { q: '矩阵 A 的形状是 3×512，B 是 512×8。A·B 的形状和乘法次数是？', opts: ['512×512，约 26 万次', '3×8，约 1.2 万次', '3×8，24 次'], right: 1, why: '中间的 512 对上后消失，剩下 3×8。每个格子要做 512 次乘法，24 个格子一共 3×512×8＝12,288 次。' },
  viz: {
    dot(el) {
      const { stage, view, S, row, btn, nums, num, clamp, range, tween } = LLM, st = { a: [.9, .35], b: [.55, .8] }, s = stage(el, { title: '拖动两支箭，看匹配分怎么变', hint: '藤黄色的一段，是 a 落在 b 方向上的影子。点积等于影子长度乘以 b 的长度。' }); let u, ox, oy;
      const v = view(s, { h: w => clamp(w * .66, 270, 440), label: '两个向量', draw(w, h) { u = Math.min(w, h) / 2.7; ox = w * .42; oy = h * .56; const [a, b] = [st.a, st.b], P = p => [ox + p[0] * u, oy - p[1] * u], nb = Math.hypot(...b) || 1e-6, d = (a[0] * b[0] + a[1] * b[1]) / nb, pr = [b[0] / nb * d, b[1] / nb * d]; let o = '';
        for (let i = -4; i <= 8; i++) { const x = ox + i * u * .5; if (x > 0 && x < w) o += S.l(x, 0, x, h, 's-rule', 1); } for (let i = -4; i <= 4; i++) { const y = oy + i * u * .5; if (y > 0 && y < h) o += S.l(0, y, w, y, 's-rule', 1); } o += S.l(0, oy, w, oy, 's-ink', 1) + S.l(ox, 0, ox, h, 's-ink', 1);
        const A = P(a), B = P(b), R = P(pr), t1 = Math.atan2(a[1], a[0]), t2 = Math.atan2(b[1], b[0]); let dt = t2 - t1; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI; const r = 30;
        o += S.p(S.path(range(24, i => { const t = t1 + dt * i / 23; return [ox + r * Math.cos(t), oy - r * Math.sin(t)]; })), 's-ink f-none', 1.5) + S.t(ox + (r + 15) * Math.cos(t1 + dt / 2), oy - (r + 15) * Math.sin(t1 + dt / 2) + 5, 'θ', 'mid m');
        o += S.l(ox, oy, R[0], R[1], 's-huang', 11, 'opacity=".9"') + S.l(A[0], A[1], R[0], R[1], 's-ink dash', 1.5) + S.arrow(ox, oy, ...B, 'lv', 4) + S.arrow(ox, oy, ...A, 'qing', 4); const lab = (p, q, t, c) => { const n = Math.hypot(...p) || 1; return S.t(q[0] + p[0] / n * 26, q[1] - p[1] / n * 26 + 6, t, 'mid lg b f-' + c); };
        return o + lab(a, A, 'a', 'qing') + lab(b, B, 'b', 'lv') + S.knob(...A, 'qing', 'a', '向量 a', 9) + S.knob(...B, 'lv', 'b', '向量 b', 9); },
        drag: { a(x, y) { set('a', x, y); }, b(x, y) { set('b', x, y); } }, key(n, dx, dy) { st[n] = [clamp(st[n][0] + dx * .05, -1.2, 1.4), clamp(st[n][1] + dy * .05, -1.1, 1.3)]; up(); } });
      const set = (n, x, y) => { st[n] = [clamp((x - ox) / u, -1.2, 1.5), clamp((oy - y) / u, -1.15, 1.4)]; up(); };
      const N = nums(s, [['d', '点积 a·b', 'pr'], ['t', '夹角'], ['c', '余弦 cos θ']]), r = row(s);
      const to = (a, b) => { const p = [...st.a], q = [...st.b]; tween(500, t => { st.a = p.map((x, i) => x + (a[i] - x) * t); st.b = q.map((x, i) => x + (b[i] - x) * t); up(); }); };
      btn(r, '同向', () => to([.95, .5], [.76, .4])); btn(r, '垂直', () => to([.9, .4], [-.36, .81])); btn(r, '反向', () => to([.9, .4], [-.72, -.32]));
      const up = () => { const [a, b] = [st.a, st.b], d = a[0] * b[0] + a[1] * b[1], c = d / (Math.hypot(...a) * Math.hypot(...b) || 1); N({ d: num(d), t: num(Math.acos(clamp(c, -1, 1)) * 180 / Math.PI, 0) + '°', c: num(c) }); v.draw(); s.say(`$${num(a[0])}\\times${num(b[0]).replace('−', '(-') + (b[0] < -.004 ? ')' : '')}+${num(a[1])}\\times${num(b[1]).replace('−', '(-') + (b[1] < -.004 ? ')' : '')}=${num(d)}$。${c > .95 ? '几乎同向，匹配分最高。' : c > .1 ? '方向相近，得正分。' : c > -.1 ? '接近垂直，彼此无关，得分接近 0。' : '方向相背，得负分。'}`); }; up();
    },
    steep(el) {
      const { stage, split, view, axes, S, slider, nums, num, range, clamp, loop } = LLM, s = stage(el, { wide: true, title: '转一圈，找下降最快的方向', hint: '左边是脚下放大后的一小块山坡，等高线近似平行。拖动绿箭头改变迈步方向，步长始终不变。' }), [A, B] = split(s), st = { p: 60 }, H = w => clamp(w * .62, 230, 320), gd = 35 * Math.PI / 180; let cx, cy, R;
      const v1 = view(s, { into: A, h: H, label: '迈步方向', draw(w, h) { cx = w / 2; cy = h / 2; R = Math.min(w, h) / 2 - 24; let o = `<clipPath id="k${s.id}"><rect width="${w}" height="${h}" rx="4"/></clipPath><g clip-path="url(#k${s.id})">`; const ux = Math.cos(gd), uy = -Math.sin(gd); for (let i = -14; i <= 14; i++) { const c = i * 26, k = (i + 14) / 28; o += `<path d="M${cx + ux * c - uy * 900} ${cy + uy * c + ux * 900}L${cx + ux * c + uy * 900} ${cy + uy * c - ux * 900}L${cx + ux * (c + 27) + uy * 900} ${cy + uy * (c + 27) - ux * 900}L${cx + ux * (c + 27) - uy * 900} ${cy + uy * (c + 27) + ux * 900}Z" fill="color-mix(in oklab,${k < .5 ? '#a9d2a6,#4fa88b' : '#4fa88b,#1f6f98'} ${k < .5 ? k * 200 : k * 200 - 100}%)" stroke="#0f3b5930"/>`; } const a = gd + st.p * Math.PI / 180;
        return o + '</g>' + S.c(cx, cy, R, 'f-none s-paper dash', 'stroke-width="1.5"') + S.arrow(cx, cy, cx + R * .8 * ux, cy + R * .8 * uy, 'zhu', 4) + S.t(cx + R * .98 * ux, cy + R * .98 * uy + 5, '梯度', 'mid b halo') + S.arrow(cx, cy, cx + R * Math.cos(a), cy - R * Math.sin(a), 'lv', 5) + S.c(cx, cy, 5, 'f-ink') + S.knob(cx + R * Math.cos(a), cy - R * Math.sin(a), 'lv', 'd', '方向'); },
        drag: { d(x, y) { L.stop(); let p = (Math.atan2(cy - y, x - cx) - gd) * 180 / Math.PI; st.p = (p + 720) % 360; up(); } }, key(_, dx, dy) { L.stop(); st.p = (st.p + (dx + dy) * 5 + 360) % 360; up(); } });
      const v2 = view(s, { into: B, h: H, label: '高度变化随方向的变化', draw(w, h) { const a = axes({ w, h, l: 34, x: [0, 360], y: [-1.15, 1.15], xt: [0, 90, 180, 270, 360], fx: v => v + '°', yt: [-1, 0, 1], yl: '高度变化 ΔL', xl: '' }), y = Math.cos(st.p * Math.PI / 180); return a.svg + S.p(S.path(range(90, i => [a.X(i * 360 / 89), a.Y(Math.cos(i * 2 * Math.PI / 89))])), 's-ink f-none', 3) + S.l(a.X(st.p), a.Y(0), a.X(st.p), a.Y(y), y > 0 ? 's-zhu' : 's-lv', 5) + S.c(a.X(st.p), a.Y(y), 8, y > 0 ? 'f-zhu' : 'f-lv') + S.t(a.X(180), a.Y(-.22), '反方向降得最快', 'mid b'); } });
      const up = () => { const c = Math.cos(st.p * Math.PI / 180); v1.draw(); v2.draw(); s.say(`和梯度的夹角 ${num(st.p, 0)}°，余弦 ${num(c)}。${c > .3 ? '还在往上爬。' : c > -.3 ? '几乎沿着等高线横着走，高度不变。' : c > -.985 ? '在下坡，但还不是最陡的。' : '正好和梯度相反，这一步降得最多。'}`); };
      const L = loop(s, dt => { st.p = (st.p + dt * 40) % 360; up(); if (Math.abs(st.p - 180) < 1.2) { st.p = 180; up(); return false; } }); s.onshow = () => { if (!LLM.calm) L.start(); }; up();
    },
    matmul(el) {
      const { stage, view, S, player, num, range, clamp } = LLM, W = [[2, 0, 1, -1], [1, 3, 0, 1], [0, -1, 2, 1]], X = [[1, 0, 2], [2, 1, 0], [0, 3, 1], [1, 1, -1]], Y = W.map(r => range(3, j => r.reduce((s, w, k) => s + w * X[k][j], 0))), st = { t: 0 };
      const s = stage(el, { wide: true, title: '一行扫过一列', hint: '绿色的一行和蓝色的一列对应相乘、相加，填进结果的一个格子。点结果里的任何格子，可以看它是怎么来的。' });
      const v = view(s, { h: w => w < 560 ? 250 : 300, label: '矩阵乘法', draw(w, h) {
        const g = w < 560 ? 26 : 56, c = Math.min(50, (w - 2 * g) / 10), tw = 10 * c + 2 * g, x0 = (w - tw) / 2, y0 = 34, xX = x0 + 4 * c + g, xY = xX + 3 * c + g, n = clamp(Math.floor(st.t), 0, 8), fr = st.t >= 9 ? 1 : st.t - Math.floor(st.t), i = Math.floor(n / 3), j = n % 3, on = st.t > 0; let o = '';
        const M = (m, x, y, k, hot) => m.map((r, a) => r.map((q, b) => { const H = on && hot(a, b); return S.r(x + b * c + 1.5, y + a * c + 1.5, c - 3, c - 3, H ? 'f-' + k : 'f-card', 'rx="3"') + S.t(x + b * c + c / 2, y + a * c + c / 2 + 6, num(q, 0), 'mid ' + (H ? 'b f-paper' : 'f-' + k), `style="font-size:${c > 40 ? 18 : 15}px"`); }).join('')).join('');
        const yW = y0 + c / 2; o += M(W, x0, yW, 'lv', a => a === i) + M(X, xX, y0, 'qing', (a, b) => b === j); o += S.t(x0 + 2 * c, y0 - 12, 'W　3×4', 'mid b f-lv') + S.t(xX + 1.5 * c, y0 - 12, 'X　4×3', 'mid b f-qing') + S.t(xY + 1.5 * c, y0 - 12, 'Y　3×3', 'mid b') + S.t(x0 + 4 * c + g / 2, y0 + 2 * c + 6, '×', 'mid lg b') + S.t(xX + 3 * c + g / 2, y0 + 2 * c + 6, '=', 'mid lg b');
        const k = Math.min(4, Math.floor(fr * 5)); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const q = a * 3 + b, done = q < n || (q === n && fr >= .8) || st.t >= 9, cur = on && q === n; o += `<g ${S.hit('y:' + q, `结果第 ${a + 1} 行第 ${b + 1} 列`)}>` + S.r(xY + b * c + 1.5, yW + a * c + 1.5, c - 3, c - 3, cur ? 'f-huang' : 'f-card', 'rx="3"') + S.t(xY + b * c + c / 2, yW + a * c + c / 2 + 6, done ? num(Y[a][b], 0) : '', 'mid b' + (cur ? ' ' : ''), `style="font-size:${c > 40 ? 18 : 15}px;${cur ? 'fill:#13222b' : ''}"`) + '</g>'; }
        if (on) { const T = range(4, q => `${num(W[i][q], 0)}×${X[q][j] < 0 ? '(' + num(X[q][j], 0) + ')' : X[q][j]}`), z = w < 560 ? 15 : 21; o += `<text x="${w / 2}" y="${h - 12}" class="mid" style="font-size:${z}px;font-weight:600">` + T.map((q, a) => `<tspan style="opacity:${a < k || fr >= .8 || st.t >= 9 ? 1 : .22}">${a ? ' + ' : ''}${q}</tspan>`).join('') + `<tspan style="opacity:${fr >= .8 || st.t >= 9 ? 1 : .22}"> = ${num(Y[i][j], 0)}</tspan></text>`; } return o; }, hit: { y(q) { pl.go(+q + .9); } } });
      const pl = player(s, { n: 9, sec: 1.8, hold: .5, on: t => { st.t = t; v?.draw(); }, cap: k => k ? `第 ${Math.floor((k - 1) / 3) + 1} 行 · 第 ${(k - 1) % 3 + 1} 列：4 次乘法、3 次加法，得到一个格子。整张表 9 个格子，共 3×4×3＝36 次乘法。` : '按播放，或点结果里的格子。' });
    },
    warp(el) {
      const { stage, view, S, row, btn, nums, num, clamp, tween, tex } = LLM, st = { i: [1.2, .4], j: [-.5, 1.1] }, s = stage(el, { title: '拖动两个箭头，把空间揉一揉', hint: '细线是原来的网格，粗线是被矩阵变形之后的网格。“山”字跟着一起变。' }); let u, ox, oy;
      const v = view(s, { h: w => clamp(w * .68, 280, 460), label: '矩阵变形', draw(w, h) { u = Math.min(w / 6.4, h / 4.6); ox = w / 2; oy = h * .56; const [a, b] = st.i, [c, d] = st.j, P = (x, y) => [ox + (a * x + c * y) * u, oy - (b * x + d * y) * u]; let o = `<clipPath id="q${s.id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#q${s.id})">`;
        for (let k = -8; k <= 8; k++) o += S.l(ox + k * u, 0, ox + k * u, h, 's-rule', 1) + S.l(0, oy + k * u, w, oy + k * u, 's-rule', 1); for (let k = -5; k <= 5; k++) o += S.l(...P(k, -5), ...P(k, 5), 's-qing', k ? 1.3 : 2.4, 'opacity=".75"') + S.l(...P(-5, k), ...P(5, k), 's-qing', k ? 1.3 : 2.4, 'opacity=".75"');
        o += `<path d="M${P(0, 0)}L${P(1, 0)}L${P(1, 1)}L${P(0, 1)}Z" class="f-huang" opacity=".55"/><text transform="matrix(${a},${-b},${-c},${d},${P(.08, -1.12).join(',')})" style="font:900 ${u * 1.15}px var(--song)" class="f-ink">山</text></g>`; const I = P(1, 0), J = P(0, 1);
        return o + S.arrow(ox, oy, ...I, 'zhu', 5) + S.arrow(ox, oy, ...J, 'lv', 5) + S.knob(...I, 'zhu', 'i', '第一列', 9) + S.knob(...J, 'lv', 'j', '第二列', 9); },
        drag: { i(x, y) { st.i = pt(x, y); up(); }, j(x, y) { st.j = pt(x, y); up(); } }, key(n, dx, dy) { st[n] = [clamp(st[n][0] + dx * .05, -2, 2), clamp(st[n][1] + dy * .05, -2, 2)]; up(); } });
      const pt = (x, y) => [clamp((x - ox) / u, -2.6, 2.6), clamp((oy - y) / u, -2, 2)].map(q => Math.abs(q - Math.round(q)) < .06 ? Math.round(q) : q);
      const N = nums(s, [['d', '黄色小方块的面积变成（行列式）']]), m = LLM.html('<div style="font-size:19px"></div>'); s.side.append(m);
      const r = row(s), to = (i, j) => { const p = [...st.i], q = [...st.j]; tween(700, t => { st.i = p.map((x, k) => x + (i[k] - x) * t); st.j = q.map((x, k) => x + (j[k] - x) * t); up(); }); };
      btn(r, '不变', () => to([1, 0], [0, 1])); btn(r, '旋转', () => to([.82, .57], [-.57, .82])); btn(r, '拉伸', () => to([1.8, 0], [0, .7])); btn(r, '剪切', () => to([1, 0], [.9, 1])); btn(r, '压扁', () => to([1.2, .6], [.8, .4]));
      const up = () => { const D = st.i[0] * st.j[1] - st.i[1] * st.j[0]; N({ d: num(D) }); m.innerHTML = tex(`W=\\begin{pmatrix}\\er{${num(st.i[0], 1)}}&\\pa{${num(st.j[0], 1)}}\\\\\\er{${num(st.i[1], 1)}}&\\pa{${num(st.j[1], 1)}}\\end{pmatrix}`); v.draw(); s.say(Math.abs(D) < .06 ? '整个平面被压成了一条线。不同的点叠在一起，信息丢了，再也还原不回来。' : D < 0 ? '面积是负的：平面被翻了个面，“山”字成了镜像。' : '直线变形之后仍然是直线，平行的仍然平行。矩阵能拉、能转，但不会“折”。'); }; up();
    }
  }
});
