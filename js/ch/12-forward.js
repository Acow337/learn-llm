LLM.chapter({
  id: 'forward', vol: 2, title: '走一遍完整的流程', topic: '前向计算与生成', ask: '从“白日依山”到“尽”，中间究竟发生了什么？',
  html: String.raw`
<section class="part gut"><h2>零件齐了，开机</h2>
<div class="note"><p>这种看法叫 logit lens，直译“分数透镜”。它是一个观察工具，模型真正输出的只有最后一行。</p></div>
<p>前五章造的零件，现在按顺序装起来：切成词元，查嵌入表，加座位号，穿过一层层“注意力＋MLP”，最后跟嵌入表做点积，得到每个字的分数，softmax 成概率。</p>
<p>下面这台机器就是本站训练好的 17 万参数小模型，每个数都是现算的。每一行是主河道在那一刻的样子（只画最后一个字的 64 维）。我们再耍个花招：<b>假如到此为止，直接去打分，它会猜什么？</b>这样就能看着答案从模糊到清晰。</p></section>
<figure data-viz="walk"></figure>
<section class="part gut"><h2>河水一路变清</h2>
<p>刚查完表时，河里几乎只有最后一个字自己。拿它去和嵌入表比对，最像的当然还是它自己，所以第一行总在原地重复。穿过第 1 层注意力，上文的信息流了进来，但还没消化；经过 MLP 加工，猜测突然翻转成“尽”。后面一层继续加固，直到几乎没有悬念。</p>
<p>换成“训练前”，结构一模一样，猜出来的却全是乱码。<b>聪明不在结构里，在参数里。</b></p></section>
<section class="part gut"><h2>形状表：每一步有多少数</h2>
<p>读模型代码时，最管用的办法是盯住形状。T 是词元数，d 是宽度，V 是词表大小：</p>
<div class="scroll wide"><table><thead><tr><th>步骤</th><th>形状</th><th class="num">本站小模型</th><th class="num">GPT-3，读满 2048 个词元</th></tr></thead><tbody>
<tr><td>词元编号</td><td>T</td><td class="num">25</td><td class="num">2048</td></tr>
<tr><td>查表、加位置</td><td>T × d</td><td class="num">1600</td><td class="num">2517 万</td></tr>
<tr><td>每层的注意力权重</td><td>H × T × T</td><td class="num">2500</td><td class="num">4 亿</td></tr>
<tr><td>每层 MLP 的中间层</td><td>T × 4d</td><td class="num">6400</td><td class="num">1 亿</td></tr>
<tr><td>最后的分数</td><td>T × V</td><td class="num">28925</td><td class="num">1.03 亿</td></tr></tbody></table></div>
<p>不管多少层，主河道的形状始终是 T × d，从头到尾没变过。这正是残差连接要求的，也是层可以随意叠加的原因。</p></section>
<section class="part gut"><h2>生成：把输出接回输入</h2>
<p>前向走一遍，只得到<b>一个</b>字的概率。写文章就是一个循环：</p>
<ol><li>把已有的文字送进模型，取最后一个位置的概率。</li><li>从概率里选出一个字（怎么选，第 21 章细讲）。</li><li>接到末尾，回到第 1 步。遇到结束符号就停。</li></ol>
<p>这叫<dfn>自回归生成</dfn>。模型没有草稿，也不会回头修改，每个字一旦写下，就成了后面所有字的前提。上面的画面里点“一直写下去”，看到的就是这个循环。</p></section>
<section class="part gut"><h2>35 行代码，跑起同一个模型</h2>
<p>下面是完整的 GPT 前向计算，只用 NumPy。在本站的项目文件夹里运行，它会读取同一份参数，写出同一首诗。我们用它核对过浏览器里的引擎：两边各自独立写成，在 211 首诗上的平均损失都是 0.215215。</p>
<div class="wide" data-code="gpt"></div>
<p>到这里，机器已经造好。可它的参数是训练好的，那 174272 个数最初都是随机的。它们是怎么一步步变成现在这样的？下一卷，下山到谷里去，从零开始训练。</p></section>`,
  sum: ['整个模型就是：查表，穿过 L 层“注意力＋MLP”，再跟嵌入表做点积打分。', '主河道的形状从头到尾都是 T×d，每一层只往里加东西，答案逐层变清晰。', '生成是循环：猜一个字，接上去，再猜。结构一样，参数没训练过，说的就是乱码。'],
  quiz: { q: '模型生成 100 个词元的回答，需要做几次“最后一个位置的预测”？', opts: ['1 次，一口气全写出来', '100 次，每个词元一次', '取决于层数'], right: 1, why: '自回归生成每次只多一个词元，新词元还要接回输入才能猜下一个。所以输出越长越慢，这也是推理成本主要花在输出上的原因。' },
  viz: {
    walk(el) {
      const { stage, html, heat, seg, row, btn, player, num, $, esc, loop, clamp } = LLM, s = stage(el, { wide: true, title: '白日依山，然后呢', hint: '每行左边是主河道里最后一个字的 64 个数，右边是“到此为止”时的前五名。可以改成你自己的开头。' });
      const st = { x: '白日依山', which: 'after', t: 0 }, box = html('<div><div class="zis prm" style="min-height:52px;margin-bottom:10px"></div><div class="rows"></div></div>'); s.view.append(box); let M = null, D = null;
      const NM = ['查表＋座位号', '第 1 层注意力', '第 1 层 MLP', '第 2 层注意力', '第 2 层 MLP（最终）'], top5 = (m, x) => { const { d, V } = m.cfg, g = m.p.n, E = m.p.E; let r = 0; for (let j = 0; j < d; j++) r += x[j] * x[j]; r = Math.sqrt(r / d + 1e-6); const z = new Float32Array(V), p = new Float32Array(V); for (let v = 0; v < V; v++) { let q = 0; for (let j = 0; j < d; j++) q += x[j] / r * g[j] * E[v * d + j]; z[v] = q; } NN.softmaxInto(z, 0, V, p); return [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, 5).map(i => [i, p[i]]); };
      const calc = () => { const m = M[st.which], ids = [0, ...POEMS.encode(st.x)], n = ids.length, d = 64; m.forward(ids); const at = a => Array.from(a.subarray((n - 1) * d, n * d)); D = [at(m.lc[0].x0), at(m.lc[0].x1), at(m.lc[1].x0), at(m.lc[1].x1), at(m.c.x)].map(x => ({ x, top: top5(m, x) })); };
      const ch = i => i === 0 ? '结束' : POEMS.chars[i], draw = () => { $('.prm', box).innerHTML = [...st.x].map(c => `<span class="zi">${esc(c)}</span>`).join('') + `<span class="zi h" style="min-width:2.4em">${D && st.t >= 4.98 ? ch(D[4].top[0][0]) : '？'}</span>`; if (!D) return; const mx = Math.max(...D.flatMap(r => r.x.map(Math.abs)));
        $('.rows', box).innerHTML = D.map((r, i) => { const f = clamp(st.t - i + .001, 0, 1); return `<div class="wk" style="opacity:${f ? .25 + .75 * f : .12}"><b>${NM[i]}</b><svg viewBox="0 0 640 22" preserveAspectRatio="none" style="height:22px">${r.x.map((v, j) => `<rect x="${j * 10}" y="0" width="9.4" height="22" ${heat(f > (j / 64) ? v / mx * 1.5 : 0)}/>`).join('')}</svg><span class="five">${f > .6 ? r.top.map(([c, p]) => `<span><i style="font-style:normal;font:700 21px/1.5 var(--song)">${ch(c)}</i><em style="height:5px;width:${Math.max(2, p * 100)}%"></em><small>${p < .005 ? '<1' : num(p * 100, 0)}%</small></span>`).join('') : ''}</span></div>`; }).join(''); };
      const cap = k => !D ? '' : ['还没开始。每个字先换成编号，再查表。', `此刻模型只知道最后一个字是“${st.x[st.x.length - 1]}”，坐在第 ${st.x.length} 位。`, '第一次回头看上文，把前面几个字的信息取了过来。', '自己消化一下，把刚取来的信息加工成更明确的猜测。', '第二次回头看，这次看到的已经是加工过的信息。', `最后一次加工。押得最多的是“${ch(D[4].top[0][0])}”，${num(D[4].top[0][1] * 100, 0)}%。${st.which === 'before' ? '参数是随机的，每个字的概率都差不多，等于瞎猜。' : ''}`][k];
      const pl = player(s, { n: 5, sec: .8, hold: 1.1, on: t => { st.t = t; draw(); }, cap }), again = quick => { L.stop(); calc(); if (quick) { pl.go(5); } else pl.reset(), pl.run(); };
      const add = () => { const c = D[4].top[0][0]; if (c === 0 || st.x.length >= 24) return false; st.x += POEMS.chars[c]; if (st.x.length > 24) return false; return true; }; let acc = 0; const L = loop(s, dt => { acc += dt; if (acc < .34) return; acc = 0; if (!add()) { fin(); return false; } calc(); pl.go(5); if (st.x.length >= 24) { fin(); return false; } }), fin = () => { const t = st.x.split(/[，。]/).filter(Boolean).map(l => POEMS.lineOf.get(l)), p = t[0]; s.say(p && t.every(q => q === p) ? `写完了，是${p.author}的《${p.title.split('·')[0]}》。这首它背过。` : `写完了：“${st.x}”。不是训练过的诗，是它自己拼的。`); };
      const r = row(s); btn(r, '接上这个字，再猜', () => { if (!D) return; if (add()) again(false); else fin(); }, 'go'); btn(r, '一直写下去', () => { if (D) L.on ? L.stop() : (acc = 0, L.start()); if (D && LLM.calm) { L.stop(); while (add()) calc(); calc(); pl.go(5); fin(); } });
      const r2 = row(s); ['白日依山', '春眠', '山中', '明月'].forEach(t => btn(r2, t, () => { ip.value = st.x = t; if (D) again(false); })); seg(s, { label: '参数', opts: [['before', '训练前'], ['after', '训练后']], value: 'after', on: x => { st.which = x; if (M) again(true); } });
      const ip = html('<input type="text" maxlength="20" value="白日依山" aria-label="自己写开头，限训练诗里出现过的字">'); s.ctl().append(ip); ip.oninput = () => { const ok = [...ip.value].filter(c => POEMS.id[c] > 0).join('').slice(0, 20); const bad = [...ip.value].filter(c => !(POEMS.id[c] > 0)); if (bad.length) s.say(`词表里没有“${esc(bad[0])}”。小模型只认识 1157 个字。`); if (ok && ok !== st.x) { st.x = ok; if (M) { L.stop(); calc(); pl.go(5); if (bad.length) s.say(`词表里没有“${esc(bad[0])}”，先跳过了。小模型只认识 1157 个字。`); } } };
      draw(); LLM.mini().then(m => { M = { after: m, before: new NN.GPT(m.cfg, 42) }; calc(); draw(); s.say(cap(Math.ceil(pl.t - .02))); }, () => s.say('没能取到训练好的参数，请刷新再试。'));
    }
  },
  code: { gpt: String.raw`import base64, json, re
import numpy as np
np.seterr(all="ignore")                            # 部分 Mac 上的 NumPy 会误报警告

raw = open("data/weights.js", encoding="utf8").read()
w = json.loads(raw[raw.index("= {") + 2 : raw.rindex("}") + 1])        # 训练好的 174,272 个参数
flat = np.frombuffer(base64.b64decode(w["b64"]), np.float16).astype(np.float32)
V, T, d, L, H = (w["cfg"][k] for k in "VTdLH")

def take(*shape):                                  # 按顺序切出每一张表
    global flat
    n = int(np.prod(shape)); a, flat = flat[:n].reshape(shape), flat[n:]
    return a

E, P = take(V, d), take(T, d)                      # 字向量表、位置向量表
blocks = [dict(a=take(d), Q=take(d, d), K=take(d, d), V=take(d, d), O=take(d, d),
               b=take(d), U=take(d, 4 * d), D=take(4 * d, d)) for _ in range(L)]
g = take(d)
norm = lambda x, g: x / np.sqrt((x ** 2).mean(-1, keepdims=True) + 1e-6) * g

def gpt(ids):
    n = len(ids)
    x = E[ids] + P[:n]                                                 # 查表，加座位号
    for B in blocks:
        h = norm(x, B["a"])
        q, k, v = ((h @ B[m]).reshape(n, H, -1).transpose(1, 0, 2) for m in "QKV")
        s = q @ k.transpose(0, 2, 1) / np.sqrt(d // H)
        s[:, np.triu(np.ones((n, n), bool), 1)] = -np.inf              # 盖住未来
        a = np.exp(s - s.max(-1, keepdims=True)); a /= a.sum(-1, keepdims=True)
        x = x + (a @ v).transpose(1, 0, 2).reshape(n, d) @ B["O"]      # 注意力，加回主河道
        x = x + np.maximum(0, norm(x, B["b"]) @ B["U"]) @ B["D"]       # MLP，加回主河道
    return norm(x, g) @ E.T                                            # 每个位置对每个字的分数

poems = re.search(r"\x60(.*?)\x60", open("js/poems.js", encoding="utf8").read(), re.S).group(1)
chars = list(dict.fromkeys("⏎，。" + "".join(p.split("|")[2] for p in poems.split("\n"))))
ids = [chars.index(c) for c in "⏎白日依山尽"]
while len(ids) < 25:
    ids.append(int(gpt(ids)[-1].argmax()))                             # 每次接上分数最高的字
print("".join(chars[i] for i in ids[1:]))` }
});
