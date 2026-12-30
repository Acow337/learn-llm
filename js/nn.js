/* 本站的训练引擎：一个手写前向、手写反向传播的小 GPT，加 AdamW。没有依赖。
   浏览器主线程、Web Worker、Node 共用同一份代码（所以写成一个可以 toString 的工厂函数）。

   结构（和 GPT-2 / Llama 一脉相承）：
     x = 字嵌入 + 位置嵌入
     每层： x += 注意力(RMSNorm(x))   x += MLP(RMSNorm(x))，MLP 用 ReLU
     logits = RMSNorm(x) · 字嵌入ᵀ（输入输出共用一张表）                                        */
function NNFactory() {
  'use strict';

  function rng(seed) {
    let s = (seed >>> 0) || 1;
    const next = () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.normal = () => { let u = 0; while (!u) u = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next()); };
    next.int = n => Math.floor(next() * n);
    return next;
  }

  /* ---- 三个矩阵乘法内核，全部是「累加到输出」 ---- */
  // C[n×m] += A[n×k] · B[k×m]
  function mm(A, B, C, n, k, m) {
    for (let i = 0; i < n; i++) {
      const co = i * m, ao = i * k;
      let p = 0;
      for (; p + 3 < k; p += 4) {
        const a = A[ao + p], b = A[ao + p + 1], c = A[ao + p + 2], d = A[ao + p + 3];
        if (a === 0 && b === 0 && c === 0 && d === 0) continue;
        const b0 = p * m, b1 = b0 + m, b2 = b1 + m, b3 = b2 + m;
        for (let j = 0; j < m; j++) C[co + j] += a * B[b0 + j] + b * B[b1 + j] + c * B[b2 + j] + d * B[b3 + j];
      }
      for (; p < k; p++) { const a = A[ao + p], b0 = p * m; if (a !== 0) for (let j = 0; j < m; j++) C[co + j] += a * B[b0 + j]; }
    }
  }
  // C[n×k] += A[n×m] · B[k×m]ᵀ
  function mmT(A, B, C, n, m, k) {
    for (let i = 0; i < n; i++) for (let p = 0; p < k; p++) {
      const ao = i * m, bo = p * m; let s = 0, j = 0;
      for (; j + 3 < m; j += 4) s += A[ao + j] * B[bo + j] + A[ao + j + 1] * B[bo + j + 1] + A[ao + j + 2] * B[bo + j + 2] + A[ao + j + 3] * B[bo + j + 3];
      for (; j < m; j++) s += A[ao + j] * B[bo + j];
      C[i * k + p] += s;
    }
  }
  // G[k×m] += A[n×k]ᵀ · D[n×m]
  function mTm(A, D, G, n, k, m) {
    let i = 0;
    for (; i + 3 < n; i += 4) {
      const a0 = i * k, a1 = a0 + k, a2 = a1 + k, a3 = a2 + k, d0 = i * m, d1 = d0 + m, d2 = d1 + m, d3 = d2 + m;
      for (let p = 0; p < k; p++) {
        const a = A[a0 + p], b = A[a1 + p], c = A[a2 + p], d = A[a3 + p];
        if (a === 0 && b === 0 && c === 0 && d === 0) continue;
        const go = p * m;
        for (let j = 0; j < m; j++) G[go + j] += a * D[d0 + j] + b * D[d1 + j] + c * D[d2 + j] + d * D[d3 + j];
      }
    }
    for (; i < n; i++) for (let p = 0; p < k; p++) {
      const a = A[i * k + p]; if (a === 0) continue;
      const go = p * m, dO = i * m;
      for (let j = 0; j < m; j++) G[go + j] += a * D[dO + j];
    }
  }

  const EPS = 1e-6;
  function rmsnorm(x, g, y, r, n, d) {
    for (let i = 0; i < n; i++) {
      let s = 0; const o = i * d;
      for (let j = 0; j < d; j++) s += x[o + j] * x[o + j];
      const q = r[i] = Math.sqrt(s / d + EPS);
      for (let j = 0; j < d; j++) y[o + j] = x[o + j] / q * g[j];
    }
  }
  // 输入 dy，累加到 dx 和 dg
  function rmsnormBack(x, g, r, dy, dx, dg, n, d) {
    for (let i = 0; i < n; i++) {
      const o = i * d, q = r[i]; let s = 0;
      for (let j = 0; j < d; j++) { s += dy[o + j] * g[j] * x[o + j]; dg[j] += dy[o + j] * x[o + j] / q; }
      s /= d * q * q * q;
      for (let j = 0; j < d; j++) dx[o + j] += dy[o + j] * g[j] / q - x[o + j] * s;
    }
  }

  function softmaxInto(z, o, n, out, temp) {
    let mx = -Infinity;
    for (let j = 0; j < n; j++) if (z[o + j] > mx) mx = z[o + j];
    let s = 0;
    for (let j = 0; j < n; j++) s += out[o + j] = Math.exp((z[o + j] - mx) / (temp || 1));
    for (let j = 0; j < n; j++) out[o + j] /= s;
  }

  class GPT {
    constructor(cfg, seed = 1, F = Float32Array) {
      this.F = F;
      const c = this.cfg = Object.assign({ V: 100, T: 25, d: 64, L: 2, H: 4, m: 4 }, cfg);
      const { V, T, d, L, m } = c;
      const spec = [['E', V, d], ['P', T, d]];
      for (let l = 0; l < L; l++) spec.push(['a' + l, 1, d], ['Q' + l, d, d], ['K' + l, d, d], ['V' + l, d, d], ['O' + l, d, d], ['b' + l, 1, d], ['U' + l, d, m * d], ['D' + l, m * d, d]);
      spec.push(['n', 1, d]);
      let off = 0; this.layout = {};
      for (const [k, r, q] of spec) { this.layout[k] = { off, rows: r, cols: q, size: r * q }; off += r * q; }
      this.size = off;
      this.w = new F(off); this.g = new F(off); this.m1 = new F(off); this.m2 = new F(off); this.t = 0;
      this.p = {}; this.dp = {};
      for (const k in this.layout) { const s = this.layout[k]; this.p[k] = this.w.subarray(s.off, s.off + s.size); this.dp[k] = this.g.subarray(s.off, s.off + s.size); }
      const R = rng(seed);
      for (const k in this.layout) {
        const a = this.p[k];
        if (/^[ab]\d|^n$/.test(k)) a.fill(1);
        else { const std = /^[OD]\d/.test(k) ? 0.02 / Math.sqrt(2 * L) : 0.02; for (let i = 0; i < a.length; i++) a[i] = R.normal() * std; }
      }
      this._alloc();
    }

    _alloc() {
      const { V, T, d, L, H, m } = this.cfg, F = this.F, z = n => new F(n);
      this.c = { x: z(T * d), nx: z(T * d), rn: z(T), logits: z(T * V), probs: z(T * V), dn: z(T * d), dx: z(T * d), tmp: z(T * d), tmp2: z(T * d), dh: z(T * m * d), dq: z(T * d), dk: z(T * d), dv: z(T * d), dlog: z(T * V) };
      this.lc = Array.from({ length: L }, () => ({ x0: z(T * d), n1: z(T * d), r1: z(T), q: z(T * d), k: z(T * d), v: z(T * d), a: z(H * T * T), s: z(H * T * T), o: z(T * d), x1: z(T * d), n2: z(T * d), r2: z(T), h: z(T * m * d) }));
    }

    /* 前向。ids 长度 n ≤ T。结果留在 this.c / this.lc 里供反向和可视化使用。 */
    forward(ids) {
      const { V, T, d, L, H, m } = this.cfg, n = ids.length, p = this.p, c = this.c, hd = d / H, sc = 1 / Math.sqrt(hd);
      const x = c.x;
      for (let i = 0; i < n; i++) { const e = ids[i] * d, o = i * d; for (let j = 0; j < d; j++) x[o + j] = p.E[e + j] + p.P[o + j]; }
      for (let l = 0; l < L; l++) {
        const q = this.lc[l], N = n * d;
        for (let i = 0; i < N; i++) q.x0[i] = x[i];
        rmsnorm(x, p['a' + l], q.n1, q.r1, n, d);
        q.q.fill(0, 0, N); q.k.fill(0, 0, N); q.v.fill(0, 0, N); q.o.fill(0, 0, N);
        mm(q.n1, p['Q' + l], q.q, n, d, d); mm(q.n1, p['K' + l], q.k, n, d, d); mm(q.n1, p['V' + l], q.v, n, d, d);
        for (let h = 0; h < H; h++) for (let i = 0; i < n; i++) {
          const ao = h * T * T + i * T, qo = i * d + h * hd; let mx = -Infinity;
          for (let j = 0; j <= i; j++) { const ko = j * d + h * hd; let s = 0; for (let e = 0; e < hd; e++) s += q.q[qo + e] * q.k[ko + e]; s *= sc; q.s[ao + j] = s; if (s > mx) mx = s; }
          let sum = 0; for (let j = 0; j <= i; j++) sum += q.a[ao + j] = Math.exp(q.s[ao + j] - mx);
          for (let j = 0; j <= i; j++) { const a = q.a[ao + j] /= sum, vo = j * d + h * hd; for (let e = 0; e < hd; e++) q.o[qo + e] += a * q.v[vo + e]; }
          for (let j = i + 1; j < n; j++) q.a[ao + j] = 0;
        }
        mm(q.o, p['O' + l], x, n, d, d);                       // 残差：直接加回 x
        for (let i = 0; i < N; i++) q.x1[i] = x[i];
        rmsnorm(x, p['b' + l], q.n2, q.r2, n, d);
        q.h.fill(0, 0, n * m * d);
        mm(q.n2, p['U' + l], q.h, n, d, m * d);
        for (let i = 0; i < n * m * d; i++) if (q.h[i] < 0) q.h[i] = 0;
        mm(q.h, p['D' + l], x, n, m * d, d);
      }
      rmsnorm(x, p.n, c.nx, c.rn, n, d);
      c.logits.fill(0, 0, n * V);
      mmT(c.nx, p.E, c.logits, n, d, V);
      return c.logits;
    }

    /* 平均交叉熵。losses 可选，用来收每个位置各自的损失 */
    loss(ids, targets, losses) {
      const { V } = this.cfg, n = ids.length, c = this.c;
      this.forward(ids);
      let L = 0;
      for (let i = 0; i < n; i++) { softmaxInto(c.logits, i * V, V, c.probs); const e = -Math.log(c.probs[i * V + targets[i]] + 1e-30); if (losses) losses.push(e); L += e; }
      return L / n;
    }

    /* 前向 + 反向，梯度累加到 this.g，乘上 scale。
       wt：每个位置的损失权重（问题部分给 0，就是损失遮罩；强化学习里放优势，正的往上推、负的往下压）。不给就是人人 1/n。
       soft：n×V 的软目标（蒸馏时放老师的概率），给了就不看 targets */
    backward(ids, targets, scale, wt, soft) {
      const { V, T, d, L, H, m } = this.cfg, n = ids.length, p = this.p, g = this.dp, c = this.c, hd = d / H, sc = 1 / Math.sqrt(hd), N = n * d;
      const loss = this.loss(ids, targets);
      const dl = c.dlog;
      for (let i = 0; i < n; i++) {                                               // ∂L/∂logits = p − y
        const k = wt ? scale * wt[i] : scale / n, o = i * V;
        if (soft) for (let j = 0; j < V; j++) dl[o + j] = (c.probs[o + j] - soft[o + j]) * k;
        else { for (let j = 0; j < V; j++) dl[o + j] = c.probs[o + j] * k; dl[o + targets[i]] -= k; }
      }
      c.dn.fill(0, 0, N); c.dx.fill(0, 0, N);
      mm(dl, p.E, c.dn, n, V, d);
      mTm(dl, c.nx, g.E, n, V, d);
      rmsnormBack(c.x, p.n, c.rn, c.dn, c.dx, g.n, n, d);
      const dx = c.dx;
      for (let l = L - 1; l >= 0; l--) {
        const q = this.lc[l], M = n * m * d;
        // MLP
        mTm(q.h, dx, g['D' + l], n, m * d, d);
        c.dh.fill(0, 0, M); mmT(dx, p['D' + l], c.dh, n, d, m * d);
        for (let i = 0; i < M; i++) if (q.h[i] <= 0) c.dh[i] = 0;
        mTm(q.n2, c.dh, g['U' + l], n, d, m * d);
        c.tmp.fill(0, 0, N); mmT(c.dh, p['U' + l], c.tmp, n, m * d, d);
        rmsnormBack(q.x1, p['b' + l], q.r2, c.tmp, dx, g['b' + l], n, d);
        // 注意力
        mTm(q.o, dx, g['O' + l], n, d, d);
        c.tmp.fill(0, 0, N); mmT(dx, p['O' + l], c.tmp, n, d, d);
        c.dq.fill(0, 0, N); c.dk.fill(0, 0, N); c.dv.fill(0, 0, N);
        const da = new Float64Array(T);
        for (let h = 0; h < H; h++) for (let i = 0; i < n; i++) {
          const ao = h * T * T + i * T, qo = i * d + h * hd; let mean = 0;
          for (let j = 0; j <= i; j++) {
            const vo = j * d + h * hd, a = q.a[ao + j]; let s = 0;
            for (let e = 0; e < hd; e++) { const u = c.tmp[qo + e]; s += u * q.v[vo + e]; c.dv[vo + e] += a * u; }
            da[j] = s; mean += a * s;
          }
          for (let j = 0; j <= i; j++) {
            const ds = q.a[ao + j] * (da[j] - mean) * sc, ko = j * d + h * hd;
            for (let e = 0; e < hd; e++) { c.dq[qo + e] += ds * q.k[ko + e]; c.dk[ko + e] += ds * q.q[qo + e]; }
          }
        }
        mTm(q.n1, c.dq, g['Q' + l], n, d, d); mTm(q.n1, c.dk, g['K' + l], n, d, d); mTm(q.n1, c.dv, g['V' + l], n, d, d);
        c.tmp2.fill(0, 0, N);
        mmT(c.dq, p['Q' + l], c.tmp2, n, d, d); mmT(c.dk, p['K' + l], c.tmp2, n, d, d); mmT(c.dv, p['V' + l], c.tmp2, n, d, d);
        rmsnormBack(q.x0, p['a' + l], q.r1, c.tmp2, dx, g['a' + l], n, d);
      }
      for (let i = 0; i < n; i++) { const e = ids[i] * d, o = i * d; for (let j = 0; j < d; j++) { g.E[e + j] += dx[o + j]; g.P[o + j] += dx[o + j]; } }
      return loss;
    }

    /* 一步训练：清零 → 前向/反向 → 梯度裁剪 → AdamW */
    step(batch, lr, opt) {
      this.g.fill(0);
      let L = 0;
      for (const [x, y] of batch) L += this.backward(x, y, 1 / batch.length);
      this.update(lr, opt);
      return L / batch.length;
    }

    /* 用攒好的梯度走一步：裁剪 → AdamW */
    update(lr, { wd = 0.01, clip = 1, b1 = 0.9, b2 = 0.99 } = {}) {
      let s = 0; for (let i = 0; i < this.size; i++) s += this.g[i] * this.g[i];
      const norm = Math.sqrt(s), k = norm > clip ? clip / norm : 1;
      this.t++;
      const c1 = 1 - Math.pow(b1, this.t), c2 = 1 - Math.pow(b2, this.t), { w, g, m1, m2 } = this;
      for (let i = 0; i < this.size; i++) {
        const q = g[i] * k;
        m1[i] = b1 * m1[i] + (1 - b1) * q;
        m2[i] = b2 * m2[i] + (1 - b2) * q * q;
        w[i] -= lr * ((m1[i] / c1) / (Math.sqrt(m2[i] / c2) + 1e-8) + wd * w[i]);
      }
      return this.gradNorm = norm;
    }

    /* 带 KV 缓存的写作器：每个字只算新来的那一行，结果和 forward 完全一样，但快得多。
       返回 (开头, 随机数, 温度, 最多几个) → { out: 写出的词元, lp: 每个词元当时的 ln 概率（温度 1 下） } */
    writer() {
      const { V, T, d, L, H, m } = this.cfg, hd = d / H, sc = 1 / Math.sqrt(hd), z = n => new Float32Array(n), K = Array.from({ length: L }, () => z(T * d)), W = Array.from({ length: L }, () => z(T * d)), x = z(d), y = z(d), q = z(d), k = z(d), v = z(d), o = z(d), h = z(m * d), lg = z(V), pr = z(V), pt = z(V), at = z(T);
      const norm = (a, g) => { let s = 0; for (let j = 0; j < d; j++) s += a[j] * a[j]; const r = Math.sqrt(s / d + 1e-6); for (let j = 0; j < d; j++) y[j] = a[j] / r * g[j]; };
      const push = (id, i) => {
        const p = this.p; for (let j = 0; j < d; j++) x[j] = p.E[id * d + j] + p.P[i * d + j];
        for (let l = 0; l < L; l++) {
          norm(x, p['a' + l]); for (const a of [q, k, v, o]) a.fill(0); mm(y, p['Q' + l], q, 1, d, d); mm(y, p['K' + l], k, 1, d, d); mm(y, p['V' + l], v, 1, d, d); K[l].set(k, i * d); W[l].set(v, i * d);
          for (let e = 0; e < H; e++) {
            const O = e * hd; let mx = -Infinity, sm = 0;
            for (let j = 0; j <= i; j++) { let s = 0; for (let a = 0; a < hd; a++) s += q[O + a] * K[l][j * d + O + a]; at[j] = s * sc; if (at[j] > mx) mx = at[j]; }
            for (let j = 0; j <= i; j++) sm += at[j] = Math.exp(at[j] - mx);
            for (let j = 0; j <= i; j++) { const a = at[j] / sm; for (let b = 0; b < hd; b++) o[O + b] += a * W[l][j * d + O + b]; }
          }
          mm(o, p['O' + l], x, 1, d, d); norm(x, p['b' + l]); h.fill(0); mm(y, p['U' + l], h, 1, d, m * d); for (let j = 0; j < h.length; j++) if (h[j] < 0) h[j] = 0; mm(h, p['D' + l], x, 1, m * d, d);
        }
        norm(x, p.n);
      };
      return (start, rand = Math.random, temp = 1, max = T) => {
        start.forEach(push); const out = [], lp = [];
        for (let i = start.length; ; i++) {
          lg.fill(0); mmT(y, this.p.E, lg, 1, d, V); softmaxInto(lg, 0, V, pr, 1); let t = 0;
          if (temp <= 0) t = argmax(pr); else { if (temp !== 1) softmaxInto(lg, 0, V, pt, temp); const u = temp === 1 ? pr : pt; let r = rand(); t = V - 1; for (let j = 0; j < V; j++) if ((r -= u[j]) <= 0) { t = j; break; } }
          out.push(t); lp.push(Math.log(pr[t] + 1e-30)); if (t === 0 || out.length >= max || i >= T) return { out, lp }; push(t, i);
        }
      };
    }

    /* 最后一个位置的概率分布 */
    next(ids, temp = 1) {
      const { V } = this.cfg, z = this.forward(ids), o = (ids.length - 1) * V, out = new Float32Array(V), last = z.subarray(o, o + V);
      softmaxInto(last, 0, V, out, temp);
      return out;
    }

    generate(start, n, { temp = 1, topk = 0, topp = 1, rand = Math.random, stop = -1 } = {}) {
      const ids = [...start];
      while (ids.length < n) {
        const p = temp <= 0 ? this.next(ids) : this.next(ids, temp);
        const i = temp <= 0 ? argmax(p) : sample(p, rand, topk, topp);
        ids.push(i); if (i === stop) break;
      }
      return ids;
    }
  }

  function argmax(p) { let b = 0; for (let i = 1; i < p.length; i++) if (p[i] > p[b]) b = i; return b; }
  function sample(p, rand, topk = 0, topp = 1) {
    let idx = Array.from(p, (v, i) => i);
    if (topk || topp < 1) {
      idx.sort((a, b) => p[b] - p[a]);
      if (topk) idx = idx.slice(0, topk);
      if (topp < 1) { let s = 0, k = 0; while (k < idx.length && s < topp) s += p[idx[k++]]; idx = idx.slice(0, k); }
    }
    let s = 0; for (const i of idx) s += p[i];
    let r = rand() * s; for (const i of idx) { r -= p[i]; if (r <= 0) return i; }
    return idx[idx.length - 1];
  }

  /* 小型全连接网络：第 4、11 章用。sizes=[2,16,16,1]，act: 'relu' | 'tanh' | 'none' */
  class MLP {
    constructor(sizes, act = 'relu', seed = 1) {
      this.sizes = sizes; this.act = act; const R = rng(seed);
      this.W = []; this.B = []; this.t = 0;
      for (let l = 0; l < sizes.length - 1; l++) {
        const [a, b] = [sizes[l], sizes[l + 1]], s = Math.sqrt((act === 'relu' ? 2 : 1) / a);
        this.W.push(Float64Array.from({ length: a * b }, () => R.normal() * s)); this.B.push(new Float64Array(b));
      }
      const z = a => a.map(v => new Float64Array(v.length));
      this.gW = z(this.W); this.gB = z(this.B); this.mW = z(this.W); this.mB = z(this.B); this.vW = z(this.W); this.vB = z(this.B);
      this.A = sizes.map(n => new Float64Array(n)); this.D = sizes.map(n => new Float64Array(n));
    }
    f(z) { return this.act === 'relu' ? (z > 0 ? z : 0) : this.act === 'tanh' ? Math.tanh(z) : z; }
    df(a) { return this.act === 'relu' ? (a > 0 ? 1 : 0) : this.act === 'tanh' ? 1 - a * a : 1; }
    forward(x) {
      const { A, W, B, sizes } = this; for (let i = 0; i < x.length; i++) A[0][i] = x[i];
      for (let l = 0; l < W.length; l++) { const n = sizes[l], m = sizes[l + 1], last = l === W.length - 1;
        for (let j = 0; j < m; j++) { let z = B[l][j]; for (let i = 0; i < n; i++) z += A[l][i] * W[l][i * m + j]; A[l + 1][j] = last ? z : this.f(z); } }
      return A[W.length];
    }
    /* 二分类：输出过 sigmoid，交叉熵损失。一次全批量 Adam */
    step(X, Y, lr) {
      const { A, D, W, B, gW, gB, sizes } = this, K = W.length; let loss = 0;
      gW.forEach(g => g.fill(0)); gB.forEach(g => g.fill(0));
      for (let s = 0; s < X.length; s++) {
        const p = 1 / (1 + Math.exp(-this.forward(X[s])[0])); loss += -(Y[s] ? Math.log(p + 1e-12) : Math.log(1 - p + 1e-12));
        D[K][0] = (p - Y[s]) / X.length;
        for (let l = K - 1; l >= 0; l--) { const n = sizes[l], m = sizes[l + 1];
          for (let j = 0; j < m; j++) gB[l][j] += D[l + 1][j];
          for (let i = 0; i < n; i++) { let u = 0; for (let j = 0; j < m; j++) { gW[l][i * m + j] += A[l][i] * D[l + 1][j]; u += W[l][i * m + j] * D[l + 1][j]; } D[l][i] = l ? u * this.df(A[l][i]) : u; } }
      }
      this.t++; const c1 = 1 - 0.9 ** this.t, c2 = 1 - 0.99 ** this.t;
      const up = (w, g, m, v) => { for (let i = 0; i < w.length; i++) { m[i] = .9 * m[i] + .1 * g[i]; v[i] = .99 * v[i] + .01 * g[i] * g[i]; w[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); } };
      W.forEach((w, l) => { up(w, gW[l], this.mW[l], this.vW[l]); up(B[l], gB[l], this.mB[l], this.vB[l]); });
      return loss / X.length;
    }
  }

  return { rng, GPT, MLP, sample, argmax, softmaxInto, mm, mmT, mTm };
}
(function (r) { r.NNFactory = NNFactory; r.NN = NNFactory(); })(typeof globalThis !== 'undefined' ? globalThis : self);
