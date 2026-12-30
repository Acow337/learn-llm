LLM.chapter({
  id: 'voyage', vol: 3, title: '一次真实的航程', topic: '训练日志、损失尖峰与排障', ask: '按下开始键以后的几十天里，船上都发生了什么？',
  html: String.raw`
<section class="part gut"><h2>翻开四本航海日志</h2>
<div class="note"><p>步数、天数和每步用时，凡是论文没有直接给出的，都由公布的批次大小、卡数和卡时折算而来。</p></div>
<p>第 14 章的四步循环，正式训练要重复几十万到几百万次。循环本身不变，变的是三个设置：学习率多大，每步读多少，喂什么比例的数据。它们都按“已经读了多少词元”来切换，像航线上的浮标。</p>
<p>下面四次航程都有公开的记录。山的高低是学习率，江面的宽窄是每一步读多少词元。播放，或者直接拖动小船：</p></section>
<figure data-viz="log"></figure>
<section class="part gut"><h2>四本日志的共同点</h2>
<ul><li><b>开头都要热身。</b>几百到几千步，和全程相比只是一眨眼。</li><li><b>批次先小后大。</b>刚开始人人都知道该往哪走，几批数据就能看清方向，读太多是浪费。越往后信号越弱，要平均更多样本才看得清（第 15 章）。</li><li><b>中间一段可以不降。</b>DeepSeek-V3、Kimi K2 和 SmolLM3 都让学习率长时间停在最高处，最后一截才往下走。这叫<dfn>预热、稳定、衰减</dfn>（WSD），MiniCPM 的论文起的名字。好处是随时可以加数据、加时长，想收尾的时候再往下降。余弦曲线则要求出发前就定好终点。</li><li><b>最后一定要降下来。</b>为什么降，下一章用真实训练量给你看。</li></ul></section>
<section class="part gut"><h2>顺手多猜一个字</h2>
<p>DeepSeek-V3 的日志里有一项别人没有的：“猜后天的权重”。普通训练里，每个位置只猜下一个词元。它多做了一件事，再猜下下个。这叫<dfn>多词元预测</dfn>（MTP）。</p>
<p>道理很直白。只看一步的模型，写到“床前明”时只想着“月”；要求它同时想到“光”，它就得早一点盘算后面怎么走。同一段文字，也多榨出了一份练习。</p></section>
<figure data-viz="mtp"></figure>
<section class="part gut"><h2>小塔只是陪练</h2>
<p>写成公式，主塔在位置 $t$ 的想法记作 $\da{h_t}$，小塔的输入是它和下一个词元的嵌入：</p>
<div class="eq">$$\da{h'_t}=\pa{M}\,\bigl[\operatorname{Norm}(\da{h_t})\,;\,\operatorname{Norm}(\pa{E}[\da{x_{t+1}}])\bigr],\qquad \er{L}=\er{L_{\text{主}}}+\lambda\,\er{L_{\text{小}}}$$</div>
<p class="read">把两样东西各自调到标准大小，并排接起来，用一张表压回原来的宽度，再过一层 Transformer。嵌入表和输出表都借用主塔的。</p>
<p>前 10 万亿词元 λ 取 0.3，之后降到 0.1：先让它多帮忙，后面别喧宾夺主。训练完，小塔可以直接扔掉，主塔照常工作；也可以留下来打草稿，正好用在第 30 章的投机解码里。</p></section>
<section class="part gut"><h2>晴天里的一声雷</h2>
<p>训练曲线多数时候平平无奇。偶尔，损失会毫无预兆地猛跳一下，叫<dfn>损失尖峰</dfn>。谷歌的 PaLM 在最大的型号上遇到了大约 20 次，间隔毫无规律，小一些的型号却一次都没有。</p>
<p>在写诗的小模型上可以把它造出来。练到第 520 步，塞进三批坏数据，整批都是同一个字重复 26 遍。看看三种应对：</p></section>
<figure data-viz="spike"></figure>
<section class="part gut"><h2>为什么一批坏数据能撑这么久</h2>
<p>罪魁是惯性。第 15 章说过，Adam 走的方向是最近十步梯度的平均。坏梯度的长度是平时的一百倍左右，混进平均以后，好几步都甩不掉：</p>
<ul class="steps"><li><span>坏梯度 g 进来的那一步，惯性里它占一成，尺子也被它撑大：</span>$$\er{m}\approx0.1\,\er{g},\qquad \sqrt{\er{v}}\approx\sqrt{0.01}\,|\er{g}|=0.1\,|\er{g}|$$</li><li><span>两者一除，步子不算大，但<b>方向完全由坏数据决定</b>。之后 m 每步只褪掉一成：</span>$$\frac{\er{m}}{\sqrt{\er{v}}}\approx 1,\ 0.9,\ 0.81,\ \dots$$</li><li><span>加起来，等于朝错误的方向连走了十来步：</span>$$1+0.9+0.81+\cdots=\frac1{1-0.9}=10$$</li></ul>
<p>梯度裁剪把它的长度先压回正常大小，它就只是十票里的一票。所以裁剪几乎是人人都开的保险。</p>
<h3>真实的船长怎么办</h3>
<ul><li><b>倒回去，绕过去。</b>PaLM 的做法是回到尖峰前约 100 步的存档，跳过 200 到 500 批数据再往下走。他们还做了对照：同一批数据换一个存档再喂，尖峰没有出现。所以未必是数据坏，而是“那批数据碰上了那一刻的参数”。</li><li><b>先看梯度，后看损失。</b>OLMo 2 发现梯度的长度往往比损失先冒尖，出事的那几批里常有一长串重复的字符。他们把同一小段连着重复 32 次以上的文档删掉，尖峰就少多了。</li><li><b>从结构上防。</b>给 Q 和 K 也做归一化，换归一化的位置，限制输出分数别长得太大。这几年公开的模型大多这么做，DeepSeek-V3 和 Kimi K2 都报告说，全程没有遇到恢复不了的尖峰。</li></ul></section>
<section class="part gut"><h2>更多时候，没有雷声</h2>
<p>尖峰至少看得见。难缠的是那些不报错的毛病：速度慢一点，曲线毛一点，成绩差一点，机器全都亮着绿灯。</p>
<p>SmolLM3 的团队把自己遇到的四个谜原原本本写了出来，每一个都绊住了他们。坐到值班的位置上，查线索，再下结论：</p></section>
<figure data-viz="mystery"></figure>
<section class="part gut"><h2>从谜底里学到的</h2>
<ul><li><b>先问“和彩排相比，变了什么”。</b>他们只列出三样：数据量、步数、机器状态，然后一样样排除。这正是第 17 章那条规矩的用处：别的都验证过了，剩下的就是嫌疑犯。</li><li><b>损失在降，不等于没事。</b>第四个谜里，损失曲线完全正常，露馅的是考试成绩落后于一年前的小模型。所以要边练边考，手边还要有一份可以对照的旧记录。</li><li><b>该重来就重来。</b>练到 1 万亿词元才发现初始化有错，他们选择了从零开始。将就着练完，花近两倍的钱，得到一个和旧模型差不多的新模型，更亏。</li></ul>
<h3>硬件从来不让人省心</h3>
<p>Meta 在 2022 年训练 OPT-175B 时，两个月里手动重启了至少 35 次，换掉了一百多台机器。损失失控时，他们把学习率调低，从更早的存档接着跑。论文里那张学习率曲线，因此是一条布满台阶的折线，和教科书上光滑的余弦完全两样。</p></section>
<section class="part gut"><h2>代码</h2><p>两件值班用的小工具：按词元数查学习率（用的是 DeepSeek-V3 公布的时间表），再从损失曲线里自动揪出尖峰。</p><div class="wide" data-code="watch"></div></section>`,
  sum: ['学习率、批次、数据配比都按“读了多少词元”切换：先热身，再长跑，最后慢下来。', '损失尖峰靠裁剪来缓冲，靠存档来补救：退回尖峰之前，绕过那几批数据再走。', '最难查的毛病不会报错。把能验证的提前验证，出事时先问“和彩排相比变了什么”。'],
  quiz: { q: '损失曲线平稳下降，但中途考试发现，新的 3B 模型还不如去年的 1.7B 模型同期的成绩。最合理的第一步是？', opts: ['损失在降就没问题，继续练', '列出和已验证过的方案相比，还有哪些地方没测过，逐个对照', '立刻把学习率调低'], right: 1, why: 'SmolLM3 就是这样找到的：别的改动都做过消融，只剩“把一张表拆到两块卡上”没单独测过。用小模型做有和没有的对照，一天之内就查出是随机种子写错了。' },
  viz: {
    log(el) {
      const { stage, view, S, seg, nums, player, num, cn, sci, clamp, range, ease } = LLM, cos = (t, a, b, hi, lo) => lo + (hi - lo) * .5 * (1 + Math.cos(Math.PI * clamp((t - a) / (b - a), 0, 1)));
      const M = {
        v3: { n: 'DeepSeek-V3', T: 14.8, top: 2.2e-4, days: 1300.8 / 24, B: t => 4096 * (t < .469 ? 3072 + 12288 * t / .469 : 15360), lr: t => t < .028 ? 2.2e-4 * t / .028 : t < 10 ? 2.2e-4 : t < 14.3 ? cos(t, 10, 14.3, 2.2e-4, 2.2e-5) : t < 14.633 ? 2.2e-5 : 7.3e-6, ev: [[0, '起航', '起航。2048 块 H800。学习率从 0 起，2000 步升到 2.2×10⁻⁴。每步 3072 段文字，每段 4096 个词元。'], [.469, '批次加满', '读到 4690 亿词元，批次从每步 3072 段一路加到 15360 段，约 6300 万词元，从此不变。'], [10, '开始下坡', '读完 10 万亿。学习率开始沿余弦往下走，“猜后天”的权重也从 0.3 调到 0.1。'], [14.3, '慢行', '学习率停在 2.2×10⁻⁵，再读 3330 亿。'], [14.633, '再慢一档', '最后 1670 亿词元，学习率降到 7.3×10⁻⁶。'], [14.8, '到岸', '到岸。266 万卡时，按 2048 块卡折算约 54 天。论文说，全程没有遇到恢复不了的尖峰，也没有回滚过。']] },
        llama: { n: 'Llama 3 405B', T: 15.6, top: 8e-5, days: 30.84e6 / 16384 / 24, B: t => t < .000252 ? 4 * 2 ** 20 : t < 2.87 ? 8 * 2 ** 20 : 16 * 2 ** 20, lr: t => { const s = steps('llama', t); return t > 15.59996 ? 0 : s < 8000 ? 8e-5 * s / 8000 : cos(s, 8000, 1.2e6, 8e-5, 8e-7); }, ev: [[0, '起航', '起航。最多用到 16384 块 H100。头 8000 步热身到 8×10⁻⁵。每段 4096 个词元、每步约 400 万，才读了 2.5 亿词元，两样就都翻了倍。'], [2.87, '批次翻倍', '读到 2.87 万亿，每步从约 800 万词元加到约 1600 万。航行途中还几次调整配比：多加数学和英语以外的语言，换上更新的网页，减掉表现不好的来源。'], [14.8, '读长文', '接近终点，进入长文阶段：每段长度分六级，从 8 千加到 12.8 万，一共约 8000 亿词元。（论文没有写明起点，这里画在末尾。）'], [15.6, '到岸', '最后 4000 万词元，学习率线性降到 0，只喂高质量数据，再把这一路的存档取平均，就是最终的底座。3084 万卡时，按 16384 块卡折算约 78 天。']] },
        k2: { n: 'Kimi K2', T: 15.5, top: 2e-4, days: 0, B: () => 67e6, lr: t => t < .0335 ? 2e-4 * t / .0335 : t < 10 ? 2e-4 : cos(t, 10, 15.5, 2e-4, 2e-5), ev: [[0, '起航', '起航。1 万亿参数的混合专家模型，优化器是 Muon 的改良版 MuonClip。500 步热身到 2×10⁻⁴，每步约 6700 万词元。'], [10, '开始下坡', '读完 10 万亿，学习率开始下降，用 5.5 万亿词元从 2×10⁻⁴ 降到 2×10⁻⁵。'], [15.5, '到岸', '到岸。论文说，全程一次损失尖峰都没有。之后还加了 4000 亿词元的退火和 600 亿词元的长文训练，把能读的长度扩到 12.8 万。用时没有公布。']] },
        smol: { n: 'SmolLM3 3B', T: 11.2, top: 2e-4, days: 24, B: () => 2.36e6, lr: t => t < .0047 ? 2e-4 * t / .0047 : t < 10.08 ? 2e-4 : 2e-4 * (11.2 - t) / 1.12, ev: [[0, '起航', '起航。384 块 H100，每步 236 万词元，2000 步热身到 2×10⁻⁴。喂的是网页 85%、代码 12%、数学 3%。'], [1, '折返点', '第一次启航就在这里折返：读到约 1 万亿词元，发现成绩不对，查出毛病，从零重来。来龙去脉见下面的谜四。'], [8, '换配比', '网页 75%、代码 15%、数学 10%，代码和数学换成更精的版本。'], [10.08, '开始下坡', '学习率线性降到 0。配比再换成 63、24、13，加进带推理过程的问答。'], [11.2, '到岸', '到岸，历时 24 天。后面还有长文和推理两小段，下一章细讲。']] }
      };
      const cache = {}, steps = (k, t) => { const c = cache[k] ||= (() => { const m = M[k], n = 6000, a = new Float64Array(n + 1); for (let i = 1; i <= n; i++) { const x0 = m.T * ((i - 1) / n) ** 2, x1 = m.T * (i / n) ** 2; a[i] = a[i - 1] + (x1 - x0) * 1e12 / m.B((x0 + x1) / 2); } return a; })(), u = Math.sqrt(clamp(t / M[k].T, 0, 1)) * 6000, i = Math.min(5999, Math.floor(u)); return c[i] + (c[i + 1] - c[i]) * (u - i); };
      const s = stage(el, { wide: true, title: '山高是学习率，江宽是批次', hint: '横轴是已经读过的词元。小旗是日志里写明的转折点。' }); let k = 'v3', x = 0, pl = null;
      const v = view(s, { h: w => w < 640 ? 330 : 400, label: '航程图', draw(w, h) {
        const m = M[k], L = 10, R = w - 14, X = t => L + t / m.T * (R - L), top = 74, base = h - 118, Y = lr => base - lr / m.top * (base - top), mid = h - 74, maxB = m.B(m.T), H = t => 8 + 46 * m.B(t) / maxB, n = 160, ts = range(n + 1, i => m.T * i / n), pts = [[X(0), Y(m.lr(0))], [X(m.T * .002), Y(m.lr(m.T * .002))], ...ts.slice(1).map(t => [X(t), Y(m.lr(Math.min(t, m.T * .99999)))])];
        let o = S.p(S.path([[X(0), base], ...pts, [X(m.T), base]]) + 'Z', 'f-lv', 0, 'opacity=".9"') + S.p(S.path(pts), 's-ink f-none', 2) + S.t(L, 13, '学习率', 'sm b f-lv') + S.t(L + 52, 13, `最高 ${sci(m.top, 1)}`, 'sm');
        const up = ts.map(t => [X(t), mid - H(t) / 2]), dn = ts.map(t => [X(t), mid + H(t) / 2]).reverse(); o += S.p(S.path([...up, ...dn]) + 'Z', 'f-qing', 0) + range(3, i => S.p(S.path(ts.filter((_, j) => j % 4 === 0).map((t, j) => [X(t), mid + (i - 1) * H(t) * .27 + Math.sin(j * 1.7 + i) * 1.6])), 's-paper f-none', 1.1, 'opacity=".5"')).join('') + S.t(R, h - 32, `每步 ${cn(maxB, 0)}词元`, 'end sm b f-qing', '');
        const st = m.T > 12 ? 5 : 2; for (let t = 0; t <= m.T; t += st) o += S.l(X(t), h - 24, X(t), h - 19, 's-ink', 1) + S.t(clamp(X(t), 16, R - 16), h - 4, t ? t + ' 万亿' : '0', 'mid sm f-ink2');
        let lastR = [-99, -99, -99]; m.ev.forEach(([t, name], i) => { const past = x >= t - 1e-6, fx = X(t), row = i % 2, right = fx > w - 90, y = 26 + row * 22, tw = name.length * 13 + 8; const free = q => (right ? fx - tw : fx) >= lastR[q], r = [row, 1 - row, 2].find(free) ?? row; const yy = 26 + r * 22; lastR[r] = right ? fx : fx + tw; o += S.l(fx, yy, fx, base, past ? 's-ink' : 's-ink2', past ? 1.6 : 1, past ? '' : 'stroke-dasharray="3 4"') + `<g ${S.hit('ev:' + i, name)}>` + S.r(right ? fx - tw : fx, yy - 2, tw, 20, past ? 'f-zhu' : 'f-paper s-ink2', 'stroke-width="1" rx="2"') + S.t(right ? fx - tw / 2 : fx + tw / 2, yy + 13, name, 'mid sm b ' + (past ? 'f-paper' : 'f-ink2')) + '</g>'; void y; });
        const bx = X(x), by = mid - 2; o += S.l(bx, base, bx, by, 's-ink', 1, 'opacity=".5"') + S.c(bx, Y(m.lr(Math.min(x, m.T * .99999))), 6, 'f-lv s-paper', 'stroke-width="2.5"') + `<g data-drag="bg" style="cursor:grab"><circle cx="${bx}" cy="${by - 14}" r="30" fill="transparent"/><g transform="translate(${bx.toFixed(1)} ${by})"><path d="M-22 -5Q0 9 24 -7Q18 7 8 8H-10Q-18 6 -22 -5Z" class="f-ink s-paper" stroke-width="1.5"/><path d="M0 -2V-46" class="s-ink" stroke-width="2.5"/><path d="M2 -45Q24 -30 17 -9L2 -9Z" class="f-huang s-ink" stroke-width="1.2"/><path d="M4 -36L18 -33M4 -27L20 -24M3 -18L18 -16" class="s-ink f-none" stroke-width="1"/></g></g>`;
        return o; }, drag: { bg: (X0, _, __, ph) => { if (ph === 'down') pl?.stop(); const m = M[k]; x = clamp((X0 - 10) / (v.w - 24) * m.T, 0, m.T); sync(); } }, hit: { ev: i => { pl.go(+i); } }, key: (_, d) => { x = clamp(x + d * M[k].T / 60, 0, M[k].T); sync(); } });
      const N = nums(s, [['lr', '学习率', 'pa'], ['b', '每一步读的词元', 'da'], ['s', '走到第几步'], ['d', '第几天'], ['e', '每步用时']]);
      const show = () => { const m = M[k], n = steps(k, x), all = steps(k, m.T); v.draw(); N({ lr: x >= m.T - 1e-6 && k !== 'v3' && k !== 'k2' ? '0' : sci(m.lr(Math.min(x, m.T * .99999)), 1), b: cn(m.B(x), 0), s: n < 1e4 ? cn(n, 0) : cn(n, n < 1e6 ? 1 : 0), d: m.days ? num(m.days * n / all, m.days * n / all < 10 ? 1 : 0) : '未公布', e: m.days ? num(m.days * 86400 / all, m.days * 86400 / all < 1 ? 2 : 1) + ' 秒' : '未公布' }); };
      const say = () => { const m = M[k]; let i = 0; m.ev.forEach((e, j) => { if (x >= e[0] - 1e-6) i = j; }); s.say(m.ev[i][2]); }, sync = () => { const ev = M[k].ev; let i = 0; while (i < ev.length - 2 && x > ev[i + 1][0]) i++; if (pl) { pl.stop(); const f = (x - ev[i][0]) / (ev[i + 1][0] - ev[i][0]); pl.t = i + clamp(f, 0, 1); } say(); show(); };
      seg(s, { label: '哪一次航程', opts: Object.entries(M).map(([a, m]) => [a, m.n]), value: k, on: z => { k = z; x = 0; pl.reset(M[k].ev.length - 1); show(); pl.run(); } });
      pl = player(s, { n: M[k].ev.length - 1, sec: 2.6, hold: 2.2, on: t => { const ev = M[k].ev, i = Math.min(ev.length - 2, Math.floor(t)); x = ev[i][0] + (ev[i + 1][0] - ev[i][0]) * (t - i); say(); show(); } }); void ease; },
    mtp(el) {
      const { stage, view, S, slider, nums, player, num, clamp, ease } = LLM, W = [...'床前明月光疑是'], s = stage(el, { wide: true, title: '写到今天，想着后天', hint: '示意：画的是“明”这个位置。训练时，纸带上每个位置都同时这样做。' }); let T = 0, lam = .3; const a = 1.9, b = 3.1;
      const v = view(s, { h: w => w < 640 ? 372 : 336, label: '多词元预测', draw(w, h) {
        const n = 7, zw = Math.min(52, (w - 20) / n - 6), gap = Math.min(78, (w - 16) / n), x0 = w / 2 - gap * 3, X = i => x0 + i * gap, at = 2, ty = h - 70, f = i => ease(clamp(T - i, 0, 1)), sm = w < 640; let o = '';
        W.forEach((c, i) => { o += S.zi(X(i) - zw / 2, ty, zw, c, i <= at ? 'f-qing' : 'f-paper', i <= at ? 'f-paper' : '', i > at && !(i === at + 1 && T > 1.9) ? 'opacity=".5"' : ''); });
        const mx = X(at), tw = sm ? 92 : 150, th = 118, my = ty - 44 - th, sx = Math.min(w - (sm ? 62 : 90), X(at) + (sm ? 168 : 330)), sw = sm ? 100 : 150, sh = 54, sy = my + 14;
        o += S.r(mx - tw / 2, my, tw, th, 'f-lv s-ink', 'rx="4" stroke-width="1.5"') + [1, 2, 3].map(i => S.l(mx - tw / 2, my + th * i / 4, mx + tw / 2, my + th * i / 4, 's-paper', 1, 'opacity=".6"')).join('') + S.t(mx, my + th / 2 + 6, '主塔', 'mid b f-paper lg');
        for (let i = 0; i <= at; i++) o += S.arrow(X(i), ty - 4, mx + (i - at) * 14, my + th + 4, 'qing', 2, `opacity="${T > 0 ? .9 : .35}"`);
        if (T > .01) o += S.g(S.arrow(mx, my - 2, mx, my - 30, 'huang', 4) + S.t(mx, my - 42, '猜明天：月', 'mid b'), `opacity="${f(0)}"`);
        if (T > 1) { const u = f(1), x1 = mx + tw / 2, y1 = sy + 14, x2 = sx - sw / 2; o += S.r(sx - sw / 2, sy, sw, sh, 'f-lv s-ink', `rx="4" stroke-width="1.5" opacity="${u}"`) + S.t(sx, sy + sh / 2 + 6, '小塔', 'mid b f-paper', `opacity="${u}"`) + S.arrow(x1, y1, x1 + (x2 - x1) * u, y1, 'qing', 4) + S.t((x1 + x2) / 2, y1 - 10, sm ? 'h' : '主塔的想法 h', 'mid sm b f-qing', `opacity="${u}"`); }
        if (T > 2) { const u = f(2), x1 = X(at + 1), y1 = ty - 4, x2 = sx, y2 = sy + sh + 4; o += S.p(`M${x1} ${y1}C${x1} ${y1 - 46} ${x2} ${y2 + 62} ${x2} ${y2 + 10}`, 's-qing f-none', 4, `pathLength="1" stroke-dasharray="${u} 2"`) + (u > .95 ? S.p(`M${x2} ${y2}l-7 12h14Z`, 'f-qing', 0) : '') + S.t(x2 - 14, y2 + (sm ? 40 : 34), '“月”的嵌入', 'end sm b f-qing halo', `opacity="${u}"`); }
        if (T > 3) o += S.g(S.arrow(sx, sy - 2, sx, my - 30, 'huang', 4) + S.t(sx, my - 42, '猜后天：光', 'mid b'), `opacity="${f(3)}"`);
        return o + S.t(2, h - 4, '已经读过的字是青色，后面的字训练时是现成的答案', 'sm f-ink2'); } });
      const N = nums(s, [['a', '明天猜错的损失', 'er'], ['b', '后天猜错的损失', 'er'], ['t', '合计，拿去反向传播', 'er']]); slider(s, { label: '后天的权重 λ', min: 0, max: 1, step: .05, value: .3, fmt: x => num(x, 2), on: x => { lam = x; up(); } }); const up = () => N({ a: num(a, 1), b: num(b, 1), t: `${num(a, 1)} + ${num(lam, 2)} × ${num(b, 1)} = ${num(a + lam * b, 2)}` }); up();
      player(s, { n: 5, sec: 1, on: t => { T = t; v.draw(); }, cap: k => ['纸带上是一句诗，主塔读到第三个字“明”。', '主塔像平时一样，猜下一个字是“月”。', '再请来一座只有一层的小塔。它不用重读全文，直接接过主塔的想法 h。', '答案“月”已经知道，把它的嵌入也交给小塔。小塔只需要想“从月再往后”。', '小塔用同一张输出表，猜出后天的字“光”。', '两份损失按权重加起来，一起往回传。主塔因此也被要求多想一步。'][k] });
    },
    spike(el) {
      const { stage, view, S, axes, seg, nums, player, need, num, clamp, ease } = LLM, s = stage(el, { wide: true, title: '三批坏数据，三种应对', hint: '真实训练。上图是 53 首诗上的损失，下图是每一步梯度的长度（对数刻度）。竖带是坏数据进来的三步。' }), NM = { none: '什么都不做', clip: '梯度裁剪到 1', skip: '倒回存档，绕过去' }, K = { none: 'zhu', clip: 'lv', skip: 'qing' }; let D = null, cur = 'none', T = 480;
      const v = view(s, { h: w => w < 640 ? 400 : 430, label: '损失尖峰', draw(w, h) { if (!D) return S.t(w / 2, h / 2, '正在取训练记录……', 'mid f-ink2'); const hh = h * .6, a = axes({ w, h: hh, l: 40, r: 16, x: [480, 700], y: [.15, .85], yt: [.2, .4, .6, .8], fy: x => num(x, 1), xt: [], yl: '损失' }), b = axes({ w, h: h - hh, l: 40, r: 16, x: [480, 700], y: [.15, 150], logy: true, yt: [1, 10, 100], xt: [500, 550, 600, 650, 700], fx: x => x + '', xl: '', yl: '梯度长度' }), pre = D.before.filter(p => p[0] >= 480), all = k => [...pre.map(p => [p[0], p[1], p[2]]), ...D[k]], cut = k => all(k).filter(p => p[0] <= T + .01), P = (k, j, A) => S.path(cut(k).filter(p => p[j] > 0 && !(j === 2 && p[2] === undefined)).map(p => [A.X(p[0]), A.Y(clamp(p[j], j === 1 ? .15 : .16, 200))])); let o = ''; const band = A => S.r(A.X(520), A.t, A.X(523) - A.X(520), A.h - A.t - A.b, 'f-zhu', 'opacity=".25"'); o += band(a) + a.svg; for (const k of ['none', 'clip', 'skip']) if (k !== cur) o += S.p(P(k, 1, a), 's-ink2 f-none', 1.6, 'opacity=".55"'); o += S.p(P(cur, 1, a), `s-${K[cur]} f-none`, 4); const L = cut(cur).at(-1); if (L) o += S.c(a.X(L[0]), a.Y(L[1]), 6, 'f-' + K[cur]); if (cur === 'skip' && T >= 524) o += S.arrow(a.X(524), a.Y(.575), a.X(524), a.Y(.33), 'qing', 3) + S.t(a.X(527), a.Y(.6), '载入第 500 步的存档', 'b halo f-qing'); if (cur === 'clip' && T >= 528) o += S.t(a.X(530), a.Y(.39), '小小一跳，十来步就平了', 'b halo f-lv'); if (cur === 'none' && T >= 545) o += S.t(a.X(541), a.Y(.52), '六十步才缓过来', 'b halo f-zhu'); o += `<g transform="translate(0 ${hh})">` + band(b) + b.svg + S.p(P(cur, 2, b), `s-${K[cur]} f-none`, 3) + (T >= 520 ? S.t(b.X(526), b.Y(75) + 5, `第 520 步：${num(D[cur + 'Bad'][0][2], 0)}`, 'b halo') : '') + S.t(w - 16, h - hh - 1, '训练步数', 'end sm b') + '</g>'; return o; }, drag: { bg: X => { pl.stop(); pl.go(back(clamp(480 + (X - 40) / (v.w - 56) * 220, 480, 700))); } }, key: (_, d) => pl.go(clamp(pl.t + d * .1, 0, 3)) });
      const AT = [480, 520, 540, 700], map = t => { const i = Math.min(2, Math.floor(t)); return AT[i] + (AT[i + 1] - AT[i]) * (t - i); }, back = x => { const i = x < 520 ? 0 : x < 540 ? 1 : 2; return i + (x - AT[i]) / (AT[i + 1] - AT[i]); };
      const N = nums(s, [['m', '损失最高冲到', 'er'], ['r', '回到原来水平'], ['g', '坏梯度是平时的']]); seg(s, { label: '怎么应对', opts: Object.entries(NM), value: cur, on: k => { cur = k; up(); pl.go(0); pl.run(); } });
      const pl = player(s, { n: 3, sec: 2.4, hold: .8, auto: false, on: t => { T = map(t); v.draw(); }, cap: k => [`练到第 480 步，损失 0.30 上下，一切正常。`, '第 520 到 522 步，三批全是同一个字重复 26 遍的废数据。梯度一下子长到平时的一百倍左右。', { none: '数据早就恢复正常了，损失却还在往上冲，因为惯性里还留着坏方向。', clip: '裁剪把坏梯度压回正常长度，它只能推动一小步。', skip: '第 524 步发现不对，载入第 500 步的存档，从没用过的数据接着练。' }[cur], { none: '损失总会降回来，可是白白搭进去几十步。模型越大，越可能再也回不来。', clip: '几乎看不出受过伤。', skip: '像什么都没发生过。代价是丢掉二十几步，还要有一份存档。' }[cur]][k] });
      const up = () => { if (!D) return; const d = D[cur], m = Math.max(...d.map(p => p[1])), lv = .31, i = d.findIndex(p => p[1] === m), r = d.slice(i).find(p => p[1] <= lv); N({ m: num(m, 2), r: cur === 'skip' ? '立刻' : r ? `${r[0] - 520} 步后` : '—', g: num(D[cur + 'Bad'][0][2] / (d.slice(0, 10).reduce((a, p) => a + p[2], 0) / 10), 0) + ' 倍' }); v.draw(); };
      s.onshow = () => need('data/pre.js').then(() => { D = PRE.spike; up(); pl.auto(); }, () => s.say('没能取到训练记录，请刷新再试。')); void ease; void s;
    },
    mystery(el) {
      const { stage, split, view, S, axes, seg, btn, html, num, clamp, range, $, esc } = LLM, s = stage(el, { wide: true, title: '今晚你值班', hint: '曲线按公开的描述画成示意，线索和结论都来自 SmolLM3 的训练手册。至少查两条线索，再下结论。' }), [A, B] = split(s, 'two');
      const noise = (seed, n) => { const R = NN.rng(seed); return range(n, () => R.normal()); }, C = [
        { t: '谜一', q: '开航才几个小时，速度突然掉了一大截，而且一次次地往下砸。彩排的时候从没这样。', yl: '每秒读的词元（占正常的比例）', x: [0, 12], xt: [0, 4, 8, 12], fx: x => x + ' 时', y: [0, 1.15], yt: [0, .5, 1], fy: x => num(x * 100, 0) + '%', line: () => { const z = noise(3, 160); return range(160, i => { const t = i / 159 * 12; return [t, clamp((t < 3 ? 1 : .55) + z[i] * .012 - (t > 3 && Math.sin(t * 7.3) > .72 ? .3 : 0), .08, 1.1)]; }); },
          ck: [['看机器监控', '每次大跌的那一刻，读硬盘的等待时间同时冲高。显卡本身没有异常。', () => 'disk'], ['看存数据的地方', '正式训练用上了全部 24 TB 数据，彩排只用了一小部分。它们放在好几个团队合用的网络存储上，已经顶到容量上限。'], ['看存储系统怎么省地方', '快满的时候，它会把“暂时没人用”的文件搬去远处。正在训练的数据片，被它当成冷文件搬走了。']],
          op: ['有几块显卡坏了', '训练数据被存储系统挤走，要用时再搬回来', '学习率太大'], a: 1, w: '把数据整份拷到每台机器自带的硬盘上。新麻烦跟着来：坏一台机器，换上的新机器要重新拷 24 TB，从远处下载要 3 小时，从隔壁好机器拷也要 1.5 小时。最后的办法是常备一台装好数据的替补，平时让它跑考试，出事立刻顶上。' },
        { t: '谜二', q: '数据搬到了本地，监控一切正常，可速度还是一阵一阵地往下掉，比原来更尖。', yl: '每秒读的词元（占正常的比例）', x: [0, 12], xt: [0, 4, 8, 12], fx: x => x + ' 时', y: [0, 1.15], yt: [0, .5, 1], fy: x => num(x * 100, 0) + '%', line: () => { const z = noise(5, 200); return range(200, i => { const t = i / 199 * 12; return [t, clamp(1 + z[i] * .012 - (i % 17 < 2 ? .62 : 0), .08, 1.1)]; }); }, alt: () => { const z = noise(6, 200); return range(200, i => [i / 199 * 12, 1 + z[i] * .012 - (i % 34 < 1 ? .13 : 0)]); }, altName: '只计划 3.2 万步',
          ck: [['只用一台机器跑', '换哪一台都一样，照掉不误。所以不是某块坏硬件，也不是网络。'], ['把计划的步数改小', '从 320 万步改成 3.2 万步，别的都不动，掉得又浅又少。', () => 'alt'], ['翻数据加载器的源码', '它会预先建一份索引，越走越大。步数一多，占用的共享内存也跟着涨。']],
          op: ['数据加载器的索引随步数越长越大', '机房的电压不稳', '批次设得太大'], a: 0, w: '换回上一代模型用过的老加载器，下跌立刻消失。他们没有去修新的那个：赶时间的时候，用一个验证过的旧零件，常常比修好一个新零件更稳妥。' },
        { t: '谜三', q: '速度稳了，可损失曲线比以前毛糙，时不时冒出小尖刺。', yl: '损失', x: [0, 100], xt: [0, 50, 100], fx: x => x === 50 ? '50 千步' : x, y: [1.8, 3.1], yt: [2, 2.5, 3], fy: x => num(x, 1), line: () => { const z = noise(8, 240); return range(240, i => { const t = i / 239 * 100; return [t, 2 + .8 * Math.exp(-t / 30) + z[i] * .045 + ([31, 58, 59, 97, 140, 171, 172, 215].includes(i) ? .32 : 0)]; }); }, alt: () => { const z = noise(9, 240); return range(240, i => { const t = i / 239 * 100; return [t, 1.99 + .8 * Math.exp(-t / 30) + z[i] * .012]; }); }, altName: '换加载器之前',
          ck: [['和换加载器之前比', '以前的曲线光滑得多。换过的只有数据加载器。', () => 'alt'], ['看尖刺那几批读的是什么', '整整一批都来自同一个又长又差的代码文件。'], ['看新加载器怎么取数据', '文章之间是打乱的，但同一篇文章的各段按顺序连着读。长文件一来，就把一批全占了。']],
          op: ['模型太小，学不动了', '同一批里的内容不够杂，没有按段打乱', '显卡算错了数'], a: 1, w: '数据已经在每台机器上了，直接在本地按段重新洗一遍牌，只花了一个小时左右。重读同一份数据时，换一个随机种子再洗。' },
        { t: '谜四', q: '顺风顺水跑了两天，读到约 1 万亿词元。损失在降，分数在涨，机器全亮绿灯。可是和去年 1.7B 的小模型同期一比，这个 3B 居然还不如它。', yl: '考试成绩', x: [0, 1], xt: [0, .5, 1], fx: x => x ? x + ' 万亿' : '0', y: [0, .62], yt: [0, .2, .4, .6], fy: x => num(x * 100, 0), line: () => range(21, i => { const t = i / 20; return [t, .47 * (1 - Math.exp(-t * 3.1)) + .02]; }), alt: () => range(21, i => { const t = i / 20; return [t, .53 * (1 - Math.exp(-t * 3.4)) + .02]; }), altName: '去年的 1.7B', always: true,
          ck: [['查每一项改动有没有彩排过', '结构、配比、学习率都单独做过消融，没有问题。只有一样从没单独测过：3B 一块卡放不下，要把每张表劈成两半（第 18 章的张量并行），1.7B 当年不用劈。'], ['拿 1.7B 做对照，一个劈，一个不劈', '劈开的那个，损失一直偏高，成绩一直偏低。'], ['比较两边的初始权重', '两块卡用了同一个随机种子，各自生成的那一半一模一样。']],
          op: ['3B 模型天生不如 1.7B', '考题泄漏了', '劈开的两半初始权重重复，等于白占了参数'], a: 2, w: '改一行代码，让每块卡用不同的种子。从发现到修好只花了一天，因为别的都验证过了。然后他们把读过的 1 万亿词元全部作废，从零重来。这一次，直到靠岸都风平浪静。' }];
      let i = 0, seen = new Set(), done = null, solved = new Set();
      const v = view(s, { into: A, h: w => clamp(w * .72, 280, 380), label: '值班曲线', draw(w, h) { const c = C[i], a = axes({ w, h, l: 44, r: 12, x: c.x, y: c.y, xt: c.xt, fx: c.fx, yt: c.yt, fy: c.fy, yl: c.yl }), P = L => S.path(L.map(p => [a.X(p[0]), a.Y(p[1])])), alt = c.alt && (c.always || [...seen].some(j => c.ck[j][2]?.() === 'alt') || done !== null), disk = [...seen].some(j => c.ck[j][2]?.() === 'disk') || (i === 0 && done !== null), L = c.line(); let o = a.svg; if (disk) o += range(60, j => { const t = j / 59 * 12, bad = t > 3 && Math.sin(t * 7.3) > .72; return S.r(a.X(t) - 2, a.Y(bad ? .34 : .05), 4, a.Y(0) - a.Y(bad ? .34 : .05), 'f-huang'); }).join('') + S.t(a.X(.1), a.Y(.11), '读硬盘的等待', 'sm b halo f-huangk'); if (alt) o += S.p(P(c.alt()), 's-lv f-none', 3); o += S.p(P(L), 's-zhu f-none', 3); if (alt) o += S.t(a.X(c.x[1]) - 4, i === 3 ? a.Y(.575) : i === 1 ? a.Y(1.09) : a.Y(1.88), c.altName, 'end b halo f-lv') + S.t(a.X(c.x[1]) - 4, i === 3 ? a.Y(.395) : i === 1 ? a.Y(.2) : a.Y(2.62), i === 3 ? '现在的 3B' : '现在', 'end b halo f-zhu'); return o; } });
      const box = html('<div style="display:grid;gap:14px;align-content:start"></div>'); B.append(box);
      const tabs = seg(s, { opts: C.map((c, j) => [j, c.t]), value: 0, on: j => { i = j; seen = new Set(); done = null; up(); } });
      const up = () => { const c = C[i]; v.draw(); box.innerHTML = `<p style="margin:0;font-weight:650;line-height:1.7">${esc(c.q)}</p><div class="row"></div><ul style="margin:0;padding:0;list-style:none"></ul><div class="op"></div>`; const r = $('.row', box), u = $('ul', box), p = $('.op', box); c.ck.forEach(([t, e], j) => { const b = btn(r, t, () => { seen.add(j); up(); }); b.disabled = seen.has(j); }); u.innerHTML = [...seen].map(j => `<li style="padding:9px 0;border-top:1px solid light-dark(#13222b33,#e8f0ed38);line-height:1.65"><b>${esc(c.ck[j][0])}</b>　${esc(c.ck[j][1])}</li>`).join(''); if (seen.size >= 2) { p.innerHTML = '<p style="margin:0 0 8px;font-weight:650">你的结论：</p><div class="row"></div>'; const q = $('.row', p); c.op.forEach((t, j) => { const b = btn(q, t, () => { done = j; if (j === c.a) solved.add(i); up(); }, done === j ? 'go' : ''); b.style.whiteSpace = 'normal'; b.style.textAlign = 'left'; b.style.minHeight = '44px'; }); } s.say(done === null ? (seen.size < 2 ? `已经查了 ${seen.size} 条线索，至少查两条再下结论。` : '线索够了，可以下结论，也可以接着查。') : done === c.a ? `<b>查明了。</b>${c.w}${solved.size === 4 ? ' 四个谜全部破解。' : ''}` : '线索对不上这个结论。再看看左边列出来的证据。'); }; up(); void tabs; void num;
    }
  },
  code: { watch: `import math, random
random.seed(1)

def lr(t):                                    # DeepSeek-V3 公布的时间表，t 是读过的词元（万亿）
    if t < 0.028: return 2.2e-4 * t / 0.028   # 预热 2000 步，折算成词元
    if t < 10:    return 2.2e-4
    if t < 14.3:  return 2.2e-5 + (2.2e-4 - 2.2e-5) * (1 + math.cos(math.pi * (t - 10) / 4.3)) / 2
    return 2.2e-5 if t < 14.633 else 7.3e-6

for t in (0.01, 5, 12, 14.5, 14.8): print(f"读到 {t:5.2f} 万亿, 学习率 {lr(t):.2e}")

# 一段带尖峰的损失曲线：第 60 步和第 130 步各出一次事
loss = [2 + 0.6 * math.exp(-i / 80) + random.gauss(0, 0.01) for i in range(200)]
for at, up in ((60, 0.9), (130, 0.25)):
    for k in range(12): loss[at + k] += up * 0.75 ** k

def spikes(x, win=30, k=8):                   # 比最近 30 步的中位数高出太多，就报警
    out, quiet = [], 0
    for i in range(win, len(x)):
        past = sorted(x[i - win:i]); med = past[win // 2]
        mad = sorted(abs(v - med) for v in past)[win // 2]     # 平时上下浮动多少
        if i >= quiet and x[i] - med > k * mad: out.append(i); quiet = i + win
    return out

for i in spikes(loss):
    save = i // 50 * 50                       # 每 50 步存一次档
    print(f"第 {i} 步报警: 损失 {loss[i]:.2f}, 退回第 {save} 步的存档, 跳过 {i - save + 5} 批数据")` }
});
