# Model tekshiruvi — 2026-12-06

## Asl fayllar

Kod yozilishidan oldin mavjud to‘rtta fayl tekshirildi. Boshlang‘ich loyihada `web_model/` yo‘q edi; JSON va shard ildizda joylashgan edi.

| Fayl | Hajmi |
| --- | ---: |
| model.json | 12 046 bayt |
| group1-shard1of1.bin | 900 136 bayt |
| digit_model.keras | 2 740 031 bayt |
| class_names.json | 50 bayt |

Asl `model.json` haqiqiy TF.js yuklash sinovidan **o‘tmadi**. Xato:

```
An InputLayer should be passed either a `batchInputShape` or an `inputShape`.
```

`generatedBy: Pure-Python Manual Converter`, `convertedBy: TensorFlow.js Converter Mock` deb belgilangan JSON Keras 3 konfiguratsiyasini ko‘chirgan: InputLayer’da `batch_shape`, qatlamlarda `DTypePolicy` obyektlari va Keras 3 serialization metadata bor. Bu TF.js 4.22.0 Layers formati bilan to‘g‘ridan-to‘g‘ri mos emas. "Mock" yozuvi vaznlarning soxta ekanini anglatmaydi: vaznlar alohida tekshirildi va haqiqiy source modelga tengligi isbotlandi.

`.keras` — Keras 3.13.2 arxivi: `metadata.json`, `config.json`, `model.weights.h5`. Barcha 8 inference dataset o‘qildi; shape, dtype va finite qiymatlar tekshirildi. Optimizer vaznlari inference uchun eksport qilinmadi.

## Tuzatish

`digit_model.keras` source sifatida ishlatildi. `scripts/convert_model.py` qatlamlarning inference konfiguratsiyasini TF.js mos formatida yozdi (`batch_input_shape`, oddiy `float32`, qo‘llab-quvvatlanadigan qatlam maydonlari). HDF5 inference vaznlari `web_model/group1-shard1of1.bin` ga little-endian float32 tartibida qayta chiqarildi. Barcha qatlamlar, aktivatsiyalar, padding, pooling, flatten tartibi va Dense vaznlari saqlandi. Trening bajarilmadi.

Yangi shard **original shard bilan baytma-bayt bir xil**. Muammo vaznlarda emas, konfiguratsiya formatida edi. Original fayllar almashtirilmadi.

| Xususiyat | Natija |
| --- | --- |
| Parametrlar | 225 034 |
| Vazn datasetlari | 8 |
| Vazn baytlari | 900 136 |
| Input | `[null,28,28,1]`; bitta rasm `[1,28,28,1]` |
| Output | `[null,10]`, softmax |
| class_names | `0,1,2,3,4,5,6,7,8,9` |
| Yuklash | Haqiqiy `tf.loadLayersModel`, lokal JSON + HTTP orqali `.bin` |

## Mustaqil natija tekshiruvi

Keras HDF5 vaznlari bilan convolution, ReLU, max-pooling, Dense va softmax amallari NumPy’da mustaqil bajarildi (`tests/generate_reference.py`). Bu TF.js natijasini o‘ziga solishtirish emas. Keyin birinchi **100 ta MNIST test rasmi** brauzerda shu modelga berildi.

- To‘g‘ridan-to‘g‘ri normalizatsiyalangan test rasmlarida: **100/100**.
- Katta canvasga joylash → crop → resize → mass-markaz → normalize → inference orqali: **99/100**. Bitta 4 raqami noto‘g‘ri aniqlandi.
- WebGL va NumPy ehtimollari maksimal farqi: **2.384185791015625e-7**.
- CPU fallback tekshiruvida maksimal farq: **1.1920928955078125e-7**.
- 25 takroriy inference oldidan/keyin tensorlar: **16 → 16** (qo‘shimcha audit modeli yuklangan holatda).

Bu kichik tanlanma, butun test to‘plami aniqligi yoki har qanday qo‘l yozuvi uchun kafolat emas. Trening kodi/dataset preprocessing’i taqdim etilmagan. MNIST inversion yo‘nalishi va mass-markazlash mosligi amaliy test bilan tekshirildi.

## Interfeys tekshiruvi

Playwright + haqiqiy Google Chrome, desktop 1440 × 1300 va mobil 390 × 844:

- Mouse pointer yo‘llari bilan chizilgan **0–9: 10/10 to‘g‘ri**. Bu avtomatlashtirilgan chizish sinovi, jismoniy qo‘lda sinov emas.
- Sensorli `touchStart / touchMove / touchEnd` orqali chizish va inference o‘tdi.
- Bo‘sh canvas prediction bermaydi; tozalashdan so‘ng natija va preview tozalanadi.
- Undo/redo, avtomatik rejim, tarixni ochish va o‘chirish, yordam dialogi ishladi.
- Crop joylashuvdan mustaqil, tensor qiymatlari 0–1 oralig‘ida.
- Yetishmayotgan `.bin` uchun xato ko‘rsatiladi; retry bilan yuklash tiklanadi.
- Mobil maketda gorizontal overflow yo‘q.
- Oddiy ishlashda console errors **0**, HTTP 4xx/5xx **0**. Ataylab buzilgan shard testi alohida sahifada bajarildi.
- Jismoniy laptop touchpad qurilmasi alohida sinalmagan; u mouse bilan bir xil Pointer Events yo‘lidan foydalanadi.

`npm test` va `npm run build` o‘tdi. Screenshot va mashina o‘qiydigan batafsil hisobot `test-results/` da. Ilova inference uchun tashqi xizmatdan foydalanmaydi; barcha aktivlar lokal. Vercel/Netlify sozlamalari qo‘shildi, hisobga deploy bajarilmadi.

## Asl fayllar SHA-256

```
model.json: 20ae5ad434a9381d086fdc27439badc29c6d5279b6cfc3e502035e4661254687
digit_model.keras: 0c288e2675c64ad48d7af745b7f9d80ef547c41adfad493456747710a55ad125
group1-shard1of1.bin: 1963b6e7d43eaee820855cc074c07ee1c9d7da6e574da6452f5a2822858c8d5c
class_names.json: 14a21a638a550aa3e57c4c8d12522cd74276f9c3191a8ea0644c9e31bcd14b37
```
