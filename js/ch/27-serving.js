LLM.chapter({
  id: 'serving', vol: 5, title: '同时回答一千个人', topic: '拼车、显存分页与排队', ask: '陪一个人聊天，一块显卡只用上三百分之一。怎样让它同时伺候上百人，又不让谁等得心焦？',
  html: String.raw`
<section class="part gut"><h2>一次回答，两种活</h2>
<div class="note"><p>前面几章都在讲训练。模型练好了，现在开门接客。</p></div>
<p>你按下回车以后，机器要做两件脾气完全不同的活。</p>
<p>先<b>读题</b>：把整个问题一口气读进去，算好每个词元的 K 和 V，存进缓存。问题有 2000 个词元，就 2000 个一起算，乘法器忙得不可开交。</p>
<p>再<b>作答</b>：一个词元一个词元往外写。每写一个，都要把全部参数从显存搬一遍，却只算一点点。乘法器几乎闲着，显存忙个不停。</p>
<div class="scroll wide"><table><thead><tr><th></th><th>读题（prefill）</th><th>作答（decode）</th></tr></thead><tbody>
<tr><td>一次处理</td><td>2000 个词元</td><td>1 个词元</td></tr>
<tr><td>卡在哪里</td><td>算力</td><td>显存带宽</td></tr>
<tr><td>80 亿参数，一块 H100</td><td>约 54 毫秒</td><td>每个词元至少 4.8 毫秒</td></tr>
<tr><td>你感觉到的</td><td>多久蹦出第一个字，叫 <dfn>TTFT</dfn></td><td>后面的字隔多久一个，叫 <dfn>TPOT</dfn></td></tr></tbody></table></div>
<p class="read">2 × 80 亿 × 2000 ÷（989 万亿 × 60%）≈ 54 毫秒；16 GB ÷ 每秒 3.35 TB ≈ 4.8 毫秒。</p></section>
<section class="part gut"><h2>拼一条船</h2>
<p>既然每写一个词元都要把参数搬一遍，不如让很多人搭同一趟：参数搬一次，给船上每个人各算一个词元。</p>
<p>设船上有 b 个人，每人已经聊了 c 个词元。算，要做 b 份乘加；搬，参数只搬一遍，但每个人自己的 KV 缓存也得读，一个词元 128 KB：</p>
<div class="eq">$$t=\max\Bigl(\underbrace{\frac{b\cdot2N}{P\,\eta}}_{\text{算}},\ \ \underbrace{\frac{\pa{2N}+b\,c\cdot\da{128\,\text{KB}}}{B}}_{\text{搬}}\Bigr)$$</div>
<p class="read">每个人每秒拿到 1/t 个词元，整台机器每秒写出 b/t 个。</p></section>
<figure data-viz="carpool"></figure>
<section class="part gut"><h2>先坐满的是显存</h2>
<p>船上的人越多，每个词元越便宜，每个人也慢一点。那就一直加人？加不动了：每人聊到 4000 个词元，缓存就占 0.5 GB。80 GB 的显存放下 16 GB 参数，最多再坐 122 个人。</p>
<p>所以推理服务的天花板，常常不是算力，而是显存放得下几本草稿。第 11 章的 GQA、第 21 章的 MLA，都是为了把草稿写得更短。</p></section>
<section class="part gut"><h2>有人早下船，有人刚上船</h2>
<p>拼船有个麻烦：有人只要一句话，写几个词元就完；有人要一篇长文。如果非得等全船的人都写完才换下一批，早写完的座位就一直空着。</p>
<p>2022 年的 Orca 论文改了一条规矩：<b>每写一个词元，就看一次谁写完了</b>。写完的立刻下船，排队的马上补位。这叫<dfn>连续批处理</dfn>，如今是所有推理引擎的标配。</p></section>
<figure data-viz="batching"></figure>
<section class="part gut"><h2>给草稿本分页</h2>
<p>KV 缓存就像每个人的草稿本，边写边长，事先谁也不知道要写多厚。老办法是按最厚的可能，先圈一块整地。vLLM 的论文量过几个当时的系统：圈下来的显存里，真正写了字的只有两到四成。</p>
<p>操作系统几十年前就遇到过同样的问题，答案是<dfn>分页</dfn>：把显存切成小页，每页放 16 个词元。写满一页，再随便领一页空的，拿一张小表记住哪页在哪儿。这样每个人浪费的，最多不到一页。</p>
<p>分页还带来一个大便宜。很多人的开头是一样的，比如同一段系统提示，这些页只要存一份，大家都指过去，连读题也省了。DeepSeek 公布过线上的数字：一天 6080 亿个输入词元，有 56.3% 直接命中了缓存。</p></section>
<figure data-viz="paging"></figure>
<section class="part gut"><h2>别让读题的堵住写字的</h2>
<p>船开得好好的，来了一位新客，带着一份 8000 个词元的长文件。光读题就要 216 毫秒。这段时间里，船上所有人的字都停住了。</p>
<ul><li><b>切成小块。</b>一次只读 512 个词元，夹在两次写字中间。大家都慢一点点，但谁也不会突然卡住。</li>
<li><b>干脆分家。</b>读题归一组机器，作答归另一组，读完把 KV 缓存从网上递过去。两种活脾气不同，分开以后，还能各用各的拼船人数。</li></ul></section>
<figure data-viz="interfere"></figure>
<section class="part gut"><h2>为什么不敢用满</h2>
<p>客人不会排着队均匀地来，有时一下来五个，有时半天没人。机器越忙，门口的队就越长。究竟多长？从头推一遍。</p>
<ul class="steps"><li><span>平均每秒来 λ 个人，机器每秒能送走 μ 个，忙碌的比例是 ρ = λ/μ。屋里恰好有 n 个人的机会，记作 pₙ。日子久了，从 n−1 变成 n 的次数，和从 n 变回 n−1 的次数必须一样多：</span>$$\lambda\,p_{n-1}=\mu\,p_n\;\Rightarrow\;\pr{p_n}=\rho\,\pr{p_{n-1}}$$</li>
<li><span>屋里平均有几个人？把上一行代进去：</span>$$L=\sum_{n\ge1}n\,p_n=\rho\sum_{m\ge0}(m+1)\,p_m=\rho\,(L+1)$$</li>
<li><span>解出 L：</span>$$L=\frac{\rho}{1-\rho}$$</li>
<li><span>每个人平均待多久？每秒进来 λ 个，每人待 W 秒，屋里就平均有 λW 个。所以：</span>$$W=\frac{L}{\lambda}=\frac{1/\mu}{1-\rho}$$</li></ul>
<p class="read">送走一个人要 1 秒：负载 50%，平均待 2 秒；90%，10 秒；99%，100 秒。</p>
<p>$L=\lambda W$ 叫<dfn>利特尔法则</dfn>，对任何排队都成立，估算时特别好用。每秒来 50 个问题，每个平均要答 8 秒，机器上就平均有 400 个人同时在聊。</p></section>
<figure data-viz="wait"></figure>
<section class="part gut"><h2>一张真实的账单</h2>
<p>2025 年初，DeepSeek 公开了自家 V3 和 R1 线上服务一整天的数字：</p>
<div class="scroll wide"><table><tbody>
<tr><td>平均动用</td><td>227 台机器，每台 8 块 H800</td></tr>
<tr><td>一天的显卡开销</td><td>87072 美元，按每块每小时 2 美元算</td></tr>
<tr><td>读进来</td><td>6080 亿个词元，其中 3420 亿命中缓存</td></tr>
<tr><td>写出去</td><td>1680 亿个词元</td></tr>
<tr><td>每个用户看到的速度</td><td>每秒 20 到 22 个词元</td></tr></tbody></table></div>
<p>把一天的钱全摊到写出去的词元上，每一百万个大约 0.52 美元。用的正是本章这些办法：大批量拼船，读题和作答分家，命中缓存就不重读；到了夜里客人少，再把机器腾出来做训练和研究。</p>
<h3>该盯哪几个数</h3>
<div class="scroll wide"><table><thead><tr><th>指标</th><th>意思</th><th>变坏时先查什么</th></tr></thead><tbody>
<tr><td>TTFT</td><td>第一个字要等多久</td><td>排队，题目太长，缓存没命中</td></tr>
<tr><td>TPOT</td><td>之后每个词元隔多久</td><td>船坐得太满，被读题打断</td></tr>
<tr><td>吞吐</td><td>整台机器每秒写多少</td><td>拼船人数太少，显存不够</td></tr>
<tr><td>P99</td><td>一百次里最慢的那一次</td><td>负载太高，长短任务混在一起</td></tr></tbody></table></div>
<p>平均值会骗人。平均 0.3 秒，也许意味着一百个人里有一个等了 10 秒，所以线上服务都盯着 P99。</p>
<p>自己动手的话，不必从零写起：vLLM 和 SGLang 都是开源的，本章讲的办法它们都已经做好了。</p></section>
<section class="part gut"><h2>代码</h2><p>两个小模拟：等全船人写完再换，和写完就补位，差多少；还有排队公式，和真的排一遍差多少。</p><div class="wide" data-code="sim"></div></section>`,
  sum: ['读题卡在算力，作答卡在显存带宽。拼船让参数搬一次、大家一起用，成本能降二十倍。', '连续批处理不让座位空着，分页不让显存空着，前缀缓存不让同样的题读两遍。', '待在系统里的时间 = 服务时间 ÷（1 − 负载）。越接近用满，队伍越长，所以一定要留余量。'],
  quiz: { q: '处理一个请求平均要 1 秒。负载从 50% 提高到 90%，每个人平均要待的时间会从 2 秒变成多少？', opts: ['3.6 秒', '10 秒', '2.2 秒'], right: 1, why: 'W = 1 ÷ (1 − 0.9) = 10 秒。负载只涨到 1.8 倍，等待却涨到 5 倍。客人来得忽多忽少，机器越没有余量，队伍就越消化不掉。' },
  viz: {
    carpool(el) {
      const { stage, split, view, S, axes, slider, nums, num, trim, range, clamp } = LLM, P = 989e12 * .6, B = 3.35e12, N8 = 8e9, KV = 131072, st = { b: 32, c: 4000 }, cap = () => Math.max(1, Math.floor(64e9 / (st.c * KV))), step = b => { const a = b * 2 * N8 / P, w = 2 * N8 / B, k = b * st.c * KV / B; return { a, w, k, t: Math.max(a, w + k) }; }; let ax;
      const s = stage(el, { wide: true, title: '船上坐几个人', hint: '80 亿参数，一块 H100，每小时按 2 美元算。左边是船上的人和写一个词元的时间；右图越往右，每个人越快，越往上，整台机器越划算。圆点可以拖。' }), [A, Bx] = split(s, 'two');
      const v = view(s, { into: A, h: 332, label: '拼船与每一步的时间', draw(w) {
        const M = cap(), q = step(st.b), dw = w * .74, z = Math.min(20, Math.sqrt(dw * 94 / M)), per = Math.max(1, Math.min(M, Math.floor(dw / z))), x0 = w / 2 - per * z / 2, y1 = 122; let o = ''; range(M, i => { o += S.c(x0 + (i % per + .5) * z, y1 - 6 - z * .5 - Math.floor(i / per) * z, Math.max(1.4, z * .38), i < st.b ? 'f-qing' : 'f-none s-ink2', i < st.b ? '' : 'stroke-width="1" opacity=".6"'); });
        const hw = Math.max(per * z / 2 + 26, 70); o += S.p(`M${w / 2 - hw - 14} ${y1 - 4}Q${w / 2} ${y1 + 8} ${w / 2 + hw + 14} ${y1 - 4}Q${w / 2 + hw - 6} ${y1 + 30} ${w / 2 + hw - 26} ${y1 + 32}H${w / 2 - hw + 26}Q${w / 2 - hw + 6} ${y1 + 30} ${w / 2 - hw - 14} ${y1 - 4}Z`, 'f-ink', 0) + S.t(w / 2, y1 + 25, `${st.b} 人，最多 ${M} 人`, 'mid sm b f-paper'); for (let x = 0; x < w - 20; x += 46) o += S.p(`M${x} ${y1 + 40}q9 -5 18 0q9 5 18 0`, 's-qing f-none', 1.2, 'opacity=".6"');
        const mx = Math.max(q.w + q.k, q.a) * 1000, bar = (y, t, parts) => { let x = 0; return S.t(0, y, t, 'b') + S.t(w, y, trim(parts.reduce((a, p) => a + p[0], 0)) + ' 毫秒', 'end b') + S.r(0, y + 9, w, 24, 'f-card') + parts.map(([m, k]) => { const r = S.r(x, y + 9, Math.max(1.5, w * m / mx), 24, 'f-' + k); x += w * m / mx; return r; }).join(''); };
        return o + bar(194, '搬', [[q.w * 1e3, 'lv'], [q.k * 1e3, 'qing']]) + bar(256, '算', [[q.a * 1e3, 'ink']]) + S.r(0, 308, 12, 12, 'f-lv') + S.t(18, 319, '参数，搬一遍', 'sm') + S.r(122, 308, 12, 12, 'f-qing') + S.t(140, 319, '每个人的缓存', 'sm'); } });
      const v2 = view(s, { into: Bx, h: 332, label: '快慢与划算', draw(w, h) { const M = cap(), f = b => { const t = step(b).t; return [1 / t, b / t]; }, Y = f(M)[1] * 1.12, u = 10 ** Math.floor(Math.log10(Y)), tk = [1, 2, 5].map(x => x * u / 2).concat(u * 2.5).find(x => Y / x <= 5) || u, a = ax = axes({ w, h, l: 60, r: 34, x: [0, 220], y: [0, Y], xt: [0, 50, 100, 150, 200], yt: range(Math.floor(Y / tk) + 1, i => i * tk), fy: y => String(Math.round(y)), yl: '整台机器每秒写几个词元', xl: '每个人每秒看到几个' }), pt = range(80, i => Math.max(1, M ** (i / 79))).map(b => f(b)), [px, py] = f(st.b); return a.svg + S.p(S.path(pt.map(([x, y]) => [a.X(x), a.Y(y)])), 's-qing f-none', 4) + S.t(a.X(f(M)[0]) + 12, a.Y(f(M)[1]) + 5, '坐满', 'sm b halo') + S.t(a.X(f(1)[0]) - 2, a.Y(f(1)[1]) - 14, '1 个人', 'sm b halo') + S.knob(a.X(px), a.Y(py), 'ink', 'b', '船上几个人', 12); }, drag: { b: x => pull(x), bg: x => pull(x) }, key(_, dx, dy) { set(Math.max(1, Math.round(st.b * (1 + .08 * (dy - dx))) + (dy - dx))); } });
      const pull = x => { const t = 1 / clamp(ax.iX(x), 1, 219); let b = 1, d = 1e9; for (let k = 1; k <= cap(); k++) { const e = Math.abs(step(k).t - t); if (e < d) { d = e; b = k; } } set(b); }, set = b => { st.b = clamp(b, 1, cap()); sl.set(st.b); up(); };
      const N = nums(s, [['u', '每人每秒', 'da'], ['a', '整台每秒'], ['m', '每百万词元']]), up = () => { const q = step(st.b), c1 = 2 / 3600 / (1 / step(1).t) * 1e6, c = 2 / 3600 / (st.b / q.t) * 1e6; N({ u: num(1 / q.t, 0) + ' 个', a: num(st.b / q.t, 0) + ' 个', m: '$' + num(c, c < 1 ? 3 : 2) }); v.draw(); v2.draw(); s.say(st.b === 1 ? `一个人包船，${num(q.w * 1e3, 1)} 毫秒全花在搬参数上，真正计算只有 0.03 毫秒。` : `${st.b} 个人分摊一趟参数，每个词元的成本降到包船时的 1/${num(c1 / c, 0)}。` + (st.b === cap() ? '显存坐满了，一个人也加不进来。' : q.k > q.w ? '现在大头是读每个人自己的缓存，再加人就不太划算了。' : '搬参数还是大头，再加人仍然很划算。')); };
      const sl = slider(s, { label: '船上几个人', min: 1, max: 488, step: 1, value: 32, log: true, k: 'qing', fmt: x => Math.round(x) + ' 人', on: x => { const b = clamp(Math.round(x), 1, cap()); st.b = b; if (Math.round(x) > cap()) sl.set(b); up(); } }); slider(s, { label: '每人已经聊了', min: 1000, max: 32000, step: 500, value: 4000, fmt: x => x + ' 个词元', on: x => { st.c = x; if (st.b > cap()) { st.b = cap(); sl.set(st.b); } up(); } }); up();
    },
    batching(el) {
      const { stage, view, S, seg, btn, row, nums, player, num, range } = LLM, Q = 6, st = { m: 'stat' }; let L, R, T = 0; const make = r => { L = range(18, () => 2 + Math.floor(r() ** 1.7 * 17)); R = { stat: (() => { let t = 0; const out = []; for (let i = 0; i < 18; i += Q) { const g = L.slice(i, i + Q); g.forEach((n, k) => out.push({ i: i + k, s: t, e: t + n, u: k })); t += Math.max(...g); } return { out, end: t }; })(), cont: (() => { const f = Array(Q).fill(0), out = L.map((n, i) => { const u = f.indexOf(Math.min(...f)), s = f[u]; f[u] += n; return { i, s, e: f[u], u }; }); return { out, end: Math.max(...f) }; })() }; for (const k in R) { R[k].use = L.reduce((a, b) => a + b) / Q / R[k].end; R[k].wait = R[k].out.reduce((a, o) => a + o.s, 0) / 18; } }; make(NN.rng(21));
      const s = stage(el, { wide: true, title: '六个座位，十八位客人', hint: '示意：每一横行是一个座位，色块的长短是这位客人要写多少个词元，数字是来的先后。空着的地方，就是没人坐的座位。' });
      const v = view(s, { h: 6 * 40 + 34, label: '两种换人的办法', draw(w, h) { const P = R[st.m], W = Math.max(R.stat.end, R.cont.end), X = t => t / W * w, now = T * P.end; let o = S.r(0, 0, X(P.end), 240, 'f-card'); for (const j of P.out) { if (j.s >= now) continue; const x = X(j.s), ww = X(Math.min(now, j.e)) - x; o += S.r(x + 1, j.u * 40 + 1.5, Math.max(0, ww - 2), 37, 'f-' + ['ink', 'ink2', 'qing'][Math.floor(j.i / Q)], 'rx="2"') + (ww > 17 ? S.t(x + ww / 2, j.u * 40 + 25, j.i + 1, 'mid sm b f-paper') : ''); } return o + S.l(X(now), 0, X(now), 240, 's-zhu', 2) + S.t(0, h - 8, '时间', 'sm b') + S.t(X(P.end), h - 8, `${P.end} 步写完`, 'end sm b'); } });
      const N = nums(s, [['u', '座位用上了', 'da'], ['w', '平均要等'], ['e', '全部写完']]), pl = player(s, { n: 1, sec: 6, hold: 0, on: t => { T = t; v?.draw(); } }), up = () => { const P = R[st.m]; N({ u: num(P.use * 100, 0) + '%', w: num(P.wait, 1) + ' 步', e: P.end + ' 步' }); v.draw(); s.say(st.m === 'stat' ? '一船人里只要有一位写得长，其他五个座位就得陪到底。' : `谁写完谁下船，下一位立刻补上。同样 18 位客人，从 ${R.stat.end} 步降到 ${R.cont.end} 步。`); };
      seg(s, { label: '什么时候换人', opts: [['stat', '全船写完再换'], ['cont', '写完一个换一个']], value: 'stat', on: m => { st.m = m; up(); pl.reset(); pl.run(); } }); btn(row(s), '换一批客人', () => { make(Math.random); up(); pl.reset(); pl.run(); }); up();
    },
    paging(el) {
      const { stage, view, S, seg, nums, player, num, range, clamp } = LLM, C = 16, W = 10, M = C * W, MAXP = 32, SH = 4, LEN = [9, 14, 6, 21, 8, 12, 17, 5, 11, 7, 13, 9, 16, 6, 10, 8, 12, 7, 15, 9, 6, 11, 8, 10, 7, 9], st = { m: 'seg' }; let T = 0;
      const plan = m => { let used = 0, k = 0; while (k < LEN.length) { const c = m === 'seg' ? MAXP : m === 'page' ? LEN[k] : k ? LEN[k] - SH : LEN[k]; if (used + c > M) break; used += c; k++; } const cell = Array(M).fill(null); if (m === 'seg') range(k, u => range(MAXP, j => { cell[u * MAXP + j] = { u, g: j, on: j < LEN[u] }; })); else { let p = 0; for (let g = 0; g < 32; g++) range(k, u => { if (g < LEN[u] && !(m === 'share' && g < SH && u)) cell[p++] = { u, g, on: true, sh: m === 'share' && g < SH }; }); } return { k, cell, real: range(k, u => LEN[u]).reduce((a, b) => a + b, 0) }; }, R = { seg: plan('seg'), page: plan('page'), share: plan('share') };
      const s = stage(el, { title: '同一块显存，能坐几个人', hint: '示意：每个小格是一页，放 16 个词元，数字是谁的草稿。红色是圈了地却没写字的；“共”是大家共用的开头。' });
      const v = view(s, { h: w => Math.min(30, w / C * .92) * W + 8, label: '显存分页', draw(w) { const z = Math.min(46, w / C), hz = Math.min(30, w / C * .92), P = R[st.m], g0 = T * 26; let o = ''; P.cell.forEach((c, i) => { const x = i % C * z, y = Math.floor(i / C) * hz, on = c && c.on && c.g < g0; o += S.r(x + 1, y + 1, z - 2, hz - 2, on ? (c.sh ? 'f-paper s-ink' : 'f-' + ['qing', 'ink', 'ink2'][c.u % 3]) : 'f-card', on && c.sh ? 'rx="2" stroke-width="2"' : 'rx="2"'); if (c && !on && st.m === 'seg') o += S.r(x + 1, y + 1, z - 2, hz - 2, 'f-zhu', 'rx="2" opacity=".32"'); if (on) o += S.t(x + z / 2, y + hz / 2 + 5, c.sh ? '共' : c.u + 1, 'mid sm b ' + (c.sh ? '' : 'f-paper')); }); return o; } });
      const N = nums(s, [['k', '同时服务', 'da'], ['u', '显存里真写了字的']]), show = () => { const P = R[st.m], g0 = T * 26, w = P.cell.filter(c => c && c.on && c.g < g0).length; N({ k: P.k + ' 人', u: num(w / M * 100, 0) + '%' }); }, up = () => { show(); v.draw(); s.say({ seg: `不知道每个人会写多长，只好按最长的 512 个词元，给每人圈 32 页。写完一看，六成多是空的，却只坐得下 ${R.seg.k} 个人。`, page: `写满一页领一页，谁的下一页都可以放在任何空位上。同一块显存，坐下了 ${R.page.k} 个人。`, share: `开头 4 页系统提示大家都一样，只存一份。又多坐了几位，一共 ${R.share.k} 个人，而且后来的人连读都不用读。` }[st.m]); }, pl = player(s, { n: 1, sec: 5, hold: 0, on: t => { T = t; v?.draw(); show(); } });
      seg(s, { label: '怎么分显存', opts: [['seg', '每人圈一整块'], ['page', '分页，用多少领多少'], ['share', '分页，相同开头共用']], value: 'seg', on: m => { st.m = m; up(); pl.reset(); pl.run(); } }); up(); void clamp;
    },
    interfere(el) {
      const { stage, view, S, seg, slider, nums, num, trim, range } = LLM, D = 15, A0 = 90, st = { m: 'mix', L: 8000 }, rate = 989e12 * .6 / 16e9, plan = () => { const p = st.L / rate * 1e3, J = [], tok = []; let first, t = 0; if (st.m === 'mix') { for (; t < A0; t += D) { J.push([0, t, t + D, 'd']); tok.push(t + D); } J.push([0, t, t + p, 'p']); t += p; first = t; const e = t + 9 * D; for (; t < e; t += D) { J.push([0, t, t + D, 'd']); tok.push(t + D); } } else if (st.m === 'cut') { for (; t < A0; t += D) { J.push([0, t, t + D, 'd']); tok.push(t + D); } let l = st.L; while (l > 0) { const c = Math.min(512, l) / rate * 1e3; J.push([0, t, t + D, 'd'], [0, t + D, t + D + c, 'p']); t += D + c; tok.push(t); l -= 512; } first = t; const e = t + 6 * D; for (; t < e; t += D) { J.push([0, t, t + D, 'd']); tok.push(t + D); } } else { J.push([1, A0, A0 + p, 'p'], [1, A0 + p, A0 + p + st.L * 131072 / 5e10 * 1e3, 'k']); first = A0 + p; const e = first + st.L * 131072 / 5e10 * 1e3 + 6 * D; for (; t < e; t += D) { J.push([0, t, t + D, 'd']); tok.push(t + D); } } let gap = 0, at = 0; tok.forEach((x, i) => { const g = x - (i ? tok[i - 1] : 0); if (g > gap + 1e-6) { gap = g; at = i; } }); return { J, tok, first, end: t, gap, from: at ? tok[at - 1] : 0 }; };
      const s = stage(el, { wide: true, title: '新客带来一份长文件', hint: '80 亿参数，一块 H100。船上的老客每 15 毫秒收到一个词元（示意）；第 90 毫秒来了一位新客。蓝色是给老客写字，其余是读题。' });
      const v = view(s, { h: w => w < 600 ? 272 : 236, label: '读题与作答的时间线', draw(w, h) { const P = plan(), l = w < 600 ? 0 : 128, X = t => l + t / P.end * (w - l), two = st.m === 'split', nar = !l, H = 40; let y = nar ? 22 : 6, o = ''; const lab = (t, yy) => nar ? S.t(0, yy - 7, t, 'sm b') : S.t(0, yy + 26, t, 'b'); const y0 = y; o += lab(two ? '作答的机器' : '显卡', y0) + S.r(l, y0, w - l, H, 'f-card'); const y1 = y0 + H + (nar ? 30 : 14); if (two) o += lab('读题的机器', y1) + S.r(l, y1, w - l, H, 'f-card'); for (const [u, a, b, k] of P.J) { const x = X(a), ww = X(b) - x, yy = u ? y1 : y0; o += S.r(x + .4, yy, Math.max(.8, ww - .8), H, k === 'd' ? 'f-qing' : k === 'p' ? 'f-ink' : 'f-none s-ink', k === 'k' ? 'stroke-width="1.5" stroke-dasharray="3 3"' : '') + (k === 'p' && ww > 44 ? S.t(x + ww / 2, yy + 25, '读题', 'mid sm b f-paper') : ''); }
        const y2 = y1 + (two ? H + (nar ? 32 : 26) : nar ? 6 : 14); o += P.tok.map(t => S.c(X(t), y2 + 11, w < 600 ? 2.2 : 3.4, 'f-qing')).join(''); if (P.gap > D * 1.2) { const a = X(P.from), b = X(P.from + P.gap); o += S.l(a, y2 + 26, b, y2 + 26, 's-zhu', 2.5) + S.l(a, y2 + 20, a, y2 + 32, 's-zhu', 2.5) + S.l(b, y2 + 20, b, y2 + 32, 's-zhu', 2.5) + S.t(Math.max(l + 60, Math.min(w - 60, (a + b) / 2)), y2 + 48, `最长一次卡了 ${num(P.gap, 0)} 毫秒`, 'mid sm b f-zhu halo'); } const xa = X(A0), xf = X(P.first), y3 = y2 + 80; o += S.l(xa, y0 - 4, xa, y3 + 2, 's-ink dash', 1.5) + S.l(xf, y0 - 4, xf, y3 + 2, 's-ink dash', 1.5) + (xf - xa < 150 ? S.t(xa + 4, y3 + 18, '新客来了', 'end sm b halo') + S.t(Math.min(w - 94, xf - 4), y3 + 18, '新客的第一个字', 'sm b halo') : S.t(Math.max(l, xa - 4), y3 + 18, '新客来了', 'sm b halo') + S.t(Math.min(w, xf + 4), y3 + 18, '新客的第一个字', 'end sm b halo')) + (nar ? S.t(0, y2 - 4, '老客看到的字', 'sm b halo') : S.t(0, y2 + 15, '老客看到的字', 'b')); void h; return o; } });
      const N = nums(s, [['g', '老客最长卡多久', 'er'], ['f', '新客等第一个字']]), up = () => { const P = plan(); N({ g: num(P.gap, 0) + ' 毫秒', f: num(P.first - A0, 0) + ' 毫秒' }); v.draw(); s.say({ mix: `新客的 ${st.L} 个词元一口气读完，要 ${num(st.L / rate * 1e3, 0)} 毫秒。这段时间里，船上所有人的屏幕都定住了。`, cut: '每写一轮字，顺带读 512 个词元。老客几乎感觉不到，新客要多等一会儿。', split: `读题在另一台机器上，老客完全不受打扰。读完要把 ${trim(st.L * 131072 / 1e9)} GB 缓存从网上递过去（虚线），大约 ${num(st.L * 131072 / 5e10 * 1e3, 0)} 毫秒。` }[st.m]); };
      seg(s, { label: '怎么安排', opts: [['mix', '来了就读'], ['cut', '切成小块读'], ['split', '分到两组机器']], value: 'mix', on: m => { st.m = m; up(); } }); slider(s, { label: '新客的题目有多长', min: 500, max: 32000, value: 8000, log: true, fmt: x => Math.round(x) + ' 个词元', on: x => { st.L = Math.round(x); up(); } }); up(); void range;
    },
    wait(el) {
      const { stage, split, view, S, axes, slider, nums, loop, num, range, clamp } = LLM, st = { r: .8 }; let ax, q = [], H = [], hc = 0, now = 0, na = 0, nd = Infinity, sim = 0; const ex = r => -Math.log(1 - Math.random()) / r;
      const s = stage(el, { wide: true, title: '排队的人从哪里来', hint: '左边是真的在随机模拟：平均 1 秒送走一位，客人来得忽多忽少，播放加快到 6 倍。右图的曲线是公式，红圈是模拟的结果，圆点可以左右拖。' }), [A, B] = split(s, 'two');
      const fast = () => { let t = 0, f = 0, w = 0; const n = 2e5; for (let i = 0; i < n; i++) { t += ex(st.r); f = Math.max(t, f) + ex(1); w += f - t; } return w / n; };
      const v = view(s, { into: A, h: 290, label: '门口的队伍', draw(w, h) { const z = 24, per = Math.floor((w - 96) / z), y0 = 66; let o = S.r(0, y0 - 44, 78, 88, 'f-ink', 'rx="4"') + S.t(39, y0 - 18, '机器', 'mid b f-paper') + (q.length ? S.c(39, y0 + 14, 11, 'f-huang') : S.t(39, y0 + 20, '空闲', 'mid sm f-paper')); q.slice(1, 1 + per * 4).forEach((_, i) => { const r = Math.floor(i / per), c = r % 2 ? per - 1 - i % per : i % per; o += S.c(96 + (c + .5) * z, y0 + r * 27, 9, 'f-qing'); }); if (q.length - 1 > per * 4) o += S.t(w, 22, '后面还有', 'end sm b'); const y1 = h - 26, mx = Math.max(6, ...H), X = i => i / 179 * w, Y = n => y1 - n / mx * 74; if (H.length > 1) { const p = S.path(H.map((n, i) => [X(i + 180 - H.length), Y(n)])); o += S.p(p + `L${w} ${y1}L${X(180 - H.length)} ${y1}Z`, 'f-qing', 0, 'opacity=".25"') + S.p(p, 's-qing f-none', 2); } o += S.l(0, y1, w, y1, 's-ink', 1.5) + S.t(0, h - 6, '最近一分钟，里面有几个人', 'sm b') + S.t(w, h - 6, `最多 ${Math.max(0, ...H)} 个`, 'end sm b'); return o + S.t(96, 22, q.length > 1 ? `门口排着 ${q.length - 1} 位` : '没有人排队', 'b'); } });
      const v2 = view(s, { into: B, h: 290, label: '负载与等待', draw(w, h) { const a = ax = axes({ w, h, l: 50, x: [0, 1], y: [0, 25], xt: [0, .25, .5, .75, 1], yt: [0, 5, 10, 15, 20, 25], fx: x => x * 100 + '%', fy: y => y + ' 秒', yl: '每人平均待多久', xl: '负载 ρ' }), f = r => 1 / (1 - r); return a.svg + S.p(S.path(range(150, i => i / 149 * .96).map(r => [a.X(r), a.Y(f(r))])), 's-qing f-none', 4) + S.l(a.X(st.r), a.Y(Math.min(25, f(st.r))), a.X(st.r), h - a.b, 's-ink dash', 1.5) + (sim <= 25 ? S.c(a.X(st.r), a.Y(sim), 8, 'f-none s-zhu', 'stroke-width="2.5"') : '') + S.knob(a.X(st.r), a.Y(Math.min(25, f(st.r))), 'ink', 'r', '负载', 11); }, drag: { r: x => set(ax.iX(x)), bg: x => set(ax.iX(x)) }, key(_, dx, dy) { set(st.r + (dx + dy) * .01); } });
      const N = nums(s, [['f', '公式算的', 'da'], ['s', '模拟 20 万人的平均', 'er'], ['l', '平均几个人在里面']]), up = () => { const f = 1 / (1 - st.r); N({ f: num(f, 1) + ' 秒', s: num(sim, 1) + ' 秒', l: num(st.r * f, 1) }); v2.draw(); s.say(st.r < .6 ? '一半左右的时间闲着，偶尔来几个人也很快消化掉。' : st.r < .86 ? '队伍时有时无。大多数线上服务会把负载控制在这一带。' : '几乎没有余量。只要连着来几个人，队伍就要很久才能消掉。'); }, set = r => { st.r = clamp(r, .05, .96); sl.set(st.r); sim = fast(); up(); };
      const sl = slider(s, { label: '负载', min: .05, max: .96, step: .01, value: .8, k: 'qing', fmt: x => num(x * 100, 0) + '%', on: x => { st.r = x; sim = fast(); up(); } }); sim = fast(); up(); na = ex(st.r); range(1500, () => tick(.1)); v.draw();
      function tick(d) { const to = now + d; for (; ;) { const t = Math.min(na, nd); if (t > to) break; now = t; if (na <= nd) { q.push(now); na = now + ex(st.r); if (q.length === 1) nd = now + ex(1); } else { q.shift(); nd = q.length ? now + ex(1) : Infinity; } } now = to; if (q.length > 600) q.length = 600; hc += d; if (hc >= 1 / 3) { hc = 0; H.push(q.length); if (H.length > 180) H.shift(); } }
      const L = loop(s, dt => { tick(dt * 6); v.draw(); }); if (!LLM.calm) L.start();
    }
  },
  code: { sim: `import random
random.seed(0)

S = 16                                             # 船上 16 个座位
L = [min(400, int(random.expovariate(1 / 80)) + 1) for _ in range(2000)]

def all_done(L):                                   # 全船写完，才换下一批
    t = wait = 0
    for i in range(0, len(L), S):
        group = L[i:i + S]
        wait += t * len(group)
        t += max(group)
    return t, wait / len(L)

def one_by_one(L):                                 # 写完一个，马上补一个
    seats, wait = [0] * S, 0
    for n in L:
        k = seats.index(min(seats))
        wait += seats[k]
        seats[k] += n
    return max(seats), wait / len(L)

for name, f in (("全船写完再换", all_done), ("写完一个换一个", one_by_one)):
    t, w = f(L)
    print(f"{name}  座位用上 {sum(L) / S / t:.0%}  平均等 {w:.0f} 步")

def stay(rho, n=300_000):                          # 随机来客，平均 1 秒送走一位
    t = free = total = 0.0
    for _ in range(n):
        t += random.expovariate(rho)
        free = max(t, free) + random.expovariate(1)
        total += free - t
    return total / n

print("\\n负载  公式 1/(1-ρ)  真的排一遍")
for rho in (0.5, 0.8, 0.9):
    print(f"{rho:.0%} {1 / (1 - rho):10.1f} 秒 {stay(rho):10.1f} 秒")` }
});
