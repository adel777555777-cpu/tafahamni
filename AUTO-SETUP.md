# تشغيل المحتوى التلقائي: «خمّن لعبة البلايستيشن» و«توقع وش النهاية؟»

دورك تجيب المفاتيح مرة وحدة بس، وبعدها الخادم يجمع المحتوى ويحلله ويجهز الأسئلة يومياً بدون تدخل منك.
إذا ما ربطت شي، الموقع يشتغل بمحتواه الأصلي بالضبط مثل قبل.

## كيف يشتغل النظام

| الجزء | وش يسوي |
|---|---|
| **Supabase** (قاعدة بيانات + دوال + جدولة) | يحفظ الأسئلة، ويشغّل الجلب تلقائياً كل ربع ساعة لين توصل حصة اليوم |
| **IGDB** | أسماء ألعاب PS1–PS4، أغلفتها الأصلية، سنة الإصدار، التصنيف، والألعاب المشابهة |
| **RAWG** | صورة احتياطية إذا غلاف IGDB تالف |
| **YouTube Data API** | يبحث عن مقطع لعب من نفس الجهاز، ويتأكد إنه عام وقابل للتضمين ويشتغل في السعودية |
| **Gemini** | يشاهد الفيديو فعلياً: يختار 8–15 ثانية بدون قوائم أو اسم اللعبة، ويحلل المقاطع المضحكة ويكتب الخيارات، وبعدها يسوي فحص ثاني مستقل |
| **الموقع** | يقرأ الأسئلة الجاهزة فقط (ما يحلل شي وقت اللعب)، ويعرضها بمشغّل يوتيوب الرسمي |

## 1) استخراج المفاتيح

| المفتاح | الرابط | الخطوات |
|---|---|---|
| **YOUTUBE_API_KEY** | https://console.cloud.google.com/apis/library/youtube.googleapis.com | سوّ مشروع جديد ← Enable ← من «Credentials» اضغط Create credentials ← API key ← من «Edit API key» اختر Restrict key ← YouTube Data API v3 |
| **GEMINI_API_KEY** | https://aistudio.google.com/apikey | Create API key ← اختر نفس مشروع جوجل أو مشروع جديد |
| **TWITCH_CLIENT_ID** و **TWITCH_CLIENT_SECRET** (لـIGDB) | https://dev.twitch.tv/console/apps | سجّل دخول بتويتش (لازم تفعّل التحقق بخطوتين) ← Register Your Application ← الاسم: tafahamni ← OAuth Redirect URLs: `http://localhost` ← Category: Application Integration ← Client Type: Confidential ← Create ← Manage ← انسخ Client ID واضغط New Secret |
| **RAWG_API_KEY** (اختياري) | https://rawg.io/apidocs | Get API Key ← سجّل وعبّي البيانات ← المفتاح يطلع في صفحتك |
| **Supabase** | https://supabase.com/dashboard | New project (المنطقة: Frankfurt أو أقرب لك) ← بعد الإنشاء خذ **Project ref** (من الرابط أو Project Settings) و**Publishable key** من Project Settings ← API Keys |
| **SUPABASE_ACCESS_TOKEN** | https://supabase.com/dashboard/account/tokens | Generate new token ← انسخه |
| **CRON_SECRET** | — | كلمة سر عشوائية من 32 حرف ورقم أو أكثر تكتبها أنت (مثلاً من مولّد كلمات سر). لا تشاركها |

> IGDB مجاني للاستخدام غير التجاري. إذا الموقع صار تجاري لازم تتواصل معهم (partner@igdb.com).

## 2) قاعدة البيانات (مرة وحدة)

1. في Supabase افتح **SQL Editor** ← New query.
2. انسخ محتوى `supabase/migrations/20261217000000_auto_content.sql` كامل والصقه ← **Run**.

## 3) رفع الدوال (بدون ما تثبّت شي على جهازك)

في GitHub افتح المستودع ← **Settings ← Secrets and variables ← Actions ← New repository secret** وأضف:

| الاسم | القيمة |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | من الخطوة 1 |
| `SUPABASE_PROJECT_REF` | الـ Project ref |
| `CRON_SECRET` | كلمة السر اللي اخترتها |
| `YOUTUBE_API_KEY` | |
| `GEMINI_API_KEY` | |
| `TWITCH_CLIENT_ID` | |
| `TWITCH_CLIENT_SECRET` | |
| `RAWG_API_KEY` | اختياري |
| `GEMINI_MODEL` | اختياري (الافتراضي `gemini-flash-latest`) |

بعدها: تبويب **Actions ← Deploy auto-content functions ← Run workflow**. لازم تطلع علامة ✓ خضراء.

## 4) تشغيل الجدولة اليومية

1. افتح `supabase/cron.sql` وغيّر سطرين:
   - `https://YOUR-PROJECT-REF.supabase.co` ← رابط مشروعك
   - `PASTE-YOUR-CRON-SECRET-HERE` ← نفس CRON_SECRET
2. الصقه في **SQL Editor** ← **Run**.

## 5) ربط الموقع

افتح `js/auto-config.js` وعبّي:

```js
window.TFH_AUTO_CFG = {
  url: "https://YOUR-PROJECT-REF.supabase.co",
  key: "sb_publishable_..."
};
```

⚠️ هنا **publishable/anon key فقط**. مفتاح `service_role` أو `secret` لا تحطه في الموقع أبداً.

## 6) تتأكد إنه شغّال

في SQL Editor:

```sql
select * from job_log order by at desc limit 30;   -- سجل الجلب والأخطاء
select auto_stats();                               -- عدد الأسئلة لكل جيل ومستوى
select * from api_usage order by day desc;         -- الاستهلاك اليومي
```

أول أسئلة تطلع خلال ساعة تقريباً من التشغيل.

## الحدود والتكلفة (تقدر تعدلها)

كل الإعدادات في جدول `settings`، مثال:

```sql
update settings set value = '6000' where key = 'yt_units_daily';
update settings set value = 'false' where key = 'auto_enabled';  -- إيقاف كل الجلب
```

| الإعداد | الافتراضي | المعنى |
|---|---|---|
| `yt_units_daily` | 8000 | من 10,000 وحدة مجانية يومياً من يوتيوب |
| `yt_units_games_max` | 4500 | نصيب «خمّن اللعبة» منها (كل بحث = 100 وحدة) |
| `gemini_calls_daily` | 60 | أقصى طلبات Gemini باليوم |
| `gemini_video_sec_daily` | 21600 | 6 ساعات فيديو (الحد المجاني لروابط يوتيوب 8 ساعات) |
| `mr_target_per_platform` | 500 | الهدف لكل جيل |
| `clip_target` | 1000 | الهدف لتوقع النهاية |
| `report_threshold` | 3 | عدد البلاغات من أشخاص مختلفين اللي توقف السؤال |
| `clip_min` | funny 7، surprise 7، confidence 0.9 | شروط قبول السؤال |

- ما فيه أي خدمة مدفوعة مفعلة. إذا مفتاح Gemini على خطة مدفوعة في Google، الحدود فوق هي اللي تحميك.
- بالحدود المجانية: تقريباً 30–40 لعبة يومياً و15–30 سؤال «توقع النهاية»، يعني الوصول للأهداف ياخذ أسابيع.

## وش يصير تلقائياً

- **منع التكرار:** ما تتكرر لعبة في جيلين، ولا تتكرر ألعابك الأصلية، والأسئلة اللي انلعبت ما ترجع إلا بعد ما تخلص الباقية.
- **فحص الروابط** كل 6 ساعات: أي فيديو انحذف أو صار خاص أو منع التضمين أو تقيّد بالعمر، أو غلاف تالف، يتوقف سؤاله، واللعبة ترجع للطابور عشان تنجلب بمقطع ثاني.
- **أثناء اللعب:** إذا مقطع ما اشتغل، يتبلّغ عنه وينحط سؤال بديل فوراً.
- **البلاغات:** زر 🚩 بعد كل سؤال تلقائي (غير مناسب / الإجابة غلط / ما يشتغل).
- **مستوى الصعوبة** في «خمّن اللعبة»: مختلط، سهل، متوسط، صعب. ألعابك الأصلية محسوبة «متوسط».

## ملاحظات مهمة

- **عنوان الفيديو في يوتيوب:** المشغّل الرسمي ممكن يعرض عنوان الفيديو لثواني (خاصة أول التشغيل أو وقت الإيقاف)، والعنوان غالباً فيه اسم اللعبة. شروط يوتيوب تمنع تغطية المشغّل، فما غطيناه. اللي سويناه إن المشغّل ما يظهر إلا وقت المقطع وينشال مباشرة بعده.
- كل النصوص والأزرار في الفقرتين تنعرض تحت المشغّل، مو فوقه.
- ما فيه تحميل لأي فيديو: كل شي يشتغل من يوتيوب نفسه، وعنوان الفيديو ينمسح من قاعدة البيانات بعد التحليل.
- راجع شروط يوتيوب للمطورين بنفسك قبل ما تنشر: https://developers.google.com/youtube/terms/developer-policies
