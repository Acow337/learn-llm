/* 后训练的全部试验：拿 tools/train.mjs 练出来的底座，教它写藏头诗。写出 data/post.js。
     teach  同样 400 步，四种教材，看哪种能教会规律（第 22 章），顺便得到“示范微调”之后的模型
     rl     从示范微调接着做强化学习，四种设置（第 25 章）
     final  站上“强化学习之后”的那个模型
     rival  同样的写诗预算，换成“只留最好的再抄”和“成对比较（DPO）”（第 25 章）
     small  把学会的本事蒸馏给一个更小的模型（第 27 章）
   运行： node tools/post.mjs [teach,rl,final,rival,small]   4 个线程，全部约 26 分钟；只跑几项时，其余沿用旧结果 */
import fs from 'node:fs'; import vm from 'node:vm'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const root = new URL('../', import.meta.url), run = f => vm.runInThisContext(fs.readFileSync(new URL(f, root), 'utf8'));
['js/nn.js', 'js/poems.js', 'js/chat.js', 'data/weights.js'].forEach(run);
const P = POEMS, V = P.chars.length, K = { V, comma: P.encode('，')[0], dot: P.encode('。')[0] }, C = ChatFactory(NN, K), NW = 4;
const half = b64 => { const b = Buffer.from(b64, 'base64'), o = new Float32Array(b.length / 2); for (let i = 0; i < o.length; i++) { const h = b.readUInt16LE(2 * i), e = h >> 10 & 31, f = h & 1023, g = h >> 15 ? -1 : 1; o[i] = e === 0 ? g * f * 2 ** -24 : g * (1 + f / 1024) * 2 ** (e - 15); } return o; };
const base = new NN.GPT(WEIGHTS.cfg, 1); base.w.set(half(WEIGHTS.b64));
const lines = p => p.text.split(/[，。]/).filter(Boolean).map(l => P.encode(l)), LINES = P.train.flatMap(lines), HEAD = [...new Set(LINES.map(l => l[0]))], isHead = new Set(HEAD);
/* 从没当过句首的 734 个字：500 个拿来练，234 个锁起来考试 */
const R0 = NN.rng(5), rest = Array.from({ length: V }, (_, i) => i).filter(c => c && c !== K.comma && c !== K.dot && !isHead.has(c)).map(c => [R0(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]), PRACTISE = rest.slice(0, 500), LOCKED = rest.slice(500);
const PAIR = new Set(P.train.flatMap(lines).flatMap(l => l.slice(1).map((c, i) => l[i] * 2000 + c)));
const text = o => P.decode(o.filter(t => t < V)).replace(P.END, '');
const four = (a, n, R) => Array.from({ length: n }, () => Array.from({ length: 4 }, () => a[R.int(a.length)]));
const SMALL = { V: V + 2, T: 30, d: 32, L: 2, H: 4 };

if (!isMainThread) {
  const W = new Float32Array(workerData.w), G = new Float32Array(workerData.g), big = C.grow(base), tiny = new NN.GPT(SMALL, 11), ref = C.grow(base), wBig = big.writer(), wTiny = tiny.writer(), wRef = ref.writer(); let soft = null;
  const softOf = x => { const z = ref.forward(x), n = V + 2; soft ||= new Float32Array(30 * n); for (let i = 0; i < x.length; i++) NN.softmaxInto(z, i * n, n, soft); return soft; };
  const material = {};
  const draw = (kind, R) => {
    const m = material[kind] ||= (() => { const q = NN.rng(4), sh = a => a.map(x => [q(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return kind === 'poem' ? P.train.map(p => C.demo(lines(p))) : sh(LINES).slice(0, +kind); })();
    return kind === 'poem' ? m[R.int(m.length)] : C.demo(Array.from({ length: 4 }, () => m[R.int(m.length)]));
  };
  parentPort.on('message', t => {
    const m = t.tiny ? tiny : big, write = t.tiny ? wTiny : wBig, R = NN.rng(t.seed || 1); if (!t.keep) m.w.set(W.subarray(0, m.size)); m.g.fill(0); let r = 0;
    if (t.op === 'ref') ref.w.set(t.w);
    if (t.op === 'sft') for (let i = 0; i < t.n; i++) { const [x, y, w] = C.pack(...draw(t.kind, R)); r += m.backward(x, y, 1 / t.B, w) / t.n; }
    if (t.op === 'rl') { r = [0, 0]; for (const H of t.Hs) { const S = C.grpo(m, write, H, { rand: R, share: 1 / t.B, leash: t.leash, ref }); for (const s of S) { r[0] += s.score / S.length / t.Hs.length; r[1] += s.kl / S.length / t.Hs.length; } } for (let i = 0; i < t.mix; i++) { const [x, y, w] = C.pack(...draw(String(LINES.length), R), .3); m.backward(x, y, 1 / (t.mix * NW), w); } }
    if (t.op === 'write') r = t.Hs.map(H => Array.from({ length: t.G }, () => (t.ref ? wRef : write)(C.prompt(H), R, 1, 25).out));
    if (t.op === 'copy') for (const [H, y] of t.S) { const [a, b, w] = C.pack(H, y); m.backward(a, b, 1 / t.B, w); }
    if (t.op === 'dpo') for (const [H, a, b] of t.S) { const d = [a, b].map(y => C.logp(m, H, y) - C.logp(ref, H, y)), u = 1 / (1 + Math.exp(t.beta * (d[0] - d[1]))); [a, b].forEach((y, i) => { const [p, q, w] = C.pack(H, y, (i ? -1 : 1) * t.beta * u * 25); m.backward(p, q, 1 / t.B, w); }); }
    if (t.op === 'learn') for (const [H, y] of t.S) { const o = t.kind === 'self' ? write(C.prompt(H), R, 1, 25).out : y, [a, b, w] = C.pack(H, o); m.backward(a, b, 1 / t.B, w, t.kind === 'hard' ? null : softOf(a)); }
    if (t.op === 'exam') { r = { hit: 0, all: 0, form: 0, pair: 0, np: 0, ex: [] }; for (const H of t.Hs) { const { out } = (t.ref ? wRef : write)(C.prompt(H), R, 1, 25), j = C.judge(out, H); r.hit += j.hit; r.all += j.form && j.hit === 4; r.form += j.form; for (let i = 0; i + 1 < out.length; i++) if (i % 6 < 4) { r.np++; r.pair += PAIR.has(out[i] * 2000 + out[i + 1]); } r.ex.push(text(out)); } }
    G.set(m.g); parentPort.postMessage(r);
  });
} else {
  const max = C.grow(base).size, sw = new SharedArrayBuffer(max * 4), W = new Float32Array(sw), ws = Array.from({ length: NW }, () => { const g = new SharedArrayBuffer(max * 4); return { G: new Float32Array(g), w: new Worker(new URL(import.meta.url), { workerData: { w: sw, g } }) }; });
  const ask = async (m, msgs, grad = true) => { W.set(m.w); const r = await Promise.all(msgs.map((x, i) => new Promise(ok => { ws[i].w.once('message', ok); ws[i].w.postMessage({ ...x, tiny: m.cfg.d === 32 }); }))); if (grad) { m.g.fill(0); for (const x of ws) for (let i = 0; i < m.size; i++) m.g[i] += x.G[i]; } return r; };
  const cut = a => ws.map((_, i) => a.filter((_, j) => j % NW === i)), each = f => ws.map((_, i) => f(i)), avg = a => a.reduce((x, y) => x + y, 0) / a.length, r3 = x => +x.toFixed(3);
  const E = NN.rng(77), EXAM = { seen: four(HEAD, 100, E), lock: four(LOCKED, 200, E) }, SHOW = ['春江花月', '山高水长', '明月千里'].map(t => P.encode(t)); for (const s of SHOW) if (s.some(x => x === undefined)) throw new Error('示范用字不在词表里');
  const exam = async (m, Hs, isRef = false) => { const r = await ask(m, cut(Hs).map((h, i) => ({ op: 'exam', Hs: h, seed: 90 + i, ref: isRef })), false), s = k => r.reduce((a, b) => a + b[k], 0); return { line: r3(s('hit') / Hs.length / 4), all: r3(s('all') / Hs.length), form: r3(s('form') / Hs.length), pair: r3(s('pair') / s('np')), ex: r.flatMap(x => x.ex) }; };
  const mark = async (m, extra) => { const a = await exam(m, EXAM.seen), b = await exam(m, EXAM.lock), show = (await ask(m, each(i => ({ op: 'write', Hs: [SHOW[i % 3]], G: i < 3 ? 1 : 0, seed: 500 + i })), false)).slice(0, 3).map(x => text(x[0][0])), group = (await ask(m, each(i => ({ op: 'write', Hs: [SHOW[0]], G: 2, seed: 600 + i })), false)).flatMap(x => x[0].map(text)); return { ...extra, seen: a.line, seenAll: a.all, lock: b.line, all: b.all, form: b.form, pair: b.pair, show, group }; };
  const say = (k, l) => console.log(k.padEnd(6), Object.entries(l).filter(([k]) => !['show', 'group'].includes(k)).map(([k, v]) => k + '=' + v).join(' '), l.show[0], ((Date.now() - T0) / 1000).toFixed(0) + 's');
  const T0 = Date.now(), file = new URL('data/post.js', root); let OUT = {}; if (fs.existsSync(file)) { run('data/post.js'); OUT = globalThis.POST; }
  const todo = new Set((process.argv[2] || 'teach,rl,final,rival,small').split(','));

  /* 权重只存“和底座差多少”，每个张量一个尺度，8 位整数；新添的两行字和 5 个新位置用半精度另存 */
  const toHalf = a => { const b = Buffer.alloc(a.length * 2); a.forEach((x, i) => { const s = x < 0 ? 0x8000 : 0; x = Math.abs(x); let h; if (x < 2 ** -14) h = Math.round(x * 2 ** 24); else { let e = Math.floor(Math.log2(x)), f = Math.round((x / 2 ** e - 1) * 1024); if (f === 1024) { f = 0; e++; } h = (e + 15) << 10 | f; } b.writeUInt16LE(s | h, 2 * i); }); return b.toString('base64'); };
  const fresh = m => [...m.p.E.subarray(V * m.cfg.d), ...m.p.P.subarray(0, 5 * m.cfg.d)], blank = m => { m.p.E.fill(0, V * m.cfg.d); m.p.P.fill(0, 0, 5 * m.cfg.d); };
  const save = m => { const b = C.grow(base), a = C.grow(base), x = toHalf(fresh(m)); a.w.set(m.w); blank(a); blank(b); const d = new Int8Array(a.size), s = {}; for (const k in a.layout) { const { off, size } = a.layout[k]; let q = 0; for (let i = off; i < off + size; i++) q = Math.max(q, Math.abs(a.w[i] - b.w[i])); q = q / 127 || 1; s[k] = +q.toPrecision(5); for (let i = off; i < off + size; i++) d[i] = Math.round((a.w[i] - b.w[i]) / s[k]); } return { s, d: Buffer.from(d.buffer).toString('base64'), x }; };
  const load = o => { const m = C.grow(base), d = new Int8Array(new Uint8Array(Buffer.from(o.d, 'base64')).buffer), x = half(o.x); blank(m); for (const k in m.layout) { const { off, size } = m.layout[k]; for (let i = off; i < off + size; i++) m.w[i] += d[i] * o.s[k]; } m.p.E.set(x.subarray(0, 2 * m.cfg.d), V * m.cfg.d); m.p.P.set(x.subarray(2 * m.cfg.d), 0); return m; };
  const write = () => fs.writeFileSync(file, `/* 由 tools/post.mjs 生成：后训练试验的记录，和两份微调之后的权重（只存与底座的差） */\nglobalThis.POST=${JSON.stringify(OUT)};\n`);

  if (todo.has('teach')) {
    OUT.teach = {}; const S = 400, B = 16;
    for (const kind of ['poem', '50', '200', String(LINES.length)]) {
      const m = C.grow(base), log = []; let acc = 0;
      for (let s = 0; s <= S; s++) {
        if (s % 50 === 0) { log.push(await mark(m, { s, loss: r3(acc / 50) })); say('教材' + kind, log.at(-1)); acc = 0; } if (s === S) break;
        acc += avg(await ask(m, each(i => ({ op: 'sft', kind, n: B / NW, B, seed: 1e6 + s * NW + i })))); m.update(4e-3 * Math.min(1, (s + 1) / 20) * (1 - .9 * s / S), { wd: 0 });
      }
      OUT.teach[kind === String(LINES.length) ? 'all' : kind] = log.map(({ group, ...l }) => l); if (+kind === LINES.length) OUT.sft = save(m);
    }
    write();
  }
  const practise = async (name, { S, lr, M, leash = 0, mix = 0, every }) => {
    const m = load(OUT.sft), log = [], R = NN.rng(1), acc = [0, 0]; let n = 0; await ask(m, each(() => ({ op: 'ref', w: m.w.slice() })), false);
    for (let s = 0; s <= S; s++) {
      if (s % every === 0) { log.push(await mark(m, { s, r: n ? r3(acc[0] / n) : null, kl: n ? r3(acc[1] / n) : 0 })); say(name, log.at(-1)); acc.fill(0); n = 0; } if (s === S) break;
      const r = await ask(m, cut(four(PRACTISE, M, R)).map((Hs, i) => ({ op: 'rl', Hs, B: M, leash, mix, seed: 1e6 + s * 16 + i }))); acc[0] += avg(r.map(x => x[0])); acc[1] += avg(r.map(x => x[1])); n++; m.update(lr * Math.min(1, (s + 1) / 5), { wd: 0 });
    }
    return [log, m];
  };
  if (todo.has('rl')) { OUT.rl = {}; for (const [k, o] of Object.entries({ free: { lr: 5e-4 }, leash: { lr: 5e-4, leash: .03 }, mix: { lr: 5e-4, leash: .01, mix: 2 }, hack: { lr: 2e-3 } })) OUT.rl[k] = (await practise(k, { S: 150, M: 8, every: 10, ...o }))[0]; write(); }
  if (todo.has('final')) { const [log, m] = await practise('final', { S: 400, M: 16, lr: 5e-4, leash: .01, mix: 2, every: 50 }); OUT.final = log.map(({ group, ...l }) => l); OUT.rlw = save(m); say('存档后', await mark(load(OUT.rlw), {})); write(); }
  if (todo.has('rival')) {
    OUT.rival = {}; const G = 8, PER = 1600, B = 32;
    for (const how of ['best', 'dpo']) {
      const m = load(OUT.sft), R = NN.rng(3), log = [await mark(m, { made: 0 })]; say(how, log[0]);
      for (let k = 1; k <= 6; k++) {
        await ask(m, each(() => ({ op: 'ref', w: m.w.slice() })), false); const Hs = cut(four(PRACTISE, PER / G, R)), Y = await ask(m, Hs.map((h, i) => ({ op: 'write', Hs: h, G, seed: 1e5 * k + i })), false), S = [];
        Hs.forEach((h, i) => h.forEach((H, j) => { const y = Y[i][j].map(o => [o, C.judge(o, H).score]).sort((a, b) => b[1] - a[1]); if (how === 'best' ? y[0][1] > 0 : y[0][1] > y[G - 1][1]) S.push(how === 'best' ? [H, y[0][0]] : [H, y[0][0], y[G - 1][0]]); }));
        m.m1.fill(0); m.m2.fill(0); m.t = 0; const n = Math.floor(S.length * 2 / B); for (let q = 0; q < n; q++) { const b = Array.from({ length: B }, () => S[R.int(S.length)]); await ask(m, cut(b).map(S => ({ op: how === 'best' ? 'copy' : 'dpo', S, B, beta: .1 }))); m.update(3e-4 * Math.min(1, (q + 1) / 5), { wd: 0 }); }
        log.push(await mark(m, { made: PER * k })); say(how, log.at(-1));
      }
      OUT.rival[how] = log.map(({ group, ...l }) => l);
    }
    write();
  }
  if (todo.has('small')) {
    const T = load(OUT.rlw), S = 800, B = 16, RD = NN.rng(21), HD = cut(four([...HEAD, ...PRACTISE], 4000, RD)); await ask(T, each(() => ({ op: 'ref', w: T.w.slice() })), false);
    const Y = await ask(T, HD.map((Hs, i) => ({ op: 'write', Hs, G: 1, seed: 700 + i })), false), D = HD.flatMap((h, i) => h.map((H, j) => [H, Y[i][j][0]])), big = await mark(T, {}); OUT.small = { size: new NN.GPT(SMALL, 11).size, big: T.size, teacher: { seen: big.seen, lock: big.lock, all: big.all, pair: big.pair } };
    for (const kind of ['data', 'hard', 'soft', 'self']) {
      const m = new NN.GPT(SMALL, 11), R = NN.rng(8), log = [];
      for (let s = 0; s <= S; s++) {
        if (s % 100 === 0) { log.push(await mark(m, { s })); say('学生' + kind, log.at(-1)); } if (s === S) break; const b = Array.from({ length: B }, () => D[R.int(D.length)]);
        await ask(m, kind === 'data' ? each(i => ({ op: 'sft', kind: String(LINES.length), n: B / NW, B, seed: 1e6 + s * NW + i })) : cut(b).map((S0, i) => ({ op: 'learn', S: S0, B, kind: kind === 'self' && s < S / 2 ? 'soft' : kind, seed: 1e6 + s * NW + i }))); m.update(4e-3 * Math.min(1, (s + 1) / 30) * (1 - .9 * s / S), { wd: 0 });
      }
      OUT.small[kind] = log.map(({ group, ...l }) => l);
    }
    write();
  }
  console.log('写好 data/post.js', (fs.statSync(file).size / 1024).toFixed(0), 'KB，共', ((Date.now() - T0) / 1000).toFixed(0), '秒'); ws.forEach(x => x.w.terminate());
}
