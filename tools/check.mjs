// 梯度检查：反向传播的结果应当和「把参数拧一点点看损失变多少」一致。运行： node tools/check.mjs
import fs from 'node:fs'; import vm from 'node:vm';
for (const f of ['js/nn.js', 'js/poems.js']) vm.runInThisContext(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const { GPT, MLP, rng } = NN;
const m = new GPT({ V: 11, T: 6, d: 8, L: 2, H: 2 }, 3, Float64Array), R = rng(7);
for (let i = 0; i < m.size; i++) m.w[i] += R.normal() * 0.2;
const x = [1, 4, 2, 9, 3, 7], y = [4, 2, 9, 3, 7, 0];
m.g.fill(0); m.backward(x, y, 1);
let worst = 0;
for (const k in m.layout) {
  const { off, size } = m.layout[k];
  for (let c = 0; c < 12; c++) {
    const i = off + R.int(size), h = 1e-5, w = m.w[i];
    m.w[i] = w + h; const a = m.loss(x, y); m.w[i] = w - h; const b = m.loss(x, y); m.w[i] = w;
    const num = (a - b) / (2 * h), err = Math.abs(num - m.g[i]) / Math.max(1e-6, Math.abs(num) + Math.abs(m.g[i]));
    if (Math.abs(num) > 1e-7 && err > worst) worst = err;
  }
}
console.log('GPT 梯度最大相对误差', worst.toExponential(2), worst < 1e-4 ? '通过' : '不通过');
