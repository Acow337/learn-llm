LLM.chapter({
  id: 'reasoning', vol: 4, title: '让它先想，再回答', topic: '思维链与可验证的奖励', ask: '同一个模型，允许它打草稿以后，为什么一下子聪明了许多？',
  html: String.raw`
<section class="part gut"><h2>每个词元，只有固定的脑力</h2>
<p>回想第 12 章的流程：不管问题多难，写出一个词元，就是从塔底走到塔顶一趟，计算量完全一样。问“1＋1”和问“38×47”，留给答案第一个字的思考时间是相同的。</p>
<p>简单的问题没关系，难题就不够用了。解决办法朴素得惊人：<b>别急着写答案，先把中间步骤写出来。</b>写下的每个字都是一次额外的计算，而且会留在纸带上，后面的字可以回头看。纸带既是输出，也是草稿纸。</p></section>
<figure data-viz="scratch"></figure>
<section class="part gut"><h2>思维链</h2>
<p>这种一步步写出推理过程的做法叫<dfn>思维链</dfn>（chain of thought）。2022 年人们发现，只要在提示里演示几道带步骤的例题，甚至只加一句“让我们一步一步地想”，大模型的数学成绩就会大涨。能力本来就在，只是没给它施展的地方。</p>
<p>可步骤一多，新的麻烦来了：每一步都有出错的可能。第 16 章算过，每步 95% 正确，连走 20 步，全对的机会只剩 36%。怎么办？<b>学会检查。</b></p></section>
<figure data-viz="check"></figure>
<section class="part gut"><h2>检查为什么这么管用</h2>
<p>设每步做对的概率是 $p$；做错了，有 $c$ 的机会当场发现，擦掉重来。那么这一步最终正确的概率是：</p>
<ul class="steps"><li><span>一次就对，或者错了、发现了、再来一遍：</span>$$q=p+(1-p)\,c\cdot q$$</li><li><span>解出 q：</span>$$q=\frac{p}{1-(1-p)\,c}$$</li><li><span>代入 $p=0.95,\ c=0.8$：</span>$$q=\frac{0.95}{1-0.05\times0.8}=0.990\qquad 0.95^{20}=0.36\;\to\;0.990^{20}=0.81$$</li></ul>
<p class="read">能发现八成的错误，20 步全对的机会就从 36% 涨到 81%。</p>
<p>所以会自我怀疑、会回头验算的模型，才走得了长路。可是这种本事怎么教？没有多少人会把“我刚才算错了，重来”写进教材。</p></section>
<section class="part gut"><h2>让答案自己当裁判</h2>
<p>数学题有标准答案，代码可以跑测试。这类题目不需要奖励模型，对就是对，错就是错，没有空子好钻。于是可以这样练：</p>
<ol><li>拿一道题，让模型独立写出许多份解答，过程随它怎么写。</li><li>只看最后的答案：对的记 1 分，错的记 0 分。</li><li>用第 23 章的策略梯度：高于平均分的那几份，整份的概率往上推；低于平均的往下压。</li></ol>
<p>DeepSeek 使用的版本叫 <dfn>GRPO</dfn>。它拿同一道题的一组解答互相比较，平均分就是现成的参照：</p>
<div class="eq">$$\er{A_i}=\frac{r_i-\operatorname{mean}(r)}{\operatorname{std}(r)},\qquad \er{\nabla J}\approx\frac1G\sum_{i=1}^{G}\er{A_i}\,\nabla\ln\pi_\theta(y_i)$$</div>
<p class="read">一组 G 份解答，每份的优势等于“比这一组平均好多少”，再按标准差缩放。全对或全错的题，优势都是 0，学不到东西，所以题目难度要刚刚好。</p>
<p>注意，从头到尾没有人告诉它该怎么思考。看看会发生什么：</p></section>
<figure data-viz="grpo"></figure>
<section class="part gut"><h2>思考是自己长出来的</h2>
<p>在这个小模拟里，模型一开始习惯直接报答案。偶尔有几次写了步骤，恰好更容易对，于是写步骤的概率被推高；再后来，写完还检查一遍的做法胜出。<b>没人教它检查，是检查带来的分数教会了它。</b></p>
<p>可要是把底座换成“几乎不会检查”的那种，它多半会停在半路。强化学习只能放大模型偶尔做对的事，从没出现过的行为，再高的奖励也轮不到。这就是为什么底座要足够强。</p>
<p>2025 年初公开的 DeepSeek-R1-Zero 就是在真实的大模型上做了这件事。只用“答案对不对”和“格式对不对”两种奖励，在美国数学邀请赛（AIME 2024）题目上的正确率从 15.6% 升到 77.9%，回答的平均长度从五百多个词元涨到九千多。训练日志里甚至冒出了“等等，让我重新算一遍”这样的话。</p>
<h3>实际的做法更杂一些</h3>
<ul><li>纯靠强化学习练出来的思考过程常常夹杂多种语言，不好读。所以正式版会先用少量写得清楚的示范打底，再做强化学习，最后再混合一般问答微调。一步一步怎么做，第 25 章和第 26 章会拆开来真练一遍。</li><li>大模型练出来的思考过程，可以拿去给小模型当教材，叫<dfn>蒸馏</dfn>。小模型照着学，比自己从零摸索便宜得多，第 27 章细讲。</li><li>写在纸面上的推理，不一定就是模型真正做决定的原因。它有参考价值，但不能当成绝对可靠的内心独白。</li></ul></section>
<section class="part gut"><h2>又多了一个旋钮</h2>
<p>以前想让模型更强，只能在训练时多花计算。现在多了一条路：<b>回答的时候多想一会儿</b>。难题多给些思考长度，简单的问题立刻作答。代价是更慢、更贵，而且同样有报酬递减。</p>
<p>这种能力也不局限于数学。凡是能自动检验结果的事，写代码、查资料、操作软件，都可以用同样的办法练。难的反倒是那些没有标准答案的事，比如写一篇好文章。</p></section>
<section class="part gut"><h2>代码</h2><p>把上面那个小模拟写成程序。四种解题习惯，正确率和长度是设定的，其余全由策略梯度自己摸索：</p><div class="wide" data-code="grpo"></div></section>`,
  sum: ['每个词元的计算量是固定的。把中间步骤写出来，等于给难题更多的计算和一张草稿纸。', '步骤越长越容易出错，学会检查和重来，才能把长推理做对。', '答案可以自动判对错时，让模型自己写很多份，推高做对的，思考的习惯就会自己长出来。'],
  quiz: { q: '用 GRPO 训练时，某道题的 16 份解答全都做对了。这道题能让模型学到什么？', opts: ['学到很多，因为全对', '什么也学不到，优势都是 0', '会让模型变差'], right: 1, why: '优势等于得分减去组内平均。全对时每份都等于平均，推力为零。全错也一样。有对有错的题才有信息，所以选题的难度很讲究。' },
  viz: {
    scratch(el) {
      const { stage, view, S, html, player, clamp, ease, nums, num, range } = LLM, st = { a: 38, b: 47 }; let P = [], T = 0; const s = stage(el, { wide: true, title: '草稿把一道难题拆成几道简单题', hint: '拖动进度，看每个数是从哪几个数算出来的。每一步只需要一次心算，难度和“3×4”差不多。' });
      const build = () => { const { a, b } = st, a1 = Math.floor(a / 10), a0 = a % 10, b1 = Math.floor(b / 10), b0 = b % 10; const L = [{ t: `${a} × ${b}`, from: [] }, { t: `${a1 * 10} × ${b1 * 10} = ${a1 * b1 * 100}`, from: [0] }, { t: `${a1 * 10} × ${b0} = ${a1 * b0 * 10}`, from: [0] }, { t: `${a0} × ${b1 * 10} = ${a0 * b1 * 10}`, from: [0] }, { t: `${a0} × ${b0} = ${a0 * b0}`, from: [0] }, { t: `${a1 * b1 * 100} ＋ ${a1 * b0 * 10} = ${a1 * b1 * 100 + a1 * b0 * 10}`, from: [1, 2] }, { t: `${a0 * b1 * 10} ＋ ${a0 * b0} = ${a0 * b1 * 10 + a0 * b0}`, from: [3, 4] }, { t: `${a1 * b1 * 100 + a1 * b0 * 10} ＋ ${a0 * b1 * 10 + a0 * b0} = ${a * b}`, from: [5, 6] }]; P = L; }; build();
      const v = view(s, { h: w => w < 640 ? 440 : 340, label: '草稿的依赖关系', draw(w, h) { const nar = w < 640, cols = [[0], [1, 2, 3, 4], [5, 6], [7]], X = nar ? [0, 0, 0, 0] : [0, w * .22, w * .52, w * .8], bw = nar ? w : w * .185; let o = ''; const pos = []; cols.forEach((c, i) => c.forEach((k, j) => { pos[k] = nar ? [((k === 0 || k === 7) ? w * .2 : (k % 2 ? 0 : w * .52)), [0, 82, 82, 152, 152, 236, 236, 330][k] + 4, (k === 0 || k === 7) ? w * .6 : w * .48] : [X[i], h / 2 - 24 + (j - (c.length - 1) / 2) * 78, i === 0 ? w * .15 : i === 1 ? w * .22 : w * (i === 2 ? .22 : .2)]; })); const bh = 48;
          P.forEach((p, k) => { p.from.forEach(f => { const A = pos[f], B = pos[k], on = T > k, u = ease(clamp(T - k + 1, 0, 1)); if (T <= k - 1) return; const x1 = nar ? A[0] + A[2] / 2 : A[0] + A[2], y1 = nar ? A[1] + bh : A[1] + bh / 2, x2 = nar ? B[0] + B[2] / 2 : B[0], y2 = nar ? B[1] : B[1] + bh / 2; o += `<path d="M${x1} ${y1}C${nar ? x1 : (x1 + x2) / 2} ${nar ? (y1 + y2) / 2 : y1} ${nar ? x2 : (x1 + x2) / 2} ${nar ? (y1 + y2) / 2 : y2} ${x2} ${y2}" class="s-qing f-none" stroke-width="${on && T < k + 1 ? 4 : 2.2}" pathLength="1" stroke-dasharray="${u} 2" opacity="${T >= k && T < k + 1 ? 1 : .5}"/>`; }); });
          P.forEach((p, k) => { const [x, y, ww] = pos[k], on = k === 0 || T >= k, now = T >= k && T < k + 1 && k > 0; o += S.r(x, y, ww, bh, k === 0 ? 'f-qing s-ink' : k === 7 && on ? 'f-huang s-ink' : 'f-card s-ink', `rx="4" stroke-width="${now ? 3 : 1.2}" ${on ? '' : 'stroke-dasharray="4 4" opacity=".5"'}`); if (on) o += S.t(x + ww / 2, y + bh / 2 + 7, p.t, `mid song ${k === 0 ? 'f-paper' : ''}`, `style="font-size:${Math.min(21, ww / (p.t.length * .56))}px;${k === 7 ? 'fill:#13222b' : ''}"`); }); return o; } });
      const pl = player(s, { n: 7, sec: .8, hold: .9, on: t => { T = t; v.draw(); }, cap: k => k === 0 ? '不打草稿，就得在一趟之内直接算出四位数的答案。' : k <= 4 ? '先拆成四个整十或个位的乘法，每个都是乘法口诀。' : k <= 6 ? '把两两结果相加，只看前面写好的两个数。' : `最后一加，得到 ${st.a * st.b}。没有哪一步需要心算超过两个数。` }), up = () => { build(); pl.reset(); pl.run(); }, R = html('<div class="row"><input type="text" inputmode="numeric" maxlength="2" value="38" aria-label="第一个数" style="width:4.5em;text-align:center"><b>×</b><input type="text" inputmode="numeric" maxlength="2" value="47" aria-label="第二个数" style="width:4.5em;text-align:center"></div>'); s.ctl().append(R); [...R.querySelectorAll('input')].forEach((i, k) => { i.oninput = () => { const x = +i.value; if (x >= 11 && x <= 99) { st[k ? 'b' : 'a'] = x; up(); } }; }); void nums; void num; void range;
    },
    check(el) {
      const { stage, split, view, S, axes, slider, nums, num, clamp, range } = LLM, st = { p: .95, n: 20, c: 0 }, q = (p, c) => p / (1 - (1 - p) * c), s = stage(el, { title: '错了，发现了，重来', hint: '每一格是一次完整的推理，绿色是从头到尾都对，红色是中途错了没发现。横线是走多少步之后还全对的概率。' }), R = NN.rng(12), U = range(100, () => R());
      const v = view(s, { h: w => clamp(w * .72, 330, 430), label: '长推理的成功率', draw(w, h) { const Q = q(st.p, st.c), H = h * .56, a = axes({ w, h: H, l: 48, x: [0, 40], y: [0, 1.04], yt: [0, .5, 1], fy: x => num(x * 100, 0) + '%', xt: [0, 10, 20, 30, 40], fx: x => x + ' 步', yl: '一路全对的概率' }), P = f => S.path(range(81, i => [a.X(i / 2), a.Y(f(i / 2))])), y = Q ** st.n, z = Math.min(26, (w - 10) / 25); let o = a.svg + S.p(P(x => st.p ** x), 's-ink2 f-none dash', 2.5) + S.p(P(x => Q ** x), 's-lv f-none', 4.5) + S.l(a.X(st.n), a.Y(0), a.X(st.n), a.Y(1.04), 's-ink dash', 1.5) + S.c(a.X(st.n), a.Y(y), 8, 'f-lv s-paper', 'stroke-width="3"') + S.t(a.X(st.n) + (a.X(st.n) > w - 66 ? -12 : 12), a.Y(y) - 10, num(y * 100, 0) + '%', (a.X(st.n) > w - 66 ? 'end ' : '') + 'lg b halo f-lv') + (st.c > .02 ? (j => S.t(a.X(j), a.Y(st.p ** j) + (st.p ** j > .3 ? 22 : -10), '不检查', 'mid sm b halo'))(st.n > 28 ? 14 : 37) : ''); range(100, i => { o += S.r((i % 25) * z + 2, H + 26 + Math.floor(i / 25) * z, z - 4, z - 4, U[i] < y ? 'f-lv' : 'f-zhu', 'rx="2"'); }); return o + S.t(2, H + 18, '100 次推理的结果', 'sm b'); } });
      const N = nums(s, [['q', '每步最终的正确率', 'pa'], ['y', '整道题做对']]), up = () => { v.draw(); const Q = q(st.p, st.c); N({ q: num(Q * 100, 1) + '%', y: num(Q ** st.n * 100, 0) + '%' }); s.say(st.c < .02 ? `不检查时，${st.n} 步全对的机会是 ${num(st.p, 2)} 的 ${st.n} 次方。` : `每步能抓住 ${num(st.c * 100, 0)}% 的错误，成功率从 ${num(st.p ** st.n * 100, 0)}% 提到 ${num(Q ** st.n * 100, 0)}%。`); }; slider(s, { label: '每一步做对的概率 p', min: .8, max: .999, step: .001, value: .95, fmt: x => num(x * 100, 1) + '%', on: x => { st.p = x; up(); } }); slider(s, { label: '错了能发现的概率 c', min: 0, max: .98, step: .01, value: 0, k: 'lv', fmt: x => num(x * 100, 0) + '%', on: x => { st.c = x; up(); } }); slider(s, { label: '一共几步', min: 1, max: 40, step: 1, value: 20, fmt: x => x + ' 步', on: x => { st.n = x; up(); } }); up(); void split;
    },
    grpo(el) {
      const { stage, split, view, S, axes, slider, nums, btn, row, loop, num, cn, clamp, range } = LLM, K = [['直接报答案', .12, 20], ['写几步', .45, 160], ['逐步推导', .7, 420], ['推导再检查', .9, 900]], TH = { a: [2, 1, .2, -.6], b: [2.6, .9, -.6, -2.2] }, st = { base: 'a', th: [2, 1, .2, -.6], G: 16, H: [], g: [], R: NN.rng(9) }, pi = () => { const m = Math.max(...st.th), e = st.th.map(x => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0); return e.map(x => x / z); };
      const s = stage(el, { wide: true, title: '一组解答，互相比较', hint: '示意：四种解题习惯，正确率和长度是设定的，学习过程是真的策略梯度。每张卡片是一份解答，横条是长度；绿色是高于平均、往上推，红色是往下压。' }), [A, B] = split(s, 'two'); let acc = 0;
      const rec = () => { const p = pi(); st.H.push([p.reduce((a, x, i) => a + x * K[i][1], 0), p.reduce((a, x, i) => a + x * K[i][2], 0), p]); }, step = () => { const p = pi(), g = range(st.G, () => { let u = st.R(), i = 0; while (i < 3 && (u -= p[i]) > 0) i++; return { i, r: st.R() < K[i][1] ? 1 : 0 }; }), m = g.reduce((a, x) => a + x.r, 0) / st.G, sd = Math.sqrt(m * (1 - m)); g.forEach(x => { x.A = sd ? (x.r - m) / sd : 0; }); const d = [0, 0, 0, 0]; g.forEach(x => d.forEach((_, j) => { d[j] += x.A * ((x.i === j ? 1 : 0) - p[j]) / st.G; })); st.th = st.th.map((t, j) => t + .32 * d[j]); st.g = g; st.m = m; rec(); };
      const v1 = view(s, { into: A, h: w => { const c = w < 420 ? 4 : 8; return Math.ceil(st.G / c) * 86 + 158; }, label: '一组解答', draw(w, h) { const c = w < 420 ? 4 : 8, z = w / c, n = Math.ceil(st.G / c); let o = ''; range(st.G, i => { const x = (i % c) * z, y = Math.floor(i / c) * 86, q = st.g[i]; o += S.r(x + 2, y + 2, z - 5, 78, 'f-card ' + (q ? q.A > 0 ? 's-lv' : q.A < 0 ? 's-zhu' : 's-ink2' : 's-ink2'), 'rx="4" stroke-width="2.5"'); if (!q) return; const L = K[q.i][2] / 900, rows = Math.max(1, Math.ceil(L * 5)); range(rows, k => { o += S.r(x + 10, y + 11 + k * 8, (z - 21) * (k === rows - 1 ? .35 + .65 * (L * 5 - k) : 1), 4, 'f-ink', 'opacity=".75"'); }); o += S.t(x + z / 2, y + 72, q.r ? '对' : '错', `mid b ${q.r ? 'f-lv' : 'f-zhu'}`); }); const p = pi(), y0 = n * 86 + 14; K.forEach((k, i) => { const y = y0 + i * 35, l = 104, W = w - l - 46; o += S.t(0, y + 18, k[0], '') + S.r(l, y, W, 24, 'f-card') + S.r(l, y, W * p[i], 24, 'f-huang') + S.t(l + W * p[i] + 6, y + 18, num(p[i] * 100, 0) + '%', 'sm b'); }); void h; return o; } });
      const v2 = view(s, { into: B, h: 330, label: '正确率与长度', draw(w, h) { const n = Math.max(60, st.H.length), hh = h / 2 - 4, f = (oy, j, mx, t, col, fy) => { const a = axes({ w, h: hh, l: 46, b: 26, x: [0, n], y: [0, mx], yt: [0, mx / 2, mx], fy, xt: j ? range(4, i => Math.round(n * i / 3)) : [], fx: x => x + ' 轮', yl: t }); return `<g transform="translate(0,${oy})">${a.svg}${st.H.length > 1 ? S.p(S.path(st.H.map((q, i) => [a.X(i), a.Y(q[j])])), `s-${col} f-none`, 4) : ''}</g>`; }; return f(0, 0, 1, '平均正确率', 'lv', x => num(x * 100, 0) + '%') + f(h / 2, 1, 1000, '平均长度（词元）', 'ink', x => num(x, 0)); } });
      const N = nums(s, [['n', '训练轮数'], ['a', '平均正确率', 'pa'], ['l', '平均长度']]), up = () => { v1.draw(); v2.draw(); const h = st.H.at(-1), p = h[2]; N({ n: st.H.length - 1, a: num(h[0] * 100, 0) + '%', l: num(h[1], 0) }); s.say(!st.g.length ? '一开始，它多数时候直接报答案，正确率很低。' : st.m === 0 || st.m === 1 ? '这一组全对或全错，优势都是 0，这一轮什么也没学到。' : p[3] > .7 ? '“推导再检查”胜出。没人要求它检查，是分数把这个习惯推了上来。' : st.H.length > 160 && p[2] > .8 ? '停在了“逐步推导”。检查虽然更准，但它几乎从来没试过，没试过就得不到分，也就学不会。' : p[0] < .4 ? '写步骤的解答更常得分，正在慢慢取代直接报答案。' : `这一组对了 ${Math.round(st.m * st.G)} 份。高于平均的往上推，低于平均的往下压。`); }, r = row(s), L = loop(s, dt => { acc += dt; if (acc < .07) return; acc = 0; step(); up(); if (st.H.length > 260 || pi()[3] > .97) { b.textContent = '连续训练'; return false; } });
      btn(r, '来一轮', () => { L.stop(); b.textContent = '连续训练'; step(); up(); }, 'go'); const b = btn(r, '连续训练', () => { if (L.on) { L.stop(); b.textContent = '连续训练'; } else if (LLM.calm) { range(150, step); up(); } else { b.textContent = '暂停'; L.start(); } }), reset = () => { L.stop(); st.th = TH[st.base].slice(); st.H = []; st.g = []; st.R = NN.rng(Math.floor(Math.random() * 1e6)); rec(); up(); b.textContent = '连续训练'; }; btn(r, '重来', reset); slider(s, { label: '每组几份 G', min: 4, max: 32, step: 4, value: 16, fmt: x => x + ' 份', on: x => { st.G = x; st.g = []; v1.now(); } }); LLM.seg(s, { label: '底座模型本来就会检查吗', opts: [['a', '偶尔会，约 5%'], ['b', '几乎不会，0.7%']], value: 'a', on: x => { st.base = x; reset(); } }); rec(); up(); void cn; void clamp;
    }
  },
  code: { grpo: `import numpy as np
rng = np.random.default_rng(3)
softmax = lambda z: np.exp(z - z.max()) / np.exp(z - z.max()).sum()

habit  = ["直接报答案", "写几步", "逐步推导", "推导再检查"]
right  = np.array([0.12, 0.45, 0.70, 0.90])           # 每种习惯做对的概率（设定）
length = np.array([20, 160, 420, 900])                # 每种习惯的长度（设定）
theta  = np.array([2.0, 1.0, 0.2, -0.6])              # 策略：一开始偏爱直接报答案
G = 16

for step in range(301):
    pi = softmax(theta)
    if step % 60 == 0:
        print(f"{step:3d} 正确率 {pi @ right:.2f}  平均长度 {pi @ length:4.0f}  {pi.round(2)}")
    y = rng.choice(4, G, p=pi)                        # 自己写 G 份解答
    r = (rng.random(G) < right[y]).astype(float)      # 只看答案对不对
    if r.std() == 0: continue                         # 全对或全错，学不到东西
    A = (r - r.mean()) / r.std()                      # 比平均好多少
    grad = sum(A[i] * (np.eye(4)[y[i]] - pi) for i in range(G)) / G
    theta = theta + 0.32 * grad                       # 策略梯度` }
});
