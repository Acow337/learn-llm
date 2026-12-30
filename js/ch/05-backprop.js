LLM.chapter({
  id: 'backprop', vol: 1, title: '把责任倒着分下去', topic: '链式法则与反向传播', ask: '旋钮有上千亿个，怎么一次算清每个该负多少责？',
  html: String.raw`
<section class="part gut"><h2>挨个试，要试五千年</h2>
<p>想知道某个旋钮的梯度，最笨的办法是拧它一下，重新算一遍损失，看变了多少。N 个旋钮就要重算 N 遍。GPT-3 有 1750 亿个旋钮，就算每遍只要 1 秒，走<b>一步</b>梯度下降也得试 5500 年。</p>
<p><dfn>反向传播</dfn>（backpropagation）只要往前算一遍、再往回算一遍，就能把所有旋钮的梯度一次算清，总代价大约是单独前向的三倍。它不是近似，结果和挨个试完全一致。它靠的只是一条高中就学过的规则。</p></section>
<section class="part gut"><h2>链式法则：变化率一节一节相乘</h2>
<p>x 转一圈带动 u 转两圈，u 转一圈带动 y 转三圈，那么 x 转一圈，y 就转六圈。变化率沿着链条相乘，这就是<dfn>链式法则</dfn>：</p>
<div class="eq">$$\frac{dy}{dx}=\frac{dy}{du}\cdot\frac{du}{dx}$$</div>
<p class="read">x 对 y 的影响，等于 x 对 u 的影响，乘以 u 对 y 的影响。</p></section>
<figure data-viz="dials"></figure>
<section class="part gut"><h2>把计算画成一张图</h2>
<div class="note"><p>往前流的是数值，用石青；往回流的是责任，用朱砂。</p></div>
<p>再复杂的模型，拆开都是加、乘、折这些小动作。把每个动作画成一个节点，就得到<dfn>计算图</dfn>。先从左往右把数值填满，再从右往左分责任：每个节点只需要知道上游传来的责任，和自己这一步的本地导数，两者相乘，继续往前传。</p>
<p>下面是一个神经元加平方误差，共四种节点。一步一步看，所有数字都能心算核对：</p></section>
<figure data-viz="graph"></figure>
<section class="part gut"><h2>每种节点一条规矩</h2>
<div class="scroll wide"><table><thead><tr><th>节点</th><th>本地导数</th><th>责任怎么分</th></tr></thead><tbody>
<tr><td>加法 $u+v$</td><td>1 和 1</td><td>原样分给每一路</td></tr><tr><td>乘法 $u\times v$</td><td>$v$ 和 $u$</td><td>乘上<b>对方</b>的数值</td></tr><tr><td>$\operatorname{ReLU}(z)$</td><td>1 或 0</td><td>开着就放行，关着就截断</td></tr><tr><td>平方 $e^2$</td><td>$2e$</td><td>乘上自己的两倍</td></tr><tr><td>一个数被用了多次</td><td></td><td>各条路传回来的责任<b>相加</b></td></tr></tbody></table></div>
<p>乘法那条最值得琢磨：$\pa{w}$ 的梯度等于责任乘以输入 $\da{x}$。输入越大，这个旋钮对结果的影响就越大，该负的责也越大；输入是 0，它这次根本没参与，梯度就是 0。</p></section>
<section class="part gut"><h2>写成矩阵，一层只要两行</h2>
<p>一层神经元一起算时，$\da{y}=\pa{W}\da{x}$。记上游传来的责任为 $\er{\delta}=\partial \er{L}/\partial \da{y}$。因为 $y_i=\sum_j W_{ij}x_j$，旋钮 $W_{ij}$ 只影响 $y_i$，影响的倍率是 $x_j$，所以</p>
<div class="eq">$$\frac{\partial \er{L}}{\partial \pa{W_{ij}}}=\er{\delta_i}\,\da{x_j}\;\Rightarrow\;\frac{\partial \er{L}}{\partial \pa{W}}=\er{\delta}\,\da{x}^{\top},\qquad \frac{\partial \er{L}}{\partial \da{x}}=\pa{W}^{\top}\er{\delta}$$</div>
<p class="read">自己旋钮的梯度＝责任×输入；传给更上游的责任＝旋钮的转置×责任。ᵀ 是转置，把矩阵的行和列对调。</p>
<p>前向一次矩阵乘法，反向两次矩阵乘法，所以训练一步的计算量约是推理的三倍。第 16 章估算训练账单时，这个 3 会再次出现。</p></section>
<section class="part gut"><h2>二十几行代码，就是一个自动求导引擎</h2>
<p>PyTorch 之类的框架替你做的，核心就是下面这件事：每次运算都记下“谁生了我、本地导数是多少”，算完后倒着走一遍。这段代码可以直接运行，数字和上面的画面一致。</p>
<div class="wide" data-code="grad"></div></section>
<section class="part gut"><h2>传得太远，会消失也会爆炸</h2>
<p>责任每过一层就乘一个系数。五十层下来，系数哪怕只比 1 小一点点或大一点点，结果都会天差地别：</p></section>
<figure data-viz="decay"></figure>
<section class="part gut"><h2>深层网络的拦路虎</h2>
<p>系数略小于 1，靠前的层几乎收不到责任，学不动，叫<dfn>梯度消失</dfn>；略大于 1，靠前的层收到天文数字，一步就炸，叫<dfn>梯度爆炸</dfn>。这个问题困住了深度学习很多年。第 11 章的残差连接和归一化，就是专门来拆这颗雷的。</p></section>`,
  sum: ['反向传播＝链式法则＋记账。一次前向、一次反向，就能算清所有旋钮的梯度。', '每个节点只管自己：把上游传来的责任乘以本地导数，继续往前传；多条路汇合就相加。', '连乘让梯度容易消失或爆炸，层数越多越严重。'],
  quiz: { q: '乘法节点 z＝w·x，此刻 w＝3，x＝−2，上游传来 ∂L/∂z＝5。∂L/∂w 是多少？', opts: ['15', '−10', '5'], right: 1, why: '乘法节点把责任乘上“对方”的数值：对 w 来说对方是 x，所以是 5×(−2)＝−10。' },
  viz: {
    dials(el) {
      const { stage, view, S, slider, nums, num, clamp, loop } = LLM, st = { x: 20, a: 2, b: 1.5 }, s = stage(el, { title: '三个连在一起的转盘', hint: '拖动最左边的转盘。绿色的倍率可以调，调成负数就是反着转。' }); let C, R;
      const v = view(s, { h: w => clamp(w * .52, 210, 360), label: '链式法则转盘', draw(w, h) { R = Math.min(w / 7.6, h / 3); const y = h * .46; C = [w * .15, w * .5, w * .85]; const an = [st.x, st.x * st.a, st.x * st.a * st.b], nm = ['x', 'u', 'y'], k = ['qing', 'ink', 'zhu']; let o = '';
        for (let i = 0; i < 2; i++) { const a = C[i], b = C[i + 1], r = i ? st.b : st.a; o += r >= 0 ? S.l(a, y - R * .62, b, y - R * .62, 's-lv', 3) + S.l(a, y + R * .62, b, y + R * .62, 's-lv', 3) : S.l(a, y - R * .62, b, y + R * .62, 's-lv', 3) + S.l(a, y + R * .62, b, y - R * .62, 's-lv', 3); o += S.t((a + b) / 2, y - R * .62 - 12, '×' + num(r, 1), 'mid lg b f-lv'); }
        C.forEach((x, i) => { o += S.c(x, y, R, 'f-card s-ink', 'stroke-width="2.5"') + S.c(x, y, R * .62, 'f-none s-lv', 'stroke-width="1.5"'); for (let q = 0; q < 12; q++) { const t = q * Math.PI / 6; o += S.l(x + R * .86 * Math.cos(t), y + R * .86 * Math.sin(t), x + R * .96 * Math.cos(t), y + R * .96 * Math.sin(t), 's-ink2', 1.5); } const t = (an[i] - 90) * Math.PI / 180, ex = x + R * .8 * Math.cos(t), ey = y + R * .8 * Math.sin(t); o += S.arrow(x, y, ex, ey, k[i], 5) + S.c(x, y, 6, 'f-' + k[i]) + S.t(x, y + R + 28, `<tspan class="m">${nm[i]}</tspan> 转了 ${num(an[i], 0)}°`, 'mid b'); if (!i) o += `<circle cx="${x}" cy="${y}" r="${R}" fill="transparent" data-drag="x" tabindex="0" role="slider" aria-label="转动 x"/>`; }); return o; },
        drag: { x(x, y, _, ph) { L.stop(); const a = Math.atan2(y - v.h * .46, x - C[0]) * 180 / Math.PI; if (ph !== 'down') { let d = a - st.pa; if (d > 180) d -= 360; if (d < -180) d += 360; st.x += d; } st.pa = a; up(); } }, key(_, dx, dy) { L.stop(); st.x += (dx + dy) * 5; up(); } });
      const N = nums(s, [['d', 'dy/dx：x 转 1°，y 转几度', 'er']]); slider(s, { label: '$du/dx$', min: -3, max: 3, step: .1, value: 2, k: 'lv', fmt: x => num(x, 1), on: x => { st.a = x; up(); } }); slider(s, { label: '$dy/du$', min: -3, max: 3, step: .1, value: 1.5, k: 'lv', fmt: x => num(x, 1), on: x => { st.b = x; up(); } });
      const up = () => { N({ d: num(st.a * st.b) }); v.draw(); s.say(`$${num(st.a, 1)}\\times${num(st.b, 1)}=${num(st.a * st.b)}$。${Math.abs(st.a) < .05 || Math.abs(st.b) < .05 ? '链条里只要有一节倍率是 0，后面就收不到任何动静。' : '中间不管隔着多少个转盘，都是一路乘过去。'}`); }; const L = loop(s, dt => { st.x += dt * 26; up(); }); s.onshow = () => { if (!LLM.calm) L.start(); }; up();
    },
    graph(el) {
      const { stage, view, S, slider, row, btn, nums, num, player, html, clamp } = LLM, st = { t: 0, w1: .8, w2: .4, b: .5, y: 2, x1: 1.5, x2: -1 };
      const s = stage(el, { wide: true, title: '前向填数，反向分责', hint: '蓝字是往前算出来的数值，红字是往回传的梯度。每走一步，下面会写出算式。' }), box = html('<div class="scroll"><div style="min-width:860px"></div></div>'); s.view.append(box);
      const calc = () => { const m1 = st.w1 * st.x1, m2 = st.w2 * st.x2, z = m1 + m2 + st.b, a = Math.max(0, z), e = a - st.y, L = e * e, ge = 2 * e, ga = ge, gz = z > 0 ? ga : 0; return { m1, m2, z, a, e, L, ge, ga, gz, gw1: gz * st.x1, gw2: gz * st.x2, gx1: gz * st.w1, gx2: gz * st.w2, gb: gz, gy: -ge }; };
      const P = { x1: [60, 46], w1: [60, 128], x2: [60, 224], w2: [60, 306], b: [240, 360], m1: [240, 87], m2: [240, 265], z: [410, 176], a: [556, 176], y: [556, 318], e: [700, 236], L: [840, 236] };
      const E = [['x1', 'm1', 1, 11], ['w1', 'm1', 1, 11], ['x2', 'm2', 2, 11], ['w2', 'm2', 2, 11], ['m1', 'z', 3, 10], ['m2', 'z', 3, 10], ['b', 'z', 3, 10], ['z', 'a', 4, 9], ['a', 'e', 5, 8], ['y', 'e', 5, 0], ['e', 'L', 6, 7]];
      const n2 = x => num(x), vw = view(s, { into: box.firstElementChild, h: 410, label: '计算图', draw(w) { const k = w / 900, c = calc(), t = st.t, q = Math.ceil(t - 1e-6), fr = t - Math.floor(t) || (t ? 1 : 0), X = p => [P[p][0] * k, P[p][1]]; let o = '';
        for (const [a, b, f, r] of E) { const [x1, y1] = X(a), [x2, y2] = X(b), A = [x1 + 46, y1], B = [x2 - 48, y2], hotF = q === f, hotB = q === r && r; o += S.arrow(...(hotB ? [...B, ...A] : [...A, ...B]), hotF ? 'qing' : hotB ? 'zhu' : 'ink2', hotF || hotB ? 4 : 1.6, `opacity="${hotF || hotB ? 1 : .55}"`); if (hotF && fr < 1) o += S.c(A[0] + (B[0] - A[0]) * fr, A[1] + (B[1] - A[1]) * fr, 8, 'f-qing s-paper', 'stroke-width="2"'); if (hotB && fr < 1) o += S.c(B[0] + (A[0] - B[0]) * fr, B[1] + (A[1] - B[1]) * fr, 8, 'f-zhu s-paper', 'stroke-width="2"'); }
        const box1 = (p, lab, val, seen, grad, gs, par) => { const [x, y] = X(p), hot = seen === q || gs === q; return S.r(x - 46, y - 33, 92, 66, par ? 'f-card s-lv' : 'f-card s-ink', `rx="4" stroke-width="${hot ? 3 : 1.4}"`) + S.t(x, y - 14, lab, 'mid sm b' + (par ? ' f-lv' : '')) + (t >= seen - .15 ? S.t(x, y + 7, n2(val), 'mid b f-qing', 'style="font-size:17px"') : '') + (gs && t >= gs - .15 ? S.t(x, y + 26, '梯度 ' + n2(grad), 'mid sm b f-zhu') : ''); };
        return o + box1('x1', '输入 x₁', st.x1, 0, c.gx1, 11) + box1('w1', '旋钮 w₁', st.w1, 0, c.gw1, 11, 1) + box1('x2', '输入 x₂', st.x2, 0, c.gx2, 11) + box1('w2', '旋钮 w₂', st.w2, 0, c.gw2, 11, 1) + box1('b', '旋钮 b', st.b, 0, c.gb, 10, 1) + box1('m1', '相乘', c.m1, 1, c.gz, 10) + box1('m2', '相乘', c.m2, 2, c.gz, 10) + box1('z', '相加 z', c.z, 3, c.gz, 9) + box1('a', '折 ReLU', c.a, 4, c.ga, 8) + box1('y', '答案 y', st.y, 0, 0, 0) + box1('e', '误差 a−y', c.e, 5, c.ge, 7) + box1('L', '平方 L', c.L, 6, 1, 7); } });
      const N = nums(s, [['L', '损失', 'er'], ['p', '走一步之后的损失'] ]), cap = k => { const c = calc(), p = x => x < 0 ? `(${n2(x)})` : n2(x); return ['输入、旋钮和答案都给定了，其余格子等着填。', `前向：$w_1x_1=${p(st.w1)}\\times${p(st.x1)}=${n2(c.m1)}$`, `前向：$w_2x_2=${p(st.w2)}\\times${p(st.x2)}=${n2(c.m2)}$`, `前向：三路相加，$z=${n2(c.m1)}+${p(c.m2)}+${p(st.b)}=${n2(c.z)}$`, `前向：折一下，$\\max(0,${n2(c.z)})=${n2(c.a)}$`, `前向：减去答案，误差 $${n2(c.a)}-${p(st.y)}=${n2(c.e)}$`, `前向结束：损失 $${p(c.e)}^2=${n2(c.L)}$`, `反向开始：损失对自己的梯度是 1。平方节点乘上 $2e$，得到 $2\\times${p(c.e)}=${n2(c.ge)}$`, `减法节点对 $a$ 的本地导数是 1，责任 $${n2(c.ga)}$ 原样传过去。`, c.z > 0 ? `$z$ 大于 0，ReLU 的门开着，责任 $${n2(c.gz)}$ 放行。` : '$z$ 不大于 0，ReLU 的门关着，责任被截断成 0。这个神经元这次学不到东西。', `加法节点把 $${n2(c.gz)}$ 原样分给三路，$b$ 的梯度已经到手。`, `乘法节点乘上对方：$w_1$ 的梯度 $${p(c.gz)}\\times${p(st.x1)}=${n2(c.gw1)}$，$w_2$ 的梯度 $${p(c.gz)}\\times${p(st.x2)}=${n2(c.gw2)}$。三个旋钮的责任全部算清。`][k]; };
      const cam = LLM.follow(box, [.17, .17, .17, .36, .54, .7, .86, .86, .7, .54, .36, .17]), pl = player(s, { n: 11, sec: .9, hold: 1.7, on: t => { st.t = t; const c = calc(), h = .1, z = (st.w1 - h * c.gw1) * st.x1 + (st.w2 - h * c.gw2) * st.x2 + st.b - h * c.gb; N({ L: t >= 5.9 ? n2(c.L) : '？', p: t >= 10.9 ? num((Math.max(0, z) - st.y) ** 2, 3) : '？' }); vw.draw(); cam(t); }, cap });
      const mk = (k, l) => slider(s, { label: l, min: -2, max: 2, step: .1, value: st[k], k: 'lv', fmt: x => num(x, 2), on: x => { st[k] = x; pl.go(pl.t); s.say(cap(Math.ceil(pl.t - .02))); } }), sl = { w1: mk('w1', '旋钮 $\\pa{w_1}$'), w2: mk('w2', '旋钮 $\\pa{w_2}$'), b: mk('b', '旋钮 $\\pa{b}$') };
      btn(row(s), '按梯度走一步（学习率 0.1）', () => { const c = calc(); st.w1 -= .1 * c.gw1; st.w2 -= .1 * c.gw2; st.b -= .1 * c.gb; for (const k in sl) sl[k].set(st[k]); pl.go(11); s.say(`三个旋钮各自减去 0.1×梯度，损失从 ${n2(c.L)} 变成 ${num(calc().L, 3)}。再按几次试试。`); }, 'go');
    },
    decay(el) {
      const { stage, view, S, slider, nums, num, sci, clamp } = LLM, st = { g: .9, n: 50 }, s = stage(el, { wide: true, title: '一路连乘的后果', hint: '最右边是损失，责任从右往左传。柱子是每层收到的梯度，按 10 的次方画。' });
      const v = view(s, { h: w => clamp(w * .3, 210, 300), label: '各层梯度大小', draw(w, h) { const l = 6, r = 60, bw = (w - l - r) / st.n, mid = h * .5, k = (h * .5 - 34) / 12; let o = S.l(0, mid, w - r, mid, 's-ink', 1.5) + S.t(w - r + 8, mid + 5, '损失', 'b f-zhu') + S.t(0, 14, '大一万亿倍', 'sm f-ink2') + S.t(0, h - 4, '小一万亿倍', 'sm f-ink2'); for (let i = 1; i <= st.n; i++) { const e = clamp(i * Math.log10(st.g), -12, 12), x = w - r - i * bw; o += S.r(x + bw * .12, e > 0 ? mid - e * k : mid, bw * .76, Math.max(1.5, Math.abs(e) * k), 'f-zhu', `opacity="${clamp(1 - Math.abs(e) / 16, .3, 1)}"`); } return o + S.t(l, mid + (st.g > 1 ? 20 : -8), '第 1 层', 'sm b'); } });
      const N = nums(s, [['g', '第 1 层收到的梯度', 'er']]); slider(s, { label: '每层乘的系数', min: .5, max: 1.5, value: .9, fmt: x => num(x), on: x => { st.g = x; up(); } }); slider(s, { label: '层数', min: 2, max: 120, step: 1, value: 50, fmt: x => x + ' 层', on: x => { st.n = x; up(); } });
      const up = () => { const g = st.g ** st.n; N({ g: g > 1e4 || g < 1e-3 ? sci(g) : num(g, 3) }); v.draw(); s.say(`$${num(st.g)}^{${st.n}}$。${g < 1e-2 ? '传到第 1 层时几乎什么都不剩，靠前的旋钮收不到指令。' : g > 1e2 ? '传到第 1 层时已经失控，一步就能把参数甩飞。' : '系数足够接近 1，责任才能完整地传回去。'}`); }; up();
    }
  },
  code: { grad: `class V:                                  # 一个会记账的数
    def __init__(s, x, kids=(), local=()):
        s.x, s.g, s.kids, s.local = x, 0.0, kids, local
    def __add__(a, b): return V(a.x + b.x, (a, b), (1, 1))
    def __mul__(a, b): return V(a.x * b.x, (a, b), (b.x, a.x))
    def relu(a):       return V(max(0, a.x), (a,), (float(a.x > 0),))
    def backward(s):
        order, seen = [], set()
        def visit(v):                     # 排好先后：先算的在前
            if v not in seen:
                seen.add(v)
                for k in v.kids: visit(k)
                order.append(v)
        visit(s)
        s.g = 1.0
        for v in reversed(order):         # 从损失倒着走
            for k, d in zip(v.kids, v.local):
                k.g += v.g * d            # 上游的责任 × 本地导数，多条路就相加

x1, x2, y = V(1.5), V(-1.0), V(2.0)
w1, w2, b = V(0.8), V(0.4), V(0.5)
e = (w1 * x1 + w2 * x2 + b).relu() + y * V(-1)
L = e * e
L.backward()
print(round(L.x, 2), round(w1.g, 2), round(w2.g, 2), round(b.g, 2))   # 0.49 -2.1 1.4 -1.4` }
});
