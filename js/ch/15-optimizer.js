/* SW、WM：真实训练记录。40 首诗、77232 个参数、批次 8、240 步，每 5 步取平均。 */
(function () {
const SW = [{"lr":0.0001,"f":5.173,"L":[6.07,6.06,6.02,5.99,5.95,5.92,5.89,5.86,5.83,5.8,5.78,5.76,5.73,5.71,5.71,5.67,5.65,5.66,5.63,5.6,5.6,5.57,5.56,5.55,5.53,5.51,5.5,5.48,5.47,5.46,5.43,5.43,5.4,5.37,5.38,5.35,5.34,5.33,5.31,5.3,5.29,5.26,5.26,5.25,5.21,5.22,5.2,5.18]},{"lr":0.0003,"f":4.074,"L":[6.06,6.03,5.95,5.9,5.82,5.76,5.7,5.65,5.61,5.56,5.52,5.49,5.42,5.38,5.37,5.31,5.25,5.25,5.19,5.13,5.1,5.05,5.02,4.98,4.93,4.88,4.85,4.8,4.78,4.74,4.68,4.67,4.61,4.55,4.54,4.5,4.46,4.44,4.37,4.37,4.35,4.28,4.27,4.24,4.18,4.16,4.13,4.09]},{"lr":0.001,"f":1.786,"L":[6.05,5.95,5.83,5.73,5.57,5.45,5.33,5.21,5.08,4.95,4.82,4.73,4.55,4.43,4.38,4.24,4.08,4.04,3.9,3.77,3.68,3.57,3.52,3.42,3.31,3.24,3.18,3.07,3.05,2.97,2.87,2.85,2.74,2.63,2.61,2.55,2.46,2.42,2.32,2.3,2.25,2.15,2.13,2.06,1.97,1.92,1.88,1.8]},{"lr":0.004,"f":0.182,"L":[6,5.79,5.55,5.31,4.88,4.44,4.06,3.73,3.45,3.15,2.91,2.77,2.39,2.2,2.15,1.94,1.67,1.62,1.42,1.26,1.1,1,0.9,0.85,0.69,0.66,0.56,0.49,0.45,0.43,0.35,0.36,0.32,0.27,0.27,0.24,0.23,0.23,0.21,0.22,0.2,0.2,0.2,0.18,0.19,0.19,0.18,0.18]},{"lr":0.03,"f":0.207,"L":[5.85,5.26,4.39,3.96,3.35,2.75,2.25,2.01,1.88,1.42,1.5,1.32,1.04,0.92,1.04,0.9,0.75,0.65,0.62,0.51,0.52,0.48,0.49,0.55,0.39,0.42,0.44,0.38,0.36,0.36,0.31,0.41,0.28,0.27,0.3,0.25,0.21,0.24,0.21,0.23,0.22,0.23,0.24,0.2,0.21,0.24,0.21,0.2]},{"lr":0.1,"f":3.547,"L":[5.77,5.23,5.38,5.3,4.82,4.42,4.29,4.21,4.33,4.2,4.2,4.09,4.04,4.05,4.02,3.93,3.93,4,3.95,3.87,3.76,3.88,3.95,4.12,3.91,4.15,4.03,3.9,3.98,3.9,3.92,3.93,3.94,3.97,4.04,4,3.89,3.76,3.87,4.01,4.06,4.08,3.94,3.81,3.8,3.7,3.47,3.61]}], WM = [{"f":0.54,"L":[5.73,5.1,4.84,4.7,4.41,4.06,3.85,3.73,3.57,3.32,3.27,3.07,2.82,2.71,2.68,2.54,2.36,2.32,2.13,2.06,1.85,1.7,1.59,1.63,1.33,1.21,1.27,1.05,1.15,1.03,0.83,1.18,0.94,0.8,0.86,0.71,0.61,0.66,0.57,0.61,0.61,0.53,0.56,0.54,0.68,0.56,0.53,0.43]},{"f":0.205,"L":[5.92,5.55,4.96,4.39,3.74,3.06,2.61,2.18,1.96,1.54,1.52,1.3,1.02,0.9,0.91,0.79,0.67,0.54,0.52,0.46,0.39,0.32,0.33,0.44,0.29,0.32,0.32,0.27,0.28,0.24,0.24,0.3,0.25,0.24,0.27,0.23,0.22,0.21,0.21,0.21,0.2,0.22,0.23,0.19,0.22,0.25,0.22,0.21]},{"f":0.155,"L":[5.92,5.55,4.96,4.39,3.74,3.06,2.61,2.17,1.96,1.54,1.52,1.29,1.01,0.88,0.9,0.78,0.65,0.53,0.46,0.4,0.37,0.29,0.27,0.34,0.23,0.24,0.19,0.19,0.19,0.17,0.18,0.19,0.17,0.17,0.17,0.16,0.16,0.16,0.16,0.17,0.16,0.16,0.16,0.16,0.15,0.16,0.15,0.16]}];
LLM.chapter({
  id: 'optimizer', vol: 3, title: '怎么下山才又快又稳', topic: '优化器与学习率', ask: '梯度只告诉你方向。步子多大？要不要带惯性？什么时候该慢下来？',
  html: String.raw`
<section class="part gut"><h2>指南针有点抖</h2>
<p>严格说，梯度应该用全部数据来算。可数据有几万亿词元，算一次就要跑到天荒地老。所以每一步只抽一小批，用这一小批的梯度代替整体的梯度。这就是<dfn>随机梯度下降</dfn>（SGD）里“随机”两个字的来历。</p>
<p>抽样就有误差。设单个样本的梯度围着真值波动，方差是 $\sigma^2$，那么 $B$ 个独立样本取平均：</p>
<div class="eq">$$\operatorname{Var}\Bigl(\frac1B\sum_{i=1}^{B}\er{g_i}\Bigr)=\frac{1}{B^2}\cdot B\sigma^2=\frac{\sigma^2}{B}\quad\Rightarrow\quad\text{误差}\propto\frac1{\sqrt B}$$</div>
<p class="read">批次放大 4 倍，误差只减一半。准确度越往上越贵。</p>
<p>下面的箭头全是真的：24 首诗各算一次梯度，再随机抽 B 首取平均，看它和全体平均差多少度。</p></section>
<figure data-viz="batch"></figure>
<section class="part gut"><h2>批次选多大</h2>
<p>太小，方向乱抖，还喂不饱显卡；太大，方向早就够准了，多算的部分白费。中间有一个划算的位置，叫<dfn>临界批次</dfn>。它不是固定的：训练初期信号强，小批次就够；越到后面信号越弱，需要的批次越大。</p>
<p>抖动也不全是坏事，它能把参数从不太好的小坑里晃出来。</p></section>
<section class="part gut"><h2>真正的难处：山谷又长又窄</h2>
<p>假设附近的地形是个碗，一个方向陡，曲率 $a$；另一个方向缓，曲率 $b$：</p>
<div class="eq">$$\er{L}=\tfrac12\bigl(a\,\pa{x}^2+b\,\pa{y}^2\bigr)$$</div>
<ul class="steps"><li><span>梯度是 $(a\pa{x},\,b\pa{y})$，走一步：</span>$$\pa{x}\leftarrow(1-\eta a)\,\pa{x}\qquad \pa{y}\leftarrow(1-\eta b)\,\pa{y}$$</li><li><span>想让 x 不发散，必须 $|1-\eta a|<1$，也就是</span>$$\eta<\frac2a$$</li><li><span>步子被陡的方向卡死之后，缓的方向每步只缩小</span>$$1-\eta b\approx1-\frac{2b}{a}$$</li></ul>
<p class="read">陡的方向逼你迈小步，缓的方向嫌你走得慢。两者的比值 a/b 叫条件数，走完全程需要的步数和它成正比。</p>
<p>真实模型里，这个比值可以大到几万。只用一个学习率，注定顾此失彼。于是有了两个补救办法。</p></section>
<section class="part gut"><h2>办法一：带上惯性</h2>
<p><dfn>动量</dfn>（momentum）不直接用当前的梯度，而是用它的滑动平均：</p>
<div class="eq">$$\er{m}\leftarrow\beta\,\er{m}+(1-\beta)\,\er{g}$$</div>
<p class="read">新的方向，九成照旧，一成听眼前的梯度（β 常取 0.9）。</p>
<p>来回摆动的方向，正负相互抵消；一直朝同一边的方向，越攒越稳。像从山上滚下来的石头，不会因为一颗小石子就拐弯。平均大约覆盖最近 $1/(1-\beta)=10$ 步，抽样带来的抖动也被抹平了。</p></section>
<section class="part gut"><h2>办法二：每个参数配一把尺子</h2>
<p>再记一笔账：每个参数的梯度，平时有多大？用平方的滑动平均来记：</p>
<div class="eq">$$\er{v}\leftarrow\beta_2\,\er{v}+(1-\beta_2)\,\er{g}^2\qquad\pa{\theta}\leftarrow\pa{\theta}-\eta\,\frac{\er{m}}{\sqrt{\er{v}}+\epsilon}$$</div>
<p class="read">用“平时的大小”去除，梯度一贯大的参数步子收小，一贯小的步子放大。ε 是防止除以零的极小数。</p>
<p>只用后一半叫 RMSProp，两样都用就是 <dfn>Adam</dfn>，训练大模型的默认选择。除过以后，每个参数一步大约都移动 $\eta$，跟梯度的绝对大小无关。所以 Adam 的学习率有很直白的意思：<b>一步最多挪多远</b>。</p>
<h3>开头几步要修正</h3>
<p>$\er{m}$ 从 0 起步，前几步会偏小。假设梯度一直是同一个 $\er{g}$，把递推式展开：</p>
<div class="eq">$$\er{m_t}=(1-\beta)\bigl(1+\beta+\cdots+\beta^{t-1}\bigr)\er{g}=(1-\beta^t)\,\er{g}$$</div>
<p class="read">第 1 步时，m 只有真实值的十分之一。</p>
<p>所以把它除以 $1-\beta^t$ 就准了，$\er{v}$ 同理。这一步叫偏差修正，几十步以后分母趋近于 1，自动失效。</p>
<p>四种走法一起出发，看谁先到谷底。可以换地形，也可以点画面任意位置换起点：</p></section>
<figure data-viz="race"></figure>
<section class="part gut"><h2>各有各的麻烦</h2>
<ul><li><b>窄山谷：</b>SGD 在两壁之间来回弹，前进得很慢。Adam 把两个方向的步子调成一样，快了好几倍。</li><li><b>斜山谷：</b>只把山谷转了一个角度，Adam 的优势就缩水了。它只会一个参数一个参数地调，对“两个参数要一起动”的方向无能为力。近来的 <dfn>Muon</dfn> 就是冲着这一点来的：把整张权重表的更新当成一个矩阵，让它在各个方向上的力度大致相等。</li><li><b>马鞍：</b>一个方向是谷底，另一个方向是山顶，正中间梯度接近 0，像是到了终点。在上亿维的空间里，每个方向都恰好往上翘的地方极少，马鞍远比真正的坑多。Adam 会自动放大步子，很快就滑出去。</li><li><b>悬崖：</b>某处突然极陡，一步就被甩出画面。打开“梯度裁剪”再试一次。</li></ul></section>
<section class="part gut"><h2>安全带：梯度裁剪</h2>
<p>规则很简单。把所有参数的梯度看成一个超长的向量，长度超过上限 $c$，就整体按比例缩回到 $c$：</p>
<div class="eq">$$\text{若 }\lVert\er{g}\rVert>c,\quad \er{g}\leftarrow\er{g}\cdot\frac{c}{\lVert\er{g}\rVert}$$</div>
<p class="read">方向不变，只限制最远能走多远。</p>
<p>大模型训练几乎都开着它，常见的上限是 1。遇到一批古怪的数据，它能避免一步毁掉几周的成果。</p></section>
<section class="part gut"><h2>学习率：最要紧的一个数</h2>
<p>下面是真实实验。同一个 7 万参数的 GPT，同样 40 首诗，都走 240 步，只换学习率：</p></section>
<figure data-viz="sweep"></figure>
<section class="part gut"><h2>先热身，再冲刺，最后慢下来</h2>
<p>学习率不必从头到尾一个样。如今几乎所有大模型都用同一种形状：</p>
<ul><li><b>预热</b>（warmup）：头几百到几千步，从接近 0 慢慢升到最高。这时参数还是随机的，Adam 的两本账也才刚开始记，方向和尺子都不可靠，迈大步容易走歪。</li><li><b>余弦衰减：</b>之后沿着半个余弦波慢慢降下来。后期离谷底不远，抽样的抖动成了主要矛盾，步子越小，停得越准。</li></ul>
<div class="eq">$$\eta(t)=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\Bigl(1+\cos\frac{\pi\,(t-t_0)}{T-t_0}\Bigr)$$</div>
<p class="read">t₀ 是预热结束的那一步，T 是总步数。余弦从 1 走到 −1，学习率就从最高平滑地降到最低。</p></section>
<figure data-viz="schedule"></figure>
<section class="part gut"><h2>权重衰减：别长得太胖</h2>
<p>每走一步，顺手把所有权重往 0 拉一点点：</p>
<div class="eq">$$\pa{\theta}\leftarrow\pa{\theta}-\eta\lambda\,\pa{\theta}$$</div>
<p>没有用处的权重会慢慢萎缩，只有不断被梯度“续费”的才留得下来。这能让函数更平滑，也稳住了训练。把它和 Adam 的梯度账本分开算，就叫 <dfn>AdamW</dfn>，本站小模型用的正是它。</p></section>
<section class="part gut"><h2>三份真实的配方</h2>
<div class="scroll wide"><table><thead><tr><th></th><th>本站小模型</th><th>GPT-3</th><th>Llama 3 405B</th></tr></thead><tbody>
<tr><td>优化器</td><td>AdamW</td><td>Adam 加权重衰减</td><td>AdamW</td></tr>
<tr><td>最高学习率</td><td>3×10⁻³</td><td>6×10⁻⁵</td><td>8×10⁻⁵</td></tr>
<tr><td>预热</td><td>60 步</td><td>头 3.75 亿词元</td><td>8000 步</td></tr>
<tr><td>之后</td><td>余弦降到 10⁻⁴</td><td>余弦降到最高值的 10%</td><td>余弦降到最高值的 1%</td></tr></tbody></table></div>
<p>模型越大，合适的学习率越小。因为一层里的参数越多，每个都挪一点，加起来输出就变了一大截。</p></section>
<section class="part gut"><h2>代码</h2><p>裁剪、惯性、尺子、修正、衰减、余弦，全部加起来不到二十行。用它去走那个又长又窄的山谷：</p><div class="wide" data-code="adamw"></div></section>`,
  sum: ['每一步的梯度是抽样估计出来的，误差随批次的平方根下降。', 'Adam 等于惯性加上每个参数自己的尺子，一步大约就挪一个学习率那么远。', '学习率先预热后衰减，再加上梯度裁剪，是大模型训练的标准配置。'],
  quiz: { q: '批次从 100 增加到 400，梯度估计的误差大约变成原来的多少？', opts: ['1/4', '1/2', '1/16'], right: 1, why: '误差和 √B 成反比。B 变成 4 倍，√B 变成 2 倍，误差减半。计算量却实实在在涨了 4 倍。' },
  viz: {
    batch(el) {
      const { stage, split, view, S, slider, seg, nums, btn, row, num, clamp, range, loop } = LLM, PS = POEMS.train.slice(0, 24).map(p => p.text), C = ['⏎', ...new Set(PS.join(''))], id = Object.fromEntries(C.map((c, i) => [c, i])), D = PS.map(p => { const x = [0, ...[...p].map(c => id[c])]; return [x, [...x.slice(1), 0]]; });
      const m = new NN.GPT({ V: C.length, T: 25, d: 32, L: 2, H: 4, m: 4 }, 3), R = NN.rng(8), st = { B: 4, k: 'a', G: {}, draw: [] };
      const gram = () => { const g = D.map(([x, y]) => { m.g.fill(0); m.backward(x, y, 1); return Float32Array.from(m.g); }); return g.map(a => g.map(b => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; })); };
      const s = stage(el, { wide: true, title: '每一批指的方向都不太一样', hint: '朝向正右的那根箭头是全部 24 首诗的真实梯度。每根红箭头是随机抽一批算出来的梯度，角度和长度都是真实值，只有往上还是往下是随意摆的。' });
      const sample = () => { const G = st.G[st.k]; if (!G) return; const n = 24, full = G.reduce((a, r) => a + r.reduce((x, y) => x + y, 0), 0) / n / n, col = G.map(r => r.reduce((a, b) => a + b, 0) / n); st.draw = range(48, i => { const p = range(st.B, () => Math.floor(R() * n)); let dot = 0, sq = 0; for (const a of p) { dot += col[a] / st.B; for (const b of p) sq += G[a][b] / st.B / st.B; } const L = Math.sqrt(sq), c = clamp(dot / L / Math.sqrt(full), -1, 1); return [Math.acos(c) * (i % 2 ? 1 : -1), L / Math.sqrt(full), Math.sqrt(Math.max(0, sq - 2 * dot + full) / full)]; }); };
      const v = view(s, { h: w => clamp(w * .42, 270, 400), label: '批次梯度的方向', draw(w, h) { const cx = w * .28, cy = h / 2, q = Math.min(w * .42, (h / 2 - 8) / Math.max(.6, ...st.draw.map(d => Math.abs(d[1] * Math.sin(d[0])))), (w - cx - 90) / Math.max(1, ...st.draw.map(d => d[1] * Math.cos(d[0])))); let o = ''; for (const a of [30, 60, 90]) { const r = q * 1.02; o += `<path d="M${cx + r * Math.cos(-a * Math.PI / 180)} ${cy + r * Math.sin(-a * Math.PI / 180)}A${r} ${r} 0 0 1 ${cx + r * Math.cos(a * Math.PI / 180)} ${cy + r * Math.sin(a * Math.PI / 180)}" class="s-rule f-none" stroke-width="1"/>`; const x = cx + (r + 8) * Math.cos(-a * Math.PI / 180), y = cy + (r + 8) * Math.sin(-a * Math.PI / 180); if (y > 12) o += S.t(x, y, a + '°', 'sm f-ink2'); } o = `<clipPath id="b${s.id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#b${s.id})">` + o; for (const [a, L] of st.draw) o += S.arrow(cx, cy, cx + q * L * Math.cos(a), cy + q * L * Math.sin(a), 'zhu', 1.6, 'opacity=".55"'); o += S.arrow(cx, cy, cx + q, cy, 'ink', 6) + '</g>' + S.t(cx + q + 12, cy + 6, '真实方向', 'b halo') + S.c(cx, cy, 6); return o; } });
      const N = nums(s, [['a', '平均偏了多少度', 'er'], ['n', '误差是真值的几倍', 'er']]), up = () => { sample(); if (!st.draw.length) return; v.draw(); const a = st.draw.reduce((x, d) => x + Math.abs(d[0]), 0) / st.draw.length * 180 / Math.PI, L = st.draw.reduce((x, d) => x + d[2], 0) / st.draw.length; N({ a: num(a, 0) + '°', n: num(L, 2) }); s.say(st.k === 'a' ? `每批 ${st.B} 首，单看一步偏得不小。可每根红箭头都有一截朝着右边：走上几百步，朝右的部分会累加，上下乱晃的部分互相抵消。试试把 B 从 4 拖到 16，误差正好减半。` : `练过 240 步以后，大家都同意的规律已经学完，真梯度变得很短，剩下的多是每首诗各说各话。同样的批次，现在偏得厉害多了。`); };
      slider(s, { label: '每批几首 B', min: 1, max: 24, step: 1, value: 4, fmt: x => x + ' 首', on: x => { st.B = x; up(); } }); seg(s, { label: '什么时候', opts: [['a', '刚开始训练'], ['b', '训练 240 步后']], value: 'a', on: x => { st.k = x; if (st.G[x]) { up(); return; } s.say('先训练 240 步……'); const T = () => { const t = performance.now(); while (m.t < 240 && performance.now() - t < 34) m.step(range(8, () => D[Math.floor(R() * 24)]), 5e-3 * Math.min(1, (m.t + 1) / 10)); if (m.t < 240) { s.say(`先训练 240 步，现在第 ${m.t} 步……`); return true; } st.G.b = gram(); up(); return false; }; if (LLM.calm || document.hidden) { while (T()); } else loop(s, () => T() ? undefined : false).start(); } }); btn(row(s), '重新抽', up, 'go');
      st.G.a = gram(); up();
    },
    race(el) {
      const { stage, view, S, seg, slider, btn, row, loop, relief, clamp, num, html, canvas, $$, col } = LLM, TR = { valley: ['窄山谷', (x, y) => .5 * (.02 * x * x + 3 * y * y), [-2.6, 1.35], [[0, 0]], x => Math.sqrt(x / 6)], tilt: ['斜山谷', (x, y) => { const c = Math.cos(.55), q = Math.sin(.55), u = c * x + q * y, v = -q * x + c * y; return .5 * (.02 * u * u + 3 * v * v); }, [-2.5, -.7], [[0, 0]], x => Math.sqrt(x / 12)], saddle: ['马鞍', (x, y) => .45 * x * x - .35 * y * y + .09 * y ** 4, [-2.4, 1e-6], [[0, 1.394], [0, -1.394]], x => Math.sqrt((x + .341) / 4.6)], cliff: ['悬崖', (x, y) => 4 / (1 + Math.exp(8 * (x + .8))) + .125 * (x - 1) ** 2 + .25 * y * y, [-2.4, 1.1], [[1, 0]], x => (x / 7.2) ** .7] };
      const O = [['SGD', .5, (s, g, l) => { s.x -= l * g[0]; s.y -= l * g[1]; }], ['动量', .12, (s, g, l) => { s.m[0] = .9 * s.m[0] + g[0]; s.m[1] = .9 * s.m[1] + g[1]; s.x -= l * s.m[0]; s.y -= l * s.m[1]; }], ['RMSProp', .05, (s, g, l) => { for (const i of [0, 1]) s.v[i] = .9 * s.v[i] + .1 * g[i] * g[i]; s.x -= l * g[0] / (Math.sqrt(s.v[0]) + 1e-8); s.y -= l * g[1] / (Math.sqrt(s.v[1]) + 1e-8); }], ['Adam', .12, (s, g, l) => { s.t++; for (const i of [0, 1]) { s.m[i] = .9 * s.m[i] + .1 * g[i]; s.v[i] = .99 * s.v[i] + .01 * g[i] * g[i]; } const c = 1 - .9 ** s.t, d = 1 - .99 ** s.t; s.x -= l * (s.m[0] / c) / (Math.sqrt(s.v[0] / d) + 1e-8); s.y -= l * (s.m[1] / c) / (Math.sqrt(s.v[1] / d) + 1e-8); }]];
      const st = { t: 'valley', k: 1, clip: false, from: null, n: 0 }; let R = [], bg = null, key = '', acc = 0; const s = stage(el, { wide: true, title: '四种走法，同时出发', hint: '颜色越深地势越高，黄点是最低处。点任何一格可以换起点。' });
      const reset = () => { const p = st.from || TR[st.t][2]; st.n = 0; R = O.map(() => ({ x: p[0], y: p[1], m: [0, 0], v: [0, 0], t: 0, tr: [p.slice()], at: -1, out: 0 })); };
      const step = () => { const [, f, , goal] = TR[st.t]; st.n++; R.forEach((r, i) => { if (r.out || (r.at > 0 && st.n > r.at + 12)) return; const e = 1e-6; let g = [(f(r.x + e, r.y) - f(r.x - e, r.y)) / 2 / e, (f(r.x, r.y + e) - f(r.x, r.y - e)) / 2 / e]; const n = Math.hypot(...g); if (st.clip && n > 1) g = g.map(z => z / n); O[i][2](r, g, O[i][1] * st.k); r.tr.push([r.x, r.y]); if (!(Math.abs(r.x) < 3.2 && Math.abs(r.y) < 2.2)) { r.out = st.n; return; } if (Math.min(...goal.map(a => Math.hypot(r.x - a[0], r.y - a[1]))) < .15) { if (r.at < 0) r.at = st.n; } else if (st.n < r.at + 12) r.at = -1; }); return R.some(r => !r.out && !(r.at > 0 && st.n > r.at + 12)) && st.n < 400; };
      const geo = w => { const c = w < 760 ? 2 : 4, g = 14, W = (w - g * (c - 1)) / c, H = W * .72; return { c, g, W, H }; };
      const cv = canvas(s, { h: w => { const { c, W, H } = geo(w); const n = 4 / c; return n * (H + 26) + (n - 1) * 32 + 4; }, label: '四种优化器的路线', draw(g, w) { const { c, g: gp, W, H } = geo(w), [, f, , goal, lv] = TR[st.t], X = x => (x + 3) / 6 * W, Y = y => (2 - y) / 4 * H, kk = [st.t, Math.round(W), LLM.isNight()].join(); if (kk !== key) { key = kk; bg = relief(W, H, (px, py) => clamp(lv(Math.max(0 - (st.t === 'saddle' ? .341 : 0), f(px / W * 6 - 3, 2 - py / H * 4))), 0, 1), 16); }
        R.forEach((r, i) => { const ox = (i % c) * (W + gp), oy = Math.floor(i / c) * (H + 58); g.save(); g.translate(ox, oy); g.fillStyle = col('ink'); g.font = '650 17px ' + getComputedStyle(document.body).fontFamily; g.fillText(O[i][0], 0, 17); g.font = '15px ' + getComputedStyle(document.body).fontFamily; const tx = r.out ? `第 ${r.out} 步飞出去了` : r.at > 0 ? `${r.at} 步到达` : st.n >= 400 ? '400 步还没到' : st.n ? `第 ${st.n} 步` : ''; g.fillStyle = col(r.out ? 'zhu' : 'ink'); g.fillText(tx, W - g.measureText(tx).width, 17); g.translate(0, 26); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.drawImage(bg, 0, 0, W, H); for (const a of goal) { g.beginPath(); g.arc(X(a[0]), Y(a[1]), 6, 0, 7); g.fillStyle = col('huang'); g.fill(); g.strokeStyle = '#13222b'; g.lineWidth = 1.5; g.stroke(); }
          const line = (cl, lw) => { g.beginPath(); r.tr.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](clamp(X(p[0]), -400, 800), clamp(Y(p[1]), -400, 800))); g.strokeStyle = cl; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }; line('#13222b', 4.5); line('#fff', 2.2); r.tr.forEach((p, j) => { if (j % 1 === 0 && r.tr.length < 130) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 2, 0, 7); g.fillStyle = '#13222b'; g.fill(); } }); g.beginPath(); g.arc(clamp(X(r.x), 4, W - 4), clamp(Y(r.y), 4, H - 4), 7, 0, 7); g.fillStyle = '#b92916'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); g.restore(); }); } });
      const L = loop(s, dt => { acc += dt * 28; let go = true; while (acc >= 1 && go) { acc--; go = step(); } cv.draw(); if (!go) { end(); return false; } }), end = () => { cv.draw(); const a = R.map((r, i) => [O[i][0], r.out ? 1e9 : r.at > 0 ? r.at : 1e6]).sort((x, y) => x[1] - y[1]); s.say(`${a[0][1] < 1e6 ? `${a[0][0]}最先到，用了 ${a[0][1]} 步。` : '没有一个走到。'}${R.some(r => r.out) ? '有的被甩出了画面。' : ''}${{ valley: 'SGD 的步子受陡的方向限制，学习率再放大一点就会发散。', tilt: '同一个山谷转了个角度，RMSProp 和 Adam 都慢了好几倍。', saddle: '起点几乎正对着鞍点，靠一点点偏差才滑下去。', cliff: st.clip ? '裁剪之后，悬崖只能把人推下去，不能把人扔出去。' : '动量把悬崖上的那一下记在心里，刹不住车。' }[st.t]}`); }, go = () => { L.stop(); reset(); acc = 0; cv.draw(); s.say('正在跑……'); if (LLM.calm || document.hidden) { while (step()); end(); } else L.start(); };
      cv.el.style.cursor = 'crosshair'; cv.el.onclick = e => { const b = cv.el.getBoundingClientRect(), { c, g, W, H } = geo(b.width), x = (e.clientX - b.left) % (W + g), y = (e.clientY - b.top) % (H + 58) - 26; if (x < W && y > 0 && y < H) { st.from = [x / W * 6 - 3, 2 - y / H * 4]; go(); } };
      seg(s, { label: '地形', opts: Object.entries(TR).map(([k, v]) => [k, v[0]]), value: 'valley', on: k => { st.t = k; st.from = null; go(); } }); slider(s, { label: '步子放大', min: .2, max: 3, value: 1, log: true, k: 'zhu', fmt: x => num(x, 2) + ' 倍', on: x => { st.k = x; go(); } }); seg(s, { label: '梯度裁剪', opts: [[false, '关'], [true, '开']], value: false, on: x => { st.clip = x; go(); } }); btn(row(s), '再跑一次', go, 'go'); reset(); s.say('等你准备好，它们就出发。'); s.onshow = go; void view; void S; void html; void $$;
    },
    sweep(el) {
      const { stage, split, view, S, axes, slider, num, clamp, range, nums } = LLM; let k = 3; const s = stage(el, { wide: true, title: '只换一个数，结果天差地别', hint: '左边是 6 次真实训练的损失曲线，右边是各自练完后的损失。' }), [A, B] = split(s, 'two w'), f = x => x < .001 ? num(x, 4) : num(x, x < .01 ? 3 : x < .1 ? 2 : 1), lab = x => num(x, 4).replace(/0+$/, '');
      const v1 = view(s, { into: A, h: w => clamp(w * .55, 260, 350), label: '不同学习率的损失曲线', draw(w, h) { const a = axes({ w, h, l: 30, r: 16, x: [0, 240], y: [0, 6.6], yt: [0, 2, 4, 6], fy: x => x, xt: [0, 60, 120, 180, 240], fx: x => x + ' 步', yl: '损失' }), P = q => S.path(q.map((y, i) => [a.X(i * 5 + 2.5), a.Y(y)])); return a.svg + SW.map((q, i) => i === k ? '' : S.p(P(q.L), 's-ink2 f-none', 2, 'opacity=".45"')).join('') + S.p(P(SW[k].L), 's-zhu f-none', 4.5) + S.t(a.X(150), a.Y(SW[k].L[30]) + (SW[k].L[30] > 3 ? -14 : -16), '学习率 ' + lab(SW[k].lr), 'mid b halo f-zhu'); } });
      const v2 = view(s, { into: B, h: w => clamp(w * .82, 260, 350), label: '最终损失', draw(w, h) { const a = axes({ w, h, l: 30, r: 16, x: [6e-5, .17], logx: true, y: [0, 6.6], yt: [0, 2, 4, 6], fy: x => x, xt: [1e-4, 1e-3, 1e-2, .1], fx: lab, yl: '练完后的损失', xl: '' }); return a.svg + S.p(S.path(SW.map(q => [a.X(q.lr), a.Y(q.f)])), 's-ink f-none', 3) + SW.map((q, i) => `<g ${S.hit('k:' + i, '学习率 ' + lab(q.lr))}><circle cx="${a.X(q.lr)}" cy="${a.Y(q.f)}" r="20" fill="transparent"/>` + S.c(a.X(q.lr), a.Y(q.f), i === k ? 9 : 6, i === k ? 'f-zhu s-paper' : 'f-ink s-paper', 'stroke-width="2.5"') + '</g>').join('') + S.t(a.X(4e-3) + 8, a.Y(1.1), '合适的范围', 'mid sm b halo'); }, hit: { k(i) { k = +i; sl.set(k); up(); } } });
      const N = nums(s, [['l', '学习率'], ['f', '240 步后的损失', 'er']]), sl = slider(s, { label: '选一次训练', min: 0, max: 5, step: 1, value: 3, k: 'zhu', fmt: i => lab(SW[i].lr), on: x => { k = x; up(); } }), up = () => { v1.draw(); v2.draw(); N({ l: lab(SW[k].lr), f: num(SW[k].f, 2) }); s.say(['步子小得可怜，走了 240 步还在山顶附近。', '方向没错，就是太慢。', '还行，再给几百步也能练成。', '刚刚好，又快又稳。', '更快，但后段开始抖。换个随机种子，也许就翻车了。', '步子太大，损失在 4 附近来回撞墙，梯度最大冲到 32。多练多久都没用。'][k]); }; up(); void range; void f;
    },
    schedule(el) {
      const { stage, split, view, S, axes, slider, seg, num, clamp, range } = LLM, st = { w: .125, e: .02, k: 2 }, eta = u => u < st.w ? u / st.w : st.e + (1 - st.e) * .5 * (1 + Math.cos(Math.PI * (u - st.w) / (1 - st.w))), s = stage(el, { wide: true, title: '学习率的一生', hint: '左边可以调曲线的形状。右边是另一组真实训练：最高学习率都是 0.02，走 240 步，只差有没有预热和衰减。' }), [A, B] = split(s, 'two'), NM = ['一直 0.02', '加上预热', '预热＋余弦'];
      const v1 = view(s, { into: A, h: w => clamp(w * .6, 240, 330), label: '学习率曲线', draw(w, h) { const a = axes({ w, h, l: 52, x: [0, 1], y: [0, 1.08], yt: [0, .5, 1], fy: x => x === 0 ? '0' : x === 1 ? '最高' : '一半', xt: [0, .5, 1], fx: x => ['开始', '一半', '结束'][x * 2], yl: '学习率' }), p = range(161, i => [a.X(i / 160), a.Y(st.k === 0 ? 1 : st.k === 1 ? Math.min(1, i / 160 / st.w) : eta(i / 160))]); return a.svg + S.p(S.path([...p, [a.X(1), a.Y(0)], [a.X(0), a.Y(0)]]) + 'Z', 'f-zhu', 0, 'opacity=".16"') + S.p(S.path(p), 's-zhu f-none', 4.5) + (st.k ? S.l(a.X(st.w), a.Y(0), a.X(st.w), a.Y(1.05), 's-ink dash', 1.5) + S.t(a.X(st.w) + 8, a.Y(.08), '预热结束', 'sm b') : ''); } });
      const v2 = view(s, { into: B, h: w => clamp(w * .6, 240, 330), label: '三种安排的真实损失', draw(w, h) { const a = axes({ w, h, l: 34, x: [0, 240], y: [.1, 7], logy: true, yt: [.1, .3, 1, 3, 7], fy: x => x, xt: [0, 60, 120, 180, 240], fx: x => x + ' 步', yl: '损失（对数刻度）' }), P = q => S.path(q.map((y, i) => [a.X(i * 5 + 2.5), a.Y(y)])); return a.svg + WM.map((q, i) => i === st.k ? '' : S.p(P(q.L), 's-ink2 f-none', 2, 'opacity=".5"')).join('') + S.p(P(WM[st.k].L), 's-zhu f-none', 4.5) + S.t(w - 16, a.Y(2.6), `${NM[st.k]}：${num(WM[st.k].f, 3)}`, 'end b halo f-zhu'); } });
      seg(s, { label: '安排', opts: NM.map((x, i) => [i, x]), value: 2, on: x => { st.k = x; up(); } }); slider(s, { label: '预热占多长', min: .01, max: .4, step: .005, value: .125, fmt: x => num(x * 100, 0) + '%', on: x => { st.w = x; v1.draw(); } }); slider(s, { label: '最后剩多少', min: 0, max: .5, step: .01, value: .02, fmt: x => '最高的 ' + num(x * 100, 0) + '%', on: x => { st.e = x; v1.draw(); } });
      const up = () => { v1.draw(); v2.draw(); s.say(['第一步就用最大的学习率。损失也在降，但前 100 步明显慢半拍，最后停在 0.540。', '同样的最高值，先花 30 步慢慢升上去，后面一路顺畅，最后 0.205。', '再加上衰减，尾巴不抖了，最后 0.155，离理论下限 0.148 只差一点。'][st.k]); }; up();
    }
  },
  code: { adamw: `import numpy as np

def lr_at(t, peak=0.1, warm=20, total=300, low=0.001):
    if t < warm: return peak * (t + 1) / warm                     # 预热
    k = (t - warm) / (total - warm)
    return low + (peak - low) * 0.5 * (1 + np.cos(np.pi * k))     # 余弦衰减

def adamw(w, grad, steps=300, b1=0.9, b2=0.95, wd=0.0, clip=1.0):
    m = np.zeros_like(w); v = np.zeros_like(w)
    for t in range(steps):
        g = grad(w)
        g = g * min(1, clip / (np.linalg.norm(g) + 1e-6))         # 裁剪
        m = b1 * m + (1 - b1) * g                                 # 惯性
        v = b2 * v + (1 - b2) * g * g                             # 每个参数的尺子
        mh = m / (1 - b1 ** (t + 1)); vh = v / (1 - b2 ** (t + 1))
        w = w - lr_at(t) * (mh / (np.sqrt(vh) + 1e-8) + wd * w)   # 更新，顺带衰减
    return w

a = np.array([0.02, 3.0])                       # 一个方向缓，一个方向陡，差 150 倍
loss = lambda w: 0.5 * (a * w * w).sum()
start = np.array([-2.6, 1.35])

w = start.copy()
for t in range(300): w = w - 0.5 * a * w        # 普通梯度下降，学习率已接近极限
print("SGD  ", loss(w), w.round(3))
w = adamw(start.copy(), lambda w: a * w)
print("AdamW", loss(w), w.round(3))` }
});
})();
