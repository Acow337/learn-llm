/* 正式训练：在 211 首诗上训练 174,272 个参数的小 GPT，沿途存档，写出 data/run.js 和 data/weights.js。
   网站首页的损失曲线、每一步的样张、注意力图、近邻星图，全部来自这一次运行。
   运行： node tools/train.mjs [步数=3000] [线程=4]   （4 个线程约 4 分半） */
import fs from 'node:fs'; import vm from 'node:vm'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const root = new URL('../', import.meta.url);
for (const f of ['js/nn.js', 'js/poems.js']) vm.runInThisContext(fs.readFileSync(new URL(f, root), 'utf8'));
const P = POEMS, CFG = { V: P.chars.length, T: 25, d: 64, L: 2, H: 4 }, SEED = 42;
const pair = p => { const s = P.encode(P.END + p.text + P.END); return [s.slice(0, 25), s.slice(1)]; };
const TRAIN = P.train.map(pair), HELD = P.held.map(pair);

if (!isMainThread) {
  const m = new NN.GPT(CFG, SEED), W = new Float32Array(workerData.w), G = new Float32Array(workerData.g);
  parentPort.on('message', t => {
    m.w.set(W);
    if (t.op === 'grad') { m.g.fill(0); let L = 0; for (const i of t.idx) L += m.backward(...TRAIN[i], 1 / t.B); G.set(m.g); parentPort.postMessage(L); }
    if (t.op === 'loss') { const set = t.set === 'val' ? HELD : TRAIN; parentPort.postMessage(t.idx.map(i => { const a = []; m.loss(...set[i], a); return a; })); }
    if (t.op === 'gen') parentPort.postMessage(t.seeds.map(s => P.decode(m.generate([0], 26, { temp: t.temp, rand: NN.rng(s), stop: 0 }).slice(1)).replace(P.END, '')));
  });
} else {
  const STEPS = +(process.argv[2] || 3000), NW = +(process.argv[3] || 4), B = 16, LR = 3e-3, WARM = 60;
  const m = new NN.GPT(CFG, SEED), sw = new SharedArrayBuffer(m.size * 4), W = new Float32Array(sw);
  const ws = Array.from({ length: NW }, () => { const g = new SharedArrayBuffer(m.size * 4); return { G: new Float32Array(g), w: new Worker(new URL(import.meta.url), { workerData: { w: sw, g } }) }; });
  const ask = msgs => Promise.all(msgs.map((x, i) => new Promise(ok => { ws[i].w.once('message', ok); ws[i].w.postMessage(x); })));
  const split = a => ws.map((_, i) => a.filter((_, j) => j % NW === i));
  const lr = t => t < WARM ? LR * (t + 1) / WARM : 1e-4 + (LR - 1e-4) * 0.5 * (1 + Math.cos(Math.PI * (t - WARM) / (STEPS - WARM)));
  const marks = new Set([0, 1, 2, 3, 4, 6, 8]); for (let x = 10; x < STEPS; x *= 1.11) marks.add(Math.round(x)); marks.add(STEPS);

  // 考核用的统计
  const bi = new Set(), freq = {}; for (const p of P.train) for (const l of p.text.split(/[，。]/).filter(Boolean)) for (let i = 0; i < l.length; i++) { freq[l[i]] = (freq[l[i]] || 0) + 1; if (i) bi.add(l[i - 1] + l[i]); }
  const trainLines = new Set(P.train.flatMap(p => p.text.split(/[，。]/).filter(Boolean)));
  const common = new Set(Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 100).map(x => x[0]));
  const score = ss => {
    let slot = 0, nslot = 0, com = 0, nc = 0, b2 = 0, nb = 0, ln = 0, nl = 0;
    for (const s of ss) {
      const c = [...s]; for (let i = 0; i < 24; i++) { nslot++; const isP = c[i] === '，' || c[i] === '。', want = i % 6 === 5; if (c[i] !== undefined && isP === want && (!want || c[i] === (i % 12 === 5 ? '，' : '。'))) slot += 1; }
      for (const x of c) if (!'，。'.includes(x)) { nc++; if (common.has(x)) com++; }
      for (let i = 1; i < c.length; i++) if (!'，。'.includes(c[i]) && !'，。'.includes(c[i - 1])) { nb++; if (bi.has(c[i - 1] + c[i])) b2++; }
      for (const l of s.split(/[，。]/).filter(Boolean)) { nl++; if (trainLines.has(l)) ln++; }
    }
    // 断句：只看标点该在的 4 个位置
    let pu = 0; for (const s of ss) { const c = [...s]; for (const i of [5, 11, 17, 23]) if (c[i] === (i % 12 === 5 ? '，' : '。')) pu++; }
    return { punct: pu / ss.length / 4, common: com / nc, pair: b2 / Math.max(1, nb), line: ln / nl };
  };

  const probe = P.train.findIndex(p => p.title === '登鹳雀楼'), log = [], R = NN.rng(1), T0 = Date.now();
  const trainIdx = TRAIN.map((_, i) => i), heldIdx = HELD.map((_, i) => i), subset = trainIdx.filter(i => i % 4 === 0);
  const avg = a => a.flat().reduce((s, x) => s + x, 0) / a.flat().length;
  for (let t = 0; t <= STEPS; t++) {
    W.set(m.w);
    if (marks.has(t)) {
      const tr = (await ask(split(subset).map(idx => ({ op: 'loss', idx })))).flat(), va = (await ask(split(heldIdx).map(idx => ({ op: 'loss', set: 'val', idx })))).flat();
      const pr = (await ask([{ op: 'loss', idx: [probe] }]))[0][0];
      const g = (await ask(split(Array.from({ length: 40 }, (_, i) => 100 + i)).map(seeds => ({ op: 'gen', seeds, temp: 1 })))).flat();
      const sh = (await ask(split([11, 12, 13, 14]).map(seeds => ({ op: 'gen', seeds, temp: 0.8 })))).flat();
      const sc = score(g);
      log.push({ t, train: avg(tr), val: avg(va), pos: Array.from({ length: 25 }, (_, i) => tr.reduce((s, a) => s + a[i], 0) / tr.length), probe: pr.map(l => Math.exp(-l)), s: sh, ...sc });
      console.log(String(t).padStart(5), log.at(-1).train.toFixed(3), log.at(-1).val.toFixed(3), Object.values(sc).map(x => x.toFixed(2)).join(' '), sh[0], ((Date.now() - T0) / 1000).toFixed(0) + 's');
    }
    if (t === STEPS) break;
    const idx = Array.from({ length: B }, () => R.int(TRAIN.length));
    await ask(split(idx).map(idx => ({ op: 'grad', idx, B })));
    m.g.fill(0); for (const { G } of ws) for (let i = 0; i < m.size; i++) m.g[i] += G[i];
    let s = 0; for (let i = 0; i < m.size; i++) s += m.g[i] ** 2; const norm = Math.sqrt(s), k = norm > 1 ? 1 / norm : 1;
    m.t++; const c1 = 1 - 0.9 ** m.t, c2 = 1 - 0.99 ** m.t, a = lr(t);
    for (let i = 0; i < m.size; i++) { const q = m.g[i] * k; m.m1[i] = .9 * m.m1[i] + .1 * q; m.m2[i] = .99 * m.m2[i] + .01 * q * q; m.w[i] -= a * (m.m1[i] / c1 / (Math.sqrt(m.m2[i] / c2) + 1e-8) + .01 * m.w[i]); }
  }
  ws.forEach(x => x.w.terminate());

  const r = (x, k = 3) => +x.toFixed(k);
  const run = { made: 'node tools/train.mjs ' + STEPS, cfg: CFG, params: m.size, batch: B, lr: LR, warm: WARM, steps: STEPS, lnV: Math.log(CFG.V),
    t: log.map(x => x.t), train: log.map(x => r(x.train)), val: log.map(x => r(x.val)), punct: log.map(x => r(x.punct)), common: log.map(x => r(x.common)), pair: log.map(x => r(x.pair)), line: log.map(x => r(x.line)),
    probe: log.map(x => x.probe.map(v => r(v))), pos: log.map(x => x.pos.map(v => r(v, 2))), s: log.map(x => x.s) };
  fs.writeFileSync(new URL('data/run.js', root), '/* 由 tools/train.mjs 生成，勿手改 */\nglobalThis.RUN = ' + JSON.stringify(run) + ';\n');
  // 权重存成 16 位浮点
  const f = new Float32Array(1), u = new Uint32Array(f.buffer), h = new Uint16Array(m.size);
  for (let i = 0; i < m.size; i++) { f[0] = m.w[i]; const b = u[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112, q = b & 0x7fffff; h[i] = e <= 0 ? (e < -10 ? s : s | ((q | 0x800000) >> (1 - e) + 13)) : e > 30 ? s | 0x7bff : s | e << 10 | q >> 13; }
  fs.writeFileSync(new URL('data/weights.js', root), '/* 由 tools/train.mjs 生成：174,272 个参数，16 位浮点，base64 */\nglobalThis.WEIGHTS = ' + JSON.stringify({ cfg: CFG, b64: Buffer.from(h.buffer).toString('base64') }) + ';\n');
  console.log('done', fs.statSync(new URL('data/run.js', root)).size, fs.statSync(new URL('data/weights.js', root)).size);
}
