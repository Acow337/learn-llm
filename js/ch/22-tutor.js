LLM.chapter({
  id: 'tutor', vol: 4, title: '教材从哪里来', topic: '示范数据的合成、筛选与配比', ask: '预训练的教材是现成的，后训练的教材却要自己写。几十万份好示范，从哪里来？',
  html: String.raw`
<section class="part gut"><h2>先出一道能判分的题</h2>
<p>这一卷后面几章，都会让本站的小模型真的做一遍。需要一道它学得会、程序又能判对错的题，就选<dfn>藏头诗</dfn>：给四个字，写一首五言绝句，四句的头一个字恰好是这四个字。</p>
<p>做法和上一章一样：词表里添“问”“答”两个特殊词元，把题目写成“问 山高水长 答 ……”，只对答案部分算损失。模型本来就读过 211 首诗，所有的句子都见过，要学的只是“照要求写”。</p>
<p>关键在于教材怎么编。同样练 400 步，每步 16 份，四种编法，考出来天差地别：</p></section>
<figure data-viz="teach"></figure>
<section class="part gut"><h2>模型专走捷径</h2>
<p>第一种教材最“正宗”，每份都是完整的古诗。练完再考，它几乎全错：不管后面三个字是什么，它只看头一个字，背出那首以此开头的诗。</p>
<p>这不怪它。在这套教材里，看头一个字就能确定整首，后面三个字全是多余的。损失照样降得下去，它没有理由费力去看。<b>模型学到的，是能让损失下降的最省力的办法，未必是你心里想的那个办法。</b></p>
<p>把句子拆开，随意重拼，捷径就断了：头一个字决定不了后面的句子，想答对，只能老老实实四个字都看。句子越多，靠死记越不划算，规律反而越划算。用到 844 句时，连 234 个从没当过句首的字，它也能写对四成多。</p>
<p>所以好教材的头一条标准是<b>变化多</b>，让死记硬背行不通，剩下的唯一出路就是学会。</p></section>
<section class="part gut"><h2>公开的几种来源</h2>
<ul><li><b>请人写。</b>最好，也最贵。InstructGPT 约 1.3 万条提问，Llama 2 有 27540 条，写到这个数就够了。LIMA 只精选了 1000 条。</li><li><b>由少变多。</b>Self-Instruct 从 175 个手写的任务出发，让模型照着样子出新题，滚成 52445 条。</li><li><b>由浅入深。</b>Evol-Instruct 拿一道简单的题反复改写：加条件、挖深一层、换成具体情形、多几步推理、把输入弄复杂，或者干脆另出一道。</li><li><b>让模型自问。</b>Magpie 只给出“用户：”这个开头，聊天模型就会自己续出一个用户可能会问的问题。</li><li><b>换身份出题。</b>Tülu 3 备了约 25 万个人物设定，让模型分别以钢琴老师、水利工程师的口吻出题，免得千篇一律。</li><li><b>倒着来。</b>Llama 3 从现成的代码出发，让模型补写说明，再反过来当成“按说明写代码”的题，做了约 120 万段对话。</li></ul>
<p>现在的主流是人出主意，模型出力，程序把关。跟着一道题走一遍生产线。题目你来改，每一步的算式都是真算的，出错是按概率安排的：</p></section>
<figure data-viz="factory"></figure>
<section class="part gut"><h2>为什么一道题要答很多遍</h2>
<p>设模型一次答对的概率是 $\pr p$。让它独立地答 K 遍，至少有一遍对的机会是：</p>
<ul class="steps"><li><span>一遍都不对，要连着错 K 次：</span>$$P(\text{全错})=(1-\pr p)^K$$</li><li><span>剩下的就是至少对一次：</span>$$P(\text{有解})=1-(1-\pr p)^K$$</li><li><span>一次只有 10% 的把握，答 30 遍：</span>$$1-0.9^{30}=0.96$$</li></ul>
<p class="read">单次很不靠谱的模型，多试几次再挑，也能攒出一本全对的教材。</p>
<p>这种“多写几份，只留合格的”叫<dfn>拒绝采样</dfn>。Llama 3 每题写 10 到 30 份。但它有个副作用：容易的题一答一个准，难的题写一堆才中一份，全收下来，教材里就全是容易的题：</p></section>
<figure data-viz="sieve"></figure>
<section class="part gut"><h2>裁判必须来自外面</h2>
<p>既然模型自己会写，能不能省掉检查，全收下来当教材？公开的经验是不行。Llama 3 发现，用更大模型写的数据去教 8B 和 70B，进步明显；可是让最大的 405B 学自己写的东西，没有帮助，甚至会变差。</p>
<p>道理用三行就能说清。学习自己写的答案，平均下来的梯度是：</p>
<ul class="steps"><li><span>答案按模型自己的概率抽出来，对“更可能写出它”的方向取平均：</span>$$\mathbb E_{y\sim\pi_\theta}\bigl[\er{\nabla\ln\pi_\theta(y)}\bigr]=\sum_y\pi_\theta(y)\,\frac{\nabla\pi_\theta(y)}{\pi_\theta(y)}$$</li><li><span>约掉分子分母，再把求和与求导对调：</span>$$=\nabla\sum_y\pi_\theta(y)$$</li><li><span>所有概率加起来永远是 1，常数的导数是 0：</span>$$=\nabla 1=0$$</li></ul>
<p class="read">照单全收地学自己，平均来说一步也不会往前走，剩下的只有抽样的抖动。</p>
<p>要往前走，得有人告诉它哪几份更好。这个信息只能来自外面：跑一遍测试、对一下答案、问一个更强的模型，或者问人。Llama 3 后来给代码题接上了语法检查和单元测试，全部通过才收，凑出约一百万段对话，其中两成是一开始写错、看到报错后自己改对的。</p>
<div class="note"><p>留下合格的、扔掉不合格的，等于给每份答案乘上 1 或 0 再求梯度。这已经是强化学习的雏形，第 25 章接着讲。</p></div></section>
<section class="part gut"><h2>还要教它说“不知道”</h2>
<p>第 21 章提过一个危险：示范里写了模型不知道的事，它学到的就是“不知道也说得很肯定”。所以编教材之前，要先摸清它知道什么。</p>
<p>Llama 3 的办法是<b>试探</b>。从预训练读过的文章里取一段，据此出一道题，让模型答好几遍，再对照原文。每遍都对，说明它真知道；说得头头是道却每遍都错，就给这道题写一份“我不确定”的示范。</p>
<p>对本站的小模型做同样的事。每题问 8 遍，有的诗它读过，有的没有：</p></section>
<figure data-viz="know"></figure>
<section class="part gut"><h2>错的时候，它也很有把握</h2>
<p>看“把握”那一栏。没读过的诗，它照样接得有板有眼，每个字平均还有两到四成的把握，只是 8 遍里能写出好几个不同的答案。<b>自己前后对不上，正是“不知道”的信号。</b></p>
<p>用这样的题做示范，教的不是某一条事实，而是一种习惯：心里没底，就说没底。</p></section>
<section class="part gut"><h2>配比：按份数，还是按字数</h2>
<p>几个来源凑齐以后，还要决定各占多少。Llama 3 公开了最后一轮的配比。同一份教材，换三种算法来看，大小差别很大。点一类，看它在三根柱子里的变化：</p></section>
<figure data-viz="portions"></figure>
<section class="part gut"><h2>哪一种才算数</h2>
<p>真正推动参数的是损失，而损失只算在答案的词元上，所以最右边那根柱子最说明问题。长文章占了 5% 的词元，几乎全是题目，对损失的贡献不到 0.3%。</p>
<p>还有个更隐蔽的选择：一份长答案和一份短答案，该算一样重，还是按字数算？</p>
<div class="eq">$$\underbrace{\frac{\er{\ell_1}+\er{\ell_2}}{n_1+n_2}}_{\text{每个词元一样重}}\qquad\text{还是}\qquad\underbrace{\frac12\Bigl(\frac{\er{\ell_1}}{n_1}+\frac{\er{\ell_2}}{n_2}\Bigr)}_{\text{每份答案一样重}}$$</div>
<p class="read">ℓ 是一份答案里各词元损失的总和，n 是它的词元数。</p>
<p>Tülu 3 的团队发现，同样的数据、同样的设置，换一套代码训练，成绩就差一截。查到最后，原因正是这个分母：一批数据一次算完，是左边的式子；显存不够、拆成两次再平均，就悄悄变成了右边的式子。他们最后干脆不除，直接用总和，让每个词元一样重。</p></section>
<section class="part gut"><h2>开练：几份公开的设置</h2>
<div class="scroll wide"><table><thead><tr><th></th><th>示范</th><th>学习率</th><th>读几遍</th></tr></thead><tbody>
<tr><td>InstructGPT 175B</td><td>约 1.3 万条提问</td><td>5×10⁻⁶</td><td>16 遍</td></tr>
<tr><td>Llama 2</td><td>2.75 万条，另加挑过的公开数据</td><td>2×10⁻⁵</td><td></td></tr>
<tr><td>Llama 3 405B</td><td>人写、合成、多写再挑，混在一起</td><td>10⁻⁵</td><td>8500 到 9000 步</td></tr>
<tr><td>Tülu 3 8B</td><td>93.9 万条</td><td>5×10⁻⁶</td><td>2 遍</td></tr>
<tr><td>DeepSeek-V3</td><td>未公布条数</td><td>5×10⁻⁶ 降到 10⁻⁶</td><td>2 遍</td></tr>
<tr><td>SmolLM3 3B</td><td>18 亿词元</td><td></td><td>4 遍</td></tr></tbody></table></div>
<p>和预训练相比，学习率小了几十倍，遍数寥寥。留空的格子，是报告里没有写明的。</p>
<p>答案长短不一，凑成一批时会有大片空格。省事的办法是把几份首尾相接，拼成一条长纸带，再用第 10 章的遮挡，让每份只看得见自己。DeepSeek-V3 就是这么做的。</p></section>
<section class="part gut"><h2>代码</h2><p>一个常常算错的解题者，加一个不会算错的检查者，就能攒出一本全对的教材。看看难题的比例怎么随“每题最多留几份”变化：</p><div class="wide" data-code="reject"></div></section>`,
  sum: ['模型会走最省力的路。教材要变化够多，堵死捷径，剩下的唯一出路才是学会规律。', '一道题写很多份，只留检查合格的，就叫拒绝采样。每题要限量，否则教材里全是容易的题。', '不加筛选地学自己写的东西，平均梯度是 0。前进所需的信息，只能来自外面的检查。'],
  quiz: { q: '让模型写 100 万份答案，不做任何检查，全部拿来微调它自己。平均来说会怎样？', opts: ['会越来越强，因为数据变多了', '平均来说没有进步，只多了些抖动', '会学到全新的知识'], right: 1, why: '答案是按它自己的概率写出来的，“更可能写出它们”这个方向，平均之后正好是 0。只有加上筛选或打分，才有外来的信息推着它往前走。' },
  viz: {
    teach(el) {
      const { stage, view, S, seg, nums, player, need, num, clamp, range } = LLM, M = { poem: '211 首原诗', 50: '50 句，随意重拼', 200: '200 句，随意重拼', all: '844 句，随意重拼' }, KS = ['poem', '50', '200', 'all'], Q = ['春江花月', '山高水长', '明月千里'];
      const s = stage(el, { wide: true, title: '同样四百步，四种教材', hint: '真实训练。三份答卷要竖着读，从右往左，上面是指定的四个字。句首写对是绿底，写错是红字。横条是考试成绩：浓的考练过的字，淡的考 234 个从没当过句首的字。' }); let D = null, k = 'poem', t = 0;
      const at = (q, key) => { const i = Math.min(7, Math.floor(t)), f = t - i, a = D[q][i][key], b = D[q][i + 1][key]; return a + (b - a) * f; }, now = () => D[k][Math.round(t)];
      const v = view(s, { h: w => w < 700 ? 500 : 330, label: '四种教材的训练结果', draw(w, h) {
        if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const sm = w < 700, pw = sm ? w : w * .56, u = Math.min(sm ? 27 : 36, pw / 14.2), g = (pw - u * 12) / 2.6; let o = '';
        now().show.forEach((p, i) => { const x0 = i * (u * 4 + g), L = p.split(/[，。]/); [...Q[i]].forEach((z, j) => { const x = x0 + u * (3.5 - j); o += S.t(x, 22, z, 'mid b', `style="font:700 ${u * .62}px var(--song)"`) + S.l(x, 30, x, 40, (L[j] || '')[0] === z ? 's-lv' : 's-zhu', 2.5); }); o += LLM.poem(x0, 44, u, p, Q[i]); });
        const bx = sm ? 0 : w * .63, by = sm ? 224 : 6, bw = w - bx - 48, rh = sm ? 68 : 78; KS.forEach((q, i) => { const y = by + i * rh, on = q === k, a = at(q, 'seen'), b = at(q, 'lock'); if (on) o += S.r(bx - 10, y - 2, w - bx + 10, rh - 6, 'f-card'); o += S.t(bx, y + 17, M[q], 'b' + (on ? '' : ' f-ink2')) + S.r(bx, y + 26, bw, 15, 'f-ink', 'opacity=".08"') + S.r(bx, y + 26, Math.max(1, bw * a), 15, 'f-ink') + S.t(bx + Math.max(1, bw * a) + 6, y + 38, num(a * 100, 0) + '%', 'sm b') + S.r(bx, y + 45, bw, 15, 'f-qing', 'opacity=".08"') + S.r(bx, y + 45, Math.max(1, bw * b), 15, 'f-qing', 'opacity=".6"') + S.t(bx + Math.max(1, bw * b) + 6, y + 57, num(b * 100, 0) + '%', 'sm b f-qing') + S.r(bx - 10, y - 2, w - bx + 10, rh - 6, 'f-none', `${S.hit(q, '看这种教材：' + M[q])} style="pointer-events:all;cursor:pointer"`); }); return o;
      }, hit: Object.fromEntries(KS.map(q => [q, () => pick(q)])) });
      const N = nums(s, [['s', '走到第几步'], ['a', '练过的字，写对'], ['b', '没练过的字，写对', 'da'], ['c', '四句全对']]), sg = seg(s, { label: '拿什么当教材', opts: KS.map(q => [q, M[q]]), value: k, on: q => pick(q) });
      const END = { poem: '给它“春江花月”，它背出一整首《春晓》：头一个字对上，后面三个字根本没看。原诗教材里，看一个字就够了。', 50: '只有 50 句，背下来更省事。它来回搬这几句，题目里的字不在其中就乱填。', 200: '有点样子了。见过的句首写对一半，没见过的还不到一成。', all: '练过的字写对 98%，从没当过句首的字也写对 44%。它学到的不再是哪一句，而是“头一个字要照题目写”。' };
      const pl = player(s, { n: 8, sec: .9, hold: .1, auto: false, on: x => { t = x; if (D) { const q = now(); N({ s: num(t * 50, 0), a: num(at(k, 'seen') * 100, 0) + '%', b: num(at(k, 'lock') * 100, 0) + '%', c: num(at(k, 'seenAll') * 100, 0) + '%' }); void q; } v.draw(); }, cap: i => i === 0 ? '还没教。它是续写诗的底座，不懂“问”和“答”，随口写了一首。' : i === 8 ? END[k] : '正在学。每 50 步停下来考一次。' });
      const pick = q => { k = q; sg?.set?.(q); if (!D) return; pl.go(0); if (LLM.calm) pl.go(8); else pl.run(); };
      s.onshow = () => need('data/post.js').then(() => { D = POST.teach; pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。')); void clamp;
    },
    factory(el) {
      const { stage, html, view, S, btn, row, nums, player, num, clamp, lerp, ease, range, esc } = LLM, R = NN.rng(6), SC = [['橘子', '个', '筐', '船上'], ['瓷碗', '只', '箱', '码头上'], ['图书', '本', '捆', '书院里'], ['灯笼', '盏', '篓', '廊桥上']];
      const s = stage(el, { wide: true, title: '一道题的生产线', hint: '示意：先把题目改难，再让一个会出错的解题者写 8 份，检查、去重、入册。检查者会把每个算式重算一遍。' }), box = html('<p style="font:500 21px/1.6 var(--song);margin:0 0 14px;max-width:46em"></p>'); s.view.append(box); let Q, S8 = [], book = [], done = false, evo = 0, fails = 0;
      const fresh = i => { const c = SC[i % 4], a = 40 + R.int(50), b = 11 + R.int(20), k = 3 + R.int(4), m = 11 + R.int(8); Q = { i, c, a, b, k, m: (a - b + k * m) % 2 ? m + (k % 2 ? 1 : 0) : m, lv: 0, fmt: false, p: 3 + R.int(6) }; if ((Q.a - Q.b + Q.k * Q.m) % 2) Q.a++; };
      const text = () => { const [n, u, b, w] = Q.c, P = [`${w}有 ${Q.a} ${u}${n}，搬走 ${Q.b} ${u}`]; if (Q.lv > 0) P.push(`又运来 ${Q.k} ${b}，每${b} ${Q.m} ${u}`); if (Q.lv > 1) P.push('然后把一半分给邻村'); const q = Q.lv > 2 ? `剩下的每${u}卖 ${Q.p} 元，全部卖掉，得多少元？` : `现在还有多少${u}？`; return [P, q, Q.fmt ? '只写一个数，不要单位。' : '']; };
      /* 有两种正确的思路：先减后加，或者先加后减 */
      const calc = (o, x, y) => o === '+' ? x + y : o === '-' ? x - y : o === '×' ? x * y : x / y;
      const solve = () => { const way = Q.lv > 0 && R() < .4, L = [], put = (o, x, y) => { const z = calc(o, x, y); let r = z; if (R() < .1) r += [-10, -1, 1, 10][R.int(4)]; L.push([`${x} ${o === '-' ? '−' : o} ${y} = ${r}`, r === z]); return r; }; let x; if (Q.lv === 0) x = put('-', Q.a, Q.b); else if (way) { const n = put('×', Q.k, Q.m); x = put('+', Q.a, n); x = put('-', x, Q.b); } else { x = put('-', Q.a, Q.b); const n = put('×', Q.k, Q.m); x = put('+', x, n); } if (Q.lv > 1) { if (R() < .1) L.push(['（忘了分一半）', false]); else x = put('÷', x, 2); } if (Q.lv > 2) x = put('×', x, Q.p); const unit = Q.fmt && R() < .25; return { L, x, end: `答：${x}${Q.fmt ? unit ? ' ' + (Q.lv > 2 ? '元' : Q.c[1]) : '' : ' ' + (Q.lv > 2 ? '元' : Q.c[1])}`, unit }; };
      const truth = () => { let x = Q.a - Q.b; if (Q.lv > 0) x += Q.k * Q.m; if (Q.lv > 1) x /= 2; if (Q.lv > 2) x *= Q.p; return x; };
      const make = () => { const T = truth(), seen = new Map(); S8 = range(8, () => { const a = solve(); a.ok = a.L.every(l => l[1]) && Math.abs(a.x - T) < 1e-9 && !a.unit; a.key = a.L.map(l => l[0]).join('|'); return a; }); S8.forEach((a, i) => { if (!a.ok) return; if (seen.has(a.key)) a.dup = seen.get(a.key); else seen.set(a.key, i); }); done = false; };
      const v = view(s, { h: w => (w < 640 ? 4 * 128 : 2 * 142) + 92, label: '答案的检查与去重', draw(w, h) {
        const t = pl?.t ?? 0, c = w < 640 ? 2 : 4, cw = w / c, ch = w < 640 ? 128 : 142, bw = cw - 10, bh = ch - 12, u = (a, b) => ease(clamp((t - a) / (b - a), 0, 1)), gx = i => (i % c) * cw + 5, gy = i => Math.floor(i / c) * ch + 4, by = h - 78; let o = '', kept = S8.filter(a => a.ok && a.dup == null).length, n = book.length - (done ? kept : 0); void S8;
        o += S.l(0, h - 14, w, h - 14, 's-ink', 3); const sp = Math.min(12, (w - 130) / Math.max(1, book.length + 2)); book.forEach((b, i) => { if (i < n || t > 3.95) o += S.r(116 + i * sp, h - 16 - 22 - b * 9, Math.max(2, sp - 2), 22 + b * 9, ['f-qing', 'f-lv', 'f-huang', 'f-zhu'][b]); }); o += S.t(0, h - 40, '教材', 'b lg') + S.t(0, h - 20, `${t > 3.95 ? book.length : n} 份`, 'f-ink2');
        const paint = (a, i) => { const p1 = u(1, 1.7), p2 = u(2.1, 2.9), p3 = u(3, 3.9); let x = gx(i), y = gy(i), op = 1; if (!a.ok) { op = lerp(1, .42, p1); y += 5 * p1; } else if (a.dup != null) op = lerp(1, .42, p2); let q = S.r(0, 0, bw, bh, `f-paper ${t > 1.5 ? a.ok ? 's-lv' : 's-zhu' : 's-ink'}`, `rx="4" stroke-width="${t > 1.5 ? 2.5 : 1.2}"`); const show = clamp(t, 0, 1) * (a.L.length + 1), lh = Math.min(20, (bh - 14) / (a.L.length + 1.2)); a.L.forEach((l, j) => { if (j < show) q += S.t(12, 18 + j * lh, l[0], 'sm' + (t > 1.3 && !l[1] ? ' b f-zhu' : '')); }); if (a.L.length < show + .01) q += S.t(12, 18 + a.L.length * lh, a.end, 'b sm' + (t > 1.3 && a.unit ? ' f-zhu' : '')); if (t > 1.5) q += S.t(bw - 10, bh - 11, a.ok ? a.dup != null && t > 2.5 ? '重复' : '对' : a.unit && a.L.every(l => l[1]) ? '多写了单位' : '错', `end b f-${a.ok ? a.dup != null && t > 2.5 ? 'ink2' : 'lv' : 'zhu'}`); const G = (x, y, k, a) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})" opacity="${a.toFixed(3)}">${q}</g>`; return G(x, y, 1, op) + (a.ok && a.dup == null && p3 > 0 && p3 < 1 ? G(lerp(x, 116 + n * sp, p3), lerp(y, by, p3), lerp(1, .12, p3), 1 - .5 * p3) : a.dup != null && p2 > 0 && p2 < 1 ? G(lerp(x, gx(a.dup) + 6, p2), lerp(y, gy(a.dup) + 6, p2), 1, .7 * (1 - p2)) : ''); };
        S8.forEach((a, i) => { o += paint(a, i); }); return o;
      } });
      const N = nums(s, [['w', '写了'], ['r', '检查合格', 'pa'], ['u', '思路不重复', 'pa'], ['p', '按概率，一遍写对的机会', 'pr']]); let pl = null;
      const show = () => { const [P, q, f] = text(), hot = evo === 1 ? P.length - 1 : -1; box.innerHTML = P.map((p, i) => i === hot && !(Q.lv > 2) ? `<b style="color:var(--zhu)">${esc(p)}</b>` : esc(p)).join('，') + '。' + (Q.lv > 2 && evo === 1 ? `<b style="color:var(--zhu)">${esc(q)}</b>` : esc(q)) + (f ? (evo === 2 ? `<b style="color:var(--zhu)">${esc(f)}</b>` : esc(f)) : ''); };
      const stat = t => { const r = S8.filter(a => a.ok).length, z = S8.filter(a => a.ok && a.dup == null).length, st = [1, 3, 4, 5][Q.lv]; N({ w: t < .05 ? '0 份' : '8 份', r: t < 1.5 ? '…' : r + ' 份', u: t < 2.9 ? '…' : z + ' 份', p: num(.9 ** st * (Q.fmt ? .75 : 1) * 100, 0) + '%' }); if (t > 3.95 && !done) { done = true; S8.filter(a => a.ok && a.dup == null).forEach(() => book.push(Q.lv)); fails += !z; } };
      const go = () => { make(); show(); pl.go(0); if (LLM.calm) pl.go(4); else pl.run(); };
      fresh(0); Q.lv = evo = 1; make(); show();
      pl = player(s, { n: 4, sec: 1.5, hold: .5, auto: false, on: t => { stat(t); v?.draw?.(); }, cap: i => { const r = S8.filter(a => a.ok).length, z = S8.filter(a => a.ok && a.dup == null).length; return ['解题者每一步有一成的机会出错。让它写 8 份。', '写完了。光看样子，对的错的一样自信。', `检查者把每个算式重算一遍，${r} 份合格。${r ? '' : '一份都没有，这道题只好先放下。'}`, r ? `合格的里面，思路完全一样的只留一份，剩 ${z} 份。` : '没有可留的。', z ? `${z} 份收进教材，颜色和高度表示题目的难度。再把题改难一点试试。` : '空手而归。题太难，要么多写几份，要么请更强的模型来写。'][i]; } });
      const r = row(s); btn(r, '多加一步', () => { evo = 1; if (Q.lv < 3) Q.lv++; else { fresh(Q.i + 1); evo = 0; } go(); }, 'go'); btn(r, '加一个条件', () => { evo = 2; Q.fmt = true; go(); }); btn(r, '另出一道', () => { const l = Q.lv, f = Q.fmt; fresh(Q.i + 1); Q.lv = l; Q.fmt = f; evo = 0; go(); }); btn(r, '同一道再写 8 份', go); s.onshow = () => { if (!LLM.calm) pl.run(); else pl.go(4); }; void fails;
    },
    sieve(el) {
      const { stage, view, S, slider, seg, nums, num, range } = LLM, n = 40, R = NN.rng(12), P = range(n, i => 1 / (1 + Math.exp(-(3.2 - 8.4 * i / (n - 1))))), U = range(n, () => range(32, () => R())), s = stage(el, { wide: true, title: '四十道题，各写 K 份', hint: '每根柱子是一道题，左边容易，右边难。绿色是收进教材的，淡色是合格却没收的，红叉是一份合格的都没有。最下面是教材的成分。' }); let K = 16, cap = 99;
      const cnt = i => U[i].slice(0, K).filter(u => u < P[i]).length, GR = [['容易', 'lv', 0, 14], ['中等', 'huang', 14, 27], ['难', 'zhu', 27, 40]], share = () => { const c = range(n, i => Math.min(cap, cnt(i))), t = c.reduce((a, b) => a + b, 0) || 1; return GR.map(g => c.slice(g[2], g[3]).reduce((a, b) => a + b, 0) / t); };
      const v = view(s, { h: w => w < 640 ? 330 : 340, label: '每道题得到几份合格答案', draw(w, h) { const bw = w / n, y0 = h - 74, H = y0 - 20, u = H / 32; let o = ''; range(n, i => { const c = cnt(i), k = Math.min(cap, c), x = i * bw + bw * .12, W = bw * .76; o += c ? S.r(x, y0 - c * u, W, c * u, 'f-ink', 'opacity=".2"') + S.r(x, y0 - k * u, W, k * u, 'f-lv') : S.t(i * bw + bw / 2, y0 - 6, '×', 'mid b f-zhu', w < 640 ? 'style="font-size:13px"' : ''); }); range(31, j => { o += S.l(0, y0 - (j + 1) * u, w, y0 - (j + 1) * u, 's-stage', 1.2); }); o += S.p(S.path(P.map((p, i) => [(i + .5) * bw, y0 - p * K * u])), 's-huang f-none', 3) + S.l(0, y0, w, y0, 's-ink', 1.5) + S.t(0, y0 + 18, '容易', 'sm f-ink2') + S.t(w, y0 + 18, '难', 'end sm f-ink2') + S.t(Math.max(66, 7 * bw), Math.min(y0 - 30, Math.max(14, y0 - P[7] * K * u - 10)), '按概率算，应得几份', 'sm b f-huangk halo'); let x = 0; const Z = share(); GR.forEach((g, i) => { const W = Z[i] * w; o += S.r(x, h - 40, W, 34, 'f-' + g[1]); if (W > 62) o += S.t(x + W / 2, h - 18, `${g[0]} ${num(Z[i] * 100, 0)}%`, 'mid b ' + (g[1] === 'huang' ? 'f-dk' : 'f-paper')); x += W; }); return o; } });
      const N = nums(s, [['w', '一共写了'], ['t', '教材收了', 'pa'], ['c', '有解的题'], ['d', '难题占教材', 'er']]); slider(s, { label: '每道题写几份 K', min: 1, max: 32, step: 1, value: K, k: 'qing', fmt: x => x + ' 份', on: x => { K = x; up(); } }); seg(s, { label: '每道题最多收', opts: [[99, '全收'], [4, '4 份'], [1, '1 份']], value: cap, on: x => { cap = x; up(); } });
      const up = () => { const c = range(n, cnt), ok = c.filter(Boolean).length, t = c.reduce((a, b) => a + Math.min(cap, b), 0), Z = share(); N({ w: n * K + ' 份', t: t + ' 份', c: `${ok} / ${n}`, d: num(Z[2] * 100, 0) + '%' }); v.draw(); s.say(cap === 99 ? `全收的话，教材的 ${num(Z[0] * 100, 0)}% 是容易的题，难题只占 ${num(Z[2] * 100, 0)}%。${K < 24 ? '把 K 加大，能多救回几道难题，可是容易的涨得更快。' : '写得再多，成分也变不了多少。'}` : `限量以后，多出来的容易题不再收，难题的份额升到 ${num(Z[2] * 100, 0)}%。${n - ok ? `还有 ${n - ok} 道，写了 ${K} 份仍然没有一份合格。` : ''}`); }; up();
    },
    know(el) {
      const { stage, html, btn, row, nums, slider, num, esc, range, $ } = LLM, s = stage(el, { wide: true, title: '先问 8 遍，再决定教什么', hint: '现场计算，用的是没做过微调的底座。题目是“这一句的下一句是什么”。圆点是一遍一遍的回答，实心是对，空心是错。' }), box = html('<div></div>'); s.view.append(box); let m = null, w = null, tmp = 1, off = 0; const R = NN.rng(4), L = p => p.text.split(/[，。]/).filter(Boolean);
      const N = nums(s, [['a', '教它照实回答', 'pa'], ['b', '教它说不知道', 'er'], ['c', '时对时错，先放一边']]);
      const run = () => { if (!m) return; const tr = POEMS.train, he = POEMS.held, Q = range(innerWidth < 760 ? 4 : 8, i => i % 2 ? he[(off * 4 + (i >> 1) * 5 + 3) % he.length] : tr[(off * 28 + (i >> 1) * 37 + 8) % tr.length]), c = [0, 0, 0]; box.innerHTML = Q.map((p, i) => { const [a, b] = L(p), st = [0, ...POEMS.encode(a + '，')], A = range(8, () => { const r = w(st, R, tmp, 5), t = POEMS.decode(r.out).slice(0, 5); return [t, Math.exp(r.lp.slice(0, 5).reduce((x, y) => x + y, 0) / Math.max(1, Math.min(5, r.lp.length)))]; }), ok = A.filter(x => x[0] === b).length, cnt = {}; A.forEach(x => { cnt[x[0]] = (cnt[x[0]] || 0) + 1; }); const top = Object.entries(cnt).sort((x, y) => y[1] - x[1]), conf = A.reduce((x, y) => x + y[1], 0) / 8, v = ok >= 6 ? 0 : ok <= 1 ? 1 : 2; c[v]++; return `<div class="wk"><span><b style="font:700 19px var(--song)">${esc(a)}</b> <span style="color:var(--ink2);font-size:14px">${i % 2 ? '没读过' : '读过'}<br>原文“${esc(b)}”</span></span><span><svg width="176" height="20" viewBox="0 0 176 20" aria-label="8 遍里对了 ${ok} 遍" role="img" style="display:block;width:176px;margin:0 0 4px">${A.map((x, j) => `<circle cx="${11 + j * 22}" cy="10" r="7" class="${x[0] === b ? 'f-lv s-lv' : 'f-none s-zhu'}" stroke-width="2.5"/>`).join('')}</svg><span style="font:500 17px var(--song)">${top.slice(0, 3).map(x => `${esc(x[0])}${x[1] > 1 ? ` ×${x[1]}` : ''}`).join('，')}${top.length > 3 ? `，等 ${top.length} 种` : ''}</span></span><span><b style="color:var(--${['lv', 'zhu', 'ink2'][v]})">${['照实回答', '说不知道', '先放一边'][v]}</b>　<span style="color:var(--ink2);font-size:15px">每个字的把握 ${num(conf * 100, 0)}%</span></span></div>`; }).join(''); N({ a: c[0] + ' 道', b: c[1] + ' 道', c: c[2] + ' 道' }); s.say(c[1] ? '没读过的诗，它照样写得出来，听着也像，只是几遍各不相同。这种题就配上“我不确定”的示范。' : '这一批它全都知道。换一批试试。'); };
      const r = row(s); btn(r, '换一批诗', () => { off++; run(); }, 'go'); btn(r, '同样的题再问一轮', run); slider(s, { label: '温度', min: .2, max: 1.5, step: .1, value: 1, k: 'huang', fmt: x => num(x, 1), on: x => { tmp = x; run(); } }); s.say('正在取训练好的模型……'); s.onshow = () => LLM.mini().then(x => { m = x; w = x.writer(); run(); }, () => s.say('没能取到训练好的参数，请刷新再试。')); void $;
    },
    portions(el) {
      const { stage, view, S, nums, num, clamp } = LLM, D = [['一般对话', 'qing', 52.66, 974, 317.1], ['推理与工具', 'zhu', 21.19, 661.6, 301.9], ['代码', 'lv', 14.89, 753.3, 374.5], ['考试题', 'huang', 8.14, 297.8, 173.4], ['多语言', 'ink2', 3.01, 520.5, 289.7], ['长文章', 'ink', .11, 38135.6, 740.5]], f = [d => d[2], d => d[2] * d[3], d => d[2] * d[4]], Z = f.map(g => { const t = D.reduce((a, d) => a + g(d), 0); return D.map(d => g(d) / t); }), CP = ['按份数', '按全部词元', '只算答案的词元'];
      const s = stage(el, { wide: true, title: '同一份教材的三种算法', hint: 'Llama 3 最后一轮监督微调的配比，由论文表 7 的份数、平均长度和平均答案长度算出。' }); let k = 5;
      const v = view(s, { h: w => w < 640 ? 400 : 430, label: '三种算法下的占比', draw(w, h) { const sm = w < 640, bw = sm ? 58 : 130, X = [0, (w - bw) / 2, w - bw], H = h - 34 - 5 * 4, y = [0, 0, 0].map(() => []), o = []; Z.forEach((z, c) => { let q = 30; z.forEach((p, i) => { const hh = Math.max(2, p * H); y[c].push([q, hh]); q += hh + 4; }); }); const rib = []; for (const c of [0, 1]) D.forEach((d, i) => { const a = X[c] + bw, b = X[c + 1], m = (a + b) / 2, [p, q] = y[c][i], [r, t] = y[c + 1][i], on = i === k; rib.push(S.p(`M${a} ${p}C${m} ${p} ${m} ${r} ${b} ${r}L${b} ${r + t}C${m} ${r + t} ${m} ${p + q} ${a} ${p + q}Z`, 'f-' + d[1], 0, `opacity="${on ? .55 : .13}"`)); }); o.push(...rib); CP.forEach((t, c) => { o.push(S.t(c === 0 ? 0 : c === 1 ? w / 2 : w, 16, t, 'b' + (c === 1 ? ' mid' : c ? ' end' : '') + (sm ? ' sm' : ''))); D.forEach((d, i) => { const [q, hh] = y[c][i], tx = d[1] === 'huang' ? 'f-dk' : 'f-paper', p = num(Z[c][i] * 100, Z[c][i] < .1 ? 1 : 0) + '%'; o.push(S.r(X[c], q, bw, hh, 'f-' + d[1], i === k ? '' : 'opacity=".9"')); if (hh > 17) o.push(S.t(X[c] + bw / 2, q + hh / 2 + 5, sm ? p : `${d[0]} ${p}`, `mid sm b ${tx}`)); o.push(S.r(X[c], q - 2, bw, Math.max(hh + 4, 12), 'f-none', `${S.hit(i, d[0])} style="pointer-events:all;cursor:pointer"`)); }); }); return o.join(''); }, hit: Object.fromEntries(D.map((_, i) => [i, () => { k = i; up(); }])) });
      const N = nums(s, [['a', '按份数'], ['b', '按全部词元'], ['c', '只算答案的词元', 'er'], ['l', '平均一份多长']]), r = LLM.seg(s, { label: '看哪一类', opts: D.map((d, i) => [i, d[0]]), value: k, on: i => { k = i; up(); } });
      const up = () => { const d = D[k], p = c => num(Z[c][k] * 100, Z[c][k] < .1 ? 2 : 1) + '%'; r?.set?.(k); N({ a: p(0), b: p(1), c: p(2), l: num(d[3], 0) + ' 词元' }); v.draw(); s.say(['一般对话份数最多，又常常聊好几轮，所以按词元算占得更多。', '推理与工具每一份不长，按词元算反而缩小了。', '代码的答案最长，在真正算损失的地方，份额比份数还大。', '考试题又短又多，答案往往就一个选项，占的分量很轻。', '多语言的示范只占 3%，靠的是预训练时已经学会的底子。', '每 1000 份里只有 1 份是长文章，却吃掉了 5% 的词元。可它们几乎全是题目，对损失的贡献不到 0.3%。'][k]); }; up(); void clamp;
    }
  },
  code: { reject: `import random
random.seed(3)

def attempt(p, a, b):                       # 一个会算错的解题者：以概率 p 算对 a×b
    return a * b if random.random() < p else a * b + random.choice([-10, -1, 1, 10])

library = [("易", .9)] * 300 + [("中", .4)] * 300 + [("难", .05)] * 300

def build(K, cap):                          # 每题写 K 份，检查，每题最多收 cap 份
    book = []
    for level, p in library:
        a, b = random.randint(11, 99), random.randint(11, 99)
        good = [y for y in (attempt(p, a, b) for _ in range(K)) if y == a * b]
        book += [level] * min(cap, len(good))
    return book

print("K   每题最多  份数   难题占比")
for K in (1, 8, 30):
    for cap in (999, 1):
        book = build(K, cap)
        print(f"{K:<3} {'不限' if cap > 99 else cap:<7} {len(book):<6} {book.count('难') / len(book):.0%}")

print("难题至少中一次的机会，K=30：", round(1 - .95 ** 30, 2))` }
});
