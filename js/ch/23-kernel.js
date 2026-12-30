LLM.chapter({
  id: 'kernel', vol: 5, title: '从一行代码到一片芯片', topic: '算子、切块、融合与 FlashAttention', ask: '写下 C = A @ B，按下回车。从这一行字，到二十七万个乘法器动起来，中间发生了什么？',
  html: String.raw`
<section class="part gut"><h2>处理器写单子，显卡干活</h2>
<p>你的 Python 程序跑在处理器上。每遇到一个运算，处理器只写一张单子：用哪段程序，数据在哪里。单子塞进队列，它就立刻去看下一行，不等结果。显卡从队列里一张一张取来做。</p>
<p>在显卡上跑的那段小程序，叫<dfn>核函数</dfn>（kernel）。矩阵乘法、相加、softmax 这样的一个个运算，叫<dfn>算子</dfn>。</p>
<p>这种<dfn>异步</dfn>的安排很聪明。只要单子写得比活干得快，写单子的时间就完全藏在显卡干活的背后。但有两种情况会露馅：</p>
<ul><li><b>活太碎。</b>PyTorch 一秒大约能写 28 万张单子，平均一张 3.6 微秒。如果一张单子只够显卡忙 1 微秒，它就总在等下一张。</li>
<li><b>老是偷看。</b>代码里写一句 <code>print(loss)</code>，处理器就得停下来，等显卡把前面所有的活做完，才能看到那个数。</li></ul></section>
<figure data-viz="queue"></figure>
<section class="part gut"><h2>给显卡计时，要先喊停</h2>
<p>异步还有一个常见的坑。如果直接在一行代码前后看表，量到的只是写单子的时间，活也许还没开始干。所以计时之前要先调用 <code>torch.cuda.synchronize()</code>，等显卡把手上的活做完。</p></section>
<section class="part gut"><h2>三十二个人，听同一个口令</h2>
<p>核函数的写法很特别：你只写<b>一个人</b>该做什么，然后让几百万人同时执行它。每个人都知道自己的编号，按编号去领自己那一份。</p>
<p>每 32 个人编成一队，全队在同一拍做同一个动作。许多队再合成一块，分到同一个计算单元里，共用一小片高速缓存。</p>
<p>大家听同一个口令，就怕走岔路。代码里写了“大于 0 就这样，否则那样”，全队就要把两条路各走一遍，轮到别人那条路时，自己站着等：</p></section>
<figure data-viz="warp"></figure>
<section class="part gut"><h2>矩阵乘法，关键在怎么切</h2>
<p>计算单元旁边的缓存极快，可是极小。大表放不下，只能一块一块地搬进来。怎么切，搬得最少？</p>
<ul class="steps"><li><span>两张 n×n 的表相乘，要做 n³ 次乘加。最笨的走法，每次都去显存取两个数，一共要搬：</span>$$2n^3$$</li>
<li><span>改成把表切成 t×t 的小方块。A、B、C 各搬一块进来，共 3t² 个数，在缓存里做完 t³ 次乘加。平均每次乘加只要搬：</span>$$\frac{3t^2}{t^3}=\frac{3}{t}$$</li>
<li><span>块越大越省。但三块都得放进能装 M 个数的缓存：</span>$$3t^2\le M\;\Rightarrow\;t\le\sqrt{M/3}$$</li>
<li><span>把最大的 t 代回去，总共要搬：</span>$$n^3\cdot\frac{3}{\sqrt{M/3}}=\frac{3\sqrt3\,n^3}{\sqrt M}$$</li></ul>
<p class="read">缓存扩大到 4 倍，搬运减半。</p>
<p>1981 年，洪加威和孔祥重证明：只要还是做这 n³ 次乘法，不管怎么安排先后，搬运次数都不可能比 $n^3/\sqrt M$ 这个量级更少。切块已经是最好的走法。</p></section>
<figure data-viz="tiles"></figure>
<section class="part gut"><h2>几步并成一步</h2>
<p>神经网络里还有大量“逐个元素”的小运算：乘个系数，加个偏置，过一下激活函数。框架默认一次做一个算子：从显存读进来，算一下，写回去；下一个算子再读进来……算的时间几乎为零，全花在来回的路上。</p>
<p><dfn>算子融合</dfn>就是把它们合成一个核函数：数据读进来一次，连做几步，再写回去。</p></section>
<figure data-viz="fusion"></figure>
<section class="part gut"><h2>编译器在忙什么</h2>
<p>k 个小算子串在一起，原来要走 2k 趟，融合以后只要 2 趟。<code>torch.compile</code> 这类编译器，主要就在做这件事：先看清整张计算图，把能合的合起来，顺便也省掉一大半写单子的时间。</p></section>
<section class="part gut"><h2>FlashAttention：一边搬，一边算</h2>
<p>最漂亮的例子是注意力。T 个词元两两打分，是一张 T×T 的表。T 等于 8192 时，一个头就有 6700 万个分数，按 16 位存要 134 MB，128 个头就是 17 GB。可是这张表只是中间结果，用完就扔。</p>
<p>能不能不存它？难点在 softmax：要除以一整行的总和，不看完整行，怎么知道总和是多少？而且为了不让 $e^s$ 溢出，还要先减去整行的最大值。</p>
<p>办法是只记三个小账本，一块一块地更新。设已经看过的分数里，最大值是 $m$：</p>
<ul class="steps"><li><span>账本一，按当前最大值算出的总和：</span>$$\ell=\sum_j e^{\,s_j-m}$$</li>
<li><span>账本二，同样按当前最大值，加权攒起来的输出：</span>$$\da{o}=\sum_j e^{\,s_j-m}\,\da{v_j}$$</li>
<li><span>新来一块，最大值从 m 变成 m′。旧账不用重算，因为指数可以拆开：</span>$$e^{\,s_j-m'}=e^{\,s_j-m}\cdot e^{\,m-m'}$$</li>
<li><span>所以旧账整体打个折，再加上新来的，就好了：</span>$$\ell\leftarrow e^{\,m-m'}\ell+\sum_{\text{新}}e^{\,s_j-m'},\qquad \da{o}\leftarrow e^{\,m-m'}\da{o}+\sum_{\text{新}}e^{\,s_j-m'}\da{v_j}$$</li></ul>
<p class="read">全部看完以后，o 除以 ℓ 就是答案。这不是近似，一点误差都没有。</p></section>
<figure data-viz="flash"></figure>
<section class="part gut"><h2>多算一点，少搬九成</h2>
<p>论文里在 A100 上的一组实测，GPT-2 模型，1024 个词元：</p>
<div class="scroll wide"><table><thead><tr><th></th><th class="num">普通写法</th><th class="num">FlashAttention</th></tr></thead><tbody>
<tr><td>运算次数</td><td class="num">666 亿</td><td class="num">752 亿</td></tr>
<tr><td>读写显存</td><td class="num">40.3 GB</td><td class="num">4.4 GB</td></tr>
<tr><td>用时</td><td class="num">41.7 毫秒</td><td class="num">7.3 毫秒</td></tr></tbody></table></div>
<p>运算多了 13%，搬运少了 89%，时间却快到 5.7 倍。如果只盯着运算次数，你会得出完全相反的结论。这就是第 22 章那句话的分量：先看搬了多少。</p></section>
<section class="part gut"><h2>显示 100%，不等于在干活</h2>
<p>很多人用 <code>nvidia-smi</code> 看显卡忙不忙。它的“利用率”，官方定义是：过去一小段时间里，有多大比例的时间<b>至少有一个核函数在运行</b>。至于这个核函数用了 132 个计算单元里的几个，它不管。</p></section>
<figure data-viz="busy"></figure>
<section class="part gut"><h2>该看哪几个数</h2>
<p>要看得更细，就得看计算单元、张量核心和显存各自忙了多久，英伟达的 DCGM 工具可以给出。最后的考核标准，是第 16 章的<dfn>有效算力利用率</dfn>（MFU）：模型真正需要的运算量，除以这段时间里显卡本来能做的运算量。</p>
<h3>从上到下有几层</h3>
<div class="scroll wide"><table><thead><tr><th>层</th><th>例子</th><th>负责什么</th></tr></thead><tbody>
<tr><td>框架</td><td>PyTorch、JAX</td><td>用 Python 描述计算，自动求梯度</td></tr>
<tr><td>编译器</td><td>torch.compile、XLA</td><td>看清整张计算图，合并算子，安排内存</td></tr>
<tr><td>算子库</td><td>cuBLAS、cuDNN、FlashAttention</td><td>把最常用的运算写到极致</td></tr>
<tr><td>写算子的语言</td><td>CUDA、Triton</td><td>自己动手，决定每一块数据怎么走</td></tr>
<tr><td>驱动和芯片</td><td>各家自带</td><td>排队，分显存，喊口令</td></tr></tbody></table></div>
<p>多数人停在上面两层就够了。只有当某个运算吃掉了大半时间，库里又没有现成的，才值得往下走。先量，再改：没有测量的优化，多半在优化不要紧的地方。</p></section>
<section class="part gut"><h2>代码</h2><p>十几行就能验证：分块算的注意力，和一次算完的分毫不差。</p><div class="wide" data-code="online"></div></section>`,
  sum: ['处理器写单子，显卡异步干活。单子太碎、老是偷看结果，都会让显卡空等。', '切块让每个搬进来的数多用几次，融合让中间结果不再往返显存，算出来的答案不变。', 'nvidia-smi 的 100% 只说明有活在跑。真正的考核是有效算力利用率。'],
  quiz: { q: '把 5 个逐元素的小算子融合成一个，加减乘除一次没少，为什么能快将近 5 倍？', opts: ['显卡自动提高了频率', '中间结果不再往返显存，10 趟搬运变成 2 趟', '融合以后改用了更低的精度'], right: 1, why: '这类运算的计算强度极低，时间几乎都花在搬数据上。原来每个算子都要读一趟、写一趟，融合后只在开头读一次，结尾写一次。' },
  viz: {
    queue(el) {
      const { stage, view, S, slider, seg, nums, player, num, clamp } = LLM, st = { g: 8, peek: 0, m: 0 }, c = 3.6, n = 12; let T = 0;
      const plan = () => { const k = st.m ? 3 : 1, J = []; let cpu = 0, gpu = 0, busy = 0; for (let i = 0; i < n; i += k) { const g = st.g * k, a = cpu; cpu += c; const b = Math.max(gpu, cpu + 1); gpu = b + g; busy += g; const p = { id: i / k + 1, a, c: cpu, b, e: gpu }; if (st.peek) { p.w = cpu; cpu = gpu + 2; } J.push(p); } return { J, end: gpu, busy: busy / gpu }; };
      const s = stage(el, { wide: true, title: '谁在等谁', hint: '上面一行是处理器写单子，每张 3.6 微秒；下面一行是显卡干活。空白就是有人闲着。' });
      const v = view(s, { h: 212, label: '处理器与显卡的时间线', draw(w, h) { const P = plan(), l = w < 600 ? 0 : 76, X = t => l + t / P.end * (w - l), now = T * P.end, y1 = l ? 14 : 24, y2 = l ? 96 : 114, H = 50; let o = l ? S.t(0, y1 + 31, '处理器', 'b') + S.t(0, y2 + 31, '显卡', 'b') : S.t(0, 14, '处理器', 'sm b') + S.t(0, y2 - 10, '显卡', 'sm b'); o += S.r(l, y1, w - l, H, 'f-card') + S.r(l, y2, w - l, H, 'f-card');
        for (const j of P.J) { const box = (a, b, y, k, t, extra = '') => { if (a >= now) return ''; const x = X(a), ww = X(Math.min(b, now)) - x; return S.r(x + .5, y, ww - 1, H, k, `rx="2" ${extra}`) + (X(b) - X(a) > 17 && now >= b ? S.t((X(a) + X(b)) / 2, y + 31, t, `mid sm b ${/f-none/.test(k) ? 'f-zhu' : 'f-paper'}`) : ''); }; o += box(j.a, j.c, y1, 'f-ink', j.id) + box(j.b, j.e, y2, 'f-qing', j.id); if (j.w != null) o += box(j.w, j.e + 2, y1 + 4, 'f-none s-zhu', X(j.e) - X(j.w) > 34 ? '等' : '', 'stroke-width="2" stroke-dasharray="4 3" height2=""').replace(`height="${H}"`, `height="${H - 8}"`); }
        return o + S.l(X(now), y1 - 6, X(now), y2 + H + 6, 's-ink', 2) + S.arrow(l, h - 28, w, h - 28, 'ink', 1.5) + S.t(l, h - 8, '时间', 'sm b') + S.t(w, h - 8, num(P.end, 0) + ' 微秒', 'end sm b'); } });
      const N = nums(s, [['b', '显卡忙碌的比例'], ['t', '12 步总用时']]), pl = player(s, { n: 1, sec: 4.5, hold: 0, on: t => { T = t; v?.draw(); } }), up = go => { const P = plan(); N({ b: num(P.busy * 100, 0) + '%', t: num(P.end, 0) + ' 微秒' }); if (go) pl.go(1); v.draw(); s.say(st.peek ? '每做一步就偷看一次结果，处理器只能干等，写好的单子没法提前排队。红框里的时间全浪费了。' : st.g * (st.m ? 3 : 1) >= c ? '单子写得比活干得快，显卡一张接一张，几乎没有空白。写单子的时间被藏起来了。' : `每张单子只够显卡忙 ${num(st.g * (st.m ? 3 : 1), 1)} 微秒，写一张却要 3.6 微秒。显卡在等处理器${st.m ? '' : '，试试把几步并成一张单子'}。`); };
      slider(s, { label: '每一步要显卡忙多久', min: .5, max: 40, value: 8, log: true, k: 'qing', fmt: x => num(x, 1) + ' 微秒', on: x => { st.g = x; up(1); } }); seg(s, { label: '代码里有没有偷看', opts: [[0, '不看'], [1, '每步都 print']], value: 0, on: x => { st.peek = x; up(); pl.reset(); pl.run(); } }); seg(s, { label: '怎么写单子', opts: [[0, '一步一张'], [1, '三步并一张']], value: 0, on: x => { st.m = x; up(); pl.reset(); pl.run(); } }); up(); void clamp;
    },
    warp(el) {
      const { stage, view, S, slider, nums, player, num, range } = LLM, st = { k: 11 }, P = range(32, i => (i * 13 + 5) % 32); let T = 0;
      const L = () => [['领自己的数', () => 1], ['大于 0 吗', () => 1], ...(st.k < 32 ? range(3, i => ['是，第 ' + (i + 1) + ' 步', r => r >= st.k]) : []), ...(st.k ? range(3, i => ['否，第 ' + (i + 1) + ' 步', r => r < st.k]) : []), ['写回结果', () => 1]];
      const s = stage(el, { title: '走岔路的代价', hint: '示意：每一竖列是一个人，每一横行是一拍。蓝格是在干活，空框是站着等别人。' });
      const v = view(s, { h: w => (w < 560 ? 34 : 40) * 9 + 6, label: '一队 32 人的执行过程', draw(w) { const rh = w < 560 ? 34 : 40, l = w < 560 ? 84 : 116, z = (w - l) / 32, A = L(), now = Math.ceil(T - .02); let o = ''; A.forEach(([t, f], r) => { const on = r < now; o += S.t(0, r * rh + 24, t, `${w < 560 ? 'sm' : ''} ${on ? 'b' : 'f-ink2'}`); if (on) range(32, i => { const a = f(P[i]); o += S.r(l + i * z + .8, r * rh + 6, z - 1.6, rh - 10, a ? 'f-qing' : 'f-none s-ink2', a ? 'rx="1.5"' : 'rx="1.5" stroke-width="1" opacity=".6"'); }); else o += S.r(l, r * rh + 6, w - l, rh - 10, 'f-card', 'rx="2"'); }); return o; } });
      const N = nums(s, [['b', '一共几拍'], ['e', '没有白等的比例']]), pl = player(s, { n: 9, sec: .55, hold: .1, on: t => { T = t; v?.draw(); } }), up = () => { const A = L(), a = A.reduce((x, [, f]) => x + range(32).filter(i => f(i)).length, 0); N({ b: A.length, e: num(a / 32 / A.length * 100, 0) + '%' }); pl.n = A.length; s.say(st.k === 0 || st.k === 32 ? '全队走同一条路，谁也不用等，6 拍就完。' : `${32 - st.k} 个人走“是”，${st.k} 个人走“否”。两条路都要走一遍，一共 9 拍。哪怕只有一个人走岔，全队也得陪着。`); };
      slider(s, { label: '有几个人走“否”', min: 0, max: 32, step: 1, value: 11, fmt: x => x + ' 个', on: x => { st.k = x; up(); pl.go(pl.n); v.draw(); } }); up();
    },
    tiles(el) {
      const { stage, split, canvas, view, S, seg, nums, loop, axes, col, clamp, range, trim } = LLM, n = 24, Q = n * n, TS = [1, 2, 3, 4, 6, 8, 12, 24], st = { t: 4, M: 32 }, memo = {};
      const walk = function* (t) { for (let I = 0; I < n; I += t) for (let J = 0; J < n; J += t) for (let K = 0; K < n; K += t) for (let i = I; i < I + t; i++) for (let j = J; j < J + t; j++) for (let k = K; k < K + t; k++) yield [i * n + k, Q + k * n + j, 2 * Q + i * n + j]; };
      const touch = (L, x, M) => { if (L.has(x)) { L.delete(x); L.set(x, 1); return false; } L.set(x, 1); if (L.size > M) L.delete(L.keys().next().value); return true; }, cost = (t, M) => memo[t + ',' + M] ??= (() => { const L = new Map(); let c = 0; for (const a of walk(t)) for (const x of a) if (touch(L, x, M)) c++; return c; })();
      const s = stage(el, { wide: true, title: '切多大的块最省', hint: '左边是模拟：两张 24×24 的表相乘，填了颜色的是此刻放在缓存里的数，红色是刚从显存搬来的。右边是每种块长一共要搬多少次，点柱子可以换。' }), [A, B] = split(s, 'two w');
      let L, it, done, moved, hot; const init = () => { L = new Map(); it = walk(st.t); done = moved = 0; hot = new Float32Array(3 * Q); };
      const cv = canvas(s, { into: A, h: w => Math.floor((w - 56) / 72) * 24 + 58, label: '三张表的缓存状态', draw(g, w) { const z = Math.floor((w - 56) / 72), f = '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif', gap = Math.min(60, (w - z * 72) / 2); ['A', 'B', 'C = A×B'].forEach((t, m) => { const x0 = m * (z * 24 + gap); g.globalAlpha = 1; g.font = '650 15px ' + f; g.textAlign = 'left'; g.fillStyle = col('ink'); g.fillText(t, x0, 15); g.fillStyle = col('paper'); g.fillRect(x0, 26, z * 24, z * 24); for (let i = 0; i < Q; i++) { const id = m * Q + i, x = x0 + i % n * z, y = 26 + Math.floor(i / n) * z; if (L.has(id)) { g.globalAlpha = 1; g.fillStyle = col(m === 1 ? 'lv' : m === 2 ? 'ink' : 'qing'); g.fillRect(x, y, z - .6, z - .6); } if (hot[id] > .03) { g.globalAlpha = hot[id]; g.fillStyle = col('zhu'); g.fillRect(x, y, z - .6, z - .6); } } if (st.t < 24) { g.globalAlpha = .3; g.strokeStyle = col('ink'); g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= n; k += st.t) { g.moveTo(x0 + k * z, 26); g.lineTo(x0 + k * z, 26 + z * 24); g.moveTo(x0, 26 + k * z); g.lineTo(x0 + z * 24, 26 + k * z); } g.stroke(); } }); g.globalAlpha = 1; g.font = '15px ' + f; g.fillStyle = col('ink'); g.fillText(`做了 ${done} 次乘加，搬了 ${moved} 次`, 0, 26 + z * 24 + 26); } });
      const v = view(s, { into: B, h: 268, label: '块长与搬运次数', draw(w, h) { const a = axes({ w, h, l: 44, b: 40, r: 4, x: [0, 8], y: [0, 30000], yt: [0, 1e4, 2e4, 3e4], fy: x => x ? x / 1e4 + ' 万' : '0', yl: '一共要搬多少次', xl: '' }), bw = (w - 48) / 8; let o = a.svg; TS.forEach((t, i) => { const m = cost(t, st.M), x = a.X(i), on = t === st.t; o += `<g ${S.hit('t:' + t, `块长 ${t}，搬 ${m} 次`)}>` + S.r(x, a.t, bw, h - a.t, 'f-none', 'style="pointer-events:all"') + S.r(x + bw * .14, a.Y(m), bw * .72, h - 40 - a.Y(m), on ? 'f-ink' : 'f-ink2', on ? '' : 'opacity=".5"') + S.t(x + bw / 2, h - 20, t, 'mid sm ' + (on ? 'b' : 'f-ink2')) + '</g>'; }); return o + S.t(w, h - 1, '块的边长 t', 'end sm b'); }, hit: { t(t) { st.t = +t; init(); up(); lp.start(); } } });
      const lp = loop(s, dt => { let c = Math.ceil(dt * 2000); const fade = Math.exp(-dt * 16); for (let i = 0; i < 3 * Q; i++) hot[i] *= fade; while (c--) { const x = it.next(); if (x.done) { cv.draw(); hot.fill(0); return false; } done++; for (const y of x.value) if (touch(L, y, st.M)) { moved++; hot[y] = 1; } } cv.draw(); });
      const N = nums(s, [['m', '一共搬了几次'], ['p', '每次乘加平均搬几个数'], ['b', '√(M/3)']]), up = () => { const m = cost(st.t, st.M), best = TS.reduce((a, t) => cost(t, st.M) < cost(a, st.M) ? t : a); N({ m, p: trim(m / n ** 3), b: trim(Math.sqrt(st.M / 3)) }); v.draw(); s.say(st.t === best ? `边长 ${st.t} 的块最省：正在反复用的数刚好放得进缓存，每个都用了好几遍。它比 √(M/3) 稍大一点，因为三块不必同时整块待在缓存里。` : st.t < best ? '块太小，搬进来的数用不了几次就换走了。' : '块太大，缓存装不下，刚搬来的数还没再用上就被挤掉。'); };
      seg(s, { label: '缓存能放几个数 M', opts: [32, 64, 128, 256].map(x => [x, String(x)]), value: 32, on: x => { st.M = x; init(); up(); lp.start(); } }); init(); up(); if (LLM.calm) cv.now(); else s.onshow = () => lp.start(); void clamp; void range;
    },
    fusion(el) {
      const { stage, view, S, slider, nums, player, num, range, clamp, ease } = LLM, st = { k: 4 }; let T = 0; const s = stage(el, { wide: true, title: '渡船过河', hint: '示意：左岸是显存，右岸是芯片，船上装着 1 GB 数据。每做一个运算，货的颜色就浓一层。' });
      const lane = (w, y, fused) => { const k = st.k, trips = fused ? 2 : 2 * k, t = Math.min(T, trips), i = Math.min(trips - 1, Math.floor(t)), f = t >= trips ? 1 : t - i, u = ease(clamp(f * 1.15, 0, 1)), right = i % 2 === 0, bank = Math.min(110, w * .2), x0 = bank + 26, x1 = w - bank - 26, x = right ? x0 + (x1 - x0) * u : x1 + (x0 - x1) * u, ops = fused ? (t >= 1 ? k : 0) : Math.min(k, Math.floor((t + 1 - 1e-6) / 2) + (t >= trips ? 0 : 0)), now = fused ? (t > 1 ? k : 0) : Math.floor((i + 1) / 2); let o = S.r(bank, y + 62, w - bank * 2, 34, 'f-qing', 'opacity=".2"'); void ops;
        for (let r = 0; r < 2; r++) for (let xx = bank + 8 + r * 20; xx < w - bank - 34; xx += 46) o += S.p(`M${xx} ${y + 72 + r * 13}q8 -5 16 0q8 5 16 0`, 's-qing f-none', 1, 'opacity=".5"'); o += S.p(`M0 ${y + 52}H${bank - 8}Q${bank + 2} ${y + 56} ${bank} ${y + 96}H0Z`, 'f-card', 0) + S.p(`M${w} ${y + 52}H${w - bank + 8}Q${w - bank - 2} ${y + 56} ${w - bank} ${y + 96}H${w}Z`, 'f-card', 0) + S.t(8, y + 80, '显存', 'b') + S.t(w - 8, y + 80, '芯片', 'end b');
        o += S.t(0, y + 14, fused ? '融合成一个' : '一次一个算子', 'b') + S.t(w, y + 14, t >= trips ? `到了，共 ${trips} 趟` : `第 ${i + 1} 趟`, t >= trips ? 'end b f-qing' : 'end f-ink2'); const c = 15; range(k, j => { o += S.c(w - bank + 14 + j % 6 * c, y + 40 - Math.floor(j / 6) * c, 5, j < now ? 'f-qing' : 'f-none s-ink2', 'stroke-width="1.5"'); });
        const mix = `style="fill:color-mix(in oklab,var(--qing) ${(now / k * 100).toFixed(0)}%,var(--paper))"`; o += S.r(x - 13, y + 38, 26, 22, 's-ink', `rx="2" stroke-width="1.5" ${mix}`) + S.p(`M${x - 28} ${y + 58}Q${x} ${y + 63} ${x + 28} ${y + 58}Q${x + 20} ${y + 73} ${x} ${y + 73}Q${x - 20} ${y + 73} ${x - 28} ${y + 58}Z`, 'f-ink', 0); return o; };
      const v = view(s, { h: 236, label: '两种做法各要几趟', draw: w => lane(w, 4, false) + lane(w, 128, true) }), N = nums(s, [['a', '一次一个算子'], ['b', '融合以后'], ['r', '快了']]), pl = player(s, { n: 8, sec: .85, hold: .05, on: t => { T = t; v?.draw(); } }), up = () => { const t = 1e9 / 3.35e12 * 1e3; N({ a: num(2 * st.k * t, 1) + ' 毫秒', b: num(2 * t, 1) + ' 毫秒', r: st.k + ' 倍' }); s.say(`从显存搬 1 GB 要 0.3 毫秒。${st.k} 个算子分开做，来回 ${2 * st.k} 趟；合在一起，只有开头一趟和结尾一趟。`); };
      slider(s, { label: '串着几个小算子', min: 1, max: 8, step: 1, value: 4, fmt: x => x + ' 个', on: x => { st.k = x; pl.n = 2 * x; up(); pl.go(2 * x); } }); up();
    },
    flash(el) {
      const { stage, view, S, player, nums, num, clamp, ease, range } = LLM, W = [...'⏎白日依山尽，黄河入海流。欲穷千'], B = 4, n = W.length; let D = null, T = 0; const s = stage(el, { wide: true, title: '旧账打折，再加新账', hint: '真实数据：本站小模型第一层第一个头，“千”字给前面每个字打的分。每次只看 4 个字，看完就扔。上面的柱子是 e 的（分数减当前最大值）次方，下面是攒出来的输出。' });
      const load = m => { m.forward([0, ...POEMS.encode(W.slice(1).join(''))]); const c = m.lc[0], R = m.cfg.T, i = n - 1, sc = Array.from(c.s.subarray(i * R, i * R + n)), V = range(n, j => Array.from(c.v.subarray(j * 64, j * 64 + 16))), F = [{ m: -Infinity, l: 0, o: new Float64Array(16) }]; for (let b = 0; b < n; b += B) { const p = F.at(-1), x = sc.slice(b, b + B), mm = Math.max(p.m, ...x), k = Math.exp(p.m - mm), o = p.o.map(z => z * k); let l = p.l * k; x.forEach((z, j) => { const e = Math.exp(z - mm); l += e; for (let q = 0; q < 16; q++) o[q] += e * V[b + j][q]; }); F.push({ m: mm, l, o, k, top: Math.max(...x) }); } const M = Math.max(...sc), w = sc.map(z => Math.exp(z - M)), t = w.reduce((a, b) => a + b), full = range(16, q => w.reduce((a, z, j) => a + z * V[j][q], 0) / t); D = { sc, F, full, mx: Math.max(...full.map(Math.abs), ...F.slice(1).flatMap(f => Array.from(f.o, z => Math.abs(z / f.l)))) }; };
      const v = view(s, { h: w => w < 640 ? 400 : 400, label: '逐块计算注意力', draw(w, h) { if (!D) return S.t(12, 40, '正在取模型……', 'b'); const i = Math.min(3, Math.floor(T)), f = T >= 4 ? 1 : T - i, a = D.F[i], b = D.F[i + 1], u = ease(clamp(f / .4, 0, 1)), g = ease(clamp((f - .4) / .5, 0, 1)), M = i || f > 0 ? (a.m === -Infinity ? b.m : a.m + (b.m - a.m) * u) : null, z = w / n, y0 = 150; let o = '';
        const bx = i * B * z; if (T < 4 && T > 0) o += S.r(bx + 1, 0, z * B - 2, z > 33 ? 214 : 222, 'f-paper s-ink', 'rx="4" stroke-width="2"'); range(n, j => { const bl = Math.floor(j / B), old = bl < i || T >= 4, cur = bl === i && T < 4 && T > 0, H = old || cur ? Math.exp(D.sc[j] - M) * 118 * (cur ? g : 1) : 0, x = j * z; o += S.r(x + z * .17, y0 - H, z * .66, H, old ? 'f-ink2' : 'f-qing', old ? 'opacity=".55"' : '') + S.t(x + z / 2, y0 + 28, W[j], 'mid song', `style="font-size:${Math.min(22, z * .8).toFixed(1)}px" opacity="${old && !cur ? .55 : 1}"`) + (z > 33 || cur ? S.t(x + z / 2, y0 + (z > 33 ? 52 : j % 2 ? 64 : 48), num(D.sc[j], 1), 'mid sm ' + (cur ? 'b' : 'f-ink2')) : ''); }); o += S.l(0, y0, w, y0, 's-ink', 1.5);
        const y = 312, q = w / 16, k = 54 / D.mx, cur = T <= 0 ? null : range(16, j => { const A = i ? a.o[j] / a.l : 0, C = b.o[j] / b.l; return A + (C - A) * g; }); o += S.t(0, 240, '攒出来的输出（前 16 个数），空框是一次算完的答案', 'b', w < 460 ? 'style="font-size:13px"' : '') + S.l(0, y, w, y, 's-ink', 1); range(16, j => { const t = D.full[j] * k; if (cur) { const c = cur[j] * k; o += S.r(j * q + q * .2, c > 0 ? y - c : y, q * .6, Math.abs(c), 'f-qing'); } o += S.r(j * q + q * .2, t > 0 ? y - t : y, q * .6, Math.abs(t), 'f-none s-ink', 'stroke-width="2"'); }); void h; return o; } });
      const N = nums(s, [['m', '账本一：最大值 m'], ['l', '账本二：总和 ℓ'], ['e', '离正确答案还差', 'er']]), show = () => { if (!D) return; const k = Math.min(4, Math.floor(T + .15)), f = D.F[k]; N(k ? { m: num(f.m, 2), l: num(f.l, 2), e: k === 4 ? '0' : num(Math.max(...D.full.map((x, j) => Math.abs(x - f.o[j] / f.l))), 2) } : { m: '—', l: '0', e: '—' }); };
      const pl = player(s, { n: 4, sec: 2.2, hold: 1.4, auto: false, on: t => { T = t; v?.draw(); N && show(); }, cap: k => { if (!D) return '正在取模型……'; if (!k) return '三个账本都是空的。'; const p = D.F[k - 1], f = D.F[k], t = `第 ${k} 块，四个字里最高 ${num(f.top, 2)} 分。`; return k === 1 ? t + '这就是目前的最大值，先记下来。' : f.m > p.m ? `${t}比原来的 ${num(p.m, 2)} 高，所以旧账全部乘 $e^{${num(p.m, 2).replace('−', '-')}-${num(f.m, 2)}}=${num(f.k, 2)}$，再加上新来的。` + (k === 4 ? '到此全部看完，和一次算完的结果一模一样。' : '') : `${t}没有超过 ${num(p.m, 2)}，旧账不动，直接加上新来的。`; } });
      LLM.mini().then(m => { load(m); show(); v.now(); pl.go(0); if (!LLM.calm) { if (s.vis) pl.run(); else s.onshow = pl.run; } else pl.go(4); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    busy(el) {
      const { stage, view, S, seg, loop, num, range, clamp } = LLM, P = { one: ['小算子空转', 1, null, 0, .01, '只有左上角一个计算单元在干活，另外 131 个闲着。nvidia-smi 照样显示 100%。'], wait: ['等数据', .35, .95, .62, .5, '读数据太慢，显卡干一阵，歇一阵。这种情况 nvidia-smi 倒是看得出来。'], chat: ['陪一个人聊天', 1, .92, .012, .95, '计算单元看上去都在忙，其实是在等显存把参数送来。张量核心几乎没动。'], train: ['大批量训练', 1, .97, .66, .55, '张量核心大半时间在做乘法，这才是钱花对了地方。'] }, st = { k: 'one' }, R = NN.rng(5); let H = [], on = [], acc = 0;
      const s = stage(el, { wide: true, title: '同样是 100%', hint: '示意：每个大格是 H100 的一个计算单元，共 132 个，里面 4 个小格是张量核心。亮了才是真的在算。右边是最近一段时间的平均。' });
      const tick = () => { const [, run, sm, tc, bw] = P[st.k], r = R() < run, A = range(132, i => { const a = r && (sm == null ? i === 0 : R() < sm); return [a, a ? range(4, () => R() < tc / (sm || 1)) : [0, 0, 0, 0]]; }); on = A; H.push([r ? 1 : 0, A.filter(x => x[0]).length / 132, A.reduce((q, x) => q + x[1].filter(Boolean).length, 0) / 528, r ? bw * (.94 + R() * .12) : 0]); if (H.length > 60) H.shift(); }, fill = () => { H = []; range(60, tick); }; fill();
      const v = view(s, { h: w => w < 700 ? Math.ceil(132 / 12) * ((w + 4) / 12) + 250 : 330, label: '计算单元与四个指标', draw(w) { const nar = w < 700, c = nar ? 12 : 17, z = nar ? (w + 4) / 12 : Math.min(40, (w * .56) / 17), k = z - 5, gx = nar ? 0 : c * z + 44, gy = nar ? 11 * z + 22 : 0, ww = w - gx; let o = ''; on.forEach(([a, t], i) => { const x = i % c * z, y = Math.floor(i / c) * z; o += S.r(x, y, k, k, a ? 'f-ink2' : 'f-card', a ? 'opacity=".45" rx="2"' : 'rx="2"'); if (a) t.forEach((b, j) => { if (b) o += S.r(x + 2 + j % 2 * (k - 3) / 2, y + 2 + (j >> 1) * (k - 3) / 2, (k - 5) / 2, (k - 5) / 2, 'f-qing'); }); }); const m = range(4, j => H.reduce((q, x) => q + x[j], 0) / H.length); ['nvidia-smi 的利用率', '计算单元活跃', '张量核心活跃', '显存忙碌'].forEach((t, j) => { const y = gy + j * 56, p = clamp(m[j], 0, 1); o += S.t(gx, y + 16, t, 'b') + S.t(w, y + 16, num(p * 100, p < .0995 ? 1 : 0) + '%', 'end b') + S.r(gx, y + 25, ww, 14, 'f-card') + S.r(gx, y + 25, Math.max(1.5, ww * p), 14, j === 2 ? 'f-qing' : 'f-ink'); }); return o; } });
      seg(s, { label: '显卡在跑什么', opts: Object.entries(P).map(([k, x]) => [k, x[0]]), value: 'one', on: k => { st.k = k; fill(); v.draw(); s.say(P[k][5]); } }); s.say(P.one[5]); const L = loop(s, dt => { acc += dt; if (acc > .16) { acc = 0; tick(); v.draw(); } }); if (!LLM.calm) L.start();
    }
  },
  code: { online: `import numpy as np
np.seterr(all="ignore")
rng = np.random.default_rng(0)

T, d, B = 1024, 64, 128                                # 1024 个词元，每次只看 128 个
q, K, V = rng.normal(size=d) / 2, rng.normal(size=(T, d)), rng.normal(size=(T, d))

s = K @ q                                              # 普通写法：先算出全部分数
w = np.exp(s - s.max())
full = w @ V / w.sum()

m, l, o = -np.inf, 0.0, np.zeros(d)                    # 三个小账本：最大值、总和、输出
for b in range(0, T, B):                               # 一块一块来，用完就扔
    sb = K[b:b + B] @ q
    new = max(m, sb.max())                             # 最大值可能变大
    w = np.exp(sb - new)
    l = l * np.exp(m - new) + w.sum()                  # 旧账打折，加上新来的
    o = o * np.exp(m - new) + w @ V[b:b + B]
    m = new

print("和普通写法最大相差", np.abs(o / l - full).max())
print(f"同一时刻要放的分数：普通写法 {T} 个，分块写法 {B} 个")` }
});
