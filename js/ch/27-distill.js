LLM.chapter({
  id: 'distill', vol: 4, title: '大模型带小模型', topic: '知识蒸馏：软标签、温度与在线蒸馏', ask: '最强的模型动辄几千亿参数，手机上装不下。怎么把它的本事，教给小得多的模型？',
  html: String.raw`
<section class="part gut"><h2>同一本书，换个老师教</h2>
<p>DeepSeek-R1 有 6710 亿参数，要一整台八卡服务器才跑得动。手机上能装的模型，通常只有几十亿参数。直接用同样的数据从头训练一个小模型，它又学不到那么好。</p>
<p>更划算的办法是让大的教小的，叫<dfn>蒸馏</dfn>：大模型是老师，小模型是学生。最简单的做法你已经见过，让老师写出大量答案，学生照着做普通的微调。R1 就用这 80 万份答案，教出了六个小模型。</p>
<p>不过，老师能给的不只是答案。</p></section>
<section class="part gut"><h2>答案背后的整张表</h2>
<p>写每个字之前，老师心里都有一张完整的概率表。写出来的只有一个字，其余全丢掉了。“春”字后面写了“池”，学生便以为只能是“池”；其实老师觉得“日”“水”“眠”也都不错。</p>
<p>把答案当目标，叫<dfn>硬标签</dfn>；把整张表当目标，叫<dfn>软标签</dfn>。下面是本站模型真实的概率表。试试要抄多少遍答案，才拼得出老师心里的那张表：</p></section>
<figure data-viz="soft"></figure>
<section class="part gut"><h2>抄答案和看整张表，学的是同一个东西</h2>
<p>抄老师的答案，平均下来的损失是：</p>
<div class="eq">$$\mathbb E_{y\sim q}\bigl[-\ln\pr{p}(y)\bigr]=-\sum_y q(y)\ln\pr{p}(y)$$</div>
<p class="read">q 是老师的概率表，p 是学生的。右边正是“用整张表当目标”的交叉熵。</p>
<p>所以抄得足够多，两种办法殊途同归。差别在效率：抄一遍，一个位置只得到一个字；看整张表，一次就得到上千个数，没有抽样的抖动。对分数的梯度也和第 6 章一模一样，只是标准答案换成了老师的概率：</p>
<div class="eq">$$\frac{\partial\,\er{L}}{\partial z_i}=\pr{p_i}-q_i$$</div>
<h3>把温度调高</h3>
<p>老师往往很自信，头名占了 99%，后面的细节都挤在小数点后。2015 年 Hinton 等人的办法是，老师和学生都先除以一个温度 T 再算概率，表就变平缓了，冷门字之间的高低也看得清。</p>
<ul class="steps"><li><span>除以 T 之后，梯度多出一个 1/T：</span>$$\frac{\partial\,\er{L}}{\partial z_i}=\frac1T\bigl(p_i^{(T)}-q_i^{(T)}\bigr)$$</li><li><span>T 很大时 $e^{z/T}\approx 1+z/T$，N 个字的概率差约为 $(z_i-v_i)/(NT)$，v 是老师的分数：</span>$$\frac{\partial\,\er{L}}{\partial z_i}\approx\frac{1}{NT^2}(z_i-v_i)$$</li></ul>
<p class="read">温度升高，梯度按 T² 缩小，所以要再乘回 T²。这时学生其实是在直接模仿老师的分数。</p></section>
<section class="part gut"><h2>教一个只有四分之一大的学生</h2>
<p>老师是第 25 章练完强化学习的模型。学生的层数一样，宽度减半，从随机参数开始，走 800 步，每步 16 份。只有教法不同：</p></section>
<figure data-viz="student"></figure>
<section class="part gut"><h2>为什么有时只能抄答案</h2>
<p>既然整张表更好，R1 为什么只给答案？因为看整张表有个条件：<b>师生的词表要一模一样</b>，否则一个字对不上一个字。R1 的学生是 Qwen 和 Llama，词表都和它不同。况且要把老师的整张表存下来，每个词元都是十几万个数，80 万份答案存不下，只能让老师一直开着机，现算现用。</p>
<p>自家的模型就没有这层障碍。Gemma 2 的 2B 和 9B 连预训练都是这样做的：不再猜原文的下一个词元，而是去贴近大模型给出的整张概率表。</p></section>
<section class="part gut"><h2>学不全的时候，先顾哪一头</h2>
<p>学生太小，装不下老师的全部本事。这时，用什么尺子量“差多远”，结果会完全不同。第 6 章的 KL 有两个方向：</p>
<div class="eq">$$\underbrace{\sum_y q\,\ln\frac{q}{\pr p}}_{\text{老师会写的，学生都得会}}\qquad\underbrace{\sum_y \pr p\,\ln\frac{\pr p}{q}}_{\text{学生写的，老师都得认}}$$</div>
<p>左边是抄答案、看整张表用的那种。老师有把握的地方，学生给的概率一旦接近 0，损失就冲向无穷大，所以它拼命把所有可能都盖住。右边反过来，学生只要不写老师不认的东西就行，写得窄一点没关系。</p>
<p>让一座只有一个山头的学生，去学有两个山头的老师：</p></section>
<figure data-viz="modes"></figure>
<section class="part gut"><h2>两头都沾，等于两头不着</h2>
<p>按左边的尺子，学生站到两座山的中间，山谷里老师几乎从来不写的东西，它写得最多。按右边的尺子，它干脆只学一座山，学得像模像样。对小模型写文章来说，后者常常更好，MiniLLM 用的就是它。</p></section>
<section class="part gut"><h2>走偏以后怎么办</h2>
<p>还剩最后一个问题。学生一直在老师写的完美答案上练习，考试时却要接着自己写的字往下写。哪天它写错一个字，后面的处境就是训练时从没见过的，于是一错再错。</p>
<p>设每写一个词元出错的机会是 ε，全长 T。如果走偏就再也回不来，那么越早出错，后面连累得越多，平均要错的字数是：</p>
<div class="eq">$$\sum_{t=1}^{T}\bigl[1-(1-\varepsilon)^t\bigr]\approx\frac{\varepsilon\,T^2}{2}$$</div>
<p class="read">篇幅加倍，错的地方变成四倍。</p>
<p>解法很直接：<b>让学生自己写，老师在每个字上告诉它“换作是我，会怎么写”</b>。写偏了，也有人教它怎么回来。这叫<dfn>在线蒸馏</dfn>（on-policy distillation）。错的字数就只和篇幅成正比：</p></section>
<figure data-viz="drift"></figure>
<section class="part gut"><h2>公开的成绩</h2>
<p>R1 只用微调、没有再做强化学习教出来的六个学生。看 AIME 2024 一次答对的比例：</p>
<div class="scroll wide"><table><thead><tr><th>学生</th><th>AIME 2024</th><th>MATH-500</th></tr></thead><tbody>
<tr><td>Qwen 1.5B</td><td>28.9</td><td>83.9</td></tr><tr><td>Qwen 7B</td><td>55.5</td><td>92.8</td></tr><tr><td>Llama 8B</td><td>50.4</td><td>89.1</td></tr><tr><td>Qwen 14B</td><td>69.7</td><td>93.9</td></tr><tr><td>Qwen 32B</td><td>72.6</td><td>94.3</td></tr><tr><td>Llama 70B</td><td>70.0</td><td>94.5</td></tr>
<tr><td>老师 R1，671B</td><td>79.8</td><td>97.3</td></tr></tbody></table></div>
<p>同样是 32B，不经过老师、自己从头做强化学习，只有 47 分。</p>
<p>Qwen3 则比较了 8B 学生的三种学法，起点都是抄老师的答案：</p>
<div class="scroll wide"><table><thead><tr><th>学法</th><th>AIME 2024</th><th>另花的卡时</th></tr></thead><tbody>
<tr><td>只抄老师的答案</td><td>55.0</td><td></td></tr><tr><td>再自己做强化学习</td><td>67.6</td><td>17920</td></tr><tr><td>再做在线蒸馏</td><td>74.4</td><td>1800</td></tr></tbody></table></div>
<p>有老师时刻指点，只花十分之一的力气，走得还更远。强化学习整份答案只换来一个分数，在线蒸馏却在每个词元上都得到一整张表。</p>
<p>蒸馏也有它的天花板：学生很难超过老师。R1 的论文说得很明白，想往前走出新的边界，还是要靠更强的底座和更大规模的强化学习。</p></section>
<section class="part gut"><h2>代码</h2><p>用网格把两种 KL 都算到最小，看看学生分别站到了哪里：</p><div class="wide" data-code="kl"></div></section>`,
  sum: ['蒸馏是让大模型当老师。抄答案和看整张概率表，平均方向相同，后者没有抽样的抖动，前提是词表一样。', 'KL 有两个方向：一个要学生盖住老师的所有可能，一个只要学生写的都被老师认可。', '只学老师写的，走偏了就回不来，错误按篇幅的平方增长。让学生自己写、老师逐字纠正，就只按一次方增长。'],
  quiz: { q: 'DeepSeek-R1 教 Qwen 和 Llama 小模型时，为什么只给答案，不给每一步的概率表？', opts: ['因为概率表里没有有用的信息', '因为它们的词表不同，表对不上，而且整张表太大', '因为抄答案的效果总是更好'], right: 1, why: '软标签要求师生用同一张词表，每一格才对得上。换成同一家族的模型，就可以看整张表，效率高得多，Qwen3 和 Gemma 2 都是这样做的。' },
  viz: {
    soft(el) {
      const { stage, view, S, slider, nums, btn, row, html, num, range, esc } = LLM, s = stage(el, { wide: true, title: '老师心里的表，和抄来的答案', hint: '现场计算。实心柱是老师对下一个字的概率，按高低排，最右一根是其余所有字合计。空框是抄了 n 遍答案之后，每个字出现的比例。' }); let m = null, pre = '春', T = 1, n = 8, P = null, O = [], U = []; const R = NN.rng(5);
      const calc = () => { const x = [0, ...POEMS.encode(pre)], z = m.forward(x), V = m.cfg.V, off = (x.length - 1) * V, q = new Float32Array(off + V); NN.softmaxInto(z, off, V, q, T); P = q.slice(off); O = [...range(V)].filter(i => i).sort((a, b) => P[b] - P[a]).slice(0, 12); U = range(2000, () => R()); };
      const hist = () => { const c = new Map(); let cum = null; const V = P.length; cum = new Float64Array(V); let a = 0; for (let i = 0; i < V; i++) cum[i] = a += P[i]; for (let k = 0; k < n; k++) { const u = U[k] * a; let lo = 0, hi = V - 1; while (lo < hi) { const g = lo + hi >> 1; cum[g] < u ? lo = g + 1 : hi = g; } c.set(lo, (c.get(lo) || 0) + 1); } return c; };
      const v = view(s, { h: w => w < 640 ? 290 : 330, label: '下一个字的概率', draw(w, h) { if (!P) return S.t(w / 2, h / 2, '正在取训练好的模型……', 'mid f-ink2'); const c = hist(), bw = w / 13, y0 = h - 46, top = Math.max(...O.map(i => P[i]), ...O.map(i => (c.get(i) || 0) / n), .05), H = y0 - 30; let rp = 1, rc = 1; const cell = (x, p, f, t, last) => S.r(x + bw * .16, y0 - p / top * H, bw * .68, p / top * H, last ? 'f-ink2' : 'f-huang', last ? 'opacity=".55"' : '') + S.r(x + bw * .16, y0 - f / top * H, bw * .68, f / top * H, 'f-none s-qing', 'stroke-width="2.5"') + S.t(x + bw / 2, y0 + 28, t, 'mid', `style="font:700 ${last ? 14 : Math.min(26, bw * .72)}px var(--${last ? 'sans' : 'song'})"`) + (bw > 34 ? S.t(x + bw / 2, y0 - p / top * H - 7, num(p * 100, p < .1 ? 1 : 0) + '%', 'mid sm f-huangk halo') : '') + (bw > 34 && f > 0 && Math.abs(f - p) / top * H > 22 ? S.t(x + bw / 2, y0 - f / top * H + (f > p ? -7 : 17), num(f * 100, f < .1 ? 1 : 0) + '%', 'mid sm b f-qing halo') : ''); let o = O.map((i, k) => { const p = P[i], f = (c.get(i) || 0) / n; rp -= p; rc -= f; return cell(k * bw, p, f, POEMS.chars[i]); }).join(''); o += cell(12 * bw, Math.min(top, Math.max(0, rp)), Math.min(top, Math.max(0, rc)), '其余', true); return o + S.l(0, y0, w, y0, 's-ink', 1.5); } });
      const N = nums(s, [['e', '老师觉得有几种写法', 'pr'], ['s', '抄来的答案里有几种', 'da'], ['d', '和整张表还差', 'er']]); slider(s, { label: '抄几遍答案', min: 1, max: 2000, value: n, log: true, k: 'qing', fmt: x => Math.round(x) + ' 遍', on: x => { n = Math.max(1, Math.round(x)); up(); } }); slider(s, { label: '温度 T', min: .3, max: 4, step: .1, value: 1, k: 'huang', fmt: x => num(x, 1), on: x => { T = x; if (m) { calc(); up(); } } });
      const r = row(s); for (const p of ['春', '明月', '江上', '白日依山']) btn(r, p + '……', () => { pre = p; ip.value = p; if (m) { calc(); up(); } }); const ip = html('<input type="text" maxlength="8" value="春" aria-label="前文" style="width:8em;font-family:var(--song)">'); r.append(ip); ip.oninput = () => { const t = ip.value.trim(), ok = [...t].filter(c => POEMS.encode(c).length === 1); if (!ok.length) return; pre = ok.join('').slice(0, 8); if (m) { calc(); up(); } };
      const up = () => { if (!P) return; const c = hist(); let H = 0, d = 0; P.forEach((p, i) => { if (p > 0) H -= p * Math.log(p); d += Math.abs(p - (c.get(i) || 0) / n); }); N({ e: '约 ' + num(Math.exp(H), Math.exp(H) < 9.5 ? 1 : 0) + ' 种', s: c.size + ' 种', d: num(d / 2 * 100, 0) + '%' }); v.draw(); s.say(P[O[0]] > .95 ? `“${esc(pre)}”后面，老师几乎只认“${POEMS.chars[O[0]]}”这一个字，抄一遍和看整张表差不了多少。换个它拿不准的开头，比如“春”，或者把温度调高，差别才看得出来。` : n < 5 ? `“${esc(pre)}”后面，抄 ${n} 遍只见到 ${c.size} 个字，学生会以为别的都不行。` : d / 2 > .4 ? `抄了 ${n} 遍，离老师的整张表还差 ${num(d / 2 * 100, 0)}%，轮廓都还看不出来。` : d / 2 > .12 ? `抄了 ${n} 遍，大致有了轮廓，和老师的表还差 ${num(d / 2 * 100, 0)}%。` : `抄到 ${n} 遍，才差不多拼出整张表。看软标签，一遍就够。`); };
      s.onshow = () => LLM.mini().then(x => { m = x; calc(); up(); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    },
    student(el) {
      const { stage, split, view, S, axes, seg, nums, player, need, num, cn, clamp } = LLM, NM = { data: ['自己读教材', 'ink2'], hard: ['抄老师的答案', 'qing'], soft: ['看老师的整张表', 'huang'], self: ['自己写，老师改', 'zhu'] }, Q = ['春江花月', '山高水长', '明月千里'], s = stage(el, { wide: true, title: '四种教法，同一个学生', hint: '真实训练，每种教法各练一次。左图考从没当过句首的字，虚线是老师的成绩。右边是学生此刻交的三份答卷。“自己写，老师改”前一半步数先看整张表，会写字了再开始自己写。' }), [A, B] = split(s, 'two'); let D = null, k = 'soft', t = 0;
      const v = view(s, { into: A, h: w => clamp(w * .66, 280, 360), label: '学生的成绩', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const a = axes({ w, h, l: 40, r: 16, x: [0, 800], y: [0, 1], yt: [0, .25, .5, .75, 1], fy: y => num(y * 100, 0) + '%', xt: [0, 200, 400, 600, 800], fx: x => x + (w > 420 ? ' 步' : '') }), line = q => { const L = D[q], M = t * 100, p = L.filter(d => d.s <= M + .1).map(d => [d.s, d.lock]), i = Math.floor(t), f = t - i; if (f > 0 && L[i + 1]) p.push([M, L[i].lock + (L[i + 1].lock - L[i].lock) * f]); return p.map(z => [a.X(z[0]), a.Y(z[1])]); }; return a.svg + S.l(a.X(0), a.Y(D.teacher.lock), a.X(800), a.Y(D.teacher.lock), 's-lv', 2.5, 'stroke-dasharray="7 5"') + S.t(a.X(20), a.Y(D.teacher.lock) - 8, `老师 ${num(D.teacher.lock * 100, 0)}%`, 'b sm f-lv halo') + Object.keys(NM).filter(q => D[q]).sort((x, y) => (x === k) - (y === k)).map(q => { const p = line(q), e = p.at(-1), on = q === k; return S.p(S.path(p), `s-${NM[q][1]} f-none`, on ? 5 : 2.2, on ? '' : 'opacity=".75"') + S.c(e[0], e[1], on ? 7 : 4, 'f-' + NM[q][1]); }).join(''); } });
      const v2 = view(s, { into: B, h: w => { const u = Math.min(42, w / 13.6); return 6 * u + 68; }, label: '学生的答卷', draw(w) { if (!D) return ''; const u = Math.min(42, w / 13.6), g = (w - 12 * u) / 2.4, p = D[k][Math.min(8, Math.round(t))].show; return Q.map((q, i) => [...q].map((c, j) => S.t(i * (4 * u + g) + u * (3.5 - j), 28, c, 'mid', `style="font:700 ${(u * .6).toFixed(1)}px var(--song)"`)).join('') + LLM.poem(i * (4 * u + g), 40, u, p[i], q)).join(''); } });
      const N = nums(s, [['z', '学生和老师的参数'], ['l', '生字写对'], ['s', '见过的字写对'], ['q', '像诗的程度', 'da']]), sg = seg(s, { label: '哪种教法', opts: Object.entries(NM).map(([q, x]) => [q, x[0]]), value: k, on: x => { k = x; show(); pl.go(pl.t); } });
      const show = () => { if (!D) return; const d = D[k][Math.min(8, Math.round(t))], p = x => num(x * 100, 0) + '%'; N({ z: `${num(D.size / 1e4, 1)} 万 / ${num(D.big / 1e4, 1)} 万`, l: p(d.lock), s: p(d.seen), q: p(d.pair) }); v.draw(); v2.draw(); };
      const pl = player(s, { n: 8, sec: .8, hold: .1, auto: false, on: x => { t = x; show(); }, cap: i => { if (!D) return ''; const e = D[k].at(-1), p = x => num(x * 100, 0) + '%'; return i === 0 ? '参数全是随机数，写出来的是乱码。' : i < 8 ? '正在教。每 100 步停下来考一次，右边是当时交的卷子。' : { data: `和老师当年读的是同一本教材，自己学，生字写对 ${p(e.lock)}。`, hard: `教材换成老师写的 4000 份答案，升到 ${p(e.lock)}。老师会写的，比原来的教材更多。`, soft: `同样 4000 份答案，每个字都附上老师的整张概率表，升到 ${p(e.lock)}。`, self: `后一半步数自己写，老师逐字给出概率表。生字写对 ${p(e.lock)}，和看整张表差不多：一首诗只有二十个字，走偏了也错不远，显不出好处。` }[k]; } }); void sg; void cn;
      s.onshow = () => need('data/post.js').then(() => { if (!POST.small) { s.say('训练记录还没有生成。'); return; } D = POST.small; pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。'));
    },
    modes(el) {
      const { stage, view, S, axes, slider, nums, btn, row, loop, num, clamp, range } = LLM, X = range(241, i => -6 + i * .05), g = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * 2.5066), Q = X.map(x => .6 * g(x, -2.1, .62) + .4 * g(x, 2.1, .62)), s = stage(el, { wide: true, title: '一座山头，学两座山头', hint: '黄色是老师，红线是学生。左右拖动学生的山头，用滑块改宽窄，或者让它按其中一种尺子自己走到底。' }); let mu = 3.6, sg = 1, mode = null;
      const kl = (m, d) => { let a = 0, b = 0; X.forEach((x, i) => { const p = Math.max(g(x, m, d), 1e-30), q = Math.max(Q[i], 1e-30); a += q * Math.log(q / p) * .05; b += p * Math.log(p / q) * .05; }); return [a, b]; };
      const v = view(s, { h: w => clamp(w * .24, 200, 280), label: '老师与学生的分布', draw(w, h) { const a = axes({ w, h, l: 8, r: 8, t: 30, x: [-6, 6], y: [0, .76], xt: [], yt: [] }), P = X.map(x => g(x, mu, sg)), A = z => S.path(X.map((x, i) => [a.X(x), a.Y(Math.min(.72, z[i]))])), waste = X.map((x, i) => Math.max(0, P[i] - Q[i])); return a.svg + S.p(A(Q) + `L${a.X(6)} ${a.Y(0)}L${a.X(-6)} ${a.Y(0)}Z`, 'f-huang', 0, 'opacity=".55"') + S.p(A(waste) + `L${a.X(6)} ${a.Y(0)}L${a.X(-6)} ${a.Y(0)}Z`, 'f-zhu', 0, 'opacity=".2"') + S.p(A(P), 's-zhu f-none', 4) + S.t(a.X(-2.1), a.Y(.4) - 8, '老师', 'mid b f-huangk halo') + S.knob(a.X(mu), a.Y(Math.min(.72, g(mu, mu, sg))), 'zhu', 'k', '学生的山头') + S.t(clamp(a.X(mu), 24, w - 24), Math.max(15, a.Y(Math.min(.72, g(mu, mu, sg))) - 17), '学生', 'mid b f-zhu halo'); }, drag: { k: mv, bg: mv }, key: (_, d) => { mu = clamp(mu + d * .1, -5, 5); mode = null; up(); } });
      function mv(x) { lp.stop(); mode = null; mu = clamp((x - 8) / (v.w - 16) * 12 - 6, -5, 5); up(); }
      const N = nums(s, [['a', '老师会写的，学生得会', 'er'], ['b', '学生写的，老师得认', 'er']]), sl = slider(s, { label: '学生的宽窄', min: .3, max: 3.2, step: .02, value: sg, k: 'zhu', fmt: x => num(x, 2), on: x => { sg = x; lp.stop(); mode = null; up(); } });
      const lp = loop(s, dt => { const j = mode === 'f' ? 0 : 1, e = .01, k = Math.min(3, dt * 60), gm = (kl(mu + e, sg)[j] - kl(mu - e, sg)[j]) / (2 * e), gs = (kl(mu, sg + e)[j] - kl(mu, sg - e)[j]) / (2 * e); mu = clamp(mu - clamp(.05 * gm, -.09, .09) * k, -5, 5); sg = clamp(sg - clamp(.05 * gs, -.05, .05) * k, .3, 3.2); sl.set(sg); up(); if (Math.abs(gm) + Math.abs(gs) < .012) return false; }), r = row(s), go = q => { mode = q; if (LLM.calm) { for (let i = 0; i < 900; i++) { const j = q === 'f' ? 0 : 1, e = .01; mu -= clamp(.05 * (kl(mu + e, sg)[j] - kl(mu - e, sg)[j]) / (2 * e), -.09, .09); sg = clamp(sg - clamp(.05 * (kl(mu, sg + e)[j] - kl(mu, sg - e)[j]) / (2 * e), -.05, .05), .3, 3.2); } sl.set(sg); up(); } else lp.start(); };
      btn(r, '老师会写的，学生得会', () => go('f'), 'go'); btn(r, '学生写的，老师得认', () => go('r'), 'go'); btn(r, '换个起点', () => { lp.stop(); mode = null; mu = mu > 0 ? -4 : 3.6; sg = 1; sl.set(sg); up(); });
      const up = () => { const [a, b] = kl(mu, sg); N({ a: num(a, 2), b: num(b, 2) }); v.draw(); s.say(mode === 'f' ? '按“老师会写的，学生得会”往下走：山头挪到中间，越摊越宽。两座山都盖住了，可最高处正好在谷里，老师几乎从不那样写。' : mode === 'r' ? '按“学生写的，老师得认”往下走：只占住近的一座山，把它学像。另一座完全放弃。' : '两个数都是距离，越小越好。试着手动把它们各自调到最小，再按按钮对答案。红影是学生会写、老师不认的部分。'); }; up(); s.onshow = () => { if (!mode) go('f'); };
    },
    drift(el) {
      const { stage, view, S, slider, seg, nums, player, num, clamp, range } = LLM, n = 40, T = 100, s = stage(el, { wide: true, title: '四十份答案，各写一百个字', hint: '示意：中间的航道是老师会走的路。每走一格，都有一点机会写错、偏出航道。绿色还在路上，红色已经走偏。' }); let e = .008, on = 0, t = 0, W = [];
      const sim = () => { const R = NN.rng(8); W = range(n, i => { let y = 0; const base = (i - (n - 1) / 2) / n, o = [[0, base * .5]]; for (let k = 1; k <= T; k++) { if (y === 0) { if (R() < e) y = (R() < .5 ? -1 : 1) * .35; } else if (on && R() < .22) y = 0; else y = clamp(y + (y > 0 ? 1 : -1) * R() * .09 * (on ? 1 : 1) + (R() - .5) * .1, -2.4, 2.4) || .05; o.push([y ? 1 : 0, y + base * .5]); } return o; }); };
      const v = view(s, { h: w => w < 640 ? 420 : 430, label: '走偏的过程', draw(w, h) { const H = h * .56, y0 = H / 2, u = H / 2 / 2.7, k = clamp(t * T / 4, 0, T), X = q => 8 + q / T * (w - 16), c1 = h - 24, c0 = H + 34, Y = p => c1 - p * (c1 - c0); let o = S.r(0, y0 - u * .42, w, u * .84, 'f-qing', 'opacity=".2" rx="6"') + S.t(10, 14, '老师没走过的地方', 'sm f-ink2') + ''; const K = Math.floor(k); const tag = S.t(w - 16, y0 + u * .42 - 5, '老师的航道', 'end sm b f-qing halo'); W.forEach(b => { let d = '', bad = b[K][0]; for (let j = 0; j <= K; j++) d += (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + (y0 - b[j][1] * u).toFixed(1); o += S.p(d, `f-none ${bad ? 's-zhu' : 's-lv'}`, 1.4, 'opacity=".5"') + S.c(X(K), y0 - b[K][1] * u, 4.5, bad ? 'f-zhu' : 'f-lv'); }); o += tag; const F = range(T + 1, j => W.filter(b => b[j][0]).length / n), r = .22, th = j => on ? e / (e + r) * (1 - (1 - e - r) ** j) : 1 - (1 - e) ** j; o += S.l(8, c1, w - 8, c1, 's-ink', 1.5) + S.l(8, c0, w - 8, c0, 's-rule', 1) + S.t(w - 8, c0 - 6, '100%', 'end sm f-ink2') + S.t(8, c0 - 8, '走偏的比例', 'sm b') + S.t(w - 8, c1 + 17, '写到第 100 个字', 'end sm f-ink2'); o += F.slice(0, K + 1).map((f, j) => S.r(X(j) - (w - 16) / T / 2, Y(f), (w - 16) / T, c1 - Y(f), 'f-zhu', 'opacity=".45"')).join('') + S.p(S.path(range(T + 1, j => [X(j), Y(th(j))])), 's-ink f-none', 2, 'stroke-dasharray="6 4"'); return o; } });
      const N = nums(s, [['k', '写到第几个字'], ['b', '此刻走偏的', 'er'], ['s', '平均一份错几个字', 'er'], ['d', '篇幅加倍，错的变成']]); slider(s, { label: '每个字出错的机会 ε', min: .002, max: .08, step: .002, value: e, k: 'zhu', fmt: x => num(x * 100, 1) + '%', on: x => { e = x; sim(); up(); } }); seg(s, { label: '怎么学的', opts: [[0, '只看老师写的'], [1, '自己写，老师改']], value: 0, on: x => { on = x; sim(); pl.go(0); if (LLM.calm) pl.go(4); else pl.run(); } }); sim();
      const tot = L => { let a = 0; for (let j = 1; j <= L; j++) a += on ? e / (e + .22) * (1 - (1 - e - .22) ** j) : 1 - (1 - e) ** j; return a; }, up = () => { const K = Math.floor(clamp(t * T / 4, 0, T)); N({ k: K, b: W.filter(b => b[K][0]).length + ' 份', s: num(W.reduce((a, b) => a + b.slice(0, K + 1).filter(q => q[0]).length, 0) / n, 1), d: num(tot(T) / tot(T / 2), 1) + ' 倍' }); v.draw(); };
      const pl = player(s, { n: 4, sec: 1.3, hold: .05, auto: false, on: x => { t = x; up(); }, cap: i => i < 4 ? '' : on ? '走偏了，下一两步就有人把它拉回来。走偏的比例升到一个水平就不再涨。' : '一旦走偏，后面全是没见过的处境，很难回来。走偏的比例一路上升，虚线是公式。' }); s.onshow = () => { if (LLM.calm) pl.go(4); else pl.run(); };
    }
  },
  code: { kl: `import numpy as np

x = np.linspace(-6, 6, 601); dx = x[1] - x[0]
def bell(m, s): return np.exp(-(x - m) ** 2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi)) + 1e-30

q = .6 * bell(-2.1, .62) + .4 * bell(2.1, .62)        # 老师：两座山头

def forward(p): return np.sum(q * np.log(q / p)) * dx  # 老师会写的，学生得会
def reverse(p): return np.sum(p * np.log(p / q)) * dx  # 学生写的，老师得认

grid = [(m, s) for m in np.arange(-4, 4.01, .1) for s in np.arange(.3, 3.2, .05)]
for name, dist in (("老师会写的，学生得会", forward), ("学生写的，老师得认", reverse)):
    m, s = min(grid, key=lambda g: dist(bell(*g)))    # 把每一种山头都试一遍，挑最近的
    p = bell(m, s)
    print(f"{name}：站在 {m:+.1f}，宽 {s:.2f}，山顶处老师的概率密度 {q[np.argmax(p)]:.3f}")

# 走偏以后回不来：错误随篇幅的平方增长
for T in (50, 100, 200):
    print(f"写 {T} 个字，每个字出错 0.2%，平均错 {sum(1 - .998 ** t for t in range(1, T + 1)):.1f} 个")` }
});
