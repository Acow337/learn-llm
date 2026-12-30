LLM.chapter({
  id: 'network', vol: 5, title: '一万块显卡之间的路', topic: '互联、通信时间与胖树', ask: '几千块显卡要像一块那样算，它们之间的话怎么传，传多久？路明明够宽，为什么还会堵？',
  html: String.raw`
<section class="part gut"><h2>先分清“位”和“字节”</h2>
<div class="note"><p>一块显卡装不下、算不完，就用一万块。从这里开始，难的不再是“算”，而是“说话”。</p></div>
<p>卖网络的人按<b>位</b>（bit，小写 b）报速度，卖存储的人按<b>字节</b>（byte，大写 B）报大小。1 个字节是 8 位。所以一张 400 Gb/s 的网卡，一秒只能送 50 GB。</p>
<p>还有一处容易看错：NVLink 标的每秒 900 GB，是来和去两个方向加在一起，单向只有 450 GB。都换算成单向以后，从近到远是这样：</p>
<div class="scroll wide"><table><thead><tr><th>从哪里拿数据</th><th>走什么</th><th class="num">单向每秒</th><th class="num">比显存慢几倍</th></tr></thead><tbody>
<tr><td>自己旁边的显存</td><td>HBM</td><td class="num">3350 GB</td><td class="num">1</td></tr>
<tr><td>同一台机器的另一块显卡</td><td>NVLink</td><td class="num">450 GB</td><td class="num">7</td></tr>
<tr><td>另一台机器的显卡</td><td>网卡、网线、交换机</td><td class="num">50 GB</td><td class="num">67</td></tr></tbody></table></div>
<p>训练集群里，通常 8 块显卡装一台机器，每块显卡配一张自己的网卡。一台机器就像一条大船，船上的人当面说话，船和船之间要靠旗语。点两块显卡，看看数据怎么走：</p></section>
<figure data-viz="route"></figure>
<section class="part gut"><h2>起步价，加里程费</h2>
<p>寄一包数据要多久？跟打车一样。<b>起步价</b>是第一个字节从出发到抵达的时间，叫<dfn>延迟</dfn>，记作 α。<b>里程费</b>看包裹多大：n 个字节，除以带宽 β。</p>
<div class="eq">$$T(n)=\alpha+\frac{\da{n}}{\beta}$$</div>
<p>跨交换机的 α 大约 3.7 微秒，β 是每秒 50 GB。什么时候两部分一样多？</p>
<div class="eq">$$\da{n}=\alpha\beta=3.7\times10^{-6}\times5\times10^{10}\approx 185\ \text{KB}$$</div>
<p class="read">比 185 KB 小的包裹，大半时间花在起步上；比它大得多的，时间几乎全在路上。</p>
<p>所以训练框架从不一个张量一个张量地寄梯度，而是凑成几十上百 MB 的一大包再寄。</p></section>
<section class="part gut"><h2>不经过处理器，直接递到手里</h2>
<p>老式的网络程序，数据要先从显存倒进处理器的内存，再交给网卡；到了对面，再倒一次。多倒两趟，又慢又占处理器。</p>
<p><dfn>RDMA</dfn> 让网卡自己去读写对方的显存，中间谁也不惊动。常见的有两种：InfiniBand，从头到脚为这种用法设计的专用网络；RoCE，让以太网也能这样直来直去。DeepSeek 在论文里量过 64 字节的小消息走一趟要多久：</p>
<div class="scroll wide"><table><thead><tr><th></th><th class="num">在同一台交换机下</th><th class="num">要经过上层交换机</th></tr></thead><tbody>
<tr><td>InfiniBand</td><td class="num">2.8 微秒</td><td class="num">3.7 微秒</td></tr>
<tr><td>RoCE</td><td class="num">3.6 微秒</td><td class="num">5.6 微秒</td></tr></tbody></table></div></section>
<section class="part gut"><h2>大家一起对账</h2>
<p>第 17 章讲过，每训练一步，所有显卡都要把各自的梯度加起来，人手一份总和。这叫 All-Reduce。当时用的是环：每人只跟右边的邻居说话，转两圈。</p>
<p>环让每条线都一直忙着，很省带宽。可是它要走 $2(K-1)$ 步，每一步都付一次起步价。K 等于 16384 时，光起步价就是：</p>
<div class="eq">$$2\times16383\times3.7\ \text{微秒}\approx 0.12\ \text{秒}$$</div>
<p>换个办法。第 1 轮，跟隔壁的交换；第 2 轮，跟隔 2 个的交换；第 3 轮，跟隔 4 个的交换。每过一轮，手里攒到的份数<b>翻一倍</b>：</p></section>
<figure data-viz="butterfly"></figure>
<section class="part gut"><h2>翻几番就够</h2>
<p>8 个人翻 3 番就够，因为 2×2×2=8。“2 要翻几番才等于 K”，写作 $\log_2 K$，叫以 2 为底的<dfn>对数</dfn>。人数从 8 涨到 16384，翻番的次数只从 3 涨到 14。</p>
<p>便宜没有白占的。翻倍法每一轮都要寄<b>整包</b>数据，14 轮就是 14 包；环一共只寄差不多 2 包，一圈用来加，一圈用来发。</p>
<p>还有第三种办法，把两边的好处合起来：先一轮一轮把数据对半切开，每人只负责加其中一小段；再一轮一轮把加好的小段拼回去。</p>
<div class="scroll wide"><table><thead><tr><th>办法</th><th>付几次起步价</th><th>每人寄出多少</th><th>脾气</th></tr></thead><tbody>
<tr><td>环</td><td>$2(K-1)$</td><td>$2\frac{K-1}{K}\,\da{G}$</td><td>包裹大时划算，只跟邻居说话，路上不打架</td></tr>
<tr><td>翻倍</td><td>$\log_2 K$</td><td>$\log_2 K\cdot \da{G}$</td><td>只适合小包裹</td></tr>
<tr><td>先切再拼</td><td>$2\log_2 K$</td><td>$2\frac{K-1}{K}\,\da{G}$</td><td>纸面上两头都好，可同伴越隔越远，容易在路上撞车</td></tr></tbody></table></div>
<p class="read">K 是显卡数，G 是每块卡手里那包梯度的大小。</p></section>
<figure data-viz="alphabeta"></figure>
<section class="part gut"><h2>真正在用的</h2>
<p>英伟达的通信库叫 NCCL，最常用的是环和树两类。它的树是成对的：每块显卡在一棵里当树枝，在另一棵里当树叶，两棵各管一半数据。这样步数只随 $\log_2 K$ 增长，带宽也能用满。默认情况下，它会自己挑一种。</p>
<p>真实的集群还常常分层对账：先在机箱里用 NVLink 加一遍，机箱之间再走网络加一遍，最后回到机箱里散开。</p></section>
<section class="part gut"><h2>为什么张量并行不出机箱</h2>
<p>有了这把尺子，就能回答第 17 章留下的问题。4050 亿参数的模型，每一层的中间结果是 8192 个词元，每个 16384 个数，每个数 2 字节，共 268 MB。8 块显卡切开一层，前向和反向一共要对账 4 次。</p>
<ul class="steps"><li><span>走 NVLink，每次对账：</span>$$2\times\tfrac78\times\frac{268\ \text{MB}}{450\ \text{GB/秒}}\approx 1.0\ \text{毫秒}$$</li>
<li><span>走网卡，每次对账：</span>$$2\times\tfrac78\times\frac{268\ \text{MB}}{50\ \text{GB/秒}}\approx 9.4\ \text{毫秒}$$</li>
<li><span>而 8 块显卡算完这一层，只要大约：</span>$$33\ \text{毫秒}$$</li></ul>
<p>在机箱里，4 次对账花 4 毫秒，还能接受。出了机箱要 38 毫秒，比计算本身还长。所以张量并行只切到 8 份，正好一台机器。</p>
<p>反过来想：机箱要是更大呢？英伟达的 NVL72 机柜，就是把 72 块显卡全用 NVLink 连在一起。</p></section>
<section class="part gut"><h2>用小交换机，搭一张大网</h2>
<p>一台交换机的口是有限的，比如 64 个。怎么用它们连起几万块显卡，还让任意两块都能全速说话？</p></section>
<figure data-viz="grow"></figure>
<section class="part gut"><h2>一半朝下，一半朝上</h2>
<p>秘诀是每台交换机的口对半分：一半朝下接显卡，一半朝上接别的交换机。下面能涌上来多少，上面就有多宽的路。这种越往上越宽的结构，叫<dfn>胖树</dfn>。设每台交换机 k 个口：</p>
<ul class="steps"><li><span>两层。上层每台有 k 个口，所以能接 k 台下层；下层每台接 k÷2 块显卡：</span>$$k\times\frac k2=\frac{k^2}{2}\quad\Rightarrow\quad 64\text{ 口}:\ 2048\ \text{块}$$</li>
<li><span>三层。把两层的结构当成一组，组里再留一半的口朝上，一共 k 组，每组 k²÷4 块：</span>$$k\times\frac{k^2}{4}=\frac{k^3}{4}\quad\Rightarrow\quad 64\text{ 口}:\ 65536\ \text{块}$$</li></ul>
<p class="read">多一层，人数乘 32。代价是交换机从 96 台变成 5120 台，摊到每块显卡上的网络成本也跟着涨。</p>
<p>舍不得花这么多钱，就让朝上的路窄一点，叫<dfn>收敛</dfn>。Llama 3 的集群每 3072 块显卡一组，组内任意两块都能全速说话；组与组之间，只留了七分之一的带宽。所以派活的时候，话多的显卡要尽量排在同一组里。</p></section>
<section class="part gut"><h2>路够宽，还是会堵</h2>
<p>从一台交换机到另一台，朝上有好几条路可选。走哪条？传统办法是抽签：按收件人和寄件人算一个数，决定这股流量从头到尾走哪条路，叫 ECMP。</p>
<p>办公楼的网络里有成千上万股小流量，抽签的结果自然很均匀。训练却只有寥寥几股，每一股都又粗又长。4 股流量抽 4 条路，正好一条路一股的机会只有：</p>
<div class="eq">$$\frac{4\times3\times2\times1}{4^4}=\frac{24}{256}\approx 9.4\%$$</div>
<p class="read">第一股随便挑，第二股有 3 条空路，第三股 2 条，第四股 1 条。换成 8 股挑 8 条路，机会只剩 0.24%。</p>
<p>两股挤在一条路上，速度就各剩一半。而对账要等所有人：最慢的那一股，就是全体的速度。</p></section>
<figure data-viz="fattree"></figure>
<section class="part gut"><h2>怎么治堵</h2>
<ul><li><b>把一股拆成很多股。</b>Llama 3 在每两块显卡之间开 16 股流量，抽 16 次签，就均匀多了。</li>
<li><b>每个包裹各走各的路。</b>交换机随时挑最空的那条，到了终点再按编号排好队。</li>
<li><b>让常说话的人离得近。</b>把各台机器的 1 号显卡都插在同一台交换机上，2 号都插在另一台，叫<dfn>轨道</dfn>布线。同号之间对账，一跳就到。</li></ul>
<p>训练网络和普通网络最大的不同就在这里：普通网络在乎平均有多快，训练只在乎<b>最慢的那一个</b>。</p></section>
<section class="part gut"><h2>代码</h2><p>先验证“先切再拼”真的能让人人拿到总和，再算一算 1024 块显卡上，两种办法各要多久：</p><div class="wide" data-code="cost"></div></section>`,
  sum: ['离得越远越慢：显存、NVLink、网卡的单向带宽，大约是 67 比 9 比 1。', '通信时间 = 起步价 + 大小 ÷ 带宽。小包裹怕步数多，大包裹怕份数多。', '胖树让任意两块显卡都能全速说话；可几股大流量抽签选路，还是会撞车，全体都要等最慢的那一股。'],
  quiz: { q: '一张 400 Gb/s 的网卡，送出 100 GB 的梯度，最快要多久？', opts: ['0.25 秒', '2 秒', '16 秒'], right: 1, why: '网络按“位”报速度：400 Gb/s 除以 8，是每秒 50 GB。100 ÷ 50 = 2 秒。忘了除以 8，就会算成 0.25 秒，这是新手最常犯的错。' },
  viz: {
    route(el) {
      const { stage, view, S, slider, seg, nums, loop, trim, range, sci } = LLM, st = { a: '0:0', b: '2:3', n: 2.68e8, d: 0, next: 'a' }; let ph = 30;
      const tm = x => x < 1e-3 ? trim(x * 1e6) + ' 微秒' : x < 1 ? trim(x * 1e3) + ' 毫秒' : trim(x) + ' 秒', gb = x => x >= 1e9 ? trim(x / 1e9) + ' GB' : x >= 1e6 ? trim(x / 1e6) + ' MB' : x >= 1e3 ? trim(x / 1e3) + ' KB' : Math.round(x) + ' 字节', kind = () => { const [p, q] = [st.a[0], st.b[0]]; return p === q ? 0 : (p < 2) === (q < 2) ? 1 : 2; };
      const cost = (n = st.n, d = st.d) => { const k = kind(); return [[3.33e-6, 2.8e-6, 3.7e-6][k] + (k && d ? 2e-5 : 0), n / (k ? 5e10 : 4.5e11) + (k && d ? 2 * n / 6.4e10 : 0)]; };
      const s = stage(el, { title: '点两块显卡，寄一包数据', hint: '示意：三台机器，每台只画了 4 块显卡，实际是 8 块。先点寄件的，再点收件的。' });
      const v = view(s, { h: 372, label: '三台机器之间的线路', draw(w) {
        const nar = w < 560, gap = nar ? 8 : 26, sw = Math.min(236, (w - 2 * gap) / 3), x0 = (w - 3 * sw - 2 * gap) / 2, pad = nar ? 6 : 12, gw = (sw - 2 * pad - 8) / 2, gh = 46, Y = 176, sx = i => x0 + i * (sw + gap), mid = i => sx(i) + sw / 2, nic = i => sx(i) + pad + sw * .75 - pad * 1.5, mem = i => sx(i) + pad + gw / 2, stp = Y + 22, G = id => { const [i, j] = id.split(':').map(Number); return [i, sx(i) + pad + (j % 2) * (gw + 8) + gw / 2, Y + 46 + (j >> 1) * (gh + 8) + gh / 2]; }, lf = [(mid(0) + mid(1)) / 2, mid(2)], sp = (lf[0] + lf[1]) / 2, leaf = i => i < 2 ? 0 : 1; let o = '';
        const box = (x, y, bw, t, k = 'f-ink', c = 'f-paper') => S.r(x - bw / 2, y, bw, 32, k, 'rx="3"') + S.t(x, y + 21, t, `mid ${nar ? 'sm ' : ''}b ${c}`);
        for (const i of range(3)) o += S.l(nic(i), Y + 10, lf[leaf(i)] + (i === 0 ? -24 : i === 1 ? 24 : 0), 118, 's-ink2', 2); for (const i of [0, 1]) o += S.l(lf[i], 90, sp + (i ? 26 : -26), 36, 's-ink2', 2);
        for (const i of range(3)) o += S.r(sx(i), Y, sw, 192, 'f-card s-ink', 'rx="5" stroke-width="1.5"');
        const nx = i => sx(i) + pad + gw * 1.5 + 8, [a, ax, ay] = G(st.a), [b, bx, by] = G(st.b); let P;
        if (a === b) P = [[ax, ay], [mid(a) - 2, ay], [mid(a) - 2, Y + 160], [mid(a) + 2, Y + 160], [mid(a) + 2, by], [bx, by]];
        else { const up = (i, x, y) => [[x, y], [mid(i), y], [mid(i), stp + 20], ...(st.d ? [[mem(i), stp + 20], [mem(i), stp], [nx(i), stp]] : [[nx(i), stp + 20], [nx(i), stp]]), [nic(i), Y + 8]], la = leaf(a), lb = leaf(b), px = i => lf[leaf(i)] + (i === 0 ? -24 : i === 1 ? 24 : 0); P = [...up(a, ax, ay), [px(a), 118], ...(la === lb ? [[px(a), 104], [px(b), 104]] : [[lf[la], 90], [sp + (la ? 26 : -26), 36], [sp + (lb ? 26 : -26), 20], [sp + (lb ? 26 : -26), 36], [lf[lb], 90]]), [px(b), 118], ...up(b, bx, by).reverse()]; }
        o += S.p(S.path(P), 's-qing f-none', 5, 'opacity=".45" stroke-linejoin="round" style="pointer-events:none"'); let L = 0; const seg = P.slice(1).map((p, i) => { const d = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); L += d; return d; });
        for (let d = ph % 46; d < L; d += 46) { let i = 0, r = d; while (r > seg[i]) r -= seg[i++]; const f = seg[i] ? r / seg[i] : 0, x = P[i][0] + (P[i + 1][0] - P[i][0]) * f, y = P[i][1] + (P[i + 1][1] - P[i][1]) * f; o += S.r(x - 5, y - 5, 10, 10, 'f-qing s-paper', 'rx="1.5" stroke-width="1.5" style="pointer-events:none"'); }
        o += box(lf[0], 88, nar ? 84 : 110, '交换机') + box(lf[1], 88, nar ? 84 : 110, '交换机') + box(sp, 6, nar ? 104 : 130, '上层交换机');
        for (const i of range(3)) o += S.r(sx(i) + pad, Y + 8, gw, 28, 'f-paper s-rule', 'rx="2" stroke-width="1.5"') + S.t(mem(i), Y + 27, '内存', 'mid sm') + S.r(sx(i) + pad + gw + 8, Y + 8, gw, 28, 'f-paper s-ink2', 'rx="2" stroke-width="1.5"') + S.t(sx(i) + pad + gw * 1.5 + 8, Y + 27, '网卡', 'mid sm b') + S.r(sx(i) + pad, Y + 156, sw - 2 * pad, 26, 'f-ink2', 'rx="2"') + S.t(mid(i), Y + 174, 'NVLink', 'mid sm b f-paper');
        for (const i of range(3)) for (const j of range(4)) { const id = i + ':' + j, [, x, y] = G(id), on = id === st.a || id === st.b; o += `<g ${S.hit('g:' + id, `第 ${i + 1} 台机器的第 ${j + 1} 块显卡`)}>` + S.r(x - gw / 2, y - gh / 2, gw, gh, on ? 'f-qing' : 'f-paper s-ink', 'rx="4" stroke-width="1.5"') + (on ? '' : S.t(x, y + 5, j + 1, 'mid b')) + '</g>'; }
        for (const [id, t] of [[st.a, '寄'], [st.b, '收']]) { const [, x, y] = G(id); o += S.t(x, y + 6, t, 'mid b f-paper', 'style="pointer-events:none"'); } return o;
      }, hit: { g(...p) { const id = p.length > 1 ? p.slice(0, 2).join(':') : String(p[0]); if (id === st[st.next === 'a' ? 'b' : 'a'] && st.next === 'b') return; if (st.next === 'a') { st.a = id; if (id === st.b) st.b = id === '0:0' ? '0:3' : '0:0'; st.next = 'b'; } else { st.b = id; st.next = 'a'; } up(); } } });
      const N = nums(s, [['a', '起步'], ['b', '路上'], ['t', '一共']]), up = () => { const k = kind(), [a, b] = cost(), one = cost(st.n, 0); N({ a: tm(a), b: tm(b), t: tm(a + b) }); v.draw(); s.say(['同一台机器里，走 NVLink，单向每秒 450 GB。', '两台机器插在同一台交换机下，走网线，每秒 50 GB，只有机器内部的九分之一。', '要先上到上层交换机，再下来。起步贵一点，带宽还是每秒 50 GB。'][k] + (k && st.d ? `数据还要在两头的内存里各倒一次，一共慢了 ${trim((a + b) / (one[0] + one[1]), 1)} 倍。` : a > b ? '包裹太小，时间大半花在起步上。' : '')); };
      slider(s, { label: '包裹多大', min: 100, max: 1e11, value: st.n, log: true, k: 'qing', fmt: gb, on: x => { st.n = x; up(); } }); seg(s, { label: '跨机器时', opts: [[0, '网卡直接读显存'], [1, '先倒进内存']], value: 0, on: x => { st.d = +x; up(); } }); up(); void sci;
      const L = loop(s, dt => { ph += dt * 120; v.draw(); }); if (!LLM.calm) L.start();
    },
    butterfly(el) {
      const { stage, view, S, player, nums, btn, row, range, ease, clamp } = LLM, K = 8; let g, T = 0; const make = r => { g = range(K, () => 1 + Math.floor(r() * 9)); }; make(NN.rng(4));
      const val = (i, r) => { let s = 0; const b = i >> r << r; for (let j = b; j < b + (1 << r); j++) s += g[j]; return s; };
      const s = stage(el, { wide: true, title: '每一轮，手里的份数翻一倍', hint: '示意：8 块显卡，每块手里一个数。数字下面的 8 个小格，表示已经加进了谁的那一份。' });
      const v = view(s, { h: 398, label: '翻倍法的三轮交换', draw(w) {
        const l = w > 760 ? 150 : 0, c = (w - l) / K, q = Math.min(42, c * .9), H = 110, y = r => 6 + r * H, x = i => l + (i + .5) * c, now = Math.min(3, Math.floor(T + 1e-6)), f = T >= 3 ? 0 : T - now; let o = '';
        for (let r = 0; r < 3; r++) { const u = r < now ? 1 : r === now ? ease(clamp(f / .8, 0, 1)) : 0; if (l) o += S.t(0, y(r) + 76, `第 ${r + 1} 轮`, 'b' + (r > now ? ' f-ink2' : '')) + S.t(0, y(r) + 98, `跟隔 ${1 << r} 个的交换`, 'sm f-ink2'); range(K, i => { const j = i ^ (1 << r), y1 = y(r) + q + 14, y2 = y(r + 1) - 4, ex = x(i) + (x(j) - x(i)) * u, ey = y1 + (y2 - y1) * u; o += S.l(x(i), y1, x(j), y2, 's-rule', 1.5); if (u) o += S.l(x(i), y1, ex, ey, 's-qing', 2.5) + S.l(x(i), y1, x(i), ey, 's-ink2', 1.5); }); range(K, i => { const j = i ^ (1 << r); if (u > .04 && u < .97) { const px = x(i) + (x(j) - x(i)) * u, py = y(r) + q + 14 + (y(r + 1) - y(r) - q - 18) * u; o += S.r(px - 13, py - 11, 26, 22, 'f-qing s-paper', 'rx="3" stroke-width="1.5"') + S.t(px, py + 5, val(i, r), 'mid sm b f-paper'); } }); }
        for (let r = 0; r <= 3; r++) range(K, i => { const on = r <= now || (r === now + 1 && f > .8), X = x(i) - q / 2, b = i >> r << r; o += S.r(X, y(r), q, q, on ? (r === 3 ? 'f-ink' : 'f-paper s-ink') : 'f-card s-rule', 'rx="4" stroke-width="1.5"') + (on ? S.t(x(i), y(r) + q / 2 + 6, val(i, r), 'mid song lg ' + (r === 3 ? 'f-paper' : '')) : ''); range(K, j => { o += S.r(X + j * q / K + .4, y(r) + q + 3, q / K - .8, 7, on && j >= b && j < b + (1 << r) ? 'f-qing' : 'f-rule', on ? '' : 'opacity=".6"'); }); }); return o; } });
      const N = nums(s, [['r', '走了几轮'], ['m', '每块卡攒到几份', 'da'], ['c', '换成环，要走几步']]), pl = player(s, { n: 3, sec: 1.7, hold: .9, on: t => { T = t; v?.draw(); const r = Math.floor(t + .2); N?.({ r, m: 1 << r, c: 14 }); }, cap: k => ['每块显卡手里只有自己的一份。', '第 1 轮，跟隔壁的交换，相加。人人手里有 2 份。', '第 2 轮，跟隔 2 个的交换，变成 4 份。', `第 3 轮，跟隔 4 个的交换，8 份齐了。每一块显卡手里都是 ${val(0, 3)}，没有组长，也没有人闲着。`][k] });
      btn(row(s), '换一组数', () => { make(Math.random); pl.reset(); pl.run(); });
    },
    alphabeta(el) {
      const { stage, view, S, axes, slider, nums, row, btn, trim, num, clamp, range, lerp } = LLM, al = 3.7e-6, be = 5e10, st = { k: 10, n: 2.68e8 }, F = { ring: (K, G) => [2 * (K - 1) * al, 2 * (K - 1) / K * G / be], dbl: (K, G) => [Math.log2(K) * al, Math.log2(K) * G / be], cut: (K, G) => [2 * Math.log2(K) * al, 2 * (K - 1) / K * G / be] }, NAME = { ring: '环', dbl: '翻倍', cut: '先切再拼' }, STY = { ring: ['s-ink', 3, ''], dbl: ['s-ink2', 2.5, 'dash'], cut: ['s-qing', 3.5, ''] }, sum = a => a[0] + a[1];
      const tm = x => x < 1e-3 ? trim(x * 1e6) + ' 微秒' : x < 1 ? trim(x * 1e3) + ' 毫秒' : trim(x) + ' 秒', gb = x => x >= 1e9 ? trim(x / 1e9) + ' GB' : x >= 1e6 ? trim(x / 1e6) + ' MB' : x >= 1e3 ? trim(x / 1e3) + ' KB' : Math.round(x) + ' 字节'; let ax;
      const s = stage(el, { wide: true, title: '三种走法，谁更快', hint: '横着是包裹大小，竖着是对一次账的时间，两边都是每格乘 10 倍。左右拖动竖线，改包裹大小。' });
      const v = view(s, { h: w => clamp(w * .36, 320, 400), label: '三种走法的用时', draw(w, h) {
        const K = 2 ** st.k, a = ax = axes({ w, h, l: 70, r: 26, x: [100, 1e11], y: [1e-5, 100], logx: true, logy: true, xt: [1e3, 1e5, 1e7, 1e9, 1e11], yt: [1e-5, 1e-4, 1e-3, 1e-2, .1, 1, 10, 100], fx: gb, fy: tm, yl: '对一次账要多久', xl: '包裹大小' }), X = range(61, i => 10 ** lerp(2, 11, i / 60)), x = a.X(st.n); let o = a.svg;
        o += S.l(x, a.t, x, h - a.b, 's-ink', 1.5); for (const k of ['dbl', 'ring', 'cut']) o += S.p(S.path(X.filter(n => sum(F[k](K, n)) >= 1e-5 && sum(F[k](K, n)) <= 100).map(n => [a.X(n), a.Y(sum(F[k](K, n)))])), STY[k][0] + ' f-none ' + STY[k][2], STY[k][1]); for (const k in F) { const y = sum(F[k](K, st.n)); if (y >= 1e-5 && y <= 100) o += S.c(x, a.Y(y), 5, 'f-paper ' + STY[k][0], 'stroke-width="2.5"'); }
        Object.keys(F).forEach((k, i) => { o += S.l(a.l + 12, a.t + 16 + i * 22, a.l + 40, a.t + 16 + i * 22, STY[k][0] + ' ' + STY[k][2], STY[k][1]) + S.t(a.l + 48, a.t + 21 + i * 22, NAME[k], 'sm b halo'); }); return o + S.knob(x, h - a.b, 'ink', 'p', '包裹大小', 12); }, drag: { p: x => set(x), bg: x => set(x) }, key(_, dx, dy) { st.n = clamp(st.n * 1.5 ** (dx + dy), 100, 1e11); up(); } });
      const set = x => { st.n = clamp(ax.iX(x), 100, 1e11); up(); }, N = nums(s, [['ring', '环'], ['dbl', '翻倍'], ['cut', '先切再拼', 'da']]), up = () => { const K = 2 ** st.k, r = Object.fromEntries(Object.keys(F).map(k => [k, F[k](K, st.n)])); N({ ring: tm(sum(r.ring)), dbl: tm(sum(r.dbl)), cut: tm(sum(r.cut)) }); v.draw(); const p = r.ring[0] / sum(r.ring); s.say(`${K} 块显卡，每块手里 ${gb(st.n)}。环要付 ${2 * (K - 1)} 次起步价，占它总时间的 ${num(p * 100, 0)}%。` + (sum(r.dbl) < sum(r.cut) ? '包裹这么小，寄几份都无所谓，步数最少的翻倍法最快。' : p > .2 ? '人多了，光是起步就拖慢了环。' : `包裹够大，环和先切再拼几乎一样快；翻倍法要寄 ${st.k} 份整包，吃了大亏。`)); };
      slider(s, { label: '多少块显卡', min: 3, max: 14, step: 1, value: 10, fmt: k => 2 ** k + ' 块', on: k => { st.k = k; up(); } }); const r = row(s);[['一个数', 100], ['一层的中间结果', 2.68e8], ['80 亿参数的梯度', 1.6e10]].forEach(([t, n]) => btn(r, t, () => { st.n = n; up(); })); up();
    },
    grow(el) {
      const { stage, view, S, seg, nums, player, range, clamp, cn } = LLM, st = { k: 4 }; let T = 0; const s = stage(el, { wide: true, title: '一层一层往上搭', hint: '方块是交换机，圆点是显卡。为了画得下，用 4 口或 6 口的小交换机，道理和 64 口的一样。' });
      const lay = (n, w) => { const k = st.k, h = k / 2, cx = (i, m, a = 0, b = w) => a + (i + .5) * (b - a) / m, L = [], B = []; let H = []; const bx = (x, y, z) => B.push([x, y, z]);
        if (n === 0) { const W = Math.min(w, 320), x0 = (w - W) / 2; bx(w / 2, 150, 60); H = range(k, i => { const x = cx(i, k, x0, x0 + W); L.push([w / 2, 164, x, 262]); return x; }); }
        if (n === 1) { const lx = range(k, i => cx(i, k)), sx = range(h, i => cx(i, h, w * .2, w * .8)); lx.forEach(x => { sx.forEach(y => L.push([x, 158, y, 74, 1])); bx(x, 172, Math.min(46, w / k * .6)); range(h, j => { const hx = x + (j - (h - 1) / 2) * w / k / h * .9; L.push([x, 186, hx, 262]); H.push(hx); }); }); sx.forEach(x => bx(x, 60, 46)); }
        if (n === 2) { const cs = range(h * h, i => cx(i, h * h, w * .12, w * .88)), z = Math.min(22, w / k / h * .72); range(k, p => { const a = p * w / k + w / k * .04, b = (p + 1) * w / k - w / k * .04, ex = range(h, i => cx(i, h, a, b)); ex.forEach((x, i) => { ex.forEach(y => L.push([x, 200, y, 142])); range(h, j => { L.push([x, 118, cs[i * h + j], 44, 1]); const hx = x + (j - (h - 1) / 2) * (b - a) / h / h * .86; L.push([x, 222, hx, 264]); H.push(hx); }); bx(x, 130, z); bx(x, 211, z); }); }); cs.forEach(x => bx(x, 32, z)); }
        const r = Math.min(7, w / H.length * .36); return L.map(([a, b, c, d, u]) => S.l(a, b, c, d, u ? 's-qing' : 's-ink2', H.length > 40 ? 1 : 1.6, 'opacity=".75"')).join('') + B.map(([x, y, z]) => S.r(x - z / 2, y - Math.min(14, z / 2), z, Math.min(28, z), 'f-ink', 'rx="2"')).join('') + H.map(x => S.c(x, 270, r, 'f-qing')).join(''); };
      const v = view(s, { h: 288, label: '胖树的结构', draw(w) { const n = Math.min(2, Math.floor(T + 1e-6)), f = T - n, u = clamp((f - .15) / .7, 0, 1); return `<g opacity="${1 - u}">${lay(n, w)}</g>` + (u > 0 && n < 2 ? `<g opacity="${u}">${lay(n + 1, w)}</g>` : ''); } });
      const cnt = (k, n) => [[k, 1], [k * k / 2, 3 * k / 2], [k ** 3 / 4, 5 * k * k / 4]][n], N = nums(s, [['a', '图里连了几块显卡', 'da'], ['b', '图里用了几台交换机'], ['c', '换成 64 口，能连']]), show = () => { const n = Math.round(T), [a, b] = cnt(st.k, n); N({ a, b, c: cnt(64, n)[0].toLocaleString('en-US') + ' 块' }); };
      const pl = player(s, { n: 2, sec: 1.4, hold: 2, on: t => { T = t; v?.draw(); N && show(); }, cap: k => [`一台 ${st.k} 口的交换机，最多接 ${st.k} 块显卡，再多就插不下了。`, `每台下层交换机只拿 ${st.k / 2} 个口接显卡，另外 ${st.k / 2} 个朝上（蓝线）。朝下和朝上一样宽，谁都不用排队。一共 ${st.k ** 2 / 2} 块。`, `再加一层，人数又乘上 ${st.k / 2}，一共 ${st.k ** 3 / 4} 块。最远的两块之间，有 ${(st.k / 2) ** 2} 条不同的路可走。`][k] });
      seg(s, { label: '每台交换机几个口', opts: [[4, '4 口'], [6, '6 口']], value: 4, on: k => { st.k = +k; v.draw(); show(); pl.go(Math.round(T)); } }); show(); void cn;
    },
    fattree(el) {
      const { stage, view, S, seg, btn, row, nums, loop, num, range, clamp } = LLM, Q = 8, P = 4, st = { mode: 'hash', sp: 4 }, D = i => ((i / P | 0) + 3) % Q; let pick = [], R = NN.rng(11), F, pos = range(32, i => (i * .37) % 1), via = range(32, () => 0);
      const calc = () => { const up = range(Q, () => Array(st.sp).fill(0)), dn = range(Q, () => Array(st.sp).fill(0)); range(32, i => { if (st.mode === 'spray') for (let k = 0; k < st.sp; k++) { up[i / P | 0][k] += 1 / st.sp; dn[D(i)][k] += 1 / st.sp; } else { const k = Math.floor(pick[i] * st.sp); up[i / P | 0][k]++; dn[D(i)][k]++; } }); const rate = range(32, i => { if (st.mode === 'spray') return Math.min(1, st.sp / P); const k = Math.floor(pick[i] * st.sp); return 1 / Math.max(1, up[i / P | 0][k], dn[D(i)][k]); }); F = { up, dn, rate }; }, draw = () => { pick = range(32, () => R()); calc(); }; draw();
      const s = stage(el, { wide: true, title: '抽签选路，看谁撞上谁', hint: '示意：8 台下层交换机，各接 4 块显卡；每块显卡正往另一台交换机下的同伴寄一股大流量。红线上挤了不止一股。下面的柱子是每一股的速度。' });
      const v = view(s, { h: 340, label: '两层网络里的流量', draw(w) { const lx = i => (i + .5) * w / Q, sx = k => w * .07 + (k + .5) * w * .86 / st.sp, sw = Math.min(68, w * .86 / st.sp * .82), hx = i => lx(i / P | 0) + (i % P - 1.5) * w / Q / P * .86, z = Math.min(84, w / Q * .72); let o = '';
        range(Q, i => range(st.sp, k => { for (const [a, d] of [[F.up[i][k], -3], [F.dn[i][k], 3]]) o += S.l(lx(i) + d, 142, sx(k) + d * 2.4, 44, a > 1.01 ? 's-zhu' : a > .01 ? 's-qing' : 's-ink2', a > 1.01 ? 1 + a * 1.3 : a > .01 ? 1 + a : 1, a > .01 ? '' : 'opacity=".25"'); })); range(32, i => { o += S.l(hx(i), 200, lx(i / P | 0), 166, 's-ink2', 1.2); });
        const boxes = () => { range(st.sp, k => { o += S.r(sx(k) - sw / 2, 14, sw, 30, 'f-ink', 'rx="3"') + S.t(sx(k), 34, '上层', 'mid sm b f-paper'); }); range(Q, i => { o += S.r(lx(i) - z / 2, 140, z, 28, 'f-ink', 'rx="3"') + (w > 640 ? S.t(lx(i), 159, '下层 ' + (i + 1), 'mid sm b f-paper') : S.t(lx(i), 159, i + 1, 'mid sm b f-paper')); }); };
        range(32, i => { const p = pos[i], k = st.mode === 'spray' ? via[i] % st.sp : Math.floor(pick[i] * st.sp), a = i / P | 0, b = D(i), W = [[hx(i), 204], [lx(a) - 3, 160], [sx(k) - 7, 40], [sx(k) + 7, 40], [lx(b) + 3, 160], [hx(b * P + i % P), 204]], c = [0, .1, .5, .52, .9, 1]; let j = 0; while (j < 4 && p > c[j + 1]) j++; const f = clamp((p - c[j]) / (c[j + 1] - c[j]), 0, 1); o += S.c(W[j][0] + (W[j + 1][0] - W[j][0]) * f, W[j][1] + (W[j + 1][1] - W[j][1]) * f, w > 640 ? 4 : 3, 'f-paper ' + (F.rate[i] < .99 ? 's-zhu' : 's-qing'), 'stroke-width="2"'); }); boxes();
        range(32, i => { const r = F.rate[i], bw = Math.max(5, Math.min(14, w / 32 * .62)), full = 74; o += S.c(hx(i), 206, w > 640 ? 6 : 3.6, 'f-qing') + S.r(hx(i) - bw / 2, 226, bw, full, 'f-card') + S.r(hx(i) - bw / 2, 226 + full * (1 - r), bw, full * r, r < .99 ? 'f-zhu' : 'f-qing'); }); return o + S.t(0, 326, '每一股的速度，满格是网卡的全速', 'sm b'); } });
      const N = nums(s, [['a', '平均速度'], ['m', '最慢的一股', 'er'], ['x', '对账要多花']]), up = () => { calc(); const r = F.rate, m = Math.min(...r), a = r.reduce((x, y) => x + y) / 32; N({ a: num(a * 100, 0) + '%', m: num(m * 100, 0) + '%', x: m > .99 ? '不用' : num(1 / m, 0) + ' 倍时间' }); v.draw(); s.say(st.mode === 'spray' ? (st.sp === 4 ? '每个小包各挑一条最空的路，四条路一样满，没有一股被拖慢。' : `每条路都一样满，可是朝上的路只有朝下的 ${st.sp === 2 ? '一半' : '四分之一'}，谁也快不起来。这是省钱的代价，换选路的办法没用。`) : m > .99 ? '运气极好，这次一股都没撞上。再抽一次试试。' : `总带宽明明${st.sp === 4 ? '够用' : '不够，还抽签'}，最慢的一股却只剩 ${num(m * 100, 0)}%。对账要等它，所以全体都慢到 ${num(1 / m, 0)} 倍。`); };
      seg(s, { label: '怎么选路', opts: [['hash', '每股抽一次签'], ['spray', '每个小包各走各的']], value: 'hash', on: m => { st.mode = m; up(); } }); seg(s, { label: '上层有几台', opts: [[4, '4 台，和下面一样宽'], [2, '2 台'], [1, '1 台']], value: 4, on: k => { st.sp = +k; up(); } }); btn(row(s), '换一次运气', () => { draw(); up(); }, 'go'); up();
      const L = loop(s, dt => { range(32, i => { pos[i] += dt * .42 * F.rate[i]; if (pos[i] > 1) { pos[i] = 0; via[i] = Math.floor(Math.random() * 4); } }); v.draw(); }); if (!LLM.calm) L.start();
    }
  },
  code: { cost: `import numpy as np
from math import log2
rng = np.random.default_rng(0)

K, n = 8, 16                                       # 8 块卡，每块手里 16 个数
g = rng.integers(0, 10, (K, n))
x, seg, sent = g.copy(), [(0, n)] * K, 0           # seg：每块卡眼下负责哪一段

d = K // 2
while d:                                           # 前半场：每轮把手上的活切一半给同伴
    y, new = x.copy(), list(seg)
    for i in range(K):
        j, (a, b) = i ^ d, seg[i]                  # 同伴跟自己相隔 d
        m = (a + b) // 2
        lo, hi = (a, m) if i < j else (m, b)
        y[i, lo:hi] += x[j, lo:hi]                 # 只加自己留下的那一半
        new[i], sent = (lo, hi), sent + (i == 0) * (hi - lo)
    x, seg, d = y, new, d // 2

d = 1
while d < K:                                       # 后半场：把加好的小段拼回去
    y, new = x.copy(), list(seg)
    for i in range(K):
        (a, b), (c, e) = seg[i], seg[i ^ d]
        y[i, c:e] = x[i ^ d, c:e]
        new[i], sent = (min(a, c), max(b, e)), sent + (i == 0) * (b - a)
    x, seg, d = y, new, d * 2

print("人人拿到总和:", all((x[i] == g.sum(0)).all() for i in range(K)))
print(f"每块卡寄出 {sent} 个数，约 {sent / n:.2f} 包，走了 {2 * int(log2(K))} 轮\\n")

a, B, K = 3.7e-6, 50e9, 1024                       # 起步价 3.7 微秒，每秒 50 GB
print("包裹大小        环      先切再拼")
for G in [1e4, 1e6, 1e8, 1e10]:
    ring = 2 * (K - 1) * a + 2 * (K - 1) / K * G / B
    cut = 2 * log2(K) * a + 2 * (K - 1) / K * G / B
    print(f"{G / 1e6:7.2f} MB {ring * 1e3:8.2f} {cut * 1e3:10.2f} 毫秒")` }
});
