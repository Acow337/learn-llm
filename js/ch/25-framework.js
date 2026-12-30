LLM.chapter({
  id: 'framework', vol: 5, title: '给训练排兵布阵', topic: 'ZeRO、重算与并行方案', ask: '4050 亿参数，一万六千块显卡。拆法有上百种，怎么挑出最快、又刚好装得下的那一种？',
  html: String.raw`
<section class="part gut"><h2>先把显存账拆细</h2>
<p>第 17 章说，训练时每个参数要占 16 个字节。混合精度训练时，这 16 个字节具体是这样分的：</p>
<div class="scroll wide"><table><thead><tr><th>要存什么</th><th>什么时候用</th><th class="num">每个参数几字节</th></tr></thead><tbody>
<tr><td>16 位副本</td><td>前向和反向，时时要用</td><td class="num">2</td></tr>
<tr><td>16 位梯度</td><td>反向时一点点攒出来</td><td class="num">2</td></tr>
<tr><td>32 位主本</td><td rowspan="3">每一步的最后，更新时才用一次</td><td class="num">4</td></tr>
<tr><td>Adam 的惯性 m</td><td class="num">4</td></tr>
<tr><td>Adam 的尺子 v</td><td class="num">4</td></tr></tbody></table></div>
<p>再看数据并行：64 块显卡，每块都存着完整的一份。主本、m、v 这 12 个字节，64 份一模一样，每一步却只用一下。这太浪费了。</p></section>
<section class="part gut"><h2>不多寄一个字节，省下 12 个字节</h2>
<div class="note"><p>微软在 2019 年提出这个办法，取名 ZeRO。PyTorch 自带的实现叫 FSDP。</p></div>
<p>第 17 章的环形对账分两圈：第一圈边传边加，走完以后，每块卡手里恰好有<b>自己那一段</b>梯度的总和；第二圈才把各段总和散给大家。</p>
<p>那么，何不在两圈之间插一步？每块卡拿到自己那段的总梯度，当场就把这一段参数更新了。第二圈传的不再是梯度，而是<b>更新好的参数</b>。寄的数据一样多，可是每块卡只需要保管自己那一段的主本、m 和 v：</p>
<div class="eq">$$\underbrace{2+2+4+4+4}_{16}\;\longrightarrow\;\underbrace{2+2}_{\text{人手一份}}+\frac{4+4+4}{K}$$</div>
<p class="read">64 块显卡一起练，每个参数从 16 字节降到大约 4.2 字节，通信量一点没多。</p>
<p>这是第一级。第二级把梯度也拆开，第三级连 16 位副本也拆开：</p></section>
<figure data-viz="zero"></figure>
<section class="part gut"><h2>第三级的代价</h2>
<p>连副本都拆了，算某一层之前，就得先从大家手里把这一层的参数凑齐，算完立刻扔掉。前向凑一次，反向再凑一次，所以每步要寄的数据从 2 包变成 3 包。</p>
<p>好在搬运和计算可以同时进行。只要在算第 1 层的时候，就把第 2 层的参数搬进来，等待就藏起来了：</p>
<ul class="steps"><li><span>一层搬 t 秒，算 c 秒。老老实实先搬后算，L 层要：</span>$$L\,(t+c)$$</li>
<li><span>边算边搬下一层，每层只花两者中较长的那个：</span>$$t+(L-1)\max(t,c)+c$$</li></ul></section>
<figure data-viz="overlap"></figure>
<section class="part gut"><h2>更大的一头：中间结果</h2>
<p>反向传播要用到前向时每一层的中间结果，所以前向算完不能扔。这笔账常常比参数还吓人。按英伟达论文里的算法，一层大约要存 $34\,s\,d$ 个字节，s 是词元数，d 是向量的长度：</p>
<div class="eq">$$34\times\underbrace{8192}_{s}\times\underbrace{16384}_{d}\approx 4.6\ \text{GB},\qquad 4.6\ \text{GB}\times126\ \text{层}\approx 575\ \text{GB}$$</div>
<p class="read">这还只是一篇 8192 个词元的文章。</p>
<p>省的办法是<dfn>重算</dfn>：把 L 层分成 k 段，前向时只留每段开头的那一份，其余扔掉。反向走到某一段，再从段首重新算一遍这一段。显存里最多同时放着：</p>
<ul class="steps"><li><span>k 份段首，加上正在重算的那一段，L÷k 份：</span>$$\text{峰值}=k+\frac{L}{k}$$</li>
<li><span>对 k 求导，令它为 0：</span>$$1-\frac{L}{k^2}=0\;\Rightarrow\;k=\sqrt L$$</li>
<li><span>代回去：</span>$$\text{峰值}=2\sqrt L$$</li></ul>
<p class="read">100 层，原来要存 100 份，现在最多 20 份。</p>
<p>代价是多做一遍前向。前向和反向的计算量大约是 1 比 2，所以总量从 3 变成 4，多了三分之一。</p></section>
<figure data-viz="recompute"></figure>
<section class="part gut"><h2>挑着重算</h2>
<p>还可以更精明：有些中间结果占地大、重算便宜，有些正好相反。只重算前一种，叫<dfn>选择性重算</dfn>。英伟达在 GPT-3 上量过，这样能省下 70% 的中间结果，只多花 2.7% 的计算。</p></section>
<section class="part gut"><h2>四笔开销，合成一张表</h2>
<p>现在来排兵。K 块显卡，t 块一组切张量，p 组排成一条流水线，剩下的 $K\div(t\,p)$ 份做数据并行。每走一步，时间花在四个地方：</p>
<div class="scroll wide"><table><thead><tr><th>开销</th><th>怎么估</th><th>什么时候变大</th></tr></thead><tbody>
<tr><td>计算</td><td>$6NS\div(K\,P\,\eta)$，η 是算子本身的效率，取 60%</td><td>躲不掉，这是正事</td></tr>
<tr><td>张量并行对账</td><td>每层 4 次，第 24 章算过</td><td>t 超过 8，出了机箱</td></tr>
<tr><td>流水线空等</td><td>前两项之和 × $(p-1)\div(v\,b)$</td><td>流水线太长，一次过的文章太少</td></tr>
<tr><td>同步梯度</td><td>2 × 每块卡手里的参数量 × 4 字节 ÷ 网卡带宽</td><td>切得太粗，每块卡手里的参数太多</td></tr></tbody></table></div>
<p class="read">N 是参数量，S 是一步喂多少词元，P 是显卡的峰值算力，b 是每条流水线一步要过几篇文章，v 是交错数。</p>
<p>交错的意思是，不让一块卡负责连着的一大段，而是负责分散的 v 小段，文章在流水线里多转几圈，空等就缩短到 1/v。</p>
<p>四笔加起来就是一步的时间，再检查一下装不装得下。把所有拆法算一遍，画成一张图：</p></section>
<figure data-viz="plan"></figure>
<section class="part gut"><h2>和论文对一对</h2>
<p>这是一把粗糙的尺子：网卡按能跑到 40 GB/s 算，中间结果按 GPT 的结构估，拥堵、掉队、专家混合都没考虑。可它挑出来的方案，和 Llama 3 的论文一模一样：</p>
<div class="scroll wide"><table><thead><tr><th>4050 亿参数</th><th>它挑的</th><th>论文用的</th><th class="num">它估的利用率</th><th class="num">论文实测</th></tr></thead><tbody>
<tr><td>16384 块显卡</td><td>8 × 16 × 128</td><td>8 × 16 × 128</td><td class="num">39%</td><td class="num">41%</td></tr>
<tr><td>8192 块显卡</td><td>8 × 16 × 64</td><td>8 × 16 × 64</td><td class="num">45%</td><td class="num">43%</td></tr></tbody></table></div>
<p>一张信封背面的草稿，就能猜中几千万美元级别的决定。这正是做系统的人最看重的本事：先估，再试。</p></section>
<section class="part gut"><h2>用现成的，还是自己写</h2>
<div class="scroll wide"><table><thead><tr><th>框架</th><th>出自</th><th>擅长什么</th></tr></thead><tbody>
<tr><td>PyTorch FSDP、TorchTitan</td><td>Meta</td><td>PyTorch 自带，几十到几百块显卡最省心</td></tr>
<tr><td>DeepSpeed</td><td>微软</td><td>ZeRO 的老家，几行配置就能用</td></tr>
<tr><td>Megatron-LM</td><td>英伟达</td><td>张量、流水线、数据三种并行一起上，超大规模常用</td></tr>
<tr><td>JAX</td><td>谷歌</td><td>你说明每张表怎么切，编译器自动补上通信</td></tr></tbody></table></div>
<p>模型在百亿参数以内，先试 FSDP，往往就够了。单块显卡连一层都放不下，或者上了几千块显卡，再考虑把三种并行叠起来。</p></section>
<section class="part gut"><h2>代码</h2><p>上面那张图的核心，三十来行：</p><div class="wide" data-code="planner"></div></section>`,
  sum: ['ZeRO 不让每块显卡都存一模一样的账本，各管一段，用时再凑；第一级连通信都不会变多。', '重算用时间换空间：分成 √L 段，显存从 L 份降到 2√L 份，计算多三分之一。', '拆法是算出来的：计算、张量通信、流水线空等、梯度同步，四笔加起来最小，又装得下的，就是答案。'],
  quiz: { q: 'Llama 3 405B 的张量并行只切到 8 份，没有切到 16 份。最主要的原因是什么？', opts: ['8 份是数学上的上限', '一台机器只有 8 块显卡，再切就要走慢 9 倍的网络', '切得更细会让答案算错'], right: 1, why: '张量并行每一层都要对好几次账。在机箱里走 NVLink，单向每秒 450 GB；一出机箱就只剩每秒 50 GB，对账的时间会超过计算本身。' },
  viz: {
    zero(el) {
      const { stage, view, S, seg, slider, nums, tween, num, trim, range, cn } = LLM, C = [['16 位副本', 2, 3, 'lv'], ['16 位梯度', 2, 2, 'zhu'], ['32 位主本', 4, 1, 'lv'], ['惯性 m', 4, 1, 'ink'], ['尺子 v', 4, 1, 'ink2']], st = { z: 0, N: 7.5e9, k: 6 }, vis = C.map(() => 1); let tw;
      const s = stage(el, { title: '每块显卡里放着什么', hint: '示意：只画了 4 块显卡。实心的是真存着的，空框是交给别人保管的。右边的数字按你选的显卡数算。' });
      const v = view(s, { h: 352, label: '四块显卡的显存', draw(w) { const l = 84, g = w < 520 ? 10 : 26, cw = (w - l - 3 * g) / 4, u = 17, y0 = 34; let o = ''; range(4, i => { o += S.t(l + i * (cw + g) + cw / 2, 18, w < 520 ? '卡 ' + (i + 1) : '显卡 ' + (i + 1), 'mid sm b'); }); let y = y0; C.forEach(([t, b, , k], c) => { const h = b * u, q = h / 4; o += S.t(0, y + h / 2 + 5, t, 'sm b'); range(4, i => { const x = l + i * (cw + g); o += S.r(x, y + 1, cw, h - 2, 'f-none s-ink2', 'stroke-width="1" opacity=".5"'); range(4, j => { const a = j === i ? 1 : vis[c]; if (a > .02) o += S.r(x, y + 1 + j * (h - 2) / 4, cw, (h - 2) / 4 + .3, 'f-' + k, `opacity="${a.toFixed(2)}"`); }); }); void q; y += h + 7; }); return o + S.t(0, y + 14, '每一格从上到下分成 4 段，每块显卡各管一段', 'sm f-ink2'); } });
      const N = nums(s, [['m', '每块显卡要放', 'pa'], ['f', '80 GB 的卡装得下吗'], ['c', '每步寄几包']]), T = ['每块显卡都存着完整的五样东西。', '第一级：主本、m、v 各管一段。更新完，第二圈传的是新参数，所以通信一点没多。', '第二级：梯度也只留自己那一段的总和，别的段传出去就扔。', '第三级：连 16 位副本也拆开。算到哪一层，临时凑哪一层，用完就扔。'];
      const up = () => { const K = 2 ** st.k, m = C.reduce((a, [, b, z]) => a + (st.z >= z ? b / K : b), 0) * st.N / 1e9; N({ m: trim(m) + ' GB', f: m < 80 ? '装得下' : '装不下', c: st.z === 3 ? '3 包' : '2 包' }); s.say(T[st.z] + (st.z === 0 ? `${K} 块显卡上，就有 ${K} 份一模一样的账本。` : '') + (m > 80 && st.z < 3 ? '还是装不下，再往下拆一级试试。' : '')); };
      seg(s, { label: '拆到哪一级', opts: [[0, '不拆'], [1, '一级'], [2, '二级'], [3, '三级']], value: 0, on: z => { st.z = +z; const a = [...vis], b = C.map(c => st.z >= c[2] ? 0 : 1); tw?.stop(); tw = tween(600, u => { b.forEach((x, i) => { vis[i] = a[i] + (x - a[i]) * u; }); v.draw(); }); up(); } });
      slider(s, { label: '模型有多少参数', min: 1e9, max: 4.05e11, value: st.N, log: true, k: 'lv', fmt: x => cn(x), on: x => { st.N = x; up(); } }); slider(s, { label: '多少块显卡', min: 2, max: 10, step: 1, value: 6, fmt: k => 2 ** k + ' 块', on: k => { st.k = k; up(); } }); up(); void num;
    },
    overlap(el) {
      const { stage, view, S, seg, slider, nums, player, num, trim, range } = LLM, L = 6, st = { t: .8, p: 0 }; let T = 0; const plan = (p = st.p) => { const J = []; let fe = 0, ce = 0; for (let i = 0; i < L; i++) { const fs = p ? Math.max(fe, i ? J[i - 1].cs : 0) : ce; fe = fs + st.t; const cs = Math.max(ce, fe); ce = cs + 1; J.push({ fs, fe, cs, ce }); } return { J, end: ce }; };
      const s = stage(el, { wide: true, title: '算这一层，搬下一层', hint: '示意：6 层，算一层花 1 份时间。上面是凑参数，下面是计算。' });
      const v = view(s, { h: 206, label: '搬运与计算的时间线', draw(w, h) { const P = plan(), full = plan(0).end, l = w < 600 ? 0 : 92, X = t => l + t / full * (w - l), now = T * P.end, y1 = l ? 12 : 24, y2 = l ? 94 : 114, H = 48; let o = l ? S.t(0, y1 + 30, '凑参数', 'b') + S.t(0, y2 + 30, '计算', 'b') : S.t(0, 14, '凑参数', 'sm b') + S.t(0, y2 - 10, '计算', 'sm b'); o += S.r(l, y1, w - l, H, 'f-card') + S.r(l, y2, w - l, H, 'f-card'); P.J.forEach((j, i) => { for (const [a, b, y, k] of [[j.fs, j.fe, y1, 'f-lv'], [j.cs, j.ce, y2, 'f-qing']]) if (a < now) { const x = X(a), ww = X(Math.min(b, now)) - x; o += S.r(x + .5, y, Math.max(0, ww - 1), H, k, 'rx="2"') + (now >= b && X(b) - x > 16 ? S.t((x + X(b)) / 2, y + 30, i + 1, 'mid b f-paper') : ''); } }); return o + S.l(X(now), y1 - 6, X(now), y2 + H + 6, 's-ink', 2) + S.arrow(l, h - 24, w, h - 24, 'ink', 1.5) + S.t(l, h - 5, '时间', 'sm b') + (T > .98 ? S.t(X(P.end), h - 30, `${trim(P.end)} 份时间做完`, 'end sm b halo') : ''); } });
      const N = nums(s, [['t', '一共要几份时间'], ['u', '计算占的比例', 'da'], ['m', '同时放着几层参数', 'pa']]), pl = player(s, { n: 1, sec: 5, hold: 0, on: t => { T = t; v?.draw(); } }), up = () => { const P = plan(); N({ t: trim(P.end), u: num(L / P.end * 100, 0) + '%', m: st.p ? '2 层' : '1 层' }); v.draw(); s.say(!st.p ? '先搬后算，搬的时候乘法器全闲着。' : st.t <= 1 ? '除了开头那一次，搬运全藏在计算背后了。代价只是多放一层参数。' : '搬一层比算一层还久，提前搬也藏不住。只能换更快的网络，或者让每次计算更大。'); };
      seg(s, { label: '什么时候搬', opts: [[0, '算完再搬'], [1, '提前一层搬']], value: 0, on: x => { st.p = +x; up(); pl.reset(); pl.run(); } }); slider(s, { label: '凑一层参数要多久', min: .1, max: 2, step: .1, value: .8, k: 'lv', fmt: x => trim(x) + ' 份', on: x => { st.t = x; up(); pl.go(1); } }); up(); void range;
    },
    recompute(el) {
      const { stage, split, view, S, seg, nums, player, axes, num, trim, range, clamp } = LLM, st = { L: 16, k: 4 }; let T = 0, E, ax; const build = () => { const { L, k } = st, seg = range(k, j => [Math.round(j * L / k), Math.round((j + 1) * L / k)]), plain = k === L, ev = []; const keep = new Set(), tmp = new Set(); let t = 0; const push = (i, op, d) => { ev.push({ i, op, t0: t, t1: t += d, keep: new Set(keep), tmp: new Set(tmp), mem: keep.size + tmp.size + 1 }); }; for (const [a, b] of seg) for (let i = a; i < b; i++) { if (i === a) keep.add(i); push(i, 'f', 1); } for (let j = k - 1; j >= 0; j--) { const [a, b] = seg[j]; if (!plain) for (let i = a; i < b; i++) { if (i > a) tmp.add(i); push(i, 'r', 1); } for (let i = b - 1; i >= a; i--) { push(i, 'b', 2); tmp.delete(i); keep.delete(i); } } E = { ev, end: t, peak: Math.max(...ev.map(e => e.mem)), extra: plain ? 0 : 1 / 3 }; };
      build(); const s = stage(el, { wide: true, title: '只留段首，用时再算', hint: '每个方块是一层的中间结果：蓝色是临时重算出来的，另一种实心块是一直留着的段首，红框是正在反向的那一层。右图可以拖动，改分成几段。' }), [A, B] = split(s, 'two w');
      const v = view(s, { into: A, h: 318, label: '重算的过程与显存', draw(w, h) { const { L } = st, z = w / L, now = T * E.end, e = E.ev.find(x => now < x.t1) || E.ev.at(-1), done = T >= 1; let o = ''; range(L, i => { const x = i * z, k = !done && e.keep.has(i) ? 'f-ink' : !done && e.tmp.has(i) ? 'f-qing' : 'f-card'; o += S.r(x + Math.min(2, z * .1), 6, z - Math.min(4, z * .2), 54, k, 'rx="2"'); }); if (!done) o += S.r(e.i * z + 1, 2, z - 2, 62, 'f-none ' + (e.op === 'b' ? 's-zhu' : 's-ink'), 'rx="3" stroke-width="3"'); o += S.t(0, 86, done ? '反向走完，全部扔掉' : { f: `前向，第 ${e.i + 1} 层`, r: `重算第 ${e.i + 1} 层`, b: `反向，第 ${e.i + 1} 层` }[e.op], 'b' + (e.op === 'b' && !done ? ' f-zhu' : '')) + S.t(w, 86, done ? '' : `现在放着 ${e.mem} 份`, 'end b');
        const y0 = h - 30, H = 150, X = t => t / E.end * w, Y = m => y0 - m / (L + 1) * H; let d = ''; for (const x of E.ev) { if (x.t0 > now) break; d += `L${X(x.t0).toFixed(1)} ${Y(x.mem).toFixed(1)}L${X(Math.min(now, x.t1)).toFixed(1)} ${Y(x.mem).toFixed(1)}`; } o += S.l(0, y0, w, y0, 's-ink', 1.5) + S.l(0, Y(L + 1), w, Y(L + 1), 's-ink2 dash', 1.5) + S.t(w, Y(L + 1) - 7, `全部存下来，${L + 1} 份`, 'end sm f-ink2 halo') + (d ? S.p(`M0 ${y0}` + d + `L${X(Math.min(now, E.end)).toFixed(1)} ${y0}Z`, 'f-qing', 0, 'opacity=".3"') + S.p('M' + d.slice(1), 's-qing f-none', 2.5) : '') + S.t(0, h - 8, '时间', 'sm b') + S.t(0, Y(L + 1) - 7, '显存里放着几份', 'sm b halo'); return o; } });
      const v2 = view(s, { into: B, h: 318, label: '段数与峰值', draw(w, h) { const { L, k } = st, a = ax = axes({ w, h, l: 40, x: [1, L], y: [0, L + 4], xt: [1, Math.sqrt(L), L / 2, L], yt: [0, 2 * Math.sqrt(L), L], yl: '峰值，几份', xl: '分成几段 k' }), f = x => x + L / x; return a.svg + S.p(S.path(range(80, i => 1 + (L - 1) * i / 79).map(x => [a.X(x), a.Y(Math.min(L + 4, f(x)))])), 's-qing f-none', 4) + S.l(a.X(Math.sqrt(L)), a.Y(f(Math.sqrt(L))), a.X(Math.sqrt(L)), h - a.b, 's-ink dash', 1.5) + S.knob(a.X(k), a.Y(Math.min(L + 4, f(k))), 'ink', 'k', '分成几段', 12); }, drag: { k: x => set(ax.iX(x)), bg: x => set(ax.iX(x)) }, key(_, dx, dy) { set(st.k + dx + dy); } });
      const set = x => { const k = clamp(Math.round(x), 1, st.L); if (k === st.k) return; st.k = k; build(); up(); pl.go(1); }, N = nums(s, [['p', '峰值，几份', 'da'], ['s', '比全部存下来'], ['c', '计算多花', 'er']]), pl = player(s, { n: 1, sec: 9, hold: 0, on: t => { T = t; v?.draw(); } });
      const up = () => { const { L, k } = st, r = Math.sqrt(L); N({ p: E.peak, s: k === L ? '一样多' : '省 ' + num((1 - E.peak / (L + 1)) * 100, 0) + '%', c: E.extra ? '33%' : '0' }); v.draw(); v2.draw(); s.say(k === L ? '每层都是段首，全都留着，不用重算，也没有省。' : k === 1 ? '只留第一份。反向时要把整条路重算一遍，临时又全堆了起来，几乎没省。' : k === r ? `分成 √${L} = ${r} 段，正好是谷底。` : k < r ? '段数太少，每段太长，重算时临时堆得多。' : '段数太多，留着的段首就占了一大片。'); };
      seg(s, { label: '一共几层', opts: [[16, '16 层'], [36, '36 层'], [64, '64 层']], value: 16, on: x => { st.L = +x; st.k = Math.sqrt(st.L); build(); up(); pl.reset(); pl.run(); } }); up(); void trim;
    },
    plan(el) {
      const { stage, split, view, S, seg, btn, row, nums, heat, tone, themeFns, off, num, trim, clamp } = LLM, P = 989e12, eta = .6, NV = 450e9, NET = 40e9, s0 = 8192, X = [1, 2, 4, 8, 16, 32, 64], J = { a: ['405B，16384 块', 4.05e11, 126, 16384, 16384, 2048], b: ['405B，8192 块', 4.05e11, 126, 16384, 8192, 2048], c: ['70B，512 块', 7e10, 80, 8192, 512, 512], d: ['8B，64 块', 8e9, 32, 4096, 64, 64] }, st = { j: 'a', t: 8, p: 16, zero: 1, re: 0 };
      const cost = (t, p) => { const [, n, L, d, K, seqs] = J[st.j], S0 = seqs * s0, D = K / (t * p), b = S0 / (s0 * D), re = st.re; if (b < 1 || D < 1 || p > L) return null; const v = clamp(Math.floor(L / p), 1, 4), F = 6 * n * S0 / K / (P * eta) * (re ? 4 / 3 : 1), tp = 8 * (t - 1) / t * s0 * d * 2 / (t <= 8 ? NV : NET) * (L / p) * b, bub = (F + tp) * (p - 1) / (v * b), dp = D > 1 ? 8 * (D - 1) / D * (n / (t * p)) / NET : 0, T = F + tp + bub + dp, w = st.zero ? 2 * n / (t * p) + 14 * n / (t * p * D) : 16 * n / (t * p), a = (re ? 2 : 34) * s0 * d / t * (L / p) * Math.min(b, p) + (re ? 34 * s0 * d / t : 0); return { D, b, F, tp, bub, dp, T, mfu: 6 * n * S0 / K / P / T, w: w / 1e9, a: a / 1e9, mem: (w + a) / 1e9 }; };
      const s = stage(el, { wide: true, title: '把每一种拆法都算一遍', hint: '点一格看细账。格子里是有效算力利用率，越蓝越好；画叉的是显存超过 80 GB，装不下；空白是份数不够分。' }), [A, B] = split(s, 'two');
      const v = view(s, { into: A, h: w => Math.min(62, (w - 46) / 7) * .84 * 7 + 62, label: '并行方案热力图', draw(w) { const l = 46, z = Math.min(76, (w - l) / 7), hz = Math.min(62, (w - l) / 7) * .84, t0 = 44; let o = S.t(l, 14, '每组几块切张量 t', 'sm b') + S.t(0, 36, '几段 p', 'sm b'); X.forEach((t, i) => { o += S.t(l + (i + .5) * z, 36, t, 'mid sm' + (t === st.t ? ' b' : ' f-ink2')); }); X.forEach((p, r) => { o += S.t(l - 14, t0 + (r + .5) * hz + 5, p, 'end sm' + (p === st.p ? ' b' : ' f-ink2')); X.forEach((t, i) => { const c = cost(t, p), x = l + i * z, y = t0 + r * hz, on = t === st.t && p === st.p; if (!c) { o += S.r(x + 1, y + 1, z - 2, hz - 2, 'f-none s-rule', 'rx="2"'); return; } const ok = c.mem <= 80, q = clamp((c.mfu - .02) / .5, 0, 1); o += `<g ${S.hit(`c:${t}:${p}`, `t=${t}，p=${p}，${ok ? '利用率 ' + num(c.mfu * 100, 0) + '%' : '装不下'}`)}>` + (ok ? `<rect x="${x + 1}" y="${y + 1}" width="${z - 2}" height="${hz - 2}" rx="2" ${heat(q)}/>` + S.t(x + z / 2, y + hz / 2 + 5, num(c.mfu * 100, 0) + '%', 'mid sm b', tone(q)) : S.r(x + 1, y + 1, z - 2, hz - 2, 'f-card', 'rx="2"') + S.l(x + z * .36, y + hz * .3, x + z * .64, y + hz * .7, 's-zhu', 2) + S.l(x + z * .64, y + hz * .3, x + z * .36, y + hz * .7, 's-zhu', 2)) + '</g>'; if (on) o += S.r(x + 1, y + 1, z - 2, hz - 2, 'f-none s-ink', 'rx="2" stroke-width="3.5" style="pointer-events:none"'); }); }); return o; }, hit: { c(t, p) { if (p == null) [t, p] = String(t).split(':'); st.t = +t; st.p = +p; up(); } } });
      const redraw = () => v.draw(); themeFns.add(redraw); off(() => themeFns.delete(redraw));
      const v2 = view(s, { into: B, h: 348, label: '这种拆法的细账', draw(w) { const c = cost(st.t, st.p); if (!c) return S.t(0, 30, '这种拆法分不出来', 'b'); const I = [['计算', c.F, 'qing'], ['张量并行对账', c.tp, 'ink'], ['流水线空等', c.bub, 'zhu'], ['同步梯度', c.dp, 'ink2']], bar = (y, t, x, r, k, u) => S.t(0, y, t, 'b') + S.t(w, y, u, 'end b') + S.r(0, y + 8, w, 16, 'f-card') + S.r(0, y + 8, Math.max(1.5, w * clamp(r, 0, 1)), 16, 'f-' + k); let o = I.map(([t, x, k], i) => bar(16 + i * 54, t, x, x / c.T, k, trim(x) + ' 秒')).join(''); const y = 252, W = Math.max(100, c.mem * 1.08), q = x => x / W * w; o += S.t(0, y, '显存', 'b') + S.t(w, y, trim(c.mem) + ' GB', 'end b' + (c.mem > 80 ? ' f-zhu' : '')) + S.r(0, y + 8, w, 22, 'f-card') + S.r(0, y + 8, q(c.w), 22, 'f-lv') + S.r(q(c.w), y + 8, q(c.a), 22, 'f-qing') + S.l(q(80), y + 2, q(80), y + 36, 's-ink', 2.5) + S.t(clamp(q(80), 24, w - 24), y + 54, '80 GB', 'mid sm b') + S.r(0, y + 72, 12, 12, 'f-lv') + S.t(18, y + 83, '参数和账本', 'sm') + S.r(108, y + 72, 12, 12, 'f-qing') + S.t(126, y + 83, '中间结果', 'sm'); return o; } });
      const N = nums(s, [['u', '有效算力利用率', 'da'], ['t', '一步要多久'], ['d', '拆法 t × p × 份数']]), best = () => { let m = null; for (const t of X) for (const p of X) { const c = cost(t, p); if (c && c.mem <= 80 && (!m || c.mfu > m.mfu)) m = { ...c, t, p }; } return m; };
      const up = () => { const c = cost(st.t, st.p), b = best(); v.draw(); v2.draw(); if (!c) { N({ u: '—', t: '—', d: `${st.t} × ${st.p}` }); s.say('这种拆法分不出来，换一格。'); return; } const ok = c.mem <= 80; N({ u: num(c.mfu * 100, 0) + '%', t: trim(c.T) + ' 秒', d: `${st.t} × ${st.p} × ${c.D}` }); const big = [['张量并行对账', c.tp], ['流水线空等', c.bub], ['同步梯度', c.dp]].sort((x, y) => y[1] - x[1])[0]; s.say(!ok ? `要 ${trim(c.mem)} GB，装不下。${c.a > c.w ? '大头是中间结果，可以切得更细，或者打开重算。' : '大头是参数和账本，' + (st.zero ? '再切细一点。' : '打开 ZeRO 试试。')}` : b && st.t === b.t && st.p === b.p ? `这是所有装得下的拆法里最快的。白花的时间里，最多的是${big[0]}。` : st.t > 8 ? '一组超过 8 块，出了机箱。对账走网卡，时间比计算还长。' : `装得下，但不是最快。最快的是 ${b.t} × ${b.p}，利用率 ${num(b.mfu * 100, 0)}%。`); };
      seg(s, { label: '模型和显卡', opts: Object.entries(J).map(([k, x]) => [k, x[0]]), value: 'a', on: k => { st.j = k; const b = best(); if (b) { st.t = b.t; st.p = b.p; } up(); } }); seg(s, { label: 'ZeRO 第一级', opts: [[1, '开'], [0, '关']], value: 1, on: x => { st.zero = +x; up(); } }); seg(s, { label: '全部重算', opts: [[0, '不'], [1, '要']], value: 0, on: x => { st.re = +x; up(); } }); btn(row(s), '自动找最快的', () => { const b = best(); if (b) { st.t = b.t; st.p = b.p; } up(); }, 'go'); up();
    }
  },
  code: { planner: `from itertools import product

P, eta, NV, NET = 989e12, 0.6, 450e9, 40e9         # 峰值算力、算子效率、NVLink、网卡
N, L, d, s = 405e9, 126, 16384, 8192               # 参数、层数、向量长度、每篇文章的词元数
SEQ = 2048                                         # 每一步喂 2048 篇

def plan(K, t, p):                                 # t 块切张量，p 段流水线
    D = K // (t * p)                               # 剩下的做数据并行
    b = SEQ / max(D, 1)                            # 每条流水线一步要过几篇
    if D < 1 or b < 1 or p > L:
        return None
    v = min(4, L // p)                             # 交错数
    calc = 6 * N * SEQ * s / K / (P * eta)
    link = NV if t <= 8 else NET                   # 超过 8 块就出了机箱
    tensor = 4 * 2 * (t - 1) / t * s * d * 2 / link * L / p * b
    bubble = (calc + tensor) * (p - 1) / (v * b)
    sync = 2 * (D - 1) / D * N / (t * p) * 4 / NET
    step = calc + tensor + bubble + sync
    state = (2 + 14 / D) * N / (t * p)             # 参数和账本，开了 ZeRO 第一级
    acts = 34 * s * d / t * L / p * min(b, p)      # 中间结果
    mfu = 6 * N * SEQ * s / K / P / step
    return mfu, step, (state + acts) / 1e9, D

for K in (8192, 16384):
    ok = []
    for t, p in product([1, 2, 4, 8, 16, 32, 64], repeat=2):
        r = plan(K, t, p)
        if r and r[2] <= 80:                       # 装得下才算数
            ok.append((r, t, p))
    ok.sort(reverse=True)
    print(f"{K} 块显卡，装得下的前三名")
    for (mfu, step, mem, D), t, p in ok[:3]:
        print(f"  {t:2d} x {p:2d} x {D:3d}  利用率 {mfu:.1%}  一步 {step:5.2f} 秒  显存 {mem:.0f} GB")` }
});
