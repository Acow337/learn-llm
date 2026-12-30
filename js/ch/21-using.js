LLM.chapter({
  id: 'using', vol: 4, title: '每一次回答的背后', topic: '采样、缓存、量化与评测', ask: '模型练好了。从你按下回车，到字一个个蹦出来，中间还有哪些门道？',
  html: String.raw`
<section class="part gut"><h2>从概率里挑一个字</h2>
<p>模型给出的是整个词表的概率，最后写哪个字，要由程序来挑。每次都挑概率最高的，叫<dfn>贪心</dfn>，稳当，但容易呆板，还会原地打转。按概率去抽，文字有了变化，可偶尔会抽到离谱的字。实际使用时，通常先把分布修剪一下再抽：</p>
<div class="eq">$$\pr{p_i}=\frac{e^{\da{z_i}/T}}{\sum_j e^{\da{z_j}/T}}$$</div>
<p class="read">先把每个分数除以<b>温度</b> T，再做 softmax。T 小于 1，强者更强；T 大于 1，大家更平均。</p>
<ul><li><b>top-k：</b>只留概率最高的 k 个字，其余归零。</li><li><b>top-p：</b>从高到低累加，加到 p 就停，后面的归零。分布集中时留得少，分布平坦时留得多，比固定 k 更灵活。</li></ul>
<p>下面是本站小模型对“一首诗的第一个字”的真实预测。它背过 211 首诗，所以前几名是最常用来开头的字：</p></section>
<figure data-viz="sampling"></figure>
<section class="part gut"><h2>同一个问题，答案不一样</h2>
<p>现在你知道为什么了：最后一步是抽签。要严谨的答案，比如写代码、做算术，就把温度调低；要点子，就调高一些。温度不会让模型更聪明，只决定它多愿意冒险。</p></section>
<section class="part gut"><h2>别把算过的再算一遍</h2>
<p>生成是个循环，每写一个字，都要把整条纸带重新过一遍模型吗？回想注意力：新来的字要用自己的 Q，去问前面所有字的 K 和 V。而前面的字看不到后面，所以它们的 K 和 V <b>一旦算好，永远不变</b>。存起来就行，这叫 <dfn>KV 缓存</dfn>。</p></section>
<figure data-viz="kvcache"></figure>
<section class="part gut"><h2>用显存换时间</h2>
<p>写 n 个字，不缓存要处理 $1+2+\cdots+n=\frac{n(n+1)}{2}$ 个词元，缓存之后只要 n 个。代价是占地方。以 Llama 3 8B 为例，每个词元要存：</p>
<div class="eq">$$\underbrace{2}_{K\text{ 和 }V}\times\underbrace{32}_{\text{层}}\times\underbrace{8}_{\text{组}}\times\underbrace{128}_{\text{维}}\times\underbrace{2}_{\text{字节}}=131072\ \text{字节}=128\ \text{KB}$$</div>
<p class="read">8000 个词元的对话就是 1 GB。同时服务一百个人，光缓存就要 100 GB。</p>
<p>于是有了第 11 章表格里的那些改动。原本 32 个头各存一份 K 和 V，<dfn>分组查询</dfn>（GQA）让 4 个头共用一份，立省四分之三。DeepSeek 的 <dfn>MLA</dfn> 则只存一个压缩过的小向量，用时再还原。</p>
<p>这也解释了你的使用体验：第一个字要等一会儿，因为要先读完你的整段问题；后面就一个接一个地流出来。一块显卡怎样同时陪上百个人聊天，是第 27 章的主题。</p></section>
<section class="part gut"><h2>让小模型先打草稿</h2>
<p>还有一个巧妙的加速办法，叫<dfn>投机解码</dfn>。大模型一趟读 5 个词元，和读 1 个花的时间差不多，因为大头是把参数从显存里搬出来。那就请一个又小又快的模型先猜 5 个，大模型一趟看完，从头验收，遇到第一个不合格的就停下改写。</p>
<p>怎样验收，才能保证结果和大模型自己写的<b>分布完全一样</b>？设小模型给某个字的概率是 $\da{q}$，大模型给的是 $\pr{p}$：</p>
<ul class="steps"><li><span>以 $\min(1,p/q)$ 的概率收下。于是“抽中这个字并收下”的概率是：</span>$$\da{q}\cdot\min\Bigl(1,\frac{\pr{p}}{\da{q}}\Bigr)=\min(\pr{p},\da{q})$$</li><li><span>没收下，就从“大模型给得更多”的那些字里重抽，按差额 $\max(0,p-q)$ 的比例。没收下的总概率，恰好等于所有差额之和，所以给这个字补上的正是：</span>$$\max(0,\ \pr{p}-\da{q})$$</li><li><span>两项相加，不多不少：</span>$$\min(\pr{p},\da{q})+\max(0,\ \pr{p}-\da{q})=\pr{p}$$</li></ul>
<p class="read">草稿打得再差，也不会改变结果，只会少省一点时间。</p></section>
<section class="part gut"><h2>把每个数压小</h2>
<p>一个 80 亿参数的模型，按 16 位存是 16 GB，普通笔记本放不下。<dfn>量化</dfn>就是用更少的位数来存权重：给每一行找一把尺子 s，把数四舍五入到最近的刻度上，只记刻度的编号。</p>
<div class="eq">$$\pa{q}=\operatorname{round}\Bigl(\frac{\pa{w}}{s}\Bigr),\qquad s=\frac{\max|\pa{w}|}{2^{b-1}-1},\qquad \pa{w}\approx s\cdot \pa{q}$$</div>
<p class="read">b 位能表示 2 的 b 次方个刻度。位数越少，刻度越粗，误差越大。</p>
<p>到底能压到多粗？直接拿本站的模型试，每次都是现压现测：</p></section>
<figure data-viz="quant"></figure>
<section class="part gut"><h2>4 位几乎白捡</h2>
<p>从 16 位压到 4 位，体积只剩四分之一，损失几乎不变，诗照背不误。3 位开始串词，2 位彻底崩溃。真实的大模型也大致如此，所以在个人电脑上跑的开源模型，多半是 4 位的。</p></section>
<section class="part gut"><h2>它为什么会一本正经地胡说</h2>
<p>回头看看第 14 章那场考试。遇到没读过的诗，小模型不会说“这首我没背过”，照样押上重注，错得理直气壮。大模型的<dfn>幻觉</dfn>也是同一个来路：</p>
<ul><li><b>目标就是“像”。</b>预训练只问下一个字像不像，从来不问是不是真的。一篇编得流畅的文章，损失可以很低。</li><li><b>罕见的事记不牢。</b>某人的生日在万亿词元里只出现过一两次，和噪声差不多，可它的格式模型熟得很。</li><li><b>考试鼓励瞎猜。</b>多数评测里，答错和说“不知道”都是零分，猜一个还有机会蒙对，模型自然学会了猜。</li></ul>
<p>缓解的办法：让它先检索资料再回答（<dfn>RAG</dfn>），把资料放进纸带；让它调用工具去查、去算；训练时奖励“不知道就说不知道”。但目前没有根治的方法，重要的事情要自己核实。</p></section>
<section class="part gut"><h2>怎么知道它到底行不行</h2>
<div class="scroll wide"><table><thead><tr><th>考法</th><th>怎么考</th><th>要当心什么</th></tr></thead><tbody>
<tr><td>选择题、问答题库</td><td>几千道有标准答案的题，自动判分</td><td>题目可能早就混进了训练数据</td></tr>
<tr><td>写代码</td><td>跑测试用例，通过才算对</td><td>测试写得不全，会放过错误的程序</td></tr>
<tr><td>真人盲选</td><td>两个匿名模型同时回答，你挑一个，按 Bradley–Terry 排名</td><td>人容易偏爱更长、更漂亮、更会夸人的回答</td></tr>
<tr><td>让模型当裁判</td><td>用一个强模型按标准打分</td><td>裁判也有偏好，比如偏爱和自己像的</td></tr></tbody></table></div>
<p>没有哪个分数能代表全部。最靠谱的考试，是用你自己真正关心的二三十个问题去试。</p></section>
<section class="part gut"><h2>伸出手去</h2>
<p>模型只会写字，可字能触发动作。约定一种格式，比如写出“搜索：明天北京天气”，外面的程序看到就真的去搜，把结果贴回纸带，模型接着往下写。反复这样做，直到任务完成，就是<dfn>智能体</dfn>（agent）。</p>
<p>说到底仍是那个循环：看着纸带，猜下一个词元。只不过纸带上多了来自真实世界的回音。</p></section>
<section class="part gut"><h2>代码</h2><p>温度、top-k、top-p，合起来十几行：</p><div class="wide" data-code="sample"></div></section>`,
  sum: ['温度、top-k、top-p 只改变怎么从概率里挑字，不改变模型懂多少。', 'KV 缓存用显存换时间，量化用一点精度换体积，4 位几乎不掉分。', '模型的目标是“像”，不是“真”。检索、工具和核实，才能补上这一课。'],
  quiz: { q: '把温度从 1 调到 0.2，下面哪件事会发生？', opts: ['模型知道的知识变多了', '概率最高的字更容易被选中，输出更稳定', '生成速度变快'], right: 1, why: '温度只改变分布的尖锐程度。调低以后高分的字占据更多概率，输出更稳定、更少意外。知识和速度都不受影响。' },
  viz: {
    sampling(el) {
      const { stage, view, S, html, slider, btn, row, num, esc, clamp, range, nums } = LLM, st = { x: '', T: 1, k: 0, p: 1, out: [] }; let M = null, Z = null; const s = stage(el, { wide: true, title: '修剪分布，再抽签', hint: '空心框是模型原本的概率，黄条是修剪以后的。没有黄条的字不可能被抽到。' }), SH = 20;
      const dist = () => { const V = M.cfg.V, raw = new Float32Array(V), p = new Float32Array(V); NN.softmaxInto(Z, 0, V, raw); NN.softmaxInto(Z, 0, V, p, st.T); const o = [...p.keys()].sort((a, b) => p[b] - p[a]); let c = 0, n = 0; for (const i of o) { if (st.k && n >= st.k) break; if (st.p < 1 && c >= st.p) break; c += p[i]; n++; } const keep = o.slice(0, n), q = new Float32Array(V); keep.forEach(i => { q[i] = p[i] / c; }); return { raw, q, o, n }; };
      const v = view(s, { h: w => w < 640 ? 300 : 280, label: '下一个字的概率', draw(w, h) { if (!Z) return S.t(12, 40, '正在取模型……', 'b'); const D = dist(), n = w < 640 ? 10 : SH, z = w / (n + 1.6), mx = Math.max(.025, ...D.o.slice(0, n).map(i => Math.max(D.raw[i], D.q[i]))), Y = p => 34 + (h - 108) * (1 - p / mx); let o = ''; range(n, j => { const i = D.o[j], x = j * z + 3, b = z - 8; o += S.r(x, Y(D.q[i]), b, h - 74 - Y(D.q[i]), 'f-huang') + S.r(x, Y(D.raw[i]), b, h - 74 - Y(D.raw[i]), 'f-none s-ink', 'stroke-width="1.6"') + S.t(x + b / 2, Y(Math.max(D.raw[i], D.q[i])) - 6, D.q[i] ? num(D.q[i] * 100, w >= 640 && D.q[i] < .0995 ? 1 : 0) + '%' : '0', 'mid sm b') + S.t(x + b / 2, h - 46, i === 0 ? '⏎' : POEMS.chars[i], 'mid song', `style="font-size:${Math.min(26, b * .8)}px" opacity="${D.q[i] ? 1 : .35}"`); }); const rest = D.o.slice(n).reduce((a, i) => a + D.q[i], 0), x = n * z + 6; return o + S.l(0, h - 74, w, h - 74, 's-ink', 1.5) + S.t(x, h - 46, '其余', 'sm b') + S.t(x, h - 82, num(rest * 100, 0) + '%', 'sm b') + S.t(0, h - 10, `还有可能被抽到的字：${D.n} 个`, 'b'); } });
      const box = html('<div class="brush" style="font-size:24px;line-height:1.5;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px 32px;min-height:84px"></div>'); s.view.append(box); const calc = () => { if (!M) return; const ids = [0, ...POEMS.encode(st.x)], V = M.cfg.V; Z = Float32Array.from(M.forward(ids).subarray((ids.length - 1) * V, ids.length * V)); v.draw(); }, one = () => M.generate([0, ...POEMS.encode(st.x)], 25, { temp: st.T, topk: st.k, topp: st.p, stop: 0 }).slice(1).filter(i => i).map(i => POEMS.chars[i]).join(''), fmt = t => esc(t).replace(/^(.{12})/, '$1<br>');
      const r = row(s); btn(r, '写三首', () => { if (!M) return; box.innerHTML = range(3, () => `<div>${fmt(one())}</div>`).join(''); s.say(st.T > 1.6 ? '温度太高，冷门字也常被抽中，句子散了架。' : st.T < .35 ? '温度很低，每次都选最稳的，几首往往雷同。' : '开头不同，后面就走上了不同的诗。'); }, 'go'); ['', '春', '白日', '山中'].forEach(t => btn(r, t || '从头写', () => { st.x = t; calc(); })); slider(s, { label: '温度 T', min: .1, max: 3, value: 1, log: true, k: 'huang', fmt: x => num(x, 2), on: x => { st.T = x; v.draw(); } }); slider(s, { label: 'top-k', min: 0, max: 40, step: 1, value: 0, fmt: x => x ? '前 ' + x + ' 个' : '不限', on: x => { st.k = x; v.draw(); } }); slider(s, { label: 'top-p', min: .1, max: 1, step: .01, value: 1, fmt: x => x >= 1 ? '不限' : num(x, 2), on: x => { st.p = x; v.draw(); } });
      s.say('第一个字最难猜，因为每首诗的开头都不一样，所以分布很平。换成“春”或“白日”，再看分布怎么变尖。'); LLM.mini().then(m => { M = m; calc(); }, () => s.say('没能取到训练好的参数，请刷新再试。')); void clamp; void nums;
    },
    kvcache(el) {
      const { stage, split, view, S, player, slider, nums, num, range, clamp, cn } = LLM, W = [...'白日依山尽，黄河入海流。欲穷千里'], st = { n: 12 }; let T = 0; const s = stage(el, { wide: true, title: '同样写 12 个字，工作量差很多', hint: '每一行是写一个字时要处理的词元。蓝色是这次真的在算，灰色是从缓存里直接取。' }), [A, B] = split(s, 'two');
      const mk = (into, cache) => view(s, { into, h: w => Math.min(30, (w - 60) / 16) * st.n + 34, label: cache ? '有缓存' : '没有缓存', draw(w, h) { const z = Math.min(30, (w - 60) / 16), k = Math.ceil(T - .02); let o = S.t(0, 16, cache ? '有 KV 缓存' : '没有缓存', 'b'); range(st.n, r => { const on = r < k; range(r + 1, c => { const calc = !cache || c === r; if (!on) { o += S.r(c * z, 28 + r * z, z - 3, z - 3, 'f-none s-rule', 'rx="2"'); return; } o += S.r(c * z, 28 + r * z, z - 3, z - 3, calc ? 'f-qing' : 'f-rule', 'rx="2"') + (z > 17 ? S.t(c * z + (z - 3) / 2, 28 + r * z + z * .66, W[c], `mid song ${calc ? 'f-paper' : 'f-ink2'}`, `style="font-size:${z * .56}px"`) : ''); }); }); void h; return o; } }), v1 = mk(A, false), v2 = mk(B, true);
      const N = nums(s, [['a', '不缓存，累计处理', 'da'], ['b', '缓存，累计处理', 'da'], ['c', '相差']]), show = () => { const k = Math.ceil(T - .02); N({ a: k * (k + 1) / 2, b: k, c: k ? num((k + 1) / 2, 1) + ' 倍' : '—' }); v1.draw(); v2.draw(); }, pl = player(s, { n: 12, sec: .28, hold: .08, on: t => { T = t; show(); } }); slider(s, { label: '一共写几个字', min: 4, max: 16, step: 1, value: 12, fmt: x => x + ' 个', on: x => { st.n = x; pl.n = x; v1.now(); v2.now(); pl.go(x); } }); s.say(`写到第 1000 个字，不缓存累计要处理 ${cn(1000 * 1001 / 2)}个词元，缓存只要 1000 个。`); show(); void clamp;
    },
    quant(el) {
      const { stage, split, view, S, axes, slider, seg, nums, html, num, esc, clamp, range, cn } = LLM, st = { b: 4, r: '山' }; let M = null, w0 = null, D = {}; const s = stage(el, { wide: true, title: '压到几位还会背诗', hint: '左图是“山”字嵌入向量的 64 个数：圆点是原值，横条是压缩以后落到的刻度。右边是压缩后的模型背出来的诗，红字是背错的。' }), [A, B] = split(s, 'two'), box = html('<div></div>'); B.append(box); const P = POEMS.lineOf.get('白日依山尽');
      const q1 = (a, o, d, b) => { let mx = 0; for (let j = 0; j < d; j++) mx = Math.max(mx, Math.abs(a[o + j])); const q = 2 ** (b - 1) - 1, sc = mx / q || 1; for (let j = 0; j < d; j++) a[o + j] = Math.round(a[o + j] / sc) * sc; return sc; };
      const run = b => { if (D[b]) return D[b]; const m = M, d = m.cfg.d; m.w.set(w0); if (b < 16) for (const n in m.p) { const a = m.p[n], R = a.length / d; if (R > 1) for (let r = 0; r < R; r++) q1(a, r * d, d, b); } let l = 0, k = 0; for (let i = 0; i < 211; i += 16) { const x = [0, ...POEMS.encode(POEMS.train[i].text)]; l += m.loss(x, [...x.slice(1), 0]); k++; } const g = m.generate([0, ...POEMS.encode('白日')], 25, { temp: 0, stop: 0 }).slice(1), g2 = m.generate([0, ...POEMS.encode('床前')], 25, { temp: 0, stop: 0 }).slice(1), e = m.p.E.slice(POEMS.id['山'] * d, POEMS.id['山'] * d + d); m.w.set(w0); return D[b] = { l: l / k, g, g2, e }; };
      const v = view(s, { into: A, h: w => clamp(w * .62, 260, 340), label: '一行权重与刻度', draw(w, h) { if (!M) return S.t(12, 40, '正在取模型……', 'b'); const d = 64, o = POEMS.id['山'] * d, a0 = w0Row(o), mx = Math.max(...a0.map(Math.abs)) * 1.1, a = axes({ w, h, l: 46, x: [-1, 64], y: [-mx, mx], yt: [], xt: [0, 16, 32, 48, 63], fx: x => '第 ' + (x + 1), yl: '权重的值' }), Q = 2 ** (st.b - 1) - 1, sc = mx / 1.1 / Q, e = D[st.b].e; let r = ''; if (st.b <= 5) range(2 * Q + 1, i => { const y = a.Y((i - Q) * sc); r += S.l(46, y, w - 14, y, 's-rule', 1); }); r += a.svg + S.l(46, a.Y(0), w - 14, a.Y(0), 's-ink', 1); range(d, j => { const x = a.X(j), bw = (w - 60) / 65; r += S.l(x, a.Y(a0[j]), x, a.Y(e[j]), 's-zhu', 2) + S.r(x - bw * .4, a.Y(e[j]) - 1.8, bw * .8, 3.6, 'f-lv') + S.c(x, a.Y(a0[j]), 2.6); }); return r; } }), w0Row = o => Array.from(w0.subarray(o, o + 64));
      const N = nums(s, [['l', '平均损失', 'er'], ['m', '本站模型的大小'], ['g', '80 亿参数模型的大小']]), up = () => { if (!M) return; const x = run(st.b), err = x.g.filter((i, k) => i && POEMS.chars[i] !== P.text[k]).length, mk = (g, t) => g.filter(i => i).map((i, k) => `<span style="${POEMS.chars[i] === t[k] ? '' : 'color:var(--zhu)'}">${esc(POEMS.chars[i])}</span>${k === 11 ? '<br>' : ''}`).join(''); v.draw(); box.innerHTML = `<div class="brush" style="font-size:clamp(24px,3vw,32px);line-height:1.5">${mk(x.g, P.text)}<div style="height:14px"></div>${mk(x.g2, POEMS.lineOf.get('床前明月光').text)}</div>`; N({ l: num(x.l, 3), m: num(174272 * st.b / 8 / 1024, 0) + ' KB', g: num(8 * st.b / 8, 0) + ' GB' }); s.say(st.b >= 8 ? '几乎看不出区别。' : st.b >= 4 ? `每个数只剩 ${2 ** st.b - 1} 种取值，损失却只动了小数点后第三位。` : st.b === 3 ? `只剩 7 个刻度，开始串到别的诗里去了。` : `只剩 −1、0、1 三个刻度，损失 ${num(x.l, 1)}，比瞎猜的 7.05 ${x.l > 7.05 ? '还糟' : '好不了多少'}。`); void err; };
      slider(s, { label: '每个权重几位 b', min: 2, max: 8, step: 1, value: 4, k: 'lv', fmt: x => x + ' 位', on: x => { st.b = x; up(); } }); s.say('正在取模型……'); s.onshow = () => LLM.mini().then(m => { w0 = Float32Array.from(m.w); M = new NN.GPT(m.cfg, 1); M.w.set(w0); run(st.b); up(); }, () => s.say('没能取到训练好的参数，请刷新再试。')); void seg; void cn;
    }
  },
  code: { sample: `import numpy as np
rng = np.random.default_rng(0)

def choose(z, T=1.0, k=0, p=1.0):
    q = np.exp((z - z.max()) / T); q /= q.sum()          # 除以温度，再 softmax
    order = np.argsort(-q)                               # 从高到低排队
    keep = len(q)
    if k: keep = min(keep, k)                            # top-k：只留前 k 个
    if p < 1: keep = min(keep, np.searchsorted(np.cumsum(q[order]), p) + 1)   # top-p：累计够 p 就停
    q[order[keep:]] = 0; q /= q.sum()                    # 其余归零，重新归一
    return q

z = np.array([3.0, 2.2, 1.0, 0.3, -1.0])                 # 5 个字的分数
print("原样       ", choose(z).round(3))
print("温度 0.5   ", choose(z, T=0.5).round(3))
print("温度 2     ", choose(z, T=2.0).round(3))
print("top-k = 2  ", choose(z, k=2).round(3))
print("top-p = 0.9", choose(z, p=0.9).round(3))
print("抽 10 次   ", rng.choice(5, 10, p=choose(z, T=0.8, p=0.95)))` }
});
