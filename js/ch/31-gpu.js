LLM.chapter({
  id: 'gpu', vol: 5, title: '显卡凭什么快', topic: '显卡、显存与屋顶线', ask: '同样是一片硅，显卡做矩阵乘法为什么这么快？又为什么常常在空等？',
  html: String.raw`
<section class="part gut"><h2>几个高手，还是一万个小工</h2>
<div class="note"><p>从这一章起，讲的是模型脚下的机器。前面的数学一个字都不变，变的是谁来算、数据怎么走、坏了怎么办。</p></div>
<p>处理器（CPU）的每个核心都是高手：会预判，会插队，会找捷径，为的是让<b>一件事</b>尽快做完。这些本事很占地方，所以一块芯片上只放得下几十个。</p>
<p>显卡（GPU）走另一条路。它把工人做得极简单，只会听口令做加减乘除，省下来的地方全用来多放工人。单个小工很慢，可是上万个同时动手。</p>
<p>什么活适合小工？<b>互相不用等</b>的活。第 3 章说过，矩阵乘法的每一格只跟自己那一行、那一列有关。两张 16384×16384 的表相乘，就是 2.7 亿格各算各的。而训练大模型的运算，几乎全是矩阵乘法。</p></section>
<figure data-viz="crowd"></figure>
<section class="part gut"><h2>排队的那一点活，说了算</h2>
<p>拖动上面的红格就会发现，只要有百分之一二的活必须排队，显卡就不占便宜了。把这件事写成公式：总活量是 1，其中一小份 $s$ 必须一个人做，其余 $1-s$ 可以分给 $n$ 个人。</p>
<div class="eq">$$\text{快多少倍}=\frac{1}{\er{s}+\dfrac{1-\er{s}}{n}}\;<\;\frac{1}{\er{s}}$$</div>
<p class="read">人再多，也只能把后一项压到 0。有百分之一的活要排队，请一万个人也快不过 100 倍。</p>
<p>这叫<dfn>阿姆达尔定律</dfn>。所以一台机器里两种芯片都要有：零碎的、有先后的活给处理器，整齐的大活给显卡。也请记住它，后面几章会反复碰到：一万块显卡里只要有一点事情要大家排队，再加机器就没用了。</p></section>
<section class="part gut"><h2>算得便宜，搬得贵</h2>
<p>小工够多了，问题就变成原料供不供得上。先看能量。下面的数字来自 2014 年的一次公开报告，用的是 45 纳米工艺。今天每一项都小了很多，但“算”和“搬”之间的悬殊没有变：</p>
<div class="scroll wide"><table><thead><tr><th>做一件事</th><th class="num">耗能（皮焦）</th><th class="num">相当于几次 16 位乘法</th></tr></thead><tbody>
<tr><td>两个 16 位小数相乘</td><td class="num">1.1</td><td class="num">1</td></tr>
<tr><td>两个 32 位小数相乘</td><td class="num">3.7</td><td class="num">3</td></tr>
<tr><td>从 8 KB 的小缓存取 8 个字节</td><td class="num">10</td><td class="num">9</td></tr>
<tr><td>从 1 MB 的大缓存取 8 个字节</td><td class="num">100</td><td class="num">91</td></tr>
<tr><td>从芯片外的内存取 8 个字节</td><td class="num">1300 到 2600</td><td class="num">1200 到 2400</td></tr></tbody></table></div>
<p>为什么差这么多？运算发生在几微米之内；搬运却要给一根长长的导线充电、放电，线越长，要搬的电荷就越多。一个数从芯片外面进来一趟，够做上千次乘法。</p>
<p>所以这一整卷其实只讲一件事：<b>少搬，近搬，搬来一次多用几遍。</b></p>
<p>时间上也一样悬殊。把一个 80 亿参数的模型搬一趟，走不同的路要多久？</p></section>
<figure data-viz="stairs"></figure>
<section class="part gut"><h2>显存为什么叫“高带宽”</h2>
<p><dfn>带宽</dfn>就是一秒能流过多少数据，等于线的根数乘每根线的快慢。H100 旁边贴着 5 摞存储芯片，一共引出 5120 根数据线：</p>
<div class="eq">$$\underbrace{5120}_{\text{根线}}\times\underbrace{52\ \text{亿}}_{\text{每根线每秒几位}}\div 8\;\approx\;3.3\times10^{12}\ \text{字节/秒}$$</div>
<p class="read">一个字节是 8 位，所以最后要除以 8。每根线的快慢是用官方带宽反推的。</p>
<p>几千根线没法在电路板上拉很远。只能把存储芯片叠成小楼，和显卡贴在同一块底座上，这就是<dfn>高带宽内存</dfn>（HBM）。它难做，也贵，所以显存的容量和带宽一直很金贵。</p></section>
<section class="part gut"><h2>一拍之内，二十七万次乘加</h2>
<p>再看“算”的这一边。H100 里开着 132 个计算单元，每个单元有 4 个专做矩阵乘法的<dfn>张量核心</dfn>，每个张量核心一拍做 512 次“乘一下再加上”，一次乘加算两次运算：</p>
<div class="eq">$$132\times4\times512\times2=540672\ \text{次运算每拍}$$</div>
<p class="read">官方峰值是每秒 989 万亿次，除一下就知道，它一秒大约打 18.3 亿拍。</p>
<p>一拍只有 0.55 纳秒，光在真空里也只能走 16 厘米。这么短的时间里要喂饱二十七万个乘法器，一个一个去取数是不可能的。窍门还是那句话：<b>取一次，用很多遍</b>。把乘法器排成方阵，数从边上进来，一格一格往前递，路过谁就被谁用一次：</p></section>
<figure data-viz="systolic"></figure>
<section class="part gut"><h2>像心跳一样推着数走</h2>
<p>这叫<dfn>脉动阵列</dfn>。两张 n×n 的表相乘，只要从外面读 $2n^2$ 个数，却做了 $n^3$ 次乘加，每个数都用了 n 遍。n 越大越划算。</p>
<p>谷歌第一代 TPU 就是一个 256×256 的方阵，共 65536 个乘法器。英伟达没有公开张量核心内部怎么接线，但要达到的目的是一样的。</p></section>
<section class="part gut"><h2>算不过来，还是喂不上</h2>
<p>现在可以写出这一卷最有用的公式了。一件活要做 $F$ 次运算，要从显存搬 $D$ 个字节；显卡每秒最多算 $P$ 次，最多搬 $B$ 个字节。</p>
<ul class="steps"><li><span>算和搬可以同时进行，所以总时间由慢的那个决定：</span>$$t=\max\Bigl(\frac{F}{P},\ \frac{\da{D}}{B}\Bigr)$$</li>
<li><span>实际速度是 F 除以 t，把 F 除进去：</span>$$\text{速度}=\frac{F}{t}=\min\Bigl(P,\ \frac{F}{\da{D}}\cdot B\Bigr)$$</li>
<li><span>其中 F÷D 叫<b>计算强度</b> I，意思是每搬一个字节能做几次运算。两边相等的地方，就是平衡点：</span>$$I^\star=\frac{P}{B}=\frac{989\times10^{12}}{3.35\times10^{12}}\approx 295$$</li></ul>
<p class="read">在 H100 上，每从显存搬来一个字节，要做满 295 次运算，才不算亏待它。</p>
<p>画成图，左边是一条斜坡，数据喂不上；右边是一片平顶，算力到了头。整个形状像屋顶，所以叫<dfn>屋顶线</dfn>。</p>
<p>图上的刻度每走一格不是加多少，而是乘 10 倍，这叫对数坐标。这样才能把 0.1 和 10000 画在同一张图上。</p></section>
<figure data-viz="roofline"></figure>
<section class="part gut"><h2>同一块卡，忙闲差三百倍</h2>
<p>上图里几种活的计算强度，都可以自己数出来。每个数占 2 个字节：</p>
<div class="scroll wide"><table><thead><tr><th>活</th><th>做多少，搬多少</th><th class="num">每字节几次运算</th></tr></thead><tbody>
<tr><td>两排数相加</td><td>每个位置加 1 次，读两个数，写一个数，共 6 字节</td><td class="num">0.17</td></tr>
<tr><td>陪一个人聊天</td><td>每个参数读 2 字节，乘一次，加一次</td><td class="num">1</td></tr>
<tr><td>陪 b 个人聊天</td><td>参数还是读一遍，但给 b 个人各用一次</td><td class="num">b</td></tr>
<tr><td>两张 n×n 的表相乘</td><td>$2n^3$ 次运算，搬三张表，共 $6n^2$ 字节</td><td class="num">n ÷ 3</td></tr></tbody></table></div>
<p>一个人独占一块 H100 聊天，算力只用上三百分之一。所以推理服务想尽办法把很多人拼在一起，这是第 36 章的主题。</p>
<h3>六年里的四代显卡</h3>
<div class="scroll wide"><table><thead><tr><th></th><th class="num">A100，2020</th><th class="num">H100，2022</th><th class="num">GB200，2024</th><th class="num">Vera Rubin，2026</th></tr></thead><tbody>
<tr><td>16 位算力，每秒</td><td class="num">312 万亿次</td><td class="num">989 万亿次</td><td class="num">2500 万亿次</td><td class="num">4000 万亿次</td></tr>
<tr><td>显存带宽，每秒</td><td class="num">2.0 TB</td><td class="num">3.35 TB</td><td class="num">8 TB</td><td class="num">19.2 TB</td></tr>
<tr><td>显存容量</td><td class="num">80 GB</td><td class="num">80 GB</td><td class="num">186 GB</td><td class="num">288 GB</td></tr>
<tr><td>显卡之间的 NVLink，每秒</td><td class="num">600 GB</td><td class="num">900 GB</td><td class="num">1800 GB</td><td class="num">3000 GB</td></tr>
<tr><td>平衡点，每字节几次运算</td><td class="num">153</td><td class="num">295</td><td class="num">313</td><td class="num">208</td></tr></tbody></table></div>
<p class="read">都是其中一块显卡的数字，不含稀疏加速。NVLink 是两个方向相加。</p>
<p>六年里，算力涨到 13 倍，带宽涨到 9 倍多，容量只有 3.6 倍。近两代的功夫还花在更短的数字上：8 位、4 位的运算可以快上好几倍，前提是模型受得了那点误差。</p></section>
<section class="part gut"><h2>别信我，自己量</h2>
<p>“搬比算贵”在你手上的设备里也成立。让浏览器做一件最简单的事：把 1678 万个数加起来。三种做法，加的次数一样，答案也一样，只有<b>读的顺序</b>不同：</p></section>
<figure data-viz="measure"></figure>
<section class="part gut"><h2>内存不零卖</h2>
<p>你要一个数，内存一次搬来相邻的一整行，通常是 64 或 128 个字节。顺着读，后面十几个数已经在手边；竖着读，搬来一整行只用上一个，其余全是白搬。</p>
<p>显卡上同样如此。写高性能代码的人，大半心思花在两件事上：数据怎么摆，按什么顺序读。下一章就从这里接着讲。</p></section>
<section class="part gut"><h2>代码</h2><p>用 NumPy 画出你自己电脑的屋顶线。同一张权重表，分别给 1 个人、4 个人……1024 个人一起算。在写这一章的笔记本上，速度从每秒 280 亿次一路升到 1.1 万亿次，差了 40 倍：</p><div class="wide" data-code="roof"></div></section>`,
  sum: ['显卡用上万个简单的小工，换来整齐大活上的速度；必须排队的那一点活，决定了上限。', '算得便宜，搬得贵。一个算子快不快，先看它每搬一个字节能做多少次运算。', '速度 = min(算力, 计算强度 × 带宽)。H100 的平衡点大约是每字节 295 次运算。'],
  quiz: { q: '用一块 H100 跑 80 亿参数的模型，只陪一个人聊天。它的算力大约用上了多少？', opts: ['八成左右', '三成左右', '不到百分之一'], right: 2, why: '每写一个词元，都要把 16 GB 参数从显存读一遍，最快也要 4.8 毫秒；而算完它们只要 0.016 毫秒。计算强度是 1，平衡点是 295，所以算力只用上约三百分之一，其余时间都在等数据。' },
  viz: {
    crowd(el) {
      const { stage, split, canvas, view, S, axes, slider, nums, player, num, clamp, col, range } = LLM, n = 1024, st = { s: 0 }, K = [['处理器', 8, 8], ['显卡', 512, 1]]; let T = 0;
      const s = stage(el, { wide: true, title: '一样的活，两种干法', hint: '示意：一共 1024 格小活。处理器有 8 个高手，每人一拍做 8 格；显卡有 512 个小工，每人一拍做 1 格。红格必须由一个人挨个做完，其他人只能等。' }), [A, B] = split(s, 'two');
      const q = () => Math.round(n * st.s), end = ([, m, v]) => q() / v + Math.ceil((n - q()) / m) / v;
      const cv = canvas(s, { into: A, h: w => Math.floor((w - 24) / 64) * 32 + 62, label: '两种芯片做同样的 1024 格活', draw(g, w) {
        const z = Math.floor((w - 24) / 64), t = T * Math.max(...K.map(end)), Q = q(), f = '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
        K.forEach((k, i) => { const x0 = i * (z * 32 + 24), [name, m, v] = k, r = Math.max(0, t - Q / v) * v, full = Math.floor(r) * m, part = r % 1; g.font = '650 16px ' + f; g.fillStyle = col('ink'); g.textAlign = 'left'; g.fillText(`${name}，${m} 人`, x0, 16);
          for (let c = 0; c < n; c++) { const red = c < Q, d = red ? clamp(t * v - c, 0, 1) : c - Q < full ? 1 : c - Q < full + m ? part : 0, x = x0 + c % 32 * z, y = 28 + (c >> 5) * z; g.globalAlpha = 1; g.fillStyle = col('paper'); g.fillRect(x, y, z - 1, z - 1); if (red) { g.globalAlpha = .28; g.fillStyle = col('zhu'); g.fillRect(x, y, z - 1, z - 1); } if (d > 0) { g.globalAlpha = 1; g.fillStyle = col(red ? 'zhu' : 'qing'); g.fillRect(x, y + (z - 1) * (1 - d), z - 1, (z - 1) * d); } }
          g.globalAlpha = 1; g.font = '15px ' + f; g.fillStyle = col('ink'); const e = end(k); g.fillText(t >= e - 1e-6 ? `做完了，用了 ${num(e, 1)} 拍` : `第 ${num(t, 1)} 拍`, x0, 28 + z * 32 + 24); }); } });
      const v = view(s, { into: B, h: 300, label: '人数与加速倍数', draw(w, h) {
        const a = axes({ w, h, l: 68, r: 24, x: [1, 1e4], y: [1, 1e4], logx: true, logy: true, xt: [1, 10, 100, 1000, 10000], yt: [1, 10, 100, 1000, 10000], fy: x => x + ' 倍', yl: '比一个人快多少', xl: '一起干活的人数' }), F = m => 1 / (st.s + (1 - st.s) / m), P = f => S.path(range(81, i => 1e4 ** (i / 80)).map(m => [a.X(m), a.Y(f(m))]));
        return a.svg + S.p(P(m => m), 's-ink2 f-none dash', 2) + (st.s ? S.t(a.X(60), a.Y(180), '没人排队', 'end sm halo f-ink2') + S.l(a.l, a.Y(1 / st.s), w - a.r, a.Y(1 / st.s), 's-zhu dash', 2) + S.t(a.l + 8, a.Y(1 / st.s) - 8, `最多 ${num(1 / st.s, 0)} 倍`, 'sm b halo f-zhu') : '') + S.p(P(F), 's-qing f-none', 4) + S.c(a.X(512), a.Y(F(512)), 7, 'f-qing s-paper', 'stroke-width="3"') + S.t(a.X(512) + (st.s ? 4 : -12), a.Y(F(512)) + (st.s ? 24 : -10), `512 人，${num(F(512), 0)} 倍`, (st.s ? 'mid' : 'end') + ' sm b halo'); } });
      const N = nums(s, [['c', '处理器用时'], ['g', '显卡用时'], ['r', '谁更快']]), pl = player(s, { n: 1, sec: 4, hold: 0, on: t => { T = t; cv.draw(); } });
      const up = () => { const [c, g] = K.map(end); N({ c: num(c, 1) + ' 拍', g: num(g, 1) + ' 拍', r: c >= g ? `显卡快 ${num(c / g, 1)} 倍` : `处理器快 ${num(g / c, 1)} 倍` }); v.draw(); s.say(st.s === 0 ? '没有红格，小工们一拥而上，两拍就做完了。' : c >= g ? `${num(st.s * 100, 1)}% 的活要排队，512 个小工大部分时间在看一个人干活。显卡的优势快没了。` : `${num(st.s * 100, 1)}% 的活要排队，显卡已经输了。这些活应该留给处理器。`); };
      slider(s, { label: '必须排队做的活', min: 0, max: .1, step: .005, value: 0, k: 'zhu', fmt: x => num(x * 100, 1) + '%', on: x => { st.s = x; up(); pl.go(1); } }); up();
    },
    stairs(el) {
      const { stage, view, S, slider, btn, row, nums, player, num, trim, clamp } = LLM, R = [['旁边的显存', 3.35e12, 'HBM3，每秒 3.35 TB'], ['同一台机器的另一块显卡', 4.5e11, 'NVLink，单向每秒 450 GB'], ['处理器的内存', 6.4e10, 'PCIe 5.0，单向每秒 64 GB'], ['另一台机器', 5e10, '400 Gb 网卡，每秒 50 GB'], ['本机的固态硬盘', 7e9, '示意，每秒 7 GB'], ['家里的千兆宽带', 1.25e8, '每秒 0.125 GB']], st = { D: 1.6e10 }; let T = 0;
      const tm = x => x < 1e-3 ? num(x * 1e6, 0) + ' 微秒' : x < 1 ? trim(x * 1e3) + ' 毫秒' : x < 100 ? trim(x) + ' 秒' : x < 6000 ? trim(x / 60) + ' 分钟' : trim(x / 3600) + ' 小时', gb = x => x >= 1e12 ? trim(x / 1e12) + ' TB' : trim(x / 1e9) + ' GB', clock = () => st.D / R[0][1] * (T < 1 ? .6 * T : .2 * 3 ** T);
      const s = stage(el, { wide: true, title: '搬一趟要多久', hint: '管子的粗细按真实比例画，细到不足一个像素的画成虚线。时钟越走越快，每过一格，时间是上一格的 3 倍。' }), rh = 112;
      const v = view(s, { h: w => (w > 820 ? 3 : 6) * rh, label: '六种搬运路线的快慢', draw(w) {
        const two = w > 820, cw = two ? (w - 56) / 2 : w, t = clock(), k = 46; let o = '';
        R.forEach(([name, b, note], i) => { const x = two ? (i % 2) * (cw + 56) : 0, y = (two ? i >> 1 : i) * rh, f = clamp(t / (st.D / b), 0, 1), th = k * b / R[0][1], m = y + 32 + k / 2, x1 = x + k, x2 = x + cw - k, done = f >= 1;
          o += S.t(x, y + 18, name, 'b') + S.t(x + cw, y + 18, done ? '搬完了，' + tm(st.D / b) : f > .001 ? `搬了 ${num(f * 100, f < .1 ? 1 : 0)}%` : '刚开始', done ? 'end b f-qing' : 'end sm f-ink2');
          o += th >= 1 ? S.r(x1, m - th / 2, x2 - x1, th, 'f-qing', 'opacity=".22"') + (done || !t ? '' : S.l(x1, m, x2, m, 's-qing', th, `stroke-dasharray="${Math.max(8, th * .5)} ${Math.max(14, th * .9)}" stroke-dashoffset="${-(T * 120).toFixed(1)}" style="stroke-linecap:butt" opacity=".75"`)) : S.l(x1 + 3, m, x2 - 3, m, 's-qing', 1, `stroke-dasharray="${th > .3 ? '9 3' : '3 7'}" stroke-dashoffset="${done ? 0 : -(T * 40).toFixed(1)}"`);
          for (const [xx, q] of [[x, 1 - f], [x2, f]]) o += S.r(xx, y + 32, k, k, 'f-paper') + S.r(xx, y + 32 + k * (1 - q), k, k * q, 'f-qing') + S.r(xx, y + 32, k, k, 'f-none s-ink', 'stroke-width="2" rx="2"');
          o += S.t(x + k + 10, y + 32 + k + 14, note, 'sm f-ink2'); }); return o; } });
      const N = nums(s, [['t', '时钟走到'], ['d', '要搬的数据', 'da']]), pl = player(s, { n: 11, sec: .8, hold: 0, on: t => { T = t; v?.draw(); N?.({ t: t ? tm(clock()) : '0' }); } }), up = () => { N({ d: gb(st.D), t: tm(clock()) }); v.draw(); s.say(`同样的 ${gb(st.D)}，从显存读一遍要 ${tm(st.D / R[0][1])}，从另一台机器搬过来要 ${tm(st.D / R[3][1])}，差 67 倍。`); };
      const sl = slider(s, { label: '数据有多大', min: 1e9, max: 1e12, value: st.D, log: true, k: 'qing', fmt: gb, on: x => { st.D = x; up(); pl.go(11); } }), r = row(s); [['80 亿参数', 1.6e10], ['700 亿参数', 1.4e11], ['4050 亿参数', 8.1e11]].forEach(([t, x]) => btn(r, t, () => { st.D = x; sl.set(x); up(); pl.reset(); pl.run(); })); up();
    },
    systolic(el) {
      const { stage, view, S, nums, btn, row, player, range, clamp, ease } = LLM, n = 3, E = 3 * n - 2; let A, B, T = 0; const make = r => { [A, B] = range(2, () => range(n, () => range(n, () => 1 + Math.floor(r() * 9)))); }; make(NN.rng(12));
      const s = stage(el, { title: '让数字排着队走过去', hint: '示意：算两张 3×3 的表 A×B。蓝色的 A 从左边进，绿色的 B 从上边进，每一拍往前挪一格。两个数在格子里相遇，就乘一下，加进这一格。' });
      const C = (i, j, m) => range(n, k => i + j + k < m ? A[i][k] * B[k][j] : 0).reduce((a, b) => a + b, 0), tri = m => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (i + j + k < m) c++; return c; }, pair = m => { let c = 0; for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (i + k < m) c++; return c; };
      const v = view(s, { h: w => Math.min(76, w / 5.75) * 5.7, label: '3×3 脉动阵列', draw(w) {
        const z = Math.min(76, w / 5.75), side = w > z * 5.7 + 230, m = Math.min(E, Math.floor(T + 1e-6)), f = T - m, u = ease(clamp(f / .62, 0, 1)), now = m - 1 + u, ox = (side ? (w - z * 5.7 - 230) / 2 : (w - z * 5.7) / 2) + z * 2.6, oy = z * 2.6, P = c => c >= 0 ? c * z : c * z * .5, hot = f > .62, q = z * .37; let o = '';
        range(n, i => range(n, j => { const k = m - i - j, act = hot && k >= 0 && k < n, x = ox + j * z, y = oy + i * z, val = C(i, j, hot ? m + 1 : m); o += S.r(x + 2, y + 2, z - 4, z - 4, 'f-paper ' + (act ? 's-ink' : 's-rule'), `rx="4" stroke-width="${act ? 3.5 : 1.5}"`) + (val ? S.t(x + z / 2, y + z * .86, val, 'mid song', `style="font-size:${(z * .33).toFixed(1)}px"`) : ''); }));
        const tile = (x, y, val, k, op) => op <= .02 ? '' : `<g opacity="${op.toFixed(2)}">` + S.r(x - q / 2, y - q / 2, q, q, 'f-' + k, 'rx="3"') + S.t(x, y + q * .28, val, 'mid b f-paper', `style="font-size:${(q * .68).toFixed(1)}px"`) + '</g>';
        range(n, i => range(n, k => { const c = now - i - k; o += tile(ox + P(c) + z * .27, oy + i * z + z * .32, A[i][k], 'qing', clamp((n - .25 - c) / .6, 0, 1)); o += tile(ox + i * z + z * .73, oy + P(c) + z * .32, B[k][i], 'lv', clamp((n - .25 - c) / .6, 0, 1)); }));
        o += S.t(ox - z * .16, oy - z * .3, 'A 从左边进', 'end sm b f-qing halo') + S.t(ox - z * .16, oy - z * .3 - 20, 'B 从上边进', 'end sm b f-lv halo');
        if (side) { const x = ox + 3 * z + 64, c = 36, M = (y, t, X, k) => S.t(x, y - 10, t, 'b') + range(n, i => range(n, j => S.t(x + 18 + j * c, y + 18 + i * 25, X[i][j], 'mid ' + k)).join('')).join(''); o += M(oy - z * 1.9, 'A', A, 'f-qing b') + M(oy - z * 1.9 + 122, 'B', B, 'f-lv b') + M(oy - z * 1.9 + 244, 'A×B', range(n, i => range(n, j => T >= E ? C(i, j, 9) : '·')), 'b'); }
        return o; } });
      const N = nums(s, [['r', '从外面读了几个数', 'da'], ['m', '做了几次乘加'], ['u', '每个数用了几遍']]), pl = player(s, { n: E, sec: 1.25, hold: .35, on: t => { T = t; v?.draw(); const m = Math.min(E, Math.floor(t + .3)); N?.({ r: 2 * pair(m), m: tri(m), u: m ? (tri(m) * 2 / (2 * pair(m))).toFixed(1) : '0' }); }, cap: k => k === 0 ? '数字在门口排好队，每一行都比上一行晚一拍出发。这样该相遇的两个数才会同时到。' : k < E ? `第 ${k} 拍：${tri(k) - tri(k - 1)} 个格子同时在做乘加。` : `第 7 拍，做完了。从外面只读了 18 个数，却做了 27 次乘加，每个数用了 3 遍。换成 256×256 的方阵，就是每个数用 256 遍。` });
      btn(row(s), '换一组数', () => { make(Math.random); pl.reset(); pl.run(); }, 'go');
    },
    roofline(el) {
      const { stage, split, view, S, axes, seg, btn, row, nums, num, trim, clamp } = LLM, G = { a: ['A100', 312e12, 2.039e12], h: ['H100', 989e12, 3.35e12], g: ['GB200', 2500e12, 8e12], v: ['Vera Rubin', 4000e12, 19.2e12] }, J = [['两排数相加', 1 / 6], ['陪 1 个人聊天', 1], ['陪 64 个人', 64], ['4096 阶矩阵相乘', 4096 / 3]], st = { g: 'h', I: 1 };
      const s = stage(el, { wide: true, title: '拖动圆点，看谁在等谁', hint: '左图横着是每搬一字节做几次运算，竖着是实际速度。右图把同一段时间摊开：算要多久，搬要多久。' }), [A, B] = split(s, 'two w'), sp = (g, I) => Math.min(G[g][1], I * G[g][2]); let ax;
      const v = view(s, { into: A, h: w => clamp(w * .56, 300, 380), label: '屋顶线', draw(w, h) {
        const a = ax = axes({ w, h, l: 66, r: 18, x: [.1, 1e4], y: [1e11, 1e16], logx: true, logy: true, xt: [.1, 1, 10, 100, 1000, 10000], yt: [1e11, 1e12, 1e13, 1e14, 1e15, 1e16], fy: y => ({ 11: '千亿', 12: '万亿', 13: '10 万亿', 14: '百万亿', 15: '千万亿', 16: '亿亿' })[Math.round(Math.log10(y))], fx: x => String(x), yl: '每秒做多少次运算', xl: '每搬一字节做几次运算' }), L = g => { const b = G[g][1] / G[g][2]; return S.path([[a.X(.1), a.Y(sp(g, .1))], [a.X(b), a.Y(G[g][1])], [a.X(1e4), a.Y(G[g][1])]]); }, b = G[st.g][1] / G[st.g][2], x = a.X(st.I), y = a.Y(sp(st.g, st.I)); let o = a.svg;
        o += S.p(L(st.g) + `L${a.X(1e4)} ${a.Y(1e11)}L${a.X(.1)} ${a.Y(1e11)}Z`, 'f-qing', 0, 'opacity=".12"'); for (const g in G) if (g !== st.g) o += S.p(L(g), 's-ink2 f-none', 1.2, 'opacity=".45"'); o += S.p(L(st.g), 's-qing f-none', 4) + S.l(a.X(b), a.Y(G[st.g][1]), a.X(b), h - a.b, 's-ink dash', 1.5) + S.t(a.X(b), h - a.b - 10, '平衡点 ' + num(b, 0), 'mid sm b halo') + S.t(a.X(4), a.Y(sp(st.g, 4)) - 16, '喂不上', 'end b halo f-zhu') + S.t(a.X(9e3), a.Y(G[st.g][1]) - 12, '算不过来', 'end b halo f-qing');
        return o + S.l(x, y, x, h - a.b, 's-ink', 1.5) + S.knob(x, y, 'ink', 'p', '计算强度', 12); }, drag: { p(x) { st.I = clamp(ax.iX(x), .1, 1e4); up(); }, bg(x) { st.I = clamp(ax.iX(x), .1, 1e4); up(); } }, key(_, dx, dy) { st.I = clamp(st.I * 1.2 ** (dx + dy), .1, 1e4); up(); } });
      const v2 = view(s, { into: B, h: 214, label: '算和搬各要多久', draw(w) {
        const [, P, Bw] = G[st.g], c = 1 / P, m = 1 / st.I / Bw, t = Math.max(c, m), bar = (y, name, x, k) => S.t(0, y, name, 'b') + S.r(0, y + 10, w, 40, 'f-card') + S.r(0, y + 10, Math.max(2, w * x / t), 40, 'f-' + k, 'rx="2"') + (x / t < .97 ? S.t(clamp(w * x / t + 10, 0, w - 74), y + 36, x / t > .8 ? '' : '闲着', 'f-ink2') : ''); return bar(16, '乘法器在算', c, 'qing') + bar(98, '显存在搬', m, 'ink') + S.arrow(0, 178, w, 178, 'ink', 1.5) + S.t(0, 202, '时间', 'sm b') + S.t(w, 202, '这件活做完', 'end sm b'); } });
      const N = nums(s, [['s', '实际速度，每秒'], ['u', '算力用上了']]), f1 = x => x >= 1e15 ? trim(x / 1e12, 0) + ' 万亿次' : trim(x / 1e12) + ' 万亿次', up = () => { const y = sp(st.g, st.I), u = y / G[st.g][1], b = G[st.g][1] / G[st.g][2]; N({ s: f1(y), u: num(u * 100, u < .0995 ? 1 : 0) + '%' }); v.draw(); v2.draw(); s.say(st.I < b * .98 ? `每搬一个字节只做 ${trim(st.I)} 次运算，而 ${G[st.g][0]} 需要 ${num(b, 0)} 次才够忙。乘法器大部分时间在等显存。` : `每搬一个字节做 ${trim(st.I, 0)} 次运算，超过平衡点。算力跑满了，现在轮到显存闲着。`); };
      const r = row(s); J.forEach(([t, I]) => btn(r, t, () => { st.I = I; up(); })); seg(s, { label: '显卡', opts: Object.entries(G).map(([k, g]) => [k, g[0]]), value: 'h', on: k => { st.g = k; up(); } }); up();
    },
    measure(el) {
      const { stage, split, view, S, seg, btn, row, loop, num, range } = LLM, st = { o: 'row', p: 0, ms: [], run: false }, small = (navigator.deviceMemory || 8) < 4, N = small ? 2048 : 4096, NAME = ['顺着读', '竖着读', '跳着读'], KEY = ['row', 'col', 'jump'];
      const s = stage(el, { wide: true, title: '同样的加法，不同的读法', hint: '左边是示意：每一横行是内存一次搬来的 8 个数，手边只放得下最近的 3 行。右边是真的，点按钮，让你的设备现场跑一遍。' }), [A, B] = split(s, 'two'), seq = { row: range(64), col: range(64, i => (i % 8) * 8 + (i >> 3)), jump: range(64, i => (i * 37 + 5) % 64) };
      const sim = p => { const C = []; let f = 0; for (let i = 0; i <= p; i++) { const l = seq[st.o][i] >> 3, k = C.indexOf(l); if (k < 0) { f++; C.push(l); if (C.length > 3) C.shift(); } else { C.splice(k, 1); C.push(l); } } return [C, f]; };
      const v = view(s, { into: A, h: w => Math.min(38, w / 9) * 8 + 44, label: '读内存的顺序', draw(w, h) { const z = Math.min(38, w / 9), p = Math.min(63, Math.floor(st.p)), Q = seq[st.o], [C, f] = sim(p), x0 = 0; let o = ''; range(8, r => { const on = C.includes(r); o += S.r(x0, r * z, z * 8, z - 4, on ? 'f-qing' : 'f-card', on ? 'opacity=".28" rx="3"' : 'rx="3"'); }); range(64, i => { const k = Q.indexOf(i), x = x0 + i % 8 * z, y = (i >> 3) * z; o += S.r(x + 3, y + 3, z - 8, z - 10, k < p ? 'f-qing' : k === p ? 'f-ink' : 'f-none s-rule', 'rx="2" stroke-width="1.5"'); }); return o + S.t(0, h - 12, `读了 ${p + 1} 个数，搬了 ${f} 行`, 'b'); } });
      const v2 = view(s, { into: B, h: 262, label: '实测用时', draw(w) { const mx = Math.max(1, ...st.ms.filter(Boolean)); return range(3, i => { const y = i * 82, m = st.ms[i], x = m ? Math.max(3, (w - 96) * m / mx) : 0; return S.t(0, y + 18, NAME[i], 'b') + S.r(0, y + 28, w - 96, 34, 'f-card', 'rx="2"') + (m ? S.r(0, y + 28, x, 34, 'f-qing', 'rx="2"') + S.t(w, y + 51, num(m, m < 10 ? 1 : 0) + ' 毫秒', 'end b') : S.t(w, y + 51, st.run && st.ms.filter(Boolean).length === i ? '正在量' : '还没量', 'end sm f-ink2')); }).join(''); } });
      const L = loop(s, dt => { st.p += dt * 11; if (st.p > 75) st.p = 0; v.draw(); }), sg = seg(s, { label: '左图的读法', opts: KEY.map((k, i) => [k, NAME[i]]), value: 'row', on: k => { st.o = k; st.p = 0; v.draw(); L.start(); } });
      const engine = (NN, post) => h => { if (h.op !== 'go') return; const N = h.N, M = N * N, a = new Float32Array(M).fill(1), mask = M - 1, F = [() => { let s = 0; for (let i = 0; i < M; i++) s += a[i]; return s; }, () => { let s = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) s += a[i * N + j]; return s; }, () => { let s = 0; for (let i = 0; i < M; i++) s += a[Math.imul(i, 0x9E3779B1) & mask]; return s; }]; F.forEach((f, k) => { let b = 1e9, v = f(); for (let r = 0; r < 3; r++) { const t = performance.now(); v = f(); b = Math.min(b, performance.now() - t); } post({ k, ms: b, v }); }); post({ end: 1 }); };
      const recv = d => { if (d.end) { st.run = false; b.textContent = '再量一遍'; const [r, c, j] = st.ms, x = Math.max(c, j) / r; s.say(`三次都加了 ${(N * N / 1e4).toFixed(0)} 万个数，答案都是 ${N * N}。最慢的比最快的慢 <b>${num(x, 1)} 倍</b>。${x > 1.5 ? '多出来的时间，全花在白搬的数据上。' : '你的设备缓存很大，或者预读做得很好，差别不明显。'}`); } else { st.ms[d.k] = Math.max(.1, d.ms); } v2.draw(); }, send = LLM.spawn(engine, recv);
      const b = btn(row(s), '在我的设备上量一量', () => { if (st.run) return; st.run = true; st.ms = []; b.textContent = '正在量……'; v2.draw(); s.say('正在后台反复加 1678 万个数，大约一两秒。'.replace('1678', (N * N / 1e4).toFixed(0))); send({ op: 'go', N }); }, 'go');
      s.say('顺着读，64 个数只要搬 8 行。竖着读，每读一个数就要搬一行，手边的行还没用上第二次就被挤掉了。'); if (!LLM.calm) L.start(); else { st.p = 63; v.now(); } void sg;
    }
  },
  code: { roof: `import numpy as np, time
np.seterr(all="ignore")
n = 4096
W = np.random.rand(n, n).astype(np.float32)            # 一张权重表，64 MB，缓存装不下

def speed(b):                                          # 同时给 b 个人算
    X, best = np.random.rand(n, b).astype(np.float32), 9e9
    for _ in range(5):
        t = time.perf_counter()
        W @ X
        best = min(best, time.perf_counter() - t)      # 取最快的一次，少受别的程序干扰
    return 2 * n * n * b / best / 1e9                  # 每秒多少个十亿次运算

print("几个人一起  每搬一字节做几次运算  实测速度")
for b in [1, 4, 16, 64, 256, 1024]:
    I = 2 * n * n * b / (4 * n * n + 8 * n * b)        # 读 W 和 X，写结果，每个数 4 字节
    print(f"{b:6d} {I:18.1f} {speed(b):18.0f} GFLOPS")` }
});
