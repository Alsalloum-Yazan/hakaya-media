# WORKFLOW — حلقة جديدة بعالم أوران (أو أي عالم حكايتو)

1. **الصوت**: صوت Lily كما هو. نسخة بـ `audio/`. ممنوع أي تعديل أو إعادة توليد.
2. **تفريغ**: `pip install faster-whisper` ثم `HF_HUB_DISABLE_XET=1 python3 -I tools/asr.py <mp3> large-v3-turbo ar > asr.txt`.
   الكلمات المشكوك فيها: `python3 -I tools/asrclip.py <mp3> medium 0-3.8 23.3-29.4` (مقاطع قصيرة بموديل تاني). قارن مع ملف العالم (أسماء الأصناف).
   → `web/words.json` (بدايات الكلمات) + نص الترجمة المصحّح بـ`LINES` بالقصة.
3. **فم**: Rhubarb (`github.com/DanielSWolf/rhubarb-lip-sync/releases`، Linux zip) لكل سطر حوار بيحكيه شخص ظاهر:
   `ffmpeg -ss A -to B -i vo.mp3 -ar 16000 -ac 1 x.wav && rhubarb -r phonetic -f json x.wav` → أزحها بـA وحطها بـ`lips.json`.
4. **القصة**: انسخ `stories/sixth-class-ep01/` لاسم جديد. `shot(a, b, fn)` لكل لقطة على توقيت الكلمات؛ كل لقطة: `only([...])` للشخصيات، `setLook()`، `cam([[t,[px,py,pz, lx,ly,lz, fov, roll]],...])`، رسم الشخصيات `A.x.place()+draw(P({...}))`.
   قواعد: كل رد فعل قبل كلمته بـ0–3 فريم؛ كل لقطة ثابتة لازم تزحف (push-in)؛ بلا زوم عدسة، الكاميرا هي يلي بتتحرك؛ صدمات = `kick`.
5. (انسخ fonts/*.woff2 لجنب index.html و npm i) **لقطات ثابتة أولاً**: `cd web && python3 -m http.server 8777` ثم `node tools/shot.js 0.3,5,9 /tmp/st` ← شيت مصغّر وفحص. ما في رندر كامل قبل ما كل اللقطات تنجح.
6. **رندر**: 3 عمليات متوازية: `node tools/shot.js 0:24:30 frames` و`24:48:30` و`48:<DUR>:30` (~0.7 ث/فريم بالسحابة).
7. **صوت**: `pip install scipy` ثم `python3 -I audio/mix_sixth.py audio <vo.mp3> mix.wav` (عدّل جدول الأحداث لكل حلقة).
8. **تجميع**: `ffmpeg -framerate 30 -i frames/%05d.jpg -i mix.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out.mp4`.
9. **فحص**: مدة = الصوت، 1080×1920، blackdetect (الأسود المقصود بس بالنهاية)، freezedetect، شيت فريمات كل 2 ث، ترجمة مقروءة على حجم موبايل.
10. **تسليم**: معاينة فقط. ممنوع نشر قبل موافقة يزن الصريحة بنفس اليوم.

## قائمة فحص الجودة
- أول ثانية: الحدث (العلامات عم تنطفي) + النص الكبير.
- نفس تصميم البطل والمراقب بكل لقطة (DESIGNS ثابتة).
- التعابير مطابقة: الخوف ما بيبين ضحك، الحزن راس لتحت.
- الترجمة = كلام Lily، والكلمة الحالية صفرا.
- المؤثرات تحت الصوت، ولحظة صمت قبل الكشف.
