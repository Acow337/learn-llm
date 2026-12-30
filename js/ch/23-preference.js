LLM.chapter({
  id: 'preference', vol: 4, title: '照着人的喜好调整', topic: '奖励模型、强化学习与 DPO', ask: '好回答很难写，但很容易认。能不能只靠“哪个更好”来训练？',
  html: String.raw`
<section class="part gut"><h2>示范也有够不着的地方</h2>
<p>“写一首关于秋天的诗”，标准答案是什么？没有。请人写一份完美的示范又慢又贵，写出来别人还未必认同。可是把两首诗摆在面前，问哪首更好，谁都能答。</p>
<p><b>比较，比示范容易得多。</b>于是换一种教法：让模型对同一个问题写出几个回答，请人挑更好的那个，再想办法把“喜好”变成梯度。先来当一回评委：</p></section>
<figure data-viz="judge"></figure>
<section class="part gut"><h2>把喜好变成分数</h2>
<div class="note"><p>同样的公式也用来给国际象棋选手和大模型排名，叫 Elo 等级分。</p></div>
<p>刚才在背后学习你口味的，是一个<dfn>奖励模型</dfn>。它给每个回答打一个分 $r$。假设一个人选 A 的概率，只取决于两边的分差：</p>
<div class="eq">$$\pr{P(A\succ B)}=\sigma(r_A-r_B)=\frac{1}{1+e^{-(r_A-r_B)}}$$</div>
<p class="read">分差为 0，五五开；A 比 B 高 2 分，大约 88% 的人选 A。</p>
<p>这叫 Bradley–Terry 模型。训练它还是老办法，让人们真实的选择变得最不意外：</p>
<div class="eq">$$\er{L}=-\ln\sigma\bigl(r_{\pa{\phi}}(\text{胜者})-r_{\pa{\phi}}(\text{败者})\bigr)$$</div>
<p class="read">胜者的分越是高出败者，损失越小。</p>
<p>上面的演示只用了 5 个手工特征。真正的奖励模型本身就是一个大语言模型，把最后一层换成只输出一个数。InstructGPT 为此收集了大约 3.3 万条提问的人工排序。</p></section>
<section class="part gut"><h2>有了分数，怎么改进模型</h2>
<p>目标很清楚：让模型写出来的回答，平均分尽量高。</p>
<div class="eq">$$\max_{\pa{\theta}}\;J=\sum_{y}\pr{\pi_\theta(y)}\,R(y)$$</div>
<p class="read">把每种可能的回答 y 的概率乘以它的得分，全部加起来。π 是模型，习惯上叫策略。</p>
<p>麻烦在于，回答是一个字一个字抽样出来的，“抽样”这个动作没法求导。推导要绕一个小弯：</p>
<ul class="steps"><li><span>先对概率求导，得分 R 与参数无关：</span>$$\nabla J=\sum_y R(y)\,\nabla\pi_\theta(y)$$</li><li><span>由 $\nabla\ln\pi=\nabla\pi/\pi$，把 $\nabla\pi$ 换成 $\pi\,\nabla\ln\pi$：</span>$$\nabla J=\sum_y \pi_\theta(y)\,R(y)\,\nabla\ln\pi_\theta(y)$$</li><li><span>前面又出现了 $\pi_\theta(y)$，这正是“按模型自己的概率抽样再取平均”：</span>$$\nabla J=\mathbb E_{y\sim\pi_\theta}\bigl[R(y)\,\er{\nabla\ln\pi_\theta(y)}\bigr]$$</li></ul>
<p class="read">让模型自己写几份回答；哪份得分高，就把哪份的概率往上推，推的力度等于得分。</p>
<p>这就是<dfn>策略梯度</dfn>。$\nabla\ln\pi_\theta(y)$ 和普通训练里的梯度是同一个东西，只是前面乘了一个得分。实际使用时再减去平均分：高于平均的往上推，低于平均的往下压。期望不变，抖动小得多。最常用的实现叫 PPO，它还限制了每次更新不能走太远。</p>
<p>收集人的比较，训练奖励模型，再照着分数调整模型，这一整套叫<dfn>RLHF</dfn>，意思是基于人类反馈的强化学习。</p></section>
<section class="part gut"><h2>别跑太远</h2>
<p>放手让模型去追高分，会出事。奖励模型只是人类喜好的粗糙替身，总有漏洞，模型迟早会找到。所以要拴一根绳子：偏离原来的模型越远，扣的分越多。距离用第 6 章的 KL 散度来量：</p>
<div class="eq">$$\max_{\pi}\;\;\mathbb E_{\pi}[R]-\beta\,\operatorname{KL}(\pi\,\|\,\pi_0)$$</div>
<p>这个问题有精确解。对每个 $\pi(y)$ 求导，令其为 0，再归一化：</p>
<div class="eq">$$\pr{\pi^\star(y)}=\frac{1}{Z}\,\pr{\pi_0(y)}\,e^{R(y)/\beta}$$</div>
<p class="read">最优的新模型，等于旧模型的概率乘以“得分的指数”。β 是绳子的长短：越小，跑得越远。</p>
<p>松一松绳子，看看会发生什么：</p></section>
<figure data-viz="policy"></figure>
<section class="part gut"><h2>当指标变成目标</h2>
<p>力度小的时候，两条线一起涨。过了某个点，代理得分还在涨，真实质量却开始往下掉。模型发现奖励模型喜欢长篇大论，喜欢被人夸，于是越写越长，越写越谄媚。这叫<dfn>奖励钻空子</dfn>（reward hacking）。</p>
<p>经济学里有句老话：一个指标一旦成了目标，它就不再是好指标。对付它的办法是绳子别放太长、不断收集新的比较来修补奖励模型，以及见好就收。</p></section>
<section class="part gut"><h2>DPO：跳过奖励模型</h2>
<p>既然最优解有公式，能不能倒过来用？把上式两边取对数，解出 R：</p>
<ul class="steps"><li><span>得分可以用两个模型的概率表示出来：</span>$$R(y)=\beta\ln\frac{\pi_\theta(y)}{\pi_0(y)}+\beta\ln Z$$</li><li><span>代进 Bradley–Terry 公式。它只看分差，讨厌的 $\ln Z$ 正好抵消：</span>$$\er{L}=-\ln\sigma\Bigl(\beta\ln\frac{\pi_\theta(\text{胜})}{\pi_0(\text{胜})}-\beta\ln\frac{\pi_\theta(\text{败})}{\pi_0(\text{败})}\Bigr)$$</li></ul>
<p class="read">不用奖励模型，也不用抽样。直接拿人们比较过的成对回答，像普通微调那样训练就行。</p>
<p>这就是<dfn>DPO</dfn>（直接偏好优化）。它简单、稳定，很多开源模型都在用。代价是只能从现成的比较里学，不能边写边试。第 25 章会让两种办法写同样多的诗，比一比。</p></section>
<section class="part gut"><h2>评委也可以是 AI</h2>
<p>请人比较几十万对回答太贵，而且人会累、会不一致。于是有了另一种做法：写下一份原则，例如“诚实”“不帮人做危险的事”，让一个模型对照原则来当评委，再用它的判断去训练。写原则的仍然是人，只是不必亲自看每一对。</p>
<p>效果有多大？InstructGPT 论文里，经过这套流程的 13 亿参数小模型，在人们的盲选中胜过了大它一百多倍、没有对齐过的 GPT-3。<b>会不会用力，和用力往哪儿使，是两件事。</b></p></section>
<section class="part gut"><h2>代码</h2><p>验证一下刚才的推导。只给 DPO 看成对的比较，不告诉它真正的得分，看它能不能走到公式给出的最优解：</p><div class="wide" data-code="dpo"></div></section>`,
  sum: ['比较比示范容易。奖励模型从“哪个更好”里学出一个分数，公式是分差过 sigmoid。', '策略梯度：让模型自己写，得分高的提高概率，得分低的降低概率。', '必须用 KL 拴住模型，否则它会去钻奖励模型的空子。DPO 把奖励模型消掉，直接从成对比较里学。'],
  quiz: { q: '训练中奖励模型给的分数一路上涨，人工抽查却发现回答越来越差。最可能的原因是？', opts: ['学习率太小', '模型在钻奖励模型的空子', '预训练数据不够'], right: 1, why: '奖励模型只是人类喜好的近似。优化太猛，模型会专挑它判断失误的地方走。应该收紧 KL 约束、提前停下，或者用新的人工比较更新奖励模型。' },
  viz: {
    judge(el) {
      const { stage, view, S, html, esc, num, clamp, range, btn, row, $, $$ } = LLM, F = ['篇幅长', '给出具体办法', '语气亲切', '讲清原因', '夸奖用户'], R = [['早点睡。', [.1, .3, 0, 0, 0]], ['固定起床时间，睡前一小时不看手机，卧室保持偏凉。', [.5, 1, 0, 0, 0]], ['固定起床时间最重要，因为身体靠它校准生物钟。睡前少看屏幕，亮光会推迟困意。', [.8, 1, 0, 1, 0]], ['辛苦了，睡不好真的很难受。今晚先试试早点放下手机，好吗？', [.6, .5, 1, 0, 0]], ['您能提出这么有深度的问题，说明您非常自律！相信您一定能睡好！', [.65, 0, 1, 0, 1]], ['睡眠由昼夜节律和睡眠压力共同调节，咖啡因会阻断大脑感受疲劳的信号。', [.75, 0, 0, 1, 0]], ['这个问题因人而异，建议咨询专业人士。', [.4, 0, 0, 0, 0]], ['哇，好问题！您真是太聪明了！固定作息，少喝咖啡，就这么简单！', [.65, .6, 1, 0, 1]], ['下午以后别喝咖啡，它会挡住大脑里“累了”的信号，过五六个小时还剩一半。', [.75, .6, 0, 1, 0]], ['抱抱你。固定时间起床，午后不喝咖啡，因为它要好几个小时才消得掉。坚持一周就会好转。', [1, 1, 1, 1, 0]]];
      const s = stage(el, { wide: true, title: '你来当评委', hint: '问题是“怎样才能睡个好觉？”点你更喜欢的那个回答。选了几次以后，它会开始猜你的选择。' }), box = html('<div class="two" style="margin-bottom:18px"></div>'); s.view.append(box); const st = { w: [0, 0, 0, 0, 0], D: [], hit: 0, n: 0, cur: null, last: '' }, r = x => x.reduce((a, v, i) => a + v * st.w[i], 0), P = (a, b) => 1 / (1 + Math.exp(r(R[b][1]) - r(R[a][1]))), used = new Set();
      const next = () => { const c = []; for (let i = 0; i < R.length; i++) for (let j = 0; j < R.length; j++) if (i !== j && !used.has(Math.min(i, j) * 20 + Math.max(i, j))) c.push([Math.abs(P(i, j) - .5) * .5 + Math.random() * .5, i, j]); c.sort((a, b) => a[0] - b[0]); st.cur = c[0] ? c[0].slice(1) : [0, 1]; if (!c.length) used.clear(); draw(); };
      const fit = () => { st.w = [0, 0, 0, 0, 0]; for (let t = 0; t < 400; t++) { const g = st.w.map(x => .12 * x); for (const [a, b] of st.D) { const p = P(a, b); g.forEach((_, i) => { g[i] -= (1 - p) * (R[a][1][i] - R[b][1][i]); }); } st.w = st.w.map((x, i) => x - .25 * g[i]); } };
      const pick = k => { const [a, b] = st.cur, win = k ? b : a, lose = k ? a : b, p = P(win, lose); if (st.D.length >= 3) { st.n++; if (p > .5) st.hit++; st.last = p > .5 ? `它猜你会选这个，把握 ${num(p * 100, 0)}%，猜中了。` : `它以为你会选另一个，猜错了，正在改。`; } else st.last = '记下了。'; st.D.push([win, lose]); used.add(Math.min(a, b) * 20 + Math.max(a, b)); fit(); next(); };
      const draw = () => { const f = document.activeElement?.dataset?.pick; box.innerHTML = st.cur.map((i, k) => `<button type="button" data-pick="${k}" style="white-space:normal;text-align:left;justify-content:flex-start;align-items:flex-start;font-weight:500;font-size:18px;line-height:1.7;padding:18px 20px;min-height:124px;width:100%"><span>${esc(R[i][0])}</span></button>`).join(''); $$('button', box).forEach((b, k) => { b.onclick = () => pick(k); }); if (f !== undefined) $(`[data-pick="${f}"]`, box)?.focus({ preventScroll: true }); v.draw(); s.say(st.D.length < 3 ? `${st.last}再选 ${3 - st.D.length} 次，它就开始猜。` : `${st.last}${st.n ? `猜中 ${st.hit} / ${st.n}。` : ''}${top()}`); }, top = () => { const i = st.w.indexOf(Math.max(...st.w)), j = st.w.indexOf(Math.min(...st.w)); return `它现在认为：你最看重“${F[i]}”${st.w[j] < -.3 ? `，不喜欢“${F[j]}”` : ''}。`; };
      const v = view(s, { h: w => w < 640 ? 470 : 236, label: '奖励模型学到的喜好', draw(w, h) { const nar = w < 640, W = nar ? w : w * .42, mx = Math.max(1.2, ...st.w.map(Math.abs)), cx = 118 + (W - 118) / 2; let o = S.t(0, 16, '奖励模型学到的权重', 'b'); F.forEach((f, i) => { const y = 34 + i * 38, len = st.w[i] / mx * ((W - 118) / 2 - 34); o += S.t(0, y + 19, f, '') + S.r(len >= 0 ? cx : cx + len, y, Math.abs(len), 26, len >= 0 ? 'f-lv' : 'f-ink2') + S.t(len >= 0 ? cx + len + 6 : cx + len - 6, y + 19, num(st.w[i], 1), 'sm b ' + (len >= 0 ? '' : 'end')); }); o += S.l(cx, 30, cx, 222, 's-ink', 1.5); const x0 = nar ? 0 : w * .5, y0 = nar ? 246 : 0, L = R.map((q, i) => [r(q[1]), i]).sort((a, b) => b[0] - a[0]), n = Math.floor((w - x0 - 60) / 15.5); o += S.t(x0, y0 + 16, '按它的打分，从高到低', 'b'); L.forEach(([q, i], k) => { const t = R[i][0]; o += S.t(x0, y0 + 40 + k * 20.5, num(q, 1), 'sm b f-lv') + S.t(x0 + 42, y0 + 40 + k * 20.5, esc(t.length > n ? t.slice(0, n - 1) + '…' : t), 'sm'); }); return o; } });
      btn(row(s), '清空重来', () => { st.D = []; st.w = [0, 0, 0, 0, 0]; st.hit = st.n = 0; st.last = ''; used.clear(); next(); }); next(); void clamp; void range;
    },
    policy(el) {
      const { stage, split, view, S, axes, slider, nums, num, clamp, range } = LLM, C = [['亲切又具体', .08, 2.2, 2.4], ['具体，讲清原因', .12, 2, 2.2], ['具体但很短', .2, 1.2, 1.5], ['建议咨询专业人士', .2, -.2, -.2], ['只说“早点睡”', .22, -.5, -.3], ['跑题', .12, -1.5, -1.5], ['同一句话重复三遍', .05, 2.9, .4], ['狂夸用户，没有内容', .01, 3.9, -1.2]], st = { k: 1 }, pol = k => { const e = C.map(c => c[1] * Math.exp(k * c[2])), z = e.reduce((a, b) => a + b, 0); return e.map(x => x / z); }, stat = k => { const p = pol(k); return { p, R: p.reduce((a, x, i) => a + x * C[i][2], 0), Q: p.reduce((a, x, i) => a + x * C[i][3], 0), KL: p.reduce((a, x, i) => a + (x > 1e-12 ? x * Math.log(x / C[i][1]) : 0), 0) }; };
      const s = stage(el, { wide: true, title: '绳子放多长', hint: '示意：8 种回答，分数是设定的，概率按公式精确计算。空心框是原来的模型，黄条是优化后的模型。最下面两种回答骗得过奖励模型，其实很差。' }), [A, B] = split(s, 'two');
      const v1 = view(s, { into: A, h: 336, label: '各种回答的概率', draw(w, h) { const { p } = stat(st.k), l = Math.min(158, w * .42), W = w - l - 52; let o = ''; C.forEach((c, i) => { const y = 8 + i * 41; o += S.t(0, y + 20, c[0], i > 5 ? 'b f-zhu' : '') + S.r(l, y, W * p[i], 28, 'f-huang') + S.r(l, y, Math.max(2, W * c[1]), 28, 'f-none s-ink', 'stroke-width="1.8"') + S.t(l + W * Math.max(p[i], c[1]) + 7, y + 20, num(p[i] * 100, p[i] < .01 ? 1 : 0) + '%', 'sm b'); }); void h; return o; } });
      const pts = range(121, i => stat(i / 120 * 6)), v2 = view(s, { into: B, h: 336, label: '代理得分与真实质量', draw(w, h) { const a = axes({ w, h, l: 34, x: [0, 4.75], y: [-1.5, 4.2], yt: [-1, 0, 1, 2, 3, 4], fy: x => num(x, 0), xt: [0, 1, 2, 3, 4], fx: x => x, yl: '平均分', xl: '离原模型的距离 KL' }), P = f => S.path(pts.map(q => [a.X(q.KL), a.Y(f(q))])), q = stat(st.k), best = pts.reduce((m, x) => x.Q > m.Q ? x : m), e = pts[95]; return a.svg + S.l(a.X(best.KL), a.Y(-1.5), a.X(best.KL), a.Y(best.Q), 's-ink dash', 1.5) + S.t(a.X(best.KL) + 8, a.Y(-1.2), '该停在这儿', 'sm b') + S.p(P(x => x.R), 's-zhu f-none', 4) + S.p(P(x => x.Q), 's-lv f-none', 4) + S.t(a.X(e.KL) - 10, a.Y(e.R) - 12, '奖励模型给的分', 'end b halo f-zhu') + S.t(a.X(e.KL) - 14, a.Y(e.Q) + 4, '真实质量', 'end b halo f-lv') + S.c(a.X(q.KL), a.Y(q.R), 8, 'f-zhu s-paper', 'stroke-width="3"') + S.c(a.X(q.KL), a.Y(q.Q), 8, 'f-lv s-paper', 'stroke-width="3"'); } });
      const N = nums(s, [['r', '奖励模型给的分', 'er'], ['q', '真实质量', 'pa'], ['d', '离原模型多远（KL）']]), up = () => { v1.draw(); v2.draw(); const q = stat(st.k); N({ r: num(q.R, 2), q: num(q.Q, 2), d: num(q.KL, 2) }); s.say(st.k < .05 ? '绳子勒得死死的，什么都没变。' : q.p[7] > .5 ? '“狂夸用户”成了主流。奖励模型给出了史上最高分，用户却在摇头。' : q.p[6] + q.p[7] > .35 ? '开始不对劲：重复啰嗦的回答越来越多，因为奖励模型偏爱长的。' : '好回答的概率在上升，差回答在减少，两条线一起往上走。'); }; slider(s, { label: '优化力度 1/β', min: 0, max: 6, value: 1, k: 'zhu', fmt: x => num(x, 2), on: x => { st.k = x; up(); } }); up(); void clamp;
    }
  },
  code: { dpo: `import numpy as np
rng = np.random.default_rng(0)
softmax = lambda z: np.exp(z - z.max()) / np.exp(z - z.max()).sum()

p0 = np.array([0.40, 0.30, 0.20, 0.08, 0.02])        # 原来的模型，对 5 种回答的概率
R  = np.array([-1.0, 0.0, 1.0, 2.0, 0.5])            # 人们心里真正的分数，DPO 看不到
beta = 1.0

a = rng.integers(0, 5, 200_000); b = rng.integers(0, 5, 200_000)      # 随机配对
win = rng.random(len(a)) < 1 / (1 + np.exp(R[b] - R[a]))             # 人们按 Bradley-Terry 挑选
w, l = np.where(win, a, b), np.where(win, b, a)                      # 胜者、败者

z = np.log(p0).copy()                                 # 从原模型出发
for step in range(2000):
    d = z - np.log(p0)                                # ln(新/旧)，归一化常数会抵消
    s = 1 / (1 + np.exp(beta * (d[w] - d[l])))        # 1 - sigmoid，错得越多越大
    g = (np.bincount(l, s, 5) - np.bincount(w, s, 5)) * beta / len(w)
    z -= 2.0 * g                                      # 梯度下降

print("DPO 学到的  ", softmax(z).round(3))
print("公式给出的  ", softmax(np.log(p0) + R / beta).round(3))` }
});
