# Digit Lab — Handwritten Digit Recognition

Brauzerda ishlaydigan haqiqiy CNN model va interaktiv chizish interfeysi. Python backend, API kalit yoki tashqi CDN kerak emas. Original model fayllari saqlangan.

## Lokal ishga tushirish

Node.js 20 yoki undan yangi versiyada:

```bash
cd /home/umarov-baxtiyor/Downloads/MNIST
npm run dev
```

Brauzerda http://localhost:5173 manzilini oching. Ilovani `file://` bilan ochmang: model va JavaScript modullar HTTP orqali yuklanishi kerak. `npm install` ilovani ishga tushirish uchun shart emas; u faqat brauzer testlari uchun kerak.

## Interfeys

- Qora maydonda oq qalam: mouse, touchpad va touchscreen uchun Pointer Events.
- Qalam qalinligi; chiziqlarni bekor qilish va qaytarish.
- Qo‘lda yoki chizishdan keyin avtomatik aniqlash.
- Aniqlangan raqam, model ishonchi va 10 ta ehtimol chizig‘i.
- Model ko‘radigan haqiqiy 28 × 28 tasvir va oxirgi 8 urinish tarixi.
- Telefon uchun moslashuvchan maket, klaviatura fokuslari va yordam oynasi.
- `Enter`: aniqlash, `C`: tozalash, `Ctrl/Cmd+Z`: ortga, `Ctrl/Cmd+Shift+Z`: qaytarish.

Tarix ochiq sahifaning xotirasida qoladi va sahifa yangilanganda o‘chadi. Chizmalar tarmoqqa yuborilmaydi.

## Fayllar

```text
index.html                   Sahifa tuzilishi
style.css                    Dizayn va responsive maket
app.js                       UI holati, jonli aniqlash, tarix
js/drawing.js                Pointer Events va chiziqlar tarixi
js/preprocess.js             Kesish, mass-markaz, normalizatsiya
js/model.js                  Haqiqiy TF.js modelini yuklash/inference
assets/tf.min.js              Lokal TensorFlow.js 4.22.0 (Apache-2.0)
assets/TFJS-LICENSE.txt       TensorFlow.js litsenziyasi
web_model/model.json          Tuzatilgan TF.js arxitekturasi
web_model/*.bin               Asl .keras modelidan eksport qilingan vaznlar
scripts/convert_model.py      Qayta eksport qilish vositasi, backend emas
scripts/verify-model.cjs      Shakllar, vaznlar, finite softmax testi
scripts/serve.cjs             Faqat lokal statik fayl serveri
scripts/build.cjs             Deploy uchun dist/ yaratadi
tests/browser.cjs            Haqiqiy Chrome bilan integratsion test
tests/mnist-samples.json     Birinchi 100 MNIST test rasmi + mustaqil NumPy natijalari
vercel.json / netlify.toml    Statik deploy sozlamalari
MODEL_AUDIT.md                Model tekshiruvi va sinov natijalari
```

Ildizdagi `model.json`, `group1-shard1of1.bin`, `digit_model.keras` va `class_names.json` asl fayllardir. Ilova `web_model/model.json` ni yuklaydi.

## Model va preprocessing

Model: Conv2D(32) → MaxPool → Conv2D(64) → MaxPool → Flatten → Dense(128) → Dropout(0.3) → Dense(10, softmax), 225 034 parametr. Inference paytida Dropout o‘chiriladi.

Oq chizma chegarasi topiladi, tasvir kesiladi, tomonlar nisbati saqlanib uzun tomoni 20 pikselga moslanadi, 28 × 28 qora maydonga joylanadi va intensivlik og‘irlik markazi bo‘yicha markazlanadi. Grayscale qiymatlar 0–1 ga normalizatsiya qilinadi. Tensor: `[1, 28, 28, 1]`. Qora fon/oq raqam uchun inversion kerak emas. Trening kodi berilmagan; moslik MNIST test rasmlari bilan tekshirildi.

Ehtimol — modelning softmax chiqishi. Bu kafolatlangan to‘g‘rilik darajasi emas. Noaniq chizma yoki MNIST’dan farq qiladigan yozuvda model xato qilishi mumkin.

## Tekshiruv

```bash
npm test
npm run build
# Brauzer testlari uchun (bir martalik):
npm install
npx playwright install chromium
# Server boshqa terminalda ishlab tursin:
CHROME_PATH=/path/to/chrome npm run test:browser
```

`CHROME_PATH` berilmasa `/usr/bin/google-chrome` ishlatiladi. `TEST_URL` bilan boshqa server manzilini, `SHOT_DIR` bilan hisobot va screenshot papkasini berish mumkin. Testlar mouse/touch, 0–9 chizmalar, 100 haqiqiy MNIST rasmi, mustaqil hisoblangan ehtimollar, xotira, bo‘sh canvas, markazlash, tugmalar, tarix, retry va mobil maketni tekshiradi. Jismoniy touchpad qurilmasida qo‘lda sinash alohida kerak.

## Modelni qayta eksport qilish (faqat zarur bo‘lsa)

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install numpy h5py
python scripts/convert_model.py
npm test
```

Vosita shu CNN’dagi qatlam turlarini aniq qo‘llab-quvvatlaydi; boshqa arxitektura uchun universal konverter emas. `.keras` arxivining konfiguratsiyasi va HDF5 vaznlari o‘qiladi, faqat inference qatlamlari TF.js mos formatida yoziladi. Hech qanday yangi trening yoki soxta vaznlar yo‘q.

## Vercel

1. Ushbu papkani GitHub repozitoriyga yuklang.
2. Vercel’da **Add New → Project** orqali repozitoriyni import qiling.
3. Framework: **Other**. Build command: `npm run build`. Output directory: `dist`.
4. **Deploy** tugmasini bosing. `vercel.json` shu sozlamalarni ham saqlaydi.

Environment variable yoki backend kerak emas. Faqat `dist/` chiqariladi; asl `.keras` va test ma’lumotlari deployga kirmaydi. CLI ishlatsangiz loyiha ildizida `npx vercel` buyrug‘i bilan boshlashingiz mumkin. Vercel hisobingizga ushbu ish davomida deploy qilinmadi.

## Netlify

Git repozitoriyni ulang: build command `npm run build`, publish directory `dist` (`netlify.toml` tayyor). Yoki `npm run build` dan so‘ng `dist` papkasini Netlify Drop’ga yuklang.

## Manbalar

- [TensorFlow.js model importi](https://www.tensorflow.org/js/tutorials/conversion/import_keras)
- [TensorFlow.js yuklash va saqlash](https://www.tensorflow.org/js/guide/save_load)
- [MNIST asl ma’lumotlari Google mirror](https://storage.googleapis.com/cvdf-datasets/mnist/)

- [Vercel build sozlamalari](https://vercel.com/docs/builds/configure-a-build)
