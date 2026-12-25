# خطة إطلاق «التاجر الذكي» — المطور: Zoz (تبدأ بـ 0 جنيه!)

> **بيانات المطور:** `Zoz` • **إيميل الدعم:** `abdalazizelsaadny0@gmail.com`

---

## المرحلة 0: الإطلاق المجاني تماماً (0 جنيه — بدون دفع 25\$ الآن!)
بما أن حساب **Google Play** يحتاج **25\$** (~1,250–1,300 ج.م)، ابدأ مجاناً 100% وحقّق ثمن الحساب من التطبيق نفسه أولاً:

1. **اختبر التطبيق على موبايلك مجاناً:**
   - عبر **Expo Go** (`npx expo start` ثم مسح QR Code).
2. **انشر سياسة الخصوصية + نسخة الويب مجاناً (0 ج.م):**
   - ملف [`privacy-policy.html`](privacy-policy.html) جاهز ببياناتك الحقيقية (`Zoz` و `abdalazizelsaadny0@gmail.com`).
   - ارفع `dist/` (نسخة الويب الجاهزة) و `privacy-policy.html` على **Cloudflare Pages** أو **GitHub Pages** مجاناً!
   - رابط الويب يشتغل مباشرة على **أندرويد وآيفون وكمبيوتر** بدون أي متجر!
3. **وزّع نسخة APK مجاناً لأول تجار (0 ج.م):**
   - ابنِ ملف APK مجاني عبر **Expo EAS Build** (الباقة المجانية):
     ```bash
     npm install -g eas-cli
     eas login
     eas build --platform android --profile preview
     ```
   - شاركه عبر واتساب، تيليجرام، ومجموعات التجار على فيسبوك و GitHub Releases.
4. **(اختياري) فعّل الذكاء الاصطناعي السحابي مجاناً (0 ج.م):**
   - اتبع [`backend/gemini-proxy/README.md`](../backend/gemini-proxy/README.md) للنشر على **Cloudflare Workers** (100,000 طلب/يوم مجاناً).
5. **أول ربح بدون متجر (لجمع ثمن حساب Google Play):**
   - اعرض على التجار باقة **التاجر الذكي PRO** باشتراك شهري بسيط عبر **فودافون كاش / إنستا باي** (مثلاً 49 ج.م/شهرياً أو 100 ج.م/3 شهور) مع دعم مباشر على واتساب.
   - **فقط 5–10 تجار** يغطّون بالكامل تكلفة حساب Google Play (**25\$** مرة واحدة مدى الحياة)!

---

## المرحلة 1: التوسّع إلى Google Play (بعد ما التطبيق يجمع تكلفته!)
- [ ] فتح حساب مطور على [play.google.com/console](https://play.google.com/console) (**25\$** مرة واحدة).
- [ ] ربط **Google AdMob** (مجاني) لربح الإعلانات (Banner + Rewarded) في [`src/services/monetization.ts`](../src/services/monetization.ts).
- [ ] ربط **RevenueCat + Google Play Billing** (مجاني حتى 2,500\$ إيرادات شهرية).
- [ ] بناء نسخة المتجر الرسمية:
  ```bash
  eas build --platform android --profile production
  ```
- [ ] رفع البيانات الجاهزة:
  - الاسم: `التاجر الذكي: حسابات وتسعير` (وإضافة النسخة الإنجليزية من [`google-play-listing.md`](google-play-listing.md))
  - الأيقونة (`512×512`): [`assets/play-store-icon-512.png`](../assets/play-store-icon-512.png)
  - Feature Graphic (`1024×500`): [`assets/play-feature-graphic.png`](../assets/play-feature-graphic.png)
  - رابط سياسة الخصوصية: رابط `privacy-policy.html` المستضاف مجاناً
  - إجابات **Data Safety**: جاهزة في [`google-play-listing.md`](google-play-listing.md)
  - تصنيف المحتوى: `Everyone / PEGI 3`
- [ ] استكمال **Closed Testing** (12 مختبر لمدة 14 يوماً للحسابات الشخصية الجديدة) ثم الإطلاق الرسمي واستهداف **الخليج والسوق العالمي** لرفع عائد الإعلانات والاشتراكات!
