LLM.chapter({
  id: 'surprise', vol: 1, title: '给“猜”打分', topic: '概率、softmax 与交叉熵', ask: '猜下一个字，怎么算猜得好？',
  html: String.raw`
<section class="part gut"><h2>不要答案，要一张押注表</h2>
<div class="note"><p>这一章的例子是手工设定的，用来看清道理（示意）。真实模型的押注，第 12 章会看到。</p></div>
<p>“白日依山”后面是什么字？多半是“尽”，“落”也说得通，“鱼”就很离谱。如果只让模型交一个字，它答“落”就算全错，答“鱼”也算全错，这两种错没有区别，坡度也无从谈起。</p>
<p>所以换个问法：让模型给词表里的<b>每一个字</b>都押一个概率。押注表是连续的数，拧一丝旋钮，概率就变一丝，前面学的梯度下降才能派上用场。</p>
<p>网络最后一层吐出的是一排任意的分数，叫 <dfn>logits</dfn>，可正可负。概率却必须都不小于 0，加起来等于 1。需要一座桥。</p></section>
<section class="part gut"><h2>桥只有一种搭法</h2>
<p>我们希望分数的<b>差</b>决定概率的<b>倍数</b>：甲比乙高 1 分，不管两者都是低分还是高分，押注的倍数应该一样。把“差”变成“倍数”的函数只有指数函数，因为 $e^{a}/e^{b}=e^{a-b}$。指数的结果又天然是正数。最后除以总和，让它们加起来等于 1：</p>
<div class="eq">$$\pr{p_i}=\operatorname{softmax}(\da{z})_i=\frac{e^{\da{z_i}}}{\sum_j e^{\da{z_j}}}$$</div>
<p class="read">第 i 个字的概率，等于 e 的“它的分数”次方，除以所有字的同样东西之和。</p>
<p>拖动蓝点改分数，看概率怎么重新分配。总和永远是 100%，一个字多押，别的字就少押：</p></section>
<figure data-viz="soft"></figure>
<section class="part gut"><h2>惊讶程度：−ln p</h2>
<div class="note"><p>ln 是自然对数，问的是“e 的几次方等于它”。ln 1＝0，ln 0.5≈−0.69，越接近 0 的数，ln 越负。</p></div>
<p>答案揭晓，是“尽”。模型当时给“尽”押了概率 $\pr{p}$，该罚多少？先列要求，再看哪个函数满足：</p>
<ul><li>押得越满，罚得越少；押 100% 就不罚。</li><li>连续猜两个字，两次的罚分应该相加，而两次都押中的概率是相乘。</li></ul>
<p>第二条要求 $f(\pr{pq})=f(\pr{p})+f(\pr{q})$。能把乘法变成加法的连续函数只有对数。再配上第一条，就得到</p>
<div class="eq">$$\er{\ell}=-\ln \pr{p}(\text{正确的字})$$</div>
<p class="read">损失，等于正确答案所得概率的对数，再取负号。也叫“惊讶程度”。</p></section>
<figure data-viz="curve"></figure>
<section class="part gut"><h2>交叉熵就是最大似然</h2>
<p>把一段文字里每个位置的惊讶程度取平均，就是大模型训练时唯一的成绩单，叫<dfn>交叉熵损失</dfn>（cross-entropy）：</p>
<div class="eq">$$\er{L}=-\frac1N\sum_{t=1}^{N}\ln \pr{p}(\da{x_t}\mid \da{x_1,\dots,x_{t-1}})$$</div>
<p class="read">竖线右边是条件：已经看过前面这些字。模型对每个真实的下一个字有多惊讶，取平均。</p>
<p>它还有另一层意思。整段文字出现的概率是每一步概率相乘，取对数后乘法变加法，所以让 $\er{L}$ 最小，等于让<b>模型写出这份训练数据的概率最大</b>。统计学里这叫最大似然，两百多年前就有了。</p>
<p>用加法而不用乘法还有个很现实的好处：一千个小于 1 的数连乘，结果小到计算机存不下，会直接变成 0；对数相加就没有这个问题。</p>
<h3>训练开始前，就能算出损失该是多少</h3>
<p>模型什么都没学时，对每个字一视同仁，各押 $1/V$，损失是 $-\ln(1/V)=\ln V$。本站小模型的词表有 1157 个字，$\ln 1157=7.05$，实际开局的损失是 7.085，对得上。如果你的模型开局损失明显偏离这个数，先别训练，八成是哪里写错了。</p>
<p>把损失放回指数上，$e^{\er{L}}$ 叫<dfn>困惑度</dfn>（perplexity），意思是“相当于在几个字里瞎猜”。损失 7.05 就是在 1157 个字里瞎猜；损失 1.1，相当于在 3 个字里挑。</p></section>
<section class="part gut"><h2>softmax 和交叉熵是绝配</h2>
<p>训练需要梯度：每个分数 $\da{z_i}$ 该往哪边动？先把损失展开，设正确答案是第 $c$ 个字：</p>
<ul class="steps"><li>把 softmax 代进 −ln p，分子的指数被对数抵消$$\er{L}=-\da{z_c}+\ln\sum_j e^{\da{z_j}}$$</li>
<li>第一项只跟正确答案有关。对它求导是 −1，对别的字是 0$$\frac{\partial(-\da{z_c})}{\partial \da{z_i}}=-y_i,\qquad y_i=\begin{cases}1&i=c\\0&i\ne c\end{cases}$$</li>
<li>第二项用链式法则，出来的恰好就是 softmax 自己$$\frac{\partial}{\partial \da{z_i}}\ln\sum_j e^{\da{z_j}}=\frac{e^{\da{z_i}}}{\sum_j e^{\da{z_j}}}=\pr{p_i}$$</li></ul>
<div class="eq">$$\frac{\partial \er{L}}{\partial \da{z_i}}=\pr{p_i}-y_i$$</div>
<p class="read">梯度等于“押的”减去“该押的”。</p>
<p>整个大模型的学习信号，源头就是这一个减法。押多少、错多少、推多少，干干净净：</p></section>
<figure data-viz="push"></figure>
<section class="part gut"><h2>写成代码</h2>
<p>十来行 NumPy，顺便用第 2 章的“拧一下试试”核对公式。两行梯度应该完全一样：</p>
<div class="wide" data-code="ce"></div></section>
<section class="part gut"><h2>损失降不到零</h2>
<p>有些不确定性是数据自带的。读到诗的开头，谁也不知道接下来是 211 首里的哪一首，最好的策略也只能按频率押注。这部分躲不掉的惊讶叫数据的<dfn>熵</dfn>（entropy）：</p>
<div class="eq">$$\underbrace{\er{L}}_{\text{交叉熵}}=\underbrace{H(q)}_{\text{数据的熵，谁来都躲不掉}}+\underbrace{\mathrm{KL}(q\,\|\,\pr{p})}_{\text{模型和真相的差距，}\ge 0}$$</div>
<p class="read">q 是真实分布，p 是模型的分布。训练能压下去的，只有后面那一项 KL 散度。KL 会在第 19 章再次登场。</p>
<p>本站的小模型能把这个下限算得明明白白：把 211 首诗全背熟后，唯一的悬念是“这是哪一首”，价值 $\ln 211=5.35$，摊到每首 25 个位置上，$5.35/25=0.214$。实测训练 3000 步后的损失是 0.216。拖动进度，看惊讶怎样一步步缩到开头那几个字：</p></section>
<figure data-viz="floor"></figure>`,
  sum: ['模型输出整张词表的概率。softmax 把任意分数变成加起来等于 1 的概率。', '损失是对正确答案的惊讶程度 −ln p。开局应该等于 ln V，最低只能到数据本身的熵。', '损失对分数的梯度就是 p−y：押的减去该押的。'],
  quiz: { q: '词表有 1157 个字，新初始化的模型开局损失却是 12，明显高于 $\\ln 1157=7.05$。这说明什么？', opts: ['模型比瞎猜还差：它一开始就非常自信地押错了', '词表太大，损失高很正常', '学习率设得太高'], right: 0, why: '均匀瞎猜的损失就是 7.05。比它还高，只能是模型把大注押在了错的字上，通常是初始化的数值太大，让分数一开始就悬殊。' },
  viz: {
    soft(el) {
      const { stage, view, S, slider, row, btn, nums, num, clamp, tween } = LLM, C = ['尽', '落', '行', '空', '鱼'], Z0 = [3.2, 2, .9, .4, -2.4], st = { z: [...Z0], T: 1 };
      const P = () => { const e = st.z.map(z => Math.exp(z / st.T)), s = e.reduce((a, b) => a + b); return e.map(x => x / s); };
      const s = stage(el, { title: '拖动分数，看押注怎么变', hint: '上面的蓝点是分数，可以上下拖。下面的黄柱是 softmax 之后的概率。示意数据。' }), lo = -4, hi = 6;
      const Y = (z, h) => 46 + (hi - z) / (hi - lo) * (h * .43 - 46), v = view(s, { h: w => clamp(w * .78, 360, 500), label: '分数与概率', draw(w, h) {
        const p = P(), cw = w / 5, m = h * .43, base = h - 62, bh = base - m - 58; let o = S.t(0, 14, '分数 z', 'sm b f-qing') + S.l(0, Y(0, h), w, Y(0, h), 's-ink', 1.2) + S.t(0, Y(0, h) - 6, '0 分', 'sm f-ink2') + S.t(0, m + 34, '概率 p', 'sm b f-huangk') + S.l(0, base, w, base, 's-ink', 1.5);
        C.forEach((c, i) => { const x = cw * (i + .5), y = Y(st.z[i], h), ph = p[i] * bh, z0 = Y(0, h), ty = y > z0 + 14 ? y + 5 : Math.min(y + 5, z0 - 7); o += S.l(x, Y(0, h), x, y, 's-qing', 4) + (i === 4 && cw < 100 ? S.t(x, y + (st.z[i] < 0 ? 30 : -18), num(st.z[i], 1), 'mid b f-qing') : S.t(x + 20, ty, num(st.z[i], 1), 'b f-qing')) + S.r(x - cw * .3, base - ph, cw * .6, ph, 'f-huang') + S.t(x, base - ph - 9, p[i] < .001 ? '<0.1%' : num(p[i] * 100, p[i] < .1 ? 1 : 0) + '%', 'mid b') + S.zi(x - 20, base + 10, 40, c) + S.knob(x, y, 'qing', 'z:' + i, c + ' 的分数'); });
        return o; }, drag: { z(x, y, i) { st.z[i] = clamp(hi - (y - 46) / (v.h * .43 - 46) * (hi - lo), lo, hi); up(); } }, key(n, dx, dy) { const i = n.split(':')[1]; st.z[i] = clamp(st.z[i] + (dx + dy) * .2, lo, hi); up(); } });
      const N = nums(s, [['r', '“尽”是“落”的几倍', 'pr']]); slider(s, { label: '温度 $T$（分数先除以它）', min: .2, max: 4, value: 1, step: .05, k: 'huang', on: x => { st.T = x; up(); } });
      const r = row(s), go = (f, t) => { const a = [...st.z], b = f(a); tween(600, u => { st.z = a.map((x, i) => x + (b[i] - x) * u); up(t); }); }; btn(r, '全部加 1.5 分', () => go(a => a.map(x => x + 1.5), '全部加同样的分，概率一点没变。softmax 只看差，不看绝对高低。')); btn(r, '恢复', () => { go(() => Z0); });
      const up = t => { const p = P(), d = (st.z[0] - st.z[1]) / st.T; N({ r: Math.abs(d) > 9 ? '悬殊' : num(Math.exp(d), 1) }); v.draw(); s.say(t || (st.T < .5 ? '温度低，差距被放大，几乎全押在第一名身上。' : st.T > 2 ? '温度高，差距被抹平，冷门字也有机会。' : `“尽”比“落”高 ${num(st.z[0] - st.z[1], 1)} 分，概率就是 $e^{${num(d, 1)}}\\approx ${num(Math.exp(clamp(d, -9, 9)), 1)}$ 倍。`)); }; up();
    },
    curve(el) {
      const { stage, view, S, axes, nums, num, range, clamp, row, btn, tween } = LLM, st = { p: .3 }, s = stage(el, { title: '押得越少，罚得越狠', hint: '左右拖动曲线上的点。虚线是另一种罚法 1−p，留着对比。' }); let a;
      const v = view(s, { h: w => clamp(w * .62, 280, 420), free: true, label: '负对数曲线', draw(w, h) { a = axes({ w, h, x: [0, 1], y: [0, 7.5], xt: [0, .25, .5, .75, 1], yt: [0, 2, 4, 6], fx: x => x * 100 + '%', yl: '惊讶程度 −ln p', xl: '给正确答案押的概率', b: 50 }); const X = a.X(st.p), Y = a.Y(-Math.log(st.p)); let o = a.svg; o += S.p(S.path([[a.X(0), a.Y(1)], [a.X(1), a.Y(0)]]), 's-ink2 f-none dash', 2) + S.p(S.path(range(240, i => { const p = .00055 + (1 - .00055) * (i / 239) ** 2; return [a.X(p), a.Y(-Math.log(p))]; })), 's-zhu f-none', 4);
        const q = 1 / 1157; o += S.c(a.X(q), a.Y(Math.log(1157)), 5, 'f-ink') + S.t(a.X(q) + 14, a.Y(Math.log(1157)) + 5, '1157 个字里瞎猜：7.05', 'sm'); o += S.l(X, a.Y(0), X, Y, 's-zhu dash', 1.5); const t = 70, sl = -1 / st.p, kx = (a.X(1) - a.X(0)), ky = (a.Y(0) - a.Y(1)), L = Math.hypot(kx, sl * ky); o += S.l(X - t * kx / L, Y + t * sl * ky / L, X + t * kx / L, Y - t * sl * ky / L, 's-ink', 1.5); return o + S.knob(X, Y, 'zhu', 'p', '押注概率'); },
        drag: { p(x) { set(x); }, bg(x) { set(x); } }, key(_, dx, dy) { st.p = clamp(st.p + (dx + dy) * .02, .001, 1); up(); } });
      const set = x => { st.p = clamp(a.iX(x), 1 / 1157, 1); up(); }, N = nums(s, [['p', '押注概率', 'pr'], ['l', '损失 −ln p', 'er'], ['g', '坡度 −1/p']]), r = row(s), go = p => { const a0 = Math.log(st.p), b = Math.log(p); tween(700, u => { st.p = Math.exp(a0 + (b - a0) * u); up(); }); };
      btn(r, '押 90%', () => go(.9)); btn(r, '押 10%', () => go(.1)); btn(r, '押 1%', () => go(.01));
      const up = () => { const p = st.p; N({ p: num(p * 100, p < .1 ? 1 : 0) + '%', l: num(-Math.log(p)), g: num(-1 / p, p < .1 ? 0 : 1) }); v.draw(); s.say(p > .8 ? '押得又准又满，几乎没有惊讶，也几乎没什么可学的。' : p > .2 ? '有点把握。那条直线是这一点的坡度，梯度下降靠它把概率往右推。' : p > .02 ? '真相是自己没怎么押的字，罚分迅速抬升，坡度也变陡，学得更用力。' : '几乎把话说死了，结果错了。−ln p 冲向无穷，而虚线 1−p 到顶也就是 1，分不出“不太信”和“绝不可能”。'); }; up();
    },
    push(el) {
      const { stage, view, S, row, btn, slider, nums, num, clamp, loop } = LLM, C = ['尽', '落', '行', '空', '鱼'], st = { z: [.3, 1.2, .5, -.2, -.6], c: 0, n: 0, lr: 1 }, P = () => { const e = st.z.map(Math.exp), s = e.reduce((a, b) => a + b); return e.map(x => x / s); };
      const s = stage(el, { wide: true, title: '正确答案往上推，其余往下压', hint: '黄柱是概率，箭头是每个分数受到的推力 y−p。点一下别的字，可以把它设成正确答案。示意数据。' });
      const v = view(s, { h: w => clamp(w * .36, 280, 360), label: '梯度推力', draw(w, h) { const p = P(), cw = Math.min(170, w / 5), x0 = (w - cw * 5) / 2, base = h - 64, bh = base - 46; let o = S.l(x0, base, x0 + cw * 5, base, 's-ink', 1.5); C.forEach((c, i) => { const x = x0 + cw * (i + .5), ph = p[i] * bh, y = base - ph, g = (i === st.c ? 1 : 0) - p[i], bw = cw * .4; if (i === st.c) o += S.r(x - bw / 2 - 8, base - bh, bw, bh, 'f-none s-ink dash', 'stroke-width="1.2"') + S.t(Math.max(34, x - 8), base - bh - 8, '该押 100%', 'mid sm b'); o += S.r(x - bw / 2 - 8, y, bw, ph, 'f-huang') + S.t(x - 8, y - (i === st.c && ph > bh * .9 ? -18 : 8), num(p[i] * 100, 0) + '%', 'mid b'); const L = g * bh * .62, ax = x + bw / 2 + (cw > 150 ? 14 : 8), ay = base - bh * .5; if (Math.abs(L) > 3) o += S.arrow(ax, ay + L / 2, ax, ay - L / 2, 'zhu', 4.5) + (cw > 150 ? S.t(ax + 12, ay + 5, (g > 0 ? '+' : '') + num(g), 'b f-zhu') : S.t(x + cw / 2 + 2, L > 0 ? ay - L / 2 - 8 : ay - L / 2 + 20, (g > 0 ? '+' : '') + num(g, 1), 'end sm b f-zhu')); o += `<g ${S.hit('c:' + i, '把' + c + '设为正确答案')}>` + S.zi(x - 28, base + 10, 40, c, i === st.c ? 'f-ink' : 'f-paper', i === st.c ? 'f-paper' : '') + '</g>'; }); return o; }, hit: { c(i) { st.c = +i; st.n = 0; up(); } } });
      const N = nums(s, [['n', '走了几步'], ['l', '损失', 'er'], ['g', '五个推力之和']]), step = () => { const p = P(); st.z = st.z.map((z, i) => z - st.lr * (p[i] - (i === st.c ? 1 : 0))); st.n++; up(); }; let acc = 0; const L = loop(s, dt => { acc += dt; if (acc > .35) { acc = 0; step(); if (P()[st.c] > .985) { go.textContent = '连续走'; return false; } } }), r = row(s); btn(r, '走一步', () => { L.stop(); go.textContent = '连续走'; step(); }, 'go'); const go = btn(r, '连续走', b => { if (L.on) { L.stop(); b.textContent = '连续走'; } else { L.start(); b.textContent = '暂停'; } }); btn(r, '重来', () => { L.stop(); go.textContent = '连续走'; st.z = [.3, 1.2, .5, -.2, -.6]; st.n = 0; up(); });
      slider(s, { label: '学习率 $\\eta$', min: .1, max: 3, step: .1, value: 1, fmt: x => num(x, 1), on: x => { st.lr = x; } });
      const up = () => { const p = P(); N({ n: st.n, l: num(-Math.log(p[st.c]), 3), g: '0' }); v.draw(); s.say(p[st.c] > .95 ? '已经押得很准，推力自动变小。学会的东西，模型不会再花力气。' : `“${C[st.c]}”现在得 ${num(p[st.c] * 100, 0)}%，被往上推 ${num(1 - p[st.c])}；其余的字按各自押的多少往下压，押得越多压得越狠。一推一压，合计为零。`); }; up();
    },
    floor(el) {
      const { stage, view, S, axes, nums, num, clamp, player } = LLM, R = RUN, K = R.t.length - 1, st = { t: 0 };
      const s = stage(el, { wide: true, title: '惊讶都去哪儿了', hint: '横轴是一首诗的 25 个位置（20 个字、4 个标点、1 个结尾），柱高是训练诗上那个位置的平均损失。来自真实训练记录。' }), at = t => LLM.mix(R.pos, t);
      const lab = [...'一二三四五，一二三四五。一二三四五，一二三四五。'], v = view(s, { h: w => clamp(w * .32, 240, 340), label: '每个位置的损失', draw(w, h) { const a = axes({ w, h, l: 34, r: 4, x: [0, 25], y: [0, 7.6], yt: [0, 2, 4, 6], yl: '平均损失', b: 34 }), p = at(st.t), bw = (w - 38) / 25; let o = a.svg; p.forEach((y, i) => { const n = i % 6 === 5, x = a.X(i); o += S.r(x + bw * .12, a.Y(y), bw * .76, a.Y(0) - a.Y(y), n || i === 24 ? 'f-ink2' : 'f-zhu', `opacity="${n || i === 24 ? .6 : 1}"`) + (w > 520 || n || i % 6 === 0 || i === 24 ? S.t(x + bw / 2, h - 12, i === 24 ? '尾' : lab[i], 'mid ' + (w < 700 ? 'sm' : '')) : ''); }); o += S.l(34, a.Y(Math.log(1157)), w - 4, a.Y(Math.log(1157)), 's-ink dash', 1.2) + S.t(w - 6, a.Y(Math.log(1157)) - 6, '瞎猜线 ln 1157', 'end sm b'); return o; } });
      const N = nums(s, [['s', '训练步数'], ['m', '25 个位置平均', 'er']]), cap = () => { const n = R.t[Math.round(st.t)]; return n < 20 ? '开局：每个位置都差不多，全在瞎猜。' : n < 110 ? '先学会的是哪些位置有标点：灰色的柱子最先塌下去。' : n < 320 ? '一句之内，后面的字先变得好猜，因为前面的字透露了线索。' : n < 900 ? '大多数位置已经没有悬念。' : '最后只剩开头两三个字还有惊讶：不读到它们，谁也不知道是哪首诗。'; };
      player(s, { n: K, sec: .16, hold: 0, on: t => { st.t = t; const p = at(t); N({ s: Math.round(LLM.mix(R.t, t)), m: num(p.reduce((x, y) => x + y) / 25, 3) }); v.draw(); }, cap }); 
    }
  },
  code: { ce: `import numpy as np

def softmax(z):
    e = np.exp(z - z.max())          # 先减最大值，防止指数爆掉；结果不变
    return e / e.sum()

def loss(z, c):                       # c 是正确答案的编号
    return -np.log(softmax(z)[c])

z, c = np.array([0.3, 1.2, 0.5, -0.2, -0.6]), 0
grad = softmax(z) - np.eye(5)[c]      # 公式：p − y

h, check = 1e-6, []
for i in range(5):                    # 笨办法：每个分数拧一下试试
    d = np.eye(5)[i] * h
    check.append((loss(z + d, c) - loss(z - d, c)) / (2 * h))

print(np.round(grad, 4))              # [-0.8244  0.432   0.2145  0.1065  0.0714]
print(np.round(check, 4))` }
});
