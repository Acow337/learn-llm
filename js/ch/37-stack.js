LLM.chapter({
  id: 'stack', vol: 5, title: '整套机器一起转', topic: '强化学习系统、总图与排错', ask: '显卡、算子、网络、框架、机房、服务，拼在一起是什么样？出了毛病，又该从哪里查起？',
  html: String.raw`
<section class="part gut"><h2>最难伺候的一种活</h2>
<p>前面几章，训练是训练，推理是推理。第 24 章的强化学习却要两样一起来：让模型<b>作答</b>，给答案<b>判分</b>，再拿分数去<b>训练</b>，然后用更新过的模型接着作答。</p>
<p>三种活，三种脾气。作答卡在显存带宽，要用推理引擎；训练卡在算力和对账，要用训练框架；判分也许是跑一段代码，用的是处理器。作答又最费时间：OpenRLHF 的论文说，它常常占掉整个过程的九成以上。</p>
<p>最老实的办法是<b>同步</b>：大家一起答题，等最慢的那个写完，一起训练，再开始下一轮。可是答案有长有短，长的能比短的长十倍，先写完的只能干等。</p>
<p>另一种办法是<b>异步</b>：谁写完谁接着写下一题，训练那边攒够一批就练。没有人闲着，代价是有些答案出自<b>旧版本</b>的模型，拿来训练就不那么准，所以要限制最多能旧几版。</p></section>
<figure data-viz="rl"></figure>
<section class="part gut"><h2>参数也要搬家</h2>
<p>每练一步，参数就变了，要把新参数送到作答的机器上。700 亿参数是 140 GB，从一张网卡走要 2.8 秒；如果 64 块显卡各送各的那一份，只要 0.04 秒。所以好的系统都让两边的显卡一对一直接递，不经过硬盘，也不经过组长。</p>
<p>清华和蚂蚁的 AReaL 用全异步的做法，速度最多能到同步的 2.77 倍，最后的成绩没有变差。</p></section>
<section class="part gut"><h2>一艘船的剖面</h2>
<div class="note"><p>白日依山尽，黄河入海流。水从山上下来，到这里汇进了大海。</p></div>
<p>现在把这一卷的零件装到一起。从你写的一行代码，到机房里的一根水管，中间隔着八九层。每件事都要从上走到下，再从下走回来。选一件事，看它经过哪些地方，时间花在哪一层：</p></section>
<figure data-viz="trace"></figure>
<section class="part gut"><h2>软件和硬件，一起改</h2>
<p>最好的系统不是把每一层各自做到最好，而是让各层<b>互相迁就</b>。DeepSeek-V3 是个很好的例子。他们用的 H800 是特供版，NVLink 被砍到每秒 400 GB，不到 H100 的一半，于是模型和软件都跟着改：</p>
<div class="scroll wide"><table><thead><tr><th>硬件给的难题</th><th>模型和软件怎么让步</th></tr></thead><tbody>
<tr><td>显卡之间的连线窄</td><td>挑专家时，每个词元最多去 4 台机器；到了机器里，再用 NVLink 转交</td></tr>
<tr><td>显存装不下太多草稿</td><td>用 MLA 压缩 KV 缓存，每个词元只要 70 KB；Llama 3.1 405B 要 516 KB</td></tr>
<tr><td>算力和显存都紧</td><td>大部分矩阵乘法改用 8 位浮点数</td></tr>
<tr><td>三层的交换网络太贵</td><td>每台机器 8 个网口，各走一张独立的两层小网，省掉第三层</td></tr></tbody></table></div>
<p>第 11 章讲模型结构时，这些改动看上去像是数学家的巧思。站在机房里再看，每一条都是被机器逼出来的。</p></section>
<section class="part gut"><h2>轮到你值班</h2>
<p>系统工程师最常做的事，是对着一堆仪表猜哪里出了毛病。办法只有一个：<b>先看时间花在哪里，再想为什么</b>。下面是六个常见的现场，每个都用这一卷里的知识能破：</p></section>
<figure data-viz="debug"></figure>
<section class="part gut"><h2>接下来，亲手做三件事</h2>
<ul><li><b>一块显卡。</b>用 PyTorch 自带的 Profiler 录下一步训练，找出最长的空白，把它填上，再量一遍。</li>
<li><b>两块显卡，租一小时就够。</b>写一个环形对账，把包裹从 1 KB 加到 1 GB，画出时间曲线，读出你自己的 α 和 β。</li>
<li><b>一个小推理引擎。</b>先写 KV 缓存，再加连续批处理，最后加分页。每加一样，量一次吞吐，看看和 vLLM 还差多少。</li></ul>
<p>想读得更深，有三份公开的好教材：Hugging Face 的《Ultra-Scale Playbook》，斯塔斯·贝克曼的《Machine Learning Engineering》，谷歌 DeepMind 的《How to Scale Your Model》。链接都在下一章的出处里。</p></section>
<section class="part gut"><h2>代码</h2><p>把这一卷压成一页纸：给出模型和显卡，估出训练要多少天、多少度电，服务一百万个词元要多少钱。</p><div class="wide" data-code="page"></div></section>`,
  sum: ['强化学习把推理和训练拧在一起，最怕大家互相等。异步能让机器不闲着，代价是用到旧版本的答案。', '一件事从代码走到水管，要穿过八九层。先问时间花在哪一层，再动手。', '最好的系统是各层互相迁就：模型的样子，常常是被机器逼出来的。'],
  quiz: { q: '训练任务慢了一半，nvidia-smi 却一直显示 100%。下一步最该做什么？', opts: ['再加几块显卡', '看张量核心忙不忙，再把一步的时间拆开', '重启机器，碰碰运气'], right: 1, why: 'nvidia-smi 的 100% 只说明有核函数在跑。要看张量核心和显存各自忙了多久，再把一步拆成计算、对账、等数据几段，跟正常时比一比，哪一段变长，毛病就在哪一层。' },
  viz: {
    rl(el) {
      const { stage, view, S, seg, btn, row, nums, player, num, range } = LLM, G = 6, HZ = 60, TR = 3, st = { m: 'sync' }; let seed = 5, R, T = 0;
      const sim = mode => { const r = NN.rng(seed), len = () => 3 + Math.round(13 * r() ** 2.4), out = [], tr = []; let ver = 0; if (mode === 'sync') { let t = 0; while (t < HZ) { const L = range(G, len); L.forEach((n, u) => out.push({ u, s: t, e: t + n, v: ver })); t += Math.max(...L); tr.push({ s: t, e: t + TR, old: 0 }); t += TR; ver++; } } else { const f = Array(G).fill(0), done = []; const vt = [0]; let tf = 0; const at = t => { let v = 0; while (v + 1 < vt.length && vt[v + 1] <= t) v++; return v; }; while (Math.min(...f) < HZ) { const u = f.indexOf(Math.min(...f)), s = f[u], n = len(), j = { u, s, e: s + n, v: at(s) }; out.push(j); done.push(j); f[u] = j.e; const ready = done.filter(d => d.e <= Math.min(...f)).sort((a, b) => a.e - b.e); if (ready.length >= G) { const b = ready.slice(0, G); b.forEach(d => done.splice(done.indexOf(d), 1)); const s2 = Math.max(tf, b.at(-1).e), v = vt.length - 1; tr.push({ s: s2, e: s2 + TR, old: b.reduce((a, d) => a + v - d.v, 0) / G }); tf = s2 + TR; vt.push(tf); } } } const cut = x => Math.min(HZ, x), use = out.reduce((a, o) => a + Math.max(0, cut(o.e) - o.s), 0) / G / HZ, k = tr.filter(x => x.e <= HZ); return { out, tr, use, k: k.length, old: k.reduce((a, x) => a + x.old, 0) / Math.max(1, k.length) }; };
      const make = () => { R = { sync: sim('sync'), async: sim('async') }; }; make();
      const s = stage(el, { wide: true, title: '等齐了再练，还是边答边练', hint: '示意：上面六行是作答的机器，一个色块是一道题的答案；最下面一行是训练。颜色换一次，表示作答时用的是新一版的模型。' });
      const v = view(s, { h: 312, label: '作答与训练的时间线', draw(w, h) { const P = R[st.m], l = w < 600 ? 40 : 74, X = t => l + t / HZ * (w - l), now = T * HZ, rh = 35; let o = ''; range(G, u => { o += S.t(0, u * rh + 22, w < 600 ? '答 ' + (u + 1) : '作答 ' + (u + 1), 'sm b') + S.r(l, u * rh + 2, w - l, rh - 5, 'f-card'); }); const yt = G * rh + 12; o += S.t(0, yt + 22, '训练', 'sm b') + S.r(l, yt + 2, w - l, rh - 5, 'f-card'); const K = ['qing', 'ink', 'ink2']; for (const j of P.out) if (j.s < now && j.s < HZ) { const x = X(j.s), e = X(Math.min(now, j.e, HZ)); o += S.r(x + .6, j.u * rh + 2, Math.max(0, e - x - 1.2), rh - 5, 'f-' + K[j.v % 3], 'rx="2"'); } P.tr.forEach((j, i) => { if (j.s < now && j.s < HZ) { const x = X(j.s), e = X(Math.min(now, j.e, HZ)); o += S.r(x + .6, yt + 2, Math.max(0, e - x - 1.2), rh - 5, 'f-lv', 'rx="2"') + (e - x > 13 ? S.t((x + e) / 2, yt + 22, i + 1, 'mid sm b f-paper') : ''); } }); return o + S.l(X(now), 0, X(now), yt + rh, 's-zhu', 2) + S.t(l, h - 8, '时间', 'sm b') + S.t(w, h - 8, '绿色的数字是第几次更新', 'end sm f-ink2'); } });
      const N = nums(s, [['u', '作答的机器在忙', 'da'], ['k', '同样时间更新了', 'pa'], ['o', '答案平均旧几版', 'er']]), pl = player(s, { n: 1, sec: 7, hold: 0, on: t => { T = t; v?.draw(); } }), up = () => { const P = R[st.m]; N({ u: num(P.use * 100, 0) + '%', k: P.k + ' 次', o: num(P.old, 1) }); v.draw(); s.say(st.m === 'sync' ? '每一轮都要等最长的那个答案。空白的地方，都是写完了在等别人。' : `没有人停下来等。同样的时间，从更新 ${R.sync.k} 次变成 ${R.async.k} 次；代价是训练用的答案平均旧了 ${num(P.old, 1)} 版。`); };
      seg(s, { label: '怎么配合', opts: [['sync', '同步：等齐了再练'], ['async', '异步：边答边练']], value: 'sync', on: m => { st.m = m; up(); pl.reset(); pl.run(); } }); btn(row(s), '换一批题目', () => { seed = Math.floor(Math.random() * 1e6); make(); up(); pl.reset(); pl.run(); }); up();
    },
    trace(el) {
      const { stage, view, S, seg, nums, player, trim, range, ease, clamp } = LLM, D = [['你的代码', '训练脚本、服务接口', '', '写下想做什么。这一层越短，说明下面几层做得越好。'], ['框架与引擎', 'PyTorch、Megatron、vLLM', 'framework', '决定怎么拆、怎么拼：并行方案、显存账、连续批处理都在这里。'], ['编译器与算子', 'torch.compile、FlashAttention', 'kernel', '把一个个运算变成核函数，切块、融合，少搬数据。'], ['通信库', 'NCCL', 'network', '替你挑环还是树，让几千块显卡对好一次账。'], ['调度与监控', 'Slurm、Kubernetes', 'cluster', '谁先跑，跑在哪几台；坏了谁顶上；谁最慢。'], ['存储', '分布式文件系统', 'cluster', '数据从这里来，存档往这里去。'], ['网络', 'NVLink、InfiniBand、RoCE', 'network', '机箱里每秒几百 GB，机箱外每秒 50 GB。'], ['显卡与显存', '张量核心、HBM', 'gpu', '真正的乘法在这里做，参数从旁边的显存里来。'], ['供电与散热', '电、风、水', 'cluster', '每一度电进来，都变成热，再被水带走。']], CH = { framework: 25, kernel: 23, network: 24, cluster: 26, gpu: 22 };
      const J = { train: ['4050 亿参数，16384 块显卡，走一步', [['取数据', 4, [0, 1, 5], '一步只要 64 MB，提前读好放在手边，几乎不花时间。'], ['前向和反向', 4190, [1, 2, 7, 8], '框架把活拆给每块显卡，算子把它变成矩阵乘法。这才是正事，占了三分之二。'], ['张量并行对账', 530, [3, 6], '同一台机器的 8 块显卡，每一层都要对几次账，走的是 NVLink。'], ['流水线空等', 1110, [1, 7], '前面的还没算完，后面的只能等。功率也跟着掉下去。'], ['同步梯度', 630, [3, 6], '128 组人把各自的梯度加起来，走机器之间的网络。'], ['记一笔', 2, [4], '每台机器报上自己的步时。谁慢了一成，监控马上看得出来。']]], ask: ['80 亿参数，一船 32 人，每人 4000 字上文，写 300 字', [['进门排队', 50, [0, 4], '示意：负载七成时，偶尔要等一小会儿。'], ['查一查缓存', 1, [1], '这段开头别人问过没有？命中了，下一步就省掉。'], ['读题', 108, [2, 7], '4000 个词元一起算，张量核心忙得满满的。'], ['一个词元一个词元写', 2934, [1, 2, 7, 8], '写 300 次，每次都把参数搬一遍，每次约 9.8 毫秒。时间几乎全在这里。'], ['送到你的屏幕', 30, [0, 6], '示意：写一个送一个，所以你看到的是一个个蹦出来的字。']]], save: ['4050 亿参数，存一次档，4.86 TB', [['喊停，拍快照', 5, [1, 7], '每块显卡只管自己那 300 MB，从显存倒进内存，几毫秒就够。'], ['写进存储', 2430, [5, 6], '一万六千块显卡同时往外写，每秒 2 TB。训练可以不等它，先接着走。'], ['登记', 10, [4], '示意：校验无误，记下“第几步，存在哪里”。出了事，从这里接着来。']]] }, st = { j: 'train' }; let T = 0, pick = null;
      const tm = x => x < 1000 ? trim(x) + ' 毫秒' : trim(x / 1000) + ' 秒', s = stage(el, { wide: true, title: '一件事，穿过整艘船', hint: '亮起来的甲板，是这一步用到的地方。上面的长条是时间，按第 34、36 章的估算画。点任意一层，看它管什么。' });
      const v = view(s, { h: w => 104 + 9 * (w < 600 ? 36 : 40) + 20, label: '全栈剖面图', draw(w, h) {
        const nar = w < 600, rh = nar ? 36 : 40, [name, Q] = J[st.j], sum = Q.reduce((a, q) => a + q[1], 0), k = Math.min(Q.length - 1, Math.floor(T + 1e-6)), f = clamp((T - k) / .9, 0, 1), cur = Q[k], bw = Math.min(w, 900), x0 = (w - bw) / 2; let o = S.t(x0, 16, name, nar ? 'sm b' : 'b'), x = x0; Q.forEach((q, i) => { const ww = bw * q[1] / sum; o += S.r(x, 28, Math.max(1.5, ww - 1), 26, i === k ? 'f-qing' : i < k ? 'f-ink' : 'f-card', 'rx="2"'); if (i === k) { const c = clamp(x + ww / 2, x0 + 84, x0 + bw - 84); o += S.p(`M${x + ww / 2 - 6} 64L${x + ww / 2} 57L${x + ww / 2 + 6} 64Z`, 'f-qing', 0) + S.t(c, 80, `${q[0]}，${tm(q[1])}`, 'mid b f-qing'); } x += ww; });
        const y0 = 98, H = rh * 9, hull = y => bw * (.5 - .17 * ((y - y0) / H) ** 2.2), cx = w / 2, L = [], Rr = []; range(25, i => { const y = y0 + H * i / 24; L.push([cx - hull(y), y]); Rr.unshift([cx + hull(y), y]); }); o += S.p(S.path([...L, ...Rr]) + 'Z', 'f-ink', 0) + S.p(`M${Math.max(3, cx - hull(y0) - 8)} ${y0 - 4}H${Math.min(w - 3, cx + hull(y0) + 8)}`, 's-ink', 5);
        D.forEach(([t, e], i) => { const y = y0 + i * rh + 3, hw = hull(y + rh - 6) - 8, on = cur[2].includes(i), p = pick === i; o += `<g ${S.hit('d:' + i, t)}>` + S.r(cx - hw, y, hw * 2, rh - 6, on ? 'f-qing' : 'f-paper', 'rx="3"') + (p ? S.r(cx - hw + 2, y + 2, hw * 2 - 4, rh - 10, 'f-none ' + (on ? 's-paper' : 's-ink'), 'rx="2" stroke-width="2"') : '') + S.t(nar ? cx : cx - hw + 18, y + rh / 2 + 2, t, (nar ? 'mid ' : '') + 'b' + (on ? ' f-paper' : '')) + (nar ? '' : S.t(cx + hw - 18, y + rh / 2 + 2, e, 'end sm' + (on ? ' f-paper' : ' f-ink2'))) + '</g>'; });
        void ease; void f; void h; return o; }, hit: { d(i) { pick = pick === +i ? null : +i; v.draw(); tell(); } } });
      const N = nums(s, [['a', '从头到尾'], ['b', '最费时间的一步']]), tell = () => { if (pick == null) return s.say(J[st.j][1][Math.min(J[st.j][1].length - 1, Math.floor(T + .02))][3]); const [t, e, c, d] = D[pick]; s.say(`<b>${t}</b>（${e}）：${d}` + (c ? ` <a href="#${c}">第 ${CH[c]} 章</a>细讲。` : '')); };
      let last = -1; const pl = player(s, { n: 6, sec: 2.6, hold: .4, on: t => { T = t; v?.draw(); const k = Math.floor(t + .02); if (N && k !== last) { last = k; pick = null; tell(); } } }), up = () => { const Q = J[st.j][1], m = Q.reduce((a, q) => q[1] > a[1] ? q : a); N({ a: tm(Q.reduce((a, q) => a + q[1], 0)), b: m[0] }); pl.n = Q.length; last = -1; pick = null; };
      seg(s, { label: '选一件事', opts: [['train', '训练走一步'], ['ask', '回答一个问题'], ['save', '存一次档']], value: 'train', on: j => { st.j = j; up(); pl.reset(); pl.run(); } }); up(); tell();
    },
    debug(el) {
      const { stage, view, S, btn, row, nums, num, range, clamp } = LLM, OPT = { band: '显存喂不上，拼船的人太少', data: '读数据太慢，显卡在等', slow: '有一台机器掉队，全体在等它', queue: '负载太高，请求都在门口排队', sdc: '有块芯片在悄悄算错', hash: '几股大流量抽签选路，撞在一起', small: '单子太碎，处理器写不过来' };
      const Q = [['推理服务刚上线，显卡显示很忙，每秒却只写得出 200 个词元。', [['nvidia-smi 的利用率', 100, '%'], ['张量核心活跃', 2, '%'], ['显存忙碌', 96, '%'], ['同时在答的人数', 1, ' 人', 128]], 'band', ['data', 'slow', 'hash'], '显存忙到顶，张量核心却几乎没动，正是第 31 章屋顶线左边的斜坡。一次只答一个人，参数白白搬了一趟。把人拼起来就好，见第 36 章。'],
        ['训练昨天还好好的，今天每步慢了三成。每一步的开头，都有 0.3 秒空白。', [['nvidia-smi 的利用率', 64, '%'], ['张量核心活跃', 41, '%'], ['处理器占用', 100, '%'], ['对账用时跟昨天比', 1, ' 倍', 3]], 'data', ['hash', 'sdc', 'band'], '空白出现在每步开头，处理器又占满了，说明显卡在等数据。多开几个读数据的进程，提前一两步读好，空白就没了。'],
        ['8192 块显卡一起训练。绝大多数机器都说：时间花在等对账上。', [['中位数那台的计算用时', 4.2, ' 秒', 6], ['最慢那台的计算用时', 5.1, ' 秒', 6], ['网络链路占用', 38, '%'], ['张量核心活跃', 45, '%']], 'slow', ['hash', 'data', 'small'], '大家都在等，网络却很空，那就不是网络的错。最慢的那台比别人多算 0.9 秒，全场跟着它走。把它换掉，见第 35 章。'],
        ['聊天服务的首字时间突然从 0.4 秒涨到 6 秒。可一旦开始写，字蹦得跟平时一样快。', [['每个词元间隔', 24, ' 毫秒', 100], ['机器负载', 94, '%'], ['门口排队', 140, ' 个', 160], ['缓存命中率', 55, '%']], 'queue', ['band', 'sdc', 'small'], '写字的速度没变，机器本身没毛病。负载 94%，按第 36 章的公式，等待是服务时间的十几倍。加机器，或者先挡住一部分请求。'],
        ['损失曲线突然往上跳了一下，没有任何报错。同一批数据，在两台机器上算出来的结果不一样。', [['每步用时跟昨天比', 1, ' 倍', 3], ['nvidia-smi 的利用率', 99, '%'], ['张量核心活跃', 52, '%'], ['报错次数', 0, ' 次', 10]], 'sdc', ['slow', 'queue', 'data'], '速度全都正常，唯独答案不对，这是静默数据损坏。用抽查的办法找出那块芯片，把它撤下来，再从跳变之前的存档接着练，见第 35 章。'],
        ['搬到新机房，机器一模一样，同步梯度的时间却翻了一倍。', [['计算用时跟以前比', 1, ' 倍', 3], ['同步梯度用时跟以前比', 2.1, ' 倍', 3], ['最忙的上行链路', 100, '%'], ['最闲的上行链路', 3, '%']], 'hash', ['data', 'small', 'slow'], '有的链路挤满，有的几乎空着，说明路够宽，只是分得不匀。把大流量拆开，或者让每个小包各走各的，见第 33 章。']], st = { i: 0, ans: null, ok: 0, n: 0 };
      const s = stage(el, { title: '六个现场', hint: '示意：每个现场给你四块仪表。先看哪里不对劲，再选一个原因。' }), order = i => { const [, , r, o] = Q[i], a = [r, ...o], k = [2, 0, 3, 1, 2, 0][i]; [a[0], a[k]] = [a[k], a[0]]; return a; };
      const v = view(s, { h: w => w < 560 ? 344 : 316, label: '值班仪表', draw(w, h) { const [t, M] = Q[st.i]; let o = '', line = '', y = 20; const per = Math.max(12, Math.floor(w / 17)); for (const c of t) { line += c; if (line.length >= per && !/[，。]/.test(c)) { o += S.t(0, y, line, 'b'); y += 25; line = ''; } } if (line) { if (/^[，。]+$/.test(line)) line = line.trim(); o += S.t(0, y, line, 'b'); } const y0 = w < 560 ? 118 : 92, rh = 54; M.forEach(([n, x, u, mx = 100], i) => { const yy = y0 + i * rh; o += S.t(0, yy + 14, n, '') + S.t(w, yy + 14, num(x, x % 1 ? 1 : 0) + u, 'end b') + S.r(0, yy + 22, w, 16, 'f-card') + S.r(0, yy + 22, Math.max(1.5, w * clamp(x / mx, 0, 1)), 16, 'f-ink'); }); void h; return o; } });
      const N = nums(s, [['q', '第几个现场'], ['s', '答对了']]), box = row(s), draw = () => { N({ q: `${st.i + 1} / 6`, s: `${st.ok} / ${st.n}` }); v.draw(); box.textContent = ''; box.style.display = 'grid'; box.style.gridTemplateColumns = 'minmax(0,1fr)'; for (const k of order(st.i)) { const b = btn(box, OPT[k], () => { if (st.ans) return; st.ans = k; st.n++; if (k === Q[st.i][2]) st.ok++; draw(); box.lastElementChild.focus({ preventScroll: true }); }); b.style.textAlign = 'left'; if (st.ans) { b.disabled = true; if (k === Q[st.i][2]) { b.style.background = 'var(--lv)'; b.style.color = 'var(--paper)'; b.style.opacity = 1; } else if (k === st.ans) { b.style.background = 'var(--zhu)'; b.style.color = 'var(--paper)'; b.style.opacity = 1; } else b.style.opacity = .55; } } if (st.ans) btn(box, st.i < 5 ? '下一个现场' : '从头再来', () => { st.i = (st.i + 1) % 6; if (!st.i) st.ok = st.n = 0; st.ans = null; draw(); }, 'go'); s.say(!st.ans ? '哪块仪表最不对劲？想好了再选。' : (st.ans === Q[st.i][2] ? '对了。' : `不是这个，是“${OPT[Q[st.i][2]]}”。`) + Q[st.i][4]); }; draw(); void range;
    }
  },
  code: { page: `P, B, W, USD = 989e12, 3.35e12, 1.275, 2.0         # 算力、带宽、每块卡摊到的千瓦、每小时租金

def train(name, N, D, K, mfu):                     # 参数量、词元数、显卡数、有效算力利用率
    sec = 6 * N * D / (K * P * mfu)
    hours = K * sec / 3600
    print(f"{name}：{K} 块显卡练 {sec / 86400:.1f} 天")
    print(f"  {hours / 1e4:.0f} 万显卡小时，{hours * W * 1.3 / 1e4:.0f} 万度电，约 {hours * USD / 1e4:.0f} 万美元")

def serve(name, N, kv, chat, gpus=1):              # kv：每个词元的缓存有几个字节
    seats = int((gpus * 80e9 - 2 * N) / (kv * chat))             # 显存坐得下几个人
    for b in (1, seats):
        move = (2 * N + b * kv * chat) / (gpus * B)              # 搬参数和缓存
        calc = 2 * N * b / (gpus * P * 0.6)                      # 乘加
        t = max(move, calc)
        cost = gpus * USD / 3600 / (b / t) * 1e6
        print(f"{name}：{b:3d} 人同船，每人每秒 {1 / t:3.0f} 个词元，每百万词元 {cost:.2f} 美元")

train("4050 亿参数，15.6 万亿词元", 405e9, 15.6e12, 16384, 0.40)
train("80 亿参数，15 万亿词元", 8e9, 15e12, 2048, 0.45)
print()
serve("80 亿参数，1 块卡", 8e9, 131072, 4000)
serve("700 亿参数，4 块卡", 70e9, 327680, 4000, gpus=4)` }
});
