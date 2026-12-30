LLM.chapter({
  id: 'wind', vol: 3, title: '开训前的风洞', topic: '读懂配置、消融实验与放大', ask: '正式训练只有一次机会。动手之前，怎么知道这套方案行得通？',
  html: String.raw`
<section class="part gut"><h2>先把图纸看懂</h2>
<div class="note"><p>从这一章起，到第 20 章，讲的都是一次预训练实际怎么做。数字全部来自公开的论文和开源模型，出处列在最后一章。</p></div>
<p>上一章定下了要造多大。接下来要把它写成一张图纸。打开任何一个开源模型的文件夹，里面都有一个几百字节的小文件，叫 config.json。整座塔长什么样，全在这十来个数里。</p>
<p>前面的章节已经把它们一个个讲过了，现在可以直接读。点一行，看它管哪一块；再拧一拧，看参数总数怎么跟着变：</p></section>
<figure data-viz="config"></figure>
<section class="part gut"><h2>参数是怎么数出来的</h2>
<p>把图纸上的数记作：词表 $V$，宽度 $d$，层数 $L$，提问的头 $h$ 个，键和值 $g$ 组，每个头宽 $c$，MLP 中间宽 $m$。</p>
<ul class="steps"><li><span>注意力有四张表。Q 和 O 要照顾全部 h 个头，K 和 V 只有 g 组：</span>$$2\,d\,(hc)+2\,d\,(gc)$$</li><li><span>MLP 用 SwiGLU，有三张表：展开、闸门、压回：</span>$$3\,d\,m$$</li><li><span>叠 L 层，再加上嵌入表。输出表如果不和它共用，就再算一张：</span>$$\pa{N}\approx L\bigl(2d(hc+gc)+3dm\bigr)+\underbrace{Vd}_{\text{嵌入}}+\underbrace{Vd}_{\text{输出}}$$</li></ul>
<p>剩下的零头是归一化的增益，每层几千个。上面的画面把零头也算进去了，和官方权重文件里数出来的总数一个不差。</p></section>
<section class="part gut"><h2>在小模型上吹风</h2>
<p>图纸上每个数都有好几种填法。要不要共用嵌入表？键值分几组？这些争论靠嘴说不清，只能试。可正式的那一次要用几百块显卡跑一个月，试不起。</p>
<p>造飞机的人遇到过同样的事。他们不会直接把整架飞机开上天，而是先做一个小模型，放进风洞里吹。清华和面壁智能在 2024 年训练 MiniCPM 时，干脆就把这一步叫作<dfn>模型风洞实验</dfn>。</p>
<p>规矩只有一条：<b>一次只改一样，其余全部不动</b>。同时改两样，成绩变好了，你不知道该谢谁；一好一坏互相抵消，你还会以为都没用。这种“拆掉一样看看会怎样”的做法叫<dfn>消融实验</dfn>（ablation）。</p>
<p>下面是真实的消融。写诗的小模型每次只拆一样，步数和数据完全相同，每种各换三个随机种子重练一遍：</p></section>
<figure data-viz="ablate"></figure>
<section class="part gut"><h2>差多少才算数</h2>
<p>同一套方案，只换一个随机种子，成绩也会有一点出入。这点出入就是尺子的刻度：两种方案的差距要是比它还小，就等于没有差距。上图里的竖带，画的就是原样重练三次的浮动范围。</p>
<p>还有一个更隐蔽的坑：<b>试验太短</b>。点开“拆掉注意力”那一行，300 步时几乎看不出差别，照这个结果，注意力就该删掉了。多练一会儿，真相才露出来。所以小试验要短，但不能短到那样零件还没来得及派上用场。</p>
<p>几个公开的数字，能看出大家在这件事上花了多大力气：</p>
<ul><li><b>FineWeb</b> 每改一条过滤规则，都单独训练一个 17 亿参数的小模型来裁判，每个读 280 亿词元。</li><li><b>DCLM</b> 为了比较各种清洗数据的办法，一共做了 416 次基线训练。</li><li><b>SmolLM3</b> 先在 10 亿参数上试零件，每次读 300 亿词元，再用 30 亿参数、1000 亿词元复核。正式那次读了 11.2 万亿，试验只有它的百分之一上下。</li></ul>
<p>举一个真实的结论。SmolLM3 的团队想知道，进门的嵌入表和出门的输出表要不要共用。共用时 12 亿参数；不共用是 14.6 亿，多出两成，成绩却几乎一样。如果把省下的参数拿去多叠几层，反而更好。于是定了：共用。</p></section>
<section class="part gut"><h2>小模型的经验，能直接搬过去吗</h2>
<p>有些能，有些不能。最不能照搬的，恰好是最要紧的那个数：学习率。第 15 章的表里，本站小模型用 3×10⁻³，Llama 3 405B 用 8×10⁻⁵，差了将近四十倍。原因可以从一个神经元推出来。</p>
<ul class="steps"><li><span>一个神经元收 n 个输入，把它们加权加起来：</span>$$z=\sum_{j=1}^{n}\pa{w_j}\,\da{x_j}$$</li><li><span>Adam 走一步，每个权重大约都挪 η，而且方向是商量好的，都朝着让损失变小的那边：</span>$$\Delta \pa{w_j}\approx-\eta\,\operatorname{sign}(\er{g_j})$$</li><li><span>于是输出一下子变了这么多，n 项全部同向，没有抵消：</span>$$|\Delta z|\approx\eta\sum_{j=1}^{n}|\da{x_j}|\;\propto\;\eta\,n$$</li><li><span>想让每一步对输出的影响和模型宽窄无关，隐藏层的学习率就要跟着宽度往下调：</span>$$\eta\;\propto\;\frac1n$$</li></ul>
<p class="read">宽度翻倍，等于多了一倍的人往同一个方向推，所以每个人只能出一半的力。</p>
<p>初始化也有类似的道理，只是那时的权重是随机的，正负会抵消，和只按 $\sqrt n$ 增长，所以初始值按 $1/\sqrt n$ 缩小。注意力的打分和最后的输出也各要除一下。把这几条一起改掉，叫<dfn>最大更新参数化</dfn>（μP）。它承诺的是：小模型上最好的学习率，搬到大模型上还是最好的。</p>
<p>来验证一下。四种宽度，八个学习率，两种做法，一共 64 次真实训练：</p></section>
<figure data-viz="width"></figure>
<section class="part gut"><h2>省下的是一整年</h2>
<p>提出 μP 的论文做过一次大的：在 4000 万参数的小模型上把学习率等设置调好，直接搬给 67 亿参数的 GPT-3 用，成绩超过了原来公布的版本。全部试验加起来，只花了正式训练 7% 的计算量。</p>
<p>也有人不改参数化，而是在几种规模上各找一次最佳学习率，画一条趋势线往外推。两条路的目的一样：别拿最贵的那次训练去试参数。</p></section>
<section class="part gut"><h2>考卷也要提前备好</h2>
<p>训练途中要不断考试，才知道走得对不对。可底座模型还不会答题，你问它“正确答案是 A 还是 B”，它多半接着往下编第五个选项。怎么考一个只会续写的模型？</p>
<p>不让它写，只看它更相信谁。把题目分别接上每个选项，让模型给这几段文字打分，看哪一段的概率最高：</p>
<div class="eq">$$\text{答案}=\arg\max_{k}\;\frac{1}{|c_k|}\sum_{t\in c_k}\ln\pr{p_\theta}(\da{x_t}\mid\da{x_{<t}})$$</div>
<p class="read">第 k 个选项里每个词元的 ln 概率取平均，谁高选谁。除以长度，是免得短的选项占便宜。</p>
<p>同一个办法考写诗的小模型。给它前两句，四个候选里选出真正的第三句：</p></section>
<figure data-viz="cloze"></figure>
<section class="part gut"><h2>从不离手的几套题</h2>
<p>MMLU、HellaSwag、ARC 这些常见的选择题考试，考底座时都可以这么算分。GSM8K 这类数学题要写过程，就在前面放几道带答案的例题，让它照着样子续写。</p>
<p>SmolLM3 每读 100 亿词元就自动存档、自动考一遍。一整套考下来约 1.5 个卡时，全程加起来接近 1 万卡时。</p>
<h3>起飞前清单</h3>
<div class="scroll wide"><table><thead><tr><th>检查什么</th><th>为什么</th></tr></thead><tbody>
<tr><td>每块显卡单独满载烤一遍</td><td>慢一块，全体都慢。SmolLM3 开训前就这样揪出了两块降频的卡</td></tr>
<tr><td>存档、断开、自动接着跑，真的演练一次</td><td>故障一定会来（第 18 章）。等坏了才发现存档读不回来，就晚了</td></tr>
<tr><td>考试全自动，提前跑通</td><td>人工一次次去跑，几个小时就没了，还容易漏</td></tr>
<tr><td>损失、梯度范数、吞吐、温度、显存都有曲线</td><td>出事时，线索就在这些曲线里（第 19 章）</td></tr>
<tr><td>旧存档及时搬走</td><td>一份就是几百 GB 到几 TB，盘满了训练就停</td></tr>
<tr><td>配置文件逐行再看一遍</td><td>写错一个数，几百块显卡白跑</td></tr></tbody></table></div>
<p>这张清单整理自 SmolLM3 公开的训练手册。都打上勾，就可以点火了。</p></section>
<section class="part gut"><h2>代码</h2><p>照着图纸数参数。四个开源模型，算出来的结果和官方权重文件逐个相同：</p><div class="wide" data-code="count"></div></section>`,
  sum: ['config.json 里十来个数就能画出整个模型，参数总数可以照着公式一个不差地数出来。', '正式训练前先在小模型上做消融：一次只改一样，差距超过随机种子的浮动才算数。', '学习率不能从小模型照搬，因为越宽的层，每一步对输出的推力越大。μP 把这个差别除掉，小模型上调好的设置就能直接用。'],
  quiz: { q: '你同时改了归一化和学习率，成绩提高了。接下来该怎么做？', opts: ['两样都留下，反正变好了', '把两样拆开，各自单独和原方案比一次', '换个随机种子重练一遍原方案就够了'], right: 1, why: '两样一起变，不知道是谁的功劳，也可能一个帮忙、一个捣乱。要各自单独比，再看两样一起用时有没有互相影响。换种子也有必要，但它只能告诉你浮动有多大。' },
  viz: {
    config(el) {
      const { stage, html, view, S, slider, seg, nums, num, clamp, range, $, $$ } = LLM, com = x => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ',');
      const M = {
        qwen: ['Qwen3-8B', { V: 151936, d: 4096, L: 36, h: 32, g: 8, c: 128, m: 12288, tie: false, th: 1000000, T: 40960 }, 8190735360, { norm: q => 2 * q.d + 2 * q.c }],
        smol: ['SmolLM3-3B', { V: 128256, d: 2048, L: 36, h: 16, g: 4, c: 0, m: 11008, tie: true, th: 5000000, T: 65536 }, 3075098624, { norm: q => 2 * q.d }],
        llama: ['Llama 3.1 8B', { V: 128256, d: 4096, L: 32, h: 32, g: 8, c: 0, m: 14336, tie: false, th: 500000, T: 131072 }, 8030261248, { norm: q => 2 * q.d }],
        olmo: ['OLMo 3 7B', { V: 100278, d: 4096, L: 32, h: 32, g: 32, c: 0, m: 11008, tie: false, th: 500000, T: 65536 }, 7298011136, { norm: q => 2 * q.d + (q.h + q.g) * (q.c || q.d / q.h) }],
        me: ['本站小模型', { V: 1157, d: 64, L: 2, h: 4, g: 4, c: 0, m: 256, tie: true, th: null, T: 25 }, 174272, { norm: q => 2 * q.d, mlp: 2, pos: 1 }]
      };
      const KEY = {
        V: ['vocab_size', '词表里有多少个词元（第 8 章）。嵌入表一行一个，所以这个数乘以 hidden_size，就是嵌入表的大小。', [8000, 262144, 256]],
        d: ['hidden_size', '每个词元用多少个数来表示（第 9 章），就是一直写的 d。它是每一张表的边长，拧它，所有色块一起变。', [256, 8192, 256]],
        L: ['num_hidden_layers', '叠多少层（第 11 章）。中间那一大片，每一条竖格就是一层，参数和它成正比。', [1, 96, 1]],
        h: ['num_attention_heads', '提问的头有几个（第 10 章）。', [1, 64, 1]],
        g: ['num_key_value_heads', '键和值分几组（第 11 章的 GQA）。比提问的头少，说明几个头共用一份。参数省得不多，主要是为了以后省缓存（第 30 章）。', [1, 64, 1]],
        c: ['head_dim', '每个头用多少个数。没写就是 hidden_size 除以头数。', [16, 256, 8]],
        m: ['intermediate_size', 'MLP 展开到多宽（第 11 章）。三张表都带着它，所以整个模型的参数，多数在 MLP 里。', [512, 32768, 256]],
        tie: ['tie_word_embeddings', '进门的嵌入表和出门的输出表要不要共用一张（第 9 章）。小模型里嵌入表占比大，多半共用。', null],
        th: ['rope_theta', '旋转位置编码的底数（第 9 章）。越大，最慢的指针转得越慢，能分清的距离越远。它不带来任何参数。', null],
        T: ['max_position_embeddings', '最多读多长。用旋转位置编码的模型，这里改大也不会多出参数，但真要读得懂，还得专门训练（第 20 章）。', null]
      };
      const s = stage(el, { wide: true, title: '一张图纸，一座塔', hint: '左边是真实的 config.json，点任意一行。右边的面积就是参数的多少，虚线框是官方原版的大小。' }); let id = 'qwen', q = { ...M.qwen[1] }, cur = 'd';
      const box = html('<div style="display:flex;flex-wrap:wrap;gap:18px 40px;align-items:flex-start"><div style="flex:1 1 310px;min-width:0"><div class="cfg"></div></div><div style="flex:1.7 1 420px;min-width:0"></div></div>'); s.view.append(box); const [F, P] = box.children;
      const parts = q => { const o = M[id][3], c = q.c || q.d / q.h, e = q.V * q.d, att = 2 * q.d * (q.h + Math.min(q.g, q.h)) * c, mlp = (o.mlp || 3) * q.d * q.m, nm = o.norm({ ...q, c }); return { e, att: att * q.L, mlp: mlp * q.L, nm: nm * q.L + q.d + (o.pos ? q.T * q.d : 0), out: q.tie ? 0 : e }; }, sum = p => p.e + p.att + p.mlp + p.nm + p.out;
      const file = $('.cfg', F); file.style.cssText = 'background:light-dark(#0f2a38,#071015);color:#dcebe9;border-radius:5px;padding:10px 0;font:14.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-x:auto';
      const paintFile = () => { file.innerHTML = '<div style="padding:2px 16px">{</div>' + Object.entries(KEY).filter(([k]) => !(k === 'c' && !q.c) && !(k === 'th' && !q.th)).map(([k, v]) => { const on = k === cur, ch = q[k] !== M[id][1][k]; return `<button type="button" data-k="${k}" aria-pressed="${on}" style="all:unset;box-sizing:border-box;display:block;width:100%;min-height:34px;padding:6px 16px 6px 34px;cursor:pointer;white-space:nowrap;${on ? 'background:#1f4152;box-shadow:inset 4px 0 0 #a9dcb8' : ''}">"${v[0]}": <b style="color:${ch ? '#ffb199' : '#f4d27a'}">${q[k]}</b>,</button>`; }).join('') + '<div style="padding:2px 16px">}</div>'; $$('button', file).forEach(b => { b.onclick = () => { cur = b.dataset.k; tune(); up(); }; b.onfocus = () => { b.style.outline = '2px solid #a9dcb8'; b.style.outlineOffset = '-2px'; }; b.onblur = () => { b.style.outline = ''; }; }); };
      const v = view(s, { into: P, h: w => w < 480 ? 300 : 410, label: '参数面积图', draw(w, h) {
        const p = parts(q), t = sum(p), off = M[id][2], full = w - 4, k = Math.min(.74 * full / off, full / t), W = t * k, O = off * k, y0 = 46, H = h - 92, seg = [['嵌入', p.e, 'lv', 'V d'], ['mid', p.att + p.mlp + p.nm, '', ''], ['输出', p.out, 'lv', 'V d']], tied = q.tie; let x = 2, o = '';
        const hot = { V: 'e o', d: 'e a m o', L: 'a m', h: 'a', g: 'a', c: 'a', m: 'm', tie: 'o e', th: '', T: '' }[cur].split(' '), op = z => hot.includes(z) ? 1 : .42;
        for (const [n, a, col] of seg) { const ww = a * k; if (n === 'mid') { const mh = H * p.mlp / a, ah = H - mh; o += S.r(x, y0, ww, mh, 'f-qing', `opacity="${op('m')}"`) + S.r(x, y0 + mh, ww, ah, 'f-huang', `opacity="${op('a')}"`); const n = Math.min(q.L, Math.floor(ww / 3)); if (n > 1) o += range(n - 1, i => S.l(x + ww * (i + 1) / n, y0, x + ww * (i + 1) / n, y0 + H, 's-stage', n > 60 ? .6 : 1)).join(''); if (ww > 90) { const c = q.c || q.d / q.h, qo = 2 * q.h * c, ka = 2 * Math.min(q.g, q.h) * c; o += S.t(x + ww / 2, y0 + mh / 2 + 5, `MLP　${num(p.mlp / t * 100, 0)}%`, 'mid b f-paper', 'style="paint-order:stroke;stroke:var(--qing);stroke-width:5px"') + (ah > 26 ? S.t(x + ww / 2, y0 + mh + ah / 2 + 5, `注意力　${num(p.att / t * 100, 0)}%`, 'mid b f-dk', 'style="paint-order:stroke;stroke:var(--huang);stroke-width:5px"') : ''); void qo; void ka; } } else if (a) { o += S.r(x, y0, ww, H, 'f-' + col, `opacity="${op(n === '嵌入' ? 'e' : 'o')}"`); if (ww > 14) o += S.t(Math.max(14, x + ww / 2), y0 + H + 20, n, 'mid sm b f-lv'); } x += ww; }
        o += S.t(2 + (p.e + (p.att + p.mlp + p.nm) / 2) * k, y0 + H + 20, `${q.L} 层`, 'mid sm b'); o += `<rect x="2" y="${y0 - 6}" width="${O.toFixed(1)}" height="${H + 12}" class="f-none s-ink" stroke-width="2" stroke-dasharray="6 5"/>` + S.t(clamp(2 + O, 90, w - 4), y0 - 14, `官方原版 ${LLM.cn(off, 1)}`, 'end sm b');
        return o + (tied ? S.t(2, h - 4, '嵌入表和输出表共用一张，所以右边没有绿块。', 'sm f-ink2') : ''); } });
      const N = nums(s, [['n', '算出来的参数总数', 'pa'], ['f', '官方权重文件里的'], ['b', '按 16 位存有多大']]), sg = seg(s, { label: '选一张图纸', opts: Object.entries(M).map(([k, m]) => [k, m[0]]), value: id, on: k => { id = k; q = { ...M[k][1] }; if ((cur === 'c' && !q.c) || (cur === 'th' && !q.th)) cur = 'd'; tune(); up(); } }); const slot = html('<div class="ctl" style="flex:1 1 300px"></div>'); s.ctl().append(slot); void sg;
      const tune = () => { slot.innerHTML = ''; const r = KEY[cur][2]; if (cur === 'tie') seg(s, { label: 'tie_word_embeddings', opts: [[true, 'true，共用'], [false, 'false，各用各的']], value: q.tie, on: x => { q.tie = x; up(); }, into: slot }); else if (r) { const [a, b, st] = id === 'me' ? [cur === 'L' ? 1 : cur === 'h' || cur === 'g' ? 1 : cur === 'V' ? 200 : 16, cur === 'L' ? 12 : cur === 'h' || cur === 'g' ? 16 : cur === 'V' ? 8000 : 1024, cur === 'V' || cur === 'd' || cur === 'm' ? 16 : 1] : r; slider(s, { label: KEY[cur][0], min: a, max: b, value: q[cur], log: cur !== 'L', step: 1, k: 'lv', fmt: x => com(snap(x, a, st)), into: slot, on: x => { q[cur] = snap(x, a, st); up(); } }); } };
      const snap = (x, a, st) => { const o = M[id][1][cur]; if (cur === 'h' || cur === 'g') { const p = 2 ** Math.round(Math.log2(x)); return p; } return Math.abs(x - o) / o < .02 ? o : Math.max(a, Math.round(x / st) * st); };
      const up = () => { paintFile(); v.draw(); const n = sum(parts(q)), off = M[id][2]; N({ n: com(n), f: com(off), b: n * 2 < 1e6 ? num(n * 2 / 1e3, 0) + ' KB' : num(n * 2 / 1e9, 1) + ' GB' }); s.say(KEY[cur][1] + (n === off ? '现在和官方一个不差。' : `现在是官方的 ${num(n / off, 2)} 倍。`)); }; tune(); up(); void $;
    },
    ablate(el) {
      const { stage, split, view, S, axes, seg, nums, need, num, clamp, range } = LLM, s = stage(el, { wide: true, title: '拆掉一样，看差多少', hint: '真实训练，各走 300 步。每个圆点是一个随机种子，短横是三次的平均，竖带是原样方案自己的浮动。点一行，右边看它的训练过程。' }), [A, B] = split(s, 'two w');
      const NAME = { full: '原样', pos: '拆掉位置表', att: '拆掉注意力', mlp: '拆掉 MLP', one: '只留 1 层', head: '4 个头并成 1 个', half: '宽度减半', wide: '宽度加半' }, WHY = {}; let D = null, cur = 'pos', m = 1;
      const ks = Object.keys(NAME), st = k => { const v = D[k].runs.map(r => r.at(-1)[m]), a = v.reduce((x, y) => x + y, 0) / v.length; return { v, a, lo: Math.min(...v), hi: Math.max(...v) }; };
      const v = view(s, { into: A, h: 8 * 44 + 46, label: '各种拆法的最终损失', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const L = w < 460 ? 116 : 148, all = ks.flatMap(k => st(k).v), a = Math.min(...all), b = Math.max(...all), x0 = Math.max(0, a - (b - a) * .08), x1 = b + (b - a) * .06, X = z => L + (z - x0) / (x1 - x0) * (w - L - 16), f = st('full'), pad = Math.max(2, 0); let o = S.r(X(f.lo) - pad, 6, X(f.hi) - X(f.lo) + 2 * pad, 8 * 44, 'f-lv', 'opacity=".28"'); const step = (b - a) > 3 ? 1 : (b - a) > 1 ? .5 : .2; for (let t = Math.ceil(x0 / step) * step; t <= x1; t += step) o += S.l(X(t), 6, X(t), 6 + 8 * 44, 's-rule', 1) + S.t(X(t), 8 * 44 + 26, num(t, step < .5 ? 1 : 1), 'mid sm f-ink2'); o += S.t(w - 2, 8 * 44 + 44, m === 1 ? '背过的诗，损失 →' : '没读过的诗，损失 →', 'end sm b'); ks.forEach((k, i) => { const y = 6 + i * 44, q = st(k), on = k === cur; o += `<g ${S.hit('pick:' + k, NAME[k])}>` + S.r(0, y, w, 43, on ? 'f-ink' : 'f-stage', on ? 'opacity=".09"' : 'opacity="0"') + S.t(8, y + 27, NAME[k], (on ? 'b' : '') + (w < 460 ? ' sm' : '')) + S.l(X(q.a), y + 9, X(q.a), y + 35, k === 'full' ? 's-lv' : 's-ink', 4) + q.v.map((z, j) => S.c(X(z), y + 22 + (j - 1) * 7, 5, k === 'full' ? 'f-lv s-paper' : 'f-zhu s-paper', 'stroke-width="1.5"')).join('') + '</g>'; }); return o; }, hit: { pick: k => { cur = k; up(); } } });
      const v2 = view(s, { into: B, h: 8 * 44 + 46, label: '训练过程', draw(w, h) { if (!D) return ''; if (cur === 'att' && m === 1 && PRE.long) { const G = PRE.long, avg = k => G[k][0].map((r, i) => [r[0], (r[1] + G[k][1][i][1]) / 2]), a = axes({ w, h, l: 34, x: [0, 1800], y: [0, 7.4], yt: [0, 2, 4, 6], xt: [0, 900, 1800], fx: x => x + ' 步', yl: '练久一点（两个种子平均）' }), P = k => S.path(avg(k).map(p => [a.X(p[0]), a.Y(p[1])])), e = avg('att').at(-1)[1], f = avg('full').at(-1)[1]; return a.svg + S.r(a.X(0), a.Y(7.4), a.X(300) - a.X(0), a.Y(0) - a.Y(7.4), 'f-ink', 'opacity=".07"') + S.t(a.X(300) + 6, a.Y(6.9), '短试验只看到这里', 'sm f-ink2') + S.l(a.X(0), a.Y(G.floor), a.X(1800), a.Y(G.floor), 's-ink2', 2, 'stroke-dasharray="6 5"') + S.t(a.X(720), a.Y(G.floor) + 17, `看不见前文，最低 ${num(G.floor, 2)}`, 'sm b halo') + S.p(P('full'), 's-lv f-none', 4) + S.p(P('att'), 's-zhu f-none', 4) + S.t(a.X(1800) - 4, a.Y(e) - 12, NAME.att, 'end b halo f-zhu') + S.t(a.X(1800) - 4, a.Y(f) - 9, '原样', 'end b halo f-lv'); } const mean = k => D[k].runs[0].map((r, i) => [r[0], D[k].runs.reduce((x, q) => x + q[i][m], 0) / 3]), S1 = D.full.runs[0].at(-1)[0], a = axes({ w, h, l: 34, x: [0, S1], y: [0, m === 1 ? 7.4 : 9], yt: m === 1 ? [0, 2, 4, 6] : [0, 2, 4, 6, 8], xt: [0, S1 / 2, S1], fx: x => x + ' 步', yl: '损失（三次平均）' }), P = k => S.path(mean(k).map(p => [a.X(p[0]), a.Y(p[1])])), e = mean(cur).at(-1), f = mean('full').at(-1); return a.svg + S.p(P('full'), 's-lv f-none', 4) + (cur === 'full' ? '' : S.p(P(cur), 's-zhu f-none', 4)) + S.t(a.X(S1) - 4, a.Y(f[1]) + (cur === 'full' || f[1] <= e[1] ? 20 : -10), '原样', 'end b halo f-lv') + (cur === 'full' ? '' : S.t(a.X(S1) - 4, a.Y(e[1]) + (f[1] <= e[1] ? -10 : 20), NAME[cur], 'end b halo f-zhu')); } });
      const N = nums(s, [['p', '参数', 'pa'], ['d', '比原样的损失', 'er'], ['j', '原样自己的浮动']]); seg(s, { label: '考哪些诗', opts: [[1, '背过的'], [2, '没读过的']], value: 1, on: x => { m = x; up(); } });
      const up = () => { v.draw(); v2.draw(); if (!D) return; const q = st(cur), f = st('full'), d = q.a - f.a, band = f.hi - f.lo; N({ p: LLM.cn(D[cur].size, 1), d: cur === 'full' ? '0' : (d > 0 ? '高 ' : '低 ') + num(Math.abs(d), 2), j: num(band, 2) }); s.say(cur === 'full' ? '这一行是参照。点别的行，看拆掉以后差多少。' : talk(cur, d, band)); };
      const talk = (k, d, band) => { const big = Math.abs(d) > band * 1.5, tail = m === 2 ? '没读过的诗，几种方案都考得很差：211 首太少，学不到能通用的规律，这张考卷分不出高下。' : ''; if (m === 2) return tail; return { pos: '看不出谁先谁后，只能靠前面有哪些字来猜。标点和停顿都摸不准位置，背诗自然慢得多。', att: PRE.long ? `奇怪，拆掉最要紧的零件，几乎没有差别？因为才走 300 步，大家都还在学“这个字后面常接什么”。看右图，练到 1800 步就分开了：原样降到 ${num((PRE.long.full[0].at(-1)[1] + PRE.long.full[1].at(-1)[1]) / 2, 2)}，它停在 ${num((PRE.long.att[0].at(-1)[1] + PRE.long.att[1].at(-1)[1]) / 2, 2)}。看不见前文，永远过不了 ${num(PRE.long.floor, 2)} 这条下限。` : '每个字只看得见自己和座位号。', mlp: '只会搬运，不会加工（第 11 章）。参数也少了一大块，所以这一项里混着两个原因。', one: '少一层，就少一次“先交流再消化”。同样的步数，记住的少一些。', head: '参数一个没少，只是从四种关系并成一种。', half: '参数只剩三分之一左右，背得慢。', wide: '参数多一倍，同样的步数背得更快。放大几乎总是有用，难的是同样的参数怎么排更划算。' }[k] + (big || k === 'att' ? '' : '不过这点差距和换个种子的浮动差不多大，不能下结论。'); };
      s.onshow = () => need('data/pre.js').then(() => { D = PRE.ablate; up(); }, () => s.say('没能取到训练记录，请刷新再试。')); s.say('正在取训练记录……'); void WHY; void clamp; void range;
    },
    width(el) {
      const { stage, split, view, S, axes, nums, btn, row, need, num, range, clamp } = LLM, s = stage(el, { wide: true, title: '同一个学习率，换一种宽度', hint: '每个点是一次真实的训练，走 160 步。圆圈标出每种宽度各自最好的学习率。拖动竖线，替四种宽度选同一个学习率。' }), [A, B] = split(s, 'two'), K = ['huang', 'lv', 'qing', 'zhu']; let D = null, x = 0;
      const at = (row, u) => { const l = D.lrs.map(z => Math.log2(z)), i = clamp(Math.floor(u - l[0]), 0, l.length - 2), f = clamp(u - l[i], 0, 1), a = row[i], b = row[i + 1]; return a == null || b == null ? null : a + (b - a) * f; }, best = row => row.reduce((b, v, i) => v != null && v < row[b] ? i : b, 0);
      const mk = (into, key, title) => view(s, { into, h: w => clamp(w * .82, 300, 400), label: title, draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const l = D.lrs.map(z => Math.log2(z)), lo = Math.min(...[...D.sp, ...D.mup].flat().filter(z => z != null)), y0 = lo - .35, top = Math.min(7, Math.max(...[...D.sp, ...D.mup].map(r => r[0])) + .5), a = axes({ w, h, l: 34, r: 12, x: [l[0], l.at(-1)], y: [y0, top], yt: range(12, i => i).filter(t => t > y0 && t < top), xt: l.filter((_, i) => i % 2 === 0), fx: z => '2' + LLM.sup(z), yl: title }), cl = z => Math.min(z ?? 99, top); let o = a.svg + S.l(a.X(x), a.Y(y0), a.X(x), a.Y(top), 's-ink dash', 2); D[key].forEach((r, i) => { o += S.p(S.path(r.map((z, j) => [a.X(l[j]), a.Y(cl(z))])), `s-${K[i]} f-none`, 3.5) + r.map((z, j) => S.c(a.X(l[j]), a.Y(cl(z)), 3.5, 'f-' + K[i])).join(''); }); D[key].forEach((r, i) => { const b = best(r); o += S.c(a.X(l[b]), a.Y(r[b]), 8, `f-paper s-${K[i]}`, 'stroke-width="4"'); }); D.ds.forEach((d, i) => { const z = w - 12 - (3 - i) * 46 - 26; o += S.c(z - 8, 9, 5, 'f-' + K[i]) + S.t(z, 13, d, 'sm b'); }); o += S.t(w - 12 - 3 * 46 - 42, 13, '宽', 'end sm'); return o + S.knob(a.X(x), a.Y(top) + 10, 'ink', 'x', '学习率'); }, drag: { x: move, bg: move }, key: (_, d) => { x = clamp(x + d * .25, Math.log2(D.lrs[0]), Math.log2(D.lrs.at(-1))); up(); } });
      function move(X, _, __, ___) { if (!D) return; const w = v1.w, l = D.lrs.map(z => Math.log2(z)); x = clamp(l[0] + (X - 34) / (w - 46) * (l.at(-1) - l[0]), l[0], l.at(-1)); up(); }
      const v1 = mk(A, 'sp', '普通做法：损失'), v2 = mk(B, 'mup', 'μP：损失'), N = nums(s, [['x', '选中的学习率'], ['a', '普通做法，宽 128 的损失', 'er'], ['b', 'μP，宽 128 的损失', 'er']]), r = row(s); btn(r, '用最小模型挑出的学习率', () => { if (!D) return; x = Math.log2(D.lrs[best(D.sp[0])]); up(); s.say(note()); }, 'go');
      const note = () => { const i = best(D.sp[0]), j = best(D.sp[3]), k = best(D.mup[0]), n = best(D.mup[3]), gap = (row, a) => row[a] == null ? null : row[a] - row[best(row)]; const g1 = gap(D.sp[3], i), g2 = gap(D.mup[3], k); return `普通做法里，最好的学习率随宽度往左移：宽 16 是 2${LLM.sup(Math.log2(D.lrs[i]))}，宽 128 变成 2${LLM.sup(Math.log2(D.lrs[j]))}，照搬小模型的设置，大模型会多亏 ${g1 == null ? '到发散' : num(g1, 2)}。μP 里两者${k === n ? '落在同一个位置' : `只差 ${Math.abs(k - n)} 格`}，照搬${g2 < .005 ? '一点也不吃亏' : '只多亏 ' + num(g2, 2)}。`; };
      const up = () => { v1.draw(); v2.draw(); if (!D) return; const a = at(D.sp[3], x), b = at(D.mup[3], x); N({ x: num(2 ** x, 2 ** x < .01 ? 4 : 3), a: a == null ? '发散' : num(a, 2), b: b == null ? '发散' : num(b, 2) }); };
      s.onshow = () => need('data/pre.js').then(() => { D = PRE.width; x = Math.log2(D.lrs[best(D.sp[0])]); up(); s.say(note()); }, () => s.say('没能取到训练记录，请刷新再试。')); s.say('正在取训练记录……');
    },
    cloze(el) {
      const { stage, html, seg, btn, row, nums, num, esc, $, $$ } = LLM, s = stage(el, { wide: true, title: '不用它开口，也能考它', hint: '前两句是题目，四个候选里有一句是原诗的下一句。横条越长，模型越相信。数字是平均每个字的 ln 概率，现场算的。' }); let M = null, held = false, k = 0, Q = null, seed = 1;
      const box = html('<div></div>'); s.view.append(box); const lines = p => p.text.split(/[，。]/).filter(Boolean), pool = () => (held ? POEMS.held : POEMS.train).filter(p => lines(p)[0].length === 5);
      const make = i => { const L = pool(), p = L[(i * 37 + 11) % L.length], R = NN.rng(i * 97 + (held ? 5 : 3)), l = lines(p), all = L.filter(q => q !== p), c = [l[2]]; while (c.length < 4) { const z = lines(all[R.int(all.length)])[2]; if (!c.includes(z)) c.push(z); } const o = c.map(z => [R(), z]).sort((a, b) => a[0] - b[0]).map(z => z[1]); return { p, stem: l[0] + '，' + l[1] + '。', o, ans: o.indexOf(l[2]) }; };
      const score = q => q.o.map(z => { const a = POEMS.encode(POEMS.END + q.stem + z + '，'), n = a.length, e = []; M.loss(a.slice(0, -1), a.slice(1), e); return -e.slice(n - 1 - 6).reduce((x, y) => x + y, 0) / 6; }), pick = v => v.indexOf(Math.max(...v));
      const N = nums(s, [['g', '它选的'], ['r', '这一题'], ['t', '40 题的正确率', 'pr']]), r = row(s); btn(r, '下一题', () => { k++; show(); }, 'go'); btn(r, '连考 40 题', () => { if (!M) return; let ok = 0; const n = 40; let i = 0; const go = () => { const t = performance.now(); while (i < n && performance.now() - t < 30) { const q = make(100 + i); ok += pick(score(q)) === q.ans; i++; } N({ t: num(ok / i * 100, 0) + '%' }); if (i < n && el.isConnected) setTimeout(go, 0); else s.say(held ? `没读过的诗，40 题对了 ${ok} 题。闭眼瞎猜平均也能对 10 题，所以它基本没学到“什么样的句子接得上”。` : `背过的诗，40 题对了 ${ok} 题。注意，这恰好就是“考题混进了训练数据”的样子：分数很高，却说明不了它会写诗。`); }; go(); });
      seg(s, { label: '拿什么诗出题', opts: [[false, '背过的'], [true, '没读过的']], value: false, on: x => { held = x; k = 0; N({ t: '—' }); show(); } });
      const show = () => { if (!M) return; Q = make(k); const v = score(Q), g = pick(v), lo = Math.min(...v, -9); N({ g: 'ABCD'[g], r: g === Q.ans ? '对' : '错' }); box.innerHTML = `<p class="brush" style="font-size:30px;line-height:1.4;margin:0 0 14px">${esc(Q.stem)}<span style="border-bottom:2px solid var(--ink);display:inline-block;min-width:5em">&nbsp;</span></p>` + Q.o.map((z, i) => `<div class="wk"><span style="font:700 21px var(--song)">${'ABCD'[i]}　${esc(z)}</span><span style="height:22px;background:light-dark(#13222b14,#e8f0ed1c);border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:${num(Math.max(2, (1 - v[i] / lo) * 100), 1)}%;background:var(--huang)"></i></span><span style="font-variant-numeric:tabular-nums">${num(v[i], 2)}${i === g ? ' <b>选它</b>' : ''}${i === Q.ans ? ' <b class="k-pa">原句</b>' : ''}</span></div>`).join(''); s.say(held ? `出自《${esc(Q.p.title)}》，模型没读过。四个分数往往都很低，差别也小，它在猜。` : `出自《${esc(Q.p.title)}》，模型背过。原句的分数远高于其他三句。`); };
      s.say('正在取训练好的模型……'); s.onshow = () => LLM.mini().then(m => { M = m; show(); }, () => s.say('没能取到训练好的参数，请刷新再试。')); void $; void $$; void seed;
    }
  },
  code: { count: `# 各字段的含义见正文。None 表示配置里没写，等于 宽度 ÷ 头数
models = {   # 词表, 宽度, 层数, 头, 键值组, 每头宽, MLP宽, 共用嵌入, 官方文件里的总数
    "Qwen3-8B":     (151936, 4096, 36, 32,  8,  128, 12288, False, 8190735360),
    "SmolLM3-3B":   (128256, 2048, 36, 16,  4, None, 11008, True,  3075098624),
    "Llama 3.1 8B": (128256, 4096, 32, 32,  8, None, 14336, False, 8030261248),
    "OLMo 3 7B":    (100278, 4096, 32, 32, 32, None, 11008, False, 7298011136),
}

def count(name, V, d, L, h, g, c, m, tie):
    c = c or d // h
    att = 2 * d * h * c + 2 * d * g * c             # Q、O 照顾所有头，K、V 只有 g 组
    mlp = 3 * d * m                                 # SwiGLU 有三张表
    norm = 2 * d                                    # 每层两次归一化，各 d 个增益
    if name.startswith("Qwen3"): norm += 2 * c      # Qwen3 给 Q、K 也加了归一化
    if name.startswith("OLMo"):  norm += (h + g) * c
    return L * (att + mlp + norm) + d + V * d * (1 if tie else 2)

for name, (*cfg, official) in models.items():
    n = count(name, *cfg)
    print(f"{name:13s}{n:>14,}  官方 {official:>14,}  {'一致' if n == official else '不一致'}")` }
});
