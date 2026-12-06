export class DigitModel {
  constructor() { this.model = null; this.labels = []; }
  async load(onProgress) {
    const tf = globalThis.tf;
    if (!tf) throw new Error('TensorFlow.js yuklanmadi. Sahifani yangilang.');
    await tf.ready();
    const response = await fetch('./class_names.json');
    if (!response.ok) throw new Error('class_names.json topilmadi.');
    const labels = await response.json();
    if (!Array.isArray(labels) || labels.length !== 10 || labels.some((label, i) => String(label) !== String(i))) throw new Error('Raqamlar ro‘yxati modelga mos emas.');
    this.model?.dispose(); this.model = null;
    const loaded = await tf.loadLayersModel('./web_model/model.json', { onProgress });
    try {
      if (JSON.stringify(loaded.inputs[0].shape) !== '[null,28,28,1]' || loaded.outputs[0].shape.at(-1) !== 10) throw new Error('Model o‘lchamlari mos emas.');
      const warmup = () => tf.tidy(() => Array.from(loaded.predict(tf.zeros([1, 28, 28, 1])).dataSync()));
      try { warmup(); } catch (error) {
        if (tf.getBackend() === 'cpu') throw error;
        await tf.setBackend('cpu'); await tf.ready(); warmup();
      }
      this.model = loaded; this.labels = labels.map(String);
    } catch (error) { loaded.dispose(); throw error; }
  }
  async predict(pixels) {
    if (!this.model) throw new Error('Avval model yuklanishi kerak.');
    if (!(pixels instanceof Float32Array) || pixels.length !== 784) throw new Error('Tasvir o‘lchami noto‘g‘ri.');
    const tf = globalThis.tf, start = performance.now();
    const input = tf.tensor4d(pixels, [1, 28, 28, 1]);
    let output;
    try {
      output = this.model.predict(input);
      const probabilities = Array.from(await output.data());
      const sum = probabilities.reduce((a, b) => a + b, 0);
      if (probabilities.length !== 10 || probabilities.some(p => !Number.isFinite(p) || p < 0 || p > 1) || Math.abs(sum - 1) > .001) throw new Error('Model yaroqli ehtimollar qaytarmadi.');
      const index = probabilities.indexOf(Math.max(...probabilities));
      return { digit: this.labels[index], index, confidence: probabilities[index], probabilities, milliseconds: performance.now() - start };
    } finally { input.dispose(); output?.dispose(); }
  }
}
