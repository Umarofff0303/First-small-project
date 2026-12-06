# MNIST ish jarayoni — 2026-12-06

- Berilgan to‘rtta asl fayl kod yozishdan oldin tekshirildi.
- Asl modelning TF.js yuklash xatosi takrorlandi; Keras 3 qatlam konfiguratsiyasi moslashtirildi.
- HDF5 vaznlaridan qayta eksport qilindi; original shard bilan baytma-bayt tenglik tasdiqlandi.
- HTML, CSS va funksiyalarga ajratilgan JavaScript modullar bilan interaktiv interfeys yaratildi.
- `npm test`: model o‘lchamlari, 900 136 bayt vazn va 10 ta finite ehtimol tekshiruvi o‘tdi.
- `npm run build`: faqat web resurslari `dist/` ga ko‘chiriladi.
- Brauzer testlari va yakuniy dalillar `MODEL_AUDIT.md` da yoziladi.
- Chrome integratsion testi o‘tdi: 0–9 pointer chizmalar 10/10, MNIST raw 100/100, preprocessing bilan 99/100, CPU/WebGL mosligi va tensor xotirasi tekshirildi.
- Crop avval alohida canvasga olinadi: resampling natijasi chizmaning dastlabki joylashuviga bog‘liq bo‘lmaydi.
- Console errors 0; mobil touch va retry holati o‘tdi. Jismoniy touchpad alohida sinalmagan.
