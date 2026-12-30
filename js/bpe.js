/* 字节级 BPE：训练与编码。第 8 章用它在浏览器里现场训练一个分词器。 */
(function () {
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
  const cut = t => t.match(/ ?[A-Za-z]+|\d{1,3}|[\u3400-\u9fff]+|\s+|[^\sA-Za-z\d\u3400-\u9fff]+/g) || [];   // 先粗切：不跨越词、数字和标点
  const K = 65536;
  /* 逐步训练，方便显示进度。返回 {step(n), merges, bytes} */
  function trainer(text) {
    const W = new Map(); cut(text).forEach(c => W.set(c, (W.get(c) || 0) + 1));
    const words = [...W].map(([c, n]) => ({ t: Array.from(enc.encode(c)), n })), cnt = new Map(), at = new Map(), bytes = Array.from({ length: 256 }, (_, i) => [i]), merges = [];
    const add = (w, i, s) => { const t = w.t; for (let k = 1; k < t.length; k++) { const p = t[k - 1] * K + t[k]; cnt.set(p, (cnt.get(p) || 0) + s * w.n); if (s > 0) (at.get(p) || at.set(p, new Set()).get(p)).add(i); } };
    words.forEach((w, i) => add(w, i, 1));
    return { merges, bytes, step(n) {
      for (; n-- > 0;) {
        let best = -1, m = 1; for (const [p, c] of cnt) if (c > m) { m = c; best = p; } if (best < 0) return false;
        const a = Math.floor(best / K), b = best % K, id = 256 + merges.length; merges.push([a, b, m]); bytes.push([...bytes[a], ...bytes[b]]);
        for (const i of at.get(best)) { const w = words[i]; add(w, i, -1); const o = []; for (let k = 0; k < w.t.length; k++) if (w.t[k] === a && w.t[k + 1] === b) { o.push(id); k++; } else o.push(w.t[k]); w.t = o; add(w, i, 1); }
        cnt.delete(best); at.delete(best);
      } return true; } };
  }
  function encoder(merges) {
    const rank = new Map(merges.map(([a, b], i) => [a * K + b, i]));
    return (text, limit = merges.length) => cut(text).flatMap(c => { let t = Array.from(enc.encode(c)); for (; ;) { let r = limit, j = -1; for (let k = 1; k < t.length; k++) { const q = rank.get(t[k - 1] * K + t[k]); if (q !== undefined && q < r) { r = q; j = k; } } if (j < 0) return t; const o = []; for (let k = 0; k < t.length; k++) if (k + 1 < t.length && rank.get(t[k] * K + t[k + 1]) === r) { o.push(256 + r); k++; } else o.push(t[k]); t = o; } });
  }
  const show = b => { try { return dec.decode(new Uint8Array(b)); } catch { return null; } };   // 拼不成完整的字时返回 null
  LLM.bpe = { trainer, encoder, show, cut };
})();
