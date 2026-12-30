LLM.chapter({
  id: 'block', vol: 2, title: '叠成一座塔', topic: 'MLP、残差、归一化', ask: '注意力之外，Transformer 还有什么？为什么能叠一百层？',
  html: String.raw`
<section class="part gut"><h2>注意力只搬运，不加工</h2>
<p>回头看注意力的公式：输出是各个值的加权平均。权重再聪明，平均终究是平均，它只能把信息从一个字搬到另一个字，不能产生新东西。搬来以后，每个字还得自己消化一下。</p>
<p>负责消化的是第 4 章见过的多层感知机（<dfn>MLP</dfn>），每个字单独过一遍，互不打扰：</p>
<div class="eq">$$\operatorname{MLP}(\da{x})=\operatorname{ReLU}(\da{x}\,\pa{W_1})\,\pa{W_2}$$</div>
<p class="read">先乘一张表，把 d 维展开成 4d 维；折一下；再乘一张表，压回 d 维。</p>
<p>中间那 4d 个神经元，每个都像一个小探测器：自己那一列权重跟输入做点积，匹配上了就亮，亮了就往输出里写点东西。它们探测的是什么？训练完可以打开看看。下面是本站小模型里真实的神经元：</p></section>
<figure data-viz="cells"></figure>
<section class="part gut"><h2>没人教过它什么是时间</h2>
<p>第 1 层第 4 个神经元，在“时、今、犹、经”这些跟时间有关的字上亮；第 205 个，偏爱月、雪、剑，都是又白又亮的东西。没有人给字贴过标签，它们是为了把下一个字猜准，自己长出来的。</p>
<p>也要说实话：512 个神经元里，这样一目了然的是少数，多数会对好几种不相干的字亮。概念的数目比神经元多，网络就让一个神经元兼职，这叫<dfn>叠加</dfn>（superposition），也是大模型难以看懂的原因之一。</p></section>
<section class="part gut"><h2>残差：主河道一路畅通</h2>
<div class="note"><p>“残差”的意思是：每层只需要学“还差多少”，而不必重新造出整个答案。</p></div>
<p>第 5 章留下一个难题：责任每过一层就乘一个系数，几十层下来不是消失就是爆炸。解法出奇地简单，每层不替换输入，只在输入上<b>加一点</b>：</p>
<div class="eq">$$\da{x}\leftarrow \da{x}+f(\da{x})$$</div>
<p>求一下导就明白它为什么管用：</p>
<div class="eq">$$\frac{\partial}{\partial \da{x}}\bigl(\da{x}+f(\da{x})\bigr)=1+f'(\da{x})$$</div>
<p class="read">不管这一层学得怎么样，梯度里永远有一个 1，能原样传到上一层。</p>
<p>可以把它想成一条河。主河道从第一层直通最后一层，每一层只是岸边的一个作坊：从河里舀水，加工，再倒回去。信息想走就一直走，不会被迫在每一层都重新加工一遍。</p>
<h3>归一化：控制水位</h3>
<p>一直往里加，水位会越来越高。所以每个作坊舀水之前，先把水量调到标准，再加工。现在通用的是<dfn>RMSNorm</dfn>，除以自己的均方根，再乘一组可训练的增益 $\pa{g}$：</p>
<div class="eq">$$\operatorname{RMSNorm}(\da{x})=\frac{\da{x}}{\sqrt{\frac1d\sum_i \da{x_i}^2}}\odot\pa{g}$$</div>
<p class="read">把向量的长度调到标准大小，只保留方向，再给每一维乘一个旋钮。⊙ 是逐项相乘。</p>
<p>两样东西各管一头，缺哪个会怎样？下面是现场算的真实实验：一座随机初始化的塔，让 6 组随机输入从底走到顶，再让梯度从顶走回底。</p></section>
<figure data-viz="depth"></figure>
<section class="part gut"><h2>两样都要</h2>
<ul><li><b>什么都不加：</b>系数偏离 1 一点点，数值和梯度就跟着指数走。</li><li><b>只有残差：</b>河水越加越多，爆炸得更快。</li><li><b>只有归一化：</b>大小管住了，可是几十层之后，不同的输入变得几乎一样，模型分不清谁是谁。</li><li><b>两样都有：</b>大小平稳，不同的输入也还分得开。</li></ul>
<p>GPT-2 又加了一个小动作：每层输出的初始值再除以 $\sqrt{2L}$（L 是层数，每层有两个作坊），让刚开局的河水几乎不涨。打开第三个开关看看。本站的小模型也是这样初始化的。</p></section>
<section class="part gut"><h2>一层楼的完整图纸</h2>
<p>现在可以写出 Transformer 的一层了，只有两行：</p>
<div class="eq">$$\begin{aligned}\da{x}&\leftarrow \da{x}+\operatorname{Attention}(\operatorname{Norm}(\da{x}))\\ \da{x}&\leftarrow \da{x}+\operatorname{MLP}(\operatorname{Norm}(\da{x}))\end{aligned}$$</div>
<p class="read">先开会交流，再各自消化。每次都先归一化，算完加回主河道。</p>
<p>把这一层原样叠 $L$ 次，就是整个模型。参数量也能直接数出来。注意力有四张 $d\times d$ 的表，MLP 有 $d\times4d$ 和 $4d\times d$ 两张：</p>
<div class="eq">$$\pa{\text{参数}}\approx L\cdot(\underbrace{4d^2}_{\text{注意力}}+\underbrace{8d^2}_{\text{MLP}})+\underbrace{Vd}_{\text{嵌入}}=12Ld^2+Vd$$</div>
<p>拿 GPT-3 验算：$12\times96\times12288^2\approx1739$ 亿，加上嵌入表 6 亿，正好是人们常说的 1750 亿。换个型号，自己造一座：</p></section>
<figure data-viz="tower"></figure>
<section class="part gut"><h2>近十年，骨架几乎没变</h2>
<p>从 2017 年的论文到今天，换掉的都是零件，思路是一样的：</p>
<div class="scroll wide"><table><thead><tr><th>零件</th><th>GPT-2（2019）</th><th>Llama 3（2024）</th><th>DeepSeek-V3（2024）</th></tr></thead><tbody>
<tr><td>归一化</td><td>LayerNorm</td><td>RMSNorm</td><td>RMSNorm</td></tr>
<tr><td>位置</td><td>可训练的位置表</td><td>RoPE</td><td>RoPE</td></tr>
<tr><td>注意力</td><td>多头</td><td>分组查询 GQA</td><td>压缩键值 MLA</td></tr>
<tr><td>MLP</td><td>GELU</td><td>SwiGLU</td><td>SwiGLU，大部分层换成混合专家 MoE</td></tr></tbody></table></div>
<p>LayerNorm 比 RMSNorm 多一步减均值，后来发现可以省掉。GELU 是把 ReLU 的折角磨圆。<dfn>SwiGLU</dfn> 多一张表当闸门，$(\operatorname{Swish}(\da{x}\pa{W_1})\odot \da{x}\pa{W_3})\,\pa{W_2}$，两路相乘，效果稍好，所以 Llama 的 MLP 有三张表。混合专家第 16 章再讲。</p></section>`,
  sum: ['注意力负责字与字交流，MLP 负责每个字自己加工。大约三分之二的参数在 MLP 里。', '残差让信息和梯度有一条直通的主河道，归一化控制水位。两样都有，才能叠到上百层。', '参数量约等于 12·L·d²，再加一张嵌入表。'],
  quiz: { q: '把模型宽度 d 翻倍，层数不变，每层的参数大约变成原来的几倍？', opts: ['2 倍', '4 倍', '8 倍'], right: 1, why: '注意力和 MLP 的每张表都是 d×d 的倍数，所以参数随 d 的平方增长。层数翻倍则只是 2 倍。' },
  viz: {
    cells(el) {
      const { stage, html, seg, slider, row, btn, esc, num, loop } = LLM, F = [[0, 3, '时间词'], [0, 204, '月、雪、剑'], [0, 127, '日与夜'], [1, 245, '诗的第一个字'], [1, 142, '全诗最后一个字']], st = { l: 0, j: 3 }; let A = null, C = [];
      const s = stage(el, { wide: true, title: '打开一个神经元', hint: '在全部 234 首诗上跑一遍，找出让这个神经元最亮的 12 处。蓝色越浓，那个字上越亮。' }), g = html('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:14px 26px;min-height:236px"></div>'); s.view.append(g);
      const draw = () => { if (!A) return; const a = A[st.l], n = C.length, v = i => a[i * 256 + st.j], top = Array.from({ length: n }, (_, i) => i).filter(i => v(i) > 0).sort((x, y) => v(y) - v(x)), used = new Set(), pick = []; for (const i of top) { const k = C[i][0] + '|' + Math.floor(Math.max(0, C[i][1] - 1) / 6); if (used.has(k)) continue; used.add(k); pick.push(i); if (pick.length === 12) break; } const mx = top.length ? v(top[0]) : 1;
        g.innerHTML = pick.length ? pick.map(i => { const [p, k] = C[i], P = POEMS.poems[p], b = i - k, q = Math.floor(Math.max(0, k - 1) / 6), from = q * 6 + 1; let o = k === 0 ? `<span class="zi" style="background:var(--qing);color:var(--paper);font-size:18px">⏎</span>` : ''; for (let t = from; t < from + 6; t++) { const y = Math.max(0, v(b + t)) / mx; o += `<span style="display:inline-block;width:1.28em;text-align:center;border-radius:3px;background:color-mix(in oklab,var(--qing) ${(y * 100).toFixed(0)}%,transparent);color:${y > .5 ? 'var(--paper)' : 'inherit'}">${P.text[t - 1]}</span>`; } return `<div style="font:700 24px/1.5 var(--song);white-space:nowrap">${o}<span style="display:block;font:14px/1.5 var(--sans);color:var(--ink2);white-space:normal">${esc(P.author)}《${esc(P.title.split('·')[0])}》　亮度 ${num(v(i), 1)}</span></div>`; }).join('') : '<p>这个神经元在 234 首诗里一次都没亮过。训练里确实会出现这种“死掉”的神经元。</p>';
        const on = top.length / n; s.say(`第 ${st.l + 1} 层第 ${st.j + 1} 个神经元，在 ${num(on * 100, 0)}% 的位置上亮过。${st.l === 1 && st.j === 142 ? '它只在每首诗的最后一个字上亮，像是在提醒：该画句号了。' : st.l === 0 && st.j === 204 ? '月、雪、剑、色，都跟光亮有关。' : ''}`); };
      const sg = seg(s, { label: '几个看得懂的', opts: F.map((f, i) => [i, f[2]]), value: 0, on: i => { [st.l, st.j] = F[i]; sl.set(st.l * 256 + st.j + 1); draw(); } }), sl = slider(s, { label: '或者任选一个', min: 1, max: 512, step: 1, value: 4, k: 'lv', fmt: x => `第 ${x > 256 ? 2 : 1} 层第 ${(x - 1) % 256 + 1} 个`, on: x => { st.l = x > 256 ? 1 : 0; st.j = (x - 1) % 256; sg.set(-1); draw(); } }); btn(row(s), '随便挑一个', () => { const x = 1 + Math.floor(Math.random() * 512); st.l = x > 256 ? 1 : 0; st.j = (x - 1) % 256; sl.set(x); sg.set(-1); draw(); });
      s.say('正在把 234 首诗读一遍……'); s.onshow = () => LLM.mini().then(m => { const tot = POEMS.poems.reduce((a, p) => a + p.text.length + 1, 0), a = [new Float32Array(tot * 256), new Float32Array(tot * 256)]; C = []; let k = 0, i0 = 0; const some = ms => { const t = performance.now(); while (k < POEMS.poems.length && performance.now() - t < ms) { const ids = [0, ...POEMS.encode(POEMS.poems[k].text)]; m.forward(ids); for (let l = 0; l < 2; l++) a[l].set(m.lc[l].h.subarray(0, ids.length * 256), i0 * 256); ids.forEach((_, i) => C.push([k, i])); i0 += ids.length; k++; } return k < POEMS.poems.length; }, fin = () => { A = a; draw(); }; if (LLM.calm || document.hidden) { some(1e9); fin(); } else loop(s, () => { if (!some(14)) { fin(); return false; } s.say(`正在读诗：${k} / 234 首……`); }).start(); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    depth(el) {
      const { stage, split, view, S, axes, slider, seg, nums, num, sci, clamp, range } = LLM, st = { L: 48, res: true, norm: true, sc: false, g: 1 }; let D;
      const lab = ({ L, res, norm, g }) => { const d = 48, m = 96, n = 6, R = NN.rng(7), rms = a => { let s = 0; for (const x of a) s += x * x; return Math.sqrt(s / a.length); }, sim = x => { let q = 0, c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let a = 0, b = 0, e = 0; for (let k = 0; k < d; k++) { const u = x[i * d + k], v = x[j * d + k]; a += u * v; b += u * u; e += v * v; } q += a / Math.sqrt(b * e || 1); c++; } return q / c; };
        let x = Float64Array.from({ length: n * d }, () => R.normal()); const act = [rms(x)], cs = [sim(x)], C = [], s1 = Math.sqrt(2 / d), s2 = g / Math.sqrt(m);
        for (let l = 0; l < L; l++) { const W = new Float64Array(m * d), U = new Float64Array(d * m), r = new Float64Array(n), u = new Float64Array(n * d), h = new Float64Array(n * m), y = new Float64Array(n * d); for (let i = 0; i < m * d; i++) { W[i] = R.normal() * s1; U[i] = R.normal() * s2; }
          for (let i = 0; i < n; i++) { let q = 0; for (let j = 0; j < d; j++) q += x[i * d + j] ** 2; r[i] = norm ? Math.sqrt(q / d) || 1 : 1; for (let j = 0; j < d; j++) u[i * d + j] = x[i * d + j] / r[i]; for (let k = 0; k < m; k++) { let z = 0; for (let j = 0; j < d; j++) z += W[k * d + j] * u[i * d + j]; h[i * m + k] = z > 0 ? z : 0; } for (let j = 0; j < d; j++) { let z = 0; for (let k = 0; k < m; k++) z += U[j * m + k] * h[i * m + k]; y[i * d + j] = z + (res ? x[i * d + j] : 0); } } C.push({ W, U, r, u, h }); x = y; act.push(rms(x)); cs.push(sim(x)); }
        let G = Float64Array.from({ length: n * d }, () => R.normal()); const gr = [rms(G)]; for (let l = L - 1; l >= 0; l--) { const { W, U, r, u, h } = C[l], B = new Float64Array(n * d), dh = new Float64Array(m), du = new Float64Array(d); for (let i = 0; i < n; i++) { for (let k = 0; k < m; k++) { let z = 0; if (h[i * m + k] > 0) for (let j = 0; j < d; j++) z += U[j * m + k] * G[i * d + j]; dh[k] = z; } let dot = 0; for (let j = 0; j < d; j++) { let z = 0; for (let k = 0; k < m; k++) z += W[k * d + j] * dh[k]; du[j] = z; dot += z * u[i * d + j]; } for (let j = 0; j < d; j++) B[i * d + j] = (norm ? (du[j] - u[i * d + j] * dot / d) / r[i] : du[j]) + (res ? G[i * d + j] : 0); } G = B; gr.unshift(rms(G)); } return { act, gr, cs }; };
      const calc = () => { D = lab({ ...st, g: st.g * (st.sc ? 1 / Math.sqrt(2 * st.L) : 1) }); }; calc();
      const s = stage(el, { wide: true, title: '一座随机塔能站多高', hint: '左图蓝线是每层数值的大小，红线是每层收到的梯度大小，按 10 的次方画，越平越健康。右图是不同输入之间的平均相似度，到 1 就说明模型已经分不清它们。' }), [A, B] = split(s, 'two w'), H = w => clamp(w * .52, 250, 330);
      const v1 = view(s, { into: A, h: H, label: '各层数值与梯度', draw(w, h) { const a = axes({ w, h, l: 52, x: [0, st.L], y: [1e-9, 1e9], logy: true, yt: [1e-9, 1e-6, 1e-3, 1, 1e3, 1e6, 1e9], fy: v => v === 1 ? '1' : '10' + LLM.sup(Math.round(Math.log10(v))), xt: range(5, i => Math.round(st.L * i / 4)), fx: x => x + ' 层', yl: '大小' }), P = q => S.path(q.map((y, i) => [a.X(i), a.Y(clamp(y || 1e-12, 2e-10, 5e9))])), end = (q, k, i, dy) => S.t(a.X(i ? st.L : 0) + (i ? -4 : 6), clamp(a.Y(clamp(q, 2e-10, 5e9)) + dy, 30, h - 44), k === 'qing' ? '数值 ×' + (q > 999 || q < .01 ? sci(q, 0) : num(q, 1)) : '梯度 ×' + (q > 999 || q < .01 ? sci(q, 0) : num(q, 1)), (i ? 'end ' : '') + `b halo f-${k}`); return a.svg + S.p(P(D.act), 's-qing f-none', 4) + S.p(P(D.gr), 's-zhu f-none', 4) + end(D.act[st.L], 'qing', 1, D.act[st.L] >= 1 ? -12 : 24) + end(D.gr[0], 'zhu', 0, D.gr[0] >= 1 ? -12 : 24); } });
      const v2 = view(s, { into: B, h: H, label: '输入相似度', draw(w, h) { const a = axes({ w, h, l: 40, x: [0, st.L], y: [0, 1.05], yt: [0, .5, 1], xt: [0, st.L], fx: x => x + ' 层', yl: '不同输入有多像' }), y = D.cs[st.L]; return a.svg + S.p(S.path(D.cs.map((c, i) => [a.X(i), a.Y(clamp(c, 0, 1.05))])), 's-ink f-none', 4) + S.c(a.X(st.L), a.Y(clamp(y, 0, 1)), 6) + S.t(a.X(st.L) - 10, a.Y(clamp(y, 0, 1)) + (y > .8 ? 26 : -12), num(y), 'end b halo'); } });
      const tg = (k, l) => seg(s, { label: l, opts: [[true, '有'], [false, '无']], value: st[k], on: x => { st[k] = x; up(); } }); tg('res', '残差连接'); tg('norm', '归一化'); tg('sc', '初始值再除以 √(2L)');
      slider(s, { label: '每层的放大系数', min: .5, max: 1.5, value: 1, step: .05, k: 'lv', on: x => { st.g = x; up(); } }); slider(s, { label: '层数 L', min: 4, max: 96, step: 1, value: 48, k: 'lv', fmt: x => x + ' 层', on: x => { st.L = x; up(); } });
      const up = () => { calc(); v1.draw(); v2.draw(); const a = D.act[st.L], c = D.cs[st.L]; s.say(a > 1e3 ? '数值失控地变大。真实训练里，这样的塔第一步就会炸。' : a < 1e-3 ? '数值缩到几乎为零，信号死在半路上，梯度也一样。' : c > .95 ? `大小是稳的，但不同输入的相似度到了 ${num(c, 3)}，走到塔顶时它们几乎变成了同一个东西。` : st.sc ? '河水几乎没有涨，不同输入依然泾渭分明。这就是 GPT 系列开局时的样子。' : '数值和梯度都在正常范围，输入之间也还分得开。'); }; up();
    },
    tower(el) {
      const { stage, split, view, S, seg, slider, nums, num, cn, clamp, range, html } = LLM, PR = { me: { n: '本站小模型', V: 1157, T: 25, d: 64, L: 2, H: 4, ff: 256, tied: 1 }, g2: { n: 'GPT-2 小号', V: 50257, T: 1024, d: 768, L: 12, H: 12, ff: 3072, tied: 1, bias: 1 }, g3: { n: 'GPT-3', V: 50257, T: 2048, d: 12288, L: 96, H: 96, ff: 49152, tied: 1, bias: 1 }, l3: { n: 'Llama 3 8B', V: 128256, T: 0, d: 4096, L: 32, H: 32, Kv: 8, ff: 14336, gated: 1 } }; let c = { ...PR.g3 };
      const count = c => { const hd = c.d / c.H, att = 2 * c.d * c.d + 2 * c.d * (c.Kv || c.H) * hd + (c.bias ? 4 * c.d : 0), mlp = (c.gated ? 3 : 2) * c.d * c.ff + (c.bias ? c.ff + c.d : 0), nm = (c.bias ? 2 : 1) * c.d; return { att, mlp, emb: c.V * c.d * (c.tied ? 1 : 2) + c.T * c.d, nm, all: (att + mlp + 2 * nm) * c.L + nm + c.V * c.d * (c.tied ? 1 : 2) + c.T * c.d }; };
      const s = stage(el, { wide: true, title: '造一座自己的塔', hint: '左边一层楼就是一层 Transformer。右边是其中一层的内部，数字是这一层里各个零件的参数个数。' }), [A, B] = split(s, 'two'), H = w => clamp(w * .95, 380, 460);
      const vt = view(s, { into: A, h: H, label: '塔', draw(w, h) { const n = Math.min(c.L, 18), base = h - 42, top = 64, fh = Math.min(58, (base - top) / n), q = count(c), sa = q.att / (q.att + q.mlp), W0 = Math.min(w * .74, 150 + 34 * Math.log10(c.d) * 1.5), cx = w * .5; let o = S.r(cx - W0 * .62, base, W0 * 1.24, 16, 'f-ink') + S.r(cx - W0 * .72, base + 16, W0 * 1.44, 12, 'f-ink', 'opacity=".75"');
          for (let i = 0; i < n; i++) { const k = 1 - .42 * i / Math.max(6, n), bw = W0 * k * .8, y = base - (i + 1) * fh, ew = W0 * k * 1.12, eh = Math.min(13, fh * .42); o += S.r(cx - bw / 2, y + eh, bw * sa, fh - eh, 'f-lv', 'opacity=".55"') + S.r(cx - bw / 2 + bw * sa, y + eh, bw * (1 - sa), fh - eh, 'f-lv') + `<path d="M${cx - ew / 2 - 5} ${y + eh - 5}Q${cx - ew / 2 + 8} ${y + eh} ${cx - bw / 2} ${y + 2}L${cx + bw / 2} ${y + 2}Q${cx + ew / 2 - 8} ${y + eh} ${cx + ew / 2 + 5} ${y + eh - 5}L${cx + ew / 2 - 6} ${y + eh + 2}L${cx - ew / 2 + 6} ${y + eh + 2}Z" class="f-ink"/>`; }
          const k = 1 - .42 * n / Math.max(6, n), y = base - n * fh, rw = W0 * k; o += `<path d="M${cx - rw * .55} ${y + 4}Q${cx - 12} ${y - 6} ${cx} ${y - 34}Q${cx + 12} ${y - 6} ${cx + rw * .55} ${y + 4}Z" class="f-ink"/>` + S.l(cx, y - 30, cx, y - 50, 's-ink', 3) + S.c(cx, y - 52, 5, 'f-huang'); o += S.t(cx, base + 13, '嵌入表', 'mid sm f-paper b') + S.t(8, 18, `${c.L} 层${c.L > 18 ? '，只画出 18 层' : ''}`, 'b'); return o + S.r(8, 32, 13, 13, 'f-lv', 'opacity=".55"') + S.t(27, 43, '注意力', 'sm') + S.r(80, 32, 13, 13, 'f-lv') + S.t(99, 43, 'MLP', 'sm'); } });
      const vb = view(s, { into: B, h: H, label: '一层的内部', draw(w, h) { const q = count(c), x0 = 46, bx = 120, bw = Math.min(w - bx - 6, 330), box = (y, H2, t, sub, k, op) => S.r(bx, y, bw, H2, 'f-card s-lv', 'rx="4" stroke-width="2"') + S.r(bx, y, 8, H2, 'f-lv', op ? 'opacity=".55"' : '') + S.t(bx + 22, y + 25, t, 'b') + S.t(bx + 22, y + 46, sub, 'sm f-ink2') + S.t(bx + 22, y + H2 - 12, cn(k), 'xl f-lv'); const y1 = h * .56, y2 = h * .1, bh = h * .26, nb = y => S.r(bx, y, bw, 26, 'f-none s-ink2', 'rx="4"') + S.t(bx + 22, y + 18, '归一化', 'sm b'); let o = S.arrow(x0, h - 2, x0, 6, 'qing', 9, 'opacity=".85"') + S.t(x0 - 12, h - 10, 'x', 'end m f-qing');
          for (const [y, yb] of [[y1, y1 + bh + 12], [y2, y2 + bh + 12]]) { const yi = yb + 13, yo = y + bh / 2; o += S.arrow(x0, yi, bx - 3, yi, 'qing', 2.5) + nb(yb) + S.arrow(bx + bw * .5, yb, bx + bw * .5, y + bh + 1, 'qing', 2) + S.arrow(bx, yo, x0 + 15, yo, 'qing', 2.5) + S.c(x0, yo, 14, 'f-paper s-ink', 'stroke-width="2"') + S.t(x0, yo + 7, '＋', 'mid lg b'); }
          const hd = c.d / c.H; return o + box(y1, bh, '注意力', c.Kv ? `${c.H} 个查询头，${c.Kv} 组键值` : `${c.H} 个头，每头 ${num(hd, 0)} 维`, q.att, 1) + box(y2, bh, 'MLP', `${c.d} → ${c.ff} → ${c.d}${c.gated ? '，带闸门' : ''}`, q.mlp); } });
      const bar = html('<div style="grid-column:1/-1;display:flex;height:34px;border:1.5px solid var(--ink);border-radius:3px;overflow:hidden;font-size:14px;line-height:31px;white-space:nowrap"></div>'); s.view.firstElementChild.append(bar);
      const N = nums(s, [['n', '总参数', 'pa'], ['m', '按 16 位存，要占']]), sg = seg(s, { label: '型号', opts: Object.entries(PR).map(([k, v]) => [k, v.n]), value: 'g3', on: k => { c = { ...PR[k] }; sL.set(c.L); sd.set(c.d); up(); } });
      const sL = slider(s, { label: '层数 L', min: 1, max: 128, step: 1, value: 96, k: 'lv', fmt: x => x + ' 层', on: x => { c.L = x; sg.set(''); up(); } }), sd = slider(s, { label: '宽度 d', min: 32, max: 16384, value: 12288, log: true, k: 'lv', fmt: x => Math.round(x) + ' 维', on: x => { const r = c.ff / c.d; c.d = Math.max(c.H, Math.round(x / c.H) * c.H); c.ff = Math.round(c.d * r); sg.set(''); up(); } });
      const up = () => { const q = count(c), a = q.att * c.L, m = q.mlp * c.L, gb = q.all * 2; N({ n: cn(q.all), m: gb >= 1e12 ? num(gb / 1e12, 1) + ' TB' : gb >= 1e9 ? num(gb / 1e9, 1) + ' GB' : gb >= 1e6 ? num(gb / 1e6, 0) + ' MB' : num(gb / 1e3, 0) + ' KB' }); bar.innerHTML = [[q.emb, 'var(--ink2)', 'var(--paper)', '嵌入'], [a, 'color-mix(in oklab,var(--lv) 55%,var(--paper))', 'var(--ink)', '注意力'], [m, 'var(--lv)', 'var(--paper)', 'MLP']].map(([n, b, f, t]) => `<span style="width:${n / q.all * 100}%;background:${b};color:${f};padding-left:${n / q.all > .1 ? 8 : 0}px;overflow:hidden">${n / q.all > .1 ? `${t} ${num(n / q.all * 100, 0)}%` : ''}</span>`).join(''); vt.draw(); vb.draw(); s.say(`一层有 ${cn(q.att + q.mlp + 2 * q.nm)} 个参数，叠 ${c.L} 层，加上嵌入表，一共 ${cn(q.all)}。${q.emb / q.all > .3 ? '塔很矮，嵌入表占了一大块。' : '塔一高，参数几乎全在楼层里。'}`); }; up(); void range;
    }
  }
});
