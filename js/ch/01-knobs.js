LLM.chapter({
  id: 'knobs', vol: 1, title: '学习就是拧旋钮', topic: '模型、参数、损失', ask: '一台机器凭什么说自己“学会”了？',
  html: String.raw`
<section class="part gut"><h2>先开一家奶茶店</h2>
<div class="note"><p>整门课会反复用到一句话：模型＝形状＋旋钮。</p><p>大模型只是形状复杂些、旋钮多些。本站的小模型有 17 万个旋钮，GPT-3 有 1750 亿个。</p></div>
<p>你开了家奶茶店，记下 14 天的气温和销量。明天 30 度，该备多少杯的料？人会凭感觉说“八九十杯吧”。要让机器也答得出来，得先给它一条会算数的公式：</p>
<div class="eq">$$\hat y=\pa{w}\,\da{x}+\pa{b}$$</div>
<p class="read">预测的杯数，等于 w 乘以气温，再加上 b。</p>
<p>$\da{x}$ 是输入，表示今天比 25 度高几度。$\hat y$ 是预测的杯数，头上的小尖帽表示“这是猜的”。$\pa{w}$ 和 $\pa{b}$ 是两个旋钮：$\pa{b}$ 是 25 度那天能卖的底数，$\pa{w}$ 是每热一度多卖几杯。</p>
<p>公式的形状由人定，旋钮停在哪儿由数据定。形状加旋钮，合起来叫<dfn>模型</dfn>（model），旋钮叫<dfn>参数</dfn>（parameter）。</p></section>
<figure data-viz="fit"></figure>
<section class="part gut"><h2>“错了多少”必须是一个数</h2>
<div class="note"><p>Σ 读作“西格马”，只是“全部加起来”的缩写，下面写从几开始，上面写到几为止。</p></div>
<p>只说“不太准”没法改进。得把“不准”压成一个数，才能判断刚才那一拧是变好还是变坏。</p>
<p>每一天的误差是“预测减实际”。画面里每个朱砂色方块，边长是误差，面积就是误差的平方。把所有方块的面积取平均，得到<dfn>损失</dfn>（loss）：</p>
<div class="eq">$$\er{L}(\pa{w},\pa{b})=\frac1n\sum_{i=1}^{n}\bigl(\pa{w}\,\da{x_i}+\pa{b}-y_i\bigr)^2$$</div>
<p class="read">把每一天的误差平方加起来，再除以天数。</p>
<p>算一天试试。取 $\pa{w}=4$、$\pa{b}=60$，某天 30 度，$\da{x}=5$，预测 $4\times5+60=80$ 杯，实际卖了 86 杯，误差 −6，给损失贡献 36。</p>
<p>为什么要平方，而不是把误差直接相加？三个原因都很实在：</p>
<ul><li><b>正负不抵消。</b>一天多猜 10 杯、一天少猜 10 杯，直接相加是 0，看着完美，其实两天都错了。</li>
<li><b>大错重罚。</b>错 10 杯的代价是错 1 杯的 100 倍，模型会先去补最离谱的那几天。</li>
<li><b>曲线光滑。</b>平方函数处处都有明确的坡度，下一章靠的就是坡度。绝对值在 0 那里有个尖角，坡度会突然跳变。</li></ul>
<p>于是“学习”有了精确的定义：<b>找到让损失最小的旋钮位置</b>。右边那张旋钮地图上，最低的那片浅色谷地就是答案。</p></section>
<section class="part gut"><h2>旋钮越多越好吗</h2>
<p>直线只有两个旋钮，弯不了。换成多项式，每多一次方就多一个旋钮，曲线就能多拐一个弯：</p>
<div class="eq">$$\hat y=\pa{b}+\pa{w_1}\da{x}+\pa{w_2}\da{x}^2+\pa{w_3}\da{x}^3+\cdots$$</div>
<p>旋钮足够多时，曲线能一个不差地穿过每个训练点。这算学会了吗？拿它没见过的点考一考就知道。</p></section>
<figure data-viz="poly"></figure>
<section class="part gut"><h2>背下来不等于学会</h2>
<p>训练误差一路降到 0，考题误差却先降后升。旋钮多到一定程度，曲线开始把随机的抖动也当成规律背下来，这叫<dfn>过拟合</dfn>（overfitting）。我们真正在乎的是没见过的数据上表现如何，这叫<dfn>泛化</dfn>（generalization）。</p>
<p>所以有一条铁律：永远留一部分数据不参与训练，专门拿来考试，叫<dfn>验证集</dfn>（validation set）。本站的小模型读 211 首诗，另有 23 首锁在抽屉里，第 14 章会看到它在这 23 首上的真实成绩。</p>
<p>对付过拟合最朴素也最有效的办法，是更多数据。数据多到背不下来，模型就只能去找规律。请记住这句话，它是大模型能成立的根本原因之一。</p></section>
<section class="part gut"><h2>把奶茶换成文字</h2>
<p>大模型做的是同一件事，只换了三个零件：输入从气温换成前面的文字；输出从杯数换成“下一个字是什么”；直线换成一个有几千亿旋钮的复杂形状。训练仍然是那一句话：</p>
<div class="eq">$$\pa{\theta^*}=\arg\min_{\pa{\theta}}\;\er{L}(\pa{\theta})$$</div>
<p class="read">θ（西塔）代表全部旋钮。找到让损失最小的那一组 θ。</p>
<p>两个旋钮，可以盯着图慢慢拧。一千亿个旋钮，地图就有一千亿个维度，而且全是雾，你只看得见脚下。该往哪儿走？下一章回答。</p></section>`,
  sum: ['模型是带旋钮的函数：形状由人设计，旋钮（参数）由数据决定。', '损失把“有多不准”压成一个数。训练就是寻找让这个数最小的旋钮位置。', '训练误差低不等于学会了，要看没见过的数据，也就是泛化。'],
  quiz: { q: '有人把参数从 100 个加到 10 万个，训练误差从 5 降到 0，新数据上却错得更厉害。最可能的原因是？', opts: ['损失函数写错了', '模型把训练数据连同噪声一起背了下来', '参数还是不够多'], right: 1, why: '训练误差为 0、新数据误差上升，是过拟合的典型样子。补救办法是加数据、减旋钮，或者在新数据表现开始变差时提前停下。' },
  viz: {
    fit(el) {
      const { stage, split, view, canvas, axes, S, slider, row, btn, nums, loop, relief, num, clamp, html, tween } = LLM;
      const D = [[17, 30], [19, 34], [20, 45], [22, 47], [23, 58], [24, 55], [26, 64], [27, 74], [28, 70], [30, 86], [31, 84], [33, 97], [34, 104], [36, 106]].map(([t, y]) => [t - 25, y]);
      const loss = (w, b) => D.reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / D.length;
      const s = stage(el, { wide: true, title: '拧两个旋钮，让直线穿过数据', hint: '左边是看得见的数据，右边是看不见的“旋钮地图”：每个位置对应一组 $(w,b)$，颜色越深损失越大。地图被雾盖着，走到哪儿，哪儿才露出来。也可以直接拖地图上的绿点。' });
      const st = { w: -1, b: 100, fog: true, seen: [] }, [A, B] = split(s), W = [-4, 11], BB = [10, 120], H = w => clamp(w * .72, 250, 380);
      let map, L0;
      const vA = view(s, { into: A, h: H, label: '气温与销量散点图', draw(w, h) {
        const a = axes({ w, h, x: [-9, 13], y: [0, 135], xt: [-5, 0, 5, 10], fx: v => v + 25 + '℃', yt: [0, 40, 80, 120], yl: '卖出的杯数', xl: '' }); let o = a.svg;
        for (const [x, y] of D) { const p = st.w * x + st.b, e = Math.abs(a.Y(p) - a.Y(y)), X = a.X(x); o += S.r(p > y && X - e > a.l || X + e > w - a.r ? X - e : X, Math.min(a.Y(p), a.Y(y)), e, e, 'f-zhu s-zhu', `clip-path="url(#c${s.id})" fill-opacity=".13" stroke-opacity=".55"`); }
        o += `<clipPath id="c${s.id}"><rect x="${a.l}" y="0" width="${w - a.l - a.r}" height="${h - a.b}"/></clipPath>` + S.l(a.X(-9), a.Y(st.w * -9 + st.b), a.X(13), a.Y(st.w * 13 + st.b), 's-lv', 3.5, `clip-path="url(#c${s.id})"`);
        for (const [x, y] of D) o += S.c(a.X(x), a.Y(y), 5, 'f-qing s-paper', 'stroke-width="1.5"'); return o; } });
      const ov = html('<div class="ov"></div>'); B.append(ov);
      const P = (w, h) => ({ X: v => 40 + (v - W[0]) / (W[1] - W[0]) * (w - 40), Y: v => (h - 36) * (1 - (v - BB[0]) / (BB[1] - BB[0])), iw: x => W[0] + (x - 40) / (w - 40) * (W[1] - W[0]), ib: y => BB[0] + (1 - y / (h - 36)) * (BB[1] - BB[0]) });
      const lv = (w, b) => clamp((Math.log(loss(w, b)) - Math.log(13)) / (Math.log(9000) - Math.log(13)), 0, 1);
      const cv = canvas(s, { into: ov, h: H, label: '旋钮地图', draw(g, w, h) {
        const p = P(w, h), mw = Math.round(w - 40), mh = Math.round(h - 36), key = mw + '|' + mh + LLM.isNight(); if (!map || map.key !== key) { map = relief(mw, mh, (x, y) => lv(p.iw(x + 40), p.ib(y))); map.key = key; }
        g.drawImage(map, 40, 0, mw, mh); if (!st.fog) return;
        const f = document.createElement('canvas'); f.width = mw; f.height = mh; const q = f.getContext('2d'); q.fillStyle = LLM.isNight() ? '#20414c' : '#e9f1f3'; q.globalAlpha = .97; q.fillRect(0, 0, mw, mh); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-out';
        for (const [a, b] of st.seen) { const x = p.X(a) - 40, y = p.Y(b), r = q.createRadialGradient(x, y, 4, x, y, 40); r.addColorStop(0, '#000'); r.addColorStop(.6, '#000c'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.beginPath(); q.arc(x, y, 40, 0, 7); q.fill(); }
        g.drawImage(f, 40, 0); } });
      const go = (w, b) => { st.w = clamp(w, ...W); st.b = clamp(b, ...BB); const l = st.seen.at(-1); if (!l || Math.abs(l[0] - st.w) > .12 || Math.abs(l[1] - st.b) > 1) st.seen.push([st.w, st.b]); if (st.seen.length > 900) st.seen.shift(); sw.set(st.w); sb.set(st.b); all(); };
      const vB = view(s, { into: ov, free: true, h: H, label: '旋钮地图，拖动绿点', draw(w, h) {
        const p = P(w, h); let o = S.t(w, h - 2, '旋钮 w：每热一度多卖几杯 →', 'end sm b') + S.t(0, 14, 'b ↑', 'sm b');
        for (const v of [0, 4, 8]) o += S.t(p.X(v), h - 20, v, 'mid sm f-ink2'); for (const v of [40, 80]) o += S.t(34, p.Y(v) + 5, v, 'end sm f-ink2');
        return o + S.knob(p.X(st.w), p.Y(st.b), 'lv', 'pt', '旋钮位置'); },
        drag: { bg(x, y) { run.stop(); const p = P(vB.w, vB.h); go(p.iw(x), p.ib(y)); }, pt(x, y) { run.stop(); const p = P(vB.w, vB.h); go(p.iw(x), p.ib(y)); } }, key(_, dx, dy) { go(st.w + dx * .25, st.b + dy * 2); } });
      const N = nums(s, [['L', '损失：方块的平均面积', 'er'], ['r', '平均每天差几杯'], ['m', '这批数据能做到的最低损失']]);
      const sw = slider(s, { label: '旋钮 $\\pa{w}$：每热一度多卖几杯', min: W[0], max: W[1], value: st.w, k: 'lv', fmt: v => num(v, 1), on: v => { run.stop(); go(v, st.b); } });
      const sb = slider(s, { label: '旋钮 $\\pa{b}$：25 度那天卖几杯', min: BB[0], max: BB[1], step: .5, value: st.b, k: 'lv', fmt: v => num(v, 0), on: v => { run.stop(); go(st.w, v); } });
      const r = row(s); btn(r, '让机器自己拧', () => run.start(), 'go'); const fb = btn(r, '拨开雾', () => { st.fog = !st.fog; fb.textContent = st.fog ? '拨开雾' : '盖上雾'; cv.draw(); }); btn(r, '重来', () => { run.stop(); st.seen = []; go(-1, 100); });
      const mx = D.reduce((a, d) => a + d[0], 0) / D.length, my = D.reduce((a, d) => a + d[1], 0) / D.length, bw = D.reduce((a, d) => a + (d[0] - mx) * (d[1] - my), 0) / D.reduce((a, d) => a + (d[0] - mx) ** 2, 0); L0 = loss(bw, my - bw * mx);
      const run = loop(s, () => { let a = 0, b = 0; for (const [x, y] of D) { const e = st.w * x + st.b - y; a += 2 * e * x / D.length; b += 2 * e / D.length; } go(st.w - .0032 * a, st.b - .03 * b); if (Math.abs(a) + Math.abs(b) < .12) return false; });
      const all = () => { const l = loss(st.w, st.b); N({ L: num(l, l < 100 ? 1 : 0), r: num(Math.sqrt(l), 1), m: num(L0, 1) }); vA.draw(); vB.draw(); cv.draw(); s.say(l > 900 ? '方块大得离谱。先把 $w$ 往大拧，让直线翘起来。' : l > 60 ? '有点样子了。看着方块变小的方向继续拧。' : `很接近了。现在 $w\\approx${num(st.w, 1)}$、$b\\approx${num(st.b, 0)}$，30 度那天预测 ${num(st.w * 5 + st.b, 0)} 杯。`); };
      go(st.w, st.b);
    },
    poly(el) {
      const { stage, split, view, axes, S, slider, nums, num, range, clamp } = LLM, R = NN.rng(11);
      const f = x => 2.2 * Math.sin(1.7 * x) + .55 * x, tr = range(12, i => { const x = -2.75 + i * .5; return [x, f(x) + R.normal() * .75]; }), te = range(14, i => { const x = -2.6 + i * .4; return [x, f(x) + R.normal() * .75]; });
      const cheb = (x, d) => { const u = x / 2.9, a = [1, u]; for (let i = 2; i <= d; i++) a.push(2 * u * a[i - 1] - a[i - 2]); return a.slice(0, d + 1); };
      const fit = d => { const n = d + 1, M = range(n, () => new Float64Array(n + 1)); for (const [x, y] of tr) { const c = cheb(x, d); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += c[i] * c[j]; M[i][n] += c[i] * y; } } for (let i = 0; i < n; i++) M[i][i] += 1e-10;
        for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;[M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j]; } } const w = M.map((r, i) => r[n] / r[i]); return x => cheb(x, d).reduce((s, c, i) => s + c * w[i], 0); };
      const fs = range(12, d => fit(d)), er = (g, D) => D.reduce((s, [x, y]) => s + (g(x) - y) ** 2, 0) / D.length, E = fs.map(g => [er(g, tr), er(g, te)]), st = { d: 1 };
      const s = stage(el, { wide: true, title: '加旋钮，看两种误差分道扬镳', hint: '实心点是训练数据，空心点是藏起来的考题，曲线从没见过它们。（数据为示意）' }), [A, B] = split(s, 'two w'), H = w => clamp(w * .55, 260, 340);
      const v1 = view(s, { into: A, h: H, label: '多项式拟合', draw(w, h) { const a = axes({ w, h, l: 14, x: [-3, 3], y: [-5.2, 5.2], b: 12, t: 8 }), g = fs[st.d], id = 'p' + s.id;
        return `<clipPath id="${id}"><rect x="14" y="0" width="${w - 28}" height="${h - 12}"/></clipPath>` + S.p(S.path(range(260, i => { const x = -2.95 + i * 5.9 / 259; return [a.X(x), clamp(a.Y(g(x)), -999, 1999)]; })), 's-lv f-none', 3.5, `clip-path="url(#${id})"`) + te.map(([x, y]) => S.c(a.X(x), a.Y(y), 6, 's-zhu f-stage', 'stroke-width="2.5"')).join('') + tr.map(([x, y]) => S.c(a.X(x), a.Y(y), 6, 'f-qing s-paper', 'stroke-width="1.5"')).join(''); } });
      const v2 = view(s, { into: B, h: H, label: '两种误差随旋钮数变化', draw(w, h) { const a = axes({ w, h, l: 30, r: 62, x: [1, 11], y: [0, 6], xt: [1, 3, 5, 7, 9, 11], fx: v => v + 1, yt: [0, 2, 4, 6], xl: '旋钮个数', yl: '误差' }), ln = k => S.path(range(11, i => [a.X(i + 1), a.Y(Math.min(6.2, E[i + 1][k]))])); const x = a.X(st.d);
        return a.svg + S.p(ln(0), 's-qing f-none', 3) + S.p(ln(1), 's-zhu f-none', 3) + S.l(x, a.t, x, h - a.b, 's-ink dash', 1) + S.c(x, a.Y(E[st.d][0]), 6, 'f-qing') + S.c(x, a.Y(Math.min(6.2, E[st.d][1])), 6, 'f-zhu') + S.t(w - 56, a.Y(E[11][0]) + 2, '训练', 'b f-qing') + S.t(w - 56, a.Y(Math.min(5.7, E[11][1])) + 12, '考题', 'b f-zhu'); } });
      const N = nums(s, [['k', '旋钮个数'], ['a', '训练误差', 'da'], ['b', '考题误差', 'er']]);
      const up = () => { const d = st.d, best = E.findIndex((e, i) => i && e[1] === Math.min(...E.slice(1).map(x => x[1]))); N({ k: d + 1, a: num(E[d][0], 2), b: E[d][1] > 99 ? cnt(E[d][1]) : num(E[d][1], 2) }); v1.draw(); v2.draw(); s.say(d < best - 1 ? '曲线太僵硬，两种误差都高。这叫<b>欠拟合</b>：旋钮不够，学不进去。' : d <= best + 1 ? '两边都不错。旋钮刚好够描出规律，又不够去背噪声。' : '训练点几乎全中，考题却越来越离谱。曲线在点与点之间乱甩，这就是<b>过拟合</b>。'); };
      const cnt = x => LLM.cn(Math.round(x));
      slider(s, { label: '旋钮个数', min: 2, max: 12, step: 1, value: 2, k: 'lv', fmt: v => v + ' 个', on: v => { st.d = v - 1; up(); } }); up();
    }
  }
});
