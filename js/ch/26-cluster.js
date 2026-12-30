LLM.chapter({
  id: 'cluster', vol: 5, title: '一座会发热的机房', topic: '供电、散热、调度、存档与故障', ask: '把一万多块显卡真的摆出来，会遇到什么纸面上看不见的麻烦？',
  html: String.raw`
<section class="part gut"><h2>先是一座发热厂</h2>
<p>前几章的显卡都在图纸上，现在把它们真的摆出来。一台装着 8 块 H100 的服务器，最多要 10.2 千瓦，相当于十台电暖器一起开。Llama 3 用的 16384 块，就是 2048 台：</p>
<div class="eq">$$2048\times10.2\ \text{千瓦}\approx 20.9\ \text{兆瓦}$$</div>
<p>电还不只花在机器上，空调、水泵、变压器也要吃。总用电除以机器用电，叫 <dfn>PUE</dfn>，越接近 1 越省。谷歌 2025 年所有机房的平均是 1.09，全行业的平均大约是 1.54。</p>
<p>Llama 3 405B 一共用了 3084 万个显卡小时。只算显卡自己的 0.7 千瓦，也有 2160 万度电。一台 1 千瓦的电器，要连开 2460 年。</p>
<p>还有个意想不到的麻烦：所有显卡同一刻开工，又同一刻停下来等网络，整座机房的用电会一下子起落几十兆瓦，连电网都吃紧。</p></section>
<section class="part gut"><h2>热量要有东西带走</h2>
<p>芯片不推磨，也不拉车，吃进去的电最后<b>全部变成热</b>。热要靠流动的东西带走。每秒流过 V 立方米，每立方米升温 1 度能吸走 $\rho c$ 焦耳，进出相差 ΔT 度：</p>
<div class="eq">$$Q=\rho\,c\,V\,\Delta T$$</div>
<ul class="steps"><li><span>一个 72 块显卡的机柜大约 120 千瓦。用空气，允许升温 10 度，每秒要吹：</span>$$V=\frac{120000}{1206\times10}\approx 10\ \text{立方米}$$</li>
<li><span>换成水，只要：</span>$$V=\frac{120000}{4186000\times10}\ \text{立方米}\approx 2.9\ \text{升}$$</li></ul>
<p class="read">同样的体积，水能带走的热大约是空气的 3500 倍。</p></section>
<figure data-viz="cooling"></figure>
<section class="part gut"><h2>最贵的是让它闲着</h2>
<p>一小时一块显卡，到底要多少钱？机器一买回来就开始折旧，不管你用不用。所以真正的单价，要除以<b>用上了的</b>小时数：</p>
<div class="eq">$$\text{每个有用的小时}=\frac{\text{买机器的钱}}{\text{年数}\times8760\times\text{利用率}}+\frac{\text{功率}\times\text{电价}}{\text{利用率}}$$</div>
<p class="read">一年有 8760 个小时。</p></section>
<figure data-viz="cost"></figure>
<section class="part gut"><h2>要么全给，要么不给</h2>
<p>一万块显卡不会只跑一个任务。几十个人排着队，有人要 8 块，有人要 8000 块。训练任务有个脾气：缺一块也开不了工。</p>
<p>如果谁来了就先给一点，会怎样？甲要 8 块，先拿到 4 块；乙也要 8 块，拿走另外 4 块。两个人都握着一半等对方松手，永远等下去。这叫<dfn>死锁</dfn>。所以调度器要么一次给齐，要么一块不给，叫<dfn>成组调度</dfn>。</p>
<p>给齐又带来新麻烦：排第一的要 12 台，眼下只空着 8 台，8 台就都闲着陪它等。而后面明明有只要 2 台、一小时就完的小活。聪明的规矩是：小活可以先上，只要<b>不耽误</b>排第一的原定开工时间。这叫<dfn>回填</dfn>。</p></section>
<figure data-viz="sched"></figure>
<section class="part gut"><h2>存得快，才敢存得勤</h2>
<p>训练要读的数据其实很少。一步喂 1600 万个词元，每个 4 字节，才 64 MB。吓人的是存档：4050 亿参数，每个带着主本、m、v 共 12 字节，一次就是 4.86 TB。</p>
<p>第 17 章推过最佳存档间隔 $\tau^\star=\sqrt{2\delta M}$。Llama 3 平均 3 小时断一次，把不同的写入速度代进去：</p>
<div class="scroll wide"><table><thead><tr><th>存储系统每秒写</th><th class="num">存一次要</th><th class="num">最好隔多久存</th><th class="num">白费掉的时间</th></tr></thead><tbody>
<tr><td>10 GB</td><td class="num">8.1 分钟</td><td class="num">55 分钟</td><td class="num">30%</td></tr>
<tr><td>100 GB</td><td class="num">49 秒</td><td class="num">17 分钟</td><td class="num">9%</td></tr>
<tr><td>2 TB</td><td class="num">2.4 秒</td><td class="num">4 分钟</td><td class="num">2%</td></tr></tbody></table></div>
<p class="read">白费的时间 = 存档占的 + 出事后重做的，还没算重启。Llama 3 的存储正是每秒 2 TB，高峰 7 TB。</p>
<p>一万六千块显卡，白费 30% 就等于五千块显卡在空转。所以存储系统再贵也得买快的。更巧的办法是先把存档拷进别的机器的内存，训练接着走，再慢慢往硬盘上写。</p></section>
<section class="part gut"><h2>一万人合唱，听最慢的那个</h2>
<p>显卡每一步都要对账，对账要等所有人。假设每块显卡在每一步里，有很小的机会 p 卡一下：过热降频、网线松动、后台程序抢了处理器。全场 K 块都没卡的机会是：</p>
<div class="eq">$$(1-p)^K\approx e^{-pK}$$</div>
<p class="read">p 是万分之一，K 是 16384，结果只有 19%。也就是说，八成的步子都被某一块拖慢了。</p></section>
<figure data-viz="straggler"></figure>
<section class="part gut"><h2>揪出慢的那几台</h2>
<p>字节跳动的 MegaScale 论文说，他们的集群里大约有千分之五的机器，做同样的计算会慢一成左右。单独看每一台都不算坏，合在一起却拖着全体。把它们剔出去，整个任务的有效算力利用率又高了约 0.7%。</p>
<p>所以大集群开工前要逐台体检，开工后要一直量每台机器的步时。找最慢的那一台，比提高平均速度更管用。</p></section>
<section class="part gut"><h2>最可怕的是悄悄算错</h2>
<p>坏掉的显卡会报错，还算老实。更可怕的是有的芯片不报错，偶尔给你一个错的数，叫<dfn>静默数据损坏</dfn>。谷歌训练 Gemini 时，估计每一两周就会碰上一次。</p>
<p>怎么查？把矩阵乘法重算一遍当然行，可是太贵。数学家弗赖瓦尔兹想了个便宜的办法。要验 $AB=C$，随便抽一个只有 0 和 1 的向量 x，看两边是不是一样：</p>
<div class="eq">$$A(B\da{x})\;\overset{?}{=}\;C\da{x}$$</div>
<p>两边都只是矩阵乘向量，$n^2$ 次运算就够，不用 $n^3$。如果 C 里有错，每抽一次，至少有一半的机会露馅。连抽 10 次都没发现，漏掉的机会就不到千分之一。</p></section>
<figure data-viz="check"></figure>
<section class="part gut"><h2>坏了以后</h2>
<p>机器一定会坏，比的是坏了以后多快能爬起来：发现，定位，换上备用机，读回存档，追上进度。MegaScale 把发现和定位压到了 10 分钟以内，15 分钟内就能追回原来的进度。</p>
<p>谷歌训练 Gemini 时更进一步，把完整的一份参数留在别的机器的内存里，出了事直接从内存拿，不等硬盘。真正在向前推进的时间比例，从 85% 提到了 97%。这个比例叫 <dfn>goodput</dfn>，是大集群最看重的一个数。</p></section>
<section class="part gut"><h2>代码</h2><p>在四百万个数里悄悄改错一个，看抽查能不能抓住它，又比重算便宜多少：</p><div class="wide" data-code="verify"></div></section>`,
  sum: ['机房的第一道难题是电和热。每一度电最后都变成热，功率一高，就只能用水带走。', '机器一买来就在折旧，最贵的是闲着。成组调度加回填，能把空档填起来。', '规模一大，小概率天天发生。要盯住最慢的那一台，存得快，查得出，爬得起。'],
  quiz: { q: '16384 块显卡同步训练。每块每一步有万分之一的机会卡一下。大约有多少步会被拖慢？', opts: ['万分之一', '约 19%', '约 81%'], right: 2, why: '只要有一块卡住，全体就得等。一步里谁都没卡的机会是 (1−0.0001) 的 16384 次方，约 19%。其余 81% 的步子都会被拖慢。规模会把小概率放大成日常。' },
  viz: {
    cooling(el) {
      const { stage, view, S, slider, seg, nums, loop, num, trim, range, clamp } = LLM, st = { q: 120, d: 10, m: 'air' }, B = [.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]; let ph = 0;
      const flow = () => st.q * 1e3 / ((st.m === 'air' ? 1206 : 4.186e6) * st.d), wind = () => flow() / 1.2, pipe = () => 2 * Math.sqrt(flow() / 2 / Math.PI) * 100, lvl = v => B.filter(b => v >= b).length;
      const s = stage(el, { title: '用风吹，还是用水带', hint: '示意：一个 0.6 米宽、2 米高的机柜。气流的快慢、水管的粗细都按比例画，水流按每秒 2 米算。' });
      const v = view(s, { h: 330, label: '机柜散热', draw(w, h) { const rw = Math.min(150, w * .3), H = 264, x0 = (w - rw) / 2, y0 = 34, air = st.m === 'air', hot = clamp(st.q / 150, .08, 1); let o = '';
        const dash = (x1, y1, x2, y2, k, wd, sp) => S.l(x1, y1, x2, y2, 's-' + k, wd, `stroke-dasharray="${air ? '26 22' : '14 9'}" stroke-dashoffset="${(-(ph * sp) % 960).toFixed(1)}" style="stroke-linecap:butt"`);
        if (air) range(9, i => { const y = y0 + 16 + i * (H - 32) / 8, sp = wind() * 42; o += dash(0, y, x0 - 8, y, 'qing', 3, sp) + dash(x0 + rw + 8, y, w, y, 'zhu', 3, sp); });
        else { const p = Math.max(2, pipe() / 60 * rw), yb = y0 + H - 26, yt = y0 + 26, xl = x0 - 18, xr = x0 + rw + 18, cased = (a, b, c, d, k) => S.l(a, b, c, d, 's-' + k, p + 4, 'opacity=".3"') + dash(a, b, c, d, k, p, 84); o += cased(0, yb, xl, yb, 'qing') + cased(xl, yb, xl, yt, 'qing') + cased(xr, yb, xr, yt, 'zhu') + cased(xr, yt, w, yt, 'zhu'); range(6, i => { const y = yt + i * (yb - yt) / 5; o += S.l(xl, y, x0, y, 's-qing', 2) + S.l(x0 + rw, y, xr, y, 's-zhu', 2); }); }
        o += S.r(x0, y0, rw, H, 'f-ink', 'rx="4"'); range(18, i => { const y = y0 + 8 + i * (H - 16) / 18; o += S.r(x0 + 7, y, rw - 14, (H - 16) / 18 - 3, 'f-card') + S.r(x0 + 7, y, rw - 14, (H - 16) / 18 - 3, 'f-zhu', `opacity="${(hot * .85).toFixed(2)}"`); });
        return o + S.t(w / 2, 20, trim(st.q, 0) + ' 千瓦', 'mid b') + S.t(0, h - 8, '进来 25 度', 'b f-qing') + S.t(w, h - 8, `出去 ${25 + st.d} 度`, 'end b f-zhu'); } });
      const N = nums(s, [['v', '每秒流过'], ['s', '感觉像']]), up = () => { const V = flow(), air = st.m === 'air'; N({ v: air ? trim(V) + ' 立方米' : trim(V * 1e3) + ' 升', s: air ? lvl(wind()) + ' 级风' : `${num(pipe(), 1)} 厘米粗的水管` }); v.draw(); s.say(air ? (wind() < 3.4 ? `风速每秒 ${num(wind(), 1)} 米，风扇还吹得动。` : wind() < 8 ? `风速每秒 ${num(wind(), 1)} 米，机房里已经吵得没法说话。` : `风速每秒 ${num(wind(), 1)} 米，要从两米高的机柜里一刻不停地穿过去。风冷到头了。`) : `一根 ${num(pipe(), 1)} 厘米粗的水管就够。所以大功率的机柜都改用液冷，把冷水直接送到芯片背上。`); };
      seg(s, { label: '用什么带走热量', opts: [['air', '空气'], ['water', '水']], value: 'air', on: m => { st.m = m; up(); } }); slider(s, { label: '机柜功率', min: 5, max: 150, step: 5, value: 120, k: 'zhu', fmt: x => x + ' 千瓦', on: x => { st.q = x; up(); } }); slider(s, { label: '允许升温', min: 5, max: 20, step: 1, value: 10, fmt: x => x + ' 度', on: x => { st.d = x; up(); } }); up();
      const L = loop(s, dt => { ph += dt; v.draw(); }); if (!LLM.calm) L.start();
    },
    cost(el) {
      const { stage, split, view, S, axes, slider, nums, num, range, clamp } = LLM, st = { p: 30000, y: 4, u: .8, e: .08 }, parts = (u = st.u) => { const h = st.y * 8760 * u; return [st.p / h, st.p * .3 / h, 1.275 * 1.3 * st.e / u]; }, sum = a => a.reduce((x, y) => x + y); let ax;
      const s = stage(el, { wide: true, title: '一个显卡小时值多少钱', hint: '示意：网络、存储和机房按机器价钱的三成算；每块显卡摊到 1.275 千瓦，PUE 取 1.3。右图可以左右拖动利用率。' }), [A, B] = split(s, 'two');
      const v = view(s, { into: A, h: 286, label: '成本构成', draw(w) { const P = parts(), t = sum(P), mx = Math.max(4, t * 1.02); return [['显卡和服务器折旧', P[0], 'ink'], ['网络、存储、机房折旧', P[1], 'ink2'], ['电费', P[2], 'zhu']].map(([n, x, k], i) => S.t(0, 18 + i * 66, n, 'b') + S.t(w, 18 + i * 66, '$' + num(x), 'end b') + S.r(0, 27 + i * 66, w, 24, 'f-card') + S.r(0, 27 + i * 66, Math.max(1.5, w * x / mx), 24, 'f-' + k)).join('') + S.t(0, 222, '合计', 'b') + S.t(w, 222, '$' + num(t), 'end b lg song') + S.r(0, 234, w, 24, 'f-card') + (() => { let x = 0; return P.map((p, i) => { const r = S.r(w * x / mx, 234, Math.max(0, w * p / mx), 24, 'f-' + ['ink', 'ink2', 'zhu'][i]); x += p; return r; }).join(''); })(); } });
      const v2 = view(s, { into: B, h: 286, label: '利用率与单价', draw(w, h) { const Y = Math.max(8, Math.ceil(sum(parts(1)) * 4)), a = ax = axes({ w, h, l: 44, x: [0, 1], y: [0, Y], xt: [0, .25, .5, .75, 1], yt: range(5, i => i * Y / 4), fx: x => x * 100 + '%', fy: y => '$' + num(y, Y % 4 ? 1 : 0), yl: '每个有用的小时', xl: '利用率' }), f = u => sum(parts(u)); return a.svg + S.p(S.path(range(120, i => .03 + .97 * i / 119).filter(u => f(u) <= Y).map(u => [a.X(u), a.Y(f(u))])), 's-qing f-none', 4) + S.l(a.X(st.u), a.Y(Math.min(Y, f(st.u))), a.X(st.u), h - a.b, 's-ink dash', 1.5) + S.knob(a.X(st.u), a.Y(Math.min(Y, f(st.u))), 'ink', 'u', '利用率', 12); }, drag: { u: x => set(ax.iX(x)), bg: x => set(ax.iX(x)) }, key(_, dx, dy) { set(st.u + (dx + dy) * .02); } });
      const N = nums(s, [['t', '每个有用的小时'], ['e', '其中电费占', 'er']]), up = () => { const P = parts(), t = sum(P); N({ t: '$' + num(t), e: num(P[2] / t * 100, 0) + '%' }); v.draw(); v2.draw(); s.say(st.u < .45 ? `有${num((1 - st.u) * 10, 0)}成时间闲着，每个有用的小时就贵到 ${num(sum(parts()) / sum(parts(1)), 1)} 倍。省电省不回来，只能让它忙起来。` : `电费只占 ${num(P[2] / t * 100, 0)}%，大头是机器一天天变旧。作个参照：DeepSeek 公开自家账本时，按每小时 2 美元估。`); }, set = u => { st.u = clamp(u, .05, 1); sl.set(st.u); up(); };
      const sl = slider(s, { label: '利用率', min: .05, max: 1, step: .01, value: .8, k: 'qing', fmt: x => num(x * 100, 0) + '%', on: x => { st.u = x; up(); } }); slider(s, { label: '每块显卡连带服务器', min: 10000, max: 60000, step: 1000, value: 30000, fmt: x => '$' + x.toLocaleString('en-US'), on: x => { st.p = x; up(); } }); slider(s, { label: '用几年', min: 2, max: 7, step: 1, value: 4, fmt: x => x + ' 年', on: x => { st.y = x; up(); } }); slider(s, { label: '电价', min: .03, max: .25, step: .01, value: .08, k: 'zhu', fmt: x => '每度 $' + num(x), on: x => { st.e = x; up(); } }); up();
    },
    sched(el) {
      const { stage, view, S, seg, btn, row, nums, player, num, range } = LLM, U = 16, st = { m: 'fifo' }, Z = [1, 1, 2, 2, 3, 4, 6, 8, 10, 12]; let J, R, T = 0;
      const sim = mode => { const free = Array(U).fill(0), q = J.map(j => ({ ...j })), out = []; let t = 0; const go = j => { const u = range(U).filter(i => free[i] <= t).slice(0, j.n); u.forEach(i => { free[i] = t + j.t; }); out.push({ ...j, s: t, e: t + j.t, u }); }; while (q.length) { let more = true; while (more && q.length) { more = false; const f = free.filter(x => x <= t).length; if (q[0].n <= f) { go(q.shift()); more = true; } else if (mode === 'fill') { const E = [...free].map(x => Math.max(x, t)).sort((a, b) => a - b), shadow = E[q[0].n - 1], extra = E.filter(x => x <= shadow).length - q[0].n, i = q.findIndex((j, k) => k && j.n <= f && (t + j.t <= shadow || j.n <= extra)); if (i > 0) { go(q.splice(i, 1)[0]); more = true; } } } t = Math.min(...free.filter(x => x > t)); } const end = Math.max(...out.map(o => o.e)); return { out, end, use: out.reduce((a, o) => a + o.n * o.t, 0) / U / end, wait: out.reduce((a, o) => a + o.s, 0) / out.length }; };
      const make = r => { for (let k = 0; k < 400; k++) { J = range(12, i => ({ id: i + 1, n: Z[Math.floor(r() * Z.length)], t: 1 + Math.floor(r() * 6) })); R = { fifo: sim('fifo'), fill: sim('fill') }; if (R.fill.use > R.fifo.use + .08 && R.fill.wait < R.fifo.wait - 1 && J.filter(j => j.n < 3).length > 3 && J.filter(j => j.n > 7).length > 2) break; } }; make(NN.rng(3));
      const s = stage(el, { wide: true, title: '十二个任务，抢十六台机器', hint: '每一横行是一台机器，每个色块是一个任务，数字是排队的先后。空着的地方，就是花了钱却闲着的机器。' });
      const v = view(s, { h: w => 16 * (w < 600 ? 17 : 19) + 34, label: '调度甘特图', draw(w, h) { const rh = w < 600 ? 17 : 19, P = R[st.m], W = Math.max(R.fifo.end, R.fill.end), X = t => t / W * w, now = T * P.end; let o = S.r(0, 0, X(P.end), U * rh, 'f-card'); for (const j of P.out) { if (j.s >= now) continue; const k = j.n >= 8 ? 'ink' : j.n >= 3 ? 'ink2' : 'qing', G = []; j.u.forEach(u => { const g = G.at(-1); g && g[1] === u - 1 ? g[1] = u : G.push([u, u]); }); const x = X(j.s), ww = X(Math.min(now, j.e)) - x; for (const [a, b] of G) o += S.r(x + .8, a * rh + .8, Math.max(0, ww - 1.6), (b - a + 1) * rh - 1.6, 'f-' + k, 'rx="2"') + (ww > 16 ? S.t(x + ww / 2, (a + b + 1) / 2 * rh + 5, j.id, 'mid sm b f-paper') : ''); } return o + S.l(X(now), 0, X(now), U * rh, 's-zhu', 2) + S.t(0, h - 8, '时间', 'sm b') + S.t(X(P.end), h - 8, `${P.end} 小时全部做完`, 'end sm b'); } });
      const N = nums(s, [['u', '机器利用率', 'da'], ['w', '平均要等'], ['e', '全部做完']]), pl = player(s, { n: 1, sec: 6, hold: 0, on: t => { T = t; v?.draw(); } }), up = () => { const P = R[st.m]; N({ u: num(P.use * 100, 0) + '%', w: num(P.wait, 1) + ' 小时', e: P.end + ' 小时' }); v.draw(); const d = R.fifo, f = R.fill; s.say(st.m === 'fifo' ? '老老实实按先后来。前面的大任务凑不齐机器，后面的小任务也只能陪着等。' : `小任务先插进空档，但不许耽误排第一的。利用率从 ${num(d.use * 100, 0)}% 到 ${num(f.use * 100, 0)}%，平均等待从 ${num(d.wait, 1)} 小时降到 ${num(f.wait, 1)} 小时。`); };
      seg(s, { label: '怎么排队', opts: [['fifo', '先来后到'], ['fill', '回填：见缝插针']], value: 'fifo', on: m => { st.m = m; up(); pl.reset(); pl.run(); } }); btn(row(s), '换一批任务', () => { make(Math.random); up(); pl.reset(); pl.run(); }); up();
    },
    straggler(el) {
      const { stage, split, canvas, view, S, slider, nums, loop, num, trim, range, col } = LLM, st = { k: 14, p: 1e-4 }; let slow = [], H = [], acc = 1, n = 0, ok = 0; const s = stage(el, { wide: true, title: '每一步，都要等所有人', hint: '示意：左边每个小点是一块显卡，红色是这一步卡了一下的，卡住的那一步要多花一半时间。右边是最近 40 步，每根柱子是一步的用时。' }), [A, B] = split(s, 'two');
      const step = () => { const K = 2 ** st.k; slow = []; for (let i = 0; i < K; i++) if (Math.random() < st.p) slow.push(i); n++; if (!slow.length) ok++; H.push(slow.length); if (H.length > 40) H.shift(); };
      const cv = canvas(s, { into: A, h: w => Math.max(2, Math.floor(Math.min(w, 420) / 128)) * 128 + 34, label: '全部显卡', draw(g, w) { const z = Math.max(2, Math.floor(Math.min(w, 420) / 128)), K = 2 ** st.k, c = st.k % 2 ? 2 ** ((st.k + 1) / 2) : 2 ** (st.k / 2), q = Math.floor(z * 128 / c), d = q > 3 ? 1 + Math.floor(q / 12) : q > 2 ? 1 : .6; g.fillStyle = col('qing'); g.globalAlpha = .55; for (let i = 0; i < K; i++) g.fillRect(i % c * q, Math.floor(i / c) * q, q - d, q - d); g.globalAlpha = 1; g.fillStyle = col('zhu'); const e = Math.max(q, 9); for (const i of slow) g.fillRect(i % c * q + q / 2 - e / 2, Math.floor(i / c) * q + q / 2 - e / 2, e, e); g.font = '650 15px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif'; g.fillStyle = col(slow.length ? 'zhu' : 'ink'); g.fillText(slow.length ? `这一步有 ${slow.length} 块卡住了，全体等它` : '这一步很顺', 0, z * 128 + 24); } });
      const v = view(s, { into: B, h: 286, label: '最近 40 步的用时', draw(w, h) { const b = w / 40, u = (h - 60) / 1.6; let o = S.l(0, h - 30 - u, w, h - 30 - u, 's-ink2 dash', 1.5) + S.t(0, h - 36 - u * 1.5, '谁都没卡时的用时，是虚线那么高', 'sm f-ink2'); H.forEach((c, i) => { const t = c ? 1.5 : 1; o += S.r(i * b + 1, h - 30 - u * t, b - 2, u * t, c ? 'f-zhu' : 'f-qing'); }); return o + S.l(0, h - 30, w, h - 30, 's-ink', 1.5) + S.t(0, h - 8, '最近 40 步', 'sm b') + S.t(w, h - 8, '现在', 'end sm b'); } });
      const N = nums(s, [['m', '顺利的步，实测'], ['f', '公式算的'], ['t', '平均每步多花', 'er']]), show = () => { const f = Math.exp(-st.p * 2 ** st.k); N({ m: num(ok / n * 100, 0) + '%', f: num(f * 100, 0) + '%', t: num((1 - f) * 50, 0) + '%' }); }, reset = () => { H = []; n = ok = 0; range(40, step); cv.draw(); v.draw(); show(); const K = 2 ** st.k, e = K * st.p; s.say(e < .1 ? `${K} 块显卡，平均 ${num(1 / e, 0)} 步才有一块卡住，几乎感觉不到。` : e < 1 ? `平均每步有 ${num(e, 1)} 块卡住，已经能感觉到拖累了。` : `平均每步有 ${num(e, 1)} 块卡住，几乎步步都要等人。单块显卡一点没变坏，变的只是人数。`); };
      slider(s, { label: '一共多少块', min: 3, max: 14, step: 1, value: 14, fmt: k => 2 ** k + ' 块', on: k => { st.k = k; reset(); } }); slider(s, { label: '每块每步卡住的机会', min: 1e-6, max: 1e-2, value: 1e-4, log: true, k: 'zhu', fmt: p => p >= 9.5e-4 ? num(p * 100, 1) + '%' : p >= 9.5e-5 ? '万分之 ' + trim(p * 1e4, 1) : '百万分之 ' + num(p * 1e6, 0), on: p => { st.p = p; reset(); } }); reset();
      const L = loop(s, dt => { acc += dt; if (acc > .42) { acc = 0; step(); cv.draw(); v.draw(); show(); } }); if (!LLM.calm) L.start();
    },
    check(el) {
      const { stage, view, S, btn, row, nums, range, num } = LLM, n = 5; let A, B, C, x, bad = null, tries = 0, caught = 0; const mul = (X, Y) => X.map(r => range(Y[0].length, j => r.reduce((a, v, k) => a + v * Y[k][j], 0))), mv = (X, y) => X.map(r => r.reduce((a, v, k) => a + v * y[k], 0)); const make = r => { [A, B] = range(2, () => range(n, () => range(n, () => Math.floor(r() * 4)))); C = mul(A, B); }; make(NN.rng(8)); x = [1, 0, 1, 1, 0];
      const s = stage(el, { wide: true, title: '不重算，也能查出错', hint: '示意：两张 5×5 的小表。点 C 里任意一格，悄悄把它改错；再抽一个 x，看左右两边还对不对得上。' }), wrong = () => C.map((r, i) => r.map((v, j) => bad && bad[0] === i && bad[1] === j ? v + 1 : v));
      const v = view(s, { h: w => w < 700 ? 430 : 300, label: '抽查矩阵乘法', draw(w) { const nar = w < 700, W = wrong(), Bx = mv(B, x), L = mv(A, Bx), R = mv(W, x), z = nar ? Math.min(34, (w - 34) / 10.2) : 40; let o = ''; const grid = (x0, y0, X, name, k, hit) => { o += S.t(x0, y0 - 9, name, 'b'); X.forEach((r, i) => r.forEach((v, j) => { const b = hit && bad && bad[0] === i && bad[1] === j; o += `<g ${hit ? S.hit(`c:${i}:${j}`, `C 的第 ${i + 1} 行第 ${j + 1} 列，${v}`) : ''}>` + S.r(x0 + j * z, y0 + i * z, z - 2, z - 2, b ? 'f-zhu' : k, 'rx="2"') + S.t(x0 + j * z + z / 2 - 1, y0 + i * z + z / 2 + 4, v, 'mid sm b ' + (b || /qing/.test(k) ? 'f-paper' : '')) + '</g>'; })); }, vec = (x0, y0, X, name, cmp) => { o += S.t(x0 + z / 2 - 1, y0 - 9, name, 'mid b'); X.forEach((v, i) => { const e = cmp && cmp[i] !== v; o += S.r(x0, y0 + i * z, z - 2, z - 2, e ? 'f-zhu' : cmp ? 'f-paper' : v ? 'f-qing' : 'f-card', 'rx="2"') + S.t(x0 + z / 2 - 1, y0 + i * z + z / 2 + 4, v, 'mid sm b ' + (e || (!cmp && v) ? 'f-paper' : '')); }); };
        if (nar) { const g = w - 10 * z; grid(0, 28, A, 'A', 'f-paper'); grid(5 * z + g, 28, B, 'B', 'f-paper'); const y2 = 28 + 5 * z + 40; grid(0, y2, W, 'C，点一格改错', 'f-paper', 1); const x1 = 5 * z + (w - 5 * z - 3 * z) / 4, d = (w - 5 * z - 3 * z) / 4; vec(x1, y2, x, 'x'); vec(x1 + z + d, y2, L, 'A(Bx)', R); vec(x1 + 2 * (z + d), y2, R, 'Cx', L); o += S.t(x1 + 2 * z + 1.5 * d - 1, y2 + 2.5 * z + 5, L.every((a, i) => a === R[i]) ? '=' : '≠', 'mid b ' + (L.every((a, i) => a === R[i]) ? '' : 'f-zhu')); }
        else { const g = Math.min(56, (w - 18 * z) / 6), y = 40; let X = (w - 18 * z - 6 * g) / 2; X = Math.max(0, X); grid(X, y, A, 'A', 'f-paper'); X += 5 * z + g; grid(X, y, B, 'B', 'f-paper'); X += 5 * z + g; grid(X, y, W, 'C，点一格改错', 'f-paper', 1); X += 5 * z + g * 1.4; vec(X, y, x, 'x'); X += z + g * 1.2; vec(X, y, L, 'A(Bx)', R); X += z + g; const eq = L.every((a, i) => a === R[i]); o += S.t(X - g / 2, y + 2.5 * z + 6, eq ? '=' : '≠', 'mid lg b ' + (eq ? '' : 'f-zhu')); vec(X, y, R, 'Cx', L); o += S.t(w / 2, y + 5 * z + 38, eq ? '两边一样' : '两边对不上，C 里一定有错', 'mid b ' + (eq ? '' : 'f-zhu')); }
        return o; }, hit: { c(i, j) { if (j == null) [i, j] = String(i).split(':'); i = +i; j = +j; bad = bad && bad[0] === i && bad[1] === j ? null : [i, j]; tries = caught = 0; up(); } } });
      const N = nums(s, [['t', '抽查了几次'], ['c', '抓到几次', 'er'], ['p', '全都漏掉的机会']]), eq = () => { const L = mv(A, mv(B, x)), R = mv(wrong(), x); return L.every((a, i) => a === R[i]); }, up = () => { N({ t: tries, c: caught, p: bad ? (tries ? tries > 13 ? '不到万分之一' : `1/${2 ** tries}` : '—') : '没有错' }); v.draw(); s.say(!bad ? 'C 是对的，不管抽到什么 x，两边都一样。点 C 里的一格，把它改错试试。' : !tries ? `C 的第 ${bad[0] + 1} 行第 ${bad[1] + 1} 列被悄悄加了 1。抽一个 x 查查看。` : eq() ? `这次没查出来：x 的第 ${bad[1] + 1} 个数恰好是 0，错的那一列没被用上。再抽一次。` : `查出来了，第 ${bad[0] + 1} 行对不上。只做了几次矩阵乘向量，没有重算整张表。`); };
      const pickx = () => { x = range(n, () => Math.random() < .5 ? 1 : 0); if (bad) { tries++; if (!eq()) caught++; } up(); }, r = row(s); btn(r, '抽一个 x', pickx, 'go'); btn(r, '连抽 10 次', () => { for (let i = 0; i < 10; i++) pickx(); }); btn(r, '换两张表', () => { make(Math.random); bad = null; tries = caught = 0; up(); }); up(); void num;
    }
  },
  code: { verify: `import numpy as np, time
np.seterr(all="ignore")
rng = np.random.default_rng(0)

n = 2000
A, B = rng.integers(-9, 10, (2, n, n)).astype(np.float64)
t = time.perf_counter()
C = A @ B
full = time.perf_counter() - t

bad = C.copy()
bad[123, 456] += 1                                 # 四百万个数里，悄悄改错一个

def check(A, B, C, rounds=10):                     # 只做矩阵乘向量
    for _ in range(rounds):
        x = rng.integers(0, 2, C.shape[1]).astype(np.float64)
        if (A @ (B @ x) != C @ x).any():
            return False
    return True

t = time.perf_counter()
good_ok, bad_ok = check(A, B, C), check(A, B, bad)
cheap = time.perf_counter() - t
print("正确的结果通过了吗:", good_ok)
print("改错的结果通过了吗:", bad_ok)
print(f"重算一遍 {n**3 * 2 / 1e9:.0f} 十亿次运算，抽查 10 次只要 {n**2 * 60 / 1e9:.2f} 十亿次")
print(f"实测：乘一遍 {full * 1e3:.0f} 毫秒，两轮抽查共 {cheap * 1e3:.0f} 毫秒")

K = 16384                                          # 顺便算算掉队的机会
for p in (1e-6, 1e-5, 1e-4):
    print(f"每块卡住的机会 {p:.0e}，被拖慢的步数占 {1 - (1 - p) ** K:.0%}")` }
});
