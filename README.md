# Wortanker · A2.2

تطبيق مستقل لحفظ كلمات **Netzwerk neu A2.2** (الفصول 7–12) بأحدث طرق التعليم، مش مجرد تقليب كروت.

**المحتوى مأخوذ من مشروع** [deutsch-a2-learning](https://github.com/attiazaghloul/deutsch-a2-learning): نفس الكلمات، الشرح الألماني، الترجمة العربية، الجمل، والصور.

**رابط التشغيل بعد تفعيل Pages:** https://attiazaghloul.github.io/wortanker/

## ليه الطريقة دي أحسن للحفظ؟

- **استرجاع نشط (Active recall):** تكتب الكلمة أو تختار المعنى، مش بتقرأها وبس.
- **تكرار متباعد FSRS-4.5:** الكلمة الصعبة بترجع بدري، والسهلة بعد أيام.
- **ترميز مزدوج:** صورة + نطق ألماني + جملة + عربي.
- **تدريب أداة التعريف:** der / die / das لوحده.
- **مطابقة الصورة بالكلمة** ومزج المواضيع عشان الصعوبة تفضل مفيدة.

## المحتوى

- 823 كلمة من دروس A2.2
- 794 كرت بصورة
- 36 تعبير جاهز من الفصول
- تقدمك محفوظ محليًا في المتصفح

## التشغيل محليًا

```powershell
python -m http.server 8765 --directory .
```

ثم افتح `http://localhost:8765`

## الاختبار

```powershell
node tests/learn.test.js
```

ولفحص كل الشاشات في Chrome:

`http://localhost:8765/?selftest=1`

## إعادة بناء البيانات من المشروع الأصلي

لو حدّثت `deutsch-a2-learning`، حط نسخة منه بجانب المجلد وشغّل:

```powershell
node scripts/build-data.js
```

## النشر

من إعدادات الريبو:

1. افتح [Settings → Pages](https://github.com/attiazaghloul/wortanker/settings/pages)
2. Source: **Deploy from a branch**
3. Branch: `main` / folder: `/ (root)`
4. احفظ. الرابط هيظهر هنا: https://attiazaghloul.github.io/wortanker/
