/* 预训练的五个小试验，都用写诗的小模型真练。写出 data/pre.js。
     ablate  每次只拆掉一样零件，其余不变，各用三个随机种子（第 17 章）
     long    原样和拆掉注意力，多练到 1800 步，看短试验会不会骗人（第 17 章）
     width   四种宽度各扫八个学习率，普通做法对 μP（第 17 章）
     spike   混进三批坏数据：不裁剪、裁剪、倒回去跳过（第 19 章）
     order   同样 20 首诗、同样的遍数，放在前段、全程、后段，看最后记得多牢（第 20 章）
     soup    同一个起点分出四条航线，把终点的权重取平均（第 20 章）
   运行： node tools/pre.mjs [ablate,long,width,spike,order,soup]   4 个线程，全部约 30 分钟；只跑几项时，其余沿用旧结果 */
import fs from 'node:fs'; import vm from 'node:vm'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const root = new URL('../', import.meta.url), run = f => vm.runInThisContext(fs.readFileSync(new URL(f, root), 'utf8')); ['js/nn.js', 'js/poems.js'].forEach(run);
const P = POEMS, V = P.chars.length, CFG = { V, T: 25, d: 64, L: 2, H: 4 }, NW = 4, pair = p => { const s = P.encode(P.END + p.text + P.END); return [s.slice(0, 25), s.slice(1)]; }, TR = P.train.map(pair), HE = P.held.map(pair), r3 = x => +x.toFixed(3);
const cosine = (t, S, top, warm) => top * Math.min(1, (t + 1) / warm) * (.03 + .97 * .5 * (1 + Math.cos(Math.PI * t / S)));

/* ---- 整条训练放进一个线程跑：拆零件、换宽度 ---- */
const PARTS = { full: {}, pos: { off: /^P$/ }, att: { off: /^O\d/ }, mlp: { off: /^D\d/ }, one: { L: 1 }, head: { H: 1 }, half: { d: 32 }, wide: { d: 96 } };
const whole = {
  ablate({ k, seed, S }) {
    const c = PARTS[k], m = new NN.GPT({ ...CFG, d: c.d || 64, L: c.L || 2, H: c.H || 4 }, seed), R = NN.rng(seed * 31), dead = Object.keys(m.layout).filter(q => c.off && c.off.test(q)).map(q => m.layout[q]), log = [];
    for (const l of dead) m.w.fill(0, l.off, l.off + l.size);
    for (let t = 0; t <= S; t++) {
      if (t % (S / 6) === 0) log.push([t, ...[TR.filter((_, i) => i % 4 === 0), HE].map(D => r3(D.reduce((a, s) => a + m.loss(...s), 0) / D.length))]); if (t === S) break;
      m.g.fill(0); for (let b = 0; b < 8; b++) m.backward(...TR[R.int(TR.length)], 1 / 8); for (const l of dead) m.g.fill(0, l.off, l.off + l.size); m.update(cosine(t, S, 3e-3, 30), { wd: 0 });
    }
    return { size: m.size - dead.reduce((a, l) => a + l.size, 0), log };
  },
  /* μP：宽度变成 r 倍时，隐藏层的初始权重 ÷√r、学习率 ÷r；注意力的分数再 ÷√r；输出再 ÷r。
     注意力那一条合进 Q 里，输出那一条合进最后的归一化增益 n 里：Adam 的步长和梯度大小无关，这样写完全等价 */
  width({ d, lr, mup, S }) {
    const m = new NN.GPT({ ...CFG, d }, 42), r = d / 16, R = NN.rng(7), mult = {}; let tail = 0;
    for (const k in m.layout) { let init = 1; mult[k] = 1; if (mup) { if (/^[KVOUD]\d/.test(k)) { init = r ** -.5; mult[k] = 1 / r; } if (/^Q\d/.test(k)) { init = 1 / r; mult[k] = r ** -1.5; } if (k === 'n') init = mult[k] = 1 / r; } if (init !== 1) for (let i = 0, a = m.p[k]; i < a.length; i++) a[i] *= init; }
    for (let t = 0; t < S; t++) {
      m.g.fill(0); let L = 0; for (let b = 0; b < 8; b++) L += m.backward(...TR[R.int(TR.length)], 1 / 8) / 8; if (!isFinite(L)) return null; if (t >= S - 20) tail += L / 20;
      const e = lr * Math.min(1, (t + 1) / 15), was = m.w.slice(); m.update(1, { wd: 0 }); for (const k in m.layout) { const { off, size } = m.layout[k], u = e * mult[k]; for (let i = off; i < off + size; i++) m.w[i] = was[i] + (m.w[i] - was[i]) * u; }
    }
    return r3(tail);
  }
};

if (!isMainThread) {
  const m = new NN.GPT(CFG, 1), W = new Float32Array(workerData.w), G = new Float32Array(workerData.g);
  parentPort.on('message', t => {
    if (t.op in whole) return parentPort.postMessage(whole[t.op](t));
    m.w.set(W); if (t.op === 'loss') return parentPort.postMessage(t.S.map(s => m.loss(...s)));
    m.g.fill(0); let L = 0; for (const s of t.S) L += m.backward(...s, 1 / t.B); G.set(m.g); parentPort.postMessage(L);
  });
} else {
  const T0 = Date.now(), file = new URL('data/pre.js', root), m = new NN.GPT(CFG, 42), sw = new SharedArrayBuffer(m.size * 4), W = new Float32Array(sw), ws = Array.from({ length: NW }, () => { const g = new SharedArrayBuffer(m.size * 4); return { G: new Float32Array(g), w: new Worker(new URL(import.meta.url), { workerData: { w: sw, g } }) }; });
  let OUT = {}; if (fs.existsSync(file)) { run('data/pre.js'); OUT = globalThis.PRE; }
  const todo = new Set((process.argv[2] || 'ablate,long,width,spike,order,soup').split(',')), say = (...a) => console.log(...a, ((Date.now() - T0) / 1000).toFixed(0) + 's'), write = () => fs.writeFileSync(file, `/* 由 tools/pre.mjs 生成：预训练小试验的记录 */\nglobalThis.PRE=${JSON.stringify(OUT)};\n`);
  const send = (i, x) => new Promise(ok => { ws[i].w.once('message', ok); ws[i].w.postMessage(x); }), cut = a => ws.map((_, i) => a.filter((_, j) => j % NW === i));
  const jobs = async list => { const q = list.map((x, i) => [i, x]), out = []; await Promise.all(ws.map(async (_, i) => { for (let j; j = q.shift();) out[j[0]] = await send(i, j[1]); })); return out; };
  const step = async (S, lr, clip = 1) => { W.set(m.w); const r = await Promise.all(cut(S).map((s, i) => send(i, { op: 'grad', S: s, B: S.length }))); m.g.fill(0); for (const x of ws) for (let i = 0; i < m.size; i++) m.g[i] += x.G[i]; return [r.reduce((a, b) => a + b, 0) / S.length, m.update(lr, { wd: 0, clip })]; };
  const loss = async (S, w = m.w) => { W.set(w); const r = (await Promise.all(cut(S).map((s, i) => send(i, { op: 'loss', S: s })))).flat(); return r3(r.reduce((a, b) => a + b, 0) / r.length); };
  const snap = () => [m.w.slice(), m.m1.slice(), m.m2.slice(), m.t], back = s => { m.w.set(s[0]); m.m1.set(s[1]); m.m2.set(s[2]); m.t = s[3]; }, fresh = () => { m.w.set(new NN.GPT(CFG, 42).w); m.m1.fill(0); m.m2.fill(0); m.t = 0; }, some = (R, n = 16, D = TR) => Array.from({ length: n }, () => D[R.int(D.length)]);

  if (todo.has('ablate')) {
    const S = 300, L = Object.keys(PARTS).flatMap(k => [1, 2, 3].map(seed => ({ op: 'ablate', k, seed, S }))), r = await jobs(L); OUT.ablate = {};
    L.forEach((j, i) => { (OUT.ablate[j.k] ||= { size: r[i].size, runs: [] }).runs.push(r[i].log); }); for (const k in OUT.ablate) say(k, OUT.ablate[k].size, OUT.ablate[k].runs.map(l => l.at(-1).slice(1).join('/')).join('  ')); write();
  }
  if (todo.has('long')) {
    /* 看不见前文的模型，只能凭“当前的字＋座位号”来猜。诗是固定的，这样猜的损失有一个数得出来的下限 */
    const c = new Map(); let n = 0, h = 0; for (const [x, y] of TR) for (let i = 0; i < 25; i++, n++) { const k = x[i] * 25 + i, q = c.get(k) || c.set(k, new Map()).get(k); q.set(y[i], (q.get(y[i]) || 0) + 1); } for (const q of c.values()) { const t = [...q.values()].reduce((a, b) => a + b); for (const z of q.values()) h -= z * Math.log(z / t); }
    const L = ['full', 'att'].flatMap(k => [1, 2].map(seed => ({ op: 'ablate', k, seed, S: 1800 }))), r = await jobs(L); OUT.long = { floor: r3(h / n), full: r.slice(0, 2).map(x => x.log), att: r.slice(2).map(x => x.log) }; say('long 下限', OUT.long.floor, JSON.stringify(OUT.long)); write();
  }
  if (todo.has('width')) {
    const lrs = [-10, -9, -8, -7, -6, -5, -4, -3].map(x => 2 ** x), ds = [16, 32, 64, 128], L = [...ds].reverse().flatMap(d => [0, 1].flatMap(mup => lrs.map(lr => ({ op: 'width', d, lr, mup, S: 160 })))), r = await jobs(L);
    OUT.width = { ds, lrs, sp: ds.map(d => lrs.map(lr => r[L.findIndex(j => j.d === d && j.lr === lr && !j.mup)])), mup: ds.map(d => lrs.map(lr => r[L.findIndex(j => j.d === d && j.lr === lr && j.mup)])) };
    for (const k of ['sp', 'mup']) ds.forEach((d, i) => say(k, d, OUT.width[k][i].join(' '))); write();
  }
  if (todo.has('spike')) {
    fresh(); const R = NN.rng(7), EV = TR.filter((_, i) => i % 4 === 0), out = OUT.spike = { before: [] }; for (let t = 0; t < 500; t++) { if (t % 10 === 0) out.before.push([t, await loss(EV)]); const r = await step(some(R), 3e-3 * Math.min(1, (t + 1) / 40)); if (t % 10 === 0) out.before.at(-1).push(r3(r[1])); }
    const s0 = snap(), one = P.encode('月'.repeat(26)), BAD = Array.from({ length: 16 }, () => [one.slice(0, 25), one.slice(1)]);
    /* 倒回去跳过：先照样撞上坏数据，第 24 步发现不对，载入第 500 步的存档，从没用过的数据接着练 */
    for (const [k, clip] of [['none', 1e9], ['clip', 1], ['skip', 1e9]]) {
      back(s0); const Q = NN.rng(55), log = out[k] = [];
      for (let t = 0; t <= 200; t++) { if (k === 'skip' && t === 24) { back(s0); log.push([500 + t, await loss(EV), 0, 1]); } if (t % 2 === 0 && !(k === 'skip' && t === 24)) log.push([500 + t, await loss(EV)]); const bad = t >= 20 && t < 23, r = await step(bad ? BAD : some(Q), 3e-3, clip); if (log.at(-1)[2] === undefined) log.at(-1).push(r3(r[1])); if (bad) (out[k + 'Bad'] ||= []).push([500 + t, r3(r[0]), r3(r[1])]); }
      say(k, '最高', Math.max(...log.map(x => x[1])), '最后', log.at(-1)[1], JSON.stringify(out[k + 'Bad']));
    } write();
  }
  if (todo.has('order')) {
    const q = NN.rng(12), sh = TR.map((_, i) => [q(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), SP = sh.slice(0, 20).map(i => TR[i]), GE = sh.slice(20).map(i => TR[i]), S = 900; OUT.order = { which: sh.slice(0, 20) };
    for (const o of ['early', 'even', 'late']) {
      fresh(); const R = NN.rng(7), log = [];
      for (let t = 0; t <= S; t++) { if (t % 50 === 0) log.push([t, await loss(SP), await loss(GE.slice(0, 40))]); if (t === S) break; const part = Math.floor(t / 300), n = o === 'even' ? 1 : part === (o === 'early' ? 0 : 2) ? 3 : 0; await step([...some(R, n, SP), ...some(R, 16 - n, GE)], cosine(t, S, 3e-3, 40)); }
      OUT.order[o] = log; say(o, log.filter((_, i) => i % 3 === 0).map(x => x.slice(1).join('/')).join(' '));
    } write();
  }
  if (todo.has('soup')) {
    fresh(); const R = NN.rng(7), N = 120, LR = 2.5e-3, out = OUT.soup = { runs: [] }, ends = []; for (let t = 0; t < 700; t++) await step(some(R), 3e-3 * Math.min(1, (t + 1) / 40)); const s0 = snap(); out.start = await loss(TR);
    for (let k = 0; k < 5; k++) { back(s0); const Q = NN.rng(100 + (k < 4 ? k : 0)), log = [out.start]; for (let t = 1; t <= N; t++) { await step(some(Q), k < 4 ? LR : LR * (1 - (t - 1) / N)); if (t % 10 === 0) log.push(await loss(TR)); } if (k < 4) { ends.push(m.w.slice()); out.runs.push(log); } else out.anneal = log; }
    out.mean = []; const a = new Float32Array(m.size); for (let j = 1; j <= 4; j++) { for (let i = 0; i < m.size; i++) a[i] += ends[j - 1][i]; out.mean.push(await loss(TR, a.map(x => x / j))); } out.held = [await loss(HE, ends[0]), await loss(HE, a.map(x => x / 4))];
    /* 三个终点张成一个平面：用重心坐标取 13×13 个点，算出这块地形的高低 */
    const e1 = ends[1].map((x, i) => x - ends[0][i]), e2 = ends[2].map((x, i) => x - ends[0][i]), third = TR.filter((_, i) => i % 3 === 0); out.plane = []; for (let y = 0; y <= 12; y++) { const row = []; for (let x = 0; x <= 12; x++) { const u = -.5 + x / 6, v = -.5 + y / 6; row.push(await loss(third, ends[0].map((q, i) => q + u * e1[i] + v * e2[i]))); } out.plane.push(row); }
    const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }; out.shape = [dot(e1, e1), dot(e1, e2), dot(e2, e2)].map(r3);
    say('起点', out.start, '四条', out.runs.map(l => l.at(-1)).join(' '), '平均', out.mean.join(' '), '退火', out.anneal.at(-1), '没见过的', out.held.join(' '), '形状', out.shape.join(' ')); console.log(out.plane.map(r => r.join(' ')).join('\n')); write();
  }
  say('写好 data/pre.js', (fs.statSync(file).size / 1024).toFixed(0) + 'KB'); ws.forEach(x => x.w.terminate());
}
