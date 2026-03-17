INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('eb8f64e6-1f7c-401d-a12c-2e18bdfc2d2b', '7af974e5-2887-47c1-b2c9-d2fdf99ae10d', 'RCE في رفع ملف PHP', 'Remote Code Execution', 'رفع ملف .php متنكر في صورة .jpg يتيح تنفيذ أوامر', 'المكون 7 - Remote Code Execution', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'CRITICAL', 'CRITICAL', '10.0', 'CONFIRMED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('2b561797-ea9a-449c-a47d-59728029e5d4', 'bf53a3a8-dbdc-4135-8169-4738652cdb5e', 'Open Redirect في /redirect', 'Open Redirect', 'معامل next= يتيح التحويل لأي موقع خارجي دون تحقق', 'المكون 11 - Open Redirect', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'MEDIUM', 'LOW', '4.3', 'FIXED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('89e85554-fcac-44f6-92a9-9ca95bd8f8ef', '357347c0-807e-47dd-8705-6d6d9968d6be', 'XXE في معالج XML', 'XML External Entity', 'معالج XML يقبل كيانات خارجية تتيح قراءة الملفات الحساسة', 'المكون 12 - XML External Entity', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'HIGH', 'HIGH', '8.2', 'IN_REVIEW', '2026-03-16T08:03:39', NULL) ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('decde444-17f0-4762-83a1-c534817145ea', '465bb941-251c-46e0-b3f6-885010633b55', 'SSRF عبر رابط الصورة', 'SSRF', 'معامل image_url يتيح جلب موارد من الشبكة الداخلية', 'المكون 6 - SSRF', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'HIGH', 'HIGH', '8.6', 'IN_REVIEW', '2026-03-16T08:03:39', NULL) ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('f14abfe7-d23b-484f-8cd3-885e0c500859', '357347c0-807e-47dd-8705-6d6d9968d6be', 'حقن SQL عبر المعامل id', 'SQL Injection', 'معامل id= غير محمي يتيح استخراج جداول قاعدة البيانات', 'المكون 2 - SQL Injection', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'CRITICAL', 'CRITICAL', '9.8', 'FIXED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('8d28a89a-9683-48cf-a021-91fb29a3ea8e', '965877a8-bb16-4d66-a8c8-dd26b64c71dd', 'IDOR في /api/user/{id}', 'Broken Object Level Auth', 'الوصول لبيانات مستخدمين آخرين بتغيير المعرف', 'المكون 3 - Broken Object Level Auth', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'HIGH', 'HIGH', '8.1', 'CONFIRMED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('a079a631-e232-4b58-ae53-050c275ee115', 'dce7a0b2-ae65-48d1-9540-ba37dbc3dea2', 'تجاوز المصادقة JWT', 'Authentication Bypass', 'التوقيع على JWT بمفتاح فارغ يتيح تزوير رموز الجلسة', 'المكون 4 - Authentication Bypass', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'CRITICAL', 'CRITICAL', '9.1', 'CONFIRMED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('5ab00be6-2999-4c21-8fc9-7607f99ab6d0', 'e741ad63-da8b-49cc-af62-ac6da3a3effe', 'تسريب مفتاح AWS', 'Sensitive Data Exposure', 'مفتاح AWS_SECRET_ACCESS_KEY مكشوف في /assets/config.js', 'المكون 5 - Sensitive Data Exposure', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'CRITICAL', 'CRITICAL', '9.5', 'FIXED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('16fca910-7ba2-4ce4-a629-6dcb8ea65f79', 'bf53a3a8-dbdc-4135-8169-4738652cdb5e', 'XSS في حقل الاسم', 'Cross-Site Scripting', 'حقل إدخال الاسم يقبل نصوص JavaScript دون تنقية', 'المكون 1 - Cross-Site Scripting', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'HIGH', 'HIGH', '7.3', 'CONFIRMED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('c6b83fd7-9e72-4e43-bded-5a82cf192b1c', 'e17a824f-1690-4bd7-95b5-33e4b2eb6b77', 'CSRF في تغيير البريد', 'CSRF', 'لا يوجد رمز CSRF في نموذج تغيير البريد الإلكتروني', 'المكون 8 - CSRF', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'MEDIUM', 'MEDIUM', '5.4', 'FIXED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('7abc8280-585a-4f1e-9239-e2aa5333070d', '16c2a1e4-984b-4eba-90e3-18f948d2f3ca', 'MD5 لكلمات المرور', 'Weak Cryptography', 'كلمات المرور مجزأة بـ MD5 دون salt يمكن كسرها بجداول Rainbow', 'المكون 10 - Weak Cryptography', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'HIGH', 'HIGH', '7.8', 'CONFIRMED', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;
INSERT INTO "bug" ("bug_id", "report_id", "bug_title", "bug_type", "bug_description", "affected_component", "reproduction_steps", "reported_severity", "final_severity", "final_cvss_score", "status", "created_at", "finalized_at") VALUES ('bbf04ae2-cc6f-4f82-ad6d-1212af400033', '2345bb64-169b-4278-925f-6d913db173f0', 'تعداد البريد في رسالة الخطأ', 'Information Disclosure', 'رسالة ''البريد غير مسجل'' تكشف عدم وجود الحساب', 'المكون 9 - Information Disclosure', '1. افتح الصفحة
2. أدخل الحمولة
3. لاحظ السلوك غير المتوقع
4. تحقق من التأثير', 'LOW', 'LOW', '3.7', 'WONT_FIX', '2026-03-16T08:03:39', '2026-03-11T08:03:39') ON CONFLICT DO NOTHING;