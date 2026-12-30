LLM.chapter({
  id: 'scaling', vol: 3, title: '该造多大，该喂多少', topic: '计算量、扩展定律与混合专家', ask: '有一笔固定的预算，是造更大的模型，还是读更多的书？',
  html: String.raw`
<section class="part gut"><h2>动手之前，先算账</h2>
<div class="note"><p>FLOP 是一次浮点运算；FLOPS 多一个 S，是每秒多少次。前者像路程，后者像速度。</p></div>
<p>训练一个大模型动辄几千万美元，没有第二次机会。所以第一件事不是写代码，是估算：要多少计算，跑多久，花多少钱？</p>
<p>计算量用 <dfn>FLOP</dfn> 来数，一次乘法或一次加法各算一次。先看一个词元穿过一张有 $n$ 个参数的权重表：</p>
<ul class="steps"><li><span>前向：每个参数做一次乘法、一次加法。</span>$$2n$$</li><li><span>反向要做两件事：算出传给上一层的梯度，再算出这张表自己的梯度。各是一遍同样大小的矩阵乘法。</span>$$2\times2n=4n$$</li><li><span>合计每个参数、每个词元 6 次。整个模型 N 个参数，读 D 个词元：</span>$$C\approx6\,\pa{N}\,\da{D}$$</li></ul>
<p class="read">训练的总计算量，约等于参数量乘以词元数，再乘 6。</p>
<p>拿 GPT-3 验算：6 × 1746 亿 × 3000 亿 ≈ 3.14×10²³，和论文公布的数字分毫不差。</p></section>
<figure data-viz="bill"></figure>
<section class="part gut"><h2>显卡大半时间在等</h2>
<p>一块 H100 每秒最多做 989 万亿次 16 位浮点运算，实际训练能用上三四成就算优秀。Llama 3 的论文公布的是 38% 到 43%。其余时间都在等：等数据从内存搬过来，等别的显卡算完，等网络把梯度送到。怎么少等一点，第 18 章先讲大意，第 31 章起再一层一层拆开。</p></section>
<section class="part gut"><h2>越大越好，而且好得有规律</h2>
<p>2020 年前后，研究者发现了一件让人意外的事：把模型和数据一起放大，损失会沿着一条平滑的曲线下降，横跨好几个数量级都不拐弯。这就是<dfn>扩展定律</dfn>。2022 年 DeepMind 给出了一个好懂的形式：</p>
<div class="eq">$$\er{L}(\pa{N},\da{D})=\underbrace{E}_{\text{降不掉的}}+\underbrace{\frac{A}{\pa{N}^{\alpha}}}_{\text{模型太小}}+\underbrace{\frac{B}{\da{D}^{\beta}}}_{\text{数据太少}}$$</div>
<p class="read">损失分三份：文字本身猜不准的部分，模型不够大欠的债，读书不够多欠的债。</p>
<p>E 就是第 6 章讲的下限，再聪明也越不过去。后两项随规模按幂次缩小，指数 α 和 β 都在 0.35 左右。</p>
<h3>预算固定，怎么分？</h3>
<p>计算量 C 是死的，$\pa{N}\da{D}=C/6$，此消彼长。最划算的点上，多花一分钱在哪边，好处都一样：</p>
<ul class="steps"><li><span>把 $\da{D}=C/(6\pa{N})$ 代进去，对 $\pa{N}$ 求导，令它等于 0：</span>$$-\alpha\frac{A}{\pa{N}^{\alpha+1}}+\beta\frac{B}{\da{D}^{\beta}}\cdot\frac1{\pa{N}}=0$$</li><li><span>两边乘 $\pa{N}$：</span>$$\alpha\,\frac{A}{\pa{N}^{\alpha}}=\beta\,\frac{B}{\da{D}^{\beta}}$$</li><li><span>两笔债要还得差不多齐。因为 α 和 β 几乎相等，解出来两者都约按 $\sqrt C$ 增长：</span>$$\pa{N}^\star\propto C^{0.51},\qquad \da{D}^\star\propto C^{0.49}$$</li></ul>
<p class="read">预算翻 4 倍，模型和数据各翻 2 倍。</p>
<p>下面是用这个公式画出来的地形，颜色越深损失越高。拖动圆点，沿着虚线走就是花同样多的计算：</p></section>
<figure data-viz="law"></figure>
<section class="part gut"><h2>这张图改变了整个行业</h2>
<ul><li><b>GPT-3 偏科了。</b>1750 亿参数只读了 3000 亿词元，每个参数不到 2 个。按这个公式，同样的计算量，造一个 530 亿参数的模型去读 1 万亿词元会更好。DeepMind 用 700 亿参数、1.4 万亿词元的 Chinchilla 验证了这一点，它胜过了 2800 亿参数的前辈。</li><li><b>但今天的小模型又故意偏向另一边。</b>Llama 3 的 8B 型号读了约 15 万亿词元，每个参数将近 1900 个，远超“最划算”的 20 左右。因为训练只做一次，使用却要做亿万次。多花训练的钱换一个更小的模型，以后每次回答都便宜。</li><li><b>进步越来越贵。</b>想让后两笔债各减一半，模型要大 7.3 倍，数据要多 6.7 倍，计算量就是 49 倍。</li></ul>
<p>公式里的常数是在特定数据上拟合出来的，换一批数据就会变。它适合用来估方向和量级，不能当精确的预言。真正开工前，团队会用自己的数据训练一串小模型，重新拟合一遍。Llama 3 就是这样算出该造 4020 亿参数，最后造了 4050 亿。</p></section>
<section class="part gut"><h2>大了以后，多出来的本事</h2>
<p>GPT-3 最让人吃惊的不是损失低，而是一种没人专门教过的能力。在提示里写几个例子：</p>
<div class="eq" style="font-size:19px;line-height:1.9">海 → sea<br>山 → mountain<br>月 → <b class="k-pr">moon</b></div>
<p>它就接着做下去，参数一个都没改。这叫<dfn>上下文学习</dfn>（in-context learning）。细想也合理：要把网上千奇百怪的文字都猜准，最好的办法就是学会从前文里看出“这是在干什么”，然后照着继续。</p>
<h3>有些能力像是突然冒出来的</h3>
<p>算三位数加法、解多步应用题，小模型几乎全错，大到某个程度忽然就会了。这种现象叫<dfn>涌现</dfn>。但其中一部分是量法造成的错觉：一道题要连续做对 k 步才算对，每步的正确率 p 平稳上升，总的正确率 $p^k$ 却会先贴地爬行，再陡然抬头。</p></section>
<figure data-viz="emerge"></figure>
<section class="part gut"><h2>混合专家：建得大，用得少</h2>
<p>参数越多越聪明，可每个词元都要跟全部参数算一遍，太贵。有没有办法只用一部分？</p>
<p><dfn>混合专家</dfn>（MoE）把每层的 MLP 换成许多个并排的小 MLP，叫“专家”，前面加一个<dfn>路由器</dfn>。每个词元来了，路由器打分，只送给分数最高的几位：</p>
<div class="eq">$$\text{输出}=\sum_{i\,\in\,\text{前 }k\text{ 名}}\pr{g_i}\cdot\operatorname{MLP}_i(\da{x}),\qquad \pr{g}=\operatorname{softmax}(\da{x}\,\pa{W_r})$$</div>
<p class="read">路由器给每位专家打分，选前 k 名，把他们的意见按分数加权。没选上的完全不用算。</p></section>
<figure data-viz="moe"></figure>
<section class="part gut"><h2>难在分配均匀</h2>
<p>路由器一开始随便选，被选中的专家练得多、变得更强，于是下次更容易被选中。放任不管，最后只有一两位在干活。所以训练时必须想办法拉平，例如给太闲的专家加分。</p>
<p>DeepSeek-V3 每个混合专家层有 256 位专家，每个词元只请 8 位，另有 1 位所有人都要经过的公共专家。总参数 6710 亿，每次真正参与计算的只有 370 亿，约 5.5%。</p>
<p>代价是显存省不下来：哪怕很少用到，专家们也得全体待命。</p></section>
<section class="part gut"><h2>三笔真实的账</h2>
<div class="scroll wide"><table><thead><tr><th></th><th class="num">GPT-3（2020）</th><th class="num">Llama 3 405B（2024）</th><th class="num">DeepSeek-V3（2024）</th></tr></thead><tbody>
<tr><td>参数</td><td class="num">1746 亿</td><td class="num">4050 亿</td><td class="num">6710 亿，每次用 370 亿</td></tr>
<tr><td>训练词元</td><td class="num">3000 亿</td><td class="num">15.6 万亿</td><td class="num">14.8 万亿</td></tr>
<tr><td>计算量</td><td class="num">3.1×10²³</td><td class="num">3.8×10²⁵</td><td class="num">约 3.3×10²⁴（按 6ND 估）</td></tr>
<tr><td>显卡</td><td class="num">未公布</td><td class="num">最多 16384 块 H100</td><td class="num">2048 块 H800</td></tr>
<tr><td>GPU 小时</td><td class="num">未公布</td><td class="num">约 3084 万</td><td class="num">约 279 万</td></tr></tbody></table></div>
<p>DeepSeek 在论文里按每小时 2 美元折算，得出 558 万美元。这个数字常被误读成“研发总成本”，其实只是<b>最后一次正式训练</b>的机器租金，不含前期实验、失败的尝试、数据和人力，论文自己也写明了。</p></section>
<section class="part gut"><h2>代码</h2><p>用二分法找出“两笔债一样急”的位置：</p><div class="wide" data-code="law"></div></section>`,
  sum: ['训练计算量约等于 6 × 参数量 × 词元数，动手前几分钟就能估出时间和价钱。', '损失随规模按幂律下降。预算固定时，模型和数据应该一起放大，大约每个参数配 20 个词元。', '混合专家让总参数很大、每次只用一小部分，用更少的计算换更多的容量。'],
  quiz: { q: '计算预算增加到 100 倍，按扩展定律，最划算的做法是？', opts: ['模型放大 100 倍，数据不变', '模型和数据各放大约 10 倍', '数据放大 100 倍，模型不变'], right: 1, why: '最优的 N 和 D 都约按 √C 增长，√100 = 10。只放大一边，另一边欠的债就成了短板。' },
  viz: {
    bill(el) {
      const { stage, view, S, slider, seg, html, num, cn, sci, clamp } = LLM, PR = { me: ['本站小模型', 174272, 1.2e6, 1, 40, 2], g3: ['GPT-3', 1.746e11, 3e11, 1024, 40, 2], l3: ['Llama 3 405B', 4.05e11, 1.56e13, 16384, 40, 2], ds: ['DeepSeek-V3', 3.7e10, 1.48e13, 2048, 35, 2] }, st = { N: 4.05e11, D: 1.56e13, G: 16384, u: 40, p: 2 };
      const s = stage(el, { wide: true, title: '一张训练账单', hint: '选一个模型，或者自己填。显卡统一按 H100 的速度算；混合专家模型只计每次用到的参数。' });
      const v = view(s, { h: w => w < 640 ? 110 : 128, label: '计算量标尺', draw(w, h) { const X = e => 20 + (e - 11) / 16 * (w - 40), y = 62, C = 6 * st.N * st.D, x = X(clamp(Math.log10(C), 11, 27)); let o = S.l(X(11), y, X(27), y, 's-ink', 2); for (let e = 12; e <= 27; e += w < 640 ? 5 : 3) o += S.l(X(e), y, X(e), y + 7, 's-ink', 1.5) + S.t(X(e), y + 25, '10' + LLM.sup(e), 'mid sm f-ink2'); const M = Object.values(PR).map(p => [Math.log10(6 * p[1] * p[2]), p[0]]); for (const [e] of M) o += S.c(X(e), y, 5, 'f-ink'); if (w >= 640) o += S.t(X(12.1), y + 48, '本站小模型', 'mid sm b') + S.t(X(23.5), y + 48, 'GPT-3', 'mid sm b') + S.t(X(24.52), y - 12, '', '') + S.t(X(25.6), y + 48, 'Llama 3', 'mid sm b'); return o + S.p(`M${x} ${y - 4}l-9 -15h18Z`, 'f-zhu', 0) + S.t(clamp(x, 80, w - 80), y - 28, sci(C, 1) + ' 次运算', 'mid lg b f-zhu'); } });
      const box = html('<div style="border:2px solid var(--ink);background:var(--card);border-radius:4px;padding:14px 20px 6px;max-width:760px"></div>'); s.view.append(box); const line = (a, b, c = '') => `<div style="display:flex;justify-content:space-between;gap:16px;padding:7px 0;border-top:1px solid light-dark(#13222b33,#e8f0ed38);align-items:baseline"><span>${a}</span><b class="${c}" style="font:900 23px/1.35 var(--song);text-align:right">${b}</b></div>`, dur = t => t < 1 ? num(t * 1000, 1) + ' 毫秒' : t < 90 ? num(t, 1) + ' 秒' : t < 5400 ? num(t / 60, 0) + ' 分钟' : t < 172800 ? num(t / 3600, 1) + ' 小时' : t < 86400 * 700 ? num(t / 86400, 0) + ' 天' : cn(t / 86400 / 365, 0) + ' 年';
      const sg = seg(s, { label: '模型', opts: Object.entries(PR).map(([k, p]) => [k, p[0]]), value: 'l3', on: k => { [, st.N, st.D, st.G, st.u, st.p] = PR[k]; sN.set(st.N); sD.set(st.D); sG.set(st.G); sU.set(st.u); sP.set(st.p); up(); } }), mk = (o, k) => slider(s, { ...o, on: x => { st[k] = x; sg.set(''); up(); } }), sN = mk({ label: '参数量 N', min: 1e5, max: 1e13, value: st.N, log: true, k: 'lv', fmt: x => cn(x) }, 'N'), sD = mk({ label: '词元数 D', min: 1e6, max: 1e14, value: st.D, log: true, k: 'qing', fmt: x => cn(x) }, 'D'), sG = mk({ label: '显卡数量', min: 1, max: 2e5, value: st.G, log: true, fmt: x => cn(Math.round(x), x >= 1e4 ? 1 : 0) + ' 块' }, 'G'), sU = mk({ label: '实际利用率', min: 5, max: 80, step: 1, value: 40, fmt: x => x + '%' }, 'u'), sP = mk({ label: '每块每小时租金', min: 1, max: 5, step: .1, value: 2, fmt: x => num(x, 1) + ' 美元' }, 'p');
      const up = () => { const C = 6 * st.N * st.D, one = C / (989e12 * st.u / 100), G = Math.max(1, Math.round(st.G)), hr = one / 3600; v.draw(); box.innerHTML = line('计算量　6 × N × D', sci(C, 2), 'k-er').replace('border-top:1px', 'border-top:0px') + line('只用一块显卡要跑', dur(one)) + line(`${cn(G, G >= 1e4 ? 1 : 0)} 块一起跑`, dur(one / G)) + line('显卡租金', hr * st.p < 1 ? '不到 1 美元' : cn(hr * st.p, 0) + ' 美元') + line('显卡耗电（每块 700 瓦）', hr * .7 < 1 ? '不到 1 度' : cn(hr * .7, 0) + ' 度'); s.say(C < 1e14 ? '本站的小模型，一块 H100 几毫秒就能练完。你的浏览器用了几分钟，因为它只会一个核慢慢算。' : one / G > 86400 * 365 ? '一年都跑不完。要么加显卡，要么缩小模型。' : st.D / st.N < 5 ? '参数很多，读得却少。看看下一张图，这样分配划不划算。' : '这里只算了最后一次成功的训练。前期试错的花费常常不比它少。'); }; up();
    },
    law(el) {
      const { stage, split, canvas, view, S, axes, relief, html, clamp, range, num, cn, sci, slider, nums, btn, row, tween, lerp } = LLM, E = 1.8172, A = 482.01, B = 2085.43, a = .3478, b = .3658, L = (n, d) => E + A / 10 ** (n * a) + B / 10 ** (d * b), best = c => { let lo = 5, hi = 15; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, d = c - Math.log10(6) - m; a * A / 10 ** (m * a) > b * B / 10 ** (d * b) ? lo = m : hi = m; } return [lo, c - Math.log10(6) - lo]; };
      const X0 = 8, X1 = 13, Y0 = 9, Y1 = 14.4, st = { n: Math.log10(1.746e11), d: Math.log10(3e11) }, PT = [['GPT-3', 1.746e11, 3e11], ['Chinchilla', 7e10, 1.4e12], ['Llama 3 8B', 8e9, 1.5e13], ['Llama 3 405B', 4.05e11, 1.56e13]], s = stage(el, { wide: true, title: '在同样的预算里，找最低点', hint: '左图横轴是参数量，纵轴是词元数，每格 10 倍。虚线上每一点花的计算一样多，黄点是其中损失最低的，黄线把各种预算下的最低点连了起来。右图是沿着虚线切开的剖面。' }), [P, Q] = split(s, 'two'), ov = html('<div class="ov"></div>'); P.append(ov); const H = w => clamp(w * .82, 300, 440); let map = null;
      const g0 = (w, h) => ({ l: 48, b: 34, X: n => 48 + (n - X0) / (X1 - X0) * (w - 52), Y: d => h - 34 - (d - Y0) / (Y1 - Y0) * (h - 40), iX: x => X0 + (x - 48) / (w - 52) * (X1 - X0), iY: y => Y0 + (h - 34 - y) / (h - 40) * (Y1 - Y0) });
      const cv = canvas(s, { into: ov, h: H, label: '损失地形', draw(g, w, h) { const k = w + '|' + h + LLM.isNight(); if (map?.key !== k) { const q = g0(w, h); map = relief(w - 52, h - 40, (x, y) => Math.max((L(X0 + x / (w - 52) * (X1 - X0), Y1 - y / (h - 40) * (Y1 - Y0)) - 1.85) / 1.75, 0) ** .6, 18); map.key = k; void q; } g.drawImage(map, 48, 6, w - 52, h - 40); } });
      const v = view(s, { into: ov, h: H, label: '参数量与词元数', draw(w, h) { const q = g0(w, h), c = Math.log10(6) + st.n + st.d, o = best(c), T = (n, d, t, cls = '', dx = 10, dy = 5) => S.t(q.X(n) + dx, q.Y(d) + dy, t, 'sm b ' + cls, 'style="paint-order:stroke;stroke:var(--paper);stroke-width:4px;stroke-linejoin:round"'); let r = ''; for (const [n, t] of [[8, '1 亿'], [9, '10 亿'], [10, '百亿'], [11, '千亿'], [12, '万亿']]) r += S.t(q.X(n), h - 14, t, 'mid sm f-ink2'); for (const [d, t] of [[9, '10 亿'], [10, '百亿'], [11, '千亿'], [12, '1 万亿'], [13, '10 万亿'], [14, '百万亿']]) r += S.t(42, q.Y(d) + 5, t, 'end sm f-ink2'); r += S.t(w - 4, h - 0, '参数 →', 'end sm b f-lv') + `<clipPath id="c${s.id}"><rect x="48" y="6" width="${w - 52}" height="${h - 40}"/></clipPath><g clip-path="url(#c${s.id})">` + S.l(q.X(X0), q.Y(c - Math.log10(6) - X0), q.X(X1), q.Y(c - Math.log10(6) - X1), 's-ink', 2.5, 'stroke-dasharray="7 6"') + S.p(S.path(range(30, i => { const z = best(17 + i * .4); return [q.X(z[0]), q.Y(z[1])]; })), 's-huang f-none', 4, 'opacity=".9"') + '</g>'; for (const [t, n, d] of PT) { const x = Math.log10(n), y = Math.log10(d); r += S.r(q.X(x) - 5, q.Y(y) - 5, 10, 10, 'f-paper s-ink', `stroke-width="2" transform="rotate(45 ${q.X(x)} ${q.Y(y)})"`) + (L => T(x, y, t, L ? 'end' : '', L ? -10 : 11, L ? -10 : 5))(t === 'Chinchilla' || (w < 420 && t.endsWith('405B'))); } return r + S.c(q.X(o[0]), q.Y(o[1]), 8, 'f-huang s-ink', 'stroke-width="2"') + S.knob(q.X(st.n), q.Y(st.d), 'zhu', 'k', '参数量与词元数'); }, drag: { k: (x, y) => { const q = g0(v.w, v.h); set(q.iX(x), q.iY(y)); }, bg: (x, y) => { const q = g0(v.w, v.h); if (x > 48 && y < v.h - 34) set(q.iX(x), q.iY(y)); } }, key: (_, dx, dy) => set(st.n + dx * .1, st.d + dy * .1) });
      const v2 = view(s, { into: Q, h: H, label: '同预算剖面', draw(w, h) { const c = Math.log10(6) + st.n + st.d, o = best(c), lo = Math.max(7, o[0] - 2.2), hi = Math.min(14, o[0] + 2.2), top = Math.min(4.2, Math.max(L(lo, c - Math.log10(6) - lo), 2.05)), ax = axes({ w, h, l: 40, r: 12, x: [lo, hi], y: [1.7, top], yt: range(6, i => 1.8 + i * (top - 1.8) / 5.2), fy: y => num(y, 1), xt: range(5, i => lo + (hi - lo) * (i + .5) / 5), fx: x => cn(10 ** x, 0).replace(' ', ''), yl: '损失（横轴是参数量）', xl: '' }), pts = range(81, i => lo + (hi - lo) * i / 80), D = n => c - Math.log10(6) - n, cl = y => Math.min(y, top), area = (f, g, k, op) => S.p(S.path([...pts.map(n => [ax.X(n), ax.Y(cl(f(n)))]), ...pts.slice().reverse().map(n => [ax.X(n), ax.Y(cl(g(n)))])]) + 'Z', 'f-' + k, 0, `opacity="${op}"`), m = n => E + A / 10 ** (n * a), x = clamp(st.n, lo, hi); return area(() => E, () => 1.7, 'ink2', .35) + area(m, () => E, 'lv', .88) + area(n => L(n, D(n)), m, 'qing', .88) + ax.svg + S.p(S.path(pts.map(n => [ax.X(n), ax.Y(cl(L(n, D(n))))])), 's-ink f-none', 3) + S.t(ax.X(lo) + 10, ax.Y(E) + 22, '降不掉的', 'sm b') + S.t(ax.X(lo + .12 * (hi - lo)), ax.Y(cl(m(lo + .12 * (hi - lo))) * .5 + E * .5) + 5, '模型太小', 'sm b f-paper') + S.t(ax.X(hi) - 12, ax.Y((m(hi) + cl(L(hi, D(hi)))) / 2) + 5, '数据太少', 'end sm b f-paper') + S.c(ax.X(o[0]), ax.Y(L(...o)), 8, 'f-huang s-ink', 'stroke-width="2"') + S.l(ax.X(x), ax.Y(1.7), ax.X(x), ax.Y(cl(L(x, D(x)))), 's-zhu', 2) + S.c(ax.X(x), ax.Y(cl(L(x, D(x)))), 9, 'f-zhu s-paper', 'stroke-width="3"'); } });
      const N = nums(s, [['n', '参数量 N', 'pa'], ['d', '词元数 D', 'da'], ['r', '每个参数配几个词元'], ['l', '预计损失', 'er']]), set = (n, d) => { st.n = clamp(n, X0, X1); st.d = clamp(d, Y0, Y1); up(); }, r = row(s); btn(r, '沿虚线滑到最低点', () => { const c = Math.log10(6) + st.n + st.d, o = best(c), n0 = st.n; tween(700, u => { const n = lerp(n0, clamp(o[0], X0, X1), u); set(n, c - Math.log10(6) - n); }); }, 'go'); for (const [t, n, d] of [PT[0], PT[2], PT[3]]) btn(r, t, () => set(Math.log10(n), Math.log10(d)));
      const up = () => { const n = 10 ** st.n, d = 10 ** st.d, q = d / n, c = Math.log10(6) + st.n + st.d, o = best(c), gap = L(st.n, st.d) - L(...o); v.draw(); v2.draw(); N({ n: cn(n, n >= 1e12 ? 1 : 0), d: cn(d, d >= 1e12 ? 1 : 0), r: q >= 100 ? cn(q, 0) : num(q, 1), l: num(L(st.n, st.d), 3) }); s.say(`计算量 ${sci(10 ** c, 1)}。${gap < .004 ? '几乎就在最划算的位置。' : st.n > o[0] ? `模型偏大，书读少了。同样的钱，${cn(10 ** o[0], 0)} 参数配 ${cn(10 ** o[1], o[1] < 12 && o[1] > 10 ? 0 : 1)} 词元，损失能再低 ${num(gap, 3)}。` : `数据给得很足，模型偏小。只看训练不划算（多亏 ${num(gap, 3)}），但小模型以后每次使用都便宜。`}`); }; up(); void cv;
    },
    emerge(el) {
      const { stage, split, view, S, axes, slider, num, clamp, range } = LLM, st = { k: 10, x: .55 }, p = x => .35 + .645 / (1 + Math.exp(-6.5 * (x - .42))), s = stage(el, { title: '平稳的进步，突然的成绩', hint: '示意：横轴是模型规模。蓝线是每一步做对的概率，红线是连续 k 步全对的概率。' });
      const v = view(s, { h: w => clamp(w * .52, 260, 380), label: '单步与整题正确率', draw(w, h) { const a = axes({ w, h, l: 50, x: [0, 1], y: [0, 1.03], yt: [0, .5, 1], fy: x => num(x * 100, 0) + '%', xt: [0, .5, 1], fx: x => ['小模型', '', '大模型'][x * 2], yl: '正确率' }), P = f => S.path(range(121, i => [a.X(i / 120), a.Y(f(i / 120))])), y = p(st.x), z = y ** st.k, far = a.X(st.x) > w - 104, tx = a.X(st.x) + (far ? -14 : 14), an = (far ? 'end ' : '') + 'b halo '; return a.svg + S.p(P(p), 's-qing f-none', 4) + S.p(P(x => p(x) ** st.k), 's-zhu f-none', 4) + S.l(a.X(st.x), a.Y(0), a.X(st.x), a.Y(1.03), 's-ink dash', 1.5) + S.c(a.X(st.x), a.Y(z), 7, 'f-zhu') + (st.x > .2 ? S.t(a.X(.02), a.Y(p(.02)) - 14, '每一步', 'b halo f-qing') : '') + S.t(tx, a.Y(z) + (z > .5 ? 22 : -8), `整题 ${num(z * 100, z < .1 ? 1 : 0)}%`, an + 'f-zhu') + S.t(tx, a.Y(y) - 12, `单步 ${num(y * 100, 0)}%`, an + 'f-qing') + S.knob(a.X(st.x), a.Y(y), 'qing', 'x', '模型规模'); }, drag: { x: X => { st.x = clamp((X - 50) / (v.w - 64), 0, 1); up(); } }, key: (_, d) => { st.x = clamp(st.x + d * .03, 0, 1); up(); } });
      slider(s, { label: '一道题要连对几步', min: 1, max: 40, step: 1, value: 10, k: 'zhu', fmt: x => x + ' 步', on: x => { st.k = x; up(); } }); const up = () => { v.draw(); s.say(st.k === 1 ? '只要一步，两条线重合，看不出任何“突然”。' : `单步从 90% 提到 99%，看着只是小进步。可是 ${st.k} 步全对的概率，从 ${num(.9 ** st.k * 100, .9 ** st.k < .1 ? 1 : 0)}% 跳到了 ${num(.99 ** st.k * 100, 0)}%。`); }; up();
    },
    moe(el) {
      const { stage, view, S, slider, seg, nums, player, num, clamp, range, ease } = LLM, W = [...'明月松间照清泉'], st = { E: 12, k: 2, bal: true }, s = stage(el, { wide: true, title: '每个字只见两位专家', hint: '示意：线越粗，路由器给的分数越高。没有连线的专家这次完全不用算。' }); let G = [];
      const calc = () => { const R = NN.rng(21), bias = range(st.E, i => st.bal ? 0 : i === 3 ? 5 : i === 8 ? 3.4 : 0), use = Array(st.E).fill(0); G = W.map(() => { const z = range(st.E, i => R.normal() * 1.5 + bias[i] - (st.bal ? use[i] * 2.2 : 0)), top = range(st.E).sort((a, b) => z[b] - z[a]).slice(0, st.k), m = z[top[0]], e = top.map(i => Math.exp(z[i] - m)), q = e.reduce((a, b) => a + b, 0); top.forEach(i => use[i]++); return top.map((i, j) => [i, e[j] / q]); }); G.use = use; }; calc(); let T = 0;
      const v = view(s, { h: w => w < 600 ? 330 : 300, label: '混合专家路由', draw(w, h) { const n = W.length, tz = Math.min(44, w / n - 6), tx = i => w / 2 + (i - (n - 1) / 2) * Math.min(96, w / n), ew = Math.min(84, w / st.E - 5), ex = i => w / 2 + (i - (st.E - 1) / 2) * (w / st.E), ey = h - 84, ry = 104; let o = S.r(w * .12, ry - 14, w * .76, 28, 'f-huang s-ink', 'rx="4"') + S.t(w / 2, ry + 6, '路由器：给每位专家打分', 'mid sm b', 'style="fill:#13222b"'); W.forEach((c, t) => { const f = clamp(T - t, 0, 1), a = T >= t; o += S.zi(tx(t) - tz / 2, 6, tz, c, f > 0 && f < 1 ? 'f-huang' : a && T > t ? 'f-qing' : 'f-paper', T > t && !(f > 0 && f < 1) ? 'f-paper' : '', a ? '' : 'opacity=".45"'); if (T > t) G[t].forEach(([i, g]) => { const u = ease(clamp(f * 1.4, 0, 1)), x1 = tx(t), x2 = ex(i); o += `<path d="M${x1} ${ry + 15}C${x1} ${ry + 60} ${x2} ${ey - 56} ${x2} ${ey - 4}" class="s-qing f-none" stroke-width="${1.5 + g * 7}" opacity="${f < 1 ? .95 : .3}" pathLength="1" stroke-dasharray="${u} 2"/>`; }); if (f > 0 && f < 1) o += S.l(tx(t), 6 + tz * 1.2, tx(t), ry - 15, 's-qing', 5); }); const use = Array(st.E).fill(0), now = new Set(); W.forEach((_, t) => { if (T > t + .5) G[t].forEach(([i]) => { use[i]++; if (T < t + 1) now.add(i); }); }); range(st.E, i => { const on = now.has(i), x = ex(i) - ew / 2; o += S.r(x, ey, ew, 44, use[i] ? 'f-lv s-ink' : 'f-card s-ink', `rx="4" stroke-width="${on ? 4 : 1.2}" ${use[i] && !on ? 'opacity=".9"' : ''}`); if (ew > 26) o += S.t(ex(i), ey + 28, ew > 56 ? '专家 ' + (i + 1) : i + 1, 'mid sm b ' + (use[i] ? 'f-paper' : '')); for (let k = 0; k < use[i]; k++) o += S.r(ex(i) - Math.min(ew, 26) / 2, ey + 52 + k * 5, Math.min(ew, 26), 3.4, 'f-qing'); }); return o; } });
      const N = nums(s, [['a', '每个字用到的专家参数', 'pa'], ['b', '闲着的专家']]), pl = player(s, { n: W.length, sec: 1, hold: .25, on: t => { T = t; v.draw(); }, cap: k => k ? `“${W[k - 1]}”被送给专家 ${G[k - 1].map(q => q[0] + 1).join('、')}，其余 ${st.E - st.k} 位这次不用算。` : '每个字依次经过路由器。' }), up = () => { calc(); N({ a: num(st.k / st.E * 100, 0) + '%', b: G.use.filter(x => !x).length + ' / ' + st.E }); pl.go(W.length); s.say(st.bal ? '分配均匀时，大家轮流干活，每位专家都有机会学到东西。' : '不加约束，几乎所有字都挤到同两位专家门口，其他人学不到东西，等于白建。'); };
      slider(s, { label: '专家总数', min: 4, max: 24, step: 1, value: 12, k: 'lv', fmt: x => x + ' 位', on: x => { st.E = x; up(); } }); slider(s, { label: '每次请几位', min: 1, max: 4, step: 1, value: 2, fmt: x => x + ' 位', on: x => { st.k = x; up(); } }); seg(s, { label: '拉平负载', opts: [[true, '开'], [false, '关']], value: true, on: x => { st.bal = x; up(); } }); N({ a: num(st.k / st.E * 100, 0) + '%', b: G.use.filter(x => !x).length + ' / ' + st.E });
    }
  },
  code: { law: `E, A, B, a, b = 1.8172, 482.01, 2085.43, 0.3478, 0.3658     # 后人复现时拟合出的常数

def loss(N, D):
    return E + A / N**a + B / D**b

def best(C):                                   # 计算量固定，怎么分最划算
    lo, hi = 1e6, 1e15
    for _ in range(100):
        N = (lo * hi) ** 0.5; D = C / 6 / N
        if a * A / N**a > b * B / D**b: lo = N # 模型欠的债更急，加大模型
        else: hi = N
    return N, D

for name, N, D in [("GPT-3", 1.746e11, 3.0e11), ("Llama 3 8B", 8.0e9, 1.5e13)]:
    C = 6 * N * D; n, d = best(C)
    print(f"{name}: 计算量 {C:.2e}, 每参数 {D / N:.1f} 个词元, 损失 {loss(N, D):.3f}")
    print(f"  更划算的分法: {n / 1e9:.0f}B 参数, {d / 1e12:.2f}T 词元, 损失 {loss(n, d):.3f}")` }
});
