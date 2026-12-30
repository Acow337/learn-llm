LLM.chapter({
  id: 'slope', vol: 1, title: '顺着坡往下走', topic: '导数与梯度下降', ask: '雾里看不见整座山，怎么知道该往哪边迈步？',
  html: String.raw`
<section class="part gut"><h2>坡度：挪一点点，变多少</h2>
<div class="note"><p>Δ 读作“德尔塔”，意思是“变化了多少”。Δw 就是 w 的变化量，不是 Δ 乘以 w。</p></div>
<p>站在雾里的山坡上，看不见谷底，但脚能感觉到坡。往右试探一小步，脚下是升是降、升降有多快，这就是<dfn>导数</dfn>（derivative）。写成算式，就是“高度变了多少”除以“挪了多远”：</p>
<div class="eq">$$\frac{\Delta \er{L}}{\Delta \pa{w}}=\frac{\er{L}(\pa{w}+h)-\er{L}(\pa{w})}{h}$$</div>
<p class="read">把旋钮从 w 挪到 w+h，损失的变化量，除以挪动的距离 h。</p>
<p>步子 h 大，量到的是一段路的平均坡度；步子越小，越接近脚底这一点的坡度。h 无限接近 0 时，这个比值会稳定在一个数上，那就是导数，记作 $\frac{d\er{L}}{d\pa{w}}$。把 h 拖小，亲眼看它稳定下来：</p></section>
<figure data-viz="zoom"></figure>
<section class="part gut"><h2>亲手推一个导数</h2>
<div class="note"><p>再弯的曲线，凑近了看都是直的。微积分的全部秘密就在这句话里。</p></div>
<p>右边的镜头里，曲线越放越直，这就是坡度能存在的原因。现在不靠图，用纸笔推一次。拿最简单的 $L=w^2$：</p>
<ol class="steps"><li>挪一步之后的高度$$(w+h)^2=w^2+2wh+h^2$$</li><li>减去原来的高度 $w^2$，还剩$$2wh+h^2$$</li><li>除以挪动的距离 h$$2w+h$$</li><li>让 h 缩到 0，剩下$$\frac{dL}{dw}=2w$$</li></ol>
<p>没有魔法，只有展开、相减、约分。在 $w=3$ 处坡度是 6，意思是往右挪 0.01，高度大约增加 0.06。其余求导规则都能这样推出来。训练大模型真正用到的，只有下面七条：</p>
<div class="scroll wide"><table><thead><tr><th>函数</th><th>导数</th><th>会在哪里用到</th></tr></thead><tbody>
<tr><td>$wx$（对 $w$ 求）</td><td>$x$</td><td>每一次加权求和</td></tr><tr><td>$x^2$</td><td>$2x$</td><td>平方误差</td></tr><tr><td>$e^x$</td><td>$e^x$（导数是自己）</td><td>softmax，第 6 章</td></tr><tr><td>$\ln x$</td><td>$1/x$</td><td>交叉熵，第 6 章</td></tr><tr><td>$u+v$</td><td>$u'+v'$</td><td>残差连接，第 11 章</td></tr><tr><td>$u\,v$</td><td>$u'v+u\,v'$</td><td>注意力里两个向量相乘，第 10 章</td></tr><tr><td>$f(g(x))$</td><td>$f'(g)\cdot g'(x)$</td><td>反向传播的全部秘密，第 5 章</td></tr></tbody></table></div></section>
<section class="part gut"><h2>往坡的反方向迈一步</h2>
<div class="note"><p>η 读作 eta（伊塔）。这个箭头 ← 表示“用右边的结果替换左边”。</p></div>
<p>导数是正的，说明往右走会升高，那就往左；导数是负的，就往右。两种情况合成一句话：<b>往导数的反方向走</b>。步子和坡度成正比，再乘一个人来定的系数 $\eta$，叫<dfn>学习率</dfn>（learning rate）：</p>
<div class="eq">$$\pa{w}\;\leftarrow\;\pa{w}-\eta\,\er{\frac{dL}{dw}}$$</div>
<p class="read">新的 w 等于旧的 w，减去学习率乘以坡度。</p>
<p>反复做这一步，就是<dfn>梯度下降</dfn>（gradient descent）。从 1980 年代的小网络到今天的万亿参数模型，训练用的都是它的变体。学习率是其中最要命的一个数：</p></section>
<figure data-viz="ball"></figure>
<section class="part gut"><h2>为什么会“炸”</h2>
<p>画面里的曲线是 $L=\frac12(w-3)^2$，坡度恰好等于离谷底的距离 $d=w-3$。走一步之后，距离变成</p>
<div class="eq">$$d_{\text{新}}=d-\eta\,d=(1-\eta)\,d$$</div>
<p>每走一步，距离都乘以同一个数 $1-\eta$。它的绝对值小于 1，就越走越近；等于 1，就在两边来回跳；大于 1，就越走越远，损失冲上天。训练里说的“炸了”，就是这个乘法在失控。坡越陡，能承受的学习率越小，这一点第 15 章还要回来解决。</p></section>
<section class="part gut"><h2>旋钮多了，坡度变成一支箭</h2>
<div class="note"><p>∂ 读作“偏”。它和 d 的意思一样，只是提醒你：还有别的旋钮，此刻都按住不动。</p><p>∇ 读作 nabla，表示“把所有偏导数排成一列”。</p></div>
<p>有两个旋钮时，分别试探：只拧 $w$、按住 $b$，量到的坡度叫偏导数 $\frac{\partial L}{\partial w}$；反过来是 $\frac{\partial L}{\partial b}$。把所有偏导数排成一列，就是<dfn>梯度</dfn>（gradient）：</p>
<div class="eq">$$\er{\nabla L}=\left(\frac{\partial \er{L}}{\partial \pa{w_1}},\;\frac{\partial \er{L}}{\partial \pa{w_2}},\;\dots\right)$$</div>
<p>它是一支箭，指着上坡最陡的方向。每个旋钮各减各的，合起来就是沿最陡的方向下山。有 1750 亿个旋钮，就是 1750 亿个数排成的一支箭，更新规则一个字都不用改。为什么负梯度一定最陡，下一章有了点积就能证明。</p></section>
<figure data-viz="hike"></figure>
<section class="part gut"><h2>会不会困在小山谷里</h2>
<p>停在哪个谷底，取决于从哪儿出发。小山谷叫<dfn>局部最小值</dfn>。人们担心过很多年，后来发现在旋钮极多的模型里它并不太碍事：要被困住，得在每一个维度上都恰好是坡底，维度越多越难凑齐。总有某个方向还能往下走。</p>
<p>更麻烦的是几乎没有坡度的高原，以及一个方向上坡、另一个方向下坡的鞍点，在那里梯度很小，走得极慢。第 15 章的优化器就是来对付它们的。</p></section>`,
  sum: ['导数回答一个问题：旋钮挪一点点，损失变多少。它的正负告诉你方向，大小告诉你坡有多陡。', '梯度下降只有一行：旋钮减去学习率乘以梯度。一个旋钮和一千亿个旋钮用的是同一行。', '学习率太小走不动，太大会来回震荡甚至发散。'],
  quiz: { q: '某个旋钮此刻的导数是 −3，学习率是 0.1。这一步它会怎么变？', opts: ['增加 0.3', '减少 0.3', '不变，因为导数是负的'], right: 0, why: '新值＝旧值 − 0.1×(−3)＝旧值＋0.3。导数为负说明往右走损失会下降，所以旋钮应该增大。' },
  viz: {
    zoom(el) {
      const { stage, split, view, axes, S, slider, nums, num, range, clamp } = LLM, f = x => .05 * x ** 4 - .4 * x * x + .15 * x + 1.7, df = x => .2 * x ** 3 - .8 * x + .15;
      const s = stage(el, { wide: true, title: '坡度显微镜', hint: '拖动曲线上的点选位置，再把试探步 $h$ 拖小。右边是脚底那一小块的放大镜。' }), [A, B] = split(s), st = { x: 1.15, h: 1.6 }, H = w => clamp(w * .7, 240, 340);
      let a;
      const v1 = view(s, { into: A, h: H, label: '损失曲线与割线', draw(w, h) {
        a = axes({ w, h, l: 12, x: [-3.4, 3.4], y: [0, 4.4], b: 24, xt: [-2, 0, 2], fx: v => v }); const { X, Y } = a, x = st.x, q = x + st.h, k = (f(q) - f(x)) / st.h, L = 1.9;
        return a.svg + S.t(w - 14, h - 6, '旋钮 w', 'end sm b') + S.t(12, 14, '损失 L', 'sm b') + S.p(S.path(range(120, i => { const v = -3.4 + i * 6.8 / 119; return [X(v), Y(f(v))]; })), 's-ink f-none', 3)
          + S.l(X(x - L), Y(f(x) - k * L), X(x + L + st.h * .4), Y(f(x) + k * (L + st.h * .4)), 's-zhu', 2.5) + S.c(X(x), Y(f(x)), Math.max(7, Math.min(60, 1.5 * st.h * (X(1) - X(0)))), 'f-none s-ink dash', 'stroke-width="1.2"') + S.c(X(q), Y(f(q)), 5, 'f-zhu') + S.knob(X(x), Y(f(x)), 'lv', 'p', '位置'); },
        drag: { p(x) { st.x = clamp(a.iX(x), -3, 2.6); up(); } }, key(_, d) { st.x = clamp(st.x + d * .1, -3, 2.6); up(); } });
      const v2 = view(s, { into: B, h: H, label: '放大镜', draw(w, h) {
        const R = Math.min(w, h) / 2 - 6, cx = w / 2, cy = h / 2, r = Math.min(2.4, st.h * 1.55), kx = R / r, ky = kx * (a.Y(0) - a.Y(1)) / (a.X(1) - a.X(0)), X = v => cx - R * .32 + (v - st.x) * kx, Y = v => cy - (v - f(st.x)) * ky, x = st.x, q = x + st.h, id = 'z' + s.id, zoom = 2.4 / r;
        const c = S.p(S.path(range(80, i => { const v = x - r * 1.1 + i * r * 3 / 79; return [X(v), Y(f(v))]; })), 's-ink f-none', 5), k = (f(q) - f(x)) / st.h, hs = range(20, i => f(x + st.h * i / 19));
        return `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>` + S.c(cx, cy, R, 'f-card') + `<g clip-path="url(#${id})">` + c + S.l(X(x - r), Y(f(x) - k * r), X(x + 3 * r), Y(f(x) + 3 * k * r), 's-zhu', 2.5) + S.l(X(x), Y(f(x)), X(q), Y(f(x)), 's-ink dash', 1.5) + S.l(X(q), Y(f(x)), X(q), Y(f(q)), 's-zhu dash', 2) + S.c(X(x), Y(f(x)), 7, 'f-lv s-paper', 'stroke-width="2"') + S.c(X(q), Y(f(q)), 6, 'f-zhu') + S.t((X(x) + X(q)) / 2, k > 0 ? Y(Math.min(...hs)) + 24 : Y(Math.max(...hs)) - 12, 'h', 'mid b') + S.t(X(q) + 8, (Y(f(x)) + Y(f(q))) / 2 + 5, 'ΔL', 'b f-zhu') + '</g>' + S.c(cx, cy, R, 'f-none s-ink', 'stroke-width="3"') + S.t(w, 16, '放大 ' + LLM.cn(zoom) + ' 倍', 'end b'); } });
      const N = nums(s, [['a', '试探得到的坡度 $\\Delta L/h$', 'er'], ['b', '真正的导数'], ['c', '还差多少']]);
      slider(s, { label: '试探步 $h$', min: .001, max: 2, log: true, value: 1.6, fmt: v => v < .01 ? num(v, 4) : v < .1 ? num(v, 3) : num(v, 2), on: v => { st.h = v; up(); } });
      const up = () => { const k = (f(st.x + st.h) - f(st.x)) / st.h, d = df(st.x); N({ a: num(k, 4), b: num(d, 4), c: num(Math.abs(k - d), 4) }); v1.draw(); v2.draw(); s.say(st.h > .5 ? '步子太大，朱砂线只是从一点跨到另一点的平均坡度。' : st.h > .03 ? '曲线在镜头里已经快变直了，两个数越来越接近。' : `镜头里只剩一条直线。这一点的坡度是 ${num(d, 2)}：w 往右挪 0.01，损失大约${d > 0 ? '增加' : '减少'} ${num(Math.abs(d) * .01, 4)}。`); }; up();
    },
    ball(el) {
      const { stage, view, axes, S, slider, nums, num, range, clamp, player } = LLM, f = w => (w - 3) ** 2 / 2, st = { eta: .35, t: 0 }, n = 12;
      const s = stage(el, { title: '调学习率，看它下山还是飞出去', hint: '每一步都是“旧位置减去学习率乘以坡度”。拖动滑杆后会自动重走 12 步。' });
      const seq = () => { const a = [-1.6]; for (let i = 0; i < n; i++) a.push(a[i] - st.eta * (a[i] - 3)); return a; };
      const v = view(s, { h: w => clamp(w * .62, 270, 440), label: '梯度下降', draw(w, h) {
        const a = axes({ w, h, l: 12, x: [-3.4, 9.4], y: [0, 19], b: 28, xt: [-2, 0, 3, 6, 9], fx: v => v }), { X, Y } = a, q = seq(), k = Math.floor(st.t + 1e-6), fr = st.t - k, id = 'b' + s.id; let o = a.svg + `<clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">` + S.p(S.path(range(120, i => { const v = -3.4 + i * 12.8 / 119; return [X(v), Y(f(v))]; })), 's-ink f-none', 3);
        for (let i = 0; i < k; i++) o += S.l(X(q[i]), Y(f(q[i])), X(q[i + 1]), Y(f(q[i + 1])), 's-lv', 2, `opacity="${clamp(1 - (k - i) * .07, .25, 1)}"`) + S.c(X(q[i]), Y(f(q[i])), 5, 'f-lv', `opacity="${clamp(1 - (k - i) * .07, .3, 1)}"`);
        const cur = k < n ? q[k] + (q[k + 1] - q[k]) * fr : q[n], y = k < n && fr ? f(q[k]) + (f(q[k + 1]) - f(q[k])) * fr : f(cur), g = cur - 3; if (fr && k < n) o += S.l(X(q[k]), Y(f(q[k])), X(cur), Y(y), 's-lv', 2);
        o += S.l(X(cur - 1.6), Y(y - g * 1.6), X(cur + 1.6), Y(y + g * 1.6), 's-zhu', 2.5) + LLM.scene.traveler(X(cur), Y(y) + 1, 1) + '</g>' + S.t(w - 14, h - 38, '旋钮 w', 'end sm b') + S.t(X(3), 14, '损失 L，越低越好', 'mid sm b'); if (y > 19) o += S.t(w / 2, 40, '已经飞出画面了', 'mid lg b f-zhu'); return o; } });
      const N = nums(s, [['L', '此刻的损失', 'er'], ['k', '每一步把距离乘以']]);
      const pl = player(s, { n, sec: .45, hold: .12, on: t => { st.t = t; const q = seq(), i = Math.round(t); N({ L: num(f(q[i]), 2), k: num(1 - st.eta, 2) }); v.draw(); } });
      slider(s, { label: '学习率 $\\eta$', min: .02, max: 2.3, step: .01, value: .35, fmt: v => num(v), on: v => { st.eta = v; pl.reset(); pl.run(); say(); } });
      const say = () => { const e = st.eta; s.say(e < .12 ? '步子太碎。方向没错，但 12 步根本走不到，算力都浪费了。' : e < .95 ? '每一步都离谷底更近，坡缓了步子自动变小。' : e <= 1.05 ? '正好一步到位。只有这种完美的抛物线才有这么好的运气。' : e < 1.95 ? '每一步都跨过谷底，在两边来回跳，好在幅度越来越小。' : e < 2.03 ? '原地来回，永远停不下来。' : '每一步都比上一步离得更远，发散了。真实训练里会看到损失突然变成一个天文数字。'); }; say();
    },
    hike(el) {
      const { stage, view, canvas, S, slider, row, btn, nums, num, clamp, loop, relief, html } = LLM, G = [[-1.2, 1.5, -.7, .8], [-.8, -1.6, .75, .6], [-.5, -.8, -1.2, .35], [.6, .1, .4, .5], [.42, -2.4, -.5, .6], [.4, 2.3, 1.2, .5]];
      const f = (x, y) => G.reduce((s, [a, p, q, r]) => s + a * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / r), .055 * (x * x + 1.6 * y * y)), gr = (x, y) => [(f(x + 1e-4, y) - f(x - 1e-4, y)) / 2e-4, (f(x, y + 1e-4) - f(x, y - 1e-4)) / 2e-4];
      const s = stage(el, { title: '在山里放下一个旅人', hint: '点地图上任意位置。浅色是低处，深青是高处。他只摸得到脚下的坡，每一步都朝负梯度走。' }), st = { runs: [], eta: .22, fog: false }, ov = html('<div class="ov"></div>'); s.view.append(ov);
      const H = w => clamp(w * .66, 230, 470), X = (v, w) => (v + 3) / 6 * w, Y = (v, h) => (2 - v) / 4 * h; let map;
      const cv = canvas(s, { into: ov, h: H, label: '山谷地形', draw(g, w, h) { const k = w + '|' + LLM.isNight(); if (map?.key !== k) { map = relief(w, h, (x, y) => (f(x / w * 6 - 3, 2 - y / h * 4) + 1.05) / 2.1, 16); map.key = k; } g.drawImage(map, 0, 0, w, h); const r = st.runs.at(-1); if (st.fog && r) { const [x, y] = r.at(-1), q = g.createRadialGradient(X(x, w), Y(y, h), 24, X(x, w), Y(y, h), 74); const c = LLM.isNight() ? '#1c3a45' : '#eaf2f3'; q.addColorStop(0, c + '00'); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, w, h); } } });
      const v = view(s, { into: ov, free: true, h: H, label: '点击放置旅人', draw(w, h) { let o = ''; st.runs.forEach((r, i) => { const last = i === st.runs.length - 1; if (st.fog && !last) return; o += S.p(S.path(r.map(([x, y]) => [X(x, w), Y(y, h)])), 's-paper f-none', last ? 4.5 : 3, `opacity="${last ? 1 : .55}"`) + r.filter((_, j) => j % 2 === 0).map(([x, y]) => S.c(X(x, w), Y(y, h), last ? 2.6 : 1.8, 'f-zhu', `opacity="${last ? 1 : .6}"`)).join(''); });
        const r = st.runs.at(-1); if (r) { const [x, y] = r.at(-1), [a, b] = gr(x, y), m = Math.hypot(a, b), L = Math.min(70, 30 + m * 60), px = X(x, w), py = Y(y, h); if (m > .02) o += S.arrow(px, py, px + a / m * L, py - b / m * L, 'zhu', 3.5) + S.arrow(px, py, px - a / m * L, py + b / m * L, 'lv', 3.5) + S.t(px + a / m * (L + 16), py - b / m * (L + 16) + 5, '上坡', 'mid b halo') + S.t(px - a / m * (L + 16), py + b / m * (L + 16) + 5, '下坡', 'mid b halo'); o += LLM.scene.traveler(px, py + 2, .9); } return o; }, drag: { bg(x, y, _, ph) { if (ph === 'down') drop(x / v.w * 6 - 3, 2 - y / v.h * 4); } } });
      const N = nums(s, [['L', '脚下的高度', 'er'], ['g', '坡有多陡'], ['n', '走了几步']]);
      slider(s, { label: '学习率 $\\eta$', min: .03, max: 1.4, value: .22, fmt: v => num(v), on: v => { st.eta = v; } });
      const r0 = row(s); const fb = btn(r0, '盖上雾', () => { st.fog = !st.fog; fb.textContent = st.fog ? '拨开雾' : '盖上雾'; cv.draw(); v.draw(); }); btn(r0, '随机放一个', () => drop(Math.random() * 5.2 - 2.6, Math.random() * 3.4 - 1.7)); btn(r0, '清空', () => { L.stop(); st.runs = []; cv.draw(); v.draw(); });
      let acc = 0; const L = loop(s, dt => { acc += dt; if (acc < .07) return; acc = 0; const r = st.runs.at(-1), [x, y] = r.at(-1), [a, b] = gr(x, y), m = Math.hypot(a, b); if (m < .012 || r.length > 260) { const h = f(x, y); s.say(r.length > 260 ? '步子太大，一直在谷里来回跳，停不下来。把学习率调小试试。' : h < -.9 ? '到了最深的山谷。' : '停在一个小山谷里：四周都是上坡，但它不是全图最低点。换个出发点，结局就不一样。'); return false; } r.push([clamp(x - st.eta * a, -3, 3), clamp(y - st.eta * b, -2, 2)]); N({ L: num(f(...r.at(-1)), 2), g: num(m, 2), n: r.length - 1 }); if (st.fog) cv.draw(); v.draw(); });
      const drop = (x, y) => { st.runs.push([[x, y]]); if (st.runs.length > 6) st.runs.shift(); N({ L: num(f(x, y), 2), g: num(Math.hypot(...gr(x, y)), 2), n: 0 }); s.say('朱砂箭头是梯度，指向最陡的上坡；绿箭头是要走的方向，正好相反。'); if (st.fog) cv.draw(); L.start(); };
      s.onshow = () => drop(-.15, 1.25);
    }
  }
});
