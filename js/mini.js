/* 训练好的小模型：按需加载 data/weights.js（半精度），还原成可以直接前向的 GPT。
   LLM.mini() 是底座；LLM.chat('sft') 和 LLM.chat('rlw') 是学会写藏头诗的两个版本，每次都给一个新的副本，可以放心改。 */
(function () {
  let p = null;
  function half(b64) {                                   // 16 位浮点 → 32 位浮点
    const s = atob(b64), n = s.length >> 1, o = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const h = s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8, e = h >> 10 & 31, f = h & 1023, g = h >> 15 ? -1 : 1;
      o[i] = e === 0 ? g * f * 2 ** -24 : e === 31 ? (f ? NaN : g * Infinity) : g * (1 + f / 1024) * 2 ** (e - 15);
    }
    return o;
  }
  LLM.half = half;
  LLM.mini = () => p ||= LLM.need('data/weights.js').then(() => {
    const m = new NN.GPT(WEIGHTS.cfg, 1); m.w.set(half(WEIGHTS.b64)); return m;
  }).catch(e => { p = null; throw e; });
  /* 对话版 = 底座 + data/post.js 里存的差值（每个张量一个尺度的 8 位整数），新添的两行字和 5 个位置另存 */
  const kept = {};
  LLM.chat = which => (kept[which] ||= Promise.all([LLM.mini(), LLM.need('data/post.js')]).then(([b]) => {
    const V = b.cfg.V, d = b.cfg.d, C = LLM.poet ||= ChatFactory(NN, { V, comma: POEMS.encode('，')[0], dot: POEMS.encode('。')[0] }), o = POST[which], m = C.grow(b), q = atob(o.d), x = half(o.x);
    m.p.E.fill(0, V * d); m.p.P.fill(0, 0, 5 * d);
    for (const k in m.layout) { const { off, size } = m.layout[k]; for (let i = off; i < off + size; i++) m.w[i] += (q.charCodeAt(i) << 24 >> 24) * o.s[k]; }
    m.p.E.set(x.subarray(0, 2 * d), V * d); m.p.P.set(x.subarray(2 * d), 0); return { cfg: m.cfg, w: m.w };
  }).catch(e => { delete kept[which]; throw e; })).then(({ cfg, w }) => { const m = new NN.GPT(cfg, 1); m.w.set(w); return { m, C: LLM.poet }; });
  /* 竖排的一首藏头诗：从右往左四列，句首字写对是绿底，写错是红框。text 带标点，want 是题目的四个字，show 是写到第几个字 */
  LLM.poem = (x, y, u, text, want, { show = 99, mark = true } = {}) => {
    const { S } = LLM, L = text.split(/[，。]/), w = [...want]; let o = '', n = 0;
    for (let j = 0; j < 4; j++) { const cx = x + u * (3 - j), c = [...(L[j] || '')].slice(0, 6), ok = c[0] === w[j]; c.forEach((z, q) => { if (n++ >= show) return; const hd = !q && mark; if (hd) o += S.r(cx + 1.5, y, u - 3, u, ok ? 'f-lv' : 'f-paper s-zhu', ok ? '' : 'stroke-width="2"'); o += S.t(cx + u / 2, y + u * (q + .5) + (q ? 3 : 0) + 1, z, 'mid ' + (hd ? ok ? 'f-paper' : 'f-zhu' : ''), `dominant-baseline="central" style="font:${q ? 500 : 700} ${(u * .74).toFixed(1)}px var(--song)"`); }); }
    return o;
  };
  /* 在后台线程里跑训练，不卡画面；浏览器不允许时退回主线程。engine(NN, post, ChatFactory) 返回消息处理函数 */
  LLM.spawn = (engine, recv) => {
    let W = null, url = '', log = [], send;
    const local = () => { W = null; const h = engine(NN, x => queueMicrotask(() => recv(x)), ChatFactory); send = h; const l = log; log = []; l.forEach(h); };
    try {
      url = URL.createObjectURL(new Blob([`${NNFactory};${ChatFactory};const h=(${engine})(NNFactory(),x=>postMessage(x),ChatFactory);onmessage=e=>h(e.data);`], { type: 'text/javascript' }));
      W = new Worker(url); send = x => { log?.push(x); W.postMessage(x); };
      W.onmessage = e => { log = null; recv(e.data); }; W.onerror = e => { e.preventDefault?.(); if (log) local(); else console.error(e.message); };
    } catch { local(); }
    LLM.off(() => { if (W) W.terminate(); else send({ op: 'stop' }); URL.revokeObjectURL(url); });
    return x => send(x);
  };
})();
