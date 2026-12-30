LLM.chapter({
  id: 'neurons', vol: 1, title: '把直线折一下', topic: '神经元与神经网络', ask: '直线分不开的东西，怎么分？',
  html: String.raw`
<section class="part gut"><h2>一个神经元：加权、求和、折一下</h2>
<div class="note"><p>ReLU 是 Rectified Linear Unit 的缩写，念“瑞路”。名字唬人，做的事只有一件：负数变成 0，正数原样放行。</p></div>
<p>上一章说过，只有矩阵的世界里，直线永远是直线。要描出弯曲的东西，得加一个不是直线的动作。最简单的办法是折一下：</p>
<div class="eq">$$\da{a}=\operatorname{ReLU}(\pa{w_1}\da{x_1}+\pa{w_2}\da{x_2}+\pa{b}),\qquad \operatorname{ReLU}(z)=\max(0,z)$$</div>
<p class="read">先加权求和得到 z；z 是负数就输出 0，是正数就照样输出。</p>
<p>这就是一个<dfn>神经元</dfn>。权重 $\pa{w}$ 决定它在意什么，偏置 $\pa{b}$ 决定门槛多高，ReLU 决定没过门槛就闭嘴。把它在每个 $(x_1,x_2)$ 上的输出当成高度画出来，就是一张沿直线折起来的纸：</p></section>
<figure data-viz="fold"></figure>
<section class="part gut"><h2>不折，叠多少层都白叠</h2>
<p>折一下的函数叫<dfn>激活函数</dfn>（activation）。假如去掉它，两层网络就是</p>
<div class="eq">$$\pa{W_2}(\pa{W_1}\da{x}+\pa{b_1})+\pa{b_2}=\underbrace{(\pa{W_2W_1})}_{\text{一个矩阵}}\da{x}+\underbrace{(\pa{W_2b_1+b_2})}_{\text{一个偏置}}$$</div>
<p>两层塌成了一层，一百层也一样。加了折痕，层与层之间才不能合并，深度才有意义。</p>
<p>那么折线够用吗？每个神经元贡献一个折点，折点越多，折线越能贴合任意曲线。下面用折线去拼一段山脊：</p></section>
<figure data-viz="hinges"></figure>
<section class="part gut"><h2>什么都能拼，但谁来拼</h2>
<p>只要神经元够多，一层折线就能以任意精度贴近任何连续曲线，这叫<dfn>万能近似定理</dfn>。它保证答案存在，却没说怎么找到。上面的折线是解方程解出来的；到了几千亿个旋钮，方程解不动，只能靠上一章的梯度下降，一步一步学。</p>
<p>把许多神经元并排放成一<b>层</b>，再把几层首尾相接，就是<dfn>神经网络</dfn>。让它学着画一个太极图：给 520 个带颜色的点，黑或白，网络要自己找出边界。绿色细线是第一层每个神经元的折痕，盯着它们在训练中怎么移动。</p></section>
<figure data-viz="taiji"></figure>
<section class="part gut"><h2>一层比一层看得远</h2>
<div class="note"><p>数旋钮：一层有 n 个输入、m 个神经元，就有 n×m 个权重和 m 个偏置。</p></div>
<p>切到“不折”，网络只会画一条直线，正确率停在八成出头，再训练多久都没用。打开 ReLU 或 tanh，第一层先切出几条直线，第二层把直线围成区域，再往后就能拼出弧线和两个小圆点。</p>
<p>这是深度网络的共同规律：前面的层学简单的局部特征，后面的层用它们组合出复杂的东西。处理文字时也类似，靠前的层多管字形搭配和相邻关系，靠后的层更多涉及句子的含义。</p>
<p>几个后面常用的词：中间那些看不见结果的层叫<dfn>隐藏层</dfn>；每层神经元的个数叫<dfn>宽度</dfn>；层数叫<dfn>深度</dfn>；这种一层接一层、全部相连的网络叫<dfn>多层感知机</dfn>（MLP），它会原封不动地出现在 Transformer 里。</p>
<p>网络在你眼前学会了，靠的是每一步都知道 337 个旋钮各自的梯度。这些梯度是怎么算出来的？这是下一章，也是整个深度学习的发动机。</p></section>`,
  sum: ['一个神经元＝加权求和，再折一下。折痕的位置由权重和偏置决定。', '没有激活函数，再深的网络也只等于一次矩阵乘法。', '折痕够多就能拼出任意形状；怎么摆放折痕，靠梯度下降自己学。'],
  quiz: { q: '把一个 100 层网络里的激活函数全部去掉，它的表达能力相当于？', opts: ['一个 50 层的网络', '一层线性变换', '和原来一样，只是训练更慢'], right: 1, why: '矩阵乘矩阵还是矩阵。没有折痕，100 层可以合并成一个矩阵和一个偏置，只能画直线（平面）。' },
  viz: {
    fold(el) {
      const { stage, view, S, slider, seg, num, clamp } = LLM, st = { w: [1, .5], b: -.2, r: -.6, n: 1 }, R = NN.rng(5), EX = Array.from({ length: 11 }, () => [R.normal() * .9, R.normal() * .9, R.normal() * .8, (R() < .5 ? -1 : 1) * (.35 + R() * .5)]);
      const relu = z => z > 0 ? z : 0, f = (x, y) => { let z = relu(st.w[0] * x + st.w[1] * y + st.b); for (let i = 0; i < st.n - 1; i++) { const [a, b, c, k] = EX[i]; z += k * relu(a * x + b * y + c); } return z; };
      const s = stage(el, { title: '把一张纸沿直线折起来', hint: '左右拖动画面可以转着看。绿线是折痕，折痕一侧输出 0，另一侧越走越高。' });
      const v = view(s, { h: w => clamp(w * .68, 280, 460), free: true, label: '神经元的输出曲面', draw(w, h) {
        const n = 16, L = 2, k = Math.min(w / 6.2, h / 4.7), ca = Math.cos(st.r), sa = Math.sin(st.r), P = (x, y, z) => [w / 2 + (x * ca - y * sa) * k, h * .63 + (x * sa + y * ca) * k * .5 - z * k * .62], q = []; let mx = .6; const Z = []; for (let i = 0; i <= n; i++) { Z.push([]); for (let j = 0; j <= n; j++) { const z = f(-L + 2 * L * i / n, -L + 2 * L * j / n); Z[i].push(z); mx = Math.max(mx, Math.abs(z)); } } const zs = Math.min(1, 2.7 / mx);
        const B = [[-L, -L], [L, -L], [L, L], [-L, L]].map(p => P(...p, 0)); let o = `<path d="M${B.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')}Z" class="f-rule"/>`;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = c.map(([a, b]) => P(-L + 2 * L * a / n, -L + 2 * L * b / n, Z[a][b] * zs)), z = c.reduce((t, [a, b]) => t + Z[a][b], 0) / 4 / mx, x = -L + 2 * L * (i + .5) / n, y = -L + 2 * L * (j + .5) / n; q.push([x * sa + y * ca, `<path d="M${p.map(a => a.map(t => t.toFixed(1)).join(' ')).join('L')}Z" style="fill:color-mix(in oklab,var(--qing) ${clamp(8 + Math.abs(z) * 92, 0, 100).toFixed(0)}%,${z < -.01 ? 'var(--zhu)' : 'var(--paper)'})" stroke="var(--ink)" stroke-opacity=".28" stroke-width=".7"/>`]); }
        q.sort((a, b) => a[0] - b[0]).forEach(x => { o += x[1]; });
        const [a, b] = st.w, d = Math.hypot(a, b); if (d > .05) { const px = -a * st.b / d / d, py = -b * st.b / d / d, pts = []; for (let t = -4; t <= 4; t += .04) { const x = px - b / d * t, y = py + a / d * t; if (Math.abs(x) <= L && Math.abs(y) <= L) pts.push(P(x, y, f(x, y) * zs)); } if (pts.length > 1) o += S.p(S.path(pts), 's-lv f-none', 4); }
        const A = P(L + .35, 0, 0), C = P(0, L + .35, 0); return o + S.t(A[0], A[1] + 5, 'x₁', 'mid b f-qing halo') + S.t(C[0], C[1] + 5, 'x₂', 'mid b f-qing halo'); },
        drag: { bg(x, _, __, ph) { if (ph === 'down') { st.x0 = x; st.r0 = st.r; } else st.r = st.r0 - (x - st.x0) * .008; } } });
      const up = () => { v.draw(); const d = Math.hypot(...st.w); s.say(st.n > 1 ? `${st.n} 张折纸叠加在一起，已经能捏出起伏的地形。神经元越多，形状越自由。` : d < .06 ? '两个权重都接近 0，这个神经元什么也不在意，输出几乎处处一样。' : '拧 w 会改变折痕的朝向和坡度，拧 b 会让折痕平移。'); };
      slider(s, { label: '权重 $\\pa{w_1}$', min: -2, max: 2, value: 1, k: 'lv', on: x => { st.w[0] = x; up(); } }); slider(s, { label: '权重 $\\pa{w_2}$', min: -2, max: 2, value: .5, k: 'lv', on: x => { st.w[1] = x; up(); } }); slider(s, { label: '偏置 $\\pa{b}$', min: -2, max: 2, value: -.2, k: 'lv', on: x => { st.b = x; up(); } });
      seg(s, { label: '叠加几个神经元', opts: [[1, '1 个'], [3, '3 个'], [12, '12 个']], value: 1, on: n => { st.n = n; up(); } }); up();
    },
    hinges(el) {
      const { stage, view, S, axes, slider, nums, num, range, clamp } = LLM, f = x => 1.15 * Math.exp(-((x - 2.1) ** 2) / .9) + 1.9 * Math.exp(-((x - 4.3) ** 2) / .8) + .75 * Math.exp(-((x - 5.7) ** 2) / .25) + 1.25 * Math.exp(-((x - 8) ** 2) / 1.3) + .25 + .05 * Math.sin(x * 7), D = range(200, i => [i * 10 / 199, f(i * 10 / 199)]);
      const solve = N => { const kn = range(N, i => 10 * i / N), B = x => [1, ...kn.map(k => Math.max(0, x - k))], n = N + 1, M = range(n, () => new Float64Array(n + 1)); for (const [x, y] of D) { const b = B(x); for (let i = 0; i < n; i++) { if (!b[i]) continue; for (let j = 0; j < n; j++) M[i][j] += b[i] * b[j]; M[i][n] += b[i] * y; } } for (let i = 0; i < n; i++) M[i][i] += 1e-7; for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;[M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; if (q) for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j]; } } const w = M.map((r, i) => r[n] / r[i]); return { kn, w, g: x => B(x).reduce((s, b, i) => s + b * w[i], 0) }; };
      const s = stage(el, { wide: true, title: '用折线拼出一段山脊', hint: '绿线是若干个 ReLU 加起来的结果，另一条线是目标。每个绿点是一个神经元的折点。' }); let m = solve(3), N = 3;
      const v = view(s, { h: w => clamp(w * .3, 220, 330), label: '折线逼近曲线', draw(w, h) { const a = axes({ w, h, l: 4, r: 4, t: 10, b: 10, x: [0, 10], y: [0, 2.5] }), g = S.path(D.map(([x, y]) => [a.X(x), a.Y(y)])); return `<path d="${g}L${w - 4} ${h - 10}L4 ${h - 10}Z" class="f-qing" opacity=".16"/>` + S.p(g, 's-ink f-none', 2.5) + S.p(S.path(D.map(([x]) => [a.X(x), clamp(a.Y(m.g(x)), -20, h + 20)])), 's-lv f-none', 4) + m.kn.slice(1).map(k => S.l(a.X(k), a.Y(m.g(k)), a.X(k), h - 10, 's-lv dash', 1) + S.c(a.X(k), clamp(a.Y(m.g(k)), 0, h), 6, 'f-lv s-paper', 'stroke-width="2"')).join(''); } });
      const E = nums(s, [['n', '神经元个数'], ['e', '平均偏差', 'er']]); slider(s, { label: '神经元个数', min: 1, max: 40, step: 1, value: 3, k: 'lv', fmt: x => x + ' 个', on: x => { N = x; up(); } });
      const up = () => { m = solve(N); E({ n: N, e: num(Math.sqrt(D.reduce((t, [x, y]) => t + (m.g(x) - y) ** 2, 0) / D.length), 3) }); v.draw(); s.say(N < 6 ? '折点太少，只能勾个大概。' : N < 18 ? '主峰和侧峰都出来了。' : '肉眼几乎分不出差别。再细小的起伏，只要继续加折点都能贴上。'); }; up();
    },
    taiji(el) {
      const { stage, split, view, canvas, S, axes, slider, seg, row, btn, nums, num, loop, html, clamp, rgb } = LLM, tj = (x, y) => { const u = Math.hypot(x, y - .5), d = Math.hypot(x, y + .5); return u < .17 ? 0 : d < .17 ? 1 : u < .5 ? 1 : d < .5 ? 0 : x > 0 ? 1 : 0; };
      const R = NN.rng(3), X = [], Y = []; while (X.length < 520) { const x = R() * 2 - 1, y = R() * 2 - 1; if (x * x + y * y < 1) { X.push([x, y]); Y.push(tj(x, y)); } }
      const s = stage(el, { title: '现场训练：让网络学画太极', hint: '点是训练数据，底色是网络此刻的判断。这是浏览器里正在发生的真实训练，每次重来结果都会略有不同。' }), st = { act: 'relu', wd: 16, dp: 2, seed: 7, hist: [], n: 0 }, ov = html('<div class="ov" style="max-width:520px;margin:auto"></div>'); s.view.append(ov); let m = new NN.MLP([2, 16, 16, 1], 'relu', 7), v = null; const G = 60, V = new Float32Array(G * G), H = w => w;
      const cv = canvas(s, { into: ov, h: H, label: '网络的判断', draw(g, w, h) { const c = document.createElement('canvas'); c.width = c.height = G; const q = c.getContext('2d'), im = q.createImageData(G, G), a = rgb('ink'), b = rgb('paper'); for (let i = 0; i < G * G; i++) { const p = V[i]; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = b[k] + (a[k] - b[k]) * p; im.data[i * 4 + 3] = 255; } q.putImageData(im, 0, 0); g.save(); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 3, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); g.restore(); const r = w / 2 - 3; for (let i = 0; i < X.length; i++) { g.beginPath(); g.arc(w / 2 + X[i][0] * r, h / 2 - X[i][1] * r, 2.8, 0, 7); g.fillStyle = LLM.col(Y[i] ? 'ink' : 'paper'); g.fill(); g.lineWidth = 1; g.strokeStyle = LLM.col(Y[i] ? 'paper' : 'ink'); g.stroke(); } } });
      v = view(s, { into: ov, h: H, label: '训练数据与折痕', draw(w, h) { const r = w / 2 - 3, P = (x, y) => [w / 2 + x * r, h / 2 - y * r]; let o = `<clipPath id="t${s.id}"><circle cx="${w / 2}" cy="${h / 2}" r="${r}"/></clipPath><g clip-path="url(#t${s.id})">`; if (st.act !== 'none') { const W = m.W[0], B = m.B[0], n = m.sizes[1]; for (let j = 0; j < n; j++) { const a = W[j], b = W[n + j], c = B[j], d = Math.hypot(a, b); if (d < .02) continue; const x = -a * c / d / d, y = -b * c / d / d, p = P(x - b / d * 3, y + a / d * 3), q = P(x + b / d * 3, y - a / d * 3); o += S.l(...p, ...q, 's-lv', 1.6, 'opacity=".85"'); } }
        return o + '</g>' + S.c(w / 2, h / 2, r, 'f-none s-ink', 'stroke-width="3"'); } });
      const N = nums(s, [['n', '训练步数'], ['a', '分对的点', 'pa'], ['l', '损失', 'er'], ['p', '旋钮个数']]), r = row(s), go = btn(r, '开始训练', () => { if (L.on) { L.stop(); go.textContent = '继续'; } else { L.start(); go.textContent = '暂停'; } }, 'go'); btn(r, '重来', () => { st.seed++; reset(); });
      const reset = () => { m = new NN.MLP([2, ...Array(st.dp).fill(st.wd), 1], st.act, st.seed); st.n = 0; paint(NaN); if (L.on) return; go.textContent = '开始训练'; };
      const paint = l => { for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const x = (j + .5) / G * 2 - 1, y = 1 - (i + .5) / G * 2; V[i * G + j] = x * x + y * y < 1.08 ? 1 / (1 + Math.exp(-m.forward([x, y])[0])) : .5; } let c = 0; X.forEach((p, i) => { c += (m.forward(p)[0] > 0 ? 1 : 0) === Y[i]; }); const acc = c / X.length; N({ n: st.n, a: num(acc * 100, 0) + '%', l: num(l, 3), p: m.W.reduce((t, a) => t + a.length, 0) + m.B.reduce((t, a) => t + a.length, 0) }); cv.draw(); v?.draw(); s.say(st.n === 0 ? '还没开始学，参数是随机的，底色也是乱的。' : st.act === 'none' ? '没有折痕，网络只能画一条直线，正确率停在八成多。' : acc > .985 ? '边界已经贴住太极的弧线，连两个小圆点都分出来了。' : '折痕正在往边界上挪。'); };
      const L = loop(s, () => { let l; const t0 = performance.now(); do { l = m.step(X, Y, .02); st.n++; } while (performance.now() - t0 < 11); paint(l); if (st.n >= 3000) { go.textContent = '再练一会儿'; return false; } });
      seg(s, { label: '激活函数', opts: [['relu', 'ReLU'], ['tanh', 'tanh'], ['none', '不折']], value: 'relu', on: x => { st.act = x; reset(); } });
      slider(s, { label: '每层神经元', min: 2, max: 32, step: 1, value: 16, k: 'lv', fmt: x => x + ' 个', on: x => { st.wd = x; reset(); } }); slider(s, { label: '隐藏层数', min: 1, max: 3, step: 1, value: 2, k: 'lv', fmt: x => x + ' 层', on: x => { st.dp = x; reset(); } });
      reset(); s.onshow = () => { if (!LLM.calm) { L.start(); go.textContent = '暂停'; } };
    }
  }
});
