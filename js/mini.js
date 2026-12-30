/* 训练好的小模型：按需加载 data/weights.js（半精度），还原成可以直接前向的 GPT。 */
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
  /* 在后台线程里跑训练，不卡画面；浏览器不允许时退回主线程。engine(NN, post) 返回消息处理函数 */
  LLM.spawn = (engine, recv) => {
    let W = null, url = '', log = [], send;
    const local = () => { W = null; const h = engine(NN, x => queueMicrotask(() => recv(x))); send = h; const l = log; log = []; l.forEach(h); };
    try {
      url = URL.createObjectURL(new Blob([`${NNFactory};const h=(${engine})(NNFactory(),x=>postMessage(x));onmessage=e=>h(e.data);`], { type: 'text/javascript' }));
      W = new Worker(url); send = x => { log?.push(x); W.postMessage(x); };
      W.onmessage = e => { log = null; recv(e.data); }; W.onerror = e => { e.preventDefault?.(); if (log) local(); else console.error(e.message); };
    } catch { local(); }
    LLM.off(() => { if (W) W.terminate(); else send({ op: 'stop' }); URL.revokeObjectURL(url); });
    return x => send(x);
  };
})();
