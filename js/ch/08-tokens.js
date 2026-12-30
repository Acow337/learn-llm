LLM.chapter({
  id: 'tokens', vol: 2, title: '把文字切成活字', topic: '分词与 BPE', ask: '文字怎么变成数？按字、按词，还是别的什么？',
  html: String.raw`
<section class="part gut"><h2>神经网络只认识数</h2>
<div class="note"><p>计算机存文字用的是 UTF-8 编码：英文字母占 1 个字节，常用汉字占 3 个。每个字节是 0 到 255 之间的一个数。</p></div>
<p>要把文字喂给网络，得先切成一块一块，再给每块编个号。这些块叫<dfn>词元</dfn>（token），所有词元排成一张表，叫<dfn>词表</dfn>，词表大小就是前面一直出现的 $V$。就像活字印刷：先铸好一盘活字，排版时按编号去取。</p>
<p>活字铸多大一块，是个两难：</p>
<div class="scroll wide"><table><thead><tr><th>切法</th><th>“机器学习”切成</th><th>词表多大</th><th>毛病</th></tr></thead><tbody>
<tr><td>按字节</td><td>12 块（每字 3 个字节）</td><td>256</td><td>序列太长。注意力的计算量随长度的平方增长（第 10 章）</td></tr>
<tr><td>按字</td><td>4 块</td><td>几万</td><td>英文要按字母切，还是太长；生僻字和表情符号总有漏网的</td></tr>
<tr><td>按词</td><td>1 块</td><td>无底洞</td><td>新词、人名、错别字全都不在表里</td></tr></tbody></table></div>
<p>理想的切法应该是：常见的组合合成一大块，罕见的拆成小块，任何文字都能表示。<dfn>BPE</dfn>（字节对编码）正好做到了，而且算法简单得出奇。</p></section>
<section class="part gut"><h2>BPE：反复合并最常见的一对</h2>
<ol><li>从最小的块开始（真实系统用字节，这里用字，看着清楚）。</li><li>数一数所有<b>相邻的两块</b>，找出出现次数最多的一对。</li><li>把这一对铸成一块新活字，加进词表，文中所有这样的一对全部换掉。</li><li>回到第 2 步，直到词表达到想要的大小。</li></ol>
<p>它原本是 1994 年提出的一种压缩算法，后来被借来切词。下面可以换成你自己的句子，重复的内容越多越有意思：</p></section>
<figure data-viz="bpe"></figure>
<section class="part gut"><h2>现场训练一个真正的分词器</h2>
<p>上面的句子太短。下面用这门课<b>全部章节的正文</b>当语料，从 256 个字节开始，在你的浏览器里合并几千次。它和 GPT 系列用的是同一种做法，只是语料小得多。</p>
<p>训练好以后拖动词表大小，看同一句话怎么从一串碎字节，慢慢长成词。</p></section>
<figure data-viz="live"></figure>
<section class="part gut"><h2>词表越大越好吗</h2>
<div class="note"><p>本站写诗的小模型语料太少，直接按字切，词表 1157 个字，不用 BPE。</p></div>
<p>词表大，同样的文字切出的块就少，模型读得快、写得快。代价有两个：词表里每个词元都要占一行参数（第 9 章），每猜一个词元都要给整张词表打分；太罕见的词元，训练时没见过几次，学不好。</p>
<p>实际的选择一直在变大：GPT-2 和 GPT-3 是 50257 个，Llama 3 和 DeepSeek-V3 都在 12.8 万左右。GPT-2 的 50257 拆开看很清楚：256 个字节，加 50000 次合并，再加 1 个表示“文章结束”的特殊词元。</p></section>
<section class="part gut"><h2>切词带来的怪毛病</h2>
<ul><li><b>数不清字母。</b>问模型 strawberry 里有几个 r，它看到的不是十个字母，而是两三个编号。编号里没有写着字母，它只能靠记忆去推。</li>
<li><b>算术不稳。</b>12345 可能切成 123 和 45，位数对不齐，竖式就没法列。所以很多分词器规定数字最多三位一块，或者干脆一位一块。</li>
<li><b>不同语言不同价。</b>训练语料里英文多，英文的合并就多。同样的意思，换成小语种可能要多花几倍词元，又慢又贵。</li>
<li><b>同词不同号。</b>句首的 Hello 和句中的 hello，前面带不带空格，都是不同的编号，模型得自己学会它们是一回事。</li></ul>
<h3>特殊词元</h3>
<p>词表里还有几个不对应任何文字的编号，用来传递结构：文章从哪里结束、这句话是谁说的、现在该谁开口。本站小模型用 ⏎ 表示一首诗的开头和结尾。第 21 章会看到，聊天功能就建立在这几个特殊词元上。</p></section>
<section class="part gut"><h2>代码</h2><p>整个训练过程不到二十行。输出和上面第一个画面的合并顺序一致：</p><div class="wide" data-code="bpe"></div></section>`,
  sum: ['词元是模型读写的最小单位，每个词元一个编号。', 'BPE 从字节出发，反复合并最常见的相邻一对。常见的词变成一块，罕见的拆成几块，什么都能表示。', '切词是人定的，会留下后遗症：数字母、算术、小语种的麻烦都和它有关。'],
  quiz: { q: 'BPE 训练好以后，遇到一个训练时从没出现过的生僻字，会怎么样？', opts: ['报错，无法处理', '替换成“未知”符号', '拆成几个字节词元，照样能表示'], right: 2, why: '词表里永远保留着全部 256 个字节，任何文字最差也能拆成字节。代价只是块数变多。' },
  viz: {
    bpe(el) {
      const { stage, html, row, btn, nums, esc, $ } = LLM, D = { 中文: '机器学习教机器学语言，机器学会语言，就会说人话', 英文: 'low lower lowest new newer newest wide wider widest', 绕口令: '吃葡萄不吐葡萄皮，不吃葡萄倒吐葡萄皮' };
      const s = stage(el, { wide: true, title: '一次合并一对', hint: '黄色的是此刻出现次数最多的一对。点“合并”，它们就被铸成一块。' }), box = html('<div><div class="zis" style="font-size:18px;min-height:92px;align-content:flex-start"></div><div class="two" style="margin-top:18px"><div><p style="margin:0 0 6px;font-weight:650">次数最多的几对</p><div class="pairs"></div></div><div><p style="margin:0 0 6px;font-weight:650">新铸的活字</p><div class="zis new"></div></div></div></div>'); s.view.append(box);
      let t = [], M = [], n0 = 0; const vis = x => esc(x.replace(/ /g, '␣')), count = () => { const c = new Map(); for (let i = 1; i < t.length; i++) { const k = t[i - 1] + '\u0001' + t[i]; c.set(k, (c.get(k) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]); };
      const N = nums(s, [['t', '现在切成几块', 'da'], ['v', '词表大小'], ['r', '压缩到原来的']]), draw = () => { const c = count(), b = c[0] && c[0][1] > 1 ? c[0][0].split('\u0001') : null; let o = '', i = 0; while (i < t.length) { const hit = b && t[i] === b[0] && t[i + 1] === b[1]; if (hit) { o += `<span style="display:inline-flex;gap:1px"><span class="zi h">${vis(t[i])}</span><span class="zi h">${vis(t[i + 1])}</span></span>`; i += 2; } else { o += `<span class="zi ${M.some(m => m.id === t[i]) ? 'g' : ''}">${vis(t[i])}</span>`; i++; } }
        $('.zis', box).innerHTML = o; $('.pairs', box).innerHTML = c.slice(0, 5).map(([k, n]) => { const [a, b2] = k.split('\u0001'); return `<div style="display:grid;grid-template-columns:7.5em 1fr 2.6em;gap:8px;align-items:center;font-size:16px;line-height:1.9"><span style="font-family:var(--song);font-weight:700">${vis(a)} ＋ ${vis(b2)}</span><span style="height:14px;background:var(--huang);width:${n / c[0][1] * 100}%"></span><span>${n} 次</span></div>`; }).join(''); $('.new', box).innerHTML = M.length ? M.map(m => `<span class="zi g">${vis(m.id)}<small style="color:inherit">${m.n} 次</small></span>`).join('') : '<span style="font-size:16px">还没有</span>';
        N({ t: t.length, v: new Set([...t0, ...M.map(m => m.id)]).size, r: Math.round(t.length / n0 * 100) + '%' }); mb.disabled = !b; s.say(b ? `“${vis(b[0])}”和“${vis(b[1])}”挨在一起 ${c[0][1]} 次，最多，下一个就铸它。` : '剩下的每一对都只出现一次，再合并就是死记硬背了，到此为止。'); return b; };
      let t0 = []; const merge = () => { const c = count(); if (!c[0] || c[0][1] < 2) return false; const [a, b] = c[0][0].split('\u0001'), o = []; for (let i = 0; i < t.length; i++) if (t[i] === a && t[i + 1] === b) { o.push(a + b); i++; } else o.push(t[i]); t = o; M.push({ id: a + b, n: c[0][1] }); return true; }, r = row(s), mb = btn(r, '合并', () => { merge(); draw(); }, 'go'); btn(r, '一直合并到底', () => { while (merge()); draw(); }); btn(r, '重来', () => load(ip.value));
      const r2 = row(s); Object.keys(D).forEach(k => btn(r2, k, () => { ip.value = D[k]; load(D[k]); })); const ip = html('<input type="text" maxlength="90" aria-label="自己输入一句话" class="full">'); ip.style.gridColumn = '1/-1'; s.ctl().append(ip); ip.oninput = () => load(ip.value || ' ');
      const load = x => { t0 = t = [...x]; n0 = t.length || 1; M = []; draw(); }; ip.value = D.中文; load(D.中文);
    },
    live(el) {
      const { stage, html, slider, nums, row, btn, esc, num, $, trim } = LLM, s = stage(el, { wide: true, title: '用这门课的文字训练分词器', hint: '每一块是一个词元，小字是编号。颜色反过来的块，是连一个完整的字都凑不齐的碎字节，用十六进制显示。' });
      const box = html(`<div><textarea rows="${innerWidth < 640 ? 4 : 2}" maxlength="300" aria-label="输入要切分的文字">训练大模型，就是反复调整参数，让损失函数越来越小。The model learns 12345 tokens，连“魑魅魍魉”也难不倒它。</textarea><div class="zis" style="margin-top:14px;font-size:17px;min-height:150px;align-content:flex-start"></div></div>`), ta = $('textarea', box), out = $('.zis', box); s.view.append(box);
      const N = nums(s, [['c', '字符数'], ['t', '词元数', 'da'], ['r', '平均每个词元几个字符']]), corpus = LLM.chapters.map(c => { const d = document.createElement('template'); d.innerHTML = c.html.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g, ' '); return d.content.textContent; }).join('\n').replace(/[ \t]+/g, ' '), M = 3000; let T, enc, k = 0;
      const show = () => { const ids = enc(ta.value, k); out.innerHTML = ids.map((i, j) => { const tx = LLM.bpe.show(T.bytes[i]); return tx === null ? `<span class="zi x">${T.bytes[i].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')}</span>` : `<span class="zi ${j % 2 ? '' : 'q'}">${esc(tx.replace(/ /g, '␣').replace(/\n/g, '↵'))}<small style="color:inherit;opacity:.75">${i}</small></span>`; }).join(''); const n = [...ta.value].length; N({ c: n, t: ids.length, r: ids.length ? num(n / ids.length) : '—' }); };
      const say = () => { const m = T.merges[k - 1], x = m && LLM.bpe.show(T.bytes[256 + k - 1]); s.say(k === 0 ? `一次都没合并：每个汉字碎成 3 个字节。` : `合并 ${k} 次，词表共 ${256 + k} 个。最近铸成的一块是 ${x === null ? '几个碎字节' : `“${esc(x)}”`}，在 ${trim(corpus.length / 1e4, 1)} 万字的语料里出现了 ${m[2]} 次。`); };
      const sl = slider(s, { label: '合并次数', min: 0, max: M, step: 1, value: 0, k: 'qing', fmt: x => x + ' 次', on: x => { k = Math.min(x, T ? T.merges.length : 0); if (enc) { show(); say(); } } }); ta.oninput = () => enc && show();
      btn(row(s), '看看最常见的词', () => { if (!T) return; const w = T.merges.slice(0, k).map((m, i) => [LLM.bpe.show(T.bytes[256 + i]), m[2]]).filter(a => a[0] && [...a[0]].length > 1 && /[\u4e00-\u9fff]/.test(a[0])).slice(0, 40); out.innerHTML = w.map(a => `<span class="zi">${esc(a[0])}<small>${a[1]}</small></span>`).join(''); s.say('这些是它从语料里自己发现的词，没有查过任何词典。数字是铸成时的出现次数。'); });
      s.say('正在准备语料……'); const run = () => { T = LLM.bpe.trainer(corpus); const L = LLM.loop(s, () => { const ok = T.step(60); k = T.merges.length; enc = LLM.bpe.encoder(T.merges); sl.set(k); show(); s.say(`正在合并第 ${k} 次……`); if (!ok || k >= M) { sl.range(0, k); sl.set(k); say(); return false; } }); if (LLM.calm || document.hidden) { T.step(M); k = T.merges.length; enc = LLM.bpe.encoder(T.merges); sl.range(0, k); sl.set(k); show(); say(); } else L.start(); }; s.onshow = run;
    }
  },
  code: { bpe: `from collections import Counter

text = "机器学习教机器学语言，机器学会语言，就会说人话"
tokens = list(text)                              # 从单个字开始
print(len(tokens), "块")

while True:
    pairs = Counter(zip(tokens, tokens[1:]))     # 数所有相邻的一对
    (a, b), n = pairs.most_common(1)[0]
    if n < 2: break                              # 没有重复的了
    merged, i = [], 0
    while i < len(tokens):
        if tokens[i:i+2] == [a, b]:
            merged.append(a + b); i += 2         # 这一对换成一块
        else:
            merged.append(tokens[i]); i += 1
    tokens = merged
    print(f"合并 {a}+{b}（{n} 次）→ {len(tokens)} 块")

print(tokens)` }
});
