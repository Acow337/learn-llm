LLM.chapter({
  id: 'mid', vol: 3, title: '靠岸前的冲刺', topic: '中段训练、权重平均与加长上下文', ask: '航程走到最后一成，为什么要换口粮、减速，还要学着读长文章？',
  html: String.raw`
<section class="part gut"><h2>不是一锅煮到底</h2>
<p>早年的做法很简单：把所有数据搅匀，从头喂到尾。现在公开的模型几乎都分段。主体部分靠量，什么都读；快结束时换一批少而精的，数学、代码、教材、问答的比例猛增。这最后一截，常被叫作<dfn>中段训练</dfn>（mid-training），因为它夹在预训练和后训练的中间。</p>
<p>两份配方写得最细。拖动竖线，看每一段在喂什么；最后几段太短，按一下“放大末段”才看得清：</p></section>
<figure data-viz="mix"></figure>
<section class="part gut"><h2>为什么不从头就喂好的</h2>
<p>最直接的原因是不够。高质量的数学、代码、推理材料只有几百亿到几千亿词元，填不满十几万亿的航程。从头掺到尾，每一口里只有一点点；反复喂，又会背下来。</p>
<p>那么，只有这么多好料，放在哪一段最值？做个试验。挑出 20 首诗当作“好料”，一共只喂 900 口，其余时间喂别的诗。三种放法，喂的遍数完全相同：</p></section>
<figure data-viz="when"></figure>
<section class="part gut"><h2>放在开头最亏</h2>
<p>最前面喂的，学得快，忘得也快。后面几百步没人再提，那批诗的损失从 0.36 一路爬回到 1.1。均匀撒开和放在最后，都要好得多。</p>
<p>我们的小模型太小，均匀撒开还略胜一筹。真实的大模型要多权衡一件事：好料既要在全程撒一点，让它始终有机会练；最后又要浓度够高，因为<b>靠岸时学的东西，后面没有人来冲淡</b>。所以公开的配方都是两头兼顾：一路都有，末段加浓。</p>
<p>Llama 3 用一个办法来挑哪些小数据集值得放进末段：拿一个只练到一半的 8B 模型，用 400 亿词元收尾，其中三成换成要考察的数据，看成绩涨多少。用这种方式收尾，8B 模型在 GSM8K 和 MATH 两套数学题的验证集上分别提高了 24.0% 和 6.4%。但放到 405B 上，几乎没有差别。小模型的结论不能全信，这又是一例。</p></section>
<section class="part gut"><h2>停得准不准，看步子大小</h2>
<p>末段还有一件必做的事，把学习率降到 0。为什么不降不行？设谷底附近是个碗，曲率是 $a$，每一步的梯度里混着抽样带来的抖动 $\varepsilon$，方差 $\sigma^2$。</p>
<ul class="steps"><li><span>离谷底的距离记作 x，走一步：</span>$$\pa{x}\leftarrow \pa{x}-\eta\,(a\pa{x}+\er{\varepsilon})=(1-\eta a)\,\pa{x}-\eta\,\er{\varepsilon}$$</li><li><span>走得足够久，进来的抖动和缩掉的抖动打平，方差不再变：</span>$$\operatorname{Var}=(1-\eta a)^2\operatorname{Var}+\eta^2\sigma^2$$</li><li><span>解出来。η 很小时，分母里的 ηa 可以忽略：</span>$$\operatorname{Var}=\frac{\eta\,\sigma^2}{a\,(2-\eta a)}\approx\frac{\eta\,\sigma^2}{2a}$$</li><li><span>多亏的损失是 ½ a 乘方差：</span>$$\er{L}-L_{\min}\approx\frac{\eta\,\sigma^2}{4}$$</li></ul>
<p class="read">只要还在走，就一直在谷底附近晃，晃得多高和步子大小成正比。想停在谷底，只能把步子收到 0。</p>
<h3>还有一个不用减速的办法</h3>
<p>既然是晃，有时偏左，有时偏右，那就从同一个起点派出 k 支队伍，各走各的，最后把 k 份参数直接取平均。偏差互相抵消，方差除以 k，多亏的损失也除以 k：</p>
<div class="eq">$$\bar{\pa{\theta}}=\frac1k\sum_{i=1}^{k}\pa{\theta_i}\qquad\Rightarrow\qquad \er{\bar L}-L_{\min}\approx\frac1k\cdot\frac{\eta\,\sigma^2}{4}$$</div>
<p>注意，平均的是权重本身，不是答案。平均完还是一个模型，用起来不多花一分钱。这样得到的叫<dfn>模型汤</dfn>。下面是真实的地形，三个角是三支队伍的终点：</p></section>
<figure data-viz="soup"></figure>
<section class="part gut"><h2>喝汤的人很多</h2>
<ul><li><b>Llama 3</b> 在学习率降到 0 的最后一段里，把沿途存档取平均，作为最终的底座。</li><li><b>OLMo 2</b> 的 13B 和 32B，末段换不同的数据顺序跑四次，四份权重平均。末段一共只占全部计算量的 5% 到 10%。</li><li><b>OLMo 3</b> 的 32B 末段用两个随机种子各跑一次再平均，数学类题目涨了 1.6 到 2.9 分。同样的办法用在 7B 上却没有好处。</li></ul>
<p>有个前提：它们得从同一个起点出发，走得不太远，还在同一个谷里。两个从头各自训练的模型，拿来平均只会得到一堆废数。</p></section>
<section class="part gut"><h2>再学会读长文章</h2>
<p>前面十几万亿词元，每段只有 4096 个词元左右。为什么不从一开始就读长的？注意力要两两比较，段长翻 4 倍，这部分的活就要 16 倍。而真正需要很长上下文才能猜准的字并不多，先用短的把本事练出来，最后再加长，便宜得多。</p>
<p>麻烦出在座位号上。第 9 章讲过，旋转位置编码让每个向量带着一组指针，像很多只快慢不同的钟，离得越远，指针转过的角度越大。快的钟早就转了无数圈，什么角度都见过；最慢的钟，读完 4096 个词元还没转满一圈。</p>
<p>现在忽然要它读 16384 个词元，慢钟会转到训练时从没到过的角度上去，模型不知道那是什么意思：</p></section>
<figure data-viz="stretch"></figure>
<section class="part gut"><h2>三种调钟的办法</h2>
<ul><li><b>全部拨慢。</b>把座位号统一除以 4，第 16384 位假装是第 4096 位。没见过的角度没有了，可是相邻两个字的夹角也只剩四分之一，近处的先后变得难以分辨。</li><li><b>换一个更大的底数。</b>除了最快的几只，其他钟都变慢，越慢的拨得越多。Qwen3 从 1 万提到 100 万，SmolLM3 从 150 万提到 500 万，都是这种。</li><li><b>分别对待（YaRN）。</b>一只钟在原来的长度里转过几圈？转了很多圈的，任何角度都见过，不必动；一圈都没转满的，才需要拨慢；中间的按比例过渡：</li></ul>
<div class="eq">$$\da{\theta_i'}=\Bigl(\frac{1-\gamma_i}{s}+\gamma_i\Bigr)\da{\theta_i},\qquad \gamma_i=\operatorname{clip}\Bigl(\frac{r_i-1}{32-1},\,0,\,1\Bigr),\qquad r_i=\frac{\text{原来的长度}\times\theta_i}{2\pi}$$</div>
<p class="read">s 是要加长到几倍，r 是这只钟原来转了几圈。转满 32 圈的一动不动，一圈不到的放慢 s 倍。</p>
<p>拨完钟，还要用长文章再练一小段，让模型适应。花费不多：DeepSeek-V3 分两次，每次只走 1000 步，从 4 千加到 3.2 万，再到 12.8 万；SmolLM3 用了 1000 亿词元，不到全程的 1%。再往外，就靠 YaRN 在使用时直接外推，不用训练。</p></section>
<section class="part gut"><h2>一个公开的坑</h2>
<div class="note"><p>聊天模板和特殊词元是第 21 章的内容，这里先记住结论。</p></div>
<p>末段常常会掺一点问答和思考记录，好让后面的训练更省力。OLMo 3 的团队起初连聊天用的特殊词元也一起放了进去，结果底座模型写着写着就自己冒出这些符号，GSM8K 数学题从 49.4 分掉到 0 分。换成普通换行来分隔，就没事了。</p>
<p>原因不难想：这几个词元在十几万亿词元的正航里从没出现过，它们的嵌入向量还是随机的，忽然之间却变得极其常见。所以现在的做法是：<b>内容可以提前掺，特殊词元留到后训练再用。</b></p></section>
<section class="part gut"><h2>五份公开的收尾方案</h2>
<div class="scroll wide"><table><thead><tr><th></th><th>主体</th><th>末段加浓</th><th>加长上下文</th></tr></thead><tbody>
<tr><td>DeepSeek-V3</td><td>14.3 万亿</td><td>最后 5000 亿用很小的固定学习率</td><td>两次各 1000 步，到 12.8 万（YaRN）</td></tr>
<tr><td>Qwen3</td><td>30 万亿以上</td><td>约 5 万亿，科学、代码、推理与合成数据</td><td>几千亿，每段 3.2 万，底数改成 100 万</td></tr>
<tr><td>Kimi K2</td><td>15.5 万亿</td><td>4000 亿，每段 4096</td><td>600 亿，每段 3.2 万，再用 YaRN 到 12.8 万</td></tr>
<tr><td>SmolLM3</td><td>10 万亿</td><td>1.1 万亿，边喂边降学习率</td><td>1000 亿，4 千到 3.2 万到 6.4 万</td></tr>
<tr><td>OLMo 3 32B</td><td>5.5 万亿</td><td>1000 亿，跑两次取平均</td><td>1000 亿，8 千到 6.5 万</td></tr></tbody></table></div>
<p>到这里，预训练才算真正结束，得到一个底座模型。它读过人类写下的大半文字，却还不会好好回答一个问题。下一卷，从江岸出发。</p></section>
<section class="part gut"><h2>代码</h2><p>用一个带抖动的碗验证上面两条推导：多亏的损失和学习率成正比；k 份平均，再除以 k。</p><div class="wide" data-code="floor"></div></section>`,
  sum: ['预训练是分段喂的：主体靠量，末段换成少而精的数学、代码和问答。早喂的会忘，最后喂的没人来冲淡。', '步子不停，就永远在谷底附近晃。把学习率降到 0，或者把几条航线的权重取平均，都能停得更低。', '读长文章的能力放到最后再加：把位置编码里的慢钟拨慢，再用长文章练不到百分之一二的词元。'],
  quiz: { q: '把两个从同一个起点出发、只是数据顺序不同的模型，权重直接取平均。会得到什么？', opts: ['一个大小不变、通常略好一点的模型', '一个参数多一倍的模型', '一堆没有意义的数'], right: 0, why: '两者离得不远，偏差的方向又各不相同，平均以后互相抵消，更接近谷底。如果是两个从头各自训练的模型，每个神经元的分工都对不上，平均出来才是废数。' },
  viz: {
    mix(el) {
      const { stage, view, S, seg, nums, num, cn, clamp, tween, range, btn, row } = LLM, K = [['网页', 'qing'], ['书刊论文', 'ink2'], ['代码', 'lv'], ['数学', 'huang'], ['问答与思考', 'zhu']];
      const M = {
        smol: ['SmolLM3 3B', [['正航', 8, [85, 0, 12, 3, 0]], ['第二段', 2, [75, 0, 15, 10, 0]], ['收尾', 1.1, [63, 0, 24, 13, 0]]], '收尾那段的代码和数学里，已经混进了带推理过程的问答，手册里没有单列比例。'],
        olmo: ['OLMo 3 7B', [['正航', 5.93, [76.1, 14.5, 6.9, 2.5, 0]], ['末段', .1, [27.5, 5, 20, 19.2, 28.3]]], '末段的 28.3% 里，问答占 13.9%，思考记录占 8.3%，指令占 6.1%。它们几乎都是合成的。']
      };
      const s = stage(el, { wide: true, title: '一路上的口粮', hint: '横向是读过的词元，纵向是各种数据的占比，数字来自公开的配方表。' }); let k = 'smol', x = .5, z = 0;
      const tot = () => M[k][1].reduce((a, q) => a + q[1], 0), cut = () => (tot() - M[k][1].at(-1)[1]) / tot(), U = t => { const c = cut(), zc = .32, c1 = c + (zc - c) * z; return t < c ? t / c * c1 : c1 + (t - c) / (1 - c) * (1 - c1); }, iU = u => { const c = cut(), c1 = c + (.32 - c) * z; return u < c1 ? u / c1 * c : c + (u - c1) / (1 - c1) * (1 - c); };
      const v = view(s, { h: w => w < 640 ? 320 : 360, label: '数据配比', draw(w, h) { const T = tot(), L = 8, W = w - 16, X = t => L + U(t) * W, y0 = 34, H = h - 82, st = M[k][1]; let a = 0, o = ''; st.forEach(([n, d, p], i) => { const xa = X(a / T), xb = X((a + d) / T); let y = y0; p.forEach((q, j) => { const hh = H * q / 100; if (!q) return; o += S.r(xa, y, xb - xa + .6, hh, 'f-' + K[j][1], j === 1 ? 'opacity=".75"' : ''); const wd = xb - xa, nm = K[j][0], pc = num(q, q % 1 ? 1 : 0) + '%', cx = (xa + xb) / 2, cy = y + hh / 2 + 5, tc = 'mid sm b ' + (K[j][1] === 'huang' ? 'f-dk' : 'f-paper'); if (hh > 20 && wd > nm.length * 14 + 46) o += S.t(cx, cy, nm + ' ' + pc, tc); else if (hh > 42 && wd > nm.length * 14 + 6) o += S.t(cx, cy - 9, nm, tc) + S.t(cx, cy + 9, pc, tc); else if (hh > 20 && wd > 46) o += S.t(cx, cy, pc, tc); y += hh; }); if (i) o += S.l(xa, y0 - 4, xa, y0 + H + 4, 's-stage', 3); if (xb - xa > 40) o += S.t((xa + xb) / 2, 22, n, 'mid b'); if (xb - xa > 60 || i === 0) o += S.t((xa + xb) / 2, y0 + H + 20, d >= 1 ? num(d, d % 1 ? 1 : 0) + ' 万亿' : num(d * 1e4, 0) + ' 亿', 'mid sm f-ink2'); a += d; }); const xx = X(x); return o + S.l(xx, y0 - 8, xx, y0 + H + 8, 's-ink', 2.5) + S.l(xx, y0 - 8, xx, y0 + H + 8, 's-paper', 1) + S.knob(xx, y0 + H + 30, 'ink', 'x', '读到哪里') + S.t(clamp(xx, 60, w - 60), h - 0, '', ''); }, drag: { x: mv, bg: mv }, key: (_, d) => { x = clamp(iU(clamp(U(x) + d * .02, 0, 1)), 0, 1); up(); } });
      function mv(X) { x = clamp(iU(clamp((X - 8) / (v.w - 16), 0, 1)), 0, 1); up(); }
      const N = nums(s, [['t', '已经读了'], ['m', '其中数学'], ['c', '其中代码'], ['q', '其中问答与思考']]), zs = seg(s, { label: '横轴', opts: [[0, '按词元数'], [1, '放大末段']], value: 0, on: g => { const a = z; tween(700, u => { z = a + (g - a) * u; v.draw(); }); } }); seg(s, { label: '哪一份配方', opts: Object.entries(M).map(([a, m]) => [a, m[0]]), value: k, on: g => { k = g; up(); } });
      const up = () => { const T = tot(), t = x * T, st = M[k][1]; let a = 0, i = 0; const g = [0, 0, 0, 0, 0], all = [0, 0, 0, 0, 0]; st.forEach(([, d, p], j) => { const r = clamp(t - a, 0, d); p.forEach((q, e) => { g[e] += r * q / 100; all[e] += d * q / 100; }); if (t > a) i = j; a += d; }); const c = y => y < 1e-4 ? '0' : cn(y * 1e12, y >= 1 ? 1 : 0); N({ t: c(t), m: c(g[3]), c: c(g[2]), q: c(g[4]) }); v.draw(); const L = st.at(-1), sh = L[1] / T, ms = L[1] * L[2][3] / 100 / all[3], cs = L[1] * L[2][2] / 100 / all[2]; s.say(i < st.length - 1 ? `现在在“${st[i][0]}”这一段。主体部分以网页为主，什么都读。` : `最后这一段只占全部词元的 ${num(sh * 100, 1)}%，却贡献了全部数学的 ${num(ms * 100, 0)}%、全部代码的 ${num(cs * 100, 0)}%。${M[k][2]}`); }; up(); void zs; void range; void btn; void row;
    },
    when(el) {
      const { stage, view, S, axes, seg, nums, player, need, num, clamp } = LLM, NM = { early: '全放在前三分之一', even: '全程均匀撒开', late: '全放在后三分之一' }, K = { early: 'zhu', even: 'lv', late: 'qing' }, s = stage(el, { wide: true, title: '20 首好诗，什么时候喂', hint: '真实训练，900 步。粗线是这 20 首的损失，色带标出喂它们的时段，灰线是其余的诗。' }); let D = null, cur = 'early', T = 0;
      const v = view(s, { h: w => clamp(w * .42, 300, 400), label: '好料放在哪一段', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const a = axes({ w, h, l: 34, r: 60, x: [0, 900], y: [0, 8.2], yt: [0, 2, 4, 6, 8], xt: [0, 300, 600, 900], fx: x => x + (w < 480 ? '' : ' 步'), yl: '损失' }), cut = k => { const q = D[k], i = q.findIndex(p => p[0] > T), z = q.filter(p => p[0] <= T); if (i > 0) { const [p, r] = [q[i - 1], q[i]], f = (T - p[0]) / (r[0] - p[0]); z.push(p.map((y, j) => y + (r[j] - y) * f)); } return z; }, P = (z, j) => S.path(z.map(p => [a.X(p[0]), a.Y(Math.min(p[j], 8.2))])); let o = ''; const [x0, x1] = cur === 'even' ? [0, 900] : cur === 'early' ? [0, 300] : [600, 900]; o += S.r(a.X(x0), a.t, a.X(x1) - a.X(x0), h - a.t - a.b, 'f-' + K[cur], `opacity="${cur === 'even' ? .1 : .22}"`) + a.svg; const z = cut(cur); const end = T >= 900, E = Object.keys(NM).map(k => [k, a.Y(D[k].at(-1)[1]) + 5]).sort((p, q) => q[1] - p[1]); E.forEach((e, i) => { e[1] = Math.min(e[1], i ? E[i - 1][1] - 17 : a.Y(0) + 1); }); if (end) for (const [k, y] of E) o += (k === cur ? '' : S.p(P(D[k], 1), `s-${K[k]} f-none`, 1.6, 'opacity=".65"')) + S.t(a.X(900) + 12, y, num(D[k].at(-1)[1], 2), `${k === cur ? 'b halo' : 'sm'} f-${K[k]}`); o += S.p(P(z, 2), 's-ink2 f-none', 2) + S.p(P(z, 1), `s-${K[cur]} f-none`, 4.5); const L = z.at(-1); return o + S.c(a.X(L[0]), a.Y(Math.min(L[1], 8.2)), 6.5, 'f-' + K[cur]) + (end ? '' : S.t(a.X(L[0]) + 10, a.Y(Math.min(L[1], 8.2)) - 8, num(L[1], 2), `b halo f-${K[cur]}`)); }, drag: { bg: X => { pl.stop(); pl.go(clamp((X - 34) / (v.w - 94) * 3, 0, 3)); } }, key: (_, d) => pl.go(clamp(pl.t + d * .1, 0, 3)) });
      const N = nums(s, [['m', '这 20 首最低学到', 'er'], ['e', '靠岸时还剩', 'er'], ['g', '其余的诗']]); seg(s, { label: '放在哪一段', opts: Object.entries(NM), value: cur, on: k => { cur = k; up(); pl.go(0); pl.run(); } });
      const pl = player(s, { n: 3, sec: 2, hold: .5, auto: false, on: t => { T = t * 300; v.draw(); }, cap: k => k === 0 ? '三种放法，从同一组随机参数出发，喂的遍数完全相同。' : { early: ['', '开头三百步猛喂，这 20 首学得飞快，损失降到 0.36。', '不再喂了。其余的诗继续学，这 20 首一点点被冲淡。', '靠岸时，损失爬回到 1.11。早学的，忘了一大半。'], even: ['', '每一口都掺一点，学得不快不慢。', '跟着大部队一起往下走。', '一直有人提醒，没有忘。最后停在 0.25，和别的诗一样牢。'], late: ['', '先不喂。对没见过的诗，模型越来越自信地猜错，损失反而往上爬。', '还是不喂，损失冲到 7.8。第 14 章讲过，这叫过拟合。', '最后三百步猛喂，直线下坠到 0.54。学习率这时已经很小，没来得及学透。'] }[cur][k] });
      const up = () => { if (!D) return; const d = D[cur]; N({ m: num(Math.min(...d.map(p => p[1])), 2), e: num(d.at(-1)[1], 2), g: num(d.at(-1)[2], 2) }); v.draw(); };
      s.onshow = () => need('data/pre.js').then(() => { D = PRE.order; up(); pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。'));
    },
    soup(el) {
      const { stage, split, canvas, view, S, axes, relief, html, slider, btn, row, nums, need, num, clamp, range, tween } = LLM, s = stage(el, { wide: true, title: '三支队伍的终点，和它们中间', hint: '左图是真实的损失地形，切面正好穿过三支队伍的终点。拖动圆点，它的权重就是三个终点按距离远近混合出来的。右图是训练过程：四条细线各走 120 步，学习率不变。' }), [A, B] = split(s, 'two'), ov = html('<div class="ov"></div>'); A.append(ov); let D = null, map = null, p = [1 / 3, 1 / 3], k = 4;
      const H = w => clamp(w * .84, 300, 440), geo = (w, h) => { const [aa, ab, bb] = D.shape, a = Math.sqrt(aa), ex = ab / a / a, ey = Math.sqrt(bb - ab * ab / aa) / a, c = [[-.5, -.5], [1.5, -.5], [1.5, 1.5], [-.5, 1.5]].map(([u, v]) => [u + ex * v, ey * v]), x0 = Math.min(...c.map(q => q[0])), x1 = Math.max(...c.map(q => q[0])), y0 = Math.min(...c.map(q => q[1])), y1 = Math.max(...c.map(q => q[1])), g = Math.min((w - 8) / (x1 - x0), (h - 8) / (y1 - y0)), ox = (w - g * (x1 - x0)) / 2 - g * x0, oy = (h + g * (y1 - y0)) / 2 + g * y0; return { P: (u, v) => [ox + g * (u + ex * v), oy - g * ey * v], I: (x, y) => { const v = (oy - y) / g / ey; return [(x - ox) / g - ex * v, v]; } }; };
      const L = (u, v) => { const X = clamp((u + .5) * 6, 0, 11.9999), Y = clamp((v + .5) * 6, 0, 11.9999), i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, P = D.plane; const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), R = q => { const r = P[clamp(q, 0, 12)], G = z => r[clamp(z, 0, 12)]; return cr(G(i - 1), G(i), G(i + 1), G(i + 2), f); }; return cr(R(j - 1), R(j), R(j + 1), R(j + 2), g); };
      const cv = canvas(s, { into: ov, h: H, label: '真实损失地形', draw(g, w, h) { if (!D) return; const G = geo(w, h), key = w + '|' + h + LLM.isNight(); if (map?.key !== key) { map = relief(w, h, (x, y) => { const [u, v] = G.I(x, y); return clamp((L(u, v) - .222) / .8, 0, 1) ** .5; }, 20); map.key = key; } g.save(); g.beginPath(); [[-.5, -.5], [1.5, -.5], [1.5, 1.5], [-.5, 1.5]].forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](...G.P(u, v))); g.clip(); g.drawImage(map, 0, 0, w, h); g.restore(); } });
      const v = view(s, { into: ov, h: H, label: '在三个终点之间移动', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const G = geo(w, h), a = G.P(0, 0), b = G.P(1, 0), c = G.P(0, 1), q = G.P(...p), hl = 'style="paint-order:stroke;stroke:var(--paper);stroke-width:4px;stroke-linejoin:round"'; let o = S.p(S.path([a, b, c]) + 'Z', 's-ink f-none', 1.5, 'stroke-dasharray="6 5"') + [a, b, c].map(z => S.l(z[0], z[1], q[0], q[1], 's-ink', 1.2, 'opacity=".55"')).join(''); [[a, '一', L(0, 0), -12, 20, 'end '], [b, '二', L(1, 0), 12, 20, ''], [c, '三', L(0, 1), 0, -16, 'mid ']].forEach(([z, n, l, dx, dy, an]) => { o += S.r(z[0] - 6, z[1] - 6, 12, 12, 'f-paper s-ink', `stroke-width="2.5" transform="rotate(45 ${z[0]} ${z[1]})"`) + S.t(z[0] + dx, z[1] + dy, `${n}队 ${num(l, 3)}`, an + 'sm b', hl); }); return o + S.knob(q[0], q[1], 'huang', 'p', '混合的位置') + S.t(q[0] + 18, q[1] + 5, num(L(...p), 3), 'b lg', hl); }, drag: { p: mv, bg: mv }, key: (_, dx, dy) => { p = [clamp(p[0] + dx * .04, -.5, 1.5), clamp(p[1] + dy * .04, -.5, 1.5)]; up(); } });
      function mv(x, y) { if (!D) return; const q = geo(v.w, v.h).I(x, y); p = q.map(z => clamp(z, -.5, 1.5)); up(); }
      const v2 = view(s, { into: B, h: H, label: '四条航线、平均与退火', draw(w, h) { if (!D) return ''; const lo = .215, hi = Math.max(D.start, ...D.runs.flat()) + .008, a = axes({ w, h, l: 44, r: 92, x: [0, 120], y: [lo, hi], yt: range(5, i => +(.22 + i * .02).toFixed(2)).filter(t => t < hi), fy: t => num(t, 2), xt: [0, 60, 120], fx: t => t + ' 步', yl: '损失（全部 211 首）' }), P = r => S.path(r.map((y, i) => [a.X(i * 10), a.Y(y)])), e = D.mean[k - 1]; return a.svg + D.runs.map((r, i) => S.p(P(r), 's-ink2 f-none', i < k ? 2.6 : 1.4, i < k ? '' : 'opacity=".45"')).join('') + S.p(P(D.anneal), 's-qing f-none', 4) + S.l(a.X(120) - 2, a.Y(e), a.X(120) + 16, a.Y(e), 's-huang', 5) + S.t(a.X(120) + 20, a.Y(e) + (k === 4 ? 20 : k === 3 ? 18 : 12), `${k} 份平均`, 'sm b f-huangk') + S.t(a.X(120) + 20, a.Y(D.anneal.at(-1)) - 4, '步子降到 0', 'sm b f-qing') + S.t(a.X(120) + 6, a.Y(.2445), '四支队伍', 'sm f-ink2'); } });
      const N = nums(s, [['l', '圆点处的损失', 'er'], ['m', '平均之后', 'er'], ['a', '学习率降到 0', 'er']]); slider(s, { label: '把几支队伍的权重取平均', min: 1, max: 4, step: 1, value: 4, k: 'huang', fmt: x => x + ' 份', on: x => { k = x; up(); } }); const r = row(s); btn(r, '回到正中间', () => { const a = p; tween(500, u => { p = a.map(z => z + (1 / 3 - z) * u); up(); }); }, 'go'); btn(r, '走到一队的终点', () => { const a = p; tween(500, u => { p = a.map(z => z * (1 - u)); up(); }); });
      const up = () => { v.draw(); v2.draw(); if (!D) return; N({ l: num(L(...p), 3), m: num(D.mean[k - 1], 3), a: num(D.anneal.at(-1), 3) }); s.say(k === 1 ? '只有一支队伍，就是它自己的终点：在谷底附近晃，停在 0.238。' : `${k} 份权重取平均，损失降到 ${num(D.mean[k - 1], 3)}。${k === 4 ? '和老老实实把学习率降到 0 几乎一样。' : ''}三个终点围成一个差不多等边的三角形，说明它们各自往不同的方向偏，谷底就在中间。`); };
      s.onshow = () => need('data/pre.js').then(() => { D = PRE.soup; cv.draw(); up(); }, () => s.say('没能取到训练记录，请刷新再试。')); s.say('正在取训练记录……');
    },
    stretch(el) {
      const { stage, view, S, slider, seg, nums, btn, row, num, clamp, range, loop } = LLM, n = 32, L0 = 4096, s4 = 4, th = range(n, i => 10000 ** (-(i * 2) / 64)), r = th.map(t => L0 * t / (2 * Math.PI)), s = stage(el, { wide: true, title: '32 只快慢不同的钟', hint: '每只钟是一组维度，左上最快，右下最慢。绿色扇形是训练时（最多 4096 个词元）转到过的角度，指针是现在这个位置的角度。指针变红，表示转到了从没见过的地方。外圈变黄，表示这只钟被拨慢了。' });
      const F = { none: ['不改', i => th[i]], pi: ['全部拨慢 4 倍', i => th[i] / s4], abf: ['底数换成 100 万', i => 1e6 ** (-(i * 2) / 64)], yarn: ['YaRN', i => { const g = clamp((r[i] - 1) / 31, 0, 1); return ((1 - g) / s4 + g) * th[i]; }] }; let how = 'none', m = 16384;
      const bad = i => r[i] < 1 && m * F[how][1](i) > L0 * th[i] * 1.0001, slow = i => th[i] / F[how][1](i);
      const v = view(s, { h: w => { const c = w < 640 ? 6 : 8; return Math.ceil(n / c) * Math.min(108, w / c); }, label: '位置编码的钟', draw(w) { const c = w < 640 ? 6 : 8, g = Math.min(108, w / c), R = g * .38, ox = (w - g * c) / 2; return range(n, i => { const x = ox + g * (i % c + .5), y = g * (Math.floor(i / c) + .5), a = m * F[how][1](i), b = bad(i), sl = slow(i), pt = (q, k) => [x + Math.sin(q) * R * k, y - Math.cos(q) * R * k], ar = Math.min(L0 * th[i], 2 * Math.PI); let o = S.c(x, y, R, 'f-paper'); if (ar >= 2 * Math.PI - 1e-3) o += S.c(x, y, R, 'f-lv', 'opacity=".32"'); else { const e = pt(ar, 1); o += S.p(`M${x} ${y}L${x} ${y - R}A${R} ${R} 0 ${ar > Math.PI ? 1 : 0} 1 ${e[0].toFixed(2)} ${e[1].toFixed(2)}Z`, 'f-lv', 0, 'opacity=".32"'); } o += S.c(x, y, R, `f-none ${sl > 1.02 ? 's-huang' : 's-ink'}`, `stroke-width="${sl > 1.02 ? 2 + Math.min(4, sl) : 1.5}"`); const e = pt(a % (2 * Math.PI), .86); return o + S.l(x, y, e[0], e[1], b ? 's-zhu' : 's-ink', b ? 4 : 2.5) + S.c(x, y, 3, b ? 'f-zhu' : 'f-ink'); }).join(''); } });
      const N = nums(s, [['b', '转到没见过的角度', 'er'], ['c', '相邻两字的夹角变了'], ['p', '现在读到第几个词元', 'da']]); seg(s, { label: '怎么调钟', opts: Object.entries(F).map(([k, f]) => [k, f[0]]), value: how, on: k => { how = k; up(); } }); const sl = slider(s, { label: '读到第几个词元（训练时最多 4096）', min: 0, max: 16384, step: 32, value: m, k: 'qing', fmt: x => x, on: x => { m = x; lp.stop(); up(); } }), rw = row(s), lp = loop(s, dt => { m = Math.min(16384, m + dt * 2600); sl.set(Math.round(m / 32) * 32); up(); if (m >= 16384) return false; }); btn(rw, '从头读一遍', () => { m = 0; if (LLM.calm) { m = 16384; sl.set(m); up(); } else lp.start(); }, 'go');
      const up = () => { v.draw(); const b = range(n).filter(bad).length, c = range(n).filter(i => slow(i) > 1.02).length; N({ b: b + ' 只', c: c + ' 只', p: Math.round(m) }); s.say(how === 'none' ? (b ? `读到第 ${Math.round(m)} 个词元，有 ${b} 只慢钟转进了从没见过的角度，模型认不出这是多远。` : m <= L0 ? '在训练时的长度以内，一切正常。' : '刚刚越过边界。') : how === 'pi' ? '没有一只钟越界，可是每一只都被拨慢了，连最快的那只也是。相邻两个字的夹角只剩四分之一，近处变糊。' : how === 'abf' ? '最快的几只几乎没动，越慢的拨得越多。中间的钟都变了，要多练一会儿才能适应。' : `转过 32 圈以上的快钟原封不动，只有慢钟被拨慢，正好不越界。${c} 只动过，近处的先后照样清楚。`); }; up();
    }
  },
  code: { floor: `import numpy as np
rng = np.random.default_rng(0)
a, sigma, steps = 1.0, 1.0, 600               # 碗的曲率，梯度抖动的大小

def finish(eta, crews):                       # crews 支队伍从同一点出发，各走各的
    x = np.zeros(crews)
    for _ in range(steps):
        x -= eta * (a * x + sigma * rng.normal(size=crews))
    return x

def loss(x): return 0.5 * a * np.mean(x ** 2) # 谷底的损失是 0

print("学习率   实测多亏   公式 ησ²/4")
for eta in (0.2, 0.1, 0.05, 0.025):
    print(f"{eta:<8} {loss(finish(eta, 20000)):.5f}   {eta * sigma**2 / (2 * (2 - eta * a)):.5f}")

print("平均几份   实测多亏")
x = finish(0.1, 20000)
for k in (1, 2, 4, 8):
    print(f"{k:<9} {loss(x.reshape(-1, k).mean(1)):.5f}")` }
});
