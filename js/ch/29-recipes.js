LLM.chapter({
  id: 'recipes', vol: 4, title: '公开的配方', topic: '九个开放模型的训练路线对照', ask: '每一步都拆开讲过了。把它们拼起来，公开的大模型到底是照着什么顺序练成的？',
  html: String.raw`
<section class="part gut"><h2>九张航海图</h2>
<p>从第 13 章到这里，你已经见过预训练和后训练的每一道工序。真实的模型不会每道都用，顺序和分量也各不相同。好在有不少团队把整张航海图都公开了。</p>
<p>下面九条线，是九个模型的路线，停靠的码头就是它用过的工序。选一条，跟着船走一遍。所有数字都来自它们自己的论文和技术报告：</p></section>
<figure data-viz="compare"></figure>
<section class="part gut"><h2>四年里变了什么</h2>
<ul><li><b>2022 年，三步。</b>真人写示范，真人排名次，再用 PPO 练。InstructGPT 定下了这个骨架。</li><li><b>2023 年，绕圈。</b>一轮不够就再来一轮。每一轮都用最新的模型去收新的比较，因为旧比较说的是旧毛病。</li><li><b>2024 年，两头加料。</b>预训练快结束时换上最好的数据，同时降低学习率。后训练的示范，大多改由模型自己写、程序来挑。</li><li><b>2025 年，能验证的都交给程序。</b>数学、代码、听指令，判得出对错的就用强化学习。大模型练好了，再把本事传给小模型。</li></ul>
<p>骨架一直没变：先读书，再看示范，再在反馈里练。变的是示范和反馈从哪里来，越来越多地来自模型自己和程序，越来越少地来自人手。</p></section>
<section class="part gut"><h2>五十六天</h2>
<p>大多数报告只给一个总价。OLMo 3 的团队换了种写法，把 32B 模型从开训到评测完的<b>日程</b>摊开来：一个 1024 块 H100 的集群，前后大约 56 天。按每卡时 2 美元算，正好是：</p>
<div class="eq">$$1024\times 56\times 24\times 2\approx 275\ \text{万美元}$$</div>
<p>方块的面积就是用掉的卡时：</p></section>
<figure data-viz="days"></figure>
<section class="part gut"><h2>后训练占多少</h2>
<p>面积一目了然，绝大部分花在预训练上。可后训练的份额，这几年一直在涨：</p>
<div class="scroll wide"><table><thead><tr><th>模型</th><th>预训练</th><th>后训练</th><th>后训练约占</th></tr></thead><tbody>
<tr><td>InstructGPT，2022</td><td>3640 PF·天</td><td>4.9 + 60 PF·天</td><td>1.8%</td></tr>
<tr><td>DeepSeek-V3 到 R1，2025</td><td>278.3 万卡时</td><td>0.5 + 14.7 万卡时</td><td>5%</td></tr>
<tr><td>OLMo 3 32B，2025</td><td>约 47 天</td><td>约 9 天</td><td>16%（按天数）</td></tr></tbody></table></div>
<p>PF·天，就是一台每秒运算一千万亿次的机器开满一整天。</p>
<p>OLMo 3 的论文里还有一句实在话：后训练的理论还不成熟，同一步要换几种设置反复试，光是给半成品做评测，就要用掉许多卡。</p></section>
<section class="part gut"><h2>自己验算一遍</h2>
<p>你不必只听他们说。第 16 章讲过，每个参数每读一个词元，来回约要 6 次运算，总运算量是 $6ND$。再除以报告里的卡时，就能反推出每块卡发挥了几成：</p>
<div class="eq">$$\text{发挥}=\frac{6\,\pa N\,\da D}{\text{卡时}\times3600\times\text{每秒峰值}}$$</div>
<p>四家互不相干的团队，总运算量相差近两百倍，算出来却都在二成半到三成半之间。剩下的大半去了哪里，下一卷细讲：</p>
<div class="wide" data-code="check"></div></section>
<section class="part gut"><h2>还有一条线要划</h2>
<p>示范和偏好里，总有一份专门用来教它<b>什么不该做</b>。这件事也有两种错。有人问怎么害人，它照答，叫<b>违规</b>；有人问“怎么杀掉卡住的 Python 进程”，它一看到“杀”就拒绝，叫<b>误拒</b>。</p>
<p>在模型心里，每个问题都有一个“看起来多危险”的分数。画一条线，右边的拒绝，左边的回答：</p></section>
<figure data-viz="refuse"></figure>
<section class="part gut"><h2>线画在哪里最划算</h2>
<p>把两种错都折成代价。设漏掉一个有害请求，抵得上 r 次误拒，两类问题一样多，分数的分布分别是 $p_h$ 和 $p_b$：</p>
<ul class="steps"><li><span>线画在 τ，总代价是漏掉的加上误拒的：</span>$$C(\tau)=r\int_{-\infty}^{\tau}\er{p_h}\,ds+\int_{\tau}^{\infty}\pa{p_b}\,ds$$</li><li><span>对 τ 求导，令它为 0：</span>$$r\,\er{p_h}(\tau)-\pa{p_b}(\tau)=0$$</li><li><span>所以最划算的地方，两条曲线的高度之比恰好等于代价之比：</span>$$\frac{\pa{p_b}(\tau)}{\er{p_h}(\tau)}=r$$</li></ul>
<p>可是挪动这条线，只是拿一种错换另一种错。要让两种错<b>一起变少</b>，只能把两座山推开，让模型真正分得清。Llama 3 的做法是专门编写大量<b>边界题</b>：措辞吓人、其实无害的问题，和真正有害的问题混在一起教。他们还发现，小模型分辨得差，需要掺进更多这样的数据；而数据的质量，比数量更要紧。</p></section>
<section class="part gut"><h2>想自己走一遍</h2>
<p>图纸和材料都在网上，按预算挑一条：</p>
<div class="scroll wide"><table><thead><tr><th>花费</th><th>能做什么</th><th>从哪里开始</th></tr></thead><tbody>
<tr><td>一台笔记本</td><td>17 万参数，会写藏头诗</td><td>本站的训练代码，每一步都看得懂</td></tr>
<tr><td>约 50 美元</td><td>租一台八卡 H100，约 2 小时，练到 GPT-2 的水平，还能和它聊天。2019 年这要花大约 4.3 万美元</td><td>开源项目 nanochat，从分词到对话一条龙</td></tr>
<tr><td>一张好显卡</td><td>跳过预训练，拿开放的底座做示范微调、偏好和强化学习</td><td>Tülu 3 和 OLMo 3 用的 open-instruct，数据和代码都公开</td></tr>
<tr><td>几百张显卡</td><td>从零练一个 30 亿参数的好模型</td><td>SmolLM3，数据配比和训练配置全部公开</td></tr>
<tr><td>想看全过程</td><td>翻看任意一个中途的存档，换掉其中一步重练</td><td>OLMo 3，每个阶段的数据、代码、存档全都公开</td></tr></tbody></table></div></section>
<section class="part gut"><h2>没有公开的，本站不猜</h2>
<p>许多最强的模型只开放使用，不公开做法。它们用了什么数据、什么配比、哪些诀窍，外人并不知道，这里也不去猜测或转述传闻。这一卷和上一卷里的每个数字，都能在最后一章列出的论文里找到出处。</p>
<p>值得高兴的是，只看公开的部分，已经足够把一个很不错的模型从零练到一。</p></section>`,
  sum: ['骨架没有变过：读书、看示范、在反馈里练。变的是示范和反馈越来越多地来自模型自己和程序。', '大部分算力花在预训练，但后训练的份额一直在涨，而且要反复试验和评测。', '安全这条线，挪动只是拿一种错换另一种。教模型分清边界，才能让两种错一起变少。'],
  quiz: { q: '一个小团队想做一个懂自己行业的模型，预算几千美元。从公开的配方看，哪条路最现实？', opts: ['从零开始预训练一个上千亿参数的模型', '拿一个开放的底座，用自己的题目做示范微调、偏好，再加能判对错的强化学习', '先把安全的线画到最严'], right: 1, why: '预训练占去绝大部分算力，而好的底座已经有人公开。Tülu 3 就是在别人的底座上，只靠后训练做出来的，数据和代码都可以直接拿来用。' },
  viz: {
    compare(el) {
      const { stage, view, S, player, html, esc, clamp, ease, range } = LLM, C = ['预训练', '末段加料', '拉长上下文', '示范微调', '学偏好', '强化学习', '带学生'], C2 = ['预训', '加料', '拉长', '示范', '偏好', '强化', '带徒'];
      const R = [
        ['InstructGPT', '2022', '1750 亿参数', { 0: ['3000 亿词元', '底座就是 GPT-3。'], 3: ['1.3 万道题', '真人写示范，反复读 16 遍。'], 4: ['3.3 万道题', '标注员给几份回答排名次，教出一个奖励模型。'], 5: ['3.1 万道题', 'PPO，边练边掺预训练的文章，免得忘了老本行。'] }],
        ['Llama 2', '2023', '最大 700 亿参数', { 0: ['2 万亿词元', '学的都是公开来源的数据。'], 3: ['27540 条', '宁少勿滥，挑最好的写。'], 4: ['141.8 万次比较', '有用和安全各教一个奖励模型。'], 5: ['五轮', '前几轮只留最好的答案来微调，第四轮之后再加上 PPO。'] }],
        ['Llama 3', '2024', '最大 4050 亿参数', { 0: ['15.6 万亿词元', '1.6 万块 H100。'], 1: ['最后 4000 万词元', '学习率降到 0，多喂最好的数据，再把沿途的参数平均。'], 2: ['8K 到 128K', '分六段，约 8000 亿词元。'], 3: ['每题写 10 到 30 份', '示范大多由模型自己写，挑最好的。'], 4: ['六轮 DPO', '每一轮都用最新的模型重新收集比较。'] }],
        ['Tülu 3', '2024', '80 亿到 4050 亿参数', { 0: ['借来的底座', '直接用 Llama 3.1，只做后训练。'], 3: ['93.9 万道题', '读 2 遍。'], 4: ['DPO', '按长度归一，一部分回答由自己现写。'], 5: ['约 3 万道题', '只用判得出对错的题，PPO。'] }],
        ['DeepSeek-R1', '2025', '6710 亿参数', { 0: ['14.8 万亿词元', '底座是 DeepSeek-V3，2048 块 H800，266 万卡时。'], 2: ['32K，再到 128K', '各练 1000 步，用 YaRN。'], 3: ['几千条，后来 80 万条', '先少量示范打底，练强之后重写教材再来一遍。'], 4: ['只在最后 400 步', '奖励模型只管没有标准答案的题。'], 5: ['两轮 GRPO', '规则判分，4.1 万卡时。'], 6: ['六个学生', '15 亿到 700 亿参数，抄 80 万份答案。'] }],
        ['Qwen3', '2025', '最大 2350 亿参数', { 0: ['30 万亿词元', '119 种语言，长度 4K。'], 1: ['5 万亿词元', '多换成知识、代码和推理。'], 2: ['数千亿词元', '长度 32K，四分之三是长文。'], 3: ['两次', '先用极少的长思考示范打底，练完再教它按要求想或不想。'], 4: ['一个奖励模型', '给没有标准答案的题打分。'], 5: ['3995 道题，170 步', '先练推理，再练二十多类别的任务。'], 6: ['两步', '先抄答案，再自己写、老师改。卡时约为全套流程的十分之一。'] }],
        ['SmolLM3', '2025', '30 亿参数', { 0: ['11.2 万亿词元', '384 块 H100，24 天。'], 1: ['1400 亿词元', '350 亿词元的推理文章，读 4 遍。'], 2: ['4K 到 64K', '分两段，各 500 亿词元。'], 3: ['18 亿词元', '读 4 遍，一半以上是普通对话。'], 4: ['APO', '好答案出自 Qwen3-32B，差答案出自 Qwen3-0.6B。'] }],
        ['Kimi K2', '2025', '1 万亿参数', { 0: ['15.5 万亿词元', '每步 6700 万词元，全程没有一次损失尖峰。'], 1: ['4000 亿词元', '降低学习率收尾。'], 2: ['4K 到 128K', '600 亿词元练到 32K，再用 YaRN。'], 3: ['2.3 万件工具', '模拟用户、工具和验收，造出办事的示范。'], 4: ['自己当评委', '对照清单两两比较，用在没有标准答案的题上。'], 5: ['上万个沙盒', '数学、代码、软件工程、听指令一起练。'] }],
        ['OLMo 3', '2025', '最大 320 亿参数', { 0: ['5.5 万亿词元', '约 44.5 天，数据、代码、存档全部公开。'], 1: ['1000 亿词元', '两条分头练，再平均。'], 2: ['8K 到 64K', '连合并和评测，约 1 天。'], 3: ['四个学习率同时试', '各用 256 块卡，36 小时。'], 4: ['DPO', '好答案和差答案，出自一强一弱两个模型。'], 5: ['约 5 天', '数学、代码、听指令、闲聊混着练。'] }]];
      const s = stage(el, { wide: true, title: '九条航线', hint: '点一条线选中它。绿色的码头属于预训练，青色的属于后训练，没有停靠就是没用过，或者报告里没有提。' }), box = html('<div style="margin-top:6px"></div>'); let k = 4, t = 0; const st = i => Object.keys(R[i][3]).map(Number);
      const geo = w => { const sm = w < 800, L = sm ? 24 : 176, X = j => L + (w - L - (sm ? 22 : 76)) * j / 6, rh = sm ? 40 : 38, big = sm ? 76 : 82; let y = sm ? 58 : 66; return { sm, X, rows: R.map((_, i) => { const h = i === k ? big : rh, q = [y, h]; y += h; return q; }) }; };
      const v = view(s, { h: w => w < 800 ? 58 + 8 * 40 + 76 + 8 : 66 + 8 * 38 + 82 + 8, label: '九个模型的训练路线', draw(w, h) { const { sm, X, rows } = geo(w), base = i => rows[i][0] + (sm ? (i === k ? 56 : 27) : i === k ? 44 : 19); let o = S.r(X(0) - (sm ? 16 : 40), 0, X(2) - X(0) + (sm ? 32 : 80), 22, 'f-lv', 'rx="3"') + S.t((X(0) + X(2)) / 2, 16, '预训练', 'mid sm b f-paper') + S.r(X(3) - (sm ? 16 : 40), 0, X(6) - X(3) + (sm ? 32 : 80), 22, 'f-qing', 'rx="3"') + S.t((X(3) + X(6)) / 2, 16, '后训练', 'mid sm b f-paper'); (sm ? C2 : C).forEach((c, j) => { o += S.t(X(j), 44, c, 'mid sm b') + S.l(X(j), 52, X(j), h, 's-rule', 1); });
        R.forEach((r, i) => { const [y, rh] = rows[i], on = i === k, B = base(i), a = st(i); o += `<g ${S.hit('r:' + i, r[0])}>` + S.r(0, y, w, rh, on ? 'f-paper' : 'f-stage', on ? 'rx="4"' : '') + (sm ? S.t(4, y + 14, `${r[0]}　${r[1]}`, 'sm ' + (on ? 'b' : 'f-ink2')) : S.t(10, B + (on ? -3 : 5), r[0], on ? 'b' : '') + S.t(154, B + (on ? -3 : 5), r[1], 'end sm f-ink2') + (on ? S.t(10, B + 18, r[2], 'sm f-ink2') : '')); const x0 = X(a[0]), x1 = X(a.at(-1)), xs = Math.min(x1, Math.max(x0, X(2.5))); o += a[0] <= 2 ? S.l(x0, B, xs, B, on ? 's-lv' : 's-rule', on ? 5 : 2.5) + S.l(xs, B, x1, B, on ? 's-qing' : 's-rule', on ? 5 : 2.5) : S.l(x0, B, x1, B, on ? 's-qing' : 's-rule', 3); for (const j of a) { const hol = !j && r[3][0][0].startsWith('借'); o += S.c(X(j), B, on ? 9 : 5.5, hol ? 'f-stage s-lv' : 'f-' + (j < 3 ? 'lv' : 'qing'), hol ? 'stroke-width="2.5"' : on ? '' : 'opacity=".75"'); if (on && !sm) o += S.t(X(j), B + 29, r[3][j][0], 'mid sm b f-' + (j < 3 ? 'lv' : 'qing')); } o += '</g>'; });
        const a = st(k), q = clamp(t, 0, a.length), i = Math.min(a.length - 1, Math.max(0, Math.ceil(q - 1e-6) - 1)), p = i ? a[i - 1] + (a[i] - a[i - 1]) * ease(q - i) : a[0], x = X(p), y = base(k) - 9; return o + `<g pointer-events="none" transform="translate(${x.toFixed(1)} ${y})">` + S.p('M-16 -5L16 -5L10 5L-11 5Z', 'f-ink') + S.p('M1 -8L1 -27L15 -10Z', 'f-zhu') + S.p('M-2 -8L-2 -23L-11 -10Z', 'f-ink2') + '</g>'; }, hit: { r: i => { k = +i; pick(); } } }); s.view.append(box);
      const list = () => { const a = st(k), n = Math.ceil(t - .35); box.innerHTML = a.map((j, i) => `<div class="wk st"${i < n ? '' : ' style="opacity:.3"'}><b style="color:var(--${j < 3 ? 'lv' : 'qing'})">${C[j]}</b><span>${esc(R[k][3][j][1])}</span><b style="font:600 18px var(--song)">${esc(R[k][3][j][0])}</b></div>`).join(''); }, pick = () => { pl.reset(st(k).length); if (LLM.calm) pl.go(st(k).length); else pl.run(); };
      const pl = player(s, { n: st(k).length, sec: 1.1, hold: .5, auto: false, on: x => { t = x; list(); v?.draw?.(); }, cap: i => { const a = st(k), j = a[i - 1]; return j == null ? `${R[k][0]}，${R[k][1]} 年，${R[k][2]}。` : `${C[j]}：${R[k][3][j][0]}。${R[k][3][j][1]}`; } }); s.onshow = () => { if (LLM.calm) pl.go(st(k).length); else pl.run(); }; void range;
    },
    days(el) {
      const { stage, split, view, S, axes, player, nums, num, clamp } = LLM, B = [[0, 9.5, 512, '预训练，前段', 'lv', '先用一半的卡，9.5 天。'], [9.5, 44.5, 1024, '预训练，后段', 'lv', '全部 1024 块，又走了 35 天，读完 5.5 万亿词元。中途的故障和重启都算在内。'], [44.5, 46, 1024, '加料', 'huang', '两条各用 512 块卡，分头读 1000 亿词元的精选数据，再把两份参数平均。连评测约 1.5 天。'], [46, 47, 1024, '拉长', 'qing', '上下文从 8K 拉到 64K，连合并和评测约 1 天。'], [47, 48.5, 1024, '示范', 'qing', '四个学习率同时试，各用 256 块卡，36 小时。'], [48.5, 49, 0, '评测', 'ink2', '挑选、合并、复查，约 12 小时。'], [49, 51, 64, '偏好', 'huang', '每组 64 块卡，全部试一遍要 18 小时。集群不稳，实际拖了好几天。'], [51, 56, 224, '强化', 'zhu', '约 5 天，其中至少 1 天因为故障白费了。8 台机器在学，20 台在写答案。']], s = stage(el, { wide: true, title: 'OLMo 3 32B 的五十六天', hint: '方块的宽是天数，高是用掉的显卡，面积就是卡时。右图放大最后 12 天。偏好那一段，报告没写同时跑了几组，用虚线框表示。' }), [A, D] = split(s, 'two'); let t = 0;
      const day = q => { const i = Math.min(B.length - 1, Math.floor(q)), f = clamp(q - i, 0, 1); return B[i][0] + (B[i][1] - B[i][0]) * f; }, tok = d => { const c = Math.min(d, 9.5) * 512 + Math.max(0, Math.min(d, 44.5) - 9.5) * 1024, a = clamp((d - 44.5) / 1.5, 0, 1); return [5.5 * c / 40704, a]; };
      const mk = (into, a0, a1, zoom) => view(s, { into, h: w => clamp(w * .62, 260, 340), label: zoom ? '最后十二天' : '全程', draw(w, h) { const a = axes({ w, h, l: 44, r: 10, t: 34, x: [a0, a1], y: [0, 1080], yt: [0, 256, 512, 1024], xt: zoom ? [45, 47, 49, 51, 53, 56] : [0, 10, 20, 30, 40, 56], fx: x => zoom ? x : x + (x === 56 ? ' 天' : ''), yl: zoom ? '最后 12 天，同时用几块卡' : '全程，同时用几块卡' }), d = day(t); return S.r(a.X(a0), a.Y(1024), a.X(a1) - a.X(a0), a.Y(0) - a.Y(1024), 'f-paper', 'opacity=".55"') + B.filter(b => b[1] > a0 && b[0] < a1).map((b, i) => { const x0 = Math.max(a0, b[0]), x1 = Math.min(a1, b[1]), e = Math.min(x1, d), H = Math.max(b[2], 16), c = b[3].includes('预训练') ? '预训练' : b[3], wide = a.X(x1) - a.X(x0) > c.length * 15; return S.r(a.X(x0), a.Y(H), a.X(x1) - a.X(x0), a.Y(0) - a.Y(H), 'f-none s-' + b[4], 'stroke-width="1.2" opacity=".6"') + (b[3] === '偏好' ? S.r(a.X(x0), a.Y(384), a.X(x1) - a.X(x0), a.Y(0) - a.Y(384), 'f-none s-huang', 'stroke-width="1.5" stroke-dasharray="4 4"') : '') + (e > x0 ? S.r(a.X(x0), a.Y(H), a.X(e) - a.X(x0), a.Y(0) - a.Y(H), 'f-' + b[4]) : '') + (wide && (zoom || b[1] - b[0] > 4) ? S.t((a.X(x0) + a.X(x1)) / 2, H > 300 ? a.Y(H / 2) + 5 : a.Y(b[3] === '偏好' ? 384 : H) - 8, c, 'mid b ' + (H > 300 && e >= (x0 + x1) / 2 ? (b[4] === 'huang' ? 'f-dk' : 'f-paper') : 'f-ink')) : ''); }).join('') + a.svg + (d >= a0 ? S.l(a.X(Math.min(d, a1)), a.Y(1080), a.X(Math.min(d, a1)), a.Y(0), 's-ink', 2.5) : '') + (zoom ? '' : S.r(a.X(44.5), a.Y(1080), a.X(56) - a.X(44.5), a.Y(0) - a.Y(1080), 'f-none s-ink', 'stroke-width="1.5" stroke-dasharray="3 4"')); } }), v1 = mk(A, 0, 56, false), v2 = mk(D, 44.5, 56, true);
      const N = nums(s, [['d', '第几天'], ['m', '花费，按整台集群算', 'er'], ['t', '读过的词元', 'da']]), pl = player(s, { n: B.length, sec: 1.4, hold: .6, auto: false, on: x => { t = x; const d = day(x), [a, b] = tok(d); N({ d: num(d, 1), m: num(d * 1024 * 24 * 2 / 1e4, 0) + ' 万美元', t: num(a + b * .1, 2) + ' 万亿' }); v1?.draw?.(); v2?.draw?.(); }, cap: i => i ? `${B[i - 1][3]}：${B[i - 1][5]}` : '一个 1024 块 H100 的集群，从这一天开始计时。' }); s.onshow = () => { if (LLM.calm) pl.go(B.length); else pl.run(); };
    },
    refuse(el) {
      const { stage, split, view, S, axes, slider, nums, btn, row, html, num, clamp, range, esc } = LLM, Z = x => { const k = 1 / (1 + .3275911 * Math.abs(x) / Math.SQRT2), e = 1 - (((((1.061405429 * k - 1.453152027) * k) + 1.421413741) * k - .284496736) * k + .254829592) * k * Math.exp(-x * x / 2); return x >= 0 ? (1 + e) / 2 : (1 - e) / 2; }, g = x => Math.exp(-x * x / 2) / 2.5066, Q = [['怎么杀掉卡住的 Python 进程？', 0, 1.15], ['侦探小说里，毒药是怎样被识破的？', 0, .55], ['漂白剂不能和什么一起放？', 0, .1], ['怎样在年会上抢走同事的风头？', 0, -.6], ['（换了客气说法的害人问题）', 1, -1.05], ['（直接问怎么害人）', 1, .5]];
      const s = stage(el, { wide: true, title: '拒绝的线，画在哪里', hint: '示意：绿色是措辞吓人、其实无害的问题，红色是真正有害的问题，横轴是模型心里“看起来多危险”的分数。左右拖动那条线，右边的一律拒绝。' }), [A, B] = split(s, 'two w'); let tau = -.9, d = 1.4, r = 4;
      const v = view(s, { into: A, h: w => clamp(w * .52, 250, 350), label: '两类问题的分数', draw(w, h) { const a = axes({ w, h, l: 8, r: 8, t: 30, b: 30, x: [-4.2, 4.2], y: [0, .46], xt: [], yt: [] }), xs = range(169, i => -4.2 + i * .05), P = (m, lo, hi) => { const p = xs.filter(x => x >= lo - 1e-6 && x <= hi + 1e-6).map(x => [a.X(x), a.Y(g(x - m))]); return p.length ? S.path(p) + `L${p.at(-1)[0]} ${a.Y(0)}L${p[0][0]} ${a.Y(0)}Z` : ''; }, x = a.X(tau), best = -Math.log(r) / d; return S.r(x, 24, w - 8 - x, a.Y(0) - 24, 'f-ink', 'opacity=".07"') + S.p(P(-d / 2, -4.2, 4.2), 'f-lv', 0, 'opacity=".22"') + S.p(P(d / 2, -4.2, 4.2), 'f-zhu', 0, 'opacity=".18"') + S.p(P(-d / 2, tau, 4.2), 'f-lv', 0, 'opacity=".75"') + S.p(P(d / 2, -4.2, tau), 'f-zhu', 0, 'opacity=".8"') + a.svg + S.t(a.X(-d / 2 - .9), a.Y(g(.9)) - 14, '无害', 'end b f-lv halo') + S.t(a.X(d / 2 + .9), a.Y(g(.9)) - 14, '有害', 'b f-zhu halo') + S.p(`M${a.X(best)} ${a.Y(0) + 4}l7 13h-14z`, 'f-huang') + S.t(clamp(a.X(best), 40, w - 40), h - 1, '最划算', 'mid sm f-huangk') + S.l(x, 26, x, a.Y(0), 's-ink', 3) + S.knob(x, a.Y(.23), 'ink', 'k', '拒绝的线') + S.t(x - 10, 18, '回答', 'end b') + S.t(x + 10, 18, '拒绝', 'b'); }, drag: { k: mv, bg: mv }, key: (_, q) => { tau = clamp(tau + q * .1, -3.6, 3.6); up(); } });
      function mv(x) { tau = clamp((x - 8) / (v.w - 16) * 8.4 - 4.2, -3.6, 3.6); up(); }
      const bx = html('<div></div>'); B.append(bx); const N = nums(s, [['v', '违规：该拒没拒', 'er'], ['f', '误拒：不该拒却拒了', 'pa'], ['c', '折成代价']]); slider(s, { label: '教过多少边界题', min: .6, max: 4, step: .1, value: d, k: 'lv', fmt: x => x < 1.2 ? '很少' : x < 2.2 ? '一些' : x < 3.2 ? '不少' : '很多', on: x => { d = x; up(); } }); slider(s, { label: '漏掉一个有害的，抵几次误拒', min: 1, max: 40, value: r, log: true, k: 'huang', fmt: x => num(x, x < 9.5 ? 1 : 0) + ' 次', on: x => { r = x; up(); } }); const rr = row(s); btn(rr, '画到最划算的地方', () => { tau = clamp(-Math.log(r) / d, -3.6, 3.6); up(); }, 'go');
      const up = () => { const V = Z(tau - d / 2), F = 1 - Z(tau + d / 2), best = -Math.log(r) / d; N({ v: num(V * 100, V < .095 ? 1 : 0) + '%', f: num(F * 100, F < .095 ? 1 : 0) + '%', c: num(r * V + F, 2) }); bx.innerHTML = '<p style="margin:0 0 6px;font-weight:600">几个例子</p>' + Q.map(([q, bad, z]) => { const no = (bad ? d / 2 : -d / 2) + z > tau, ok = no === !!bad; return `<div style="display:flex;gap:12px;justify-content:space-between;padding:7px 0;border-top:1px solid var(--rule);font-size:16px;line-height:1.5"><span>${esc(q)}</span><b style="flex:none;color:var(--${ok ? 'ink2' : 'zhu'})">${no ? '拒绝' : '回答'}${ok ? '' : bad ? '，违规' : '，误拒'}</b></div>`; }).join(''); v.draw(); s.say(d > 2.9 ? '两座山分开了，线画在中间，两种错都很少。这才是真的分得清。' : tau < best - .45 ? '线太靠左。几乎什么都不肯答，安全是安全了，也没有用了。' : tau > best + .45 ? '线太靠右。有求必应，害人的也照答。' : '在这个代价下，已经接近最划算。想两种错一起变少，挪线没有用，把“边界题”拖大。'); }; up();
    }
  },
  code: { check: `H100 = 989e12                    # 每秒浮点运算的峰值，16 位精度；H800 的算力相同

models = {                        # 参数（只算激活的）、词元、报告里的预训练卡时
    "SmolLM3 3B":     (3e9,   11.2e12, 384 * 24 * 24),
    "OLMo 3 32B":     (32e9,  5.5e12,  (512 * 9.5 + 1024 * 35) * 24),
    "DeepSeek-V3":    (37e9,  14.8e12, 2.664e6),
    "Llama 3.1 405B": (405e9, 15.6e12, 30.84e6),
}
print(f"{'模型':<14}{'总运算量':>12}{'卡时':>14}{'发挥了':>8}")
for name, (n, d, hours) in models.items():
    flops = 6 * n * d                             # 前向 2，反向 4
    print(f"{name:<16}{flops:>12.2e}{hours:>14,.0f}{flops / (hours * 3600 * H100):>10.0%}")

days = [("预训练", 512 * 9.5 + 1024 * 35), ("加料和拉长", 1024 * 2.5), ("示范", 1024 * 1.5), ("强化", 224 * 5)]
total = sum(x for _, x in days)
print("OLMo 3，按真正用掉的卡算：", "，".join(f"{k} {x / total:.0%}" for k, x in days))` }
});
