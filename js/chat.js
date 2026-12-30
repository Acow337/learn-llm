/* 后训练用的小考题：藏头诗。读者给四个字，模型要写一首五言绝句，四句的头一个字恰好是这四个字。
   选它是因为对错一眼能看出来，程序也能判分，正好对应真实模型的“带标准答案的题”。
   纸带的格式：  问 山 高 水 长 答  山…，高…。水…，长…。 终
   问、答 是新加进词表的两个特殊词元，和第 21 章的聊天模板是一回事。
   浏览器主线程、Web Worker、Node 共用这份代码，所以也写成可以 toString 的工厂函数。K = { V, comma, dot } */
function ChatFactory(NN, K) {
  'use strict';
  const { V, comma, dot } = K, ASK = V, ANS = V + 1, PRE = 6, T = 30;

  /* 底座 → 对话版：词表添两行；答案部分沿用原来的位置编号，所以前面多出 5 个新位置 */
  function grow(base, seed = 5) {
    const c = base.cfg, m = new NN.GPT({ ...c, V: V + 2, T }, seed);
    for (const k in m.layout) { if (k === 'E') m.p.E.set(base.p.E, 0); else if (k === 'P') m.p.P.set(base.p.P, 5 * c.d); else m.p[k].set(base.p[k]); }
    return m;
  }
  const prompt = H => [ASK, ...H, ANS];
  /* 问题 + 答案 → 输入、目标、每个位置的权重。问题部分权重是 0：不教它写用户的台词 */
  function pack(H, out, w = 1) {
    const p = prompt(H), x = [...p, ...out].slice(0, -1), y = [...p.slice(1), ...out], wt = new Float32Array(x.length); wt.fill(w / 25, PRE - 1); return [x, y, wt];
  }
  /* 四句（每句 5 个字的编号）拼成一首示范 */
  const demo = q => [q.map(l => l[0]), [...q[0], comma, ...q[1], dot, ...q[2], comma, ...q[3], dot, 0]];
  /* 判分：先看格式（四句、每句五字、标点在位、按时收尾），再数对了几个句首字 */
  function judge(out, H) {
    let form = out.length === 25 && out[24] === 0; const heads = [0, 6, 12, 18].map((p, i) => out[p] === H[i]), hit = heads.filter(Boolean).length;
    for (let i = 0; i < 24 && form; i++) { const t = out[i]; if (i % 6 === 5 ? t !== (i % 12 === 5 ? comma : dot) : t === comma || t === dot || t === 0 || t >= V) form = false; }
    return { form, hit, heads, score: form ? hit / 4 : 0 };
  }
  /* 答案部分的 ln 概率之和 */
  function logp(m, H, out) {
    const [x, y] = pack(H, out), z = m.forward(x), n = m.cfg.V, p = m.c.probs; let s = 0;
    for (let i = PRE - 1; i < x.length; i++) { NN.softmaxInto(z, i * n, n, p); s += Math.log(p[i * n + y[i]] + 1e-30); } return s;
  }
  /* 一道题的 GRPO：写 G 份、判分、减去平均，把优势当作损失的权重反向传播。
     leash > 0 时再从奖励里扣掉“离参照模型 ref 有多远”（KL 的单样本估计） */
  function grpo(m, write, H, { G = 8, rand, share = 1, leash = 0, ref = null }) {
    const S = Array.from({ length: G }, () => { const { out, lp } = write(prompt(H), rand, 1, 25), j = judge(out, H), old = lp.reduce((a, b) => a + b, 0), kl = leash ? old - logp(ref, H, out) : 0; return { out, old, kl, ...j, r: j.score - leash * kl }; });
    const mean = S.reduce((a, s) => a + s.r, 0) / G;
    for (const s of S) { s.adv = s.r - mean; if (Math.abs(s.adv) > 1e-6) { const [x, y, w] = pack(H, s.out, s.adv); m.backward(x, y, share / G, w); } }
    return S;
  }
  return { ASK, ANS, PRE, T, grow, prompt, pack, demo, judge, logp, grpo };
}
globalThis.ChatFactory = ChatFactory;
