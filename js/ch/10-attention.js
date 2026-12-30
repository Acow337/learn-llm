LLM.chapter({
  id: 'attention', vol: 2, title: '让字与字互相打听', topic: '自注意力', ask: '同一个“它”，怎么知道指的是猫还是鱼？',
  html: String.raw`
<section class="part gut"><h2>查表查不出上下文</h2>
<p>“小猫没吃鱼，因为它不饿。”这个“它”是猫。只改最后一个词：“小猫没吃鱼，因为它不新鲜。”这回“它”成了鱼。</p>
<p>可是嵌入表里“它”只有一行，两句话查出来的向量一模一样。要理解“不饿”说的是谁，模型必须<b>回头去看前面的字</b>，挑出相关的，把它们的信息取过来。</p>
<p>最粗暴的办法是把前面所有字的向量取平均。但这样“因为”和“小猫”分量相同，有用的信息被稀释了。我们要的是<b>加权平均</b>，而且权重要由内容决定：相关的多取，无关的少取。这就是<dfn>注意力</dfn>（attention）。</p></section>
<section class="part gut"><h2>每个字带三样东西</h2>
<div class="note"><p>像一本模糊的字典：普通字典要求词条完全一致才能查到，注意力按相似程度，每条都取一点。</p></div>
<p>让每个字的向量 $\da{x}$ 分别乘三张训练出来的表，变出三个用途不同的向量：</p>
<ul><li><b>查询</b> $\da{q}=\da{x}\pa{W_Q}$（query）：我在找什么？</li><li><b>键</b> $\da{k}=\da{x}\pa{W_K}$（key）：我是什么，谁该来找我？</li><li><b>值</b> $\da{v}=\da{x}\pa{W_V}$（value）：选中我，我能给你什么？</li></ul>
<p>相不相关，用第 3 章的点积来量：我的查询和你的键方向越一致，分数越高。再用第 6 章的 softmax 把分数变成加起来等于 1 的权重，最后按权重把值加起来：</p>
<div class="eq">$$\pr{a_{ij}}=\operatorname{softmax}_j\!\left(\frac{\da{q_i}\cdot\da{k_j}}{\sqrt{d_k}}\right),\qquad \da{o_i}=\sum_{j\le i}\pr{a_{ij}}\,\da{v_j}$$</div>
<p class="read">第 i 个字对第 j 个字的注意力，等于匹配分过一遍 softmax；第 i 个字的收获，是前面每个字的值按注意力加权相加。</p>
<p>拖动查询箭头，看注意力怎么在字之间流动（键的位置是手工摆的，示意）：</p></section>
<figure data-viz="seek"></figure>
<section class="part gut"><h2>写成矩阵，一次算完整句</h2>
<p>把所有字的查询、键、值各自叠成矩阵，整句话的注意力就是一行公式。它可能是过去十年里被引用最多的公式之一：</p>
<div class="eq">$$\operatorname{Attention}(\da{Q},\da{K},\da{V})=\pr{\operatorname{softmax}}\!\left(\frac{\da{Q}\da{K}^{\top}}{\sqrt{d_k}}\right)\da{V}$$</div>
<p>拆开看，每一步都是前面学过的东西。下面的数字来自本站小模型第 1 层的一个头，正在读“白日依山”，准备猜下一个字：</p></section>
<figure data-viz="flow"></figure>
<section class="part gut"><h2>为什么要除以 √d</h2>
<p>假设 $\da{q}$ 和 $\da{k}$ 的每一维都是互相独立、均值 0、方差 1 的随机数。点积是 $d$ 项相加：</p>
<ul class="steps"><li>每一项的均值是 0，方差是 1$$\mathbb{E}[q_ik_i]=\mathbb{E}[q_i]\,\mathbb{E}[k_i]=0,\qquad \operatorname{Var}(q_ik_i)=\mathbb{E}[q_i^2]\,\mathbb{E}[k_i^2]=1$$</li>
<li>独立的随机数相加，方差也相加$$\operatorname{Var}(\da{q}\cdot\da{k})=d,\qquad\text{典型大小}\approx\sqrt{d}$$</li></ul>
<p>维数越高，分数的起伏越大。分数一悬殊，softmax 就把几乎全部权重给了第一名。回忆第 6 章，押注接近 100% 或 0% 时，推力 $\pr{p}(1-\pr{p})$ 接近 0，梯度就传不回来了。除以 $\sqrt d$ 正好把起伏拉回 1，和维数无关：</p></section>
<figure data-viz="scale"></figure>
<section class="part gut"><h2>不许偷看答案</h2>
<p>训练时，整首诗是一次性摆在模型面前的。如果写到“白日依山”时能看见后面的“尽”，直接抄就行了，什么也学不到。所以要把“未来”盖住：在 softmax 之前，把所有 $j>i$ 的分数改成 $-\infty$，取指数后正好是 0。这叫<dfn>因果遮罩</dfn>（causal mask）。</p>
<p>它带来一个巨大的好处。因为第 $i$ 个位置只能看到前 $i$ 个字，所以一次前向计算，就同时完成了 T 道互不泄题的练习：看 1 个字猜第 2 个，看 2 个字猜第 3 个……一首 25 个词元的诗就是 25 道题。更早的循环神经网络必须一个字一个字地算，注意力可以整句并行，这正是它能吃下几万亿词元的原因。</p></section>
<section class="part gut"><h2>多几个头，各看各的</h2>
<p>一个字可能同时想打听好几件事：主语是谁、上一句的韵脚是什么、离自己最近的动词是哪个。只有一组 Q、K、V，权重只能有一种分法。所以把 $d$ 维切成 $H$ 份，每份独立做一次注意力，最后拼起来，再乘一张表混合。这叫<dfn>多头注意力</dfn>：</p>
<div class="eq">$$\text{每个头的维数}\;d_k=\frac{d}{H},\qquad \da{O}=[\,\da{o^{(1)}};\dots;\da{o^{(H)}}\,]\,\pa{W_O}$$</div>
<p>切开再拼，总计算量和一个大头几乎相同，等于白得了几个不同的视角。下面是本站小模型 2 层共 8 个头的真实注意力，点任何一个字，看它在看谁：</p></section>
<figure data-viz="heads"></figure>
<section class="part gut"><h2>别过度解读</h2>
<p>本站的小模型在背诗，认出“这是哪一首”就够了，所以很多头只盯着开头几个字，或者每句中间的某个字。这是真实的，也不怎么优雅。</p>
<p>大模型里有些头的分工要清楚得多。有的专看前一个词；有的叫<dfn>归纳头</dfn>（induction head），看到前文出现过“甲后面是乙”，再遇到甲就去把乙抄过来。研究者认为它是大模型能“现学现用”的重要零件之一。但多数头做什么，至今没有简单的说法。</p></section>
<section class="part gut"><h2>代价：长度的平方</h2>
<p>每个字都要和前面每个字打一次分，T 个字就是 $T\times T$ 的表。长度翻倍，计算量变成 4 倍：</p>
<div class="scroll wide"><table><thead><tr><th>上下文长度</th><th class="num">每层每个头要打的分</th><th class="num">相比 1024</th></tr></thead><tbody><tr><td>1024（GPT-2）</td><td class="num">约 105 万</td><td class="num">1 倍</td></tr><tr><td>8192</td><td class="num">约 6711 万</td><td class="num">64 倍</td></tr><tr><td>131072</td><td class="num">约 172 亿</td><td class="num">16384 倍</td></tr></tbody></table></div>
<p>围绕这个平方，工程师想了很多办法。有的改算法的执行方式，结果不变但少搬数据，如 FlashAttention（第 23 章会把它拆开）；有的让几个查询头共用一组键和值，叫<dfn>分组查询注意力</dfn>（GQA），Llama 3 8B 有 32 个查询头，只有 8 组键值；DeepSeek 则把键和值先压缩再存，叫 MLA。后两种主要是为了推理时省内存，第 21 章会算这笔账。</p></section>
<section class="part gut"><h2>二十行写完多头注意力</h2>
<p>最后两行是个小实验：把最后一个字改得面目全非，前面五个字的输出一点没变，说明遮罩没有漏。</p>
<div class="wide" data-code="att"></div></section>`,
  sum: ['每个字发出查询，跟前面每个字的键比对，按匹配程度把它们的值加权取回来。', '除以 √d 是为了让分数的起伏和维数无关，否则 softmax 会饱和，梯度消失。', '遮住未来，一句话就能同时出 T 道题；代价是计算量随长度的平方增长。'],
  quiz: { q: '如果忘了加因果遮罩，训练时会看到什么？', opts: ['损失几乎不下降', '训练损失低得惊人，生成时却一塌糊涂', '没有影响，只是慢一点'], right: 1, why: '模型学会了直接抄后面的答案，训练损失迅速接近 0。生成时后面还没有字可抄，它就什么都不会了。这是新手最常见的错误之一。' },
  viz: {
    seek(el) {
      const { stage, view, S, seg, nums, num, clamp, tween } = LLM, W = ['小猫', '没吃', '鱼', '因为', '它', '不', '饿'], K = [[1.75, .15], [-1, .45], [.75, 1.55], [-1.35, -.6], [.45, -.85], [-.4, -1.35], [-.9, 1.5]], st = { q: [1.5, -.75], last: '饿' }, sm = z => { const m = Math.max(...z), e = z.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b); return e.map(x => x / s); };
      const s = stage(el, { title: '拖动查询，看它在找谁', hint: '下面的平面上，蓝箭头是各个字的键，另一根箭头是最后一个字发出的查询。黄色是注意力权重。' }), A = () => sm(K.map(k => 1.35 * (k[0] * st.q[0] + k[1] * st.q[1])));
      let g; const v = view(s, { h: w => clamp(w * .92, 420, 600), label: '注意力示意', draw(w, h) { const a = A(), n = W.length, cw = w / n, ty = 118, bw = Math.min(66, cw - 6); let o = ''; const cx = i => cw * (i + .5);
          for (let i = 0; i < n - 1; i++) { const x1 = cx(n - 1), x2 = cx(i), H = 22 + (n - 1 - i) * 15; o += `<path d="M${x1} ${ty - 6}C${x1} ${ty - H - 14} ${x2} ${ty - H - 14} ${x2} ${ty - 6}" class="f-none s-huang" stroke-width="${(a[i] * 15 + .6).toFixed(1)}" stroke-linecap="round" opacity="${(.25 + a[i] * .75).toFixed(2)}"/>`; }
          W.forEach((t, i) => { const c = i === n - 1; t = c ? st.last : t; o += S.r(cx(i) - bw / 2, ty, bw, 40, c ? 'f-ink' : 'f-paper s-ink', 'rx="3"') + S.t(cx(i), ty + 27, t, 'mid song ' + (c ? 'f-paper' : ''), `style="font-size:${w < 520 ? 17 : 21}px"`) + S.t(cx(i), ty + 60, num(a[i] * 100, 0) + '%', 'mid b f-huangk'); });
          const y0 = ty + 86, ph = h - y0, X0 = w / 2, Y0 = y0 + ph / 2, k = Math.min(w / 5.6, ph / 4.3); g = { X0, Y0, k }; o += S.l(0, Y0, w, Y0, 's-rule', 1) + S.l(X0, y0, X0, h, 's-rule', 1) + S.t(w, Y0 + (w < 480 ? 20 : -8), '像活物 →', 'end sm f-ink2') + S.t(X0 + 8, y0 + 12, '↑ 像食物', 'sm f-ink2');
          K.forEach((p, i) => { if (i === n - 1) return; const x = X0 + p[0] * k, y = Y0 - p[1] * k; o += S.arrow(X0, Y0, x, y, 'qing', 1.5 + a[i] * 6, `opacity="${.35 + a[i] * .65}"`) + S.t(x + (p[0] > 0 ? 9 : -9), y + (p[1] > 0 ? -6 : 14), W[i], (p[0] > 0 ? '' : 'end ') + 'b f-qing'); });
          const qx = X0 + st.q[0] * k, qy = Y0 - st.q[1] * k; return o + S.arrow(X0, Y0, qx, qy, 'ink', 4.5) + S.knob(qx, qy, 'ink', 'q', '查询向量') + S.t(qx + 18, qy + 5, '查询 q', 'b'); },
        drag: { q(x, y) { st.q = [clamp((x - g.X0) / g.k, -2.3, 2.3), clamp((g.Y0 - y) / g.k, -1.9, 1.9)]; up(); } }, key(_, dx, dy) { st.q = [clamp(st.q[0] + dx * .1, -2.3, 2.3), clamp(st.q[1] + dy * .1, -1.9, 1.9)]; up(); } });
      const go = (t, q) => { st.last = t; const a = st.q; tween(700, u => { st.q = [a[0] + (q[0] - a[0]) * u, a[1] + (q[1] - a[1]) * u]; up(); }); }, sg = seg(s, { label: '最后一个词', opts: [['饿', '……因为它不饿'], ['新鲜', '……因为它不新鲜']], value: '饿', on: t => go(t, t === '饿' ? [1.5, -.75] : [-.35, 1.65]) }), N = nums(s, [['a', '分给小猫', 'pr'], ['b', '分给鱼', 'pr']]); void sg;
      const up = () => { const a = A(); N({ a: num(a[0] * 100, 0) + '%', b: num(a[2] * 100, 0) + '%' }); v.draw(); const i = a.slice(0, 6).indexOf(Math.max(...a.slice(0, 6))); s.say(a[i] > .55 ? `查询正对着“${W[i]}”的键，取回来的主要是“${W[i]}”的信息。` : '查询没有明确指向谁，权重摊得很开，取回来的是一锅混合物。'); }; up();
    },
    flow(el) {
      const { stage, view, S, seg, player, html, heat, num, clamp } = LLM, TK = ['⏎', '白', '日', '依', '山'], st = { t: 0, l: 0, h: 1, r: 4 }; let m = null, D = null;
      const s = stage(el, { wide: true, title: '跟着真实的数字走一遍', hint: '每一行是一个字。⏎ 是开头符号。点中间方阵的任意一行，可以换一个字细看。' }), box = html('<div class="scroll"><div style="min-width:920px"></div></div>'); s.view.append(box);
      const get = () => { m.forward([0, ...POEMS.encode('白日依山')]); const c = m.lc[st.l], o = st.h * 16, T = m.cfg.T, cut = a => Array.from({ length: 5 }, (_, i) => Array.from(a.subarray(i * 64 + o, i * 64 + o + 16))); const Q = cut(c.q), K = cut(c.k); D = { X: Array.from({ length: 5 }, (_, i) => Array.from(c.n1.subarray(i * 64, i * 64 + 64))), Q, K, V: cut(c.v), O: cut(c.o), S: Q.map(q => K.map(k => q.reduce((a, x, j) => a + x * k[j], 0))), A: Q.map((_, i) => Array.from({ length: 5 }, (_, j) => j > i ? 0 : c.a[st.h * T * T + i * T + j])) }; };
      const v = view(s, { into: box.firstElementChild, h: 392, label: '注意力分步计算', draw(w) {
        if (!D) return S.t(0, 40, '正在取训练好的参数……'); const t = st.t, u = (w - 286) / 740, x0 = 30, blk = (M, x, y, cw, rh, k, sc, op = 1) => `<g opacity="${op}">` + M.map((r, i) => r.map((a, j) => `<rect x="${(x + j * cw).toFixed(1)}" y="${y + i * rh}" width="${(cw * .93).toFixed(1)}" height="${rh - 2}" ${heat(a * sc, k)}/>`).join('')).join('') + '</g>', F = (a, b) => clamp((t - a) / (b - a), 0, 1), mx = M => Math.max(...M.flat().map(Math.abs)); let o = '';
        const xw = 200 * u, qx = x0 + xw + 74 * u, qw = 150 * u, sx = qx + qw + 92 * u, cs = 50, ox = sx + cs * 5 + 74 * u, ow = 150 * u, y0 = 92;
        TK.forEach((c, i) => { o += S.t(x0 - 8, y0 + 40 + i * 26 + 18, c, 'end song' + (i === st.r ? ' f-qing' : '')); }); o += S.t(x0, y0 + 26, '输入 X，5×64', 'sm b f-qing') + blk(D.X, x0, y0 + 40, xw / 64, 26, 'qing', 1 / 2.4);
        const f1 = F(0, 1); if (f1 > 0) ['Q', 'K', 'V'].forEach((n, i) => { const y = 24 + i * 126; o += S.arrow(x0 + xw + 8, y0 + 105, x0 + xw + 8 + (qx - x0 - xw - 16) * f1, y0 + 105 + (y + 46 - y0 - 105) * f1, 'lv', 2.5) + S.t((x0 + xw + qx) / 2, (y0 + 105 + y + 46) / 2 + 5, 'W' + `<tspan dy="4" style="font-size:11px">${n}</tspan>`, 'mid b f-lv halo') + `<g opacity="${f1}">` + S.t(qx, y - 6, ['查询 Q，5×16', '键 K，5×16', '值 V，5×16'][i], 'sm b f-qing') + '</g>' + blk(D[n], qx, y, qw / 16, 18, 'qing', 1 / mx(D[n]), f1 * (i === 2 && t > 1.02 && t < 5.02 ? .35 : 1)); });
        const f2 = F(1, 2); if (f2 > 0) { const tt = ['', '', '点积 QKᵀ，5×5', '除以 √16＝4', '盖住未来', '每行 softmax', '每行 softmax'][Math.min(6, Math.ceil(t - .001))]; o += S.t(sx, 44, tt, 'b') + TK.map((c, j) => S.t(sx + cs * (j + .5), 72, c, 'mid song') + S.t(sx - 9, 82 + cs * j + cs / 2 + 6, c, 'end song' + (j === st.r ? ' f-qing' : ''))).join(''); const M = mx(D.S);
          for (let i = 0; i < 5; i++) { o += `<g ${S.hit('r:' + i, '看“' + TK[i] + '”这一行')}>`; for (let j = 0; j < 5; j++) { const k = i * 5 + j, on = f2 * 25 > k, x = sx + j * cs, y = 82 + i * cs, sc = D.S[i][j] / (t > 2.5 ? 4 : 1), fut = j > i, p = D.A[i][j], pp = F(4, 5); let fill = heat(D.S[i][j] / M * .75, 'qing'), tx = num(sc, 1), cl = ''; if (t > 3 && fut) { fill = 'style="fill:var(--stage)"'; tx = t > 4.5 ? '0' : '−∞'; cl = 'f-ink2'; } else if (pp > .5) { fill = `style="fill:color-mix(in oklab,var(--huang) ${(p * 100).toFixed(0)}%,var(--paper))"`; tx = num(p * 100, 0) + '%'; if (p > .58) cl = 'f-dk'; } if (on) o += `<rect x="${x}" y="${y}" width="${cs - 2}" height="${cs - 2}" ${fill}/>` + S.t(x + cs / 2 - 1, y + cs / 2 + 5, tx, 'mid b ' + (cl || (pp <= .5 && Math.abs(D.S[i][j] / M) > .75 ? 'f-paper' : ''))); else o += S.r(x, y, cs - 2, cs - 2, 'f-none s-rule'); } o += '</g>'; }
          o += S.r(sx - 2, 80 + st.r * cs, cs * 5 + 2, cs + 2, 'f-none s-ink', 'stroke-width="2.5"'); }
        const f6 = F(5, 6); if (f6 > 0) o += S.arrow(sx + cs * 5 + 8, y0 + 105, sx + cs * 5 + 8 + (ox - sx - cs * 5 - 16) * f6, y0 + 105, 'huang', 3) + S.t((sx + cs * 5 + ox) / 2, y0 + 92, '× V', 'mid b') + S.t(ox, y0 + 26, '输出，5×16', 'sm b f-qing') + blk(D.O, ox, y0 + 40, ow / 16, 26, 'qing', 1 / mx(D.O), f6); return o; }, hit: { r(i) { st.r = +i; pl.go(pl.t); s.say(cap(Math.ceil(pl.t - .02))); } } });
      const best = () => { const a = D.A[st.r], i = a.indexOf(Math.max(...a)); return [TK[i], a[i]]; }, cap = k => !D ? '' : ['输入是 5 个字的向量，每个 64 维。蓝色是正数，灰黑是负数。', '同一个 X 分别乘三张训练出来的表，得到查询、键、值。这个头只负责 16 维。', '每个字的查询，和每个字的键做点积，填满 5×5 的方阵。', '全部除以 √16＝4，让分数的起伏回到 1 上下。', '右上角是未来，全部改成负无穷。第一个字只能看自己，最后一个字能看全部。', `每行各自做 softmax，加起来等于 100%。“${TK[st.r]}”最关注的是“${best()[0]}”，给了 ${num(best()[1] * 100, 0)}%。`, `按这个比例把前面各字的值加起来，就是“${TK[st.r]}”从上下文取回的 16 个数。4 个头各取 16 个，拼成 64 个。`][k];
      const cam = LLM.follow(box, [.12, .36, .63, .63, .63, .63, .88]), pl = player(s, { n: 6, sec: 1.4, hold: 1.8, on: t => { st.t = t; v.draw(); cam(t); }, cap }), sg = seg(s, { label: '第几层第几个头', opts: [['0:0', '1 层 1 头'], ['0:1', '1 层 2 头'], ['1:1', '2 层 2 头'], ['1:3', '2 层 4 头']], value: '0:1', on: x => { [st.l, st.h] = x.split(':').map(Number); if (m) { get(); pl.go(pl.t); s.say(cap(Math.ceil(pl.t - .02))); } } }); void sg;
      LLM.mini().then(x => { m = x; get(); v.draw(); s.say(cap(Math.ceil(pl.t - .02))); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    scale(el) {
      const { stage, split, view, S, slider, nums, num, clamp, axes, range } = LLM, st = { d: 64 }, R = NN.rng(9); let H1, H2, z; const s = stage(el, { wide: true, title: '维数越高，分数越野', hint: '左边是 2000 对随机向量的点积分布。右边拿其中 8 个分数去做 softmax，看权重怎么分。' }), [A, B] = split(s, 'two w');
      const smp = () => { const n = 2000, d = st.d; z = []; for (let i = 0; i < n; i++) { let q = 0; if (d <= 256 || i < 8) for (let j = 0; j < d; j++) q += R.normal() * R.normal(); else q = R.normal() * Math.sqrt(d); z.push(q); } const h = sc => { const b = new Array(61).fill(0); z.forEach(x => { const k = Math.round(x / sc) + 30; if (k >= 0 && k <= 60) b[k]++; }); return b.map(x => x / n); }; H1 = h(1); H2 = h(Math.sqrt(d)); }; smp();
      const sm = a => { const m = Math.max(...a), e = a.map(x => Math.exp(x - m)), q = e.reduce((x, y) => x + y); return e.map(x => x / q); };
      const v1 = view(s, { into: A, h: w => clamp(w * .5, 240, 330), label: '点积分布', draw(w, h) { const a = axes({ w, h, l: 6, r: 6, x: [-30.5, 30.5], y: [0, .42], xt: [-30, -20, -10, 0, 10, 20, 30], yl: '出现的比例' }), bw = (w - 12) / 61; let o = a.svg; H2.forEach((p, i) => { o += S.r(a.X(i - 30) - bw / 2, a.Y(Math.min(p, .41)), bw * .9, a.Y(0) - a.Y(Math.min(p, .41)), 'f-lv', 'opacity=".5"'); }); H1.forEach((p, i) => { o += S.r(a.X(i - 30) - bw / 2, a.Y(p), bw * .9, a.Y(0) - a.Y(p), 'f-qing'); }); return o + S.r(w - 178, 30, 13, 13, 'f-qing') + S.t(w - 158, 42, '直接点积', 'sm b') + S.r(w - 178, 52, 13, 13, 'f-lv', 'opacity=".5"') + S.t(w - 158, 64, `除以 √${st.d} 之后`, 'sm b'); } });
      const v2 = view(s, { into: B, h: w => clamp(w * .8, 240, 330), label: 'softmax 权重', draw(w, h) { const p = sm(z.slice(0, 8)), q = sm(z.slice(0, 8).map(x => x / Math.sqrt(st.d))), hh = (h - 78) / 2, bw = w / 8; let o = ''; [[p, 'f-qing', '直接 softmax', 22], [q, 'f-lv', '先除以 √d', 22 + hh + 34]].forEach(([a, c, t, y]) => { o += S.t(0, y - 8, t, 'sm b') + S.l(0, y + hh, w, y + hh, 's-ink', 1.2); a.forEach((x, i) => { o += S.r(i * bw + bw * .12, y + hh - x * (hh - 18), bw * .76, x * (hh - 18), c, c === 'f-lv' ? 'opacity=".7"' : '') + S.t((i + .5) * bw, y + hh - x * (hh - 18) - 4, num(x * 100, 0), 'mid sm'); }); }); return o; } });
      const N = nums(s, [['s', '点积的典型大小 √d'], ['m', '直接 softmax 时第一名拿走', 'pr'], ['q', '除以 √d 后第一名拿走', 'pr']]); slider(s, { label: '向量维数 $d$', min: 1, max: 1024, value: 64, log: true, fmt: x => Math.round(x) + ' 维', on: x => { st.d = Math.max(1, Math.round(x)); smp(); up(); } });
      const up = () => { const p = Math.max(...sm(z.slice(0, 8))), q = Math.max(...sm(z.slice(0, 8).map(x => x / Math.sqrt(st.d)))); N({ s: num(Math.sqrt(st.d), 1), m: num(p * 100, 0) + '%', q: num(q * 100, 0) + '%' }); v1.draw(); v2.draw(); s.say(st.d < 8 ? '维数低，两种做法差不多。' : p > .9 ? '不缩放的话，第一名几乎独吞，其余的字拿到 0，也就收不到梯度。缩放之后，权重分布和低维时一样温和。' : '维数越高，蓝色的分布摊得越宽，绿色的始终不变。'); }; up(); void range;
    },
    heads(el) {
      const { stage, view, S, row, btn, html, $$, num, col, rgb } = LLM, P = [POEMS.train.find(p => p.title === '登鹳雀楼'), POEMS.train.find(p => p.title.startsWith('相思')) || POEMS.train[5], POEMS.held[2]], st = { p: 0, l: 0, h: 1, i: 5 }; let m = null, A = null;
      const s = stage(el, { wide: true, title: '8 个头，8 种看法', hint: '上面是一首诗，点其中一个字（蓝），黄色浓淡表示它分给前面各字的注意力。下面 8 张小图是每个头的完整方阵，点一张可以切换。' }), top = html('<div></div>'), th = html('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px;margin-top:18px"></div>'); s.view.append(top, th);
      const T = () => ['⏎', ...P[st.p].text], v = view(s, { into: top, h: w => { const per = w < 640 ? 9 : 13; return Math.ceil(25 / per) * (Math.min(60, w / per - 6) + 27) + 2; }, label: '注意力高亮', draw(w) { const t = T(), per = w < 640 ? 9 : 13, z = Math.min(60, w / per - 6); let o = ''; t.forEach((c, i) => { const x = (i % per) * (z + 6), y = 2 + Math.floor(i / per) * (z + 27), a = A ? A[st.l][st.h][st.i][i] : 0, on = i === st.i; o += `<g ${S.hit('i:' + i, '看“' + c + '”在看谁')}>` + (on ? S.zi(x, y, z * .92, c, 'f-qing', 'f-paper') : S.zi(x, y, z * .92, c, 'f-paper', i > st.i ? 'f-ink2' : a > .45 ? 'f-dk' : '').replace('class="f-paper s-ink"', `class="s-ink" style="fill:color-mix(in oklab,var(--huang) ${Math.min(100, a * 130).toFixed(0)}%,var(--paper))"`)) + (a >= .03 ? S.t(x + z * .46, y + z * 1.02 + 15, num(a * 100, 0) + '%', 'mid sm b f-huangk') : '') + '</g>'; }); return o; }, hit: { i(i) { st.i = +i; up(); } } });
      for (let l = 0; l < 2; l++) for (let h = 0; h < 4; h++) { const b = html(`<button type="button" style="flex-direction:column;padding:7px 7px 6px;font-size:14px;gap:5px" aria-label="第 ${l + 1} 层第 ${h + 1} 个头"><canvas width="25" height="25" style="width:100%;aspect-ratio:1;image-rendering:pixelated;border-radius:2px"></canvas>${l + 1} 层 ${h + 1} 头</button>`); b.onclick = () => { st.l = l; st.h = h; up(); }; th.append(b); }
      const calc = () => { const ids = [0, ...POEMS.encode(P[st.p].text)], n = ids.length, Tm = m.cfg.T; m.forward(ids); A = m.lc.map(c => [0, 1, 2, 3].map(h => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => c.a[h * Tm * Tm + i * Tm + j])))); };
      const thumbs = () => { if (!A) return; const a = rgb('huang'), b = rgb('paper'); $$('canvas', th).forEach((c, k) => { const M = A[k >> 2][k & 3], g = c.getContext('2d'), im = g.createImageData(25, 25); for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) { const p = j > i ? 0 : Math.min(1, M[i][j] * 1.15), o = (i * 25 + j) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = b[q] + (a[q] - b[q]) * p; im.data[o + 3] = j > i ? 60 : 255; } g.putImageData(im, 0, 0); }); };
      const up = () => { v.draw(); $$('button', th).forEach((b, k) => { const on = k === st.l * 4 + st.h; b.style.background = on ? 'var(--ink)' : ''; b.style.color = on ? 'var(--paper)' : ''; b.setAttribute('aria-pressed', on); }); if (!A) return; const t = T(), a = A[st.l][st.h][st.i], i = a.indexOf(Math.max(...a)); s.say(`第 ${st.l + 1} 层第 ${st.h + 1} 个头：“${t[st.i]}”最关注“${t[i] === '⏎' ? '开头' : t[i]}”，占 ${num(a[i] * 100, 0)}%。${st.p === 2 ? '这首诗没有训练过。' : ''}`); };
      const r = row(s); P.forEach((p, i) => btn(r, `${p.title.split('·')[0]}${p.held ? '（没训练过）' : ''}`, () => { st.p = i; if (m) { calc(); thumbs(); up(); } })); LLM.themeFns.add(thumbs); LLM.off(() => LLM.themeFns.delete(thumbs)); void col;
      LLM.mini().then(x => { m = x; calc(); thumbs(); up(); }, () => s.say('没能取到训练好的参数，请刷新再试。')); up();
    }
  },
  code: { att: `import numpy as np
rng = np.random.default_rng(0)
T, d, H = 6, 32, 4                                      # 6 个字，32 维，4 个头
Wq, Wk, Wv, Wo = (rng.normal(0, d ** -0.5, (d, d)) for _ in range(4))

def softmax(z):
    e = np.exp(z - z.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def attention(x):                                       # x 的形状是 (T, d)
    split = lambda m: m.reshape(T, H, d // H).transpose(1, 0, 2)
    q, k, v = split(x @ Wq), split(x @ Wk), split(x @ Wv)      # 各是 (H, T, d/H)
    s = q @ k.transpose(0, 2, 1) / np.sqrt(d // H)             # 两两打分 (H, T, T)
    s[:, np.triu(np.ones((T, T), bool), 1)] = -np.inf          # 盖住未来
    a = softmax(s)                                             # 每行加起来等于 1
    out = (a @ v).transpose(1, 0, 2).reshape(T, d) @ Wo        # 加权取值，拼回去，再混合
    return out, a

x = rng.normal(size=(T, d))
y, a = attention(x)
print(a[0].round(2))                                    # 第 1 个头：下三角

x2 = x.copy(); x2[5] += 10                              # 只改最后一个字
y2, _ = attention(x2)
print(np.allclose(y[:5], y2[:5]))                       # 前 5 个字不受影响 → True` }
});
