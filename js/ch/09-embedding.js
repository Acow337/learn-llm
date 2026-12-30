LLM.chapter({
  id: 'embedding', vol: 2, title: '给每个字一个坐标', topic: '嵌入与位置编码', ask: '编号只是代号，意思放在哪儿？',
  html: String.raw`
<section class="part gut"><h2>编号没有意思</h2>
<p>切好词元、编好号，“山”是 42 号，“水”是 180 号。能直接把编号喂给网络吗？不行。编号有大小，可 180 号并不比 42 号“更多”；编号有远近，可 42 号的“山”和 43 号的“尽”并不相近。编号只是座位号。</p>
<p>我们想要的是：<b>意思相近的字，表示也相近</b>。第 3 章已经有了现成的工具，向量。给每个字一个向量，两个向量方向接近，就算意思接近。</p></section>
<section class="part gut"><h2>查表，也是一次矩阵乘法</h2>
<div class="note"><p>one-hot 直译是“只有一个热的”，也叫独热向量。</p></div>
<p>把所有字的向量一行一行叠起来，就是<dfn>嵌入矩阵</dfn> $\pa{E}$（embedding）。词表有 $V$ 个字、向量有 $d$ 维，它就是 $V\times d$ 的一张表。用几号字，就取第几行。</p>
<p>取一行看起来不像数学运算，其实是矩阵乘法的特例。把编号写成一个<dfn>one-hot</dfn> 向量，只有那一位是 1，其余全是 0，再乘上 $\pa{E}$：</p>
<div class="eq">$$\da{x}=\da{e_i}^{\top}\pa{E}=\pa{E}[i],\qquad \da{e_i}=(0,\dots,0,\underbrace{1}_{\text{第 }i\text{ 位}},0,\dots,0)$$</div>
<p class="read">除了第 i 行，别的行都被 0 乘掉了，剩下的正好是第 i 行。</p>
<p>既然是矩阵乘法，第 5 章的求导规则就直接能用：被取到的那一行会收到梯度，没用到的行梯度是 0。也就是说，<b>嵌入和别的旋钮一样，是训练出来的</b>，没有人手工规定“山”该长什么样。下面是本站小模型训练好的真实参数：</p></section>
<figure data-viz="lookup"></figure>
<section class="part gut"><h2>意思从邻居里来</h2>
<p>为什么训练之后，意思相近的字会靠到一起？因为它们后面接的东西差不多。模型要在“鱼”后面猜“游”，也要在“虾”后面猜“游”，两个字收到的梯度几乎一样，自然被推向同一个地方。语言学家弗斯 1957 年有句名言，大意是：看一个词跟谁来往，就知道它是什么。</p>
<p>下面这个小世界只有 17 种东西和 4 个动作（语料是手编的示意，训练是真的）。每个字的向量只有两维，可以直接画出来。点一个字，换掉它后面接的动作，看它搬家：</p></section>
<figure data-viz="cluster"></figure>
<section class="part gut"><h2>走进真实的词空间</h2>
<div class="note"><p>余弦相似度见第 3 章：方向完全相同是 1，垂直是 0。</p></div>
<p>本站小模型的每个字有 64 维，没法直接画。换个看法：选一个字站到中心，把和它方向最接近的字按远近摆在周围。点哪个字，就走到哪个字那里去：</p></section>
<figure data-viz="star"></figure>
<section class="part gut"><h2>粗糙，但不是巧合</h2>
<p>这个模型只读过大约五千个字，星图里混着不少凑巧的邻居。但“千”身边有万、多、三、一，“日”身边有暮、夜、春，“花”身边有落、枝、开，这些关系没有人教过它。切到“训练前”，邻居就全是随机的了。</p>
<p>语料换成几万亿字，这张星图会精细得多。2013 年的 word2vec 就发现，方向本身也有了意思：$\text{国王}-\text{男人}+\text{女人}\approx\text{女王}$。同一种关系，对应同一个平移。</p>
<h3>这张表也负责最后的打分</h3>
<p>网络算到最后，会得到一个向量，表示“我觉得下一个字应该在这个方向”。拿它跟表里每一行做点积，方向越合得来，分数越高，这就是第 6 章的 logits：</p>
<div class="eq">$$\da{z}=\da{h}\,\pa{E}^{\top}$$</div>
<p>进门查的表和出门打分的表用同一张，叫<dfn>权重共享</dfn>。本站小模型和 GPT-2 都这么做，能省下一大块参数：本站的 $\pa{E}$ 有 $1157\times64=74048$ 个数，占全部参数的 42%。大模型的层数多，这张表占比就小了，GPT-3 里只占 0.35%。</p></section>
<section class="part gut"><h2>还缺一样：座位号</h2>
<p>“猫追狗”和“狗追猫”，查表得到的是同样三个向量，只是顺序不同。下一章的注意力机制恰好看不出顺序，所以必须把“我坐第几位”也写进向量。</p>
<p>最直接的办法是再准备一张表：第 1 个位置一个向量，第 2 个位置一个向量……跟字向量加在一起。本站小模型和 GPT-2 用的就是它，上面第一个画面里已经加过了。</p>
<div class="eq">$$\da{x_t}=\pa{E}[\da{\text{第 }t\text{ 个字}}]+\pa{P}[t]$$</div>
<p>它有个硬伤：表有多长，文章就只能有多长。训练时最多见过 2048 个位置，第 2049 个位置就没有座位了。</p></section>
<section class="part gut"><h2>更好的办法：把座位号变成角度</h2>
<p>Llama、DeepSeek 等模型用的是<dfn>旋转位置编码</dfn>（RoPE）。它不加新的向量，而是把每个向量按座位号<b>转一个角度</b>：第 $m$ 个位置转 $m\theta$。</p>
<p>妙处在下一章才用得上的那个点积里。两个向量各自转过以后再点积，旋转矩阵 $R$ 可以合并：</p>
<ul class="steps"><li>位置 m 的向量 q 转 mθ，位置 n 的向量 k 转 nθ，然后点积$$(R_{m\theta}\,\da{q})^{\top}(R_{n\theta}\,\da{k})=\da{q}^{\top}R_{m\theta}^{\top}R_{n\theta}\,\da{k}$$</li>
<li>转置就是反着转，先反转 mθ 再正转 nθ，等于只转 (n−m)θ$$=\da{q}^{\top}R_{(n-m)\theta}\,\da{k}$$</li></ul>
<p>座位号 $m$ 和 $n$ 各自消失了，只剩下<b>相隔多远</b>。“前一个字”就是前一个字，不管它在文章开头还是第十万个位置。</p></section>
<figure data-viz="rope"></figure>
<section class="part gut"><h2>一圈转完了怎么办</h2>
<p>只有一根指针，转满一圈就分不清了。所以把向量每两维分成一组，每组用不同的转速，像时钟的秒针、分针、时针：快的分辨“隔一个字还是两个字”，慢的分辨“隔一百还是一千”。第 $i$ 组的转速是</p>
<div class="eq">$$\theta_i=\text{base}^{-2i/d}$$</div>
<p>原始论文取 base＝10000。Llama 3 为了读更长的文章，把它提高到 500000，让最慢的指针转得更慢。</p>
<div class="wide" data-code="rope"></div></section>`,
  sum: ['嵌入就是一张可以训练的表：每个字一行，用几号取几行。', '后文相似的字收到相似的梯度，于是坐标靠近。意思是训练出来的，不是人定的。', '顺序要另外写进去：可以加一个位置向量，也可以按座位号旋转。旋转之后，匹配分只跟相隔多远有关。'],
  quiz: { q: '一个批次里没有出现“鲸”这个字。这一步训练中，嵌入表里“鲸”那一行（只看进门查表这条路）收到的梯度是？', opts: ['和别的行一样大', '0', '取决于学习率'], right: 1, why: '查表等于用 one-hot 相乘，没被选中的行乘的是 0，梯度也是 0。所以罕见的词元学得慢，这也是词表不能无限大的原因。' },
  viz: {
    lookup(el) {
      const { stage, view, S, nums, tween, heat } = LLM, W = [...'千山鸟飞绝'], st = { i: 1, t: 1 }; let m = null;
      const s = stage(el, { wide: true, title: '用几号字，取第几行', hint: '这张表是训练好的真实参数，绿格是正数，灰格是负数，颜色越浓离 0 越远。点上面的字，看它怎么从表里取出自己的那一行。' });
      const ids = W.map(c => POEMS.id[c]), sorted = [...W].sort((a, b) => POEMS.id[a] - POEMS.id[b]);
      const v = view(s, { h: 412, label: '嵌入查表', draw(w) {
        const d = 64, l = w < 560 ? 64 : 150, cw = (w - l) / d, z = 42; let o = ''; W.forEach((c, i) => { o += `<g ${S.hit('c:' + i, '选择' + c)}>` + S.zi(l + i * (z + 8), 2, z, c, i === st.i ? 'f-qing' : 'f-paper', i === st.i ? 'f-paper' : '') + '</g>'; }); if (w >= 560) o += S.t(0, 30, '选一个字', 'b'); if (!m) return o + S.t(l, 120, '正在取训练好的参数……');
        const E = m.p.E, P = m.p.P, y0 = 88, rh = 14, gap = 12, cell = (a, off, x, y, h, k, sc) => { let r = ''; for (let j = 0; j < d; j++) r += `<rect x="${(x + j * cw).toFixed(1)}" y="${y.toFixed(1)}" width="${(cw * .94).toFixed(1)}" height="${h}" ${heat(a[off + j] * sc, k)}/>`; return r; };
        const c = W[st.i], id = ids[st.i], ro = {}; o += S.t(0, y0 - 14, 'one-hot', 'sm b f-qing') + S.t(l, y0 - 14, `嵌入表 E：1157 行，每行 64 个数`, 'sm b f-lv');
        sorted.forEach((q, k) => { const y = y0 + k * (rh + gap + 8), on = q === c, i = POEMS.id[q]; ro[q] = y; o += S.r(0, y - 2, l - 12, rh + 4, on ? 'f-qing' : 'f-none s-ink2', 'stroke-width="1"') + S.t((l - 12) / 2, y + 12, on ? '1' : '0', 'mid sm b ' + (on ? 'f-paper' : 'f-ink2')) + `<g opacity="${on ? 1 : .38}">` + cell(E, i * d, l, y, rh, 'lv', 3.2) + '</g>'; if (w >= 560) o += S.t(l + 4, y + rh + 14, `第 ${i} 行“${q}”`, 'sm' + (on ? ' b' : ' f-ink2')) ; });
        const y1 = y0 + 5 * (rh + gap + 8) + 18, t = st.t, yy = ro[c] + (y1 - ro[c]) * t; o += S.t(0, y1 + 14, `“${c}”的向量`, 'sm b') + cell(E, id * d, l, yy, rh + 4, 'lv', 3.2); if (t > .98) { o += S.t(0, y1 + 52, `＋第 ${st.i + 1} 位`, 'sm b') + cell(P, (st.i + 1) * d, l, y1 + 38, rh + 4, 'lv', 3.2) + S.t(0, y1 + 90, '＝输入 x', 'sm b f-qing'); const q = new Float32Array(d); for (let j = 0; j < d; j++) q[j] = E[id * d + j] + P[(st.i + 1) * d + j]; o += cell(q, 0, l, y1 + 76, rh + 4, 'qing', 2.6); } return o; },
        hit: { c(i) { st.i = +i; up(); if (m) tween(700, t => { st.t = t; v.draw(); }); } } });
      const N = nums(s, [['i', '编号', 'da'], ['n', '表里一共几个数', 'pa'], ['d', '取出来几个数']]), up = () => { N({ i: ids[st.i], n: '74048', d: 64 }); s.say(`“${W[st.i]}”是 ${ids[st.i]} 号，取出第 ${ids[st.i]} 行的 64 个数，再加上第 ${st.i + 1} 个位置的 64 个数，得到送进网络的输入。从这一步起，模型看到的就只有数了。`); }; up();
      LLM.mini().then(x => { m = x; v.draw(); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    cluster(el) {
      const { stage, view, S, row, btn, nums, num, clamp, loop } = LLM, NN0 = [...'日月星云鱼虾蟹龟马牛羊狗雁鹤燕莺鸭'], VB = [...'升游跑飞'], R = NN.rng(4), rnd = () => [R.normal() * .22, R.normal() * .22]; let to, N, U, n = 0; const s = stage(el, { title: '会做同样的事，就会住在一起', hint: '箭头是四个动作的向量，活字是 17 种东西的向量。点一个活字，给它换个动作。' });
      const init = () => { to = NN0.map((_, i) => i < 16 ? [Math.floor(i / 4)] : [1, 2, 3]); N = NN0.map(rnd); U = VB.map(rnd); n = 0; }; init();
      const step = () => { let L = 0; const gU = U.map(() => [0, 0]); N.forEach((x, i) => { const z = U.map(u => u[0] * x[0] + u[1] * x[1]), mx = Math.max(...z), e = z.map(a => Math.exp(a - mx)), S0 = e.reduce((a, b) => a + b), g = [0, 0]; U.forEach((u, j) => { const y = to[i].includes(j) ? 1 / to[i].length : 0, dl = e[j] / S0 - y; if (y) L -= y * Math.log(e[j] / S0); g[0] += dl * u[0]; g[1] += dl * u[1]; gU[j][0] += dl * x[0] / 17; gU[j][1] += dl * x[1] / 17; }); x[0] -= .1 * (g[0] + .02 * x[0]); x[1] -= .1 * (g[1] + .02 * x[1]); }); U.forEach((u, j) => { u[0] -= .4 * (gU[j][0] + .004 * u[0]); u[1] -= .4 * (gU[j][1] + .004 * u[1]); }); n++; return L / 17; };
      const v = view(s, { h: w => clamp(w * .8, 340, 520), label: '二维嵌入训练', draw(w, h) { const k = Math.min(w, h) / 6.4, X = x => w / 2 + x * k, Y = y => h / 2 - y * k, z = clamp(w / 18, 26, 36); let o = S.l(0, h / 2, w, h / 2, 's-rule', 1) + S.l(w / 2, 0, w / 2, h, 's-rule', 1); U.forEach((u, j) => { o += S.arrow(w / 2, h / 2, X(u[0] * 1.02), Y(u[1] * 1.02), 'ink', 3); });
        N.forEach((p, i) => { const g = i < 16 ? i % 4 : -1, dx = g < 0 ? 0 : (g % 2 - .5) * z * 1.12, dy = g < 0 ? 0 : (Math.floor(g / 2) - .5) * z * 1.22, q = Math.min(1, n / 60); o += `<g ${S.hit('n:' + i, NN0[i] + '，点一下换动作')}>` + S.zi(clamp(X(p[0]) + dx * q - z / 2, 0, w - z), clamp(Y(p[1]) + dy * q - z / 2, 0, h - z - 5), z, NN0[i], st.sel === i ? 'f-huang' : 'f-lv', st.sel === i ? '' : 'f-paper') + '</g>'; });
        U.forEach((u, j) => { const L = Math.hypot(...u) || 1, ex = u[0] / L, ey = -u[1] / L, near = Math.min(...N.map((p, i) => to[i].length === 1 && to[i][0] === j ? (p[0] * ex - p[1] * ey) * k : 1e9)), q = clamp((L * k - 60) / 60, 0, 1), al = (1 - q) * (L * k + 18) + q * clamp(near - z * 1.06 * (Math.abs(ex) + Math.abs(ey)) - 14, 30, .56 * L * k), sd = q * (z < 30 ? 16 : 21); o += S.t(w / 2 + ex * al - ey * sd, h / 2 + ey * al + ex * sd + 8, VB[j], 'mid song halo', `style="font-size:${z < 30 ? 19 : 23}px"`); }); return o; },
        hit: { n(i) { i = +i; st.sel = i; to[i] = [(to[i].length > 1 ? 0 : (to[i][0] + 1) % 4)]; n = Math.max(n, 60); s.say(`把语料改成“${NN0[i]}${VB[to[i][0]]}”，继续训练。看“${NN0[i]}”往哪儿走。`); L.start(); st.hold = 260; } } });
      const st = { sel: -1, hold: 260 }, M = nums(s, [['n', '训练步数'], ['l', '损失', 'er']]), L = loop(s, () => { let l; for (let i = 0; i < 2; i++) l = step(); M({ n, l: num(l, 3) }); v.draw(); if (--st.hold <= 0) { if (st.sel < 0) s.say('会升的、会游的、会跑的、会飞的各住一方。“鸭”三样都会，只好待在中间。没有人告诉过它什么是鱼、什么是鸟。'); return false; } }), r = row(s);
      btn(r, '打乱重来', () => { init(); st.sel = -1; st.hold = 260; s.say('全部从随机位置重新开始。'); L.start(); }, 'go'); s.say('语料就是这些两字短句：日升、月升、鱼游、虾游、马跑、雁飞……鸭子三样都会：鸭游、鸭跑、鸭飞。'); M({ n: 0, l: '1.39' });
      s.onshow = () => { if (LLM.calm) { let l; for (let i = 0; i < 400; i++) l = step(); M({ n, l: num(l, 3) }); v.draw(); } else L.start(); };
    },
    star(el) {
      const { stage, view, S, seg, row, btn, clamp, tween, num } = LLM, d = 64, f = {}; POEMS.train.forEach(p => [...p.text].forEach(c => { f[c] = (f[c] || 0) + 1; })); const top = Object.entries(f).sort((a, b) => b[1] - a[1]).filter(x => !'，。'.includes(x[0])).slice(0, 150).map(x => x[0]);
      const s = stage(el, { title: '以一个字为中心的星图', hint: '离中心越近，余弦相似度越高，数值写在虚线圈上。只画最常见的 150 个字。点任何一个字走过去。' }), st = { c: '千', mode: 'after', pos: new Map(), t: 1, trail: ['千'] }; let E1 = null, E0 = null;
      const near = (c, E) => { const a = POEMS.id[c] * d; let na = 0; for (let j = 0; j < d; j++) na += E[a + j] ** 2; return top.filter(x => x !== c).map(x => { const b = POEMS.id[x] * d; let q = 0, nb = 0; for (let j = 0; j < d; j++) { q += E[a + j] * E[b + j]; nb += E[b + j] ** 2; } return [x, q / Math.sqrt(na * nb)]; }).sort((a, b) => b[1] - a[1]).slice(0, 14); };
      const lay = () => { const E = st.mode === 'after' ? E1 : E0, a = near(st.c, E), m = new Map([[st.c, [0, 0, 1]]]); a.forEach(([x, c], i) => { const r = clamp(.3 + (.46 - c) / .24 * .62, .3, .96), q = i * 2.39996 + .6; m.set(x, [r * Math.cos(q), r * Math.sin(q), c]); }); return m; };
      const v = view(s, { h: w => clamp(w * .86, 340, 540), label: '近邻星图', draw(w, h) { if (!E1) return S.t(0, 30, '正在取训练好的参数……'); const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 24, u = st.t; let o = ''; const RG = [['0.4', .455], ['0.3', .713], ['0.22', .92]]; for (const [, r] of RG) o += S.c(cx, cy, r * R, 'f-none s-ink2 dash', 'stroke-width="1"'); const z = clamp(w / 15, 30, 42);
        const now = st.now, old = st.old || now, P = c => { const a = old.get(c), b = now.get(c); if (a && b) return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1]; if (b) return [b[0] * (1.5 - .5 * u), b[1] * (1.5 - .5 * u), u]; return [a[0] * (1 + .5 * u), a[1] * (1 + .5 * u), 1 - u]; };
        for (const c of now.keys()) if (c !== st.c) { const p = P(c); o += S.l(cx, cy, cx + p[0] * R, cy + p[1] * R, 's-lv', 1 + 3 * clamp((now.get(c)[2] - .2) / .25, 0, 1), `opacity="${(p[2] * .6).toFixed(2)}"`); }
        for (const c of new Set([...old.keys(), ...now.keys()])) { const p = P(c); if (p[2] < .03) continue; const on = c === st.c, q = on ? z * 1.35 : z; o += `<g opacity="${p[2].toFixed(2)}" ${S.hit('c:' + c, '走到“' + c + '”')}>` + S.zi(cx + p[0] * R - q / 2, cy + p[1] * R - q / 2, q, c, on ? 'f-lv' : 'f-paper', on ? 'f-paper' : '') + '</g>'; }
        /* 圈上的数值写在邻居之间最宽的那道缝里 */
        const G = [...now].filter(x => x[0] !== st.c).map(([, p]) => Math.atan2(p[1], p[0])).sort((a, b) => a - b); let wide = 0, mid = 0; G.forEach((x, i) => { const n = i + 1 < G.length ? G[i + 1] : G[0] + 2 * Math.PI; if (n - x > wide) { wide = n - x; mid = (n + x) / 2; } });
        for (const [c, r] of RG) o += S.t(cx + r * R * Math.cos(mid), cy + r * R * Math.sin(mid) + 5, c, 'mid sm b halo'); return o; },
        hit: { c(c) { if (c !== st.c) go(c); } } });
      const go = c => { st.c = c; if (!E1) { st.trail = [c]; return; } if (st.trail[st.trail.length - 1] !== c) st.trail.push(c); st.trail = st.trail.slice(-8); st.old = st.now; st.now = lay(); say(); tween(650, u => { st.t = u; v.draw(); }); }, say = () => { const a = [...st.now].slice(1, 6); s.say(`“${st.c}”最近的五个字：${a.map(([c, p]) => `${c}（${num(p[2])}）`).join('、')}。${st.mode === 'before' ? '这是训练开始前的随机数，邻居毫无道理。维数高、字又多，随便挑也总能碰到几个方向相近的，所以看相似度的同时，还要看邻居是谁。' : '走过的路：' + st.trail.join('→') + '。'}`); };
      seg(s, { label: '参数取自', opts: [['before', '训练前'], ['after', '训练后']], value: 'after', on: x => { st.mode = x; go(st.c); } }); const r = row(s); [...'千日花人水'].forEach(c => btn(r, c, () => go(c)));
      LLM.mini().then(m => { E1 = m.p.E; E0 = new NN.GPT(m.cfg, 42).p.E; st.now = lay(); v.draw(); say(); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    rope(el) {
      const { stage, view, S, slider, nums, num, clamp, loop, row, btn } = LLM, TH = [.9, .22, .05], A = [.5, 1.1, 2], B = [1.3, .4, 2.9], st = { m: 3, g: 4 }, s = stage(el, { wide: true, title: '两根指针，一起往后挪', hint: '每个表盘代表两维。蓝针是前面那个字，黄针是后面那个字，各自按座位号转动。拖动“前字的位置”，指针都在转，夹角却不动。' });
      const v = view(s, { h: w => clamp(w * .3, 200, 330), label: '旋转位置编码', draw(w, h) { const R = Math.min(w / 6.8, h / 2 - 34); let o = ''; TH.forEach((t, i) => { const cx = w * (i + .5) / 3, cy = R + 8, a = A[i] + st.m * t, b = B[i] + (st.m + st.g) * t, P = (q, r) => [cx + r * Math.cos(q - Math.PI / 2), cy + r * Math.sin(q - Math.PI / 2)]; o += S.c(cx, cy, R, 'f-card s-ink', 'stroke-width="2.5"'); for (let k = 0; k < 12; k++) o += S.l(...P(k * Math.PI / 6, R * .88), ...P(k * Math.PI / 6, R * .96), 's-ink2', 1.5); let df = ((b - a) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); const cw = df <= Math.PI ? 1 : 0; if (!cw) df = 2 * Math.PI - df; const p = P(a, R * .42), q = P(b, R * .42); o += `<path d="M${cx} ${cy}L${p[0].toFixed(1)} ${p[1].toFixed(1)}A${R * .42} ${R * .42} 0 0 ${cw} ${q[0].toFixed(1)} ${q[1].toFixed(1)}Z" class="f-rule"/>` + S.arrow(cx, cy, ...P(a, R * .82), 'qing', 5) + S.arrow(cx, cy, ...P(b, R * .82), 'huang', 5) + S.c(cx, cy, 6) + S.t(cx, cy + R + 24, `夹角 ${num(df * 180 / Math.PI, 0)}°`, 'mid b') + S.t(cx, cy + R + 44, ['快针', '中针', '慢针'][i] + (R < 60 ? `，每位 ${num(t * 180 / Math.PI, 0)}°` : `：每个位置转 ${num(t * 180 / Math.PI, 0)}°`), 'mid sm f-ink2'); }); return o; } });
      const N = nums(s, [['d', '三组点积之和，也就是匹配分']]), a = slider(s, { label: '前字的位置 $m$', min: 0, max: 60, step: .1, value: 3, k: 'qing', fmt: x => '第 ' + num(x, 0) + ' 位', on: x => { L.stop(); st.m = x; up(); } }); slider(s, { label: '相隔几个字 $n-m$', min: 0, max: 40, step: 1, value: 4, k: 'huang', fmt: x => x + ' 个', on: x => { st.g = x; up(); } });
      const up = () => { N({ d: num(TH.reduce((q, t, i) => q + Math.cos(B[i] - A[i] + st.g * t), 0), 3) }); v.draw(); s.say('改变间隔，夹角和匹配分才会变；整体往后挪多远，匹配分都一样。三根针转速不同，近处靠快针分辨，远处靠慢针分辨。'); }, L = loop(s, dt => { st.m += dt * 2.2; if (st.m >= 40) return false; a.set(st.m); up(); }); btn(row(s), '整体往后挪', () => { if (st.m >= 39) st.m = 0; L.on ? L.stop() : L.start(); }, 'go'); up(); s.onshow = () => { if (!LLM.calm) L.start(); };
    }
  },
  code: { rope: `import numpy as np

def rotate(v, pos, theta=0.3):               # 按座位号转一个角度
    c, s = np.cos(pos * theta), np.sin(pos * theta)
    return np.array([c * v[0] - s * v[1], s * v[0] + c * v[1]])

q, k = np.array([1.0, 0.2]), np.array([0.7, 0.9])
for m, n in [(2, 5), (12, 15), (99_002, 99_005)]:      # 都相隔 3 个字
    print(m, n, round(float(rotate(q, m) @ rotate(k, n)), 6))   # 点积一模一样

E = np.arange(24).reshape(6, 4)                # 一张很小的嵌入表：6 个字，每字 4 维
one_hot = np.array([0, 0, 1, 0, 0, 0])
print(one_hot @ E, E[2])                      # 查表＝矩阵乘法 → 都是 [ 8  9 10 11]` }
});
