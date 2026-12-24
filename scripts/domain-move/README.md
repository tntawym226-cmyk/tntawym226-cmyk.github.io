# نقل الدومين

الملفات هنا **مش مفعّلة**. مفيش حاجة منها بتشتغل غير لما تتنقل مكانها يدوي في يوم النقل.

## `_middleware.js`

بيمنع إن الموقع يبقى شغال على عنوانين. لما يتنقل لـ`functions/_middleware.js` في جذر المشروع،
أي طلب داخل على `tantawe.pages.dev` (أو أي host تاني للمشروع) بيرجع **301** للدومين الجديد،
والباقي بيعدّي عادي.

ليه مش `_redirects`: قواعد `_redirects` بتطابق **مسار**، مش host. ونفس المشروع بيخدم
`*.pages.dev` والدومين المخصص، فأي قاعدة مسار هتحوّل الدومين الجديد على نفسه.

الهدف بيتقرأ من `data/domain.json` اللي البيلد بيكتبه من `scripts/site_config.py`، فالتحويل
بيتبع نفس المتغير الواحد. لو الملف مش موجود أو بيشاور على نفس الـhost اللي بيتطلب،
كل حاجة بتعدّي من غير تحويل — فمستحيل البيلد يعمل loop.

## يوم النقل

```bash
cp scripts/domain-move/_middleware.js functions/_middleware.js
TANTAWE_SITE=https://<الدومين> python3 scripts/build.py
git add -A && git commit -m "domain: <الدومين>" && git push
```

## إيه اللي مش ممكن

- `_redirects` على مستوى الـhost — مش مدعوم.
- Bulk Redirects — شغالة على zone في حسابك، و`tantawe.pages.dev` مش zone بتاعتك.
- إيقاف `*.pages.dev` نفسه — ملك Cloudflare، وأقصى حاجة إنك تمسح المشروع (وساعتها النشر بيقف).
