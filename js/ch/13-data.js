LLM.chapter({
  id: 'data', vol: 3, title: '喂什么，学什么', topic: '数据的收集、清洗与切片', ask: '几万亿词元从哪儿来？拿来就能用吗？',
  html: String.raw`
<section class="part gut"><h2>先感受一下数量</h2>
<p>训练大模型的文字，量大到很难想象。Llama 3 最大的型号读了约 15.6 万亿个词元。假如有人每分钟读 250 个英文单词，每天读 8 小时，全年无休，读完要二十多万年。</p>
<p>拖动滑杆往后退，看看几个熟悉的数量各占多大一块地（面积按比例画）：</p></section>
<figure data-viz="zoom"></figure>
<section class="part gut"><h2>大部分来自公开网页</h2>
<p>主要来源是 Common Crawl，一个非营利组织，十几年来定期抓取公开网页并存档。再加上代码仓库、图书、论文、百科、论坛问答，以及多语种内容。</p>
<p>原始网页绝大部分没法直接用：导航栏、广告、乱码、互相抄来抄去的内容。数据清洗不起眼，却常常比改模型结构更能提高成绩。流水线大致是这样，下面 12 篇是手写的示意网页，但过滤规则是真的在跑：</p></section>
<figure data-viz="funnel"></figure>
<section class="part gut"><h2>真实流水线留下多少</h2>
<p>公开得最详细的例子是 2024 年的 FineWeb。它处理了 96 批 Common Crawl 存档，步骤和上面几乎一样：</p>
<div class="scroll wide"><table><thead><tr><th>处理到哪一步</th><th class="num">还剩多少词元</th></tr></thead><tbody><tr><td>抽取正文、过滤语言和低质量内容之后</td><td class="num">约 36 万亿</td></tr><tr><td>每批存档内部去掉近似重复之后</td><td class="num">约 20 万亿</td></tr><tr><td>再过几道过滤，成品</td><td class="num">约 15 万亿</td></tr><tr><td>只挑“有教育价值”的子集 FineWeb-Edu</td><td class="num">1.3 万亿</td></tr></tbody></table></div>
<p>单是重复内容就占了将近一半。最后那个子集只有十分之一不到，用同样的词元数去训练小模型，知识和推理测试的成绩却明显更好。<b>质量可以换数量。</b></p>
<p>他们还发现一件反直觉的事：如果跨所有批次做一次彻底的全局去重，只剩 4 万亿，效果反而更差。被反复转载的内容往往质量不低，去得太狠，剩下的反倒是没人愿意转的东西。</p></section>
<section class="part gut"><h2>怎么在几十亿篇里找重复</h2>
<div class="note"><p>两两比较行不通：100 亿篇文章有 5000 亿亿对。</p></div>
<p>完全相同的好办，算个指纹比对就行。麻烦的是改了几个字的转载。先定义“像”：把文章切成一串短片段，两篇共有的片段占全部片段的比例，叫 Jaccard 相似度：</p>
<div class="eq">$$J(A,B)=\frac{|A\cap B|}{|A\cup B|}$$</div>
<p><dfn>MinHash</dfn> 用一个漂亮的办法估算它。给每个片段一个随机编号，只记下每篇文章里编号最小的那个。两篇文章的最小编号相同的概率，恰好等于 J：把两篇的片段混在一起随机排队，排在第一的那个同时属于两篇的机会，就是“共有的”除以“全部的”。</p>
<p>用很多组随机编号重复这件事，每篇文章就缩成一串短短的签名。再把签名每 $r$ 个捆成一束，共 $b$ 束，<b>只要有一束完全相同，就把两篇挑出来</b>：</p>
<div class="eq">$$P(\text{被挑出})=1-(1-J^{\,r})^{\,b}$$</div>
<p class="read">一束全同的概率是 J 的 r 次方；b 束全都不同的概率是它的反面乘 b 次；再取反面。</p></section>
<figure data-viz="minhash"></figure>
<section class="part gut"><h2>各样来一点，好的多喂几遍</h2>
<p>不同来源按什么比例混合，也是关键决定。GPT-3 的论文公布过配方：</p>
<div class="scroll wide"><table><thead><tr><th>来源</th><th class="num">词元数</th><th class="num">训练时的占比</th><th class="num">平均读了几遍</th></tr></thead><tbody><tr><td>Common Crawl（过滤后）</td><td class="num">4100 亿</td><td class="num">60%</td><td class="num">0.44</td></tr><tr><td>WebText2，高质量链接网页</td><td class="num">190 亿</td><td class="num">22%</td><td class="num">2.9</td></tr><tr><td>Books1</td><td class="num">120 亿</td><td class="num">8%</td><td class="num">1.9</td></tr><tr><td>Books2</td><td class="num">550 亿</td><td class="num">8%</td><td class="num">0.43</td></tr><tr><td>英文维基百科</td><td class="num">30 亿</td><td class="num">3%</td><td class="num">3.4</td></tr></tbody></table></div>
<p>维基百科读了三遍多，普通网页连一遍都没读完。读得太多会变成死记硬背，读得太少又浪费了好材料。</p>
<h3>几件容易出事的事</h3>
<ul><li><b>考题泄漏。</b>评测题目混进训练数据，成绩就成了假的。正规做法是把测试集拿去和训练数据比对，删掉重合部分。</li><li><b>隐私和版权。</b>模型会背下反复出现的内容。清洗时要抹掉电话、邮箱这类信息；哪些作品可以拿来训练，各国法律和诉讼仍在变化。</li><li><b>偏见。</b>网上谁说得多，模型就更像谁。数据里没有的语言和人群，模型就不了解。</li></ul></section>
<section class="part gut"><h2>切成一道道题</h2>
<p>洗干净的文章切成词元，首尾相接拼成一条极长的带子，两篇之间放一个结束符号，提醒模型“话题换了”。训练时在带子上随便找个地方，剪下 T＋1 个词元：前 T 个当输入，后 T 个当答案，两者正好错开一位。</p>
<p>不需要人工标注，文字自己就是答案，所以叫<dfn>自监督学习</dfn>。有了第 10 章的遮罩，一条长度 T 的纸带就是 T 道题：</p></section>
<figure data-viz="window"></figure>
<section class="part gut"><h2>代码</h2><p>取数据的函数只有三行。真实系统里，那条带子是一个几 TB 的文件，程序直接跳到随机位置去读：</p><div class="wide" data-code="batch"></div></section>`,
  sum: ['预训练数据主要来自公开网页，清洗和去重能去掉一大半，质量往往比数量更重要。', '近似重复用 MinHash 找：最小编号相同的概率正好等于相似度。', '训练样本就是错开一位的两段文字，前文是题目，下一个词元是答案，不需要人工标注。'],
  quiz: { q: '把一段 1025 个词元的文字喂给模型训练一次，相当于做了多少道“猜下一个”的题？', opts: ['1 道', '1024 道', '1024×1024 道'], right: 1, why: '前 1024 个词元当输入，每个位置都要猜它的下一个，正好 1024 道。因果遮罩保证它们互不泄题。' },
  viz: {
    zoom(el) {
      const { stage, view, S, slider, clamp, loop, row, btn, cn } = LLM, I = [[5275, '本站的 211 首诗'], [7e5, '一部 70 万字的长篇小说'], [5.1e8, '一个人每天读 1 小时，读 70 年'], [3e9, '英文维基百科（GPT-3 用的那份）'], [3e11, 'GPT-3 一共读过的'], [1.56e13, 'Llama 3 405B 一共读过的']], st = { z: 4 };
      const s = stage(el, { wide: true, title: '一直往后退', hint: '每个方块的面积就是词元数。汉字按一字一词元粗算。' }), v = view(s, { h: w => clamp(w * .42, 300, 420), label: '数据量对比', draw(w, h) { const full = 10 ** st.z, side = n => Math.sqrt(n / full) * h * .92, F = ['f-qing', 'f-paper'], vis = I.map((q, i) => [i, side(q[0])]).filter(q => q[1] >= 1.2 && q[1] < h * 1.02); let o = '', big = Math.max(0, ...vis.map(q => q[1])), last = h + 18; [...vis].reverse().forEach(([i, a]) => { o += S.r(0, h - a, a, a, F[i % 2] + ' s-ink', 'stroke-width="1.2"'); }); const nar = w < 620, x = nar ? 12 : big + 40; vis.forEach(([i, a]) => { const y = Math.min(last - (nar ? 26 : 30), h - a + (a > 60 ? 26 : 2)), t = `${I[i][1]}：${cn(I[i][0])}`; last = y; if (!nar) o += S.l(a + 3, Math.min(h - 3, h - a + Math.min(20, a / 2)), x - 8, y - 5, 's-ink', 1.2); o += S.t(nar ? Math.max(6, Math.min(a + 10, w - [...t].reduce((n, c) => n + (c < '\u0100' ? 9.4 : 16.6), 0))) : x, y, t, 'b halo'); }); return o || S.t(12, h / 2, '再往后退一点', 'b'); } });
      const sl = slider(s, { label: '视野里能放下多少词元', min: 3.8, max: 13.3, value: 4, step: .01, k: 'qing', fmt: x => cn(10 ** x, 0), on: x => { L.stop(); st.z = x; up(); } }), up = () => { v.draw(); const n = I.filter(i => i[0] <= 10 ** st.z * 1.05).length; s.say(n < 2 ? '一个小格子，就是本站小模型读过的全部。' : n < 3 ? '一部长篇小说，已经把它比成了一个点。' : n < 5 ? '一个人一辈子的阅读量，在大模型面前只是开胃菜。' : n < 6 ? '一个人一生的阅读量缩在左下角，GPT-3 读了它的大约六百倍。' : 'Llama 3 读的又是 GPT-3 的五十多倍。你一辈子能读完的，在这张图上只剩几个像素。'); };
      const L = loop(s, dt => { st.z = Math.min(13.3, st.z + dt * .9); sl.set(st.z); up(); if (st.z >= 13.3) return false; }); btn(row(s), '重新往后退', () => { st.z = 3.8; L.start(); }, 'go'); up(); s.onshow = () => { if (LLM.calm) { st.z = 11.6; sl.set(st.z); up(); } else L.start(); };
    },
    funnel(el) {
      const { stage, html, player, nums, esc, num, $$ } = LLM, D = [
        ['tea.example/brew', '<nav>首页｜茶叶｜茶具</nav><p>泡绿茶的水温不宜过高，八十度左右最合适。水太烫，茶叶会焖熟，茶汤发黄发苦。先温杯，再投茶，沿着杯壁缓缓注水，等叶片舒展开来再喝。</p>'],
        ['bet-win888.example', '<h1>注册就送大礼包！！！</h1><p>点击领取，日赚千元不是梦，名额有限，先到先得。</p>'],
        ['blog.example/repost', '<p>【转载】泡绿茶的水温不宜过高，八十度左右最合适。水太烫，茶叶会焖熟，茶汤发黄发苦。先温杯，再投茶，沿着杯壁缓缓注水，等叶片舒展后再喝。</p>'],
        ['ask.example/ice', '<p>问：为什么冰块会浮在水上？答：水结冰时，分子排成中空的六角结构，体积变大约百分之九，密度变小，所以冰浮在水面。湖面先结冰，鱼才能在下面过冬。</p>'],
        ['shop.example/', '<p>首页 产品 新闻 关于我们 联系我们 登录 注册 购物车 版权所有 隐私政策 网站地图 友情链接</p>'],
        ['old.example/log', '<p>锟斤拷锟斤拷锟斤拷烫烫烫烫烫屯屯屯屯屯锟斤拷锟斤拷ï¿½ï¿½ï¿½锟斤拷锟斤拷烫烫烫</p>'],
        ['tides.example/why', '<p>Tides are caused by the gravity of the Moon and the Sun. The side of the ocean facing the Moon is pulled more strongly than the Earth itself, so the water bulges on both sides.</p>'],
        ['wall.example/hd', '<p>高清壁纸下载，高清壁纸下载，高清壁纸下载，高清壁纸下载，高清壁纸下载，高清壁纸下载，高清壁纸下载。</p>'],
        ['lab.example/rules', '<p>实验室周一到周五开放，进门前要先登记，借用仪器需要提前一天预约。有问题请联系王老师，电话 13800138000，邮箱 wang@mail.example。</p>'],
        ['bbs.example/t/9', '<p>沙发！顶！</p>'],
        ['code.example/mean', '<p>求平均数可以写成 def mean(xs): return sum(xs) / len(xs)。注意空列表会让除数变成 0，程序直接报错，所以调用之前要先检查长度。</p>'],
        ['mirror.example/tide', '<p>Tides are caused by the gravity of the Moon and the Sun. The side of the ocean facing the Moon is pulled more strongly than the Earth itself, so the water bulges on both sides. Read more</p>']];
      const ok = new Set(LLM.chapters.map(c => c.html).join('')), strip = t => t.replace(/<(nav|script)>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ''), gram = (t, k) => { const a = new Set(); for (let i = 0; i + k <= t.length; i++) a.add(t.slice(i, i + k)); return a; }, jac = (a, b) => { let n = 0; a.forEach(x => { if (b.has(x)) n++; }); return n / (a.size + b.size - n); };
      const st = D.map(([u, r]) => ({ u, r, x: strip(r), out: 0, why: '' })), kill = (d, k, w) => { if (!d.out) { d.out = k; d.why = w; } };
      st.forEach(d => { if (/bet|win888|casino|porn/.test(d.u)) kill(d, 1, '网址在黑名单上'); });
      st.forEach(d => { const c = [...d.x], q = c.filter(x => ok.has(x) || /[\x20-\x7e]/.test(x)).length / c.length; if (q < .65) kill(d, 3, `认得出的字只有 ${num(q * 100, 0)}%`); });
      st.forEach(d => { const L = d.x.length, g = gram(d.x, 4), ps = (d.x.match(/[。？！.?!]/g) || []).length; if (L < 25) kill(d, 4, `太短，只有 ${L} 个字`); else if (g.size / (L - 3) < .5) kill(d, 4, `重复，不同的片段只占 ${num(g.size / (L - 3) * 100, 0)}%`); else if (ps === 0) kill(d, 4, '没有一个完整的句子'); });
      const kept = []; st.forEach(d => { if (d.out) return; const g = gram(d.x, 5), m = kept.map(k => [jac(g, k.g), k]).sort((a, b) => b[0] - a[0])[0]; if (m && m[0] > .7) kill(d, 5, `和 ${m[1].u} 有 ${num(m[0] * 100, 0)}% 相同`); else { d.g = g; kept.push(d); } });
      const s = stage(el, { wide: true, title: '12 个网页过六道关', hint: '每走一步执行一条规则。淘汰的卡片会变淡，并写明原因。' }), g = html('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(236px,46%),1fr));gap:12px"></div>'), ph = innerWidth < 640; s.view.append(g); const card = st.map(() => { const c = html(`<div style="background:var(--card);border:1.5px solid var(--ink);border-radius:4px;padding:${ph ? '8px 10px' : '10px 12px'};font-size:${ph ? 14 : 15}px;line-height:1.6;height:${ph ? 148 : 168}px;overflow:hidden;overflow-wrap:anywhere;position:relative;transition:opacity .3s"></div>`); g.append(c); return c; });
      const N = nums(s, [['n', '还剩几篇'], ['c', '剩下的字数', 'da']]), ST = ['原始网页，标签和导航都还在。', '第 1 关，看网址：博彩、色情、恶意网站直接丢弃。', '第 2 关，抽正文：去掉标签、导航、脚本，只留文章。', '第 3 关，认语言：乱码和不要的语种出局。“锟斤拷”是编码转换出错留下的经典乱码。', '第 4 关，看质量：太短、不断重复、连一个句子都没有的出局。', '第 5 关，去重：和已经留下的文章比片段，太像的只留一份。', '第 6 关，抹隐私：电话和邮箱换成占位符。剩下的，才是模型真正读到的。'];
      let last = -1; player(s, { n: 6, sec: .5, hold: 2.2, on: t => { const k = Math.ceil(t - .02); if (k === last) return; last = k; let n = 0, c = 0; st.forEach((d, i) => { const dead = d.out && d.out <= k; let x = k >= 2 ? esc(d.x) : esc(d.r).replace(/(&lt;[^&]*?&gt;)/g, '<span style="color:var(--ink2);font-family:ui-monospace,monospace;font-size:13px">$1</span>'); if (k >= 6) x = x.replace(/1\d{10}/g, '<b class="k-da">[电话]</b>').replace(/[\w.]+@[\w.]+\w/g, '<b class="k-da">[邮箱]</b>'); card[i].innerHTML = `<div style="opacity:${dead ? .4 : 1}"><small style="display:block;color:var(--ink2);font-size:13px">${d.u}</small>${x}</div>${dead ? `<b style="position:absolute;left:0;right:0;bottom:0;background:var(--ink);color:var(--paper);padding:5px 12px;font-size:14px">淘汰：${esc(d.why)}</b>` : ''}`; if (!dead) { n++; c += d.x.length; } }); N({ n, c }); }, cap: k => ST[k] }); void $$;
    },
    minhash(el) {
      const { stage, split, view, S, axes, slider, nums, num, range, clamp, html, esc } = LLM, A0 = '泡绿茶的水温不宜过高，八十度左右最合适。水太烫，茶叶会焖熟，茶汤发黄发苦。先温杯，再投茶，沿着杯壁缓缓注水，等叶片舒展开来再喝。', R = NN.rng(11), ord = [...A0].map((c, i) => [R(), i]).filter(x => !'，。'.includes(A0[x[1]])).sort((a, b) => a[0] - b[0]).map(x => x[1]), alt = [...'山水风云花鸟石竹松月江河'], st = { k: 4, r: 8, b: 14 };
      const s = stage(el, { wide: true, title: '改几个字，还认得出来吗', hint: '左边第二段改动了若干个字（黄色）。右边的曲线是被挑出来的概率，圆点是这两段此刻的位置。' }), [L, Q] = split(s, 'two'), box = html('<div style="font-size:18px;line-height:1.9"></div>'); L.append(box); const gr = t => { const a = new Set(); for (let i = 0; i + 3 <= t.length; i++) a.add(t.slice(i, i + 3)); return a; }, H = (x, k) => { let h = 2166136261 ^ Math.imul(k + 1, 2654435761); for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }, sig = g => range(128, k => { let m = 4294967295; g.forEach(x => { const h = H(x, k); if (h < m) m = h; }); return m; });
      const P = j => 1 - (1 - j ** st.r) ** st.b; let J = 1, E = 1; const v = view(s, { into: Q, h: w => clamp(w * .62, 230, 330), label: '挑出概率曲线', draw(w, h) { const a = axes({ w, h, l: 50, x: [0, 1], y: [0, 1.02], xt: [0, .25, .5, .75, 1], yt: [0, .5, 1], fx: x => num(x * 100, 0) + '%', fy: x => num(x * 100, 0) + '%', yl: '被挑出的概率', xl: '真实相似度 J', b: 50 }); return a.svg + S.p(S.path(range(121, i => [a.X(i / 120), a.Y(P(i / 120))])), 's-ink f-none', 3.5) + S.l(a.X(J), a.Y(0), a.X(J), a.Y(P(J)), 's-ink dash', 1.5) + S.c(a.X(J), a.Y(P(J)), 8, 'f-huang s-ink', 'stroke-width="2.5"'); } });
      const N = nums(s, [['j', '真实相似度 J', 'da'], ['e', '128 位签名估出来的'], ['p', '被挑出的概率', 'pr']]); slider(s, { label: '改动几个字', min: 0, max: 24, step: 1, value: 4, k: 'qing', fmt: x => x + ' 个', on: x => { st.k = x; up(); } }); slider(s, { label: '每束几个 r', min: 1, max: 16, step: 1, value: 8, fmt: x => x + ' 个', on: x => { st.r = x; up(); } }); slider(s, { label: '一共几束 b', min: 1, max: 40, step: 1, value: 14, fmt: x => x + ' 束', on: x => { st.b = x; up(); } });
      const ga = gr(A0), sa = sig(ga), up = () => { const c = [...A0], ed = new Set(ord.slice(0, st.k)); ed.forEach(i => { c[i] = alt[i % alt.length]; }); const g = gr(c.join('')), sb = sig(g); let n = 0; ga.forEach(x => { if (g.has(x)) n++; }); J = n / (ga.size + g.size - n); E = sa.filter((x, i) => x === sb[i]).length / 128; box.innerHTML = `<p style="margin:0 0 .5em">${esc(A0)}</p><p style="margin:0;padding-top:.5em;border-top:1.5px solid var(--ink)">${c.map((x, i) => ed.has(i) ? `<b style="background:var(--huang);color:#13222b;padding:0 1px">${x}</b>` : esc(x)).join('')}</p>`; N({ j: num(J * 100, 0) + '%', e: num(E * 100, 0) + '%', p: num(P(J) * 100, P(J) < .1 ? 1 : 0) + '%' }); v.draw(); s.say(`改 ${st.k} 个字，会影响 ${st.k * 3} 个左右的三字片段，所以相似度降得比想象中快。${st.r === 8 && st.b === 14 ? 'FineWeb 用的就是 14 束、每束 8 个：相似度 75% 时约有 77% 的机会被挑出，低于一半就几乎不会误伤。' : 'r 越大越严格，b 越大越宽松，两者一起决定曲线在哪儿陡起来。'}`); }; up();
    },
    window(el) {
      const { stage, view, S, slider, row, btn, clamp } = LLM, TX = [...('⏎' + POEMS.train.slice(0, 8).map(p => p.text).join('⏎') + '⏎')], st = { o: 14, T: 8, i: 4 }, s = stage(el, { wide: true, title: '一条纸带，八道题', hint: '上面是首尾相接的语料，框起来的是剪下来的一段。下面每一行是一道题：蓝色是看得见的前文，黄色是要猜的字。' });
      const v = view(s, { h: w => 104 + st.T * 34 + (w < 560 ? 0 : 6), label: '训练样本切片', draw(w, h) { const z = 38, n = Math.ceil(w / z) + 1, x0 = w / 2 - (st.T + 1) * z / 2, a = st.o; let o = ''; for (let k = -Math.ceil(x0 / z); k < n; k++) { const c = TX[a + k], x = x0 + k * z; if (c === undefined || x < -z || x > w) continue; const inn = k >= 0 && k <= st.T; o += S.zi(x + 2, 8, z - 5, c, 'f-paper', inn ? '' : 'f-ink2', inn ? '' : 'opacity=".45"'); } o = `<clipPath id="w${s.id}"><rect width="${w}" height="60"/></clipPath><g clip-path="url(#w${s.id})">${o}</g>` + S.r(x0 - 2, 2, (st.T + 1) * z, 52, 'f-none s-ink', 'stroke-width="3" rx="4"') + S.t(x0 - 2, 76, '剪下 ' + (st.T + 1) + ' 个词元', 'sm b');
          const q = 30, lx = clamp(x0, 0, w - (st.T + 1) * 34 - 8); for (let i = 0; i < st.T; i++) { const y = 92 + i * 34; if (i === st.i) o += S.r(lx - 6, y - 3, (st.T + 1) * 34 + 10, 35, 'f-rule', 'rx="4"'); o += `<g ${S.hit('i:' + i, '第 ' + (i + 1) + ' 题')}><rect x="${lx - 6}" y="${y - 3}" width="${(st.T + 1) * 34 + 10}" height="34" fill="transparent"/>`; for (let j = 0; j <= i; j++) o += S.r(lx + j * 34, y, q, 27, 'f-qing', 'rx="3"') + S.t(lx + j * 34 + q / 2, y + 20, TX[a + j], 'mid song f-paper', 'style="font-size:18px"'); o += S.r(lx + (i + 1) * 34, y, q, 27, 'f-huang', 'rx="3"') + S.t(lx + (i + 1) * 34 + q / 2, y + 20, TX[a + i + 1], 'mid song', 'style="font-size:18px;fill:#13222b"') + '</g>'; } return o; }, hit: { i(i) { st.i = +i; up(); } } });
      const so = slider(s, { label: '从带子的哪里开始剪', min: 0, max: TX.length - 14, step: 1, value: 14, k: 'qing', fmt: x => '第 ' + x + ' 个', on: x => { st.o = x; up(); } }); slider(s, { label: '窗口长度 T', min: 3, max: 9, step: 1, value: 8, fmt: x => x + ' 个词元', on: x => { st.T = x; st.i = Math.min(st.i, x - 1); up(); } }); btn(row(s), '随机剪一段', () => { st.o = Math.floor(Math.random() * (TX.length - 14)); so.set(st.o); up(); }, 'go');
      const up = () => { v.draw(); const c = TX.slice(st.o, st.o + st.i + 1).join(''), y = TX[st.o + st.i + 1]; s.say(`第 ${st.i + 1} 题：看到“${c}”，猜“${y === '⏎' ? '结束' : y}”。${c.includes('⏎') && c.indexOf('⏎') > 0 ? '中间跨过了一首诗的结尾，模型要学会从 ⏎ 之后重新开始。' : ''}剪在哪里都可以，同一段文字每次剪的位置不同，题目也不同。`); }; up();
    }
  },
  code: { batch: `import numpy as np
rng = np.random.default_rng(0)

tape = np.arange(100_000)                     # 代替真实的词元带子，方便看清错位

def get_batch(batch_size, T):
    start = rng.integers(0, len(tape) - T - 1, batch_size)
    x = np.stack([tape[s     : s + T    ] for s in start])
    y = np.stack([tape[s + 1 : s + T + 1] for s in start])      # 只比 x 往后错一位
    return x, y

x, y = get_batch(batch_size=2, T=6)
print(x)
print(y)` }
});
