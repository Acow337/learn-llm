LLM.chapter({
  id: 'sft', vol: 4, title: '从续写到回答', topic: '指令微调与 LoRA', ask: '读了万亿词元的模型，却答不好一个简单的问题。为什么？',
  html: String.raw`
<section class="part gut"><h2>它只会接着写</h2>
<p>预训练结束，得到的叫<dfn>底座模型</dfn>（base model）。它见多识广，却只有一个习惯：把眼前的文字续下去。问它问题，它很可能不回答，因为网页上一个问题后面，常常跟着另一个问题。下面几条是示意：</p>
<div class="scroll wide"><table><thead><tr><th>你输入</th><th>底座模型可能这样续写</th><th>你想要的</th></tr></thead><tbody>
<tr><td>法国的首都是哪里？</td><td>德国的首都是哪里？意大利的首都是哪里？（把它当成了一张试卷）</td><td>巴黎。</td></tr>
<tr><td>帮我写一封请假邮件</td><td>，急，在线等。楼主：昨天突然发烧……（把它当成了论坛帖子）</td><td>一封写好的邮件</td></tr>
<tr><td>如何煮鸡蛋</td><td>_百度经验　相关推荐：如何煮面条（把它当成了网页标题）</td><td>具体步骤</td></tr></tbody></table></div>
<p>它没有错，只是没人告诉过它：现在轮到你回答了。接下来几章做的事，就是把一个什么都读过的续写者，变成一个愿意帮忙的助手。</p></section>
<section class="part gut"><h2>把聊天写成剧本</h2>
<p>模型只认识一条词元纸带，不知道什么是“对话”。办法是约定一种格式，用几个专门的<dfn>特殊词元</dfn>标出谁在说话、说到哪里结束。平时的文字里绝不会出现它们，所以不会混淆。</p>
<p>于是，聊天变成了续写一份剧本。轮到助手时，模型往下写，写出“结束”标记，程序就停下来，把话筒交还给你。改一改下面的台词，看纸带怎么变：</p></section>
<figure data-viz="template"></figure>
<section class="part gut"><h2>用示范来教</h2>
<div class="note"><p>系统提示也在这条纸带上，写在最前面。它不是什么隐藏开关，就是一段模型被训练得特别听从的前文。</p></div>
<p>教法一点也不神秘：请人写几千到几万份优秀的问答示范，套上格式，继续训练。这么多示范从哪里来，下一章细讲。还是第 14 章的四步循环，还是交叉熵。这叫<dfn>监督微调</dfn>（SFT）。和预训练相比，只有三处不同：</p>
<ul><li><b>数据少而精。</b>OpenAI 的 InstructGPT 用了大约 1.3 万条提问的示范。Meta 的 LIMA 实验只用 1000 条精挑细选的示范，就让一个 650 亿参数的模型学会了好好说话。</li><li><b>学习率更小，只读一两遍。</b>免得把原来学的东西冲掉。</li><li><b>只对回答部分算损失。</b>用户的话只当题目，不让模型去模仿用户：</li></ul>
<div class="eq">$$\er{L}=-\frac{1}{\sum_t m_t}\sum_t m_t\,\ln \pr{p_\theta}(\da{x_t}\mid \da{x_{<t}}),\qquad m_t=\begin{cases}1&\text{助手说的}\\0&\text{其他}\end{cases}$$</div>
<p class="read">每个位置照样猜下一个词元，但只有助手的台词计分。</p>
<h3>教的是方式，不是知识</h3>
<p>一万条示范，对读过万亿词元的模型来说微不足道。它不是在学新知识，而是学会把已有的知识用回答的方式端出来。反过来，如果示范里写了很多它根本不知道的事实，它学到的就是“不知道也要说得很肯定”，这正是胡编乱造的来源之一。</p></section>
<section class="part gut"><h2>学新的，会忘旧的</h2>
<p>微调有个副作用。参数就那么多，新知识和旧知识写在同一批旋钮上，往新的方向拧，旧的就松了。这叫<dfn>灾难性遗忘</dfn>。</p>
<p>下面是真实的微调。拿本站训练好的 17 万参数模型，再教它 4 首从没读过的诗，同时盯着它还记不记得旧诗：</p></section>
<figure data-viz="forget"></figure>
<section class="part gut"><h2>三种防忘的办法</h2>
<ul><li><b>学习率调小，早点停。</b>代价是学得慢。</li><li><b>新旧混着喂。</b>每批掺几份旧数据，提醒它别忘了。</li><li><b>干脆不动原来的参数。</b>只在旁边加一小块可训练的补丁。最流行的一种叫 LoRA。</li></ul></section>
<section class="part gut"><h2>LoRA：只练一张薄薄的补丁</h2>
<p>原来的权重表 $\pa{W}$ 冻住不动，另外学一个修正量 $\Delta W$。但修正量跟原表一样大，怎么省？把它写成两张细长表的乘积：</p>
<div class="eq">$$\pa{W'}=W+\underbrace{\pa{B}}_{d\times r}\,\underbrace{\pa{A}}_{r\times d}$$</div>
<p class="read">先把 d 维压到 r 维，再展开回 d 维。r 叫秩，常取 8 到 64，远小于 d。</p>
<p>算算能省多少。$d=4096$ 的方表有 1678 万个参数；取 $r=8$，两张细表合计 $2\times4096\times8=65536$ 个，只有 0.39%。显存、存档、传输都跟着省。一个底座可以配许多块补丁，客服一块，写代码一块，用时换上。</p>
<p>为什么这么小的补丁就够？因为很多大表其实没有看上去那么复杂，用少数几个“方向”就能拼出大概。拿汉字的图像试试就明白了：每个秩相当于“一个横向的图案 × 一个竖向的图案”。</p></section>
<figure data-viz="lora"></figure>
<section class="part gut"><h2>横平竖直的字最省</h2>
<p>“田”只有横和竖，几个秩就画得八九不离十。“永”和“风”全是撇捺和弯钩，要多用好几个。</p>
<p>LoRA 赌的就是：微调所需的改动更像“田”，不像“风”。让模型换一种语气、换一种格式，牵动的方向确实不多。要是想灌进大量新知识，低秩的补丁就不够用了。</p></section>
<section class="part gut"><h2>代码</h2><p>假设理想的修正量确实是低秩的，看 LoRA 能不能只靠两张细表把它学出来。原来的 W 从头到尾没动过：</p><div class="wide" data-code="lora"></div></section>`,
  sum: ['底座模型只会续写。用特殊词元把对话写成剧本，再用示范微调，它就学会在该它说话时回答。', '微调还是同一个训练循环，数据少而精、学习率更小、只对回答算损失。练得太猛会忘掉旧知识。', 'LoRA 冻住原参数，只训练两张细长表的乘积，参数不到百分之一。'],
  quiz: { q: '为什么微调时不对“用户说的话”计算损失？', opts: ['因为用户的话里没有知识', '我们要它学会回答，而不是学会替用户提问', '为了节省显存'], right: 1, why: '计入损失，就等于奖励模型把用户的话也猜准，它会学着扮演用户。遮掉以后，用户的话只当作前文，模型只为自己的台词负责。' },
  viz: {
    template(el) {
      const { stage, html, seg, esc, nums, $, $$ } = LLM, st = { sys: '你是一位乐于助人的助手。', u: '法国的首都是哪里？', a: '巴黎。', mask: true, v: 'text' }, s = stage(el, { wide: true, title: '剧本与纸带', hint: '颜色反过来的方块是特殊词元。红色下划线标出计入损失的部分。这里按一字一词元画，真实模型会切成更大的片段。' });
      const box = html('<div class="two"><div style="display:grid;gap:12px;align-content:start"></div><div><div class="zis"></div></div></div>'); s.view.append(box); const form = box.firstElementChild, tape = $('.zis', box); for (const [k, t] of [['sys', '系统提示'], ['u', '用户'], ['a', '助手']]) { const l = html(`<label style="display:grid;gap:4px;font-size:16px"><b>${t}</b><input type="text" maxlength="40" value="${esc(st[k])}"></label>`); $('input', l).oninput = e => { st[k] = e.target.value; up(); }; form.append(l); }
      const N = nums(s, [['n', '纸带上的词元'], ['m', '计入损失的词元', 'er']]); seg(s, { label: '损失算哪些', opts: [[true, '只算助手说的'], [false, '全部都算']], value: true, on: x => { st.mask = x; up(); } });
      const up = () => { const T = [], sp = t => T.push([t, 1, 0]), tx = (x, r) => [...x].forEach(c => T.push([c, 0, r])); sp('系统'); tx(st.sys, 0); sp('结束'); sp('用户'); tx(st.u, 0); sp('结束'); sp('助手'); tx(st.a, 1); T.push(['结束', 1, 1]); let n = 0; tape.innerHTML = T.map(([c, k, r], i) => { const on = i && (st.mask ? r : 1); if (on) n++; return `<span class="zi" style="${k ? 'background:var(--ink);color:var(--paper);font-size:15px;font-family:var(--sans);height:2.73em;padding:0 .7em;' : r ? 'background:color-mix(in oklab,var(--huang) 45%,var(--paper));' : ''}${on ? 'border-bottom-color:var(--zhu)' : k ? 'border-bottom-color:var(--ink2)' : 'border-bottom-color:light-dark(#13222b40,#e8f0ed40)'}">${esc(c)}</span>`; }).join(''); N({ n: T.length, m: n }); s.say(st.mask ? '最后那个“结束”也要计入损失，否则模型学不会闭嘴。真实系统里这些标记长得像 &lt;|im_start|&gt;、&lt;|eot_id|&gt;，每家不同，作用一样。' : '这样训练出来的模型，会把用户的台词也当成自己该写的东西，常常自问自答，停不下来。'); }; up(); void $$;
    },
    forget(el) {
      const { stage, split, view, S, axes, slider, seg, nums, btn, row, html, esc, num, clamp, range } = LLM, s = stage(el, { wide: true, title: '教它 4 首新诗，看它忘掉多少', hint: '红线是新诗的损失，另一条是旧诗的损失，都是现场算的。右边让它背一首新诗和一首旧诗，写错的字标红。' }), [A, B] = split(s, 'two w'), box = html('<div class="brush" style="font-size:28px;line-height:1.5"></div>'); B.append(box); const NW = POEMS.held.slice(0, 4), OLD = POEMS.lineOf.get('白日依山尽'), st = { lr: 1e-3, mix: 0 }; let H = [], run = false, w0 = null, out = null; const MAX = 60;
      const engine = (NN, post) => { let m, d, R, on = false; const ev = S => S.reduce((a, [x, y]) => a + m.loss(x, y), 0) / S.length, rep = () => post({ t: m.t, a: ev(d.nw), b: ev(d.old.slice(0, 14)), x: m.generate(d.p1, 25, { temp: 0, stop: 0 }), y: m.generate(d.p2, 25, { temp: 0, stop: 0 }), end: m.t >= d.max }); const tick = () => { if (!on) return; const b = d.nw.slice(); for (let i = 0; i < d.mix; i++) b.push(d.old[Math.floor(R() * d.old.length)]); m.step(b, d.lr); if (m.t % 2 === 0 || m.t < 6) rep(); if (m.t >= d.max) { on = false; return; } setTimeout(tick, 0); }; return x => { if (x.op === 'init') { d = x; m = new NN.GPT(d.cfg, 1); m.w.set(d.w); R = NN.rng(3); on = false; rep(); } if (x.op === 'run' && !on) { on = true; tick(); } if (x.op === 'stop') on = false; }; };
      const enc = p => { const x = [0, ...POEMS.encode(p.text)]; return [x, [...x.slice(1), 0]]; }, recv = d => { H.push([d.t, d.a, d.b]); out = d; up(); if (d.end) { run = false; go.textContent = '再微调一次'; s.say(d.b > 2 ? `新诗背会了，旧诗的损失从 0.21 涨到 ${num(d.b, 2)}，“白日”后面接的已经不是原来那首。步子太大，把旧知识冲垮了。` : d.b > .6 ? `新诗背会了，旧诗的损失从 0.21 涨到 ${num(d.b, 2)}，开始张冠李戴。试试调小学习率，或者掺一些旧诗。` : d.a > 1 ? '旧诗保住了，可新诗还没学会。' : `新诗学会了，旧诗也基本保住，损失只到 ${num(d.b, 2)}。`); } };
      const v = view(s, { into: A, h: w => clamp(w * .55, 250, 340), label: '新旧诗的损失', draw(w, h) { const a = axes({ w, h, l: 34, x: [0, MAX], y: [0, 11.4], yt: [0, 2, 4, 6, 8, 10], fy: x => x, xt: [0, 15, 30, 45, 60], fx: x => x + ' 步', yl: '损失' }), P = j => S.path(H.map(q => [a.X(q[0]), a.Y(q[j])])), L = H.at(-1); return a.svg + (H.length > 1 ? S.p(P(2), 's-ink f-none', 4) + S.p(P(1), 's-zhu f-none', 4) : '') + (L ? S.c(a.X(L[0]), a.Y(L[1]), 6, 'f-zhu') + S.c(a.X(L[0]), a.Y(L[2]), 6) + S.t(clamp(a.X(L[0]) + 12, 0, w - 60), a.Y(L[1]) + (L[1] < L[2] ? (L[1] < 1 ? -4 : 20) : -8), '新诗', 'b halo f-zhu') + S.t(clamp(a.X(L[0]) + 12, 0, w - 60), a.Y(L[2]) + (L[2] <= L[1] ? (L[2] < 1 ? -10 : 20) : -10), '旧诗', 'b halo') : ''); } });
      const mark = (ids, p) => ids.slice(1).filter(i => i).map((i, k) => { const c = POEMS.chars[i], ok = c === p.text[k]; return `<span style="${ok ? '' : 'color:var(--zhu)'}">${esc(c)}</span>${k % 12 === 11 ? '<br>' : ''}`; }).join(''), N = nums(s, [['t', '步'], ['a', '新诗损失', 'er'], ['b', '旧诗损失']]), up = () => { v.draw(); if (!out) return; box.innerHTML = `<p style="font:15px var(--sans);margin:0;color:var(--ink2)">新诗《${esc(NW[0].title)}》，给开头“${NW[0].text.slice(0, 2)}”</p><div>${mark(out.x, NW[0])}</div><p style="font:15px var(--sans);margin:14px 0 0;color:var(--ink2)">旧诗《登鹳雀楼》，给开头“白日”</p><div>${mark(out.y, OLD)}</div>`; N({ t: out.t, a: num(out.a, 2), b: num(out.b, 2) }); };
      const init = () => { H = []; send({ op: 'init', cfg: POEMS_CFG, w: w0, nw: NW.map(enc), old: POEMS.train.filter((_, i) => i % 5 === 2).map(enc), p1: [0, ...POEMS.encode(NW[0].text.slice(0, 2))], p2: [0, ...POEMS.encode('白日')], lr: st.lr, mix: st.mix, max: MAX }); }; let POEMS_CFG = null;
      const send = LLM.spawn(engine, recv), r = row(s), go = btn(r, '开始微调', () => { if (!w0 || run) return; run = true; go.textContent = '正在微调……'; init(); send({ op: 'run' }); s.say('正在微调……'); }, 'go'); slider(s, { label: '学习率', min: 1e-4, max: 5e-3, value: 1e-3, log: true, k: 'zhu', fmt: x => num(x, 4), on: x => { st.lr = x; } }); seg(s, { label: '每批掺几首旧诗', opts: [[0, '不掺'], [4, '掺 4 首']], value: 0, on: x => { st.mix = x; } });
      s.say('正在取训练好的模型……'); s.onshow = () => LLM.mini().then(m => { w0 = Float32Array.from(m.w); POEMS_CFG = m.cfg; init(); s.say('还没微调：旧诗倒背如流，新诗完全不会。按“开始微调”，走 60 步。'); }, () => s.say('没能取到训练好的参数，请刷新再试。')); void range;
    },
    lora(el) {
      const { stage, split, canvas, view, S, axes, slider, nums, btn, row, html, num, clamp, range, rgb, $ } = LLM, n = 64, st = { c: '田', r: 3 }; let M, U, Sg, Vt; const s = stage(el, { wide: true, title: '几个秩能写出一个字', hint: '左边是原图，64 × 64 个数。中间只用前 r 个秩拼出来。右边是每个秩的分量有多重，越快降到底，说明越“低秩”。' }), wrap = html('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px 32px"><div></div><div></div><div></div></div>'); s.view.append(wrap); const [A, B, C] = wrap.children;
      const load = () => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = '#000'; g.font = `900 56px "Noto Serif SC","Songti SC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st.c, n / 2, n / 2 + 2); const d = g.getImageData(0, 0, n, n).data; M = Float64Array.from({ length: n * n }, (_, i) => 1 - d[i * 4] / 255); svd(); };
      const svd = () => { const a = range(n, j => Float64Array.from({ length: n }, (_, i) => M[i * n + j])), v = range(n, j => Float64Array.from({ length: n }, (_, i) => i === j ? 1 : 0)); for (let q = 0; q < 14; q++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let x = 0, y = 0, z = 0; const p = a[i], w = a[j]; for (let k = 0; k < n; k++) { x += p[k] * p[k]; y += w[k] * w[k]; z += p[k] * w[k]; } if (Math.abs(z) < 1e-9 * Math.sqrt(x * y) || !z) continue; off += Math.abs(z); const t0 = (y - x) / (2 * z), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.sqrt(1 + t0 * t0)), c = 1 / Math.sqrt(1 + t * t), e = c * t; for (const [P, Q] of [[p, w], [v[i], v[j]]]) for (let k = 0; k < n; k++) { const u = P[k]; P[k] = c * u - e * Q[k]; Q[k] = e * u + c * Q[k]; } } if (off < 1e-7) break; } const sg = a.map(c => Math.sqrt(c.reduce((x, y) => x + y * y, 0))), o = range(n).sort((i, j) => sg[j] - sg[i]); Sg = o.map(i => sg[i]); U = o.map(i => a[i]); Vt = o.map(i => v[i]); };
      const rec = r => { const o = new Float64Array(n * n); for (let k = 0; k < r; k++) for (let i = 0; i < n; i++) { const u = U[k][i]; if (u) for (let j = 0; j < n; j++) o[i * n + j] += u * Vt[k][j]; } return o; }, paint = (g, w, get) => { const X = get(), im = document.createElement('canvas'); im.width = im.height = n; const q = im.getContext('2d'), d = q.createImageData(n, n), a = rgb('paper'), b = rgb('lv'); for (let i = 0; i < n * n; i++) { const t = clamp(X[i], 0, 1); for (let k = 0; k < 3; k++) d.data[i * 4 + k] = a[k] + (b[k] - a[k]) * t; d.data[i * 4 + 3] = 255; } q.putImageData(d, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, w, w); }; load();
      const lab = (b, t) => b.append(html(`<p style="margin:0 0 6px;font-size:16px"><b>${t}</b></p>`)); lab(A, '原图'); lab(B, '用 r 个秩拼出来'); const sq = w => Math.min(w, 300), c1 = canvas(s, { into: A, h: sq, label: '原图', draw: (g, w, h) => paint(g, h, () => M) }), c2 = canvas(s, { into: B, h: sq, label: '低秩近似', draw: (g, w, h) => paint(g, h, () => rec(st.r)) });
      const v = view(s, { into: C, h: w => Math.min(w, 300) + 28, label: '各个秩的分量', draw(w, h) { const m = 24, a = axes({ w, h, l: 8, r: 6, x: [.4, m + .6], y: [0, Sg[0] * 1.05], xt: [1, 8, 16, 24], fx: x => '第 ' + x, yl: '每个秩的分量' }), bw = (w - 14) / m * .72; return a.svg + range(m, i => S.r(a.X(i + 1) - bw / 2, a.Y(Sg[i]), bw, a.Y(0) - a.Y(Sg[i]), i < st.r ? 'f-lv' : 'f-ink2', i < st.r ? '' : 'opacity=".4"')).join(''); } });
      const N = nums(s, [['p', '用掉的数', 'pa'], ['q', '原图 4096 个数的'], ['e', '还原了多少']]), sl = slider(s, { label: '用几个秩 r', min: 1, max: 32, step: 1, value: 3, k: 'lv', fmt: x => x + ' 个', on: x => { st.r = x; up(); } }), r = row(s); '田王中永风龙'.split('').forEach(c => btn(r, c, () => { ip.value = st.c = c; load(); up(); })); const ip = html('<input type="text" maxlength="2" value="田" aria-label="输入一个字" style="width:5em">'); r.append(ip); ip.oninput = () => { const c = [...ip.value.trim()].at(-1); if (c) { st.c = c; load(); up(); } };
      const up = () => { c1.draw(); c2.draw(); v.draw(); const t = Sg.reduce((a, x) => a + x * x, 0), k = Sg.slice(0, st.r).reduce((a, x) => a + x * x, 0) / t; let q = 0, a = 0; while (a < .95 * t && q < n) a += Sg[q++] ** 2; N({ p: st.r * 128, q: num(st.r * 128 / 4096 * 100, 0) + '%', e: num(k * 100, 0) + '%' }); s.say(`“${st.c}”用 ${q} 个秩就能还原 95%。${q <= 5 ? '横平竖直，很省。' : '笔画弯弯绕绕，要的秩更多。'}可以输入你自己的姓试试。`); }; up(); document.fonts?.load?.('900 56px "Noto Serif SC"', '田永').then(() => { if (el.isConnected) { load(); up(); } }).catch(() => { }); void sl; void $; void split;
    }
  },
  code: { lora: `import numpy as np
np.seterr(all="ignore")
rng = np.random.default_rng(0)
d, r = 64, 4

W = rng.normal(0, 1, (d, d))                                  # 原来的权重，冻住
target = W + rng.normal(0, .3, (d, 3)) @ rng.normal(0, 1, (3, d))   # 理想的新权重：差一个秩为 3 的修正

A = rng.normal(0, 0.1, (r, d))                                # 补丁的一半，随机小数
B = np.zeros((d, r))                                          # 另一半从 0 开始，所以一开始等于没改

for step in range(81):
    x = rng.normal(0, 1, (32, d))
    err = x @ (W + B @ A) - x @ target                        # 只差在补丁上
    g = x.T @ err / len(x)                                    # 对 (W + BA) 的梯度
    gA, gB = B.T @ g, g @ A.T                                 # 链式法则，分给 A 和 B
    A -= 0.02 * gA; B -= 0.02 * gB
    if step % 20 == 0: print(step, "误差", round(float((err ** 2).mean()), 4))

print(f"整张表 {d * d} 个参数, 补丁 {A.size + B.size} 个")` }
});
