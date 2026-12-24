/* =====================================================================
   لعبة: تحدي الحروف 🔤 (نسخة الحروف الذهبية)
   فريقين (2 أو 3 لاعبين لكل فريق، بنفس العدد). 3 جولات، كل جولة لها شبكة 3×3 فيها 9 حروف
   تظهر للكل بنفس اللحظة، ومنها حروف ذهبية (+10 عن كل مرة ينكتب فيها حرف ذهبي: مرتين = 20، ثلاث = 30).
   الكلمة لازم تتكوّن من حروف الشبكة بس، ويقدر يكرر أي حرف موجود فيها، وتنقبل كلمة من حرفين لو كانت صحيحة.
   التصحيح آلي من قاموس دقيق (games/kit/ltr_words.txt)، وفيه خيار إن الهوست يقرر الكلمات الغريبة.
   النقاط تنحسب دائمًا من حالة الكلمات (ما تتراكم)، فما تنحسب كلمة مرتين أبد.
   ===================================================================== */
(function(){
"use strict";
/* r102: المبالغ بالدولار */
const M$=p=>{const T=window.TFH_MONEY;const r=T?T.rate("ltr"):1;const v=Math.round(Math.abs(+p||0)*r);return T?T.fmt(v):String(v)};
const N=window.NET,X=window.TFH;if(!N||!X)return;
const {esc,n,TC,teamName}=N;
const RN=["الجولة الأولى","الجولة الثانية","الجولة الثالثة والأخيرة"];
const DURS=[30,45,60,90,120];
const PPG=10;
const cr=k=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%k};
const GRIDS=["اتعكلمنوي", "ابدعلمنهي", "اترسكمنهي", "ابتحركلمي", "اتدرقمنوي", "ابتدرسعني", "اتجرعلمهي", "احرسلمنوي", "ابركلنهوي", "ابرسقلمهي", "ابتسقلنوي", "اتحقلمنهي", "اتدرسكلوي", "ابدرعكموي", "اجدرعلنوي", "ابتجمنهوي", "اجسعكلمنه", "ادسعقكلمي", "ابتعقكلمه", "اسفكلمهوي", "اازكلمنهي", "ابتدرشمهي", "ادرشكلمني", "ابتجدعكلي", "اترسعفموي", "تدسعمنهوي", "ابسضكلمني", "اتدعفقمهي", "اتخدكلمهي", "ادرسطعمهي", "ابترفقكني", "ادرلمهويي", "اتجرسفلني", "ابجدرنهيي", "اتجحدعمني", "اتحدسعلمه", "بترعقلمني", "اادسكمنوي", "ااتحسكلمن", "ابجدقلموي", "اسعفلمنيي", "تحسعقلموي", "ابرشصعنهي", "اابرفمنهي"];
/* القاموس مضغوط: كل كلمة = رقم (كم حرف تشارك اللي قبلها) + باقي الكلمة */
const DWC="0اامل3ن2نت4م1با3ه2ت3عد5ي3هج3ي2د3و3ي2راهيم3ه3يل2عد4ه4ي2ق3ي4ت4ه2كر3ي2له3يت4س2ن3تك4ه4ي3ك3ه4ا3ي2ه2و3س3ك3ه3يك2ي3ض3ع3ك3ه4ا1تالم2بع4ني3ول2جه2حب3رك3كم3مل2خلي3يل2دخل3رب4ك4ي5ن2رك4ني4ه5م4ي5ه3ون3ي4د5ون4ن2سال3مح4ع2عجب3رف5ي3لم5ون5ي6ن3ني2فق4د3هم2قبل3دم3ول5ين2كلم2لقي3ك2م3رن3شي3كن3ني2نفس2ود4ين3سل3ق3لي2ي3ه1جب3ت3ر4ني3ني2تمع2د3ك3ه2ر3ب3ت3ه3و3ي4ت2عل4ك4ه5م4ي2ل3ب4ي3س4ي3ك4م3ه4م3ي2مع3ل2نبي5ه3ي2هل2وبه2يب4ي3د1حب3ت3ك4م2ترم5ك3مال4ل2د3هم3ي2س3ن4ت5م2كام3م2ل3ام5ك3ق3م3ي2مد3ر3ق3ل4ه3ي4ك2ول1خت3ك3ه3ي2د3م4ك2لد2ي3ك3ه1دت2خل4ت4ه4ي2ر3ت3س3ك4ت3ي2ع3ك3م3ه3و4ك3ي2فع4ي2ق2له3ي2م3ان3ر2ني2ويه2ي3ت3ر3ل3ن1راني3ه4م4ن2بح3ع4ه4ين2تب3دي5ه3فع3كب3ي2جع4ي3ل3و4ن2حب3ل4ي2د3ت4ك4م4ني4ه4ي2سل4ت5ك5ني4ك4ني4ه5م4ي3م2فع4ي2ك3ب4ي3ل2مله3ي2نا3ب3ي2ه3ا4بي3م2وع3ن2ي3ا4ن3د4ك5م4ه5م3ك4م4ه3ني3ه4م1زال4ه2ل2مه2يل1سات3ل4ك3مح5ك2بق2تحم3در4عي3ريد3عد5ي4مل4يد5ر3قيل3لقي4م3مر5ي4ع5ي2جل2د3ي2ر3تك4ي3ع4ت4ي3ق3ه2عد3ي2ف3ل3ه3ي2كت3ن2لاك3حتكم5نا5هم4ه3م3وب5ي2م3ا4ك3ح4ي3ع4ت4ك4ني4ه4ي5ني3ك3ه3ي4ه2هل3م2وا3د2يا3ر3طر3لتك4ك4ه1شبه2تري3م2د2رب4ي3ت2عر3ه2ك3ر2لي2م2هد3ر2ير1صبع4ي2ر2عب2نع2يب1ضمن2ن1طرد2ير1عبر2تبر3رف5ي3قد5ه4ل3مد3ن4ي2جب4ت5ك4ك2د3ت3ك4م3ه2رف2ط3ه4م3ي4ه5م2قد2لق3م4ك4ني4ه4يني3ن4ت3ي2مده3ق3ل3ي2ني4ه2ود2ي3د4ه3ش3ن4كم4هم1فتقد5ه2سر2عل4ي3ي2ق3د2كر2لت2هم4ت4ك2وت1قبل4ك2تحم3رب5ي3ل4ك4ني4ه5م2در3م4ه2ر3ب2سم3ي2ع2ف2ل3ع4ت3ه2م3ت2ود3ل3م3ي2يم1كاد3ن4ت2بر2تب3ر2د3ت2ره2س3ب3ر3ل3يد2ل3ت3م3نا3ه4ا2مال3ل4ت4ي2ن3ت2ون2ياس3د1ما3كن3ل3ن3ه2تحان3لاك4ك2د2ر3ا4ه3ت4ك3ك3نا4ي3ه4ا3ي2س3اك3تعد3ح3ك4ت5ه4نا4ه4وا4ي3يه2شي2ضي2ك3انيه3ن2ل3ك4ه5ا3نا3ي2ن3ا3ت3ح4ك3ع3ه3ي4تك4ه2ه3ا3لني2وت3ر4ك4ي2ي3ال3ر4ه3ل4ي3ن4ه1نا3ديك3س3ل3م2ت3به5ي3قل3م4ا4ي3هي3ي2جب4ت3ح3ل4س4و3و3ي2د3رو4ي5ه3م3ي2زال3ل4ه4ي2س3تي3جه3ه3وا3ي2ش3ر2ضم2عم2ف3جر5ت3ق4ت3ك3ه3ي2قل4ب5ت2ك3ر3سر3م4ا3ي2م3ا2ه3ا4ر3م4ا3ي4ار4ت2وي2ي3ا3ق4ه1هتم2ديي2رب4ي2ل3ا3ك3ي2م2ناك4لك3يك2و2ي1وان2بري2تريد3علم3يس2جه3ي2د3ري3ي4ن2ستن3ع2عدك2ف3ر2قن2ك3د3ي2ل3د3ي4س4ف4ك4ه2من2ن3ي4ل2ه2ي3ن1يا3ك3م3ن3ه2بدو2جب2د3ن3ي4هم2ران3ين2س2عجبك3ني2ك2ما4ن5ك3كن3ي2ن3ما2ه3ا3م4ا2وجد0بات3ريك3ي2د3ره3ي2ر3ت3د4ه3ع4ه3ك3ني3و4ن3ي4ت4س2س3رع4ه3م4ك4ه4ي2ش2ص2ع3لي2ق3ل3ه3ي4ه2ك3ر3ل3مله3و2ل3تحرك3حكم3دم3رقم3سر5قه4كن5ين4ن4ير3عد4ين3قدوم4سم3ك4ره3م4تعه4ر5ح5ه4عني4يه3ندم3وقت4ن3ي4د4ه4وم2م3ان5ه3ر4ك4ه5ا3ك3ور3ي2ن3ك4م4ي3ه4ا4م5ا3ي2هر2ول2ي3ام3س4ه3ع4ه3ه1تاكيد3مين2حريك3ميل2دمير2رك2عديل2لك2ناول2وجيه1جد3يه2عل2هد1حار3ل2ر3ي2كم2ل2مايتك3ل2ياتك1دا3ت4ه4ي3يه2ت2ر3جه2ل3ا3ه2م2وار4م3ر4ي2يع3ل4ه3ن4ه1رات3د4ي3س4ه4ي3عه3ند3يس4ك4ي2ت2ج2د2ساله3م2عايه2فق4تك5ي2قم3يه2كان3ه2لين2مته5ا3ي4ل2هان2ودي3ك3يه2ي3ا4ن3ت4ا3د4ج4ك4ي5ه3س3ك3م3ن3ه3يه1سام2ر3قه3يه2عر2كين2لام2ن2وال2ياره1شارع3ن4ه4ي2ده2ر3ه3ي4ه2ع3ر3ه2هر1صري2نع1عالم3م3يلتك5ه2ت3ها2د3ك3م4ا3ه4ا3ي2شر4ه2صا2قلك4ي2لاقه3م2مر4ك3ق3ل4ك4نا4ه5ا4ي5ه2نايه2يد4ا4ه3ن4ه1فارق2ريق1قاتل3يك4مه2تل4ك4نا4ه5ا5م4ي2ر3ه2سم2ع3ه2لم2ول2ي3ت4نا3مه3نا3ه1كاس3مل5ه2ت2ره2ل3ا4م5ي3تا3مات4ه2م3ا2ونه4ي2ي3ت3ن1لا3د4ك4ي3ك2جيكا2د3ك3نا3ه4ا3ي2و3ك3م3ن2ي3د3ك3ن3ون1ما3ل2دي4نه2عدل3ني2قتل2كان2ن3تهي2وت3عد1نا3ت4ي3يه2ت3ي4جه2د2س2شر2عم2قل2ك2ما2وا3ك2ي3ت4ه3ه1ها2جوم2م3ا2ن1والدي2جه4ي2د3ي2را3ك3ن2س2عدي2ق3ت4نا4ي2كر2ل3ا4يه3ي4ن2م3ان2ن3ي2يل1يان4و2ت3ا3ر3ك3نا3ه4ا2د3ك3ه3ي4ه2ر3ت4ا3س3و2س3ت2ض2ع3ت3ه4ا2ل3ت2ن3ا3ت3ك4م5ا3ما3ه4ا4م5ا3ي2وت4هم3م2يه0تابع4ه4ي2ج3ر3ير4ل2ديه2فه2كد4ي3سي3ل4ه4ي5ن3يد2ليف2م3ر3ل3ه3ي4ن2ن3ك2هب3يل2و3ن2يسون3لور3ه1با3دل3ع3لي2دا3ي4ل4ن2رد3ع3يه2عد2قوا3ي4ن2كي4ن2لي4ن2ني2ول2يع3ن1جار4ه4ي5ه3ه4ل4ي2ب2د3ني3ي4ن2را3ي2عل4ك4ه5ا5م4ي5ه2لب4ي3س4ي5ن2مد3ع4نا3يد4ع4ل2نب3ي2يب3د1حارب2ب3ك3ي2دي2رك4ي3يك2س3ن2كم4ي3ي2ل3ق3م4ين2مل4ه5ا4ي5ن3ي4ل4ه2ول3م3ي4ل2يا3ه1خدم2لي2يل4ه1دافع2بر3ير2خل4ي2رب4نا3س4ين3ك3ي4ب4ن2ع3م3نا4ي3ه4ا4م3و4ني4ه3ي4ن4ه2فع4ه4ي3ق2ق2ل3يك2مر3ير5ه6ا2ور3م2ير3ن1راب3جع5ي3قب5ني3ك3ني3ه4م4ن3ودني2بح3يه2جع3مه2حل4ي3يب2د3ي4ن2سل4ي3م2فع2قد2ك3ب3نا5ه4ي3ه4ا4م3وا3ي4ا4ب2مي4ن2ه2و3ا3دي3ق4ني3مان3ن3ي2ي3ب3د4ان4ك4ن5ا4ه5ا5م4ون3س3ش4ا3ك3ن4ا4ه3ه4ا1ساعد5ني5ه3فر3ل4ني4ه4ي5ن3وي2بق2جل3يل2دي2ر3ب3ع3ني3ي4ب2ع3دني3ه3ون3ي4ن2كن2لق3م3يم2مح4ي3ع4ني4ه5ا4وا5ن4ي5ن3ي4ه5ا2نح2وق3يه2ير1شابه3د3هد5ي2به2رب4ه4ي2م2هد2ي3ب3ر1عابير3دل3قب3ل4ج4ي3مل5ني3ني3ون2ب3ر3ير2جب4ك2د3ني3ي4ل4ن2رف4وا4ي3ي4ف2قب4ه5ا3د3يد2لق3م4ان4نا5ي4ه4وا5ن4ي5ن3ن3يق4م5ك2مل4ان4ه4ون4ي5ن2ني4ه2ود4ي5ن2ي3د3س4ه3ن1فادي3هم2جر3ير2سر3ير2قد4ه5ا4ي2كر4ي5ن3ير2هم4ي2ي3د1قابل5ني5ه5ي3رن3عد3ل3وم2بل4ني4ي5ن3يل2در4ين3م4ا4ه4وا4ي3ير4م5ه6ا2را3يبا2سم3يم2ع2ف3ي4ن2ل3ب3ع2م2نع3ي4ا4ه2ود4نا5ي4ين3ل4ي5ن3م4ي5ن3يم2يم1كاد2بر3ير2ره4ني4ين3يم2سر2ف3ي2لم4نا5ي4ي2مل3ن2ن2ون4ا4ي3ين1لاحق5ني3عب2بس4ين2حق2د2عب4ي5ن2ف2قوا3ي4نا2ك2مح3س4ه5ا4ي3ع3يح2و3ح3م4ني1مارس5ين4ين3سك5ي3لك3نع5ي2ر3د3ين2ساح3ح3ك4ي2شي2كن4ا4وا2لا3ك4ه5ا4ون4ين3ي2نح3ع3ي2هل4ي2ويل4ه2يل1نادي3سب3ل3م4ي3ول5ي2بيه2جب3ح3و2حي2دم2س3وا3ي4ق2فجر3س4ي3ق2قل4ب2كر3سر2م3و2هار3ي2وي1هاجم3ني2ب2دا3ر3ف2رب4ي3يب2م3س3ني1وا3جه3م2ب3ي2جب3ه3يه2حي2د3ي4ع4ن2رك3ي4س2سيع2فر3ي4ر2قع4ي3يع2ك3د3ر2ل3د3م4ك4ني3ي4د2م3اس3ن2ني4ا1يار2د2س3ا2ك2لك2م2ن3ا0جاب3ي2د3ه3ين2ر3ي4ت4ه2س3تين2ف2ك2لس4ه4ين2م3ع4ه4ي5ه2ن3ب4ه4ي5ه3يت2هل2يع4ه4ون1بار3ل3ن4ه2ل2ن1حيم1دا3ر3ل2تك3ي2ران2ك2ه2ول4ي3ي2ي3ا3ر4ه3ه1را3م3ه3يم5ه2ب3نا3ي2ت2س2عات3ه2ه2و2ي3تا3ده3س3مه3ن3يه1ستن2ر2م3ك3ه4ا1عل3ت4ك4ه5ا5م3ك3نا4ي3ه4ا4م3وا3ي2ه1لب3ت3ك2د3ك3ي2س3ات3ت3نا3ه2ي3د3ن1ماعتي4ه4ي5ه3ل4ك2ع3ت3نا3ه4ا3يه2ل3ه2يع4ا4نا4ها3ل4ا5ت4ه1ناح3يه4ي5ه2ب3ا2دي2رال2س3ي4ا2ه2وب4ا3د2ي3ف3ه4ات1هد3نا3ي2نم1وا3ب3ل3ن4ب2ب2د3ا3ي2عا2ل3د3ي4ا5ن2ن3ا4ه3ي2ي3ن3ه1يب3ك3ه3ي2ت3م2د3ا3ه3ين2ر3ان3ي2س2ف2ل2م3ا2نا2وب0حاجتي2د3ه2ر3ب4ت3س2سم4ه3ه2كم2ل3ا4ت3تك4نا4ه4ي3ك4م3ما3نا3ه3ي2مل4ا4ه3ي2ن3ت3ه2ول4ي1با3ت2ر2ك2ل3ي2ي1تما2ي1جم1دا2س2ه1را3س3ك2ب2س2ك3ات2م2يتك1سان2م2ن3ا2ين1قا2ل2ن3ه2ه2ول2ي1كم3ت3ي2يم1لا3قه2ت2ق3ات3ت3ه3ي2م3ا3ت3ك3نا3ه3ي2ها2و3تي3ي2يب1مار3س3قه3له3يتك5ه4ه2دا2قي2ل3ت4ك4ه3ك3ه4ا2ي3د3ه1وار3لي2ت2ل3ت3نا3ي1يا3تك5م4ه5م3ل4ه3ه2ل3ه2ن3ما3ها2ه2وان0خاتم4ه4ي2دم4ك4ه2ل3تك4ي3د3ه3ي4ه1تم1دم3ات5ك3ت4ك4ه4ي3ه1لت2يه1يال4ك2مه0داخل4ك4ه4ي5ه2ر3سي3ك3وين3ين2ع3ي2فع4ت3ي4ه2ك3ن2ل2م3ت3يان2ن3ا3ي2ون2يره3م4ا4ه1بي1خل3ت2يل1راجه3ستك5ي4ه4ي5ه3مي5ه3يه2ب2ج3ه2س3ا3ت2ع2وس2ي3ك1عا3به3ره3ني3يه2ت3ني2ك2م3ك2نا3ي2ه3ا3م2وا3ت4ني4ه4ي3نا3ه3ي2ي3نا3ه4ا4م1فاع4ي5ه2ع3ت4ه3ه4ا1قات2ه1كتور1لتا2ك2هي2و1مار3يي2ت2ج2ر3ت3وا2ك2ه3ا2وع3ي4ه2ي3ه1هاك1وار3عي3م4ه3ير4ك2ت2ر3ا4ت4ن3ك3ن4ا3ه4ا3ي4ات5ن4س4ن4ه2ق2ك2ل3ار3ه3ي4ه2م3ا2ن3ا3ك3ه3ي2ين1يارهم3ن4ا2ب2ر3ك2ف2ك2ل2ن3ا3ك3و3ي4ه2وك3ن0راب3ع2ت3ب4ك4ي3ك3ني3ه2ج3ع4ت3و2ح3تك3ل2ديو2س3ك3ل3ه3ي2ش2عي2في2قب4ه4ي3ي4ه2كب2م3ون3ي2ن3د3ي2ه3ا3ب3ن4ت2ودتني4ني2ي3ت4ك4م4ه5م3حتك3د3س3ع4ه4ون3ك4م3نا5ه3ه4ا4م3ي1باعي3ه2ح3ت2ع2ما2نا2ه2ي3ع3كا1تب3ه1جال4ه4ي2ع3ت3ه2ل3ا4ن3نا3ه3ي4ن1حب2ل3ات3ت4ك4ي3وا2م2يل4ك3م1دك2ه2ي3يه1سالتك5ي4ه3م3يل5ك2لك2م3ت3ه4ا3ي4ا4ه2ول3م4ات1شيد1عاه3يه2ب1فاق4ك4ي2ع3ت2يع3ق4ك1قبتك4ي3ه2م3ه4ا3ي4ه2يب1كاب2ب3ت4ي2ل3ه2ن2وب1ماد4ي5ه3ل2ح2ي3ت3ه4ا1هان3ين2ن2يب1واد3يه2ب3ن3ي4ن4ه2تين2ج2ح3ي2د3ني3ي2س3ل3ي4ا2عك2ك3ي2ل3ي2ما4ن5سي5ي3ي2ن3الد3دا3ي2ي3ا3تك4نا3دك3ه1يا3ح3سه3ن2ب2ج2ح2د2س2ش2ف2ك2مي2ن3ا3ي4ه0زاك2ل1لنا1مان2لايك5ه2ن3ي4ه2يل4ك4ه1يك2ن3ا3ه0سابق4ه4ي2تحمل3دبر3رك5ه3كلم3مكن3ولي3ي2جري3عل5ك5ه2حر3ل3ه2دتي3ع4ك3ه3ي2ر3ت4دي3حل3د3فع3ق3ه3ي4ك5م2عتبر4رف4ني4ي5ن3د4ت5ني5ه4ك4ني4ه3رف3طي5ه3قد3لم5ك3مل3ه3ي4د5ه2فر4ت3عل3ل4ه2ق3بل3تل3دم3ك3ه3ول3ي4ك4م4ه2كل3نه3ون2ل3ب3ت4قي4ك4ني4ه3قي3ك3م4ه4ين3ني3ي2م3ا3ت3حني3ر3ضي3نحك3ه3وت3ي2ن3ال4م3تا4قل4هي3دي3ضم3هي2هتم2و3د2يق3ل1باق2ت2ع2ق2يل4ه1تار4ك3كل3نلي2بدا3قي5ن2جري2حل2راه3ه3ي4د4ن2عرف3لم3مل3ود5ين3يد2في2قابل3بل3ع3ول5ين4م2مر2نال4م3دم3فجر2ه2ودي3رم4ي3ن2يفن3ل3ن1جاير2ل3ات3ت3ك3ه2ن2ين1حر3ي2ق1دني2ي1را3ح4ي3ويل2ب2ت2عان3ه2ق3ه4ا2ك2نا2وال5ك5ي2ي3ع4ا4ه3ه1عادتي4ه2دت2ر3ه4ا2يد4ا5ن4ه4ون1فر3ي2ن1كان3ي2ب2ته2ر3ان5ه2ن3ي4ه2ه2وت4ي3ن2يب3ر3ن4ه1لاح4ا4ك4ه4ي3م4تك4ه4ي2ب3ي4ه2فا2ك2م3ت2ه2وك4ه4ي3ن2يم4ان4ه1ماع4ك4ه4ي2ح3ت4ي3نا3وا2ر2ع3ت4ني4ه5ا4ي3نا3ه3وا2ك3ه2وك2يت3ر3كه3ن4ه1نا3تي3كل2بدا3قي2ت3رك3قابل3كلم3ولي2جري3عل2حاول3ت3ل2دات2راك3حل3ي2علم3مل3ود3يد2فعل2قتل3ول2ك3مل2لتقي2مضي3وت2ه3تم2و3ات2ي1هل3ا2م1وا3بق3ر3ك3ل4ك4ه4ي3ن3ه3ي4ل2د2ر3يا2ف2ق2ك3ي2ل3ي2ن3ي2ي3ا3ت3ر3فت3ه1ياتون3ج3دتك4ه3رتك5ه4ه3ق2بدا3قون2تحول3رك3م4كن2جار2حاول3ل2د3ات3ك3مر3نا3ه3وم2ر3ا3تك3حل3ك3ه2طر4ه2عرف3لم3مل3ني3ود2ف3عل3ك3ي2قان3تل5نا5ون3دم3ع3ول4م2كلف3ون2ل3ا3في3ي4ن5ا2ما3ت3ر3وت4ر4ن2ن3ا3تقل3ضم3فجر3ما3هار2هتم2ول2ي3ا0شاب3ه2رب3تي3ع3ك3لي3ه2عر2ك3ر2مل2ن3ك3ه3ي2هد4ت5م4ي2ي3ع4ه1به2يه1ده1راب4ي3يه2ب3ت3نا2عي4ه2يان3ك1عار2ب3نا3ه3ي4ه2ر3نا3ه4ا3ي1كر3ا3ي2ل3ي1مال2ل1نيع4ه1هادتي2د3ت2ر3ا4ن3ين2ي3ر1يب2ت3ا2ر2ك2ل3ا2م2ن0صار2نع4ه2يب4ه1بري2ي3ا1راع1عب3ا3ه1ناعه4ي5ه2ع3ا3ه4ا1يانه0ضمان2ن0طار3ي4ه2ير4ه1را2د3ه3ي1عام4ه4ي2م3ه4ا1يار2ر0عابد3ر4ه2تقك4ي2جل4ه2د3ت3ل4ه3ه3ي4ه2ر3ف3مه3ي4ه2ش2قل2ل3ج4ت3ق4ه3م4ك4ه4ي5ه3ي4ه2م3ل4ه3ه3ين2نت3ي4ت2هر2ود2يد4ه4ون3شه3ق3لتك5ه4ه4ي1باده3ره3س2د3ه2ر3ت3نا2قري2ور2يد1تبه1جب3ا2ل3ات3ه2يب1دا3له2ت3ي2سه2ل3ا2م2ن3ا3ي2ه2و3اني3ك3نا3ي2ي3م4ه1راك3ه2بات3ه2س2ش2ف3ت4م4ي3وا2ق2وس2يف1ساك3ه3ي2ل2ي1شان2ب2ر3ه3ين2نا2يره3ه1صا3به2بي4ه2ر2يب4ه3ر1طر1فوا1قاب2ب3ه2د3ت3ه2ل3ك3ه4ا3ي4ا2ول2يد1كس1لاج4ك4ه4ي3قتك5ه6م4ه3م4ه2ب3ه2ق3ت2كه2م3ت4ك4ني4ه4ي3ك3نا4ي3ه3وا3ي4ه2ه2وم2ي3ا3ك4م5ا3نا4ي3ه4ا4م5ا4ن1ما3ل2ت3ك3ي2د3ا3ه2ر3ك3ه4ا3ي2ق2ك2ل3ا4ت4ق5ه4يك5ي3ت4ه3ك3نا3ه4ا3وا3ي4ا5ت4ه2ن2ه2ود2ي3د3ق4ا4ه3ل4ك4ه4ي1نا3صر3يه2ب2د3ما3ه4ا4م3ي2صر4ي5ه2ف2ق3ي2ك3م4ا2ه3ا3م4ا2وه2ي3ت4ه3د4ا4ه3ف1هد1والم3مل2د3ا3ته4ي3ه3ي2ن1ياده3ر3ن2ب2د2سي2ش2ن3ات4ك4ه4ي3ك3ه4ا3ي2وب3ن4ك4هم0فات3ك3ن4ي2ر3س2س2عل2قد4ه2ل2ن2ي3بر3ده3ق4ه1تاك3ه3ي2ي3ان3ه1جر1رانك2س3ان2ع2ق3ا3تي2ن3سا4ي3ك2يق4ا4ك4نا3مان1ستان5ي1عل3ا1قد3ته5ا4ي2ير1كر3نا2ل1لا2م2ن2و2ينت1ما2ك2ن2ه3ا2ي1ني1هل2م3ت4ي3ك3نا3ي2و2ي1وات4ير3كه2ت2ر3ا3ت3ست3ي2كس2ل1يتو2جاس2ر3ا4ن3جل3وس2س3ك2ك3م2ل3م4ا4ك4ي2م3ا2ن3ا3س3ي2ه3ا2ينا0قابل4ت5ك5ه6م4ني4ه4ي2تل4ه2د3ر4ون4ين3م4ه4ون4ين3ه2رب4ت4ي3ي2س3م3ي4ه2ع3ده3ه2ل3ب3ت4ه3ه3و2م3ت2وم2يد4ك4ه5م3م4ه1باله2ر3ه2عات3تك4ي3ه2ل3ا3ت4ني4ها3ك3نا4ي3ه4ا3ي2و3ل2يل4ه1تال2ل3ا3ك3نا3ه4ا4م3وا3ي1دامي2ت2ر3ات5ي3تي3نا3ي2م3ا4ي3ت4ه5ا3ك3نا3ه4ا3وا3ي4ك4ن4ه5ا2وم4ي2يس3م4ه1را3به3ت2ب2د2ع2ن2ود3ن2يب4ا4ك4ه3تنا3ه1سم3ي1في1لب3ك3ه4ا3ي4ه2ت3م3ه4ا3ي4ه2عه2م2نا2ه3ا2وب4نا2ي1مار2ت3ي2ر2نا2ه1نابل3ه2وات1وات3د3ي4م2تنا3ي2دي2س2ل3ت3ي2م3نا3ي2ي3ا1ياده3س3م4ك2د2ل2م3ته5ا3ه2ود0كاب3ل3و3ي2ت3ب4ه3لين2حلي2د3ت2ر3ت3ل4و5س3من3ن3ي4ن2س3ا3ل3ي4ن2ف3ري3ه3ي4ه2ل3ب3تي3ي4ن2م3بل3ل4ا4ه3ي2ن3ا3ت4ا3ه4ا4م3وا3ي2هن2ي3د3ل4ا3ن1بار2ح2د2ر3ت3نا3ي2ير4ا4ه1تاب4ه4ي2ب3ه4ا3ي2في2ل3ه2يب1دت2مات3ه2نا2ه1راب3ت3مه2س3ي2م2ه3ت2و3س2يس3شنا3م4ه3ن3ه1سب2ر3ت2لاح2ور3ل1عب1فاله3يه2ريق2ي1قايد1لا3ب3م4ه5ا4ي3نا3هما3وس3ي2ب3ه3ي2تا2ف3ه2م3ا4ت5ه5ي3ته4ي5ن3ني3ه2نا2ه3ا3م2وي2ي3ا3ف3نا3ه4ما3و1ما3ل3ن2ن2يات3ن3ه1نا2ت3م4ا3ي2دا3ي2ز2وع2يسه1هف1وان2ب3ا3ر4ا3ي2د3ي2را3ت3ي4ا4ن2س3يله2لا3ي2م3ه2ن3ت3ه4ا3ي2ين1يان2ت2د2را4ن3ت2س2ف3ما3ن2ل3ا3ر3و4ا2م2ن3ت2ه0لابد3عد3نتي4ي3ي4ك2تكن3مكن2جد2حد4هم3ق2ختي3ي4ك2دن2ري4ك2زم2شي2عب4ه4ي5ن3ود2قدم3وم2كون3ي2م3ر4ك4ه4ي3ع4ه3ك3ي2ن3ا4س3ك4م5ا3ه4ا4م5ا3ي2و2ي3ام3حه3ق4ه3ن1باس3قي2دايه2س3ت2قيه2ن2يت4ك3ع1تاكيد3مين2بدا3قي2جد2ر3ك3ي2عقب2فجير2قوم2كن3ون5ي2و3ك3نا3ي1جامعه2ريمه2مع3يع2نه1حد2سن2ق3ت2م3ايتك6ه5ه2ن2وم2ياتك4ه3ن3ه1خدمه1دعم2وره2ي3ك4م5ا3نا3ه4ا4م5ا4ن1راسك2بما2عايه2كوب2ويتك4ه1زم1ساعه3ن4ك4ه4ي2ت3م4ا3ه3ي2رقه2ماع2ن3ا3ه3وات2وف2ياره1ضمان1عام2ب3ت4ك4ه4ي3نا3ه2دم3ه2ق3د2نه2يد3ن4ه1فت2هم1قاح3يك2ب2د2سم2مه2وا1كان4ت2تابه2ره2سب3ر2م3ا3ه2ن3ا3ت3ه4ا4م5ا3ي2ون4ه5ا4ي2ي1ما2تابعه3جر2ح3ه2ده3ي4نه2راقبه3ه2س3اعده4فه3ت4وي3ه4ا2كان3تب5ي2ن3ع2وت3قع1نا3دي2بدا3قي2جد2دع2ر3ي2سمع2شر2عد3ود2فس4ي2قم2مضي2هرب1ها2م3ا2ن3ا4ك2و1وت2جان2ح2رد3ي4تا4ن2سي4ا2ف2قا3ت2ك3ا3س3ي2م2ن3ا3ه4ا3ي2ي3س1يا3ن2ت3ك3م4ان2جد2دي4ا2ره3وي3ي2زا2س3ا3ت4ر3و4ا3ي2ش2عود2ف3ي2قوم2ك3تر3س3ن3ون2م3وت4ن2ن3ا3ج3دا3ش3ك4س3ه3ور3ي2ه2وم3ن2يم4ه0مات3ا2د3ا3به3لين3ه3ونا3ي2ر3ا3ت4ن4ي5ن3ج3س4ت4ي3ك4ه3ني3ي4ا5ن4ن5ا2زال2س3اوي3ه3ون3ي2ضي4ك2قلته2كر4ه3س4ويل3ينه2ل3ا3ك4ه3نا3ه3وف5ه4ن3ي4ا4ك4ه2ن3ع3ي2هر3و3ي2و3ي2ي3ده3ك4ل3ه3و3ي4ه1بادره4ي3راه4ك3شر5ه3ني2تدي2دا3ع2روك2كر4ا2ني4ه2هج3ر1تابعه3جر3ح4ه3سف3عب3كد5ه2برع3قي2جر4ي3ه4ون4ين2حرك3ول2درب2ر3و2سع2شرد2عب4ه3لق5ه3ه4د2فق2قاعد3لب2ن3اول3ها3وعه2وجه3فر3قع2ي3قن1جال3ني5ه2د2ره3ي2لات3س3ه2يد1حارب3ل4ه3ولين2ب3ي2تاج4ل3وي2رك4ات2ق3ا3ه3ين2ل3ات3ك3ه4ا3ي4ه2نه2و3ر2ير1ختل4ه1دار4س3عبه3فع3ن2بره2خل2رب4ه3س4ه4ي5ه3ك2عو3ي2فع2ن3ي4ه2ه3ش2ونه2ي3ر4ك4ه4ي3ن4ه1راب3ت3جعه3حل3دك3سل5ه3قب5ه3ه4ق3ي2بع3ك3يه2ت3اح4ن3ب4ك4ه3ديه3فع3ين2ح3ا3ب4ا3ي2شد2عب3وب2فا2كب4ات2ه3ق2وا4ن3ع2يب3ح3ع4ه3ي4ه1زيل1سابقه3حه3ر4ه3عد5ته5ك5ه5ي3فر4ه3له3وك3يل2بق4ا2تحيل3عار4د5ا5ه5ون5ين3قل3ند3ودع4ي2جل4ه2ح3ت3وق2رح4ي3عه2ك3ن4ات3ون3ين5ه2لح4ه4ون4ين3ي4ه2ن2يره3طر3ول5ه1شابه3رك3كل5ي3ه4د4ير2تبه2كل2هد2ي3ت1ضي1طار4د5ه2ر2يع4ه1عا3دله3رف4ك3ق4به3ك3لج5ته5ه2بد2تاد5ه3دل3وه2د3ات3ته4ي3ل4ات3ن4ي5ه3ه2رفتي3وف5ا2قد4ه3ول2ك3ي2لق4ه2نا4ه3ي2ه3ا3د3ن2ي3ن4ه1فترس2ر2لس2يد4ا4ه1قابل5تك6ه5ه3تل5ه3س3عد3ل4ه2بره3ول2تل4ه5ا3نع3ول2دار3ر3س2ر3ب4ه4ين2عد4ك4ي2لب3ي4ه2نع2هي2ياس3د4ه1كاتب3ن4ا4ه5ا4ي2ب3ر2تب4ه5ا4ي3يب2سب2عب4ات2لف4ه2نسه2ون4ات2يده1لا3بس5ك5ه5ي3ت3حقه3عين3ك4ي3يكه4ين2جا2ح2عب3قه3ون2ف3ك3ه3ي2قاه2ك3ا3تي3نا3ه3ي4ه2هي2وك2ي3ار3ون3يه1نا3ديل3ره3زل3سب3فس3وبه2بهر2تج4ع3دي3هي2ح3ت4ك3ك3ه4ا3ي2د3يل2زل4ا4ك4ه5ا4ي5ه2شار2ع3ت3ك3ه3ي2ك2ه3ا3ك2ي1هب3ل2رب3ج2ل3ا3ك2نتك4ي3دس3ي2ين1واد3رد3عيد3هب2ت3ك3ه4ا3ي2جات3ه2د3ي4ل2ر3ا4ي3ت3س3ي4س4ن2س3ف3ي2عد4ا4ك4ه4ي2قت4ا3د3ع4ي2كب3د3لتي4ي2ل3اتي4ي3د3ع3ف3ي2ن3ا3ت4ي3ك3ي2هل1يا3ت3ه2ت3ا4ن3ه3ون2ج2د3اليه4ن2ر3ا2زه2س3ا3ون3ي2عاد2ل3ا4د5ك5ه5ي4ن5ي3ي4ن2نا2ه2ول3يه0نابولي2تج3ي2جح2حيه2د3ر4ه3ل4ه3م4ه3ي4ا4ه2ر3ي4ه2س3ا3ف3و2ش2عم4ه3ومي2قل2كل3ي2ل3ت2م3ت3ل3ي2هيك2يب4ه3م4ا4ه1با3ت4ي5ه2تعد3ه2دا2ره2ض2عد2قي2يع3ل4ه1تابع3ج3يج2بع2جه2حمل2درب2رك4ه5ا2عامل3لم2فق2قابل3دم2كلم2لقي2وجه3لي2يجه1جا3ح3ه2ت3مع2ح3ت2د3ه4ا2رب3ي2عل4ه5ا5م2لس2م3ع3ه2وت3م2ي1حاول2تاج2كم2ل3ه2مل3ي2و3ي2يا1دبه2رس3ك3ي2ع3ه3و4ه2م2ير1راجع3قب3ك4م3ه4ا4م2تدي3كب2جع2حل2د2سل2كب2مي2ي3د4ك4ه5ا1زال2ل2يل1ساعد3فر3ل4ك3يي2تعد4يد3مر4ع2ر3ع2عي2ل3ك2مح3ع3ه3ي4ه5ا2وا2ي3ت4ه5ا3ج3ر3م1شا2ر3ب3ه4ا2عر2كر3ل1صب2ر2يب3ه1عالج2بر2تبر3مد2د2لم4ه2م3ل3ه2ود3مي2يد4ه3ش1فترق2س3ا3ي4ا2ع3ل2ق3ات2كر2هم1قابل3تل2بل2ترب3ل4ه5م2د3ا3ر3م2را2ع2ف2ل3ت3ه4ا2م2ود4ي3ل3م2ي3ب3م3ه1كتب3ه2ره2سب2مل1لت3قي2حق2عب2قي1مارس2ت3لك2ر3ح2سك2شي2ضي2لك4ه5ا2و3ت1هاجم3ر3يتك4ي2تم2ج2دا2ر3ب1وا3جه3دي3ه3يا2بات3ل3ه2ح2د2ر3ا3م2ع3ا3ك3ه3ي4ه2كس2ل2م3ك3ه4ا3ي2يل1يابه2د2س2كول5ا2ل3ي2ه2و0هاب3ي2ت3ف4ي3ي4ن2جم4ت4ني2دي4ين2رب3ت3دي3في3ون3ي2ك2ل3ك3ي2م2ن3ا3ت2و3ي2يل1تاف2لر1جمات2وم1دا3ت2ف3ا3ي2م2ي3تك1رب3ت3نا3وا2قل2وب1زم1لا2م1ما1نا3ك3لك2ت2دي2ري2ود1وا3يي2ت2جمت2د2رن2س2ل3ي2مر3ي2ن3ج3ي2ي3ات3ت1يا2د2ر3ا2كل2ل3اري3ي0واجبه4ي3ه4ت2رن3ين2سع2قي2كر2ل3دتك5ي4ك4ن4ه5م3كر2ن3ج2ه2ي1تم1جب3ات3ه2د3نا4ي2ه3ا3ت4نا3ي2يه1دع2ي1رد3يه2ق2م1سيله1عد3تني4ه3ك2ن2ي3ك3ه1فاه2ر3ت2ي1قت3ا3ما3نا3ي2ح2د2ع3ت2ل2م1كاله2ر2ل2م2ن2يله1لا3دتك5ي4ه3كن3يك4ي2د3ا3ت3ك3نا2ف2ك2م2ن2ه2ي3مه1ما2ع2ن1نج1ها2ل2م3ي2ي1يب3ر2تمان2د2ر2س2ل3اه3يام2ن3تر3دل0يابن3ه2ت3ون2رده2سر3مين2فعه2كل4ون2ل3ا3ك3ه4ا2مر3ل2يس1بتعد2دا3و4ا2رد2شر2عد2ق3وا4ن2كون2ني2ين1تابع3كد3لم2بع3ق3ول2جه4ون2حرك3كم3مل3ول2دخل3رب3فق2راجع3ك4نا4وا2عامل3رف3لق4م2فق3هم2قبل3دم2كلم5ون3ون2لاعب2م3كن5وا2ناسب4ول3فس2وجب4ه3قع1جب2تمع2د3ر3ه4ا3وا4ن3ي2رو4ن3ي2عل4ك4نا4ه5ا5م4ون2لب3س2مع2ني2ول2يب3د1حارب3ول2ب3ك2تاج3رم3مل2رك2سن2ق2كم2ل3ق3م3و2مل4ه5ا4ون2ن2ول3م1خت2دم1دافع3ك3ه3ي2خل2رس3ك3ي2ع3م3و4ا4ك4ن5ه4ه2فع2ق2ك2ل2مر2ه3ا2ور3م3ي4ه2ي3ر3ن3ه4ا1راقب3ك3م3نا4ي3ه4ا2بح2تاح3دون3فع3كب2جع3ي2حل4ون2د2سل4وا5ن3م2فع2قد2كب2مي2ن2ه2وا3ق3ن2ي3د4ان4نا4ه5ا4وا1زال2ن1سار4ك3عد5ك5ه3فر3ل4ك4ني4ون2بق2تحق3عد4مل3مر4ع5ون2جل2ر3ع3ق2عك3نا4ي3ون3ي2كن2لم2مح4وا5ن3ع4ك4ني4وا5ن3ون5ه3ي2هل2وع2يل1شارك3هد2به2رب2عر2ك3ل2مل2هد1صاب2ب2ر2عب2نع1ضمن1طارد2رد1عادل3لج3مل5ني3ني2بر2تبر3رف3قد5ه3مد5ون2جب4ك2د2رف4وا2قد3ل2كس2لق3م4ك4ه4وا5ن3ن2مل4ان4وا5ن2ني2ود1فت3قد2رق2سر2عل2قد2كر2لت2هم4وا2وت2ي1قابل3تل5ون3رب4ن3ل3وم2بع3ل4ون2تحم3رب3ل4نا4ه5ا5م4وا5ن2در4ون3م4ون2را3ب2سم2ع2ف2ل2م2ود4نا3ل3م1كاد2بر4ون2تب3مل2ره4ون2سب3ر2لف2مل3ن2ن2ون4ا1لا3حق2بس2حق2زم2عب2قون2مس3ع2وح2ي3ه1مارس5ون3نع2ت3د3لك5ها5ون2ر3ون2سك2كن4ا4ه5ا2لا3ك4ه5ا4ون2نح3ع4ك2وت2يل3ن4ا1نادي3سب5ك3ل3م3ير2بض2تبه3ج3قل3ه2جح3و2زل2سي2شر2ص2ضم2فجر3ع2قل4ب2كر3سر2مو2هار3ي1هاجم5ون2تم4وا5ن2دا2رب4ون2ز3م2م3س3ك2ود4ي1واجه3عد2جد3ه2حنا2د3ي2رك3ي2سف2فر2قع2كد2لد3م4ك2م3ا4ن3ك3ن4ا3ه4ا3ي4ا2ن2هان1ين";
let DA=null,DS=null;function unpack(){const o=[];let pv="";DWC.replace(/(\d)(\D*)/g,(_,k,r)=>{pv=pv.slice(0,+k)+r;o.push(pv);return""});return o}
const dictA=()=>DA||(DA=unpack()),dict=()=>DS||(DS=new Set(dictA()));
/* القاموس الدقيق (games/kit/ltr_words.txt): كلمات حقيقية مستخدمة فعلًا، مطابقة تامة بدون تخمين.
   مبني من تقاطع تصاريف AyaSpell مع قائمة تكرار FrequencyWords (CC BY-SA 4.0)، والكلمات القصيرة (حرفين وثلاثة) مراجعة يدويًا.
   كل كلمة = رقم (كم حرف تشارك اللي قبلها) + باقي الكلمة */
let BF=null,BP=null;
const unfront=t=>{const s=new Set();let pv="";t.replace(/(\d)(\D*)/g,(_,k,r)=>{pv=pv.slice(0,+k)+r;s.add(pv);return""});return s};
const loadDic=()=>BP||(BP=fetch("games/kit/ltr_words.txt?v=2").then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{BF=unfront(t);try{N.ctx&&N.ctx.save&&N.ctx.save()}catch(e){}}).catch(()=>{BP=null}));
function inDic(w){return!!BF&&BF.has(w)}
/* الحروف الذهبية في الكلمة بالترتيب، وكل تكرار ينحسب */
const goldOf=(w,gold)=>[...w].filter(c=>gold.includes(c));
/* how a word is compared (the text the player typed is kept as is) */
function norm(s){return String(s||"").replace(/[ً-ٰٟۖ-ۭـ]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/\s+/g,"")}
const cn=s=>norm(s).replace(/ة/g,"ه").replace(/[^ء-ي]/g,"");
const cnt=s=>{const m={};for(const c of s)m[c]=(m[c]||0)+1;return m};
const AN=x=>String(x).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
/* validation shared by the host (the referee) and the player's screen (instant feedback) */
function chk(x,L,gold){const w=cn(x);if(!w)return{e:"اكتب كلمة"};const g=cnt(L.join("")),m=cnt(w);
 for(const c in m)if(!g[c])return{e:"الكلمة تحتوي على حرف غير موجود",w,bad:c,k:"ch"};
 if(w.length<2)return{e:"الكلمة لازم تكون حرفين على الأقل",w,k:"ln"};
 const h=goldOf(w,gold);return{w,h,pts:h.length*PPG,ind:inDic(w)}}
function formable(L){const g=cnt(L.join(""));return dictA().filter(w=>{if(BF&&!BF.has(w))return false;const m=cnt(w);for(const c in m)if(!(m[c]<=(g[c]||0)))return false;return true})}
/* gold letters: 4 letters that appear once in the grid, chosen so each has words and several words mix golds */
function pickGold(L,FW,K){K=K||4;const c=cnt(L.join("")),singles=[...new Set(L)].filter(x=>c[x]===1);let best=null,bs=-1;const sc=L.length/9;
 for(let t=0;t<90;t++){const p=singles.slice();for(let i=p.length-1;i>0;i--){const j=cr(i+1);[p[i],p[j]]=[p[j],p[i]]}const g=p.slice(0,K);
  const per=g.map(x=>FW.filter(w=>w.includes(x)).length),multi=FW.filter(w=>g.filter(x=>w.includes(x)).length>=2).length,tri=FW.filter(w=>g.filter(x=>w.includes(x)).length>=3).length;
  if(Math.min(...per)>=Math.round(8*sc)&&multi>=Math.round(10*sc*K/4)&&(K<3||tri>=1))return g;const s=Math.min(...per)+multi+tri;if(s>bs){bs=s;best=g}}
 return best}
function newGrid(G){G.usedSets=G.usedSets||[];const pool=GRIDS.map((x,i)=>i).filter(i=>!G.usedSets.includes(i));const i=pool.length?pool[cr(pool.length)]:cr(GRIDS.length);G.usedSets.push(i);
 /* r78: عدد الحروف عشوائي (6 أو 8 أو 9) وعدد الذهبية عشوائي (2 أو 3 أو 4).
    للشبكات الأصغر نختار من حروف الشبكة الأصلية المجموعة اللي تطلع منها أكثر كلمات */
 const A=[...GRIDS[i]],NN=[6,8,9][cr(3)],K=[2,3,4][cr(3)];let L=A,FW=null;
 if(NN<9){let bw=-1;for(let t=0;t<40;t++){const p=A.slice();for(let k=p.length-1;k>0;k--){const j=cr(k+1);[p[k],p[j]]=[p[j],p[k]]}const s=p.slice(0,NN),f=formable(s);if(f.length>bw){bw=f.length;L=s;FW=f}}}
 L=L.slice();for(let k=L.length-1;k>0;k--){const j=cr(k+1);[L[k],L[j]]=[L[j],L[k]]}FW=FW||formable(L);return{L,gold:pickGold(L,FW,K),nW:FW.length}}
/* scoring, always derived from the words' states: accepted, not a repeat of an earlier non-rejected word of the same team in the same round */
function calc(G,r,t){const R=G.rounds[r];if(!R)return[];const seen=new Set();
 return R.words.filter(w=>w.t===t).map(w=>{const h=goldOf(w.nx,R.gold);let dup=seen.has(w.nx);if(w.st!==-1&&!dup)seen.add(w.nx);const pot=h.length*PPG;return{w,h,pot,dup,pts:w.st===1&&!dup?pot:0}})}
const tot=(G,r,t)=>calc(G,r,t).reduce((a,c)=>a+c.pts,0);
const pending=(G,upto)=>{let k=0;for(let r=0;r<=upto;r++){const R=G.rounds[r];if(R)k+=R.words.filter(w=>w.st===0).length}return k};
function accList(G,r,t,withPts){return calc(G,r,t).filter(c=>c.w.st===1&&!c.dup).map(c=>withPts?{x:c.w.x,nm:c.w.nm,h:c.h,pts:c.pts}:{x:c.w.x,nm:c.w.nm})}
/* final reveal timeline (shared by server and screens) */
function finLay(F){let rows=0;F.rounds.forEach(R=>{rows+=1+Math.max(1,...R.teams.map(x=>x.length))});const wEnd=F.at+rows*F.step;return{rows,wEnd,tabAt:wEnd+900,winAt:wEnd+900+3200}}
function hold(G,now){if(!G.hz)G.hz=now}
function resume(G,now){if(!G.hz)return;const d=now-G.hz;G.hz=0;G.hzE=0;const R=G.rounds[G.r];
 if(G.ph==="intro"&&R){R.t0+=d;R.dl+=d}else if(G.ph==="play"&&R)R.dl+=d;else if(G.ph==="show"&&G.sh)G.sh.at+=d;else if(G.ph==="final"&&G.fin)G.fin.at+=d}
function newRound(G){G.ph="ready";G.hz=0;G.hzE=0;G.sh=null;G.rounds[G.r]=null}
const okMsg=(c,k)=>new Set(c.h).size>=(k||4)?`رائع! استخدمت جميع الحروف الذهبية +${M$(c.pts)}`:c.pts?`ممتاز! حصلت على ${M$(c.pts)}`:"كلمة صحيحة، لكنها لا تحتوي على حروف ذهبية";

N.reg({
 preload:()=>loadDic(),
 id:"ltr",title:"تحدي الحروف",skin:"gx-ltr",
 how:"3 جولات. كل جولة تختار اللعبة عشوائيًا <b>6 أو 8 أو 9 حروف</b> تطلع للكل بنفس اللحظة، ومنها <b>حروف ذهبية</b> عليها إطار ذهبي. كوّن كلمات من حروف الشبكة بس (اضغط الحروف أو اكتب بالكيبورد). تنقبل حتى <b>كلمة من حرفين</b> لو كانت صحيحة، و<b>تقدر تكرر أي حرف موجود</b>. كل حرف ذهبي ينحسب عن كل مرة تكرره: مرتين = الضعف، ثلاث = ثلاثة أضعاف. <b>التصحيح آلي ودقيق: الكلمة لازم تكون حقيقية ومعروفة</b>، والكلمة ما تنحسب لنفس الفريق مرتين.",
 defaults:()=>({dur:60,chk:"dict"}),
 setupHTML(o){const seg=(k,vals,lab,fmt)=>`<div class="nx-opts"><b>${lab}</b><div class="seg2">${vals.map(v=>`<button type="button" data-nx="opt" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${String(o[k])===String(v)}">${fmt(v)}</button>`).join("")}</div></div>`;
  return seg("dur",DURS,"مدة الجولة",v=>`${n(v)} ثانية`)+seg("chk",["dict","host"],"تصحيح الكلمات",v=>v==="host"?"آلي + الهوست يقرر الغريبة":"آلي بالكامل")+`<p class="muted nx-small">تقدر تغيّر المدة قبل كل جولة من لوحة التحكم.</p>`},
 check(ctx){const c=N.SD().map(t=>ctx.team(t).filter(p=>p.on).length);if(N.MODE.md==="ind")return c.filter(x=>x>0).length>=2?"":"تحتاج لاعبين اثنين على الأقل متصلين";
  for(const t of N.SD())if(c[t]<1||c[t]>3)return`${teamName(t)} لازم يكون فيه من لاعب لثلاثة متصلين (الحين ${n(c[t])})`;
  if(c[0]!==c[1])return`عدد اللاعبين لازم يكون متساوي: ${teamName(0)} ${n(c[0])} و${teamName(1)} ${n(c[1])}`;return""},
 init(ctx,o){const G={gid:N.rid(6),dur:DURS.includes(+o.dur)?+o.dur:60,chk:o.chk==="host"?"host":"dict",r:0,rounds:[null,null,null],wid:0,applied:null,fin:null};newRound(G);loadDic();return G},

 view(G,who,ctx){
  const host=who.role==="host",pub=who.role==="spec"&&who.side==="n",me=who.role==="player"?who.pid:null;
  const t=who.role==="player"||(who.role==="spec"&&!pub)?who.side:null;
  const R=G.rounds[G.r],ph=G.ph;
  const v={ph,r:G.r,gid:G.gid,role:host?"host":pub?"pub":who.role,side:t,hz:G.hz||0,dur:G.dur,chk:G.chk,phase:`${RN[G.r]}${ph==="final"?" · النتائج النهائية":""}`};
  if(R&&ph!=="ready"){v.t0=R.t0;v.dl=R.dl;v.nW=R.nW;if(host||ph!=="intro"){v.L=R.L;v.gold=R.gold}}
  if(ph==="play"||ph==="review"||ph==="done3"){
   if(me&&R)v.my=calc(G,G.r,t).filter(c=>c.w.pid===me).map(c=>({id:c.w.id,x:c.w.x,nx:c.w.nx,st:c.w.st,pts:c.pts,pot:c.pot}));
   if(who.role==="spec"&&!pub&&R&&ph==="play")v.team=R.words.filter(w=>w.t===t&&w.st!==-1).map(w=>({x:w.x,nm:w.nm}))}
  if(host&&R&&ph==="play")v.live=N.SD().map(s=>calc(G,G.r,s).map(c=>({x:c.w.x,nm:c.w.nm,h:c.h,st:c.w.st,pts:c.pot})));
  if(host&&(ph==="review"||ph==="done3")){v.hr=[];for(let r=0;r<=G.r;r++){const RR=G.rounds[r];if(!RR)continue;v.hr.push({r,L:RR.L,gold:RR.gold,cols:N.SD().map(s=>calc(G,r,s).map(c=>({id:c.w.id,x:c.w.x,nm:c.w.nm,h:c.h,pot:c.pot,dup:c.dup,st:c.w.st,dic:c.w.dic,pts:c.pts}))),tot:N.SD().map(t=>tot(G,r,t))})}v.pend=pending(G,G.r)}
  if(ph==="show"&&G.sh)v.sh=G.sh;
  if(ph==="final"&&G.fin)v.fin=G.fin;
  if(host){
   const cntW=pid=>R?R.words.filter(w=>w.pid===pid).length:0;
   v.status=(ph==="play"||ph==="review"||ph==="done3")?N.SD().flatMap(s=>ctx.team(s).map(p=>({pid:p.pid,sd:s,r:"✍️",x:`${n(cntW(p.pid))} كلمة`,now:ph==="play"}))):[];
   if(!(ph==="final")){const rows=[0,1,2].filter(r=>G.rounds[r]).map(r=>`<p>${RN[r]}: ${N.SD().map(t=>`<b style="color:${TC[t]}">${n(tot(G,r,t))}</b>`).join(" · ")}</p>`).join("");
    v.secret=(rows||"<p>ما فيه نقاط للحين</p>")+`<p class="muted">مجموع الفرق مخفي عن اللاعبين (كل لاعب يشوف نقاط كلماته بس)، وينضاف للوحة الغرفة في النتائج النهائية.</p>`}
   const hb=G.hz?{c:"hold",t:"▶ كمّل"}:{c:"hold",t:"⏸ إيقاف مؤقت"};
   if(ph==="ready")v.ctl=[{c:"go",t:`▶ ابدأ ${RN[G.r]}`},...DURS.map(d=>({c:"dur",t:`${n(d)} ث`,d:{v:d},ghost:true,off:G.dur===d}))];
   else if(ph==="intro"||ph==="play")v.ctl=[hb,{c:"end",t:"⏹ أنهِ الجولة الحين",ghost:true}];
   else if(ph==="review"){const pd=pending(G,G.r);v.ctl=[{c:"ok",t:pd?`✓ اعتمد نتائج الجولة (باقي ${n(pd)} كلمة)`:`✓ اعتمد نتائج ${RN[G.r]}`,off:pd>0}]}
   else if(ph==="show"){const done=G.sh&&G.sh.done;v.ctl=[hb,{c:"skip",t:"⏩ اعرض الكل",ghost:true,off:!!done},{c:"next",t:`⏭ ابدأ ${RN[G.r+1]||""}`,off:!done},{c:"back",t:"↩ ارجع للمراجعة",ghost:true}]}
   else if(ph==="done3"){const pd=pending(G,2);v.ctl=[{c:"fin",t:"🏆 اعرض النتائج النهائية",off:pd>0},{c:"back",t:"↩ ارجع للمراجعة",ghost:true}]}
   else if(ph==="final"){v.ctl=[hb,{c:"skip",t:"⏩ اعرض النتيجة الحين",ghost:true}]}}
  return v},

 act(G,who,a,d,ctx){
  if(who.role!=="player"||!N.isSeat(who.side))return"المتفرج يشاهد بس";
  const R=G.rounds[G.r],now=ctx.now();
  if(a==="w"){
   if(G.ph!=="play"||!R)return G.ph==="review"?"خلص الوقت ⏱":false;
   if(G.hz)return"الجولة متوقفة مؤقتًا ⏸";
   if(now>R.dl+400)return"خلص الوقت ⏱";
   const x=String((d&&d.x)||"").replace(/\s+/g,"").slice(0,20),c=chk(x,R.L,R.gold);
   if(c.e)return c.e;
   const mine=R.words.filter(w=>w.pid===who.pid);
   if(mine.some(w=>w.nx===c.w))return"سبق لك استخدام هذه الكلمة";
   if(R.words.some(w=>w.t===who.side&&w.st!==-1&&w.nx===c.w))return"زميلك استخدم هذه الكلمة قبل";
   if(!c.ind&&BF&&G.chk==="dict")return"«"+x+"» مو كلمة صحيحة";
   if(mine.length>=80)return"وصلت الحد (80 كلمة)";
   R.words.push({id:++G.wid,pid:who.pid,nm:ctx.pname(who.pid),t:who.side,x,nx:c.w,at:now,st:c.ind?1:0,dic:c.ind?1:0});return true}
  return false},

 ctl(G,c,d,ctx){const now=ctx.now(),R=G.rounds[G.r];
  if(c==="dur"&&G.ph==="ready"){const v=+(d&&d.v);if(!DURS.includes(v))return false;G.dur=v;return true}
  if(c==="go"&&G.ph==="ready"){const t0=now+3600;
   G.rounds[G.r]={...newGrid(G),t0,dl:t0+G.dur*1000,dur:G.dur,words:[]};G.ph="intro";G.hz=0;const RR=G.rounds[G.r];ctx.log(`${RN[G.r]}: الحروف ${RR.L.join(" ")} · الذهبية ${RR.gold.join(" ")}`,"sys");return true}
  if(c==="hold"&&["intro","play","show","final"].includes(G.ph)){if(G.hz)resume(G,now);else hold(G,now);return true}
  if(c==="end"&&(G.ph==="play"||G.ph==="intro")&&R){if(G.hz)resume(G,now);R.dl=Math.min(R.dl,now);if(R.t0>now)R.t0=now;G.ph="review";ctx.log(`الهوست أنهى ${RN[G.r]}`,"sys");return true}
  if((c==="st"||c==="bulk")&&(G.ph==="review"||G.ph==="done3")){const r=+(d&&d.r),s=+(d&&d.s);if(!(r>=0&&r<=G.r)||![1,-1,0].includes(s))return false;const RR=G.rounds[r];if(!RR)return false;
   if(c==="st"){const w=RR.words.find(w=>w.id===(d&&d.id));if(!w)return false;w.st=s===0&&w.dic?1:s;return true}
   const t=+(d&&d.t);RR.words.forEach(w=>{if(w.t===t&&w.st===0)w.st=s});return true}
  if(c==="ok"&&G.ph==="review"){if(pending(G,G.r))return"فيه كلمات ما راجعتها";
   if(G.r<2){const teams=N.SD().map(t=>accList(G,G.r,t,false));G.sh={at:now+1300,step:1400,n:Math.max(...teams.map(x=>x.length)),L:R.L,gold:R.gold,teams,done:0};G.hz=0;G.ph="show"}
   else G.ph="done3";
   ctx.log(`الهوست اعتمد نتائج ${RN[G.r]}`,"sys");return true}
  if(c==="back"&&(G.ph==="show"||G.ph==="done3")){G.ph="review";G.sh=null;G.hz=0;return true}
  if(c==="skip"&&G.ph==="show"&&G.sh){if(G.hz)resume(G,now);G.sh.at=now-G.sh.n*G.sh.step;G.sh.done=1;return true}
  if(c==="skip"&&G.ph==="final"&&G.fin){if(G.hz)resume(G,now);const L=finLay(G.fin);G.fin.at-=L.winAt-now;applyFinal(G,ctx);return true}
  if(c==="next"&&G.ph==="show"){if(!G.sh||!G.sh.done)return"خلّ العرض يخلص أول";G.r++;newRound(G);return true}
  if(c==="fin"&&G.ph==="done3"){if(pending(G,2))return"فيه كلمات ما راجعتها";
   const rounds=[0,1,2].map(r=>({L:G.rounds[r]?G.rounds[r].L:[],gold:G.rounds[r]?G.rounds[r].gold:[],teams:N.SD().map(t=>accList(G,r,t,true)),tot:N.SD().map(t=>tot(G,r,t))}));
   const T=N.SD().map(t=>rounds.reduce((a,R)=>a+R.tot[t],0));
   G.fin={at:now+1200,step:850,rounds,tot:T,w:(a=>{const mx=Math.max(...a),t=a.map((v,i)=>v===mx?i:-1).filter(i=>i>=0);return t.length===1?t[0]:-1})(T)};G.hz=0;G.ph="final";ctx.log("بدأ عرض النتائج النهائية لتحدي الحروف","sys");return true}
  if(c==="redo"){if(G.ph==="ready"||G.ph==="intro"||G.ph==="play"){newRound(G);ctx.log(`الهوست أعاد ${RN[G.r]} من جديد`,"sys");return true}
   return"إعادة الجولة متاحة قبل ما يخلص وقتها بس. للتعديل استخدم المراجعة"}
  return false},

 tick(G,ctx){const now=ctx.now(),R=G.rounds[G.r];
  /* كلمات وصلت قبل ما يتحمّل القاموس: تتصحح أول ما يجهز */
  if(R&&!BF)loadDic();if(R&&BF){let ch=false;R.words.forEach(w=>{if(w.st===0&&!w.q){w.q=1;if(inDic(w.nx)){w.st=1;w.dic=1;ch=true}else if(G.chk==='dict'){w.st=-1;ch=true}}});if(ch)return true}
  if(G.hz)return false;
  if(G.ph==="intro"&&R&&now>=R.t0){G.ph="play";return true}
  if(G.ph==="play"&&R&&now>=R.dl){G.ph="review";ctx.log(`خلص وقت ${RN[G.r]}: ${n(R.words.length)} كلمة`,"sys");return true}
  if(G.ph==="show"&&G.sh&&!G.sh.done&&now>=G.sh.at+Math.max(0,G.sh.n-1)*G.sh.step+600){G.sh.done=1;return true}
  if(G.ph==="final"&&G.fin&&!G.applied&&now>=finLay(G.fin).winAt){applyFinal(G,ctx);return true}
  return false},
 onPause(G,v,ctx){const now=ctx.now();if(v){if(!G.hz&&["intro","play","show","final"].includes(G.ph)){hold(G,now);G.hzE=1}}else if(G.hzE)resume(G,now)},
 render
});
function applyFinal(G,ctx){if(G.applied)return;G.applied=1;const T=G.fin.tot;
 N.SD().forEach(t=>ctx.add(t,T[t],`تحدي الحروف (${RN.map((x,r)=>n(G.fin.rounds[r].tot[t])).join(" + ")})`,`ltr:${G.gid}:${t}`))}

/* ============================================================ screens */
const sfx=(api,k)=>{try{const s=api&&api.sfx;s&&s[k]&&s[k]()}catch(e){}};
/* the 3×3 grid; gold letters get a gold frame and «+10» */
function grid(L,gold,cls){gold=gold||[];return`<div class="lt-g lt-n${(L||[]).length}${cls?" "+cls:""}">${(L||[]).map((c,i)=>{const g=gold.includes(c);return`<button type="button" class="lt-t${g?" gd":""}" data-ti="${i}" data-c="${esc(c)}" tabindex="-1"><b>${esc(c)}</b>${g?'<em dir="ltr">+10</em>':""}</button>`}).join("")}</div>`}
const mini=(L,gold)=>`<span class="lt-mn">${(L||[]).map(c=>`<i class="${(gold||[]).includes(c)?"gd":""}">${esc(c)}</i>`).join("")}</span>`;
const chips=h=>`<span class="lt-hc">${(h||[]).map(c=>`<i>${esc(c)}</i>`).join("")}</span>`;
function head(v){return`<div class="lt-hd"><h3>تحدي الحروف <span aria-hidden="true">🔤</span></h3><span class="lt-rn">${RN[v.r]}</span></div>`}
function render(el,v,api){
 if(!v||v.ph==null){el.innerHTML='<div class="lt"><p class="muted">…</p></div>';return}
 if(v.err){el.innerHTML='<div class="lt"><p class="muted">صار خطأ في عرض اللعبة</p></div>';return}
 const st=el._lt||(el._lt={pend:[]});st.v=v;st.api=api;bind(el);
 const key=`${v.gid}|${v.ph}|${v.r}|${v.role}|${v.side}`;
 if(st.key!==key){const was=st.key;st.key=key;st._x={};st.nShow=-1;st.cd="";st.fstage="";st.cur="";
  el.innerHTML=`<div class="lt">${head(v)}<div class="lt-body">${body(v,api,st)}</div></div>`;
  if(v.ph==="play"&&v.role==="player"){curUpd(el,st);try{if(matchMedia("(pointer:fine)").matches){const i=el.querySelector(".lt-inp");i&&i.focus()}}catch(e){}}
  if(was){if(v.ph==="review"&&v.role!=="host")sfx(api,"lock");if(v.ph==="show"||v.ph==="final")sfx(api,"stage");if(v.ph==="ready")sfx(api,"open")}}
 update(el,st,v,api);
 if(!st.raf)st.raf=requestAnimationFrame(()=>frame(el))}
const legend=v=>`<p class="lt-lg"><span class="lt-t gd sm"><b>ب</b><em dir="ltr">+10</em></span> كل حرف ذهبي = <b>${M$(10)}</b> · تكرره مرتين = <b>${M$(20)}</b> · ثلاث = <b>${M$(30)}</b></p>`;
function body(v,api,st){const host=v.role==="host";
 if(v.ph==="ready")return`<div class="lt-card lt-c"><div class="lt-big">${RN[v.r]}</div>${grid(Array(9).fill("؟"),[],"lt-q")}<p>${host?"اضغط «ابدأ» من لوحة التحكم. الشبكة تطلع للكل بنفس اللحظة.":"⏳ استعدوا… شبكة الحروف بتطلع للكل بنفس اللحظة"}</p><p class="muted">المدة: ${n(v.dur)} ثانية · 6 أو 8 أو 9 حروف، منها 2 إلى 4 ذهبية · تنقبل كلمة من حرفين · تقدر تكرر الحروف</p></div>`;
 if(v.ph==="intro")return`<div class="lt-card lt-c"><div class="lt-cd"></div><p class="muted">جهّزوا أصابعكم ✍️ دوّروا على الحروف الذهبية</p></div>`;
 if(v.ph==="play"){const tm=`<div class="lt-tm"><span class="s"></span><i><u></u></i></div>`;
  const nw=v.nW?`<p class="lt-nw">💡 فيه أكثر من <b>${n(Math.floor(v.nW/10)*10||v.nW)}</b> كلمة ممكنة من هذي الحروف</p>`:"";
  if(v.role==="player")return`${tm}${grid(v.L,v.gold,"lt-play")}<form class="lt-in" autocomplete="off"><div class="lt-cur"><input class="lt-inp" maxlength="12" placeholder="اضغط الحروف أو اكتب" aria-label="الكلمة الحالية" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false"><span class="lt-ep" aria-live="polite"></span></div>
<div class="lt-kb"><button type="button" class="lt-k" data-k="bs" aria-label="احذف آخر حرف">⌫ حذف</button><button type="button" class="lt-k" data-k="clr">✕ مسح</button><button type="submit" class="btn lt-k ok">✓ تأكيد</button></div></form><div class="lt-msg" aria-live="polite"></div>${legend(v)}<div class="lt-my"></div>`;
  if(host)return`${tm}${grid(v.L,v.gold,"lt-view")}${nw}<div class="lt-cols lt-live"></div>`;
  if(N.isSeat(v.side))return`${tm}${grid(v.L,v.gold,"lt-view")}<div class="lt-cols lt-one"></div>`;
  return`${tm}${grid(v.L,v.gold,"lt-view")}${legend(v)}<p class="lt-c lt-wait">✍️ الفرق تكوّن كلماتها الحين…</p>`}
 if(v.ph==="review"||v.ph==="done3"){
  if(host)return`<div class="lt-rv"></div>`;
  const msg=v.ph==="done3"?"🏁 خلصت الجولة الأخيرة! النتائج النهائية جاية…":"⏱ خلص الوقت! الهوست يراجع الكلمات…";
  return`${v.L?grid(v.L,v.gold,"lt-view lt-sm"):""}<div class="lt-card lt-c"><div class="lt-big2">${msg}</div><p class="muted">مجموع الفرق يبان في النتائج النهائية</p></div>${v.role==="player"?'<div class="lt-my"></div>':""}`}
 if(v.ph==="show"&&v.sh)return`<p class="lt-c lt-sub">الكلمات المقبولة في ${RN[v.r]}</p>${grid(v.sh.L,v.sh.gold,"lt-view lt-sm")}<div class="lt-cols lt-show">${N.SD().map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><ol></ol></div>`).join("")}</div><p class="lt-c lt-end" hidden></p>`;
 if(v.ph==="final"&&v.fin)return`<div class="lt-ban">🏆 النتائج النهائية</div><div class="lt-cols lt-fin">${N.SD().map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))}</h4><ol></ol></div>`).join("")}</div><div class="lt-tab" hidden></div><div class="lt-win" hidden></div>`;
 return""}
function myList(v,st){const my=v.my||[];const have=new Set(my.map(w=>w.nx));st.pend=st.pend.filter(p=>!have.has(p.nx)&&Date.now()-p.at<8000);
 const sum=my.reduce((a,w)=>a+w.pts,0);
 const li=w=>w.st===-1?`<li class="rj"><span>${esc(w.x)}</span><small>مرفوضة</small></li>`:w.st===0?`<li class="pe"><span>${esc(w.x)}</span><small>بانتظار الهوست${w.pot?` · +${n(w.pot)}`:""}</small></li>`:`<li class="${w.pts>=40?"p4":w.pts?"pp":"p0"}"><span>${esc(w.x)}</span><i dir="ltr">${w.pts?"+"+n(w.pts):"0"}</i></li>`;
 return`<h4>كلماتك <small>(${n(my.length)})</small><span class="lt-ms" dir="rtl">مجموعك: <b>${n(sum)}</b></span></h4><ul>${my.slice().reverse().map(li).join("")}${st.pend.map(p=>`<li class="pd"><span>${esc(p.x)}</span><small>يرسل…</small></li>`).join("")}</ul>${!my.length&&!st.pend.length?'<p class="muted">ما كوّنت كلمات للحين</p>':""}`}
function put(el,sel,h){const e=el.querySelector(sel);if(e&&e._h!==h){e._h=h;e.innerHTML=h}return e}
/* live word: marks used tiles, shows the expected points or what is wrong */
function curUpd(el,st){const v=st.v;if(!v||!v.L)return;const i=el.querySelector(".lt-inp");if(!i)return;const w=cn(i.value);st.cur=w;
 const tm={},over=new Set();for(const c of w){if(v.L.includes(c))tm[c]=(tm[c]||0)+1;else over.add(c)}
 el.querySelectorAll(".lt-play .lt-t").forEach((b,j)=>{const k=tm[v.L[j]]||0;b.classList.toggle("u",k>0);b.classList.toggle("x",over.has(v.L[j]));let q=b.querySelector("s");if(k>1){if(!q){q=document.createElement("s");b.appendChild(q)}q.textContent="×"+k}else if(q)q.remove()});
 const ep=el.querySelector(".lt-ep");if(!ep)return;let h="",cls="";
 if(w){const c=chk(w,v.L,v.gold);if(c.e){if(c.k==="ln"){h=`${n(w.length)}/2 حروف`;cls="n"}else{h=`«${esc(c.bad)}» مو في الشبكة`;cls="bad"}}
  else{h=`المكافأة المتوقعة: <b>+${M$(c.pts)}</b>${c.h.length?chips(c.h):""}`;cls=c.pts?"ok":"z"}}
 ep.className="lt-ep "+cls;ep.innerHTML=h;i.classList.toggle("bad",cls==="bad")}
function msg(el,st,t,cls){const m=el.querySelector(".lt-msg");if(!m)return;m.className="lt-msg "+(cls||"");m.textContent=t;m.style.animation="none";void m.offsetWidth;m.style.animation="";clearTimeout(st.mt);st.mt=setTimeout(()=>{if(m.textContent===t)m.textContent=""},3800)}
function update(el,st,v,api){const host=v.role==="host";
 if(v.ph==="play"||v.ph==="review"||v.ph==="done3"){if(v.role==="player")put(el,".lt-my",myList(v,st))}
 if(v.ph==="play"&&host)put(el,".lt-live",N.SD().map(t=>`<div class="lt-col" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))} <small>(${n(v.live[t].length)})</small></h4><ol>${v.live[t].map(w=>`<li class="${w.st===0?"pe":""}"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small>${chips(w.h)}<span class="p" dir="ltr">${w.st===0?"؟":"+"+n(w.pts)}</span></li>`).join("")}</ol></div>`).join(""));
 if(v.ph==="play"&&!host&&v.team)put(el,".lt-one",`<div class="lt-col" style="--tc:${TC[v.side]}"><h4>كلمات ${esc(api.teamName(v.side))} <small>(${n(v.team.length)})</small></h4><ol>${v.team.map(w=>`<li><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></li>`).join("")}</ol></div>`);
 if((v.ph==="review"||v.ph==="done3")&&host)put(el,".lt-rv",reviewHTML(v,api,st))}
function reviewHTML(v,api,st){const hr=v.hr||[];if(!hr.length)return"";if(st.tab==null||!hr.some(x=>x.r===st.tab))st.tab=v.r;const R=hr.find(x=>x.r===st.tab);
 const tabs=hr.length>1?`<div class="lt-tabs">${hr.map(x=>`<button type="button" data-tab="${x.r}" aria-pressed="${x.r===st.tab}">${RN[x.r]}${x.cols.some(c=>c.some(w=>w.st===0))?" •":""}</button>`).join("")}</div>`:"";
 const stTxt=w=>w.st===1?(w.dup?'<em class="ok dp">مقبولة · مكررة</em>':w.dic?'<em class="ok">✓ القاموس</em>':'<em class="ok">مقبولة</em>'):w.st===-1?'<em class="no">مرفوضة</em>':'<em class="pe">مو في القاموس · قرارك</em>';
 const col=t=>{const L=R.cols[t];return`<div class="lt-col lt-rc" style="--tc:${TC[t]}"><h4>${esc(api.teamName(t))} <small>(${n(L.length)} كلمة)</small><span class="lt-sum" dir="ltr">${n(R.tot[t])}</span></h4>
  <div class="lt-bulk"><button type="button" data-bulk="1" data-t="${t}">✓ اقبل الباقي</button><button type="button" data-bulk="-1" data-t="${t}">✕ ارفض الباقي</button></div>
  <ul>${L.map(w=>`<li class="s${w.st}${w.dup?" dup":""}"><div class="w"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></div><div class="m">${chips(w.h)}<span class="p"><bdi dir="ltr">${w.dup?"0":"+"+n(w.pot)}</bdi></span>${w.dup?'<span class="dt">مكررة</span>':""}${stTxt(w)}</div><div class="b"><button type="button" class="y" data-st="1" data-id="${w.id}" aria-pressed="${w.st===1}" aria-label="اقبل ${esc(w.x)}">✓</button><button type="button" class="n" data-st="-1" data-id="${w.id}" aria-pressed="${w.st===-1}" aria-label="ارفض ${esc(w.x)}">✕</button></div></li>`).join("")||'<li class="muted">ما كوّنوا ولا كلمة</li>'}</ul></div>`};
 return`${tabs}<div class="lt-rvh">${mini(R.L,R.gold)}<span>كل حرف ذهبي = <b>${M$(10)}</b> · والتكرار ينحسب</span></div><div class="lt-cols${R.cols.length>2?" lt-many":""}">${R.cols.map((_,t)=>col(t)).join("")}</div><p class="muted lt-c">${v.ph==="done3"?"راجعت الجولة الأخيرة. تقدر تعدّل أي قرار قبل «اعرض النتائج النهائية».":"كلمات القاموس انقبلت آليًا، والباقي قرارك. تقدر ترفض أي كلمة قبل النتائج النهائية."} النقاط اللي هنا تشوفها أنت بس.</p>`}

/* ------------------------------------------------ timing loop (shared clock) */
function frame(el){const st=el._lt;if(!st)return;if(!el.isConnected){st.raf=0;return}st.raf=requestAnimationFrame(()=>frame(el));
 const v=st.v,api=st.api;if(!v||!api)return;const now=v.hz||api.now();
 if(v.ph==="intro"&&v.t0){const r=v.t0-now;const lab=r>2400?"3":r>1400?"2":r>400?"1":"يلا!";if(st.cd!==lab){st.cd=lab;const c=el.querySelector(".lt-cd");if(c){c.textContent=lab;c.style.animation="none";void c.offsetWidth;c.style.animation=""}sfx(api,lab==="يلا!"?"start":"tick")}}
 if(v.ph==="play"&&v.dl){const tm=el.querySelector(".lt-tm");if(tm){const rem=Math.max(0,v.dl-now),tot=Math.max(1,v.dl-v.t0);const s=Math.ceil(rem/1000);const sp=tm.querySelector(".s");const tx=v.hz?`⏸ ${n(s)}`:n(s);if(sp.textContent!==tx){sp.textContent=tx;if(!v.hz&&s<=5&&s>0)sfx(api,"tick")}
   tm.querySelector("u").style.transform=`scaleX(${(rem/tot).toFixed(4)})`;tm.classList.toggle("low",s<=5);tm.classList.toggle("hz",!!v.hz)}
  const inp=el.querySelector(".lt-inp");if(inp){const open=!v.hz&&now>=v.t0&&now<v.dl;if(inp.disabled===open){inp.disabled=!open;el.querySelectorAll(".lt-k,.lt-play .lt-t").forEach(b=>b.disabled=!open);inp.placeholder=open?"اضغط الحروف أو اكتب":v.hz?"الجولة متوقفة مؤقتًا":"خلص الوقت"}}}
 if(v.ph==="show"&&v.sh){const S=v.sh;const k=Math.max(0,Math.min(S.n,Math.floor((now-S.at)/S.step)+1));if(k!==st.nShow){const grew=k>st.nShow&&st.nShow>=0;st.nShow=k;
   el.querySelectorAll(".lt-show .lt-col").forEach((c,t)=>{c.querySelector("ol").innerHTML=S.teams[t].slice(0,k).map((w,i)=>`<li class="${i===k-1?"nw":""}"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small></li>`).join("")});
   if(grew)sfx(api,"pop");const e=el.querySelector(".lt-end");if(e){const done=k>=S.n;e.hidden=!done;e.textContent=!S.n?"ما فيه كلمات مقبولة في هذي الجولة":v.r<2?"⏳ بانتظار الهوست يبدأ الجولة الجاية":""}}}
 if(v.ph==="final"&&v.fin)finFrame(el,st,v,api,now)}
function finRows(F){const rows=[];F.rounds.forEach((R,r)=>{rows.push({hd:r});const k=Math.max(1,...R.teams.map(x=>x.length));for(let i=0;i<k;i++)rows.push({r,i})});return rows}
function finFrame(el,st,v,api,now){const F=v.fin,L=finLay(F),rows=finRows(F);const k=Math.max(0,Math.min(rows.length,Math.floor((now-F.at)/F.step)+1));
 if(k!==st.nShow){const grew=k>st.nShow&&st.nShow>=0;st.nShow=k;
  el.querySelectorAll(".lt-fin .lt-col").forEach((c,t)=>{c.querySelector("ol").innerHTML=rows.slice(0,k).map(x=>{if(x.hd!=null){const R=F.rounds[x.hd];return`<li class="hd">${RN[x.hd]} ${mini(R.L,R.gold)}</li>`}
    const w=F.rounds[x.r].teams[t][x.i];if(!w)return x.i===0&&!F.rounds[x.r].teams[t].length?'<li class="em">ما فيه كلمات مقبولة</li>':'<li class="em"></li>';
    return`<li class="${w.pts>=40||(w.h&&w.h.length>=3)?"x2":""}"><b>${esc(w.x)}</b><small>${esc(w.nm)}</small>${chips(w.h)}<span class="p" dir="ltr">${w.pts?"+"+n(w.pts):"0"}</span></li>`}).join("")});
  if(grew)sfx(api,"pop")}
 const stg=now>=L.winAt?"w":now>=L.tabAt?"t":"";if(stg!==st.fstage){st.fstage=stg;const tb=el.querySelector(".lt-tab"),wn=el.querySelector(".lt-win");
  if(stg){tb.hidden=false;tb.innerHTML=`<table><thead><tr><th>الجولة</th>${N.SD().map(t=>`<th style="color:${TC[t]}">${esc(api.teamName(t))}</th>`).join("")}</tr></thead><tbody>${F.rounds.map((R,r)=>`<tr><td>${RN[r]}</td>${R.tot.map(x=>`<td dir="ltr">${n(x)}</td>`).join("")}</tr>`).join("")}<tr class="sum"><td>الإجمالي</td>${F.tot.map(x=>`<td dir="ltr">${n(x)}</td>`).join("")}</tr></tbody></table>`;sfx(api,"coin");tb.scrollIntoView&&tb.scrollIntoView({block:"nearest",behavior:"smooth"})}
  if(stg==="w"){wn.hidden=false;wn.innerHTML=F.w===-1?`<div class="lt-wb tie">تعادل! ${F.tot.map(x=>n(x)).join(" · ")}</div>`:`<div class="lt-wb" style="--tc:${TC[F.w]}">🏆 الفائز ${esc(api.teamName(F.w))}!<small>${n(F.tot[F.w])} مقابل ${F.tot.filter((x,i)=>i!==F.w).map(x=>n(x)).join(" · ")}</small></div><div class="lt-conf" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="--x:${(i*37)%100}%;--d:${(i%7)*.18}s;--c:${["#ffd23f","#ff4d4d","#3b8bff","#5fe07a","#ff8cc0"][i%5]}"></i>`).join("")}</div>`;sfx(api,F.w===-1?"ok":"win");wn.scrollIntoView&&wn.scrollIntoView({block:"nearest",behavior:"smooth"})}}}

/* ------------------------------------------------ input */
function submit(el){const st=el._lt,v=st.v,api=st.api;if(!v||v.ph!=="play"||v.role!=="player")return;const i=el.querySelector(".lt-inp");if(!i||i.disabled)return;
 const x=i.value.replace(/\s+/g,"");if(!x){msg(el,st,"كوّن كلمة أول","bad");return}
 const c=chk(x,v.L,v.gold);if(c.e){msg(el,st,c.e,"bad");sfx(api,"no");return}
 if((v.my||[]).some(w=>w.nx===c.w)||st.pend.some(p=>p.nx===c.w)){msg(el,st,"سبق لك استخدام هذه الكلمة","bad");sfx(api,"no");return}
 if(!c.ind&&BF&&v.chk==="dict"){msg(el,st,`«${x}» مو كلمة صحيحة`,"bad");sfx(api,"no");return}
 api.send("w",{x});st.pend.push({x,nx:c.w,at:Date.now()});i.value="";curUpd(el,st);
 if(!c.ind&&v.chk==="dict")msg(el,st,"⏳ نتحقق من الكلمة…","n");else if(!c.ind)msg(el,st,"الكلمة غير موجودة في القاموس، أرسلناها للهوست يقرر 🧐","n");else msg(el,st,okMsg(c,v.gold.length),new Set(c.h).size>=v.gold.length?"top":c.pts?"ok":"z");
 sfx(api,c.ind&&c.pts?"coin":"pop");update(el,st,v,api)}
function bind(el){if(el._ltB)return;el._ltB=1;
 el.addEventListener("submit",e=>{if(!e.target.closest(".lt-in"))return;e.preventDefault();submit(el)});
 el.addEventListener("input",e=>{if(e.target.closest(".lt-inp"))curUpd(el,el._lt)});
 el.addEventListener("click",e=>{const st=el._lt;if(!st)return;const v=st.v,api=st.api;
  if(v.role==="player"&&v.ph==="play"){const i=el.querySelector(".lt-inp");
   const tl=e.target.closest(".lt-play .lt-t");if(tl&&i&&!i.disabled){i.value=cn(i.value)+tl.dataset.c;curUpd(el,st);sfx(api,"click");return}
   const k=e.target.closest("[data-k]");if(k&&i&&!i.disabled){if(k.dataset.k==="bs")i.value=[...cn(i.value)].slice(0,-1).join("");else i.value="";curUpd(el,st);sfx(api,"click");return}}
  if(v.role!=="host")return;
  const tb=e.target.closest("button[data-tab]");if(tb){st.tab=+tb.dataset.tab;update(el,st,v,api);return}
  const s=e.target.closest("button[data-st]");if(s){const cur=s.getAttribute("aria-pressed")==="true";api.ctl("st",{r:st.tab,id:+s.dataset.id,s:cur?0:+s.dataset.st});sfx(api,"click");return}
  const b=e.target.closest("button[data-bulk]");if(b){api.ctl("bulk",{r:st.tab,t:+b.dataset.t,s:+b.dataset.bulk});sfx(api,"click")}})}

/* ------------------------------------------------ style */
const CSS=`
#ltr [data-nx="legacy"]{display:none!important}
.lt{display:grid;gap:12px;color:#fff;font-family:Tajawal,system-ui,sans-serif}
.lt-hd{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;background:#0a0826;border:3px solid #ff8c3a;box-shadow:4px 4px 0 #000;padding:8px 12px}
.lt-hd h3{margin:0;font-family:Lalezar,Tajawal,sans-serif;font-weight:400;font-size:clamp(26px,4.4vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-rn{margin-inline-start:auto;font-weight:800;background:#261d6e;border:2px solid #000;padding:4px 10px;box-shadow:2px 2px 0 #000}
.lt-x2{font-weight:900;background:#ff3d86;color:#fff;border:2px solid #000;padding:4px 10px;box-shadow:2px 2px 0 #000;animation:ltPulse 1.2s infinite}
.lt-x2b{background:linear-gradient(90deg,#ff3d86,#ff8c3a);border:3px solid #000;box-shadow:4px 4px 0 #000;padding:8px 12px;font-weight:900;font-size:18px;text-align:center}.lt-x2b b{font-size:1.3em}
.lt-card{background:#15103f;border:3px solid #ff8c3a;box-shadow:5px 5px 0 #000;padding:18px;display:grid;gap:10px}
.lt-c{text-align:center}.lt-card p{margin:0}
.lt-big{font-family:Lalezar,Tajawal;font-size:clamp(34px,7vw,60px);color:#ffd23f;text-shadow:4px 4px 0 #000;line-height:1.1}
.lt-big2{font-family:Lalezar,Tajawal;font-size:clamp(24px,4.6vw,36px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-cd{font-family:Lalezar,Tajawal;font-size:clamp(90px,22vw,170px);line-height:1.1;color:#ffd23f;text-shadow:6px 6px 0 #000;animation:ltPop .8s}
.lt-L{display:flex;justify-content:center;gap:clamp(8px,2vw,16px);flex-wrap:wrap}
.lt-L b{display:grid;place-items:center;width:clamp(58px,15vw,96px);aspect-ratio:1;font-family:"Tajawal","Noto Kufi Arabic",Lalezar,sans-serif;font-weight:900!important;font-weight:400;font-size:clamp(40px,9vw,64px);color:#0a0826;background:linear-gradient(#fff6c8,#ffd23f);border:4px solid #000;box-shadow:5px 5px 0 #000;animation:ltPop .5s backwards}
.lt-L b:nth-child(2){animation-delay:.08s}.lt-L b:nth-child(3){animation-delay:.16s}.lt-L b:nth-child(4){animation-delay:.24s}
.lt-L b:nth-child(5){animation-delay:.32s}
.lt-L:not(.lt-q) b:nth-child(odd){transform:translateY(-6px) rotate(-3deg)}.lt-L:not(.lt-q) b:nth-child(even){transform:translateY(6px) rotate(3deg)}
.lt-L{direction:rtl}
.lt-L.lt-q b{background:#261d6e;color:#b9b3ff}
.lt-tm{display:flex;align-items:center;gap:10px}
.lt-tm .s{font-family:Lalezar,Tajawal;font-size:34px;min-width:2.4em;text-align:center;color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-tm i{flex:1;height:16px;background:#0a0826;border:3px solid #000;overflow:hidden}.lt-tm u{display:block;height:100%;background:linear-gradient(90deg,#5fe07a,#ffd23f 60%,#ff8c3a);transform-origin:right center;text-decoration:none}
.lt-tm.low .s{color:#ff4d4d;animation:ltPulse .5s infinite}.lt-tm.low u{background:#ff4d4d}.lt-tm.hz u{background:#8892a6}
.lt-in{display:flex;gap:8px}.lt-in input{flex:1;min-width:0;font:800 22px Tajawal,sans-serif;padding:12px 14px;background:#0a0826;color:#fff;border:3px solid #ffd23f;box-shadow:3px 3px 0 #000}
.lt-in input:disabled{opacity:.5;border-color:#555}.lt-in .btn{font-size:20px;padding-inline:22px}
.lt-hint{margin:0;color:#cfd4ff;font-weight:700;text-align:center}.lt-hint b{color:#ffd23f;font-size:1.15em}
.lt-my{background:#0a0826;border:3px solid #3b3480;padding:10px 12px}.lt-my h4{margin:0 0 8px;color:#ffd23f}
.lt-my ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.lt-my li{display:flex;align-items:center;gap:6px;background:#261d6e;border:2px solid #000;padding:5px 10px;font-weight:800;font-size:18px;animation:ltPop .3s}
.lt-my li.pd{opacity:.55}.lt-my li small{font-size:12px;color:#b9b3ff}
.lt-my li button{background:none;border:0;color:#ff8c8c;font:900 15px Tajawal;cursor:pointer;padding:0 2px}
.lt-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.lt-col{background:#0a0826;border:3px solid var(--tc);box-shadow:4px 4px 0 #000;padding:10px;min-width:0}
.lt-col h4{margin:0 0 8px;color:var(--tc);font-family:Lalezar,Tajawal;font-weight:400;font-size:clamp(20px,3.4vw,26px);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.lt-col h4 small{color:#cfd4ff;font-family:Tajawal;font-size:13px;font-weight:700}
.lt-col ol{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.lt-col ol li{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;background:#ffffff0d;border:2px solid #ffffff1f;padding:6px 10px}
.lt-col ol li b{font-size:clamp(17px,3vw,22px);font-weight:900}.lt-col ol li small{color:#cfd4ff;font-weight:700}
.lt-col ol li.nw{animation:ltIn .45s}
.lt-one{grid-template-columns:1fr}
.lt-wait,.lt-sub,.lt-end{font-weight:800;color:#cfd4ff;margin:0}
.lt-hc{display:inline-flex;gap:3px}.lt-hc i{font-style:normal;font-weight:900;background:#ffd23f;color:#0a0826;border:2px solid #000;padding:0 6px;line-height:1.5}
.lt-rv{display:grid;gap:10px}.lt-cols.lt-many{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
.lt-tabs{display:flex;gap:6px;flex-wrap:wrap}.lt-tabs button{font:800 15px Tajawal;padding:6px 12px;background:#0a0826;color:#fff;border:3px solid #3b3480;cursor:pointer}.lt-tabs button[aria-pressed="true"]{border-color:#ffd23f;background:#261d6e}
.lt-rvh{display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:wrap;font-weight:800}.lt-rvh .lt-L b{width:54px;font-size:34px}
.lt-sum{margin-inline-start:auto;font-family:Lalezar,Tajawal;color:#ffd23f;font-size:24px}
.lt-bulk{display:flex;gap:6px;margin-bottom:8px}.lt-bulk button{flex:1;font:800 13px Tajawal;padding:5px;background:#261d6e;color:#fff;border:2px solid #000;cursor:pointer}
.lt-rc ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.lt-rc li{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;background:#ffffff0d;border:2px solid #ffffff22;border-inline-start:6px solid #8892a6;padding:6px 8px}
.lt-rc li.s1{border-inline-start-color:#5fe07a;background:#5fe07a14}.lt-rc li.s-1{border-inline-start-color:#ff4d4d;opacity:.6}.lt-rc li.dup{background:#ffb34714}
.lt-rc .w{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}.lt-rc .w b{font-size:20px;font-weight:900}.lt-rc .w small{color:#cfd4ff;font-weight:700}
.lt-rc .m{grid-column:1;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px}
.lt-rc .m .p{font-weight:900;color:#ffd23f;font-size:15px}.lt-rc .m em{font-style:normal;font-weight:800;padding:0 6px;border:2px solid currentColor}
.lt-rc .m em.ok{color:#5fe07a}.lt-rc .m em.no{color:#ff8c8c}.lt-rc .m em.pe{color:#b9b3ff}.lt-rc .m .dt{color:#ffb347;font-weight:900}
.lt-rc .b{grid-column:2;grid-row:1/3;display:flex;gap:4px}
.lt-rc .b button{width:42px;height:42px;font:900 20px Tajawal;border:3px solid #000;cursor:pointer;background:#261d6e;color:#fff;box-shadow:2px 2px 0 #000}
.lt-rc .b .y[aria-pressed="true"]{background:#5fe07a;color:#0a0826}.lt-rc .b .n[aria-pressed="true"]{background:#ff4d4d}
.lt-ban{text-align:center;font-family:Lalezar,Tajawal;font-size:clamp(30px,6vw,48px);color:#ffd23f;text-shadow:3px 3px 0 #000}
.lt-fin li.hd{justify-content:center;background:#261d6e;border-color:#3b3480;font-weight:900;color:#ffd23f}.lt-fin li.hd .lt-L{display:inline-flex;gap:4px}.lt-fin li.hd .lt-L b{width:30px;font-size:20px;border-width:2px;box-shadow:none;animation:none}
.lt-fin li.hd.x2{background:#ff3d86;color:#fff}
.lt-fin li.x2{border-color:#ff3d86;background:#ff3d8620}
.lt-fin li .p{margin-inline-start:auto;font-weight:900;color:#5fe07a}.lt-fin li.x2 .p{color:#ffd23f}
.lt-fin li.em{min-height:12px;background:none;border-color:transparent}
.lt-tab table{width:100%;border-collapse:collapse;background:#0a0826;border:3px solid #ffd23f;box-shadow:5px 5px 0 #000;font-size:18px;animation:ltPop .5s}
.lt-tab th,.lt-tab td{padding:8px 10px;border-bottom:2px solid #ffffff1f;text-align:center;font-weight:800}.lt-tab th{font-family:Lalezar,Tajawal;font-weight:400;font-size:22px}
.lt-tab tr.x2 td{color:#ff8cc0}.lt-tab tr.sum td{font-family:Lalezar,Tajawal;font-weight:400;font-size:28px;color:#ffd23f}
.lt-win{position:relative;overflow:hidden}
.lt-wb{text-align:center;font-family:Lalezar,Tajawal;font-size:clamp(34px,8vw,64px);color:#fff;background:var(--tc,#261d6e);border:4px solid #000;box-shadow:0 0 0 4px #ffd23f,6px 6px 0 #000;padding:14px;text-shadow:3px 3px 0 #000;animation:ltPop .7s;display:grid}
.lt-wb small{font-family:Tajawal;font-weight:900;font-size:.4em}.lt-wb.tie{background:#261d6e}
.lt-conf i{position:absolute;top:-10px;left:var(--x);width:9px;height:14px;background:var(--c);animation:ltFall 2.6s var(--d) infinite linear}
@keyframes ltFall{to{transform:translateY(260px) rotate(540deg);opacity:0}}
@keyframes ltPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@keyframes ltIn{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}
@keyframes ltPulse{50%{opacity:.6}}
@media(max-width:560px){.lt-col{padding:7px}.lt-rc .w b{font-size:17px}.lt-rc .b button{width:36px;height:36px}.lt-in input{font-size:19px}}
.lt-g.lt-n8{grid-template-columns:repeat(4,1fr);width:min(100%,440px)}.lt-g{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(8px,2.2vw,14px);width:min(100%,360px);margin:0 auto;direction:rtl}
.lt-t{position:relative;display:grid;place-items:center;aspect-ratio:1;padding:0;font:inherit;color:#0a0826;background:linear-gradient(#f4f1ff,#cfc8ff);border:4px solid #000;box-shadow:4px 4px 0 #000;cursor:pointer;animation:ltPop .45s backwards;transition:transform .08s,opacity .15s,filter .15s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.lt-t b{font-family:"Tajawal","Noto Kufi Arabic",sans-serif;font-weight:900;font-size:clamp(38px,10vw,58px);line-height:1}
.lt-t.gd{background:linear-gradient(#fff6c8,#ffd23f);border-color:#7a4d00;box-shadow:0 0 0 3px #ffd23f,0 0 18px #ffd23fb0,4px 4px 0 #000}
.lt-t em{position:absolute;top:3px;inset-inline-start:4px;font-style:normal;font-weight:900;font-size:clamp(11px,2.8vw,14px);background:#0a0826;color:#ffd23f;border:2px solid #ffd23f;padding:0 4px;line-height:1.35}
.lt-t:active{transform:translate(2px,2px);box-shadow:2px 2px 0 #000}
.lt-t.u{transform:scale(.94);box-shadow:0 0 0 4px #5fe07a,2px 2px 0 #000}
.lt-t s{position:absolute;bottom:3px;inset-inline-end:4px;text-decoration:none;font-weight:900;font-size:15px;background:#5fe07a;color:#0a0826;border:2px solid #000;padding:0 5px;line-height:1.3}
.lt-t.x{animation:ltShake .35s}
.lt-t:disabled{cursor:default}
.lt-g.lt-view .lt-t,.lt-g.lt-q .lt-t{cursor:default}
.lt-g.lt-q .lt-t{background:#261d6e;color:#b9b3ff}
.lt-g.lt-sm{width:min(100%,220px);gap:6px}.lt-g.lt-sm .lt-t{border-width:3px;box-shadow:2px 2px 0 #000}.lt-g.lt-sm .lt-t.gd{box-shadow:0 0 0 2px #ffd23f,2px 2px 0 #000}.lt-g.lt-sm .lt-t b{font-size:30px}.lt-g.lt-sm .lt-t em{font-size:10px}
.lt-g .lt-t:nth-child(2){animation-delay:.04s}.lt-g .lt-t:nth-child(3){animation-delay:.08s}.lt-g .lt-t:nth-child(4){animation-delay:.12s}.lt-g .lt-t:nth-child(5){animation-delay:.16s}.lt-g .lt-t:nth-child(6){animation-delay:.2s}.lt-g .lt-t:nth-child(7){animation-delay:.24s}.lt-g .lt-t:nth-child(8){animation-delay:.28s}.lt-g .lt-t:nth-child(9){animation-delay:.32s}
.lt-in{display:grid;gap:8px}
.lt-cur{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#0a0826;border:3px solid #ffd23f;box-shadow:3px 3px 0 #000;padding:6px 10px}
.lt-cur input{flex:1;min-width:8em;font:900 28px Tajawal,sans-serif;padding:6px 4px;background:transparent;color:#fff;border:0;outline:0;letter-spacing:2px}
.lt-cur input.bad{color:#ff8c8c}
.lt-ep{font-weight:800;font-size:15px;display:inline-flex;align-items:center;gap:6px;color:#cfd4ff}.lt-ep b{font-size:20px;color:#5fe07a}.lt-ep.z b{color:#cfd4ff}.lt-ep.bad{color:#ff8c8c}.lt-ep.n{color:#b9b3ff}
.lt-kb{display:grid;grid-template-columns:1fr 1fr 1.6fr;gap:8px}
.lt-kb .lt-k{font:900 18px Tajawal,sans-serif;padding:12px 6px;background:#261d6e;color:#fff;border:3px solid #000;box-shadow:3px 3px 0 #000;cursor:pointer;touch-action:manipulation}
.lt-kb .lt-k.ok{background:#5fe07a;color:#0a0826;font-size:20px}.lt-kb .lt-k:disabled{opacity:.45}
.lt-msg{min-height:1.6em;text-align:center;font-weight:900;font-size:18px;animation:ltPop .35s}.lt-msg:empty{animation:none}
.lt-msg.bad{color:#ff8c8c}.lt-msg.ok{color:#5fe07a}.lt-msg.top{color:#ffd23f;font-size:21px;text-shadow:2px 2px 0 #000}.lt-msg.z{color:#cfd4ff}.lt-msg.n{color:#b9b3ff}
.lt-lg{margin:0;text-align:center;font-weight:700;color:#cfd4ff;font-size:14px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}.lt-lg b{color:#ffd23f}
.lt-lg .lt-t.sm{width:34px;border-width:2px;box-shadow:0 0 0 2px #ffd23f;animation:none;cursor:default}.lt-lg .lt-t.sm b{font-size:20px;color:#0a0826}.lt-lg .lt-t.sm em{font-size:8px;top:-8px;padding:0 2px}
.lt-nw{margin:6px 0 0;text-align:center;font-weight:800;color:#cfd4ff}.lt-nw b{color:#ffd23f}
.lt-my h4{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.lt-ms{margin-inline-start:auto;font-size:15px;color:#cfd4ff}.lt-ms b{color:#5fe07a;font-size:19px}
.lt-my li i{font-style:normal;font-weight:900;color:#5fe07a}.lt-my li.p0 i{color:#8892a6}.lt-my li.p4{background:#ffd23f;color:#0a0826}.lt-my li.p4 i{color:#0a0826}
.lt-my li.pe{opacity:.8;border-style:dashed}.lt-my li.rj{opacity:.5;text-decoration:line-through}
.lt-mn{display:inline-flex;gap:3px;flex-wrap:wrap;justify-content:center;direction:rtl}.lt-mn i{font-style:normal;font-weight:900;width:28px;line-height:28px;text-align:center;background:#e8e4ff;color:#0a0826;border:2px solid #000}.lt-mn i.gd{background:#ffd23f;box-shadow:0 0 0 2px #ffd23f}
.lt-live li .p{margin-inline-start:auto;font-weight:900;color:#5fe07a}.lt-live li.pe{border-style:dashed}
.lt-fin li.hd .lt-mn i{width:22px;line-height:22px;font-size:14px}
@keyframes ltShake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
@media(max-width:560px){.lt-cur input{font-size:24px}.lt-kb .lt-k{font-size:16px;padding:11px 4px}}
`;
if(!document.getElementById("ltCss")){const s=document.createElement("style");s.id="ltCss";s.textContent=CSS;document.head.appendChild(s)}
N.ltrTest={loadDic,inDic,norm,cn,chk,calc,tot,finLay,formable,pickGold,newGrid,GRIDS,dict};
})();
