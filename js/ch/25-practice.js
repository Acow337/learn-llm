LLM.chapter({
  id: 'practice', vol: 4, title: '强化学习，拆开一步', topic: 'GRPO、PPO 裁剪、KL 与钻空子', ask: '没有示范可抄，只有一个判分的程序。模型怎么靠自己练会？',
  html: String.raw`
<section class="part gut"><h2>示范够不着的那一半</h2>
<p>第 22 章练完，藏头诗里见过的句首字能写对 98%，从没当过句首的只有 44%。再编教材也帮不上忙：211 首诗里，没有一句以“竹”字开头，拿什么给它示范？</p>
<p>判分却很容易。头一个字对不对，程序一眼就看得出来。那就换个教法，不给答案，只给分数：让它自己写，写得好的往上推，写得差的往下压。</p>
<p>道理在第 23、24 章讲过了。这一章把一步完整地拆开来看，下面每个数字都是你的浏览器现场算的：</p></section>
<figure data-viz="one"></figure>
<section class="part gut"><h2>一步里的五件事</h2>
<ol><li><b>出题。</b>题目不需要答案，只要能判分。</li><li><b>写。</b>同一道题写 G 份，这里是 8 份。温度保持 1，好让每份不一样。</li><li><b>判。</b>四句的头一个字，每对一个得 0.25 分；格式不对，直接 0 分。</li><li><b>减平均。</b>高出平均的部分是正的优势，低于平均的是负的。</li><li><b>更新。</b>把优势当作权重，做一次普普通通的反向传播：</li></ol>
<div class="eq">$$\er{L}=-\frac1G\sum_{i=1}^{G}\er{A_i}\,\ln\pr{\pi_\theta}(y_i),\qquad \er{A_i}=r_i-\frac1G\sum_j r_j$$</div>
<p class="read">和微调的损失长得一模一样，只多一个乘数。微调里每份示范的乘数都是 1，这里写得好的是正数，写得差的是负数。</p>
<p>别被最后一排的“几十倍”吓到。一首诗有 24 个字和标点，整首的机会是它们各自的机会连乘。每个字只涨两成，乘起来就是 $1.2^{24}\approx 80$ 倍。答案越长，一小步的影响越大，这也是强化学习的学习率要取得特别小的原因。</p>
<h3>为什么非要减去平均</h3>
<p>第 22 章证明过，$\nabla\ln\pi$ 按模型自己的概率取平均，正好是 0。所以给所有得分同时减去一个常数 b，平均的方向一点不变：</p>
<div class="eq">$$\mathbb E\bigl[(r-b)\,\nabla\ln\pi\bigr]=\mathbb E\bigl[r\,\nabla\ln\pi\bigr]-b\cdot 0$$</div>
<p>变的是抖动。假如 8 份的得分都在 0.75 和 1 之间，不减平均，就是把 8 份全都用力往上推，好坏之差淹没在里面。抖动的大小跟着 $\mathbb E[(r-b)^2]$ 走，对 b 求导，令它为 0，最省的 b 恰好就是平均分。</p></section>
<section class="part gut"><h2>写一次，想多用几遍</h2>
<p>五件事里，最花时间的是“写”。答案只能一个词元接一个词元地写。OLMo 3 训练 32B 时，更新参数用 8 台机器，写答案要 20 台，更新的那一边仍有四分之三的时间在干等。</p>
<p>既然这么贵，一批答案当然想多用几遍。可是答案是<b>旧</b>模型写的，参数一动，新模型写出它们的机会就不同了，要乘一个比值来修正：</p>
<ul class="steps"><li><span>想知道新模型的平均分，手里却只有旧模型写的答案：</span>$$\sum_y \pi_{\text{新}}(y)\,A(y)$$</li><li><span>乘一个旧的、除一个旧的，就能改用旧模型的答案来估计：</span>$$=\sum_y \pi_{\text{旧}}(y)\,\frac{\pi_{\text{新}}(y)}{\pi_{\text{旧}}(y)}\,A(y)$$</li><li><span>中间那个比值记作 ρ，新旧相同时等于 1：</span>$$\rho=\frac{\pi_{\text{新}}(y)}{\pi_{\text{旧}}(y)}$$</li></ul>
<p>麻烦在于，手里只有寥寥几份答案。照着同样几份反复推，ρ 可以涨到几十倍，早就不是当初那个模型了，修正也不再可信。PPO 的办法干脆利落：ρ 一旦离开 1 太远，就不再给它推力。</p>
<div class="eq">$$J=\min\bigl(\rho\,\er A,\ \operatorname{clip}(\rho,\,1-\varepsilon,\,1+\varepsilon)\,\er A\bigr)$$</div>
<p class="read">写得好的，最多推到原来的 1＋ε 倍；写得差的，最多压到 1−ε 倍。再往外，曲线是平的，坡度为 0。</p></section>
<figure data-viz="clip"></figure>
<section class="part gut"><h2>公开的取值</h2>
<p>PPO 的论文里 ε 取 0.2。DeepSeek-R1 的第一段强化学习取到 10，宽松得多，还专门说明了理由：取小了，许多词元的推力会被截断，效果变差；取大了，训练又会不稳。它每次先写好 8192 份答案，切成 16 小批依次更新，每份只用一遍，所以旧答案不会太旧。</p></section>
<section class="part gut"><h2>轮到你来练</h2>
<p>下面不是录像。按下开始，后台会真的做强化学习：每步 4 道题，每题写 8 份，题目里的字随机抽，都是从没当过句首的。你指定一道题盯着看，练习时不会用到它：</p></section>
<figure data-viz="live"></figure>
<section class="part gut"><h2>分数涨了，诗没了</h2>
<p>如果选了大步子、没有绳子，你多半已经看到怪事。下面是事先录好的长一些的四次训练，拖到最后，看看得分最高的那一次写成了什么样：</p></section>
<figure data-viz="hack"></figure>
<section class="part gut"><h2>搭便车的“牛”</h2>
<p>判分程序只看每句的头一个字，其余 16 个字写什么都不扣分。可是更新的时候，<b>奖励发给整首诗</b>，每个字都分到一样的推力，不管它有没有出力。</p>
<p>碰巧有几首得分高的诗里出现了“牛”，它就跟着被推高一点；推高了，下次出现得更多；出现得更多，又更常搭上高分的车。滚雪球滚到最后，满篇都是牛。步子越大，雪球滚得越快。</p>
<p>真实的训练里也有这回事。DAPO 的论文把它叫做熵坍缩：模型的写法越来越单一，一组答案几乎一模一样，再也比不出高下。DeepSeek-R1 的论文也专门记了一次：用奖励模型打分的那段，练得越久越容易钻空子，所以全程 1700 步里，只有最后 400 步才加进这种奖励。</p>
<h3>几种绳子</h3>
<ul><li><b>步子小一些。</b>同样的设置，只把学习率降到四分之一，诗还是诗。</li><li><b>拴住（KL）。</b>从奖励里扣掉“离原来的模型有多远”，$r-\beta\ln\frac{\pi_\theta(y)}{\pi_0(y)}$。原来几乎不会写“牛牛牛”，现在这么写就要倒扣很多分。</li><li><b>温习旧课。</b>每步掺几份示范一起学。InstructGPT 掺的是预训练的文章，为的是别把老本行丢了。</li><li><b>判得更全面。</b>哪里没人检查，哪里就会塌。</li></ul></section>
<section class="part gut"><h2>三种用法，同样的稿费</h2>
<p>让模型自己写、自己改进，不止 GRPO 一种办法。最朴素的是<b>只留最好的</b>：每题写 8 份，挑一份得分最高的当示范，照普通微调来学。Llama 2 的前几轮用的就是它。还可以<b>成对比较</b>：拿最好和最差的配成一对，交给第 23 章的 DPO。</p>
<p>公平起见，三种办法都只准写 9600 首：</p></section>
<figure data-viz="three"></figure>
<section class="part gut"><h2>真实的规模</h2>
<p>把 DeepSeek-R1-Zero 公开的数字连起来，就能还原出它的一天：</p>
<div class="scroll wide"><table><tbody>
<tr><td>一步</td><td>32 道题，每题写 16 份，共 512 份，每份最长 3.3 万词元，后来放宽到 6.6 万</td></tr>
<tr><td>全程</td><td>10400 步，把题库读了大约 1.6 遍，一共写了 532 万份答案</td></tr>
<tr><td>学习率、绳子</td><td>3×10⁻⁶，β = 0.001，每 400 步换一次参照的模型</td></tr>
<tr><td>机器与时间</td><td>512 块 H800，约 198 小时，平均 69 秒一步</td></tr>
<tr><td>花费</td><td>10.1 万卡时。按每卡时 2 美元算，20.2 万美元</td></tr></tbody></table></div>
<p>和这一章的小模型比，流程一样，数字大了几个数量级。</p></section>
<section class="part gut"><h2>代码</h2><p>不用神经网络，也能重现“满篇是牛”。每道题只检查第一个字，看看没人检查的那几个字会怎么样：</p><div class="wide" data-code="grpo"></div></section>`,
  sum: ['一步强化学习：同一道题写几份，判分，减去平均，再把优势当作权重做一次反向传播。', '一批答案想多用几遍，就要用新旧概率的比值修正，并且裁剪，免得走得太远。', '奖励发给整份答案，没人检查的地方会搭便车，甚至塌成一个字。小步子、KL 绳子和温习旧课能管住它。'],
  quiz: { q: '判分程序只检查每句的头一个字。练到最后，得分接近满分，诗却成了“春山牛牛牛”。根本原因是什么？', opts: ['模型太小，写不出好诗', '奖励发给整首诗，没人检查的字也跟着被推高，越滚越大', '题目里带有“牛”字'], right: 1, why: '每个字分到的推力相同，和它有没有贡献无关。碰巧出现在高分诗里的字会越来越常见。要么把检查做全，要么用 KL 拴住，要么放慢步子。' },
  viz: {
    one(el) {
      const { stage, view, S, btn, row, nums, player, num, clamp, ease, lerp, range } = LLM, QS = ['梅兰竹菊', '渔舟唱晚', '竹外桃花', '天长地久'], SEED = [38, 15, 14, 33], s = stage(el, { wide: true, title: '一步，放慢了看', hint: '现场计算。同一道题写 8 份，竖着读，从右往左。柱子是得分，虚线是这一组的平均。最后一排，是更新之后模型写出这一份的机会变成了几倍。' }); let q = 0, D = null, k = 0, busy = true, hist = [], t = 0;
      const engine = (NN, post, CF) => { let m, C, W, R; return x => { if (x.op === 'init') { m = new NN.GPT(x.cfg, 1); m.w.set(x.w); C = CF(NN, x.K); W = m.writer(); R = NN.rng(x.seed); } if (x.op === 'step') { const M = []; let S; for (let i = 0; i < x.n; i++) { m.g.fill(0); S = C.grpo(m, W, x.H, { G: 8, rand: R }); M.push(S.reduce((a, s) => a + s.score / 8, 0)); m.update(x.lr, { wd: 0 }); } post({ M, S: S.map(s => ({ out: s.out, score: s.score, adv: s.adv, x: Math.exp(C.logp(m, x.H, s.out) - s.old) })) }); } }; };
      const v = view(s, { h: w => { const c = w < 700 ? 4 : 8, u = U(w); return 8 / c * (5 * u + 152) + 2; }, label: '八份答案的得分与更新', draw(w) {
        if (!D) return S.t(w / 2, 120, '正在取训练好的模型……', 'mid f-ink2'); const c = w < 700 ? 4 : 8, u = U(w), g = w < 700 ? 9 : 26, W = 4 * u, ox = (w - c * W - (c - 1) * g) / 2, rh = 5 * u + 152, a = i => ease(clamp(t - i, 0, 1)), mean = D.S.reduce((x, y) => x + y.score / 8, 0); let o = '';
        D.S.forEach((p, i) => { const x = ox + (i % c) * (W + g), y = Math.floor(i / c) * rh + 6, y0 = y + 5 * u + 104, B = 72, bw = W * .46, bx = x + (W - bw) / 2, sc = p.score * a(1); o += LLM.poem(x, y, u, p.text, QS[q], { show: t < 1 ? Math.floor(t * 21) : 99, mark: t > 1 }); if (t > 1) { const m = mean * B, z = sc * B, up = p.adv >= 0, f = a(2); if (up) o += S.r(bx, y0 - Math.min(z, f ? m : z), bw, Math.min(z, f ? m : z), 'f-ink', `opacity="${lerp(1, .28, f).toFixed(2)}"`) + (f && z > m ? S.r(bx, y0 - z, bw, z - m, 'f-lv') : ''); else o += S.r(bx, y0 - z, bw, z, 'f-ink', `opacity="${lerp(1, .28, f).toFixed(2)}"`) + (f ? S.r(bx + 1, y0 - m, bw - 2, m - z, 'f-none s-zhu', 'stroke-width="2" stroke-dasharray="4 3"') : ''); o += S.l(x, y0, x + W, y0, 's-ink', 1.5); if (t < 2.2) o += S.t(x + W / 2, y0 - z - 6, num(p.score, 2), 'mid sm b'); else o += S.t(x + W / 2, y0 - Math.max(z, m) - 6, (p.adv > 0 ? '+' : p.adv < 0 ? '−' : '') + num(Math.abs(p.adv), 2), `mid sm b ${p.adv > 0 ? 'f-lv' : p.adv < 0 ? 'f-zhu' : 'f-ink2'}`); if (f) o += S.l(x - g / 2 + 2, y0 - m, x + W + g / 2 - 2, y0 - m, 's-ink', 1.5, 'stroke-dasharray="5 4"'); } if (t > 3) { const f = a(3), up = p.x >= 1.02, dn = p.x < .98, yy = y0 + 24; o += `<g opacity="${f.toFixed(2)}">` + S.t(x + W / 2, yy, up || dn ? `${up ? '↑' : '↓'} ${p.x < .01 ? '不到 1%' : (p.x > 99 ? num(p.x, 0) : num(p.x, p.x < 9.95 && p.x >= .1 ? 1 : p.x < .1 ? 2 : 0)) + ' 倍'}` : '不变', `mid b ${up ? 'f-lv' : dn ? 'f-zhu' : 'f-ink2'}`) + '</g>'; } }); return o;
      } });
      const U = w => { const c = w < 700 ? 4 : 8, g = w < 700 ? 9 : 26; return Math.min(27, (w - (c - 1) * g) / (4 * c)); }, N = nums(s, [['q', '题目'], ['m', '这一组的平均分'], ['f', '头一组的平均分'], ['k', '已经走了']]), text = o => POEMS.decode(o.filter(i => i < POEMS.chars.length)).replace(POEMS.END, '');
      const pl = player(s, { n: 4, sec: 1.4, hold: .35, auto: false, on: x => { t = x; v?.draw?.(); }, cap: i => { if (!D) return '正在取训练好的模型……'; const S8 = D.S, a = S8.filter(p => p.adv > 1e-6).length, b = S8.filter(p => p.adv < -1e-6).length; return [`题目是“${QS[q]}”。`, '同一道题，独立写 8 份。温度是 1，所以份份不同。', '判分：每句头一个字，对一个得 0.25 分。', a + b ? `减去平均。${a} 份高出平均，${b} 份低于平均。` : '8 份得分一样，优势全是 0。', a + b ? '反向传播，走一小步。写得好的那几份，机会变大；写得差的，机会变小。几份诗用字相近，会互相带动。' : '全都一样好，就没有可学的。这一步等于没走。'][i]; } });
      const send = LLM.spawn(engine, d => { D = d; D.S.forEach(p => { p.text = text(p.out); }); hist.push(...d.M); k += d.M.length; busy = false; N({ q: QS[q], m: num(D.S.reduce((x, y) => x + y.score / 8, 0), 2), f: num(hist[0], 2), k: k + ' 步' }); pl.go(0); if (LLM.calm) pl.go(4); else pl.run(); }), step = n => { if (busy) return; busy = true; s.say(n > 1 ? `正在连走 ${n} 步……` : '正在写新的 8 份……'); send({ op: 'step', H: POEMS.encode(QS[q]), n, lr: 1.2e-4 }); }, init = () => { busy = true; k = 0; hist = []; LLM.chat('sft').then(({ m }) => { send({ op: 'init', cfg: m.cfg, w: m.w, K: { V: POEMS.chars.length, comma: POEMS.encode('，')[0], dot: POEMS.encode('。')[0] }, seed: SEED[q] }); busy = false; step(1); }, () => s.say('没能取到训练好的参数，请刷新再试。')); };
      const r = row(s); btn(r, '再走一步', () => step(1), 'go'); btn(r, '连走 20 步', () => step(20)); btn(r, '换一道题', () => { if (busy) return; q = (q + 1) % QS.length; init(); }); s.onshow = init; void range;
    },
    clip(el) {
      const { stage, split, view, S, axes, slider, seg, nums, num, clamp, range } = LLM, s = stage(el, { wide: true, title: '比值离开 1 太远，就松手', hint: '左图拖动圆点，改变新旧概率的比值 ρ。右图拿同样 8 份答案反复更新：空框是原来的概率，实心是现在的。' }), [A, B] = split(s, 'two'); let rho = 1.1, eps = .2, up = 1, on = true, n = 12;
      const J = (r, c) => { const a = up ? 1 : -1; return c ? Math.min(r * a, clamp(r, 1 - eps, 1 + eps) * a) : r * a; }, H = w => clamp(w * .72, 270, 350);
      const v = view(s, { into: A, h: H, label: '裁剪后的目标', draw(w, h) { const a = axes({ w, h, l: 34, x: [0, 2.4], y: up ? [0, 2.4] : [-2.4, 0], xt: [0, .5, 1, 1.5, 2], yt: up ? [0, 1, 2] : [-2, -1, 0], xl: '比值 ρ', yl: up ? '目标（写得好的一份）' : '目标（写得差的一份）' }), L = (c, k, g, e) => S.p(S.path(range(49, i => i * .05).map(x => [a.X(x), a.Y(J(x, c))])), k + ' f-none', g, e), x = a.X(rho), y = a.Y(J(rho, on)), flat = on && (up ? rho > 1 + eps : rho < 1 - eps); return S.r(a.X(1 - eps), a.t, a.X(1 + eps) - a.X(1 - eps), h - a.t - a.b, 'f-lv', 'opacity=".14"') + a.svg + L(false, 's-ink2', 2, 'stroke-dasharray="6 5"') + (on ? L(true, 's-ink', 4) : '') + S.l(a.X(1), a.t, a.X(1), h - a.b, 's-ink', 1) + (flat ? S.t(clamp(x, 60, w - 60), y + (up ? 34 : -24), '平的，没有推力', 'mid b halo f-ink2') : S.arrow(x, y, x + (up ? 46 : -46), y - 46 * (h - a.t - a.b) / (w - a.l - a.r) , up ? 'lv' : 'zhu', 4)) + S.knob(x, y, 'ink', 'r', '比值'); }, drag: { r: mv, bg: mv }, key: (_, d) => { rho = clamp(rho + d * .05, 0, 2.35); draw(); } });
      function mv(X) { rho = clamp((X - 34) / (v.w - 34 - 12) * 2.4, 0, 2.35); draw(); }
      const P0 = [.35, .25, .2, .12, .08], C = [3, 2, 2, 1, 0], R = [0, 1, 0, 1, 0], ME = 3 / 8, NM = ['甲', '乙', '丙', '丁', '戊'], sim = () => { const z = P0.map(Math.log), hist = [P0.slice()]; for (let k = 0; k < n; k++) { const e = z.map(Math.exp), t = e.reduce((a, b) => a + b, 0), p = e.map(x => x / t), g = [0, 0, 0, 0, 0]; C.forEach((c, i) => { if (!c) return; const a = R[i] - ME, r = p[i] / P0[i]; if (on && (a > 0 ? r >= 1 + eps : r <= 1 - eps)) return; for (let j = 0; j < 5; j++) g[j] += c / 8 * a * r * ((i === j) - p[j]); }); for (let j = 0; j < 5; j++) z[j] += .5 * g[j]; } const e = z.map(Math.exp), t = e.reduce((a, b) => a + b, 0); void hist; return e.map(x => x / t); };
      const v2 = view(s, { into: B, h: H, label: '反复使用同一批答案', draw(w, h) { const p = sim(), bw = w / 5, y0 = h - 62, T = y0 - 34; return P0.map((q, i) => { const x = i * bw + bw * .16, W = bw * .68, r = p[i] / q, k = !C[i] ? 'ink2' : R[i] ? 'lv' : 'zhu'; return S.r(x, y0 - p[i] * T, W, Math.max(1, p[i] * T), 'f-' + k, C[i] ? '' : 'opacity=".7"') + S.r(x, y0 - q * T, W, q * T, 'f-none s-ink', 'stroke-width="2" stroke-dasharray="4 3"') + S.t(x + W / 2, y0 - Math.max(p[i], q) * T - 8, `×${num(r, 2)}`, `mid b f-${k}`) + S.t(x + W / 2, y0 + 20, `答案${NM[i]}`, 'mid b sm') + S.t(x + W / 2, y0 + 38, C[i] ? `写了 ${C[i]} 份` : '没写过', 'mid sm f-ink2') + S.t(x + W / 2, y0 + 55, C[i] ? `${R[i]} 分` : '不知好坏', 'mid sm f-ink2'); }).join('') + S.l(0, y0, w, y0, 's-ink', 1.5); } });
      const N = nums(s, [['r', '这一份的 ρ'], ['g', '还有推力吗'], ['a', '乙和丁合计', 'pr'], ['e', '没写过的戊', 'pr']]); slider(s, { label: '同一批答案用几遍', min: 0, max: 60, step: 1, value: n, k: 'qing', fmt: x => x + ' 遍', on: x => { n = x; draw(); } }); seg(s, { label: '裁剪', opts: [[true, '裁剪'], [false, '不裁剪']], value: true, on: x => { on = x; draw(); } }); slider(s, { label: '范围 ε', min: .05, max: .6, step: .05, value: eps, k: 'lv', fmt: x => num(x, 2), on: x => { eps = x; draw(); } }); seg(s, { label: '左图画哪一种', opts: [[1, '写得好的'], [0, '写得差的']], value: 1, on: x => { up = x; draw(); } });
      const draw = () => { v.draw(); v2.draw(); const p = sim(), flat = on && (up ? rho > 1 + eps : rho < 1 - eps); N({ r: num(rho, 2), g: flat ? '没有了' : '有', a: num((p[1] + p[3]) * 100, 0) + '%', e: num(p[4] * 100, 1) + '%' }); s.say(on ? (n < 4 ? '刚开始更新，两种做法没有区别。' : '写得好的涨到 1＋ε 倍附近就停，写得差的压到 1−ε 倍附近也停。略微超出，是因为别的答案让出来的概率总要有地方去。想再往前走，得用新模型重新写一批。') : n < 10 ? '不裁剪，前几遍看不出什么。继续加遍数。' : `同一批答案用了 ${n} 遍，概率几乎全压到乙和丁身上，根据只是 3 份答案。没写过的戊，好坏都不知道，也快没机会了。`); }; draw();
    },
    live(el) {
      const { stage, split, view, S, axes, seg, nums, btn, row, html, num, clamp, range } = LLM, MAX = 60, s = stage(el, { wide: true, title: '浏览器里的强化学习', hint: '左图是每一步 32 首诗的平均得分，和“像不像诗”：相邻两字的搭配，有多少在真诗里出现过。右边是你盯着的那道题，每走一步重写 3 首。' }), [A, B] = split(s, 'two'); let H = '渔舟唱晚', D = [], show = null, st = { lr: 5e-4, leash: 0 }, on = false, ready = false, w0 = null;
      const engine = (NN, post, CF) => { let m, ref, C, W, R, o, P, k = 0, live = false; const look = () => Array.from({ length: 3 }, () => W(C.prompt(o.H), R, 1, 25).out), tick = () => { if (!live) return; let r = 0, a = 0, b = 0; m.g.fill(0); for (let q = 0; q < 4; q++) { const h = Array.from({ length: 4 }, () => o.pool[R.int(o.pool.length)]); for (const s of C.grpo(m, W, h, { G: 8, rand: R, share: 1 / 4, leash: o.leash, ref })) { r += s.score / 32; for (let i = 0; i + 1 < s.out.length; i++) if (i % 6 < 4) { b++; a += P.has(s.out[i] * 2000 + s.out[i + 1]); } } } m.update(o.lr * Math.min(1, (k + 1) / 5), { wd: 0 }); k++; const end = k >= o.max; if (end) live = false; post({ k, r, q: a / b, show: look(), end }); if (!end) setTimeout(tick, 0); }; return x => { if (x.op === 'init') { o = x; m = new NN.GPT(x.cfg, 1); m.w.set(x.w); ref = new NN.GPT(x.cfg, 1); ref.w.set(x.w); C = CF(NN, x.K); W = m.writer(); R = NN.rng(x.seed); P = new Set(x.pairs); k = 0; live = false; post({ k: 0, show: look() }); } if (x.op === 'set') Object.assign(o, x.o); if (x.op === 'run' && !live) { live = true; tick(); } if (x.op === 'stop') live = false; }; };
      const text = o => POEMS.decode(o.filter(i => i < POEMS.chars.length)).replace(POEMS.END, ''), L5 = () => POEMS.train.flatMap(p => p.text.split(/[，。]/).filter(Boolean).map(l => POEMS.encode(l)));
      const v = view(s, { into: A, h: w => clamp(w * .6, 260, 340), label: '得分与像诗程度', draw(w, h) { const a = axes({ w, h, l: 40, r: 66, x: [0, MAX], y: [0, 1], yt: [0, .25, .5, .75, 1], fy: y => num(y * 100, 0) + '%', xt: [0, 20, 40, 60], fx: x => x + ' 步' }), sm = j => D.map((_, i) => { const z = D.slice(Math.max(0, i - 4), i + 1); return [a.X(D[i][0]), a.Y(z.reduce((x, y) => x + y[j], 0) / z.length)]; }); if (!D.length) return a.svg + S.t(a.X(30), a.Y(.5), '按“开始练”', 'mid lg f-ink2'); const p = sm(1), q = sm(2), e = p.at(-1), f = q.at(-1), near = Math.abs(e[1] - f[1]) < 16; return a.svg + D.map(d => S.c(a.X(d[0]), a.Y(d[1]), 2.6, 'f-ink', 'opacity=".35"')).join('') + S.p(S.path(q), 's-qing f-none', 3.5) + S.p(S.path(p), 's-ink f-none', 4) + S.t(e[0] + 8, e[1] + (near ? (e[1] <= f[1] ? -6 : 14) : 4), '得分', 'b sm') + S.t(f[0] + 8, f[1] + (near ? (e[1] <= f[1] ? 14 : -6) : 4), '像诗', 'b sm f-qing'); } });
      const v2 = view(s, { into: B, h: w => { const u = Math.min(34, w / 13.6); return Math.max(clamp(w * .6, 0, 300), 6 * u + 60); }, label: '盯着的题目', draw(w) { const u = Math.min(34, w / 13.6), g = (w - 12 * u) / 2.4; if (!show) return S.t(w / 2, 100, '正在取模型……', 'mid f-ink2'); return range(3, i => [...H].map((c, j) => S.t(i * (4 * u + g) + u * (3.5 - j), 20, c, 'mid', `style="font:700 ${(u * .6).toFixed(1)}px var(--song)"`)).join('') + LLM.poem(i * (4 * u + g), 32, u, show[i], H)).join(''); } });
      const N = nums(s, [['k', '走了'], ['r', '最近 5 步的得分'], ['q', '像诗的程度', 'da']]), go = btn(row(s), '开始练', () => { if (!ready) return; if (on) { on = false; send({ op: 'stop' }); go.textContent = '接着练'; s.say('停下了。可以改设置再接着练，也可以从头来。'); return; } if ((D.at(-1)?.[0] || 0) >= MAX) init(); on = true; go.textContent = '停一下'; send({ op: 'set', o: st }); send({ op: 'run' }); s.say('正在练。每一步写 32 首、判 32 次、更新一次。'); }, 'go'), rr = go.parentElement; btn(rr, '从头来', () => init());
      const set = () => { if (ready) send({ op: 'set', o: st }); }; seg(s, { label: '步子（学习率）', opts: [[5e-4, '小'], [2e-3, '大']], value: 5e-4, on: x => { st.lr = x; set(); } }); seg(s, { label: '绳子（KL）', opts: [[0, '不拴'], [.03, '拴上']], value: 0, on: x => { st.leash = x; set(); } });
      const f = html('<label style="display:grid;gap:4px"><span style="font-size:15px">盯着哪四个字</span><input type="text" maxlength="4" value="渔舟唱晚" style="width:7em;font-family:var(--song)"></label>'), ip = f.querySelector('input'); s.ctl().append(f); ip.onchange = () => { const c = [...ip.value.trim()], bad = c.filter(z => POEMS.encode(z).length !== 1 || '，。'.includes(z) || z === POEMS.END); if (c.length !== 4) { s.say('要正好四个字。'); return; } if (bad.length) { s.say(`“${bad.join('')}”不在它的词表里。这 211 首诗里出现过的字才认得，换一个试试。`); return; } H = c.join(''); init(); };
      const send = LLM.spawn(engine, d => { show = d.show.map(text); if (d.k) D.push([d.k, d.r, d.q]); const z = D.slice(-5), a = j => z.reduce((x, y) => x + y[j], 0) / z.length; N({ k: d.k + ' 步', r: z.length ? num(a(1), 2) : '…', q: z.length ? num(a(2) * 100, 0) + '%' : '…' }); v.draw(); v2.draw(); if (d.end) { on = false; go.textContent = '再练一遍'; s.say(a(2) < .5 ? `得分升到 ${num(a(1), 2)}，可是像诗的程度只剩 ${num(a(2) * 100, 0)}%，词句开始散架。判分只看头一个字，其余的没人管。再练下去，就是下一张图里的样子。试试小步子，或者拴上绳子。` : `60 步，一共写了 1920 首。得分升到 ${num(a(1), 2)}，读起来大体还像诗。${st.leash ? '' : '换成大步子再练一遍，看看会怎样。'}`); } });
      const init = () => { on = false; D = []; go.textContent = '开始练'; if (!w0) return; const no = new Set(L5().map(l => l[0])), h = POEMS.encode(H), pool = range(POEMS.chars.length).filter(i => i && !no.has(i) && !h.includes(i) && !'，。'.includes(POEMS.chars[i])); send({ op: 'init', cfg: w0.cfg, w: w0.w, K: { V: POEMS.chars.length, comma: POEMS.encode('，')[0], dot: POEMS.encode('。')[0] }, H: h, pool, pairs: L5().flatMap(l => l.slice(1).map((c, i) => l[i] * 2000 + c)), seed: 7, max: MAX, ...st }); ready = true; s.say(`先看它没练之前怎么写“${H}”。按“开始练”，走 60 步，大约半分钟到一分钟。`); };
      s.say('正在取训练好的模型……'); s.onshow = () => LLM.chat('sft').then(({ m }) => { w0 = m; init(); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    hack(el) {
      const { stage, split, view, S, axes, seg, nums, player, need, num, clamp, range } = LLM, NM = { free: '小步子', leash: '小步子，拴绳子', mix: '拴绳子，加温习', hack: '大步子，不拴' }, s = stage(el, { wide: true, title: '四次训练的录像', hint: '各走 150 步，每步 64 首。浓线是训练时的得分，青线是“像不像诗”，细线是考从没当过句首的字。右边是同一道题“春江花月”写出来的 6 首。' }), [A, B] = split(s, 'two'); let D = null, k = 'hack', t = 0; const Q = '春江花月';
      const v = view(s, { into: A, h: w => clamp(w * .66, 280, 370), label: '得分与质量', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const a = axes({ w, h, l: 40, r: 74, x: [0, 150], y: [0, 1], yt: [0, .25, .5, .75, 1], fy: y => num(y * 100, 0) + '%', xt: [0, 50, 100, 150], fx: x => x + ' 步' }), L = D[k], G = (key, c, W, nm) => { const p = L.filter(d => d.s <= t * 10 + .01).map(d => [d.s, d[key] ?? (key === 'r' ? L[0].lock : 0)]), i = Math.floor(t), f = t - i; if (f > 0 && L[i + 1]) p.push([t * 10, (L[i][key] ?? L[0].lock) * (1 - f) + L[i + 1][key] * f]); const e = p.at(-1); return [S.p(S.path(p.map(q => [a.X(q[0]), a.Y(q[1])])), `s-${c} f-none`, W), a.X(e[0]) + 8, a.Y(e[1]), nm, c]; }, C = [G('r', 'ink', 4, '得分'), G('pair', 'qing', 4, '像诗'), G('lock', 'ink2', 2, '生字')], Y = C.map(c => c[2]); if (Math.abs(Y[0] - Y[2]) < 15) { const d = (15 - Math.abs(Y[0] - Y[2])) / 2; Y[0] += Y[0] <= Y[2] ? -d : d; Y[2] += Y[0] <= Y[2] ? d : -d; } if (Math.abs(Y[1] - Y[2]) < 15) Y[1] = Y[2] + 15; return a.svg + C.map((c, i) => c[0] + S.t(c[1], Y[i] + 5, c[3], `b sm f-${c[4]}`)).join(''); }, drag: { bg: X => { pl.stop(); pl.go(clamp((X - 40) / (v.w - 114) * 15, 0, 15)); } }, key: (_, d) => pl.go(clamp(pl.t + d * .5, 0, 15)) });
      const v2 = view(s, { into: B, h: w => { const u = Math.min(32, w / 13.8); return 11.4 * u + 34; }, label: '写出来的诗', draw(w) { if (!D) return ''; const u = Math.min(32, w / 13.8), g = (w - 12 * u) / 2.6, p = D[k][Math.min(15, Math.round(t))].group; return range(6, i => LLM.poem((i % 3) * (4 * u + g), Math.floor(i / 3) * (5.7 * u + 8), u, p[i], Q)).join(''); } });
      const N = nums(s, [['r', '得分'], ['q', '像诗的程度', 'da'], ['l', '生字写对'], ['k', '见过的字写对']]); seg(s, { label: '哪一次', opts: Object.entries(NM), value: k, on: x => { k = x; pl.go(0); if (LLM.calm) pl.go(15); else pl.run(); } });
      const pl = player(s, { n: 15, sec: .55, hold: .05, auto: false, on: x => { t = x; if (D) { const d = D[k][Math.min(15, Math.round(t))]; N({ r: d.r == null ? '…' : num(d.r, 2), q: num(d.pair * 100, 0) + '%', l: num(d.lock * 100, 0) + '%', k: num(d.seen * 100, 0) + '%' }); } v?.draw?.(); v2?.draw?.(); }, cap: i => { if (!D) return ''; const e = D[k].at(-1); return i === 0 ? '练之前：头一个字常常写错，读起来像诗。' : i < 15 ? '正在练。每 10 步停下来考一次。' : { hack: `得分 ${num(e.r, 2)}，四次里最高。可是除了句首，满篇都是“牛”。像诗的程度从 81% 掉到不足 1%。`, free: `得分 ${num(e.r, 2)}，生字写对 ${num(e.lock * 100, 0)}%。没有绳子，用词也在慢慢走样，像诗的程度掉到 ${num(e.pair * 100, 0)}%。`, leash: `得分 ${num(e.r, 2)}，稍低一点，像诗的程度守在 ${num(e.pair * 100, 0)}%。`, mix: `得分 ${num(e.r, 2)}，像诗的程度 ${num(e.pair * 100, 0)}%，见过的句首字也没有忘，仍有 ${num(e.seen * 100, 0)}%。` }[k]; } });
      s.onshow = () => need('data/post.js').then(() => { D = POST.rl; pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。'));
    },
    three(el) {
      const { stage, split, view, S, axes, nums, player, need, num, clamp } = LLM, NM = { best: ['只留最好的', 'huang'], dpo: ['成对比较', 'qing'], grpo: ['逐份打分（GRPO）', 'ink'] }, s = stage(el, { wide: true, title: '同样写 9600 首', hint: '真实训练。横轴是一共写了多少首诗。左图考从没当过句首的字，右图是“像不像诗”。前两种办法每写 1600 首更新一轮，共 6 轮；GRPO 每写 64 首就更新一次。' }), [A, B] = split(s, 'two'); let D = null, t = 6;
      const ch = (into, key, yl, y0, y1) => view(s, { into, h: w => clamp(w * .66, 260, 350), label: yl, draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const a = axes({ w, h, l: 44, r: 20, x: [0, 9600], y: [y0, y1], yt: [0, .2, .4, .6, .8, 1].filter(q => q >= y0 && q <= y1), fy: q => num(q * 100, 0) + '%', xt: [0, 3200, 6400, 9600], fx: q => q + (w > 420 ? ' 首' : ''), yl }), M = t * 1600; return a.svg + Object.entries(NM).map(([k, [, c]]) => { const p = []; D[k].forEach((d, i) => { if (d[0] <= M) p.push([d[0], d[key]]); else if (i && D[k][i - 1][0] < M) { const e = D[k][i - 1], f = (M - e[0]) / (d[0] - e[0]); p.push([M, e[key] + (d[key] - e[key]) * f]); } }); const e = p.at(-1); return S.p(S.path(p.map(q => [a.X(q[0]), a.Y(q[1])])), `s-${c} f-none`, 4) + S.c(a.X(e[0]), a.Y(e[1]), 6, 'f-' + c); }).join(''); } });
      const v = ch(A, 1, '生字写对', .3, 1), v2 = ch(B, 2, '像不像诗', .4, 1), N = nums(s, [['a', '只留最好的', 'pr'], ['b', '成对比较', 'da'], ['c', '逐份打分']]);
      const at = (k, j) => { const M = t * 1600, L = D[k], i = L.findIndex(d => d[0] > M); if (i < 0) return L.at(-1)[j]; const [a, b] = [L[i - 1], L[i]]; return a[j] + (b[j] - a[j]) * (M - a[0]) / (b[0] - a[0]); };
      const pl = player(s, { n: 6, sec: .9, hold: .1, auto: false, on: x => { t = x; if (D) { const p = k => num(at(k, 1) * 100, 0) + '%'; N({ a: p('best'), b: p('dpo'), c: p('grpo') }); } v?.draw?.(); v2?.draw?.(); }, cap: i => { if (!D) return ''; const p = (k, j) => num(at(k, j) * 100, 0) + '%'; return i === 0 ? '三种办法从同一个模型出发。' : i < 6 ? '三种办法写的诗一样多，每写 1600 首停下来考一次。' : `生字写对的比例：只留最好的 ${p('best', 1)}，成对比较 ${p('dpo', 1)}，逐份打分 ${p('grpo', 1)}。像诗的程度依次是 ${p('best', 2)}、${p('dpo', 2)}、${p('grpo', 2)}。`; } });
      s.onshow = () => need('data/post.js').then(() => { if (!POST.rival) { s.say('训练记录还没有生成。'); return; } const f = L => L.map(d => [d.made, d.lock, d.pair]); D = { best: f(POST.rival.best), dpo: f(POST.rival.dpo), grpo: POST.rl.free.map(d => [d.s * 64, d.lock, d.pair]) }; pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。'));
    }
  },
  code: { grpo: `import numpy as np

V, Q, G = 30, 60, 16                             # 30 个字，60 道题，每题写 16 份

def softmax(z): e = np.exp(z - z.max(-1, keepdims=True)); return e / e.sum(-1, keepdims=True)

def train(lr, leash=0.0, steps=1500):
    rng = np.random.default_rng(0)
    head, rest = np.zeros((Q, V)), np.zeros((4, V))              # 第一个字看题目；后面 4 个字各题共用
    for _ in range(steps):
        q = rng.integers(Q); T = softmax(np.vstack([head[q], rest]))          # 5 个位置的概率表
        y = np.stack([rng.choice(V, G, p=T[t]) for t in range(5)], 1)         # 写 G 份
        r = (y[:, 0] == q % V).astype(float)                     # 判分：只看第一个字对不对
        r -= leash * np.log(T[np.arange(5), y] * V).sum(1)       # 绳子：离起点越远，扣得越多
        a = r - r.mean()                                         # 优势：比这一组平均好多少
        for t in range(5):
            g = (a[:, None] * (np.eye(V)[y[:, t]] - T[t])).mean(0)            # 优势 × ln π 的梯度
            if t == 0: head[q] += lr * g
            else: rest[t - 1] += lr * g                          # 没人检查的字，也一起受奖
    P = softmax(rest); H = -(P * np.log(P + 1e-12)).sum(1)
    return softmax(head)[np.arange(Q), np.arange(Q) % V].mean(), np.exp(H).mean()

print("步子  绳子    第一个字写对   后面的字还剩几种写法")
for lr, leash in ((5, 0), (30, 0), (30, .02)):
    ok, kinds = train(lr, leash)
    print(f"{lr:<5} {leash:<7} {ok:<14.0%} {kinds:.1f}")` }
});
