LLM.chapter({
  id: 'parallel', vol: 3, title: '一万块显卡一起干活', topic: '并行训练、数字精度与故障', ask: '一台机器装不下，也算不完。怎么把一次训练拆给成千上万块显卡？',
  html: String.raw`
<section class="part gut"><h2>第一个麻烦：装不下</h2>
<p>训练时，显存里放的远不止参数。每个参数还要带三样随身行李：</p>
<div class="scroll wide"><table><thead><tr><th>要存的东西</th><th>用途</th><th class="num">每个参数占几个字节</th></tr></thead><tbody><tr><td>参数本身</td><td>全精度主本</td><td class="num">4</td></tr><tr><td>梯度</td><td>这一步该往哪儿挪</td><td class="num">4</td></tr><tr><td>Adam 的惯性 m</td><td>第 15 章的第一本账</td><td class="num">4</td></tr><tr><td>Adam 的尺子 v</td><td>第 15 章的第二本账</td><td class="num">4</td></tr></tbody></table></div>
<p>合计 16 个字节，这还没算反向传播要用的中间结果。看看一个模型要占多少块卡：</p></section>
<figure data-viz="memory"></figure>
<section class="part gut"><h2>三种拆法</h2>
<p>4050 亿参数，光是摊开就要 80 多块显卡。所以必须拆，而且不止一种拆法：</p></section>
<figure data-viz="cut"></figure>
<section class="part gut"><h2>数据并行：人手一份，分头做题</h2>
<p>每块卡放一份完整的模型，各拿一小批数据，各算各的梯度，再取平均。这样做和用一块卡算整批，结果<b>完全相等</b>，因为平均的梯度就是梯度的平均：</p>
<div class="eq">$$\nabla\Bigl(\frac1K\sum_{k=1}^K\er{L_k}\Bigr)=\frac1K\sum_{k=1}^K\nabla\er{L_k}$$</div>
<p class="read">K 块卡，各自算自己那份的梯度，加起来除以 K，一点误差都没有。</p>
<h3>难在“加起来”</h3>
<p>最笨的办法是所有人把梯度发给组长，组长加好再发回去。几千份几百 GB 的数据挤到一个人门口，他就成了瓶颈。</p>
<p>聪明的办法是围成一圈，把梯度切成小块，每个人只跟右手边的人说话。先传一圈，边传边加；再传一圈，把加好的结果散开。这叫<dfn>环形 All-Reduce</dfn>：</p></section>
<figure data-viz="ring"></figure>
<section class="part gut"><h2>它妙在哪里</h2>
<p>设一共 K 块卡，梯度总大小 G。每一步，每块卡只发出 $G/K$；两圈共 $2(K-1)$ 步：</p>
<div class="eq">$$\text{每块卡一共发出}\;=\;2(K-1)\cdot\frac{G}{K}\;<\;2G$$</div>
<p class="read">不管是 8 块还是 8000 块，每个人发出的数据都不超过梯度大小的两倍。至于这些数据走什么路、要走多久，留到第 24 章。</p>
<p>而且所有连线同时在忙，没有人闲着，也没有人被挤爆。</p></section>
<section class="part gut"><h2>张量并行：一张表劈成几半</h2>
<p>模型本身放不下，就把每张权重表竖着切开，各算一半，再拼起来：</p>
<div class="eq">$$\da{x}\begin{bmatrix}\pa{W_1}&\pa{W_2}\end{bmatrix}=\begin{bmatrix}\da{x}\pa{W_1}&\da{x}\pa{W_2}\end{bmatrix}$$</div>
<p class="read">第 3 章说过，矩阵乘法的每一列各算各的，所以可以分给不同的人。</p>
<p>代价是每一层都要停下来互相交换一次结果，次数极多。所以只能放在同一台机器里的几块卡之间，它们之间的连线比机器之间快得多。</p>
<h3>流水线并行：每人管几层</h3>
<p>第 1 块卡管前几层，算完交给第 2 块，像工厂的流水线。通信很少，但有个毛病：第一批没到之前，后面的人都在干等。解决办法是把一批切成许多小批，连续送进去：</p></section>
<figure data-viz="pipeline"></figure>
<section class="part gut"><h2>三种一起上</h2>
<p>真正的大训练是三种叠着用：机器内部切张量，机器之间排流水线，这样凑成的一组再复制很多份，做数据并行。Llama 3 405B 的 16384 块显卡就是这么编队的：每 8 块切一份张量，16 组排成一条流水线，这样的队伍共 128 支，$8\times16\times128=16384$。</p>
<p>还有两个常用的省显存的办法。一是把 Adam 的两本账也拆开，每人只记一部分（ZeRO、FSDP）。二是不保存全部中间结果，反向时现场重算一遍，用时间换空间。第 25 章会从头算一遍这两笔账。</p></section>
<section class="part gut"><h2>数字也可以变小</h2>
<p>一个数用几个二进制位来存，直接决定了占多少显存、搬多少数据、算得多快。浮点数的写法就是科学记数法：</p>
<div class="eq">$$(-1)^{s}\times 1.f\times 2^{\,e-\text{偏移}}$$</div>
<p class="read">一位正负号；几位指数，管范围有多大；几位尾数，管精度有多细。</p>
<p>点一点下面的格子，看看每一位值多少：</p></section>
<figure data-viz="float"></figure>
<section class="part gut"><h2>范围比精度要紧</h2>
<p>训练里的数，有的是几十，有的小到亿分之一，跨度极大，而每个数本身不必太准，反正梯度就是抽样来的。<dfn>BF16</dfn> 正是为此设计的：指数位和 32 位浮点一样多，尾数砍到只剩 7 位。</p>
<p>但有个坑。BF16 里，1 旁边最近的数是 1.0078。学习率一小，$1+0.0001$ 四舍五入还是 1，等于白练。所以要留一份 32 位的主本来累加更新，前向和反向才用 16 位的副本。这叫<dfn>混合精度训练</dfn>。DeepSeek-V3 更进一步，把大部分矩阵乘法降到了 8 位。</p></section>
<section class="part gut"><h2>机器一定会坏</h2>
<p>一块显卡平均几年才坏一次。一万六千块放在一起，就是每隔几小时坏一次。Llama 3 405B 在 54 天里遇到 419 次意外中断，平均 3 小时一次，其中约 78% 是硬件问题。所有显卡步调一致，坏一块，全体停工。机房里还有哪些麻烦，见第 26 章。</p>
<p>办法是定期存档，叫<dfn>检查点</dfn>（checkpoint）。存得太勤，时间都花在存档上；存得太稀，一出事就要重做很多。最合适的间隔有一个漂亮的公式：</p>
<ul class="steps"><li><span>存一次要 δ 分钟，每 τ 分钟存一次，存档占掉的时间比例是</span>$$\frac{\delta}{\tau}$$</li><li><span>平均每 M 分钟坏一次，每次平均丢掉半个间隔，损失的比例是</span>$$\frac{\tau/2}{M}$$</li><li><span>两者相加，对 τ 求导令它为 0：</span>$$-\frac{\delta}{\tau^2}+\frac{1}{2M}=0\;\Rightarrow\;\tau^\star=\sqrt{2\,\delta M}$$</li></ul>
<p class="read">最佳存档间隔，等于“两倍的存档时间乘平均故障间隔”再开方。</p></section>
<figure data-viz="failure"></figure>
<section class="part gut"><h2>代码</h2><p>环形 All-Reduce，用 NumPy 模拟 4 块显卡。最后每块卡手里的数都等于全体之和：</p><div class="wide" data-code="ring"></div></section>`,
  sum: ['训练时每个参数大约占 16 字节，几千亿参数的模型必须拆到许多块显卡上。', '数据并行分头算梯度再平均，张量并行劈开矩阵，流水线并行分管各层，大训练三种一起用。', '16 位浮点保住范围、牺牲精度；定期存档的最佳间隔约为 √(2δM)。'],
  quiz: { q: '数据并行时，8 块显卡各算 1/8 的数据再取平均，和 1 块显卡算全部数据，得到的梯度有什么区别？', opts: ['更粗糙，因为每块只看了一部分', '完全相同（忽略浮点误差）', '是原来的 8 倍'], right: 1, why: '求导是线性的，平均损失的梯度等于各份梯度的平均。并行只改变谁来算，不改变算出什么。' },
  viz: {
    memory(el) {
      const { stage, view, S, slider, seg, nums, btn, row, cn, num, clamp, range } = LLM, st = { N: 4.05e11, k: 'train' }, GB = 80e9, s = stage(el, { wide: true, title: '铺开要占多少块卡', hint: '每个格子是一块 80 GB 显存的 H100。绿色是参数，三种红依次是梯度和 Adam 的两本账。' });
      const v = view(s, { h: w => { const c = Math.max(8, Math.floor(w / 46)); return Math.max(150, Math.ceil(Math.min(400, count()) / c) * Math.min(46, w / c) + 12); }, label: '显卡占用', draw(w, h) { const c = Math.max(8, Math.floor(w / 46)), g = Math.min(46, w / c), z = g - 6, n = Math.min(400, count()), sg = st.k === 'train' ? [['lv', 1], ['zhu', 1], ['zhu', .62], ['zhu', .34]] : [['lv', 1]], per = st.N * (st.k === 'train' ? 4 : 2), tot = per * sg.length; let o = ''; range(n, i => { const x = (i % c) * g + 2, y = Math.floor(i / c) * g + 3, a = i * GB, b = a + GB; o += S.r(x, y, z, z, 'f-card s-ink', 'rx="3" stroke-width="1.3"'); sg.forEach(([k, op], j) => { const p = Math.max(a, j * per), q = Math.min(b, (j + 1) * per); if (q > p) o += S.r(x + 2, y + 2 + (p - a) / GB * (z - 4), z - 4, (q - p) / GB * (z - 4), 'f-' + k, `opacity="${op}"`); }); }); void tot; void h; return o + (count() > 400 ? S.t(w - 4, h - 4, '只画出前 400 块', 'end sm b') : ''); } });
      function count() { return Math.ceil(st.N * (st.k === 'train' ? 16 : 2) / GB); }
      const N = nums(s, [['m', '需要显存'], ['g', '至少几块 H100']]), sl = slider(s, { label: '参数量', min: 1e9, max: 2e12, value: st.N, log: true, k: 'lv', fmt: x => cn(x), on: x => { st.N = x; up(); } }), r = row(s); [['8B', 8e9], ['GPT-3', 1.746e11], ['405B', 4.05e11], ['DeepSeek-V3', 6.71e11]].forEach(([t, x]) => btn(r, t, () => { st.N = x; sl.set(x); up(); })); seg(s, { label: '用来做什么', opts: [['train', '训练，16 字节'], ['use', '只推理，2 字节']], value: 'train', on: x => { st.k = x; up(); } });
      const up = () => { v.now(); const b = st.N * (st.k === 'train' ? 16 : 2); N({ m: b >= 1e12 ? num(b / 1e12, 1) + ' TB' : num(b / 1e9, 0) + ' GB', g: count() }); s.say(st.k === 'train' ? '这只是把账本摊开的最低要求。为了算得快，实际用的显卡要多得多。' : '只用不练，扔掉梯度和两本账，参数也减半存成 16 位，占用只剩八分之一。'); }; up(); void clamp;
    },
    cut(el) {
      const { stage, view, S, seg, player, range, clamp, lerp, ease } = LLM, T = { data: ['数据并行', '每块卡都有完整的模型，读不同的数据。走完一步，互相交换全部梯度。'], tensor: ['张量并行', '每张表竖着切成 4 份，一块卡一份。每过一层都要交换一次结果。'], pipe: ['流水线并行', '每块卡管几层。只在交界处把结果递给下一块。'] }, st = { k: 'data' }; let t = 0;
      const s = stage(el, { wide: true, title: '同一座塔，三种切法', hint: '示意：8 层的模型，4 块显卡，颜色浓淡代表不同的卡。红线是显卡之间要传的东西。' }), op = [1, .72, .48, .28];
      const v = view(s, { h: w => clamp(w * .36, 250, 330), label: '三种并行方式', draw(w, h) { const q = ease(clamp(t, 0, 1)), top = 46, bh = (h - top - 34) / 8, k = st.k; let o = ''; const tile = (x, y, ww, hh, g) => S.r(x, y, ww, hh - 3, 'f-lv', `opacity="${op[g]}" rx="2"`); if (k === 'data') { const W = w / 4; range(4, g => { const cx = w / 2 + (g - 1.5) * W * q, bw = Math.min(150, W * .6); range(8, l => { o += tile(cx - bw / 2, top + l * bh, bw, bh, g); }); if (q > .6) { o += S.t(cx, top - 14, '卡 ' + (g + 1), 'mid b') + S.t(cx, h - 8, '数据 ' + (g + 1), 'mid sm b f-qing'); if (g < 3) o += S.arrow(cx + bw / 2 + 5, top + 4 * bh, cx + W - bw / 2 - 5, top + 4 * bh, 'zhu', 3); } }); }
          if (k === 'tensor') { const bw = Math.min(520, w * .62), g0 = lerp(0, Math.min(46, w * .05), q); range(4, g => { const x = w / 2 - (bw + 3 * g0) / 2 + g * (bw / 4 + g0); range(8, l => { o += tile(x, top + l * bh, bw / 4 - 2, bh, g); if (q > .6 && g < 3) o += S.l(x + bw / 4 + 2, top + (l + .45) * bh, x + bw / 4 + g0 - 5, top + (l + .45) * bh, 's-zhu', 3); }); if (q > .6) o += S.t(x + bw / 8, top - 14, '卡 ' + (g + 1), 'mid b'); }); if (q > .6) o += S.t(w / 2, h - 8, '同一批数据', 'mid sm b f-qing'); }
          if (k === 'pipe') { const bw = Math.min(170, w * .19), W = w / 4.2; range(4, g => { const cx = lerp(w / 2, w / 2 + (g - 1.5) * W, q); range(2, i => { const l = g * 2 + i; o += tile(cx - bw / 2, top + l * bh, bw, bh, 3 - g); }); if (q > .6) { o += S.t(cx, top + g * 2 * bh - 12, '卡 ' + (g + 1), 'mid b'); if (g < 3) o += S.p(`M${cx + bw / 2 + 4} ${top + (g * 2 + 1) * bh}H${cx + W}V${top + (g * 2 + 2) * bh - 32}`, 's-zhu f-none', 3); } }); if (q > .6) o += S.t(w / 2 - 1.5 * W, h - 8, '数据从这里进', 'mid sm b f-qing'); } return o; } });
      const pl = player(s, { n: 1, sec: 1.1, hold: 0, on: x => { t = x; v.draw(); }, cap: () => T[st.k][1] }); seg(s, { label: '切法', opts: Object.entries(T).map(([k, x]) => [k, x[0]]), value: 'data', on: k => { st.k = k; pl.reset(); LLM.calm ? pl.go(1) : pl.run(); } });
    },
    ring(el) {
      const { stage, view, S, player, btn, row, range, clamp, lerp, ease, num } = LLM, K = 4; let G, F; const s = stage(el, { wide: true, title: '传两圈，人人拿到总和', hint: '四块显卡，每块的梯度切成 4 段。红色越浓，说明这一格里已经加进了越多人的数。' });
      const make = r => { G = range(K, () => range(K, () => 1 + Math.floor(r() * 9))); F = [{ v: G.map(x => x.slice()), c: G.map(x => x.map(() => 1)), mv: [] }]; for (let p = 0; p < 2 * (K - 1); p++) { const a = F[p], v = a.v.map(x => x.slice()), c = a.c.map(x => x.slice()), mv = []; range(K, g => { const ch = p < K - 1 ? (g - p + 2 * K) % K : (g + 1 - (p - K + 1) + 2 * K) % K, to = (g + 1) % K; mv.push([g, ch, to, a.v[g][ch], a.c[g][ch]]); if (p < K - 1) { v[to][ch] += a.v[g][ch]; c[to][ch] += a.c[g][ch]; } else { v[to][ch] = a.v[g][ch]; c[to][ch] = a.c[g][ch]; } }); F.push({ v, c, mv }); } }; make(NN.rng(4)); let T = 0;
      const v = view(s, { h: w => clamp(w * .36, 300, 340), label: '环形通信', draw(w, h) { const z = clamp(w / 9.2, 34, 50), cw = z * 4 + 18, gx = Math.min(w - cw * 2, 260), x0 = w / 2 - (cw * 2 + gx) / 2, P = [[x0, 34], [x0 + cw + gx, 34], [x0 + cw + gx, h - 34 - z * 1.2], [x0, h - 34 - z * 1.2]], i = Math.min(2 * (K - 1) - 1, Math.floor(T)), f = T >= 6 ? 1 : T - i, A = F[T >= 6 ? 6 : i], M = F[i + 1].mv, tile = (x, y, val, c, o2 = '') => S.zi(x, y, z - 4, val, 'f-paper', '', o2).replace('class="f-paper s-ink"', `class="s-ink" style="fill:color-mix(in oklab,var(--zhu) ${(c - 1) / 3 * 100}%,var(--paper))"`).replace('class="mid "', `class="mid ${c > 2 ? 'f-paper' : ''}"`); let o = ''; const mid = z * .6 + 34; o += S.arrow(x0 + cw + 6, mid, x0 + cw + gx - 6, mid, 'ink2', 2) + S.arrow(x0 + cw + gx + cw / 2, 34 + z * 1.2 + 8, x0 + cw + gx + cw / 2, h - 34 - z * 1.2 - 30, 'ink2', 2) + S.arrow(x0 + cw + gx - 6, h - mid, x0 + cw + 6, h - mid, 'ink2', 2) + S.arrow(x0 + cw / 2, h - 34 - z * 1.2 - 8, x0 + cw / 2, 34 + z * 1.2 + 8, 'ink2', 2);
          P.forEach(([x, y], g) => { o += S.t(x, g < 2 ? y - 12 : y + z * 1.2 + 24, '显卡 ' + (g + 1), 'b'); range(K, c => { o += tile(x + c * z + (c ? 0 : 0), y, A.v[g][c], A.c[g][c]); }); }); if (T < 6 && f > 0) { const u = ease(clamp(f * 1.25, 0, 1)); M.forEach(([g, c, to, val, cc]) => { const a = P[g], b = P[to], hit = u >= 1, x = lerp(a[0] + c * z, b[0] + c * z, u), y = lerp(a[1], b[1], u); o += hit ? S.r(b[0] + c * z - 2, b[1] - 2, z, z * 1.2, 'f-none s-zhu', 'stroke-width="3" rx="4"') : tile(x, y, val, cc); if (hit) o += tile(b[0] + c * z, b[1], F[i + 1].v[to][c], F[i + 1].c[to][c]); }); } return o; } });
      const pl = player(s, { n: 6, sec: 1.3, hold: .7, on: t => { T = t; v.draw(); }, cap: k => k === 0 ? '每块显卡手里是自己算出的 4 段梯度。' : k <= 3 ? `第一圈，第 ${k} 步：每块卡把一段发给下一块，对方加到自己的数上。${k === 3 ? '现在每块卡恰好有一段是全员的总和。' : ''}` : `第二圈，第 ${k - 3} 步：把已经加好的那一段传给下一块，直接覆盖。${k === 6 ? '全部四段，人人一样。除以 4 就是平均梯度。' : ''}` }); btn(row(s), '换一组数', () => { make(Math.random); pl.reset(); pl.run(); }, 'go'); void num;
    },
    pipeline(el) {
      const { stage, view, S, slider, nums, player, num, range, clamp } = LLM, st = { p: 4, m: 4 }; let T = 0; const s = stage(el, { wide: true, title: '切成小批，流水线才不空转', hint: '每行是一块显卡，从左到右是时间。蓝色是前向，红色是反向，数字是第几小批，空白就是在干等。' });
      const v = view(s, { h: w => 34 + st.p * (w < 600 ? 34 : 40), label: '流水线时间表', draw(w, h) { const n = 2 * (st.m + st.p - 1), l = w < 600 ? 34 : 62, u = (w - l) / n, rh = (h - 34) / st.p, tt = T * n; let o = ''; range(st.p, g => { o += S.t(0, 8 + g * rh + rh / 2, w < 600 ? '卡' + (g + 1) : '显卡 ' + (g + 1), 'sm b') + S.r(l, 6 + g * rh, w - l, rh - 6, 'f-card'); range(st.m, b => { for (const [t0, k] of [[g + b, 'qing'], [st.m + st.p - 1 + (st.p - 1 - g) + b, 'zhu']]) { if (t0 >= tt) continue; const ww = Math.min(1, tt - t0) * u; o += S.r(l + t0 * u + 1, 6 + g * rh, ww - 2, rh - 6, 'f-' + k, 'rx="2"'); if (ww > 15) o += S.t(l + (t0 + .5) * u, 6 + g * rh + rh / 2 + 2, b + 1, 'mid sm b f-paper'); } }); }); return o + S.l(l + tt * u, 0, l + tt * u, h - 26, 's-ink', 2) + S.arrow(l, h - 14, w, h - 14, 'ink', 1.5) + S.t(l, h - 0, '时间', 'sm b'); } });
      const N = nums(s, [['u', '显卡忙碌的比例'], ['b', '空等的比例', 'er']]), pl = player(s, { n: 1, sec: 5, hold: 0, on: t => { T = t; v.draw(); } }), up = () => { const b = (st.p - 1) / (st.m + st.p - 1); N({ u: num((1 - b) * 100, 0) + '%', b: num(b * 100, 0) + '%' }); v.now(); pl.go(1); s.say(`空等的比例 = (p − 1) ÷ (m + p − 1) = ${st.p - 1} ÷ ${st.m + st.p - 1}。${st.m === 1 ? '不切小批，任何时刻只有一块卡在干活。' : st.m >= st.p * 3 ? '小批切得够多，流水线几乎一直是满的。' : '小批越多，空白越少；显卡越多，空白越多。'}`); };
      slider(s, { label: '几块显卡 p', min: 2, max: 8, step: 1, value: 4, fmt: x => x + ' 块', on: x => { st.p = x; up(); } }); slider(s, { label: '切成几小批 m', min: 1, max: 16, step: 1, value: 4, k: 'qing', fmt: x => x + ' 批', on: x => { st.m = x; up(); } }); const b = (st.p - 1) / (st.m + st.p - 1); N({ u: num((1 - b) * 100, 0) + '%', b: num(b * 100, 0) + '%' }); s.say('空等的比例 = (p − 1) ÷ (m + p − 1) = 3 ÷ 7。'); void clamp;
    },
    float(el) {
      const { stage, view, S, seg, btn, row, nums, num, sci, range, clamp } = LLM, F = { f32: ['FP32', 8, 23], bf16: ['BF16', 8, 7], f16: ['FP16', 5, 10], f8: ['FP8', 4, 3] }, st = { f: 'bf16', b: [] }, s = stage(el, { wide: true, title: '拨一拨二进制位', hint: '点格子可以翻转 0 和 1。灰底是正负号，黄底是指数，蓝底是尾数。' });
      const enc = (x, [, e, m]) => { const B = 2 ** (e - 1) - 1, neg = x < 0, a = Math.abs(x); if (!a) return range(1 + e + m, () => 0); let q = Math.floor(Math.log2(a)); q = clamp(q, 1 - B, st.f === 'f8' ? 8 : B); let f = a / 2 ** q; let M = Math.round((f - 1) * 2 ** m); if (f < 1) { M = Math.round(f * 2 ** m); q = -B; } else if (M >= 2 ** m) { M = 0; q++; } const E = q + B, bits = (n, k) => range(k, i => Math.floor(n / 2 ** (k - 1 - i)) % 2); return [neg ? 1 : 0, ...bits(E, e), ...bits(M, m)]; };
      const dec = (b, [, e, m]) => { const B = 2 ** (e - 1) - 1, E = b.slice(1, 1 + e).reduce((a, x) => a * 2 + x, 0), M = b.slice(1 + e).reduce((a, x) => a * 2 + x, 0), g = b[0] ? -1 : 1, top = 2 ** e - 1; if (e === 4 ? E === top && M === 2 ** m - 1 : E === top) return { v: e !== 4 && M === 0 ? g * Infinity : NaN, E, M, B }; return { v: E === 0 ? g * M / 2 ** m * 2 ** (1 - B) : g * (1 + M / 2 ** m) * 2 ** (E - B), E, M, B, sub: E === 0 }; };
      const fmt = v => isNaN(v) ? '不是数' : !isFinite(v) ? '无穷大' : v === 0 ? '0' : Math.abs(v) >= 1e6 || Math.abs(v) < 1e-4 ? sci(v, 3) : String(+v.toPrecision(8)).replace('-', '−'); st.b = enc(1, F.bf16);
      const v = view(s, { h: w => { const n = 1 + F[st.f][1] + F[st.f][2], z = Math.min(52, Math.max(30, w / n - 4)), c = Math.max(1, Math.floor(w / (z + 4))); return Math.ceil(n / c) * (z * 1.35 + 10) + 74; }, label: '二进制位', draw(w, h) { const f = F[st.f], n = 1 + f[1] + f[2], z = Math.min(52, Math.max(30, w / n - 4)), c = Math.max(1, Math.floor(w / (z + 4))), d = dec(st.b, f); let o = ''; st.b.forEach((b, i) => { const x = (i % c) * (z + 4), y = Math.floor(i / c) * (z * 1.35 + 10) + 2, k = i === 0 ? 'ink2' : i <= f[1] ? 'huang' : 'qing'; o += `<g ${S.hit('b:' + i, `第 ${i + 1} 位，现在是 ${b}`)}>` + S.r(x, y, z, z * 1.35, b ? 'f-' + k : 'f-card', `rx="4" class2=""`) + S.r(x, y, z, z * 1.35, 'f-none s-' + (k === 'ink2' ? 'ink2' : k), 'rx="4" stroke-width="2.5"') + `<text x="${x + z / 2}" y="${y + z * .86}" class="mid ${b && k !== 'huang' ? 'f-paper' : ''}" style="font:700 ${z * .56}px var(--song);${b && k === 'huang' ? 'fill:#13222b' : ''}">${b}</text></g>`; });
          return o + S.t(0, h - 38, isNaN(d.v) || !isFinite(d.v) ? '指数全是 1，留给特殊值' : `${st.b[0] ? '−' : '＋'} ${d.sub ? '0' : '1'}.${st.b.slice(1 + f[1]).join('')} × 2^(${d.sub ? 1 : d.E} − ${d.B})`, 'b', 'style="font-family:ui-monospace,Menlo,monospace;font-size:' + (w < 500 ? 13 : 17) + 'px"') + S.t(0, h - 6, '= ' + fmt(d.v), 'xl'); }, hit: { b(i) { st.b[+i] ^= 1; up(); } } });
      const N = nums(s, [['r', '能表示的最大数'], ['e', '1 旁边最近的数'], ['m', '占几个字节']]), sg = seg(s, { label: '格式', opts: Object.entries(F).map(([k, f]) => [k, f[0]]), value: 'bf16', on: k => { const x = dec(st.b, F[st.f]).v; st.f = k; st.b = enc(isFinite(x) ? x : 1, F[k]); v.now(); up(); } }), r = row(s); [['1', 1], ['0.1', .1], ['1 ＋ 0.0001', 1.0001], ['1000', 1000], ['−0.00000001', -1e-8]].forEach(([t, x]) => btn(r, t, () => { st.b = enc(x, F[st.f]); st.x = x; up(); const y = dec(st.b, F[st.f]).v; s.say(Math.abs(y - x) < Math.abs(x) * 1e-7 ? `${F[st.f][0]} 能准确存下 ${t}。` : `想存 ${t}，实际只能存成 ${fmt(y)}，误差 ${num(Math.abs(y - x) / Math.abs(x) * 100, 2)}%。${x === 1.0001 && y === 1 ? '那点更新完全丢了。' : ''}`); }));
      const up = () => { const f = F[st.f], mx = st.f === 'f8' ? 448 : (2 - 2 ** -f[2]) * 2 ** (2 ** (f[1] - 1) - 1); v.draw(); N({ r: mx > 1e6 ? sci(mx, 1) : num(mx, 0), e: String(+(1 + 2 ** -f[2]).toPrecision(8)), m: (1 + f[1] + f[2]) / 8 }); }; up(); s.say('BF16 和 FP32 范围一样大，只是粗糙得多。FP16 尾数更细，但超过 65504 就溢出。'); void sg;
    },
    failure(el) {
      const { stage, split, view, S, axes, slider, nums, btn, row, num, clamp, range } = LLM, st = { d: 3, M: 3.1, t: 34, seed: 3 }, s = stage(el, { wide: true, title: '多久存一次档', hint: '左边是 24 小时的模拟：绿色是有效训练，黄色是存档，红色是故障后作废、需要重做的部分。右边是浪费的比例随存档间隔的变化。' }), [A, B] = split(s, 'two w'); let ev = [];
      const cost = t => st.d / t + t / 2 / (st.M * 60), sim = () => { const R = NN.rng(st.seed); ev = []; let t = 0, saved = 0, run = 0, nx = -Math.log(1 - R()) * st.M * 60, seg0 = 0; while (t < 1440) { const e = seg0 + st.t, ce = e + st.d; if (nx < ce) { ev.push(['bad', seg0, Math.min(nx, 1440)]); if (nx < 1440) ev.push(['x', nx, nx]); t = nx + 4; ev.push(['idle', nx, Math.min(1440, t)]); seg0 = t; nx = t - Math.log(1 - R()) * st.M * 60; } else { ev.push(['ok', seg0, Math.min(e, 1440)]); if (e < 1440) ev.push(['ck', e, Math.min(ce, 1440)]); t = seg0 = ce; } } void saved; void run; };
      const v1 = view(s, { into: A, h: w => 4 * 58 + 24, label: '一天的训练时间线', draw(w, h) { const R4 = 4, per = 1440 / R4, X = (m, r) => (m - r * per) / per * w; let o = ''; range(R4, r => { const y = r * 58 + 22; o += S.r(0, y, w, 30, 'f-card') + S.t(0, y - 5, `第 ${r * 6} 小时`, 'sm f-ink2'); for (const [k, a, b] of ev) { const p = Math.max(a, r * per), q = Math.min(b, (r + 1) * per); if (k !== 'x' && q > p) o += S.r(X(p, r), y, X(q, r) - X(p, r), 30, { ok: 'f-lv', bad: 'f-zhu', ck: 'f-huang', idle: 'f-ink' }[k], k === 'bad' ? 'opacity=".75"' : ''); if (k === 'x' && a >= r * per && a < (r + 1) * per) { const x = X(a, r); o += S.p(`M${x - 6} ${y + 9}l12 12M${x + 6} ${y + 9}l-12 12`, 's-paper f-none', 6) + S.p(`M${x - 6} ${y + 9}l12 12M${x + 6} ${y + 9}l-12 12`, 's-zhu f-none', 3); } } }); void h; return o; } });
      const v2 = view(s, { into: B, h: 256, label: '存档间隔与浪费', draw(w, h) { const a = axes({ w, h, l: 46, x: [4, 400], logx: true, y: [0, .6], yt: [0, .2, .4, .6], fy: x => num(x * 100, 0) + '%', xt: [5, 20, 60, 180, 360], fx: x => x < 60 ? x + ' 分' : trim(x / 60) + ' 时', yl: '浪费的时间' }), o = Math.sqrt(2 * st.d * st.M * 60), pts = range(91, i => 4 * 100 ** (i / 90)), P = f => S.path(pts.filter(t => f(t) < .62).map(t => [a.X(t), a.Y(f(t))])); return a.svg + S.p(P(t => st.d / t), 's-huang f-none', 3) + S.p(P(t => t / 2 / (st.M * 60)), 's-zhu f-none', 3) + S.p(P(cost), 's-ink f-none', 4) + S.l(a.X(o), a.Y(0), a.X(o), a.Y(cost(o)), 's-ink dash', 1.5) + S.t(a.X(o), a.Y(0) - 8, `最佳 ${num(o, 0)} 分`, 'mid sm b halo') + S.c(a.X(st.t), a.Y(Math.min(.6, cost(st.t))), 9, 'f-ink s-paper', 'stroke-width="3"') + S.t(a.X(5), a.Y(.02) - 4, '', '') ; } }), trim = LLM.trim;
      const N = nums(s, [['w', '浪费的时间', 'er'], ['o', '公式给出的最佳间隔']]), up = () => { sim(); v1.draw(); v2.draw(); const o = Math.sqrt(2 * st.d * st.M * 60), n = ev.filter(e => e[0] === 'x').length; N({ w: num(cost(st.t) * 100, 0) + '%', o: num(o, 0) + ' 分钟' }); s.say(`这一天坏了 ${n} 次。${st.t < o * .6 ? '存得太勤，黄色一条接一条。' : st.t > o * 1.7 ? '存得太稀，一坏就是一大段红色。' : '两种浪费差不多齐，已经接近最佳。'}右图黄线是存档的开销，红线是重做的开销，最上面那条是两者之和。`); };
      slider(s, { label: '多久存一次', min: 5, max: 360, value: 34, log: true, fmt: x => num(x, 0) + ' 分钟', on: x => { st.t = x; up(); } }); slider(s, { label: '存一次要多久', min: .5, max: 15, step: .5, value: 3, k: 'huang', fmt: x => num(x, 1) + ' 分钟', on: x => { st.d = x; up(); } }); slider(s, { label: '平均多久坏一次', min: 1, max: 48, value: 3.1, log: true, k: 'zhu', fmt: x => num(x, 1) + ' 小时', on: x => { st.M = x; up(); } }); btn(row(s), '换一天', () => { st.seed++; up(); }); up(); void clamp;
    }
  },
  code: { ring: `import numpy as np
rng = np.random.default_rng(0)

K = 4                                                  # 4 块显卡，围成一圈
grad = rng.integers(1, 10, (K, 8)).astype(float)       # 每块卡自己算出的梯度
buf = [list(np.split(g.copy(), K)) for g in grad]      # 各自切成 K 段

for step in range(K - 1):                              # 第一圈：边传边加
    send = [buf[g][(g - step) % K].copy() for g in range(K)]
    for g in range(K):
        buf[(g + 1) % K][(g - step) % K] += send[g]

for step in range(K - 1):                              # 第二圈：把加好的散开
    send = [buf[g][(g + 1 - step) % K].copy() for g in range(K)]
    for g in range(K):
        buf[(g + 1) % K][(g + 1 - step) % K] = send[g]

print("直接相加:", grad.sum(0))
for g in range(K): print(f"显卡 {g + 1}  :", np.concatenate(buf[g]))` }
});
