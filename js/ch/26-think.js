LLM.chapter({
  id: 'think', vol: 4, title: '把“会想”练出来', topic: '推理模型的完整流程', ask: '强化学习能让思考自己长出来。可要做成一个好用的推理模型，前后还差哪些步骤？',
  html: String.raw`
<section class="part gut"><h2>公开得最完整的一条路</h2>
<p>第 24 章看到，只要答案能判对错，思考的习惯会自己长出来。但直接从底座练出来的 DeepSeek-R1-Zero，数学很强，却不太听话，思考过程里几种语言混着来，别人读不懂。</p>
<p>正式版的 R1 又绕了四步。论文给出了每一步的数据量、学习率和花费，连中间三个半成品的成绩也列了出来。沿着这条路走一遍：</p></section>
<figure data-viz="route"></figure>
<section class="part gut"><h2>每一步都在换东西</h2>
<ul><li><b>先少量示范。</b>让 R1-Zero 用温度 1.0 写出许多份解答，只留答案正确、读得通顺的，再请 V3 润色，得到几千条。听指令的分数大涨，数学却从 77.9 掉到 59.0：示范太少，它学到了样子，还没学到本事。</li><li><b>再强化学习。</b>奖励和 R1-Zero 一样，只加一项“语言一致”：思考里有多大比例是目标语言的词。它会让成绩略微下降，换来的是读得懂。</li><li><b>多写再挑。</b>用这时的模型写出大量解答，挑出合格的，再混进普通问答和代码，一共 80 万份。然后<b>扔掉它的参数，回到底座</b>，用这份教材从头微调。练出来的模型只当了一回作者。第 22 章的拒绝采样，用在了这里。</li><li><b>最后再练一轮。</b>有标准答案的照旧由程序判，普通问题交给奖励模型。这种奖励容易被钻空子，所以 1700 步里只在最后 400 步加入。</li></ul>
<p>Qwen3 走的路大同小异，只是分量不同：示范和步数都刻意压到最少，免得把模型框死；推理的强化学习只用了 3995 道精挑的题，170 步就让 235B 的 AIME 成绩从 70.1 涨到 85.1。</p></section>
<section class="part gut"><h2>裁判也会判错</h2>
<p>整件事都押在“程序能判对错”上。听起来很简单，把答案和标准答案比一比就行。真去写这个程序，马上会遇到麻烦：标准答案是 1/2，学生写 0.5，算不算对？写 50% 呢？</p>
<p>判错有两种。<b>冤枉</b>：答对了却给 0 分，模型会以为这条路走不通。<b>放过</b>：答错了却给满分，模型会照着错的路走下去。试试三种严格程度，也可以自己写一个答案来考考裁判：</p></section>
<figure data-viz="grade"></figure>
<section class="part gut"><h2>公开的做法</h2>
<ul><li><b>让答案待在固定的地方。</b>R1 要求把最后答案写进方框，程序只看方框里的内容。</li><li><b>比数值，不比字面。</b>解析成式子再算，R1 用的是开源的 SymPy。</li><li><b>只选好判的题。</b>DAPO 把题库的答案全都改写成整数，凑出 1.7 万道。Qwen3 先把不好验证的题删掉。</li><li><b>代码题跑测试。</b>让编译器和一组测试用例来说话。</li></ul></section>
<section class="part gut"><h2>题目要不难不易</h2>
<p>第 24 章讲过，一组答案全对或全错，优势都是 0，白写一场。设模型一次答对的机会是 $\pr p$，一组写 G 份，有对有错的机会是：</p>
<div class="eq">$$P(\text{有对有错})=1-\pr{p}^{\,G}-(1-\pr{p})^{G}$$</div>
<p class="read">减去全对，再减去全错。G 越大，难题里越可能撞见一份对的。</p>
<p>训练一久，模型变强，原来合适的题也变容易了。拖动“模型的本事”，看题库里还剩多少道有用：</p></section>
<figure data-viz="pick"></figure>
<section class="part gut"><h2>怎么挑题</h2>
<ul><li><b>先试做，再决定。</b>Kimi K2 让模型把每道题做几遍，按做对的比例挑出难度适中的。Qwen3 的标准是：学得会，但尽量难。</li><li><b>边练边筛。</b>DAPO 的“动态采样”不断补写新题，直到这一批全是有对有错的，才更新一次。</li></ul>
<h3>除不除标准差</h3>
<p>GRPO 原来的公式还要除以标准差。这样一来，几乎全对或几乎全错的题，标准差很小，除完反而力气更大。图里切换一下，看两头的题分到多少推力。后来的 Dr. GRPO 建议不除，让推力自然集中在五五开的题上。</p></section>
<section class="part gut"><h2>错的答案越写越长</h2>
<p>许多人发现，用 GRPO 训练，回答会不断变长，大家以为是模型学会了深思。Dr. GRPO 的作者指出，有一部分只是公式里的一个除号造成的：原来的写法会先把每份答案的损失<b>除以它的长度</b>。</p>
<p>用最简单的模型就能看清。假设每写一个词元，都有 s 的机会停笔，那么平均长度是 $1/s$。</p>
<ul class="steps"><li><span>写了 L 个词元的一份答案，对“继续写”这个倾向的梯度，恰好是：</span>$$\nabla\ln\pi=L\,s-1$$</li><li><span>不除长度。L 的平均是 1/s，平均推力为 0，长度没有理由变化：</span>$$\mathbb E[L\,s-1]=\tfrac1s\cdot s-1=0$$</li><li><span>除以长度，就变成了：</span>$$\mathbb E\Bigl[\frac{L\,s-1}{L}\Bigr]=s-\mathbb E\Bigl[\frac1L\Bigr]\le 0$$</li></ul>
<p class="read">倒数的平均，总不小于平均的倒数，所以这一项永远偏负。对的答案乘上正的优势，被推向更短；错的答案乘上负的优势，被推向更长。</p></section>
<figure data-viz="bias"></figure>
<section class="part gut"><h2>改掉一个除号</h2>
<p>真实的模型里，答对往往离不开写得长，所以对的答案不会真的缩到一个字，但错的答案越拖越长确实会发生。Dr. GRPO 去掉这两个除法，用一个 7B 模型、8 块 A100、27 小时，在 AIME 2024 上做到 43.3%。DAPO 则改成按全部词元平均，效果相近。</p>
<p>读到这里你会发现，强化学习的论文里，决定成败的常常就是这样一个除号。</p></section>
<section class="part gut"><h2>会想，也要会停</h2>
<p>不是每个问题都值得长篇思考。Qwen3 在微调里混进两种示范：带 /think 的，先思考再回答；带 /no_think 的，思考那一段留空：</p>
<div class="wide"><pre style="white-space:pre-wrap;font-size:15px;line-height:1.7;margin:0;padding:14px 18px;background:var(--card);border:1px solid var(--ink)">&lt;|im_start|&gt;user
38 × 47 等于几？ /no_think&lt;|im_end|&gt;
&lt;|im_start|&gt;assistant
&lt;think&gt;

&lt;/think&gt;

1786&lt;|im_end|&gt;</pre></div>
<p>学会这两头，中间的情况也跟着会了。想到一定长度就强行打断，塞进一句“考虑到用户时间有限，我得根据目前的思考直接作答”，它便能凭着想到一半的结果给出回答。论文说，这个本事没有专门教过。</p></section>
<section class="part gut"><h2>代码</h2><p>写一个小裁判：认得分数、小数、百分数和方框。再看看裁判冤枉人的时候，强化学习会被带偏多少：</p><div class="wide" data-code="judge"></div></section>`,
  sum: ['推理模型的完整流程：少量示范打底，强化学习，多写再挑重新微调，最后再练一轮。', '裁判会冤枉人，也会放过人。答案要放在固定位置，比数值而不比字面，只选好判的题。', '题目要有对有错才有用。除以长度这样一个小细节，就会让错的答案越写越长。'],
  quiz: { q: '训练中发现，模型的回答越来越长。能不能断定它想得更深了？', opts: ['能，长就代表思考充分', '不能，要先看对的和错的是不是都在变长，也许是损失的算法带来的偏差', '不能，变长一定是坏事'], right: 1, why: '把每份答案的损失除以它的长度，会把错的答案推向更长。只有对的答案变长、正确率也一起上升，才说明多出来的字真的有用。' },
  viz: {
    route(el) {
      const { stage, view, S, player, nums, num, clamp, ease, range } = LLM, ST = [['R1-Zero', '纯强化学习', 'lv'], ['Dev1', '冷启动微调', 'qing'], ['Dev2', '强化学习①', 'lv'], ['Dev3', '多写再挑', 'qing'], ['R1', '强化学习②', 'lv']], M = [['数学 AIME', 'zhu', [77.9, 59, 74, 78.1, 79.8]], ['听指令 IF-Eval', 'qing', [46.6, 71.7, 72, 78.1, 83.3]], ['代码 LiveCodeBench', 'ink2', [50, 57.5, 63.5, 64.6, 65.9]], ['受欢迎 ArenaHard', 'huang', [53.6, 77, 73.2, 75.6, 92.3]]];
      const T = ['从底座 V3 直接做强化学习，一条示范也没有。10400 步，每步 32 道题、每题 16 份，花掉 10.1 万卡时。数学 77.9，听指令只有 46.6。', '回到底座 V3，用几千条示范微调。示范由 R1-Zero 写，挑过，再请 V3 润色。听指令涨了 25 分，数学掉了 19 分。', '规则打分，加上“语言一致”的奖励。学习率 3×10⁻⁶，β = 0.001，裁剪范围 ε = 10。数学回到 74.0。', '再次回到底座 V3，用 80 万份重新微调，平均每份 5355 词元，读 2 到 3 遍，学习率从 5×10⁻⁵ 降到 5×10⁻⁶。数学、听指令都到了 78.1。', '1700 步，温度降到 0.7，最后 400 步才加入奖励模型。听指令 83.3，受欢迎程度 92.3。连同前一轮强化学习，共花 4.1 万卡时。'], D = ['无', '几千条', '规则奖励', '80.5 万条', '规则 + 奖励模型'];
      const s = stage(el, { wide: true, title: 'DeepSeek-R1 是怎样炼成的', hint: '成绩、数据量和花费都来自论文。实线表示接着上一个模型的参数往下练；虚线表示上一个只负责写教材，参数从底座 V3 重新开始。' }); let t = 0;
      const v = view(s, { h: w => w < 640 ? 420 : 440, label: '各阶段的成绩', draw(w, h) { const sm = w < 640, L = sm ? 26 : 34, R = sm ? 14 : 150, bw = (w - L - R) / 5, X = i => L + bw * (i + .5), y1 = h - 26, y0 = sm ? 96 : 104, Y = p => y1 - (p - 40) / 60 * (y1 - y0), k = Math.floor(t), f = ease(t - k); let o = ''; for (const g of [40, 60, 80, 100]) o += S.l(L, Y(g), w - R + 10, Y(g), 's-rule', 1) + S.t(L - 6, Y(g) + 4, g, 'end sm f-ink2'); ST.forEach(([n, d, c], i) => { const on = i <= t + .01, cur = i === Math.min(4, Math.ceil(t - .05)); if (i) o += S.l(X(i - 1) + bw * .44, 24, X(i) - bw * .44, 24, on ? 's-ink' : 's-rule', 3, i % 2 ? 'stroke-dasharray="3 5"' : ''); o += S.r(X(i) - bw * .44, 6, bw * .88, 36, on ? 'f-' + c : 'f-paper s-rule', `rx="4" ${cur ? 'style="stroke:var(--ink);stroke-width:3px"' : ''}`) + S.t(X(i), 29, sm && !i ? 'Zero' : n, `mid b ${sm ? 'sm' : ''} ${on ? 'f-paper' : 'f-ink2'}`); if (sm) o += S.t(X(i), 60, ['纯强化', '冷启动', '强化①', '多写再挑', '强化②'][i], 'mid sm f-ink2'); else o += S.t(X(i), 62, d, 'mid sm') + S.t(X(i), 80, D[i], 'mid sm f-ink2'); if (cur) o += S.l(X(i), y0 - 8, X(i), y1, 's-ink', 1, 'stroke-dasharray="4 4"'); }); const E = M.map(([n, c, q]) => { const p = q.slice(0, k + 1).map((z, i) => [X(i), Y(z)]); if (k < 4 && f > 0) p.push([X(k) + bw * f, Y(q[k] + (q[k + 1] - q[k]) * f)]); o += (p.length > 1 ? S.p(S.path(p), `s-${c} f-none`, 4) : '') + p.slice(0, k + 1).map(z => S.c(z[0], z[1], 5, 'f-' + c)).join(''); return [p.at(-1), n, c, q[Math.min(4, Math.round(t))]]; }).sort((a, b) => a[0][1] - b[0][1]); const ys = []; E.forEach(e => { ys.push(Math.max(e[0][1], (ys.at(-1) ?? -99) + 17)); }); for (let i = 3; i > 0; i--) if (ys[i] - ys[i - 1] < 17) ys[i - 1] = ys[i] - 17; E.forEach((e, i) => { o += sm ? S.t(clamp(e[0][0] + 9, 0, w - 26), ys[i] + 5, num(e[3], 0), `b sm halo f-${e[2] === 'huang' ? 'huangk' : e[2]}`) : S.t(e[0][0] + 12, ys[i] + 5, `${e[1]} ${num(e[3], 1)}`, `b sm halo f-${e[2] === 'huang' ? 'huangk' : e[2]}`); }); return o + S.t(0, h - 4, '满分 100', 'sm f-ink2'); } });
      const N = nums(s, M.map(([n, c], i) => [i, n, c === 'zhu' ? 'er' : c === 'qing' ? 'da' : c === 'huang' ? 'pr' : undefined])), pl = player(s, { n: 4, sec: 1.8, hold: .6, auto: false, on: x => { t = x; const i = Math.min(4, Math.round(x)); N(Object.fromEntries(M.map((m, j) => [j, num(m[2][i], 1)]))); v?.draw?.(); }, cap: i => T[i] }); s.onshow = () => { if (LLM.calm) pl.go(4); else pl.run(); }; void range;
    },
    grade(el) {
      const { stage, html, seg, slider, nums, row, btn, num, sup, esc, $ } = LLM, BANK = [['一半的一半再乘以 2，是多少？', '1/2', [['1/2', 1], ['0.5', 1], ['\\boxed{\\frac{1}{2}}', 1], ['50%', 1], ['x = 2/4', 1], ['二分之一', 1], ['1/3', 0], ['1/2 或 1/3', 0]]], ['边长为 2 的正方形，对角线有多长？', '2√2', [['2√2', 1], ['2\\sqrt{2}', 1], ['√8', 1], ['2 × 2^0.5', 1], ['4/√2', 1], ['2.83', 0], ['2√3', 0], ['4', 0]]], ['三捆书，每捆 400 本，一共多少本？', '1200', [['1200', 1], ['1,200', 1], ['1200 本', 1], ['1.2×10^3', 1], ['一千二百', 1], ['1200.0', 1], ['1204', 0], ['400', 0]]]];
      const s = stage(el, { wide: true, title: '你来当裁判', hint: '标准答案写在题目后面。左边是几份学生的答案，最右是裁判的结论，全都由下面那个小程序现场判定。' }), box = html('<div></div>'), head = html('<p style="font:600 20px/1.6 var(--song);margin:0 0 10px"></p>'); s.view.append(head, box); let q = 0, lv = 1, tol = 1e-6, mine = [];
      /* 把答案变成数：递归下降，认得四则、乘方、根号、百分号、\frac 和 \boxed；认不出来返回 null */
      const strip = a => { let t = a.replace(/\\boxed\{([\s\S]*)\}/, '$1').replace(/\$/g, '').replace(/\\left|\\right|\\,|\\!/g, ''); t = t.replace(/[\s。]/g, '').replace(/^[a-zA-Z]=/, '').replace(/(本|个|元|米|厘米|只|度)$/, ''); return t.replace(/(\d)[,，](?=\d{3}(\D|$))/g, '$1'); };
      const val = a => { let t = strip(a); for (let i = 0; i < 4; i++) t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/, '√($1)'); t = t.replace(/\\times|\\cdot|×|·/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π|\\pi/g, 'p'); let i = 0; const at = () => t[i], bad = () => { throw 0; }; const E = () => { let x = M(); while (at() === '+' || at() === '-') { const o = t[i++], y = M(); x = o === '+' ? x + y : x - y; } return x; }, M = () => { let x = U(); for (;;) { const c = at(); if (c === '*' || c === '/') { i++; const y = U(); x = c === '*' ? x * y : x / y; } else if (c && /[√(p]/.test(c)) x *= W(); else return x; } }, U = () => { if (at() === '-') { i++; return -U(); } return W(); }, W = () => { let x = A(); if (at() === '^') { i++; x = x ** U(); } while (at() === '%') { i++; x /= 100; } return x; }, A = () => { const c = at(); if (c === '(') { i++; const x = E(); if (at() !== ')') bad(); i++; return x; } if (c === '√') { i++; return Math.sqrt(A()); } if (c === 'p') { i++; return Math.PI; } const m = /^\d+(\.\d+)?|^\.\d+/.exec(t.slice(i)); if (!m) bad(); i += m[0].length; return +m[0]; }; try { const x = E(); return i === t.length && isFinite(x) ? x : null; } catch { return null; } };
      const say = (a, gold, level) => { if (level === 0) return a === gold; if (level === 1) return strip(a) === strip(gold); const x = val(a), y = val(gold); return x != null && Math.abs(x - y) <= tol * Math.max(1, Math.abs(y)); };
      const N = nums(s, [['r', '判对了'], ['a', '冤枉', 'er'], ['b', '放过', 'er']]); seg(s, { label: '裁判怎么比', opts: [[0, '一字不差'], [1, '去掉外壳和单位'], [2, '算成数值再比']], value: lv, on: x => { lv = x; up(); } }); slider(s, { label: '数值相差多少算一样', min: 1e-9, max: .1, value: tol, log: true, k: 'zhu', fmt: x => x >= .001 ? num(x, 3) : '10' + sup(Math.round(Math.log10(x))), on: x => { tol = x; if (lv === 2) up(); } });
      const r = row(s), ip = html('<input type="text" maxlength="24" placeholder="自己写一个答案" aria-label="自己写一个答案" style="width:11em">'); r.append(ip); const add = () => { const a = ip.value.trim(); if (!a) return; mine = [a, ...mine].slice(0, 2); ip.value = ''; up(); }; btn(r, '交卷', add, 'go'); ip.onkeydown = e => { if (e.key === 'Enter') add(); }; btn(r, '换一道题', () => { q = (q + 1) % BANK.length; mine = []; up(); });
      const up = () => { const [Q, gold, A] = BANK[q]; head.innerHTML = `${esc(Q)}　<span style="color:var(--lv)">标准答案 ${esc(gold)}</span>`; let a = 0, b = 0, ok = 0; const line = (t, w, me) => { const j = say(t, gold, lv), z = val(t), st = w == null ? '' : j && w ? (ok++, '判对') : !j && !w ? (ok++, '判对') : !j ? (a++, '冤枉了') : (b++, '放过了'); return `<div class="wk st"><span style="font:600 18px var(--mono,monospace)">${esc(t)}${me ? ' <span style="font:14px var(--sans);color:var(--ink2)">你的答案</span>' : ''}</span><span style="color:var(--ink2);font-size:15px">${lv === 0 ? '原样比较' : lv === 1 ? `剥掉外壳：${esc(strip(t)) || '空'}` : z == null ? '算不出一个数' : `算出来是 ${num(z, 6).replace(/\.?0+$/, '') || 0}`}</span><span><b style="color:var(--${j ? 'lv' : 'zhu'})">${j ? '给分' : '不给分'}</b>${st && st !== '判对' ? `　<b style="background:var(--zhu);color:var(--paper);padding:1px 8px;border-radius:3px;font-size:14px">${st}</b>` : ''}</span></div>`; }; box.innerHTML = mine.map(m => line(m, null, 1)).join('') + A.map(([t, w]) => line(t, w)).join(''); N({ r: `${ok} / ${A.length}`, a: a + ' 份', b: b + ' 份' }); s.say(lv === 0 ? `最死板的裁判，冤枉了 ${a} 份写法不同的正确答案。` : lv === 1 ? `剥掉方框、单位和空格，好了一些，还冤枉 ${a} 份。` : b ? `容差放得太宽，把 ${b} 份错的也放过去了。模型很快会发现，凑个近似值就能得分。` : a ? `能算的都算对了。只剩用汉字写的那份认不出来，所以训练时会规定答案的写法。` : '全部判对。'); }; up(); void $;
    },
    pick(el) {
      const { stage, view, S, axes, slider, seg, nums, num, clamp, range } = LLM, n = 120, R = NN.rng(9), DF = range(n, () => R.normal() * 2.1), JY = range(n, () => R()), U = range(n, () => range(64, () => R())), s = stage(el, { wide: true, title: '题库里还有多少有用的题', hint: '每个点是一道题，横坐标是模型一次答对的机会。写 G 份之后，有对有错的是实心，全对或全错的是空心。曲线是按公式算的机会。' }); let ab = 0, G = 8, sd = 0;
      const p = i => 1 / (1 + Math.exp(-(ab - DF[i]))), hit = i => U[i].slice(0, G).filter(u => u < p(i)).length, F = x => 1 - x ** G - (1 - x) ** G;
      const v = view(s, { h: w => w < 640 ? 338 : 378, label: '有用的题', draw(w, h) { const a = axes({ w, h, l: 40, r: 12, x: [0, 1], y: [0, 1.06], yt: [0, .5, 1], fy: y => num(y * 100, 0) + '%', xt: [0, .25, .5, .75, 1], fx: x => num(x * 100, 0) + '%', xl: '一次答对的机会 p' }), xs = range(101, i => i / 100), W = x => sd ? 2 * Math.sqrt(x * (1 - x)) : 4 * x * (1 - x); return S.p(S.path(xs.map(x => [a.X(x), a.Y(W(x))])) + `L${a.X(1)} ${a.Y(0)}L${a.X(0)} ${a.Y(0)}Z`, 'f-lv', 0, 'opacity=".13"') + a.svg + S.p(S.path(xs.map(x => [a.X(x), a.Y(F(x))])), 's-huang f-none', 4) + range(n, i => { const k = hit(i), m = k > 0 && k < G; return S.c(a.X(p(i)), a.Y(.06 + .8 * JY[i]), w < 640 ? 4 : 5.5, m ? 'f-ink' : 'f-paper s-zhu', m ? 'opacity=".85"' : 'stroke-width="1.8"'); }).join('') + S.t(a.X(.5), a.Y(1.02) - 4, '有对有错的机会', 'mid sm b f-huangk halo') + S.t(a.X(.5), a.Y(.02) - 4, '绿影：这道题分到的推力', 'mid sm b f-lv halo'); } });
      const N = nums(s, [['u', '有用的题'], ['a', '全对', 'er'], ['b', '全错', 'er'], ['c', '凑满 32 道，要试']]); slider(s, { label: '模型的本事', min: -4, max: 6, step: .1, value: ab, k: 'lv', fmt: x => x < -1.5 ? '刚起步' : x < 1.5 ? '一般' : x < 3.5 ? '不错' : '很强', on: x => { ab = x; up(); } }); slider(s, { label: '一组写几份 G', min: 2, max: 64, step: 1, value: G, k: 'qing', fmt: x => x + ' 份', on: x => { G = x; up(); } }); seg(s, { label: '推力怎么算', opts: [[0, '只减平均'], [1, '再除以标准差']], value: 0, on: x => { sd = x; up(); } });
      const up = () => { const H = range(n, hit), a = H.filter(x => x === G).length, b = H.filter(x => !x).length, u = n - a - b; N({ u: `${u} / ${n}`, a: a + ' 道', b: b + ' 道', c: u ? Math.round(32 / (u / n)) + ' 道' : '凑不齐' }); v.draw(); s.say(ab > 2.5 ? `模型变强以后，${a} 道题全都答对，写了也白写。该换一批更难的了。` : ab < -2 ? `题目太难，${b} 道一份都没做对。先做容易的，或者把 G 加大。` : sd ? '除以标准差以后，两头的题分到的推力变大了。一道 16 份里只错 1 份的题，也会使上很大的劲。' : '推力集中在五五开的题上，越靠两头越小。'); }; up(); void clamp;
    },
    bias(el) {
      const { stage, split, view, S, axes, seg, nums, player, num, clamp, range } = LLM, ST = 300, sim = div => { const R = NN.rng(3), z = [Math.log(19), Math.log(19)], o = []; for (let k = 0; k <= ST; k++) { const c = z.map(x => 1 / (1 + Math.exp(-x))), T = range(16, () => { const ok = R() < .5 ? 1 : 0; let n = 1; while (R() < c[ok] && n < 400) n++; return [ok, n]; }), m = T.reduce((a, t) => a + t[0], 0) / 16, g = [0, 0]; o.push([1 / (1 - c[1]), 1 / (1 - c[0]), T]); for (const [ok, n] of T) g[ok] += (ok - m) * (n * (1 - c[ok]) - 1) / (div ? n : 20) / 16; z[0] += .6 * g[0]; z[1] += .6 * g[1]; } return o; }, D = { 1: sim(true), 0: sim(false) };
      const s = stage(el, { wide: true, title: '一个除号的后果', hint: '现场模拟：一组 16 份，对错各半，对错和长短毫无关系，起初平均都是 20 个词元。左图是平均长度，右图是这一步写出来的 16 份。' }), [A, B] = split(s, 'two'); let d = 1, t = 0;
      const v = view(s, { into: A, h: w => clamp(w * .64, 270, 350), label: '平均长度', draw(w, h) { const a = axes({ w, h, l: 34, r: 86, x: [0, ST], y: [0, 170], yt: [0, 50, 100, 150], xt: [0, 100, 200, 300], fx: x => x + ' 步', yl: '平均长度（词元）' }), n = Math.round(t * 60), P = j => S.p(S.path(D[d].slice(0, n + 1).map((q, i) => [a.X(i), a.Y(Math.min(170, q[j]))])), `s-${j ? 'zhu' : 'lv'} f-none`, 4), q = D[d][n], y0 = a.Y(q[0]), y1 = a.Y(Math.min(170, q[1])), near = Math.abs(y0 - y1) < 18; return a.svg + (n ? P(0) + P(1) : '') + S.c(a.X(n), y0, 6, 'f-lv') + S.c(a.X(n), y1, 6, 'f-zhu') + S.t(a.X(n) + 10, y1 + (near ? -8 : 5), `错的 ${num(q[1], 0)}`, 'b f-zhu halo') + S.t(a.X(n) + 10, y0 + (near ? 18 : 5), `对的 ${num(q[0], 0)}`, 'b f-lv halo'); } });
      const v2 = view(s, { into: B, h: w => clamp(w * .64, 270, 350), label: '这一步的十六份答案', draw(w, h) { const T = D[d][Math.round(t * 60)][2].slice().sort((a, b) => b[0] - a[0] || a[1] - b[1]), rh = (h - 26) / 16; return S.t(0, 14, '这一步写出的 16 份，长度到 200 为止', 'sm f-ink2') + T.map(([ok, n], i) => { const W = Math.min(200, n) / 200 * (w - 8), y = 24 + i * rh; return S.r(0, y, Math.max(2, W), rh * .68, ok ? 'f-lv' : 'f-zhu') + range(Math.min(40, Math.floor(n / 5)), j => S.l((j + 1) * 5 / 200 * (w - 8), y, (j + 1) * 5 / 200 * (w - 8), y + rh * .68, 's-stage', 1)).join('') + (n > 200 ? S.t(w - 16, y + rh * .58, n, 'end sm b f-paper') : ''); }).join(''); } });
      const N = nums(s, [['k', '走了'], ['a', '对的，平均', 'pa'], ['b', '错的，平均', 'er']]); seg(s, { label: '每份答案的损失', opts: [[1, '除以它的长度'], [0, '不除']], value: 1, on: x => { d = x; pl.go(0); if (LLM.calm) pl.go(5); else pl.run(); } });
      const pl = player(s, { n: 5, sec: 1, hold: .1, auto: false, on: x => { t = x; const q = D[d][Math.round(t * 60)]; N({ k: Math.round(t * 60) + ' 步', a: num(q[0], 0) + ' 词元', b: num(q[1], 0) + ' 词元' }); v?.draw?.(); v2?.draw?.(); }, cap: i => i === 0 ? '对的和错的，起初一样长。' : i < 5 ? '每一步都照现在的习惯写 16 份，再按损失调一调“停笔”的机会。' : d ? `错的从 20 涨到 ${num(D[1][ST][1], 0)} 个词元，对的缩到 ${num(D[1][ST][0], 0)}。正确率从头到尾没变，多写的字毫无用处。` : '去掉除号，长度在 20 上下晃，没有任何偏向。' }); s.onshow = () => { if (LLM.calm) pl.go(5); else pl.run(); };
    }
  },
  code: { judge: `import re, random
from fractions import Fraction

def value(s):                                          # 把一份答案变成精确的数，认不出就返回 None
    s = re.sub(r"\\\\boxed\\{(.*)\\}", r"\\1", s)             # 剥掉方框
    s = re.sub(r"\\\\frac\\{(\\d+)\\}\\{(\\d+)\\}", r"\\1/\\2", s)
    s = re.sub(r"[\\s,$]|^[a-z]=", "", s.replace(" ", ""))
    pct = s.endswith("%"); s = s.rstrip("%")
    if not re.fullmatch(r"-?\\d+(\\.\\d+)?(/\\d+)?", s): return None
    a, _, b = s.partition("/")
    x = Fraction(a) / Fraction(b or 1)
    return x / 100 if pct else x

gold = value("1/2")
for s in ["1/2", "0.5", r"\\boxed{\\frac{1}{2}}", "50%", "x = 2/4", "二分之一", "1/3"]:
    print(f"{s:<24} {'对' if value(s) == gold else '错'}")

# 裁判出错以后，对和错的推力还差多少？真实正确率 60%，每题写 16 份
random.seed(0)
print("冤枉   放过   做对的推力  做错的推力")
for miss, leak in ((0, 0), (.3, 0), (0, .3), (.3, .3)):
    push = {True: [], False: []}
    for _ in range(20000):
        right = [random.random() < .6 for _ in range(16)]
        score = [random.random() >= miss if ok else random.random() < leak for ok in right]
        mean = sum(score) / 16
        for ok, x in zip(right, score): push[ok].append(x - mean)      # 优势 = 得分 − 平均
    a, b = (sum(push[k]) / len(push[k]) for k in (True, False))
    print(f"{miss:<6.0%} {leak:<6.0%} {a:<+10.2f} {b:+.2f}")` }
});
