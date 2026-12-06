import { DrawingBoard } from './js/drawing.js';
import { preprocess, renderPreview } from './js/preprocess.js';
import { DigitModel } from './js/model.js';
const $ = id => document.getElementById(id);
const model = new DigitModel();
let ready = false, busy = false, processed = null, revision = 0, liveTimer;
let history = [];
const rows = Array.from({ length: 10 }, (_, digit) => {
  const row = document.createElement('div'); row.className = 'probability-row';
  row.innerHTML = `<span class="probability-label">${digit}</span><div class="probability-track" role="progressbar" aria-label="${digit} ehtimoli" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="probability-fill"></div></div><span class="probability-value">—</span>`;
  $('probabilities').append(row); return row;
});
function updateControls() {
  $('recognize').disabled = !ready || busy || !processed || board.activePointer !== null;
  $('recognize-label').textContent = busy ? 'Tahlil qilinmoqda…' : 'Raqamni aniqlash';
  $('undo').disabled = !board.strokes.length || board.activePointer !== null;
  $('redo').disabled = !board.redoStack.length || board.activePointer !== null;
}
function resetResult() {
  $('prediction').textContent = '?'; $('confidence').textContent = 'Hali natija yo‘q';
  $('prediction-note').textContent = 'Raqam chizing va aniqlash tugmasini bosing.';
  $('prediction-area').classList.remove('has-result'); $('inference-time').hidden = true;
  rows.forEach(row => { row.classList.remove('winner'); row.querySelector('.probability-fill').style.width = '0%'; row.querySelector('.probability-value').textContent = '—'; row.querySelector('[role=progressbar]').setAttribute('aria-valuenow', '0'); });
}
function invalidate() {
  clearTimeout(liveTimer); revision++; processed = null;
  $('canvas-hint').style.opacity = '0'; resetResult(); renderPreview($('preview'), null);
  updateControls();
}
function changed() {
  processed = preprocess($('drawing'));
  renderPreview($('preview'), processed?.pixels);
  $('canvas-hint').style.opacity = processed ? '0' : '1';
  if (ready) message(processed ? 'Chizma tayyor. Raqamni aniqlash tugmasini bosing.' : 'AI model ready — draw a digit.');
  updateControls(); scheduleLive();
}
const board = new DrawingBoard($('drawing'), { onStart: invalidate, onChange: changed });
renderPreview($('preview'), null);
function message(text, error = false) { $('model-message').textContent = text; $('model-message').classList.toggle('error', error); }
function scheduleLive() { clearTimeout(liveTimer); if ($('live-mode').checked && ready && processed && !busy) liveTimer = setTimeout(recognize, 350); }
function showResult(result, fromHistory = false) {
  $('prediction').textContent = result.digit;
  $('confidence').textContent = `${(result.confidence * 100).toFixed(2)}% ishonch`;
  $('prediction-area').classList.add('has-result');
  $('prediction-note').textContent = fromHistory ? 'Tarixdagi natija. Yangi chizma uchun maydonga qayting.' : result.confidence < .75 ? 'Model ikkilanmoqda. Raqamni aniqroq chizib ko‘ring.' : 'Model eng yuqori ehtimolni shu raqamga berdi.';
  $('inference-time').textContent = `${Math.round(result.milliseconds)} ms · brauzerda hisoblandi`;
  $('inference-time').hidden = false;
  result.probabilities.forEach((probability, i) => {
    const row = rows[i], percent = probability * 100;
    row.classList.toggle('winner', i === result.index);
    row.querySelector('.probability-fill').style.width = `${percent}%`;
    row.querySelector('.probability-value').textContent = `${percent.toFixed(2)}%`;
    row.querySelector('[role=progressbar]').setAttribute('aria-valuenow', percent.toFixed(2));
  });
}
function renderHistory() {
  $('history').replaceChildren(); $('clear-history').hidden = !history.length;
  if (!history.length) { const p = document.createElement('p'); p.className = 'empty-history'; p.textContent = 'Har bir tajriba shu yerda qoladi. Qayta ko‘rish uchun natijani tanlang.'; $('history').append(p); return; }
  history.forEach(entry => {
    const button = document.createElement('button'); button.className = 'history-item';
    button.setAttribute('aria-label', `${entry.result.digit} raqami, ${(entry.result.confidence * 100).toFixed(2)} foiz ishonch. Qayta ko‘rish.`);
    const image = document.createElement('img'); image.src = entry.thumbnail; image.alt = '';
    const info = document.createElement('div'), digit = document.createElement('strong'), confidence = document.createElement('span');
    digit.textContent = entry.result.digit; confidence.textContent = `${(entry.result.confidence * 100).toFixed(1)}%`;
    info.append(digit, confidence); button.append(image, info);
    button.addEventListener('click', () => { clearTimeout(liveTimer); revision++; showResult(entry.result, true); renderPreview($('preview'), entry.pixels); message('Tarixdagi urinish ko‘rsatilmoqda. Chizish yoki aniqlash bilan joriy chizmaga qaytasiz.'); });
    $('history').append(button);
  });
}
async function recognize() {
  clearTimeout(liveTimer);
  if (!ready || busy || !processed || board.activePointer !== null) return;
  busy = true; const currentRevision = revision, input = processed;
  renderPreview($('preview'), input.pixels); updateControls();
  try {
    // Allow the loading state to paint before CPU inference.
    await new Promise(resolve => requestAnimationFrame(resolve));
    const result = await model.predict(input.pixels);
    if (currentRevision !== revision) return;
    showResult(result); message('Tahlil yakunlandi. Yana bir raqam bilan sinab ko‘ring.');
    history.unshift({ result, pixels: input.pixels.slice(), thumbnail: $('preview').toDataURL() });
    history = history.slice(0, 8); renderHistory();
  } catch (error) { if (currentRevision === revision) message(`Aniqlashda xato: ${error.message}`, true); }
  finally { busy = false; updateControls(); if (revision !== currentRevision) scheduleLive(); }
}
async function loadModel() {
  ready = false; $('retry').hidden = true;
  $('model-status').dataset.state = 'loading'; $('model-status').querySelector('span').textContent = 'Yuklanmoqda'; updateControls();
  message('Loading AI model…');
  try {
    await model.load(progress => message(`Loading AI model… ${Math.round(progress * 100)}%`));
    ready = true; $('model-status').dataset.state = 'ready'; $('model-status').querySelector('span').textContent = 'Model tayyor';
    message('AI model ready — draw a digit.'); scheduleLive();
  } catch (error) {
    $('model-status').dataset.state = 'error'; $('model-status').querySelector('span').textContent = 'Yuklanmadi';
    message(`Model yuklanmadi: ${error.message} Saytni HTTP server orqali oching.`, true); $('retry').hidden = false;
  } finally { updateControls(); }
}
$('brush-size').addEventListener('input', event => { board.brushSize = Number(event.target.value); $('brush-value').value = `${board.brushSize} px`; });
$('undo').addEventListener('click', () => board.undo()); $('redo').addEventListener('click', () => board.redo());
$('clear').addEventListener('click', () => board.clear()); $('recognize').addEventListener('click', recognize);
$('retry').addEventListener('click', loadModel); $('live-mode').addEventListener('change', scheduleLive);
$('clear-history').addEventListener('click', () => { history = []; renderHistory(); });
$('about-button').addEventListener('click', () => $('about-dialog').showModal());
$('close-about').addEventListener('click', () => $('about-dialog').close());
$('about-dialog').addEventListener('click', event => { if (event.target === $('about-dialog')) { const r = event.target.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) event.target.close(); } });
document.addEventListener('keydown', event => {
  if ($('about-dialog').open || /INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName) || event.target.isContentEditable) return;
  if (event.key === 'Enter') { event.preventDefault(); recognize(); }
  if (event.key.toLowerCase() === 'c' && !event.ctrlKey && !event.metaKey && !event.altKey) board.clear();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? board.redo() : board.undo(); }
});
loadModel();
