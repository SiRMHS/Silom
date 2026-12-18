# دیپلوی

سایت فقط اپ Next است؛ دیتابیس و آپلودها در استک cms-core (`sites/rahyad` در `SiRMHS/cms-core`) هستند.
`next build` همه‌ی صفحه‌ها را از CMS پیش‌رندر می‌کند، پس **CMS باید هنگام build و اجرا در دسترس باشد**.

## Coolify (مسیر اصلی)

اپ «Rahyad-App» این مخزن را با **Dockerfile** می‌سازد.

۱. استک CMS اول بالا باشد (`https://api.rahyad.com` جواب بدهد) — راهنمایش در `sites/rahyad/README.md`
   مخزن cms-core.
۲. Environment Variables:
   - `NEXT_PUBLIC_CMS_API_URL=https://api.rahyad.com` با تیک **Build Variable** (هم پیش‌رندر و هم فرم‌های
     مرورگر از آن استفاده می‌کنند).
   - `CMS_REVALIDATE_SECRET` = مقدار `SERVICE_BASE64_64_REVALIDATE` استک CMS (فقط runtime).
   - `DATABASE_URL`، `AUTH_SECRET` و `MCP_TOKEN` دیگر لازم نیستند؛ پاکشان کن.
۳. Persistent Storage روی `/app/apps/web/public/uploads` دیگر لازم نیست: فایل‌ها را یک بار به volume
   `uploads` استک CMS کپی کن، بعد حذفش کن.
۴. Port: `3000`.

اگر build با خطای اتصال به CMS شکست خورد، یعنی کانتینر build به `api.rahyad.com` نمی‌رسد (DNS یا خود
استک CMS) — هیچ صفحه‌ی خالی‌ای منتشر نمی‌شود، نسخه‌ی قبلی بالا می‌ماند.

## دیپلوی دستی و آفلاین

برای سروری بدون اینترنت بین‌المللی. ورک‌فلو `.github/workflows/build.yml` با هر push به `main` ایمیج
`rahyad-app` را می‌سازد (runner باید به CMS برسد) و به‌صورت artifact `rahyad-images` می‌گذارد.

```bash
scp rahyad-images.tar.gz docker-compose.yml .env.example user@SERVER_IP:/opt/rahyad/
ssh user@SERVER_IP
cd /opt/rahyad
docker load -i rahyad-images.tar.gz
cp .env.example .env && nano .env   # CMS_REVALIDATE_SECRET
docker compose up -d app
```

اپ روی `127.0.0.1:3000` گوش می‌دهد؛ وب‌سرور موجود (nginx و مانند آن) دامنه را به آن پراکسی می‌کند. سرور
باید هنگام اجرا هم به `NEXT_PUBLIC_CMS_API_URL` برسد.

## نکات

- **دامنه و سئو**: نشانی کامل سایت و «اجازه‌ی نمایه‌سازی» در پنل CMS، صفحه‌ی «عنوان‌ها و توضیح صفحه‌ها»؛
  `sitemap.xml`، `robots.txt` و canonical از همان ساخته می‌شوند.
- **بکاپ**: volumeهای `pgdata` و `uploads` استک CMS را با هم بکاپ بگیر.
