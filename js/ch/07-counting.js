LLM.chapter({
  id: 'counting', vol: 2, title: '最笨的办法：数数', topic: '语言模型与 n-gram', ask: '不用神经网络，机器能不能接话？',
  html: String.raw`
<section class="part gut"><h2>写文章，就是反复猜下一个字</h2>
<div class="note"><p>P(B | A) 读作“已知 A 的情况下，B 的概率”。竖线后面是已经知道的事。</p></div>
<p>能给任何一段文字打出概率的东西，就叫<dfn>语言模型</dfn>（language model）。“床前明月光”该得高分，“光月明前床”该得低分。</p>
<p>一整句话千变万化，没法直接给概率。好在概率有一条乘法规则：两件事都发生的概率，等于第一件发生的概率，乘以“第一件已发生时第二件发生”的概率。一个字一个字地用下去，整句就拆开了：</p>
<div class="eq">$$\pr{P}(\da{x_1x_2\cdots x_n})=\pr{P}(\da{x_1})\,\pr{P}(\da{x_2}\mid\da{x_1})\,\pr{P}(\da{x_3}\mid\da{x_1x_2})\cdots\pr{P}(\da{x_n}\mid\da{x_1\cdots x_{n-1}})$$</div>
<p class="read">整句的概率＝第一个字的概率 × 看过第一个字后第二个字的概率 × ……</p>
<p>这一步没有任何近似，是严格的等式。它把“会写文章”换成了“会猜下一个字”。从最早的统计模型到 GPT，做的都是等号右边这件事，差别只在于那个条件概率怎么算。</p></section>
<section class="part gut"><h2>最直接的算法：翻书数一数</h2>
<p>想知道“明”后面接“月”的概率，就把书里所有的“明”找出来，看其中多少个后面是“月”：</p>
<div class="eq">$$\pr{P}(\text{月}\mid\text{明})=\frac{\text{“明月”出现的次数}}{\text{“明”出现的次数}}$$</div>
<p>只看前一个字，叫<dfn>二元模型</dfn>（bigram）。下面的次数是从本站那 211 首训练诗里现数的。点一个字，接着往下写：</p></section>
<figure data-viz="bigram"></figure>
<section class="part gut"><h2>数数已经是最优解</h2>
<p>上一章说过，交叉熵等于数据的熵加上 KL 散度，KL 等于 0 时最小，条件是模型的分布和数据的分布一模一样。数出来的频率正是数据的分布，所以<b>只看前一个字的话，谁也赢不了数数</b>，根本不需要神经网络。</p>
<p>可它写出来的东西，相邻两个字都通顺，整句却不知所云。毛病出在“只看前一个字”。那就多看几个？</p>
<h3>没见过的，概率就是 0</h3>
<p>看得越长，条件越具体，书里就越可能一次都没出现过。没出现过，概率就是 0；真遇上了，$-\ln 0$ 是无穷大。老办法是给每个次数都垫上一点点 $k$，叫<dfn>平滑</dfn>：</p>
<div class="eq">$$\pr{P}(b\mid a)=\frac{C(a,b)+k}{C(a)+kV}$$</div>
<p class="read">C 是次数，V 是词表大小。没见过的组合也分到一点概率，除数相应加大，总和仍是 1。</p>
<p>平滑能避免无穷大，却救不了根本：表格里绝大多数格子永远是空的。</p></section>
<figure data-viz="sparse"></figure>
<section class="part gut"><h2>表格大到宇宙都装不下</h2>
<div class="note"><p>50257 是 GPT-2 和 GPT-3 的词表大小，2048 是 GPT-3 一次能看的长度。</p></div>
<p>往前看 n 个字，就有 $V^n$ 种开头，每种开头要占一行。GPT-3 往前看 2048 个词元，$50257^{2048}\approx10^{9628}$ 行。可观测宇宙里的原子大约只有 $10^{80}$ 个。</p>
<p>就算存得下也没用，因为几乎每一行都没有数据。人读过“白日依山尽”，看到“红日依山”也能接下去，因为知道“红日”和“白日”差不多。对表格来说，它们是毫不相干的两行。</p>
<p>缺的是<b>举一反三</b>：把相似的开头算到一起。看看差距有多大，四种方法读同样的 211 首诗，再去猜另外 23 首没见过的：</p>
<div class="scroll wide"><table><thead><tr><th>方法</th><th class="num">没见过的诗上的损失</th><th class="num">相当于在几个字里瞎猜</th></tr></thead><tbody>
<tr><td>什么都不看，全部一视同仁</td><td class="num">7.05</td><td class="num">1157</td></tr>
<tr><td>只数每个字的频率（平滑 k＝1）</td><td class="num">5.95</td><td class="num">384</td></tr>
<tr><td>数前一个字接什么（平滑 k＝0.03）</td><td class="num">6.17</td><td class="num">478</td></tr>
<tr><td>本站的小神经网络，训练到第 81 步</td><td class="num">5.25</td><td class="num">190</td></tr></tbody></table></div>
<p>多看一个字，数数反而变差了，因为数据太稀。神经网络看的是前面所有的字，成绩却更好（它还知道自己写到第几个字，所以标点几乎不会错）。它不查表，而是用一个带旋钮的函数去<b>算</b>概率：</p>
<div class="eq">$$\pr{P}(\da{x_t}\mid\da{x_1\cdots x_{t-1}})=\operatorname{softmax}\bigl(f_{\pa{\theta}}(\da{x_1,\dots,x_{t-1}})\bigr)$$</div>
<p>旋钮是所有开头共用的，在“白日”上学到的东西，自然会影响“红日”。</p></section>
<section class="part gut"><h2>代码</h2><p>数数模型的全部，就是一张“谁后面接过谁”的表：</p><div class="wide" data-code="bi"></div>
<p>接下来的六章就是设计这个 $f_{\pa{\theta}}$。第一个问题很朴素：文字怎么变成能算的数？</p></section>`,
  sum: ['语言模型给文字打概率。整句的概率可以严格拆成一连串“猜下一个字”。', '数数是最简单的语言模型，但看得越长，表格越大、越空，遇到没见过的开头就没辙。', '神经网络用一个函数代替表格，参数共用，才能举一反三。'],
  quiz: { q: '二元模型在训练诗上的损失是 2.24，在没见过的诗上（加了平滑）却是 6.17。主要原因是？', opts: ['平滑系数没调好', '很多两字组合在 211 首诗里从没出现过，表格对它们一无所知', '二元模型的公式有误'], right: 1, why: '在 23 首没见过的诗里，只有约三分之一的相邻两字组合曾在训练诗里出现过。表格只会记，不会推广。' },
  viz: {
    bigram(el) {
      const { stage, view, S, row, btn, nums, num, sci, clamp, loop } = LLM, F = new Map(), add = (a, b) => { const m = F.get(a) || F.set(a, new Map()).get(a); m.set(b, (m.get(b) || 0) + 1); };
      POEMS.train.forEach(p => { const c = [POEMS.END, ...p.text, POEMS.END]; for (let i = 1; i < c.length; i++) add(c[i - 1], c[i]); });
      const st = { x: ['床', '前'], roll: 0 }, R = NN.rng(Date.now() % 1e9), last = () => st.x[st.x.length - 1] || POEMS.END, opts = c => { const m = F.get(c) || new Map(), t = [...m.values()].reduce((a, b) => a + b, 0); return { t, a: [...m].map(([k, n]) => [k, n, n / t]).sort((a, b) => b[1] - a[1]) }; };
      const s = stage(el, { wide: true, title: '点一个字，接着写', hint: '每个候选字下面是它在 211 首诗里接在当前这个字后面的真实次数。柱子越高，概率越大。' });
      const v = view(s, { h: w => clamp(w * .4, 330, 400), label: '二元模型接字', draw(w, h) {
        const o1 = opts(last()), top = o1.a.slice(0, w < 560 ? 6 : 12), per = w < 560 ? 8 : 13, tw = Math.min(44, (w - 10) / per - 6); let o = ''; const n = st.x.length, sh = Math.max(0, Math.ceil(n / per) - 2) * per;
        for (let i = sh; i < n; i++) { const k = i - sh, x = (k % per) * (tw + 6), y = 4 + Math.floor(k / per) * (tw + 34), p = opts(st.x[i - 1] || POEMS.END), q = p.a.find(a => a[0] === st.x[i]); o += S.zi(x, y, tw, st.x[i], i === n - 1 ? 'f-qing' : 'f-paper', i === n - 1 ? 'f-paper' : '') + S.t(x + tw / 2, y + tw + 22, q ? num(q[2] * 100, q[2] < .1 ? 1 : 0) + '%' : '', 'mid sm f-huangk b'); }
        const y0 = h - 58, bh = y0 - (n > per ? 200 : 150), cw = w / top.length, mx = top.length ? top[0][2] : 1; o += S.t(0, y0 - bh - 26, `“${last() === POEMS.END ? '开头' : last()}”后面出现过的字，共 ${o1.t} 次`, 'b');
        top.forEach(([c, k, p], i) => { const x = cw * (i + .5), H = p / mx * bh * .8, z = Math.min(42, cw - 6), sel = st.pick === i; o += `<g ${S.hit('p:' + i, '接“' + (c === POEMS.END ? '结束' : c) + '”，概率 ' + num(p * 100, 0) + '%')}><rect x="${x - cw / 2}" y="${y0 - bh}" width="${cw}" height="${bh + 56}" fill="transparent"/>` + S.r(x - z / 2, y0 - H, z, H, 'f-huang') + S.t(x, y0 - H - 7, k + ' 次', 'mid sm b') + S.zi(x - z / 2, y0 + 8, z, c === POEMS.END ? '完' : c, sel ? 'f-huang' : 'f-paper') + '</g>'; });
        return o; }, hit: { p(i) { L.stop(); push(opts(last()).a[+i][0]); } } });
      const N = nums(s, [['p', '整串的概率（各步相乘）', 'pr'], ['l', '平均每个字的惊讶', 'er']]), push = c => { if (last() === POEMS.END && st.x.length) st.x = []; st.x.push(c); if (st.x.length > 40) st.x = [c]; up(); }, rnd = () => { const o = opts(last()).a; let u = R(); for (const [c, , p] of o) if ((u -= p) <= 0) return c; return o[0][0]; };
      let acc = 0, left = 0; const L = loop(s, dt => { acc += dt; if (acc < .22) return; acc = 0; push(rnd()); if (--left <= 0 || last() === POEMS.END) return false; }), r = row(s);
      btn(r, '按概率抽一个', () => { L.stop(); push(rnd()); }, 'go'); btn(r, '自动写一首', () => { st.x = []; left = 40; up(); if (LLM.calm) { while (left-- > 0) { push(rnd()); if (last() === POEMS.END) break; } } else L.start(); }); btn(r, '清空', () => { L.stop(); st.x = []; up(); });
      const up = () => { let q = 0, n = 0; st.x.forEach((c, i) => { const a = opts(st.x[i - 1] || POEMS.END).a.find(a => a[0] === c); if (a) { q -= Math.log(a[2]); n++; } }); N({ p: n ? sci(Math.exp(-q)) : '1', l: n ? num(q / n) : '—' }); v.draw(); const t = st.x.join('').replace(POEMS.END, ''); s.say(!st.x.length ? '从开头写起：柱子是各首诗第一个字的次数。' : last() === POEMS.END ? `写完了：“${t}”。相邻两个字都有出处，整体却没有意思，因为它每次只记得前一个字。` : `“${last()}”后面接过 ${opts(last()).a.length} 种字。字越常见，可选的越多。`); }; up();
    },
    sparse(el) {
      const { stage, view, S, slider, row, btn, nums, num, sci, cn, clamp, html } = LLM, tr = POEMS.train.map(p => [POEMS.END, ...p.text, POEMS.END]), he = POEMS.held.map(p => [POEMS.END, ...p.text, POEMS.END]), T = {}, ctx = (a, i, n) => a.slice(Math.max(0, i - n), i).join('');
      const tab = n => T[n] ||= (() => { const m = new Map(); tr.forEach(a => { for (let i = 1; i < a.length; i++) { const k = ctx(a, i, n), q = m.get(k) || m.set(k, new Map()).get(k); q.set(a[i], (q.get(a[i]) || 0) + 1); } }); let seen = 0, next = 0, t = 0; he.forEach(a => { for (let i = 1; i < a.length; i++) { t++; const q = m.get(ctx(a, i, n)); if (q) { seen++; if (q.has(a[i])) next++; } } }); return { m, size: m.size, seen: seen / t, next: next / t }; })();
      const st = { n: 1, k: 6, r: 1 }, s = stage(el, { wide: true, title: '看得越长，越没见过', hint: '上排是一首没训练过的诗。绿字表示：把它前面 n 个字当开头去查表，这个开头在 211 首训练诗里出现过。灰字表示查无此行。' });
      const v = view(s, { h: w => w < 560 ? 250 : 190, label: '开头覆盖情况', draw(w) { const a = he[st.k], p = POEMS.held[st.k], q = tab(st.n), fs = w < 560 ? 24 : 31, per = w < 560 ? 12 : 24, z = Math.min(44, w / per - 5); let o = S.t(0, 14, `没训练过的诗：${p.author}《${p.title.split('·')[0]}》`, 'b'); for (let i = 1; i < a.length - 1; i++) { const j = i - 1, x = (j % per) * (z + 5), y = 28 + Math.floor(j / per) * (z + 14), hit = q.m.get(ctx(a, i, st.n)); o += S.zi(x, y, z, a[i], hit ? 'f-lv' : 'f-stage', hit ? 'f-paper' : 'f-ink2'); }
        const y1 = 28 + Math.ceil(24 / per) * (z + 14) + 22; o += S.t(0, y1, `只看前 ${st.n} 个字，照概率写出来的一首：`, 'b') + (st.out.match(w < fs * 24.4 ? /.{1,12}/g : /.+/g) || []).map((t, k) => S.t(0, y1 + 36 + k * (fs + 8), t, 'brush', `style="font-size:${fs}px"`)).join(''); return o; } });
      const gen = () => { const R = NN.rng(st.r * 97 + st.n), m = tab(st.n).m, a = [POEMS.END]; while (a.length < 60) { const q = m.get(ctx(a, a.length, st.n)); if (!q) break; let t = [...q.values()].reduce((x, y) => x + y, 0) * R(), c; for (const [k, n] of q) if ((t -= n) <= 0) { c = k; break; } if (c === POEMS.END) break; a.push(c); } st.out = a.slice(1).join('').slice(0, 24); const ls = st.out.split(/[，。]/).filter(Boolean); st.cp = ls.filter(l => POEMS.lineOf.has(l)).length + '/' + ls.length; };
      const N = nums(s, [['v', '可能的开头种数'], ['c', '书里出现过的开头', 'pa'], ['h', '没见过的诗里，开头查得到的比例']]); slider(s, { label: '往前看几个字 n', min: 1, max: 6, step: 1, value: 1, fmt: x => x + ' 个字', on: x => { st.n = x; up(); } });
      const r = row(s); btn(r, '换一首', () => { st.k = (st.k + 1) % he.length; st.r++; up(); }); btn(r, '重写一首', () => { st.r++; up(); });
      const up = () => { gen(); const q = tab(st.n); N({ v: st.n < 3 ? cn(1157 ** st.n) : sci(1157 ** st.n), c: q.size, h: num(q.seen * 100, 0) + '%' }); v.draw(); s.say(st.n === 1 ? `单个字大多见过，但真正接在后面的那个字，只有 ${num(q.next * 100, 0)}% 的情况见过。写出来的诗东拼西凑。` : st.n === 2 ? '看两个字，三分之二的开头已经查不到。查得到的又常常只有一种接法，开始整段照抄。' : `看 ${st.n} 个字，写出来的诗有 ${st.cp} 句是训练诗的原句。表格只剩两种反应：要么照抄，要么没见过。`); }; up();
    }
  },
  code: { bi: `import random
from collections import Counter, defaultdict

text = "床前明月光，疑是地上霜。举头望明月，低头思故乡。"
follow = defaultdict(Counter)
for a, b in zip(text, text[1:]):
    follow[a][b] += 1                      # 数一数：a 后面出现过几次 b

print(dict(follow["明"]))                  # {'月': 2}
print(dict(follow["头"]))                  # {'望': 1, '思': 1}

def write(start, n):
    out = start
    for _ in range(n):
        nxt = follow[out[-1]]
        if not nxt: break                  # 没见过，写不下去了
        out += random.choices(list(nxt), list(nxt.values()))[0]
    return out

print(write("床", 11))` }
});
