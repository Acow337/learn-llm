LLM.chapter({
  id: 'loop', vol: 3, title: '四步循环，重复百万次', topic: '训练循环、初始化与过拟合', ask: '“训练”两个字，落到代码里到底在做什么？',
  html: String.raw`
<section class="part gut"><h2>一步只有四个动作</h2>
<p>模型、数据、损失、梯度，前面都讲过了。训练就是把它们串成一个循环：</p>
<ol><li><b>取一批。</b>从数据里随机剪几段出来，合称一个<dfn>批次</dfn>（batch）。</li><li><b>前向。</b>模型猜每一段的下一个字，和答案一比，算出平均损失。</li><li><b>反向。</b>从损失往回走，算出每个参数的梯度。</li><li><b>更新。</b>每个参数朝梯度的反方向挪一小步。</li></ol>
<p>然后回到第 1 步，再没有别的动作了。下面是一个 3 万多参数的小 GPT，数字全部现算：</p></section>
<figure data-viz="cycle"></figure>
<section class="part gut"><h2>从哪里出发</h2>
<p>参数的初始值是随机小数。为什么不干脆全设成 0？因为那样同一层的神经元一模一样，算出的梯度也一模一样，挪完还是一模一样。一千个神经元，活得像一个。<b>随机，是为了让它们各有各的起点。</b></p>
<p>随机初始化还送来一个免费的检查。没训练过的模型对谁都不偏心，给每个字的概率都接近 $1/V$，所以第一次打印出来的损失应该是：</p>
<div class="eq">$$\er{L_0}\approx-\ln\frac1V=\ln V=\ln 1157=7.05$$</div>
<p class="read">一上来，模型等于在 1157 个字里闭眼抽一个。</p>
<p>本站那次训练的第一个数是 7.085，对得上。如果你自己写的程序第一步就差得很远，先别往下跑，多半是有 bug。</p></section>
<section class="part gut"><h2>现在，亲手训练一个</h2>
<div class="note"><p>计算全在你的设备上进行，不会把任何文字发到别处。</p></div>
<p>下面不是录像。按下按钮，浏览器会在后台真的跑起一轮训练：7 万多个参数，40 首五言绝句，前向、反向、更新，一样不少。</p>
<p>可以试三件事：</p>
<ul><li>训练到一半，把学习率拖到最右边，看损失怎么炸；再拖回来。</li><li>把批次改成 1，看曲线抖得多厉害。</li><li><b>写一句你自己的话放进去</b>，看它从乱码一点点变成你写的样子。</li></ul></section>
<figure data-viz="train"></figure>
<section class="part gut"><h2>它先学会什么</h2>
<p>训练不是匀速进步的。便宜的规律先学会，贵的后学会。所谓便宜，是指花很少的参数就能省下很多损失。</p>
<p>下面是本站 17 万参数模型的真实记录。拖动进度，看三条能力曲线谁先抬头：</p></section>
<figure data-viz="stages"></figure>
<section class="part gut"><h2>为什么是这个顺序</h2>
<p>标点每首诗都在同一个位置，每一批数据都在教同一件事，梯度天天朝一个方向推，几十步就会了。某两个字的搭配只在几首诗里出现，要等很久才轮到一次。至于整句，得先认得字、记住次序，才谈得上接对。</p>
<p>大模型也有类似的次序：先是词频和标点，再是语法，然后是常见的事实和固定搭配，最后才是需要好几步的推理。训练曲线平平无奇地往下走，底下却是一样样本事陆续到位。</p></section>
<section class="part gut"><h2>背下来，不等于学会</h2>
<p>训练到最后，模型在 211 首诗上的损失降到 0.216，几乎倒背如流。那它会写诗了吗？我们事先藏起了 23 首，一次都没给它看过。拿这些诗来考它：</p></section>
<figure data-viz="exam"></figure>
<section class="part gut"><h2>过拟合</h2>
<p>成绩单很清楚。没读过的诗，115 个标点它全部猜对，460 个字只对了 18 个。它学到的规律只有格式，其余全靠死记。看过的题满分，没看过的题一塌糊涂，这叫<dfn>过拟合</dfn>。</p>
<p>没见过的那条线，在第 81 步就到了最低点，之后一路变差。原因在于账面：17 万个参数，只有 5064 个字可学，平均一个字能摊到 34 个参数。对它来说，死记硬背就是降低损失最省事的办法。</p>
<h3>大模型的处境正好相反</h3>
<p>Llama 3 最大的型号有 4050 亿参数，读了 15.6 万亿词元，平均每个参数要对付将近 40 个词元，而且绝大多数文字只读一遍。背不过来，只好找规律。这就是大数据最朴素的价值：<b>逼着模型去学，而不是去背。</b></p>
<p>所以大模型的预训练几乎不担心过拟合，训练损失本身就差不多等于考试成绩。但凡某段文字反复出现，它照样会背下来，第 13 章的去重也有这层用意。</p>
<h3>把数据分成三份</h3>
<p>正规的做法是把数据分开：<dfn>训练集</dfn>用来学；<dfn>验证集</dfn>用来挑选学习率、决定什么时候停；<dfn>测试集</dfn>锁起来，最后只考一次。用测试集反复挑模型，等于变相泄题。</p></section>
<section class="part gut"><h2>几个常听到的词</h2>
<div class="scroll wide"><table><thead><tr><th>说法</th><th>意思</th><th class="num">本站小模型</th><th class="num">GPT-3</th></tr></thead><tbody>
<tr><td>batch size</td><td>一步看多少词元</td><td class="num">400</td><td class="num">320 万</td></tr>
<tr><td>step</td><td>参数更新一次</td><td class="num">3000 步</td><td class="num">约 9.4 万步</td></tr>
<tr><td>tokens</td><td>一共看过多少词元</td><td class="num">120 万</td><td class="num">3000 亿</td></tr>
<tr><td>epoch</td><td>把数据从头到尾看完一遍</td><td class="num">约 227 遍</td><td class="num">看来源，0.4 到 3.4 遍</td></tr></tbody></table></div>
<p>一步看得多，一共走的步数就少。每一步看多少合适，第 15 章会专门讲。</p></section>
<section class="part gut"><h2>代码</h2>
<p>为了让程序短到一眼看完，这里把 GPT 换成最小的模型：一张嵌入表，一张输出表，等于第 7 章二元模型的神经网络版。<b>换成 GPT，这个循环一个字也不用改。</b></p>
<div class="wide" data-code="loop"></div>
<p>最后的损失在 1.4 上下抖动。同样这 40 首诗，用第 7 章的办法直接数频率，得到的极限是 1.36，训练出来的和数出来的走到了一起。只看一个字，最多也就猜到这个程度；还想再降，就得靠注意力去看更远的上文。</p>
<p>实际项目里，第 3 步交给框架自动完成。用 PyTorch 写，循环体只剩这几行：</p>
<div class="wide" data-code="torch"></div></section>`,
  sum: ['训练就是四个动作的循环：取一批、前向、反向、更新。大模型和小模型用的是同一个循环。', '初始参数要随机，第一步的损失应该约等于 ln V，这是最便宜的自检。', '看过的题满分不算本事。参数多、数据少，模型就去背；数据远多于参数，它才不得不找规律。'],
  quiz: { q: '训练损失一直在降，验证损失从第 81 步开始上升。这时最该怎么办？', opts: ['继续训练，等验证损失自己降下来', '换更大的模型', '停下来，或者去找更多数据'], right: 2, why: '验证损失回升说明模型开始死记。继续练只会背得更牢，换更大的模型会背得更快。早点停，或者增加数据，才能逼它学规律。' },
  viz: {
    cycle(el) {
      const { stage, view, S, player, btn, row, num, sci, clamp, range, heat, lerp, ease } = LLM, V0 = POEMS.train.slice(0, 24), chars = [...new Set(V0.map(p => p.text).join(''))], C = ['⏎', ...chars], id = Object.fromEntries(C.map((c, i) => [c, i])), D = V0.map(p => { const x = [0, ...[...p.text].map(c => id[c])]; return [x, [...x.slice(1), 0], p]; });
      const m = new NN.GPT({ V: C.length, T: 25, d: 32, L: 2, H: 4, m: 4 }, 3), R = NN.rng(5); let st = null, n = 0;
      const one = () => { const q8 = [...D], b = range(8, () => q8.splice(Math.floor(R() * q8.length), 1)[0]), w0 = Float32Array.from(m.w); const ps = b.map(([x, y]) => { const a = []; m.loss(x, y, a); return Math.exp(-a.reduce((p, q) => p + q, 0) / a.length); }), l0 = m.step(b.map(q => q.slice(0, 2)), 6e-3 * Math.min(1, (m.t + 1) / 10)), g = Float32Array.from(m.g), w1 = Float32Array.from(m.w); let mv = 0; for (let i = 0; i < w0.length; i++) mv += Math.abs(w1[i] - w0[i]); const l1 = b.reduce((a, [x, y]) => a + m.loss(x, y), 0) / 8; n++; const off = 32 * C.length + 32 * 25 + 32 * 5; st = { b, ps, l0, l1, gn: m.gradNorm, mv: mv / w0.length, g: g.slice(off, off + 48), w0: w0.slice(off, off + 48), w1: w1.slice(off, off + 48) }; }; one();
      const s = stage(el, { wide: true, title: '跟着一步走一圈', hint: '一批 8 首诗。第 3、4 格画的是其中 48 个参数：红色是梯度，绿色是参数本身。' });
      const v = view(s, { h: w => w < 700 ? 760 : 330, label: '训练的四步循环', draw(w, h) { const nar = w < 700, W = nar ? w : (w - 3 * 34) / 4, H = nar ? 168 : 262, T = pl ? pl.t : 0, NM = ['取一批', '前向', '反向', '更新']; let o = '';
          range(4, i => { const x = nar ? 0 : i * (W + 34), y = nar ? i * (H + 20) : 34, on = T >= i + .02, f = clamp(T - i, 0, 1), a = T > i && T <= i + 1 || (T >= 4 && i === 3); o += `<g opacity="${on ? 1 : .28}">` + S.r(x, y, W, H, 'f-card s-ink', `rx="5" stroke-width="${a ? 3 : 1.2}"`) + S.t(x + 14, y + 27, `${i + 1}　${NM[i]}`, 'b lg');
            const X = x + 14, Y = y + 44, iw = W - 28; if (on) {
              if (i === 0) st.b.slice(0, nar ? 3 : 6).forEach((q, k) => { o += S.t(X + (1 - ease(clamp(f * 2 - k * .15, 0, 1))) * -20, Y + 22 + k * (nar ? 30 : 31), q[2].text.slice(0, 6), 'song f-qing', `style="font-size:21px" opacity="${clamp(f * 3 - k * .3, 0, 1)}"`); });
              if (i === 0 && f > .7) o += S.t(X, y + H - 14, `另外还有 ${nar ? 5 : 2} 首`, 'sm f-ink2');
              if (i === 1) { const bh = nar ? 9 : 14, gp = nar ? 12 : 18; st.ps.forEach((p, k) => { o += S.r(X, Y + 6 + k * gp * (nar ? .66 : 1), iw, bh * .6, 'f-rule') + S.r(X, Y + 6 + k * gp * (nar ? .66 : 1), iw * p * ease(clamp(f * 2 - k * .1, 0, 1)), bh * .6, 'f-huang'); }); o += S.t(X, y + H - (nar ? 43 : 46), '平均损失', 'sm f-ink2') + S.t(X, y + H - 12, num(st.l0, 3), 'xl f-zhu'); }
              const strip = (arr, kk, sc, yy, hh) => range(48, j => { const c = nar ? 24 : 12, cw = iw / c; o += `<rect x="${(X + (j % c) * cw).toFixed(1)}" y="${(yy + Math.floor(j / c) * hh).toFixed(1)}" width="${(cw - 1).toFixed(1)}" height="${(hh - 1).toFixed(1)}" ${heat(arr[j] / sc, kk)}/>`; }); const mg = Math.max(...st.g.map(Math.abs)), mw = Math.max(...st.w0.map(Math.abs));
              if (i === 2) { const q = clamp(f * 1.6, 0, 1); strip([...st.g].map((z, j) => j / 48 > 1 - q ? z : 0), 'zhu', mg, Y + 8, nar ? 22 : 24); o += S.t(X, y + H - (nar ? 43 : 46), '梯度的总长度', 'sm f-ink2') + S.t(X, y + H - 12, num(st.gn, 2), 'xl f-zhu'); }
              if (i === 3) { const q = ease(clamp(f * 1.4, 0, 1)); strip([...st.w0].map((z, j) => lerp(z, z + (st.w1[j] - z) * 6, q)), 'lv', mw * 1.2, Y + 8, nar ? 22 : 24); o += S.t(X, y + H - (nar ? 43 : 46), '平均每个参数挪动', 'sm f-ink2') + S.t(X, y + H - 12, num(st.mv, 5), 'xl f-lv'); } } o += '</g>';
            if (i < 3) o += nar ? S.arrow(w / 2, y + H + 2, w / 2, y + H + 19, 'ink', 2.5) : S.arrow(x + W + 5, y + H / 2, x + W + 30, y + H / 2, 'ink', 3); });
          if (!nar) o += `<g opacity="${T >= 3.9 ? 1 : .25}">` + S.p(`M${w - W / 2} ${34 + H + 4}V${h - 8}H${W / 2}V${34 + H + 12}`, 's-ink f-none', 2.5) + `<path d="M${W / 2 - 6} ${34 + H + 14}L${W / 2} ${34 + H + 3}L${W / 2 + 6} ${34 + H + 14}Z"/></g>`; return o; } }); let pl = null;
      const cap = k => [`准备走第 ${n} 步。`, `第 ${n} 步：随机抽 8 首诗，一共 200 道“猜下一个字”。`, `每条黄线是一首诗里“猜对的概率”（几何平均）。平均损失 ${num(st.l0, 3)}。`, '误差从后往前传，每个参数都分到一个数：把它调大一点，损失会涨多少。', `每个参数往反方向挪一点（画面里放大了 6 倍）。同一批再考一次，损失从 ${num(st.l0, 3)} 变成 ${num(st.l1, 3)}。`][k];
      pl = player(s, { n: 4, sec: 1.1, hold: 1.3, on: () => v.draw(), cap }); const r = row(s); btn(r, '再走一步', () => { one(); pl.reset(); pl.run(); }, 'go'); btn(r, '连走 20 步', () => { LLM.range(20, one); pl.go(4); s.say(`现在是第 ${n} 步，平均损失 ${num(st.l1, 3)}。瞎猜的水平是 ln ${C.length} = ${num(Math.log(C.length), 2)}。`); });
    },
    train(el) {
      const { stage, split, view, S, axes, slider, seg, nums, btn, row, html, esc, num, cn, clamp, range, $ } = LLM, s = stage(el, { wide: true, title: '在你的设备上，从零训练', hint: '左边是实时的损失。右上是它此刻随手写的一首，右下是它对着一首诗，每个字猜对的概率（黄色越浓越有把握）。' });
      const engine = (NN, post) => { let m, data, probe, R, lr, B, on = false, last = 0, hist = []; const emit = force => { const now = Date.now(); if (!force && now - last < 380) return; last = now; const L = []; m.loss(probe[0], probe[1], L); post({ t: m.t, hist, probe: L.map(x => Math.exp(-x)), text: m.generate([0], 25, { temp: .8, stop: 0 }).slice(1) }); hist = []; };
        const tick = () => { if (!on) return; const t = Date.now(); do { const b = []; for (let i = 0; i < B; i++) b.push(data[Math.floor(R() * data.length)]); hist.push(m.step(b, lr * Math.min(1, (m.t + 1) / 20))); } while (Date.now() - t < 45); emit(); setTimeout(tick, 0); };
        return d => { if (d.op === 'init') { on = false; m = new NN.GPT(d.cfg, 42); data = d.data; probe = d.probe; R = NN.rng(7); lr = d.lr; B = d.B; hist = []; last = 0; emit(true); } if (d.op === 'set') { if (d.lr) lr = d.lr; if (d.B) B = d.B; } if (d.op === 'run' && !on) { on = true; tick(); } if (d.op === 'stop') { on = false; emit(true); } if (d.op === 'ask') post({ ans: m.generate(d.ids, 25, { temp: 0, stop: 0 }) }); }; };
      let send, C, id, H = [], P = [], TX = '', t = 0, run = false, mine = '', lr = 4e-3, B = 8; const [A, Q] = split(s, 'two w');
      const box = html('<div><p style="margin:0;font-size:15px;color:var(--ink2)">此刻它写的</p><div class="brush out" style="font-size:29px;line-height:1.38;min-height:5.6em;white-space:pre-wrap;overflow-wrap:anywhere"></div><p class="lb" style="margin:.5em 0 .3em;font-size:15px;color:var(--ink2)"></p><div class="pr" style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;font:700 20px/1.7 var(--song);text-align:center"></div></div>'); Q.append(box);
      const make = () => { const ps = POEMS.train.slice(0, mine ? 39 : 40).map(p => p.text); if (mine) ps.unshift(mine); C = ['⏎', ...new Set(ps.join(''))]; id = Object.fromEntries(C.map((c, i) => [c, i])); const enc = p => { const x = [0, ...[...p].map(c => id[c])]; return [x, [...x.slice(1), 0]]; }; TX = mine || POEMS.train[2].text; H = []; P = []; t = 0; const data = ps.map(enc); send({ op: 'init', cfg: { V: C.length, T: 25, d: 48, L: 2, H: 4, m: 4 }, data, probe: enc(TX), lr, B }); $('.lb', box).textContent = mine ? '你写的这句，每个字猜对的概率' : '《登鹳雀楼》，每个字猜对的概率'; N({ p: cn(C.length * 48 + 25 * 48 + 2 * (12 * 48 * 48 + 96) + 48), t: 0, l: num(Math.log(C.length), 2) }); };
      const recv = d => { if (d.ans) { const x = d.ans.slice(1).map(i => i === 0 ? '' : C[i]).join(''); s.say(`它接着写：<span class="brush" style="font-size:24px">${esc(x)}</span>`); return; } H.push(...d.hist); t = d.t; P = d.probe; $('.out', box).textContent = d.text.map(i => i === 0 ? '' : C[i]).join('').replace(/([，。])/g, '$1\n').trim(); draw(); const k = H.slice(-12), L = k.length ? k.reduce((a, b) => a + b, 0) / k.length : Math.log(C.length), pm = P.slice(0, -1).reduce((a, b) => a + b, 0) / (P.length - 1); N({ t, l: num(L, 2) });
        if (run) { s.say(!isFinite(L) ? '损失变成了无穷大。这就是训练爆炸，只能重来。' : t > 60 && L > 4.6 ? '损失降不下去，上下乱跳。学习率多半太大，步子迈过了头。' : L > 5 ? '几乎全是乱猜。先学哪些字常见。' : L > 3.6 ? '标点的位置开始对了，常见的字也多了起来。' : L > 1.6 ? '开始记住前后两三个字的搭配。' : L > .5 ? '能背出半句，有时会把两首诗串在一起。' : `基本背熟了。损失的下限大约是 ${num(Math.log(40) / 25, 2)}，因为第一个字总得猜是哪一首。`); if (t >= 700) { stop(); s.say('先停在 700 步，免得一直占用你的设备。想继续可以再按“开始”。'); } } };
      const draw = () => { v.draw(); $('.pr', box).innerHTML = [...TX].map((c, i) => { const p = P[i] || 0; return `<span style="border-radius:3px;background:color-mix(in oklab,var(--huang) ${(p * 100).toFixed(0)}%,var(--card));${p > .45 ? 'color:#13222b' : ''}">${esc(c)}</span>`; }).join(''); };
      const v = view(s, { into: A, h: w => clamp(w * .6, 250, 360), label: '实时损失曲线', draw(w, h) { const n = Math.max(120, H.length * 1.06), top = Math.max(7, ...H.slice(-400).filter(isFinite).map(x => Math.min(x, 14))), a = axes({ w, h, l: 34, x: [0, n], y: [0, top], yt: range(Math.floor(top) + 1, i => i).filter(i => top < 9 || i % 2 === 0), fy: x => num(x, 0), xt: range(5, i => Math.round(n * i / 4 / 10) * 10), fx: x => x + ' 步', yl: '损失' }), lv = Math.log(C ? C.length : 427), st = Math.max(1, Math.floor(H.length / w)); let pts = [], sm = null, q = []; H.forEach((y, i) => { const z = clamp(isFinite(y) ? y : top, 0, top); sm = sm === null ? z : sm * .78 + z * .22; if (i % st === 0) { pts.push([a.X(i), a.Y(z)]); q.push([a.X(i), a.Y(sm)]); } }); return a.svg + S.l(a.X(0), a.Y(lv), a.X(n), a.Y(lv), 's-ink2 dash', 1.5) + S.t(w - 14, a.Y(lv) - 7, '瞎猜', 'end sm b') + S.l(a.X(0), a.Y(.148), a.X(n), a.Y(.148), 's-ink2 dash', 1.5) + S.t(w - 14, a.Y(.148) - 7, '背熟的极限', 'end sm b') + (pts.length > 1 ? S.p(S.path(pts), 's-zhu f-none', 1.2, 'opacity=".45"') + S.p(S.path(q), 's-zhu f-none', 3.5) : S.t(a.X(n / 2), a.Y(top * .45), '按“开始训练”', 'mid lg b')); } });
      const N = nums(s, [['p', '个参数', 'pa'], ['t', '步'], ['l', '损失', 'er']]), r = row(s), go = btn(r, '开始训练', () => run ? stop() : start(), 'go'); btn(r, '从头再来', () => { stop(); make(); s.say('参数已重新随机初始化。'); }); const start = () => { run = true; go.textContent = '暂停'; send({ op: 'run' }); }, stop = () => { run = false; go.textContent = '继续训练'; send({ op: 'stop' }); };
      slider(s, { label: '学习率', min: 1e-4, max: .1, value: 4e-3, log: true, k: 'zhu', fmt: x => x < .001 ? num(x, 5) : num(x, 4), on: x => { lr = x; send({ op: 'set', lr }); } }); seg(s, { label: '一批几首', opts: [[1, '1'], [8, '8'], [24, '24']], value: 8, on: x => { B = x; send({ op: 'set', B }); } });
      const f1 = html('<div class="row full" style="flex-wrap:nowrap"><input type="text" maxlength="24" placeholder="写一句你自己的话，最多 24 个字" aria-label="写一句你自己的话"></div>'), f2 = html('<div class="row full" style="flex-wrap:nowrap"><input type="text" maxlength="12" placeholder="给它一个开头" aria-label="给它一个开头"></div>'); s.ctl().append(f1, f2);
      btn(f1, '放进训练集', () => { const x = [...$('input', f1).value.trim()].slice(0, 24).join(''); if (x.length < 2) { s.say('至少写两个字。'); return; } mine = x; make(); start(); s.say('已放进训练集，从头开始训练。'); }); btn(f2, '接着写', () => { const x = [...$('input', f2).value.trim()], bad = x.find(c => !(id[c] > 0)); if (!x.length) return; if (bad) { s.say(`这 40 首诗里没有“${esc(bad)}”，它不认识。`); return; } if (run) stop(); send({ op: 'ask', ids: [0, ...x.map(c => id[c])] }); });
      send = LLM.spawn(engine, recv);
      make(); s.say('还没开始。现在的参数全是随机数，所以写出来的是乱码。');
    },
    stages(el) {
      const { stage, split, view, S, axes, player, html, esc, num, range, clamp, mix } = LLM, R = RUN, n = R.t.length - 1, bi = new Set(), ln = new Set(); for (const p of POEMS.train) for (const l of p.text.split(/[，。]/).filter(Boolean)) { ln.add(l); for (let i = 1; i < l.length; i++) bi.add(l[i - 1] + l[i]); }
      const s = stage(el, { wide: true, title: '真实记录：三样本事依次到位', hint: '横轴是训练步数，每一大格是 10 倍。右边是当时写的样张：字色浓的是训练诗里真有的两字搭配，黄底是整句都对。' }), [A, B] = split(s, 'two w'), box = html('<div class="brush" style="font-size:27px;line-height:1.5;display:grid;gap:14px"></div>'); B.append(box); let T = 0;
      const mark = x => { const c = [...x], on = c.map(() => 0); let i = 0; for (const l of x.split(/(?<=[，。])/)) { const q = l.replace(/[，。]$/, ''), f = ln.has(q); for (let k = 0; k < l.length; k++) { if (f && k < q.length) on[i + k] = 2; else if (k && k < q.length && bi.has(l[k - 1] + l[k])) { on[i + k] ||= 1; on[i + k - 1] ||= 1; } } i += l.length; } return c.map((z, k) => { const p = '，。'.includes(z); return `<span style="${on[k] === 2 ? 'background:var(--huang);color:#13222b' : on[k] || (p && k % 6 === 5) ? '' : 'opacity:.42'}">${esc(z)}</span>${k % 6 === 5 && k < 23 ? (k === 11 ? '<br>' : '') : ''}`; }).join(''); };
      const v = view(s, { into: A, h: w => clamp(w * .55, 260, 350), label: '能力曲线', draw(w, h) { const a = axes({ w, h, l: 48, x: [1, 3000], logx: true, y: [0, 1.04], yt: [0, .5, 1], fy: x => num(x * 100, 0) + '%', xt: [1, 10, 100, 1000, 3000], fx: x => String(x), xl: '', yl: '做对的比例' }), i1 = Math.max(1, T), K = [['punct', 'ink', '标点放对位置'], ['pair', 'qing', '两字搭配'], ['line', 'zhu', '整句']]; let o = a.svg; for (const [k, c, nm] of K) { const P = j => [a.X(Math.max(1, mix(R.t, j))), a.Y(mix(R[k], j))], full = range(n, j => P(j + 1)); o += S.p(S.path(full), `s-${c} f-none`, 2, 'opacity=".25"') + S.p(S.path([...range(Math.floor(i1), j => P(j + 1)), P(i1)]), `s-${c} f-none`, 4); const q = R[k].findIndex(x => x > .5), e = P(q); o += k === 'line' ? S.t(e[0] + 12, e[1] + 24, nm, `b halo f-${c}`) : S.t(e[0] - 10, e[1] - 4, nm, `end b halo f-${c}`); } const x = a.X(Math.max(1, mix(R.t, i1))); return o + S.l(x, a.Y(0), x, a.Y(1.04), 's-ink', 1.5) + S.t(clamp(x, 74, w - 74), h - 2, `第 ${Math.round(mix(R.t, T))} 步，损失 ${num(mix(R.train, T))}`, 'mid sm b halo'); } });
      player(s, { n, sec: .2, hold: 0, on: t => { T = t; v.draw(); const i = Math.round(t); if (box.dataset.i !== String(i)) { box.dataset.i = i; box.innerHTML = R.s[i].slice(0, 2).map(x => `<div>${mark(x)}</div>`).join(''); } }, cap: k => { const t = R.t[k]; return t < 30 ? '前几十步，只是知道了哪些字更常见。' : t < 60 ? '常见字多了，偶尔蹦出一个标点。' : t < 140 ? '标点的位置在这几十步里学会：每 6 个字一个标点，一逗一句。' : t < 320 ? '两字搭配开始像样，“千山”“白云”“何处”都来了。' : t < 700 ? '整句成片地出现，但常常这首接那首。' : '绝大多数句子都来自训练过的诗。它不是在写，是在背。'; } });
    },
    exam(el) {
      const { stage, split, view, S, axes, seg, btn, row, nums, html, esc, num, clamp, range } = LLM, R = RUN, st = { k: 'held', i: 0 }, s = stage(el, { wide: true, title: '读过的和没读过的', hint: '左图是训练中的两条损失曲线。右边换着诗来考训练完的模型：黄色越浓，对这个字越有把握；红框表示它给正确答案的概率不到 1%。' }), [A, B] = split(s, 'two'), box = html('<div></div>'); B.append(box); let M = null;
      view(s, { into: A, h: w => clamp(w * .72, 270, 360), label: '训练损失与验证损失', draw(w, h) { const a = axes({ w, h, l: 34, x: [1, 3000], logx: true, y: [0, 11.5], yt: [0, 2, 4, 6, 8, 10], fy: x => x, xt: [1, 10, 100, 1000, 3000], fx: String, yl: '损失', xl: '步数' }), P = q => S.path(R.t.map((t, i) => [t, q[i]]).filter(p => p[0] >= 1).map(([t, y]) => [a.X(t), a.Y(y)])), j = R.val.indexOf(Math.min(...R.val)); return a.svg + S.l(a.X(1), a.Y(R.lnV), a.X(3000), a.Y(R.lnV), 's-ink2 dash', 1.5) + S.t(a.X(1.2), a.Y(R.lnV) - 8, '瞎猜的水平', 'sm b halo') + S.p(P(R.train), 's-lv f-none', 4) + S.p(P(R.val), 's-zhu f-none', 4) + S.c(a.X(R.t[j]), a.Y(R.val[j]), 7, 'f-zhu s-paper', 'stroke-width="2.5"') + S.t(a.X(R.t[j]) - 6, a.Y(R.val[j]) + 26, `第 ${R.t[j]} 步最好`, 'end b halo f-zhu') + S.t(w - 16, a.Y(10.4) - 14, '没读过的 23 首', 'end b halo f-zhu') + S.t(w - 16, a.Y(.3) - 12, '读过的 211 首', 'end b halo f-lv'); } });
      const N = nums(s, [['l', '平均损失', 'er'], ['c', '猜对的字'], ['q', '猜对的标点']]), up = () => { const set = POEMS[st.k], p = set[st.i % set.length]; if (!M) { box.innerHTML = '<p>正在取模型……</p>'; return; } const ids = [0, ...POEMS.encode(p.text)], y = [...ids.slice(1), 0], L = [], l = M.loss(ids, y, L), V = M.cfg.V; let a = 0, b = 0; const cell = [...p.text].map((c, i) => { const q = Math.exp(-L[i]); let w = 1; for (let v = 1; v < V; v++) if (M.c.probs[i * V + v] > M.c.probs[i * V + w]) w = v; const ok = w === y[i], pu = '，。'.includes(c); if (ok) pu ? b++ : a++; return `<div style="text-align:center;line-height:1.35"><b style="display:block;font:700 26px/1.55 var(--song);border-radius:4px;border:2px solid ${q < .01 ? 'var(--zhu)' : 'transparent'};background:color-mix(in oklab,var(--huang) ${(q * 100).toFixed(0)}%,var(--card));${q > .45 ? 'color:#13222b' : ''}">${c}</b><small style="font-size:13px;color:var(--ink2)">${q < .01 ? '<1' : num(q * 100, 0)}%</small></div>`; }).join('');
        box.innerHTML = `<p style="margin:0 0 8px"><b>${esc(p.author)}《${esc(p.title)}》</b>　${st.k === 'held' ? '没读过' : '读过'}</p><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px 8px">${cell}</div>`; N({ l: num(l, 2), c: `${a}/20`, q: `${b}/4` }); s.say(st.k === 'held' ? `平均损失 ${num(l, 1)}，比瞎猜的 7.05 还糟。它不只是不会，而且错得很自信：把注全押在了背过的诗上。` : '除了第一个字要猜是哪一首，后面几乎每个字都有十足把握。'); };
      seg(s, { label: '考哪一类', opts: [['held', '没读过的'], ['train', '读过的']], value: 'held', on: x => { st.k = x; up(); } }); btn(row(s), '换一首', () => { st.i++; up(); }, 'go'); up(); s.onshow = () => LLM.mini().then(m => { M = m; up(); }, () => { box.innerHTML = '<p>没能取到训练好的参数，请刷新再试。</p>'; }); void range;
    }
  },
  code: { loop: `import re
import numpy as np
np.seterr(all="ignore")
rng = np.random.default_rng(0)

# 数据：本站前 40 首诗，拼成一条带子
poems = re.search(r"\`(.*?)\`", open("js/poems.js", encoding="utf8").read(), re.S).group(1)
text = "⏎".join(p.split("|")[2] for p in poems.split("\\n")[:40])
chars = sorted(set(text)); V = len(chars)
tape = np.array([chars.index(c) for c in text])

# 模型：一张嵌入表，一张输出表，都从随机小数开始
d = 32
E = rng.normal(0, 0.3, (V, d))
U = rng.normal(0, 0.3, (d, V))
lr, B = 5.0, 256
print("ln V =", round(np.log(V), 3))

for step in range(3001):
    i = rng.integers(0, len(tape) - 1, B)              # 1 取一批
    x, y = tape[i], tape[i + 1]

    h = E[x]                                           # 2 前向
    z = h @ U
    p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
    loss = -np.log(p[np.arange(B), y]).mean()

    dz = p.copy(); dz[np.arange(B), y] -= 1; dz /= B   # 3 反向：p 减 y
    gU = h.T @ dz
    gE = np.zeros_like(E); np.add.at(gE, x, dz @ U.T)

    E -= lr * gE                                       # 4 更新
    U -= lr * gU
    if step % 500 == 0: print(step, round(float(loss), 2))`, torch: `for step in range(3000):
    x, y = get_batch(batch_size=16, T=25)              # 1 取一批
    logits = model(x)                                  # 2 前向
    loss = F.cross_entropy(logits.view(-1, V), y.view(-1))
    loss.backward()                                    # 3 反向，框架自动求导
    optimizer.step()                                   # 4 更新
    optimizer.zero_grad()                              # 清空梯度，准备下一步` }
});
