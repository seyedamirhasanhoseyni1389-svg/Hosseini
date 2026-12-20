==========================================
 VOID — Pure Static Site (HTML/CSS/JS/PWA)
==========================================

[فارسی]

این پوشه یک سایت کامل و استاتیک است: فقط ۱۳ فایل تخت، بدون هیچ زیرپوشه،
بدون Next.js / React / npm / مرحله بیلد. برای انتشار روی GitHub Pages:

1) محتویات همین پوشه (۱۳ فایل، نه خود پوشه) را در ریشه‌ی مخزن GitHub
   آپلود کنید — یعنی index.html باید دقیقاً در ریشه‌ی مخزن باشد.
2) در مخزن به Settings → Pages بروید.
3) در بخش «Build and deployment»، گزینه‌ی Source را روی
   «Deploy from a branch» بگذارید.
4) Branch را main و Folder را / (root) انتخاب کنید و Save بزنید.
5) بعد از یک دقیقه، سایت روی https://<username>.github.io/<repo-name>/
   (یا <username>.github.io برای مخزن username.github.io) در دسترس است.

نکته: صفحه‌ها را با دابل‌کلیک از روی هارد باز نکنید (file://)؛ چون
مرورگرها fetch('data.json') را در حالت file:// مسدود می‌کنند. سایت باید
روی HTTP/HTTPS سرو شود — روی GitHub Pages همینطور است. (صفحه‌ی رنک‌ها
استثناست: رنک‌ها و متن‌هایش داخل خود ranks.html ذخیره شده و همه‌جا کار
می‌کند.)

نکته‌ی بروزرسانی: بعد از آپلود فایل‌های جدید، صفحه را با Ctrl+F5
(هارد رفرش) باز کنید. نسخه‌ی فایل‌ها با پارامتر ‎?v=N‎ در HTML کنترل
می‌شود؛ با هر تغییر در style.css / script.js مقدار N را در هر ۴ صفحه
و در sw.js (متغیر CACHE و لیست CORE) یکی بالا ببرید.

نصب به‌عنوان اپ (PWA):
- iOS (Safari): دکمه‌ی Share ← «Add to Home Screen». سایت به‌صورت
  اپ مستقل (بدون نوار آدرس) با آیکون VOID باز می‌شود.
- اندروید (Chrome): منو ← «Add to Home screen» / «Install app».
- دسکتاپ (Chrome/Edge): آیکون نصب در نوار آدرس.
- آفلاین: سرویس‌ورکر sw.js صفحات و فایل‌ها را کش می‌کند؛ صفحه‌ها و
  data.json همیشه network-first هستند تا محتوای تازه ببینید.

فایل‌ها:
- index.html            صفحه‌ی اصلی (ابزارها و لینک‌های سریع)
- fonts.html            فونت‌ساز یونیکد (۵۲ استایل)
- minecraft.html        نام گرادیانی ماینکرفت
- ranks.html            رنک‌های IRMC — ۵ دسته: HighRanks / ADMINS / Mod /
                        Helper / Member Ranks (پیش‌نمایش + کپی کد RGB/HEX)
- style.css             استایل (تم تاریک/روشن، گلس، منوی موبایل، ریسپانسیو)
- script.js             منطق (دوزبانه، تم، موتور یونیکد و گرادیان، PWA)
- data.json             متن‌های فارسی/انگلیسی، استایل‌ها، پریست‌ها، رنک‌ها
- manifest.json         شناسنامه‌ی PWA (آیکون‌ها، نام، حالت standalone)
- sw.js                 سرویس‌ورکر آفلاین
- icon-192.png          آیکون PWA
- icon-512.png          آیکون PWA (+ maskable)
- apple-touch-icon.png  آیکون صفحه‌ی خانه‌ی iOS

[English]

This folder is a complete static site: exactly 13 flat files, no
subfolders, no Next.js / React / npm / build step. To publish on
GitHub Pages:

1) Upload the CONTENTS of this folder (the 12 files, not the folder
   itself) to the root of your GitHub repository — index.html must sit
   at the repository root.
2) In your repo, go to Settings → Pages.
3) Under "Build and deployment", set Source to "Deploy from a branch".
4) Choose Branch: main and Folder: / (root), then Save.
5) After a minute the site is live at
   https://<username>.github.io/<repo-name>/ (or <username>.github.io
   if your repo is named username.github.io).

Note: do not open the pages by double-clicking them from disk (file://);
browsers block fetch('data.json') on the file protocol. The site must be
served over HTTP/HTTPS — which is exactly what GitHub Pages does.
(The ranks page is the exception: its ranks and strings are embedded in
ranks.html, so it works everywhere.)

Update note: after uploading new files, hard-refresh with Ctrl+F5.
File versions are controlled with the ‎?v=N‎ query string in the HTML;
whenever style.css / script.js change, bump N in all 4 pages and in
sw.js (the CACHE variable and CORE list).

Install as an app (PWA):
- iOS (Safari): Share button → "Add to Home Screen". It opens as a
  standalone app (no address bar) with the VOID icon.
- Android (Chrome): menu → "Add to Home screen" / "Install app".
- Desktop (Chrome/Edge): the install icon in the address bar.
- Offline: the sw.js service worker caches pages and assets; pages and
  data.json are network-first so you always see fresh content.

Files:
- index.html            home page (tools, rank strip & IRMC Staff's carousel)
- fonts.html            Unicode font maker (52 styles)
- minecraft.html        gradient Minecraft nickname
- ranks.html            IRMC ranks — 5 groups: HighRanks / ADMINS / Mod /
                        Helper / Member Ranks (live preview + RGB/HEX copy,
                        hero logo, "+" button to add your own custom ranks)
- panel.html            user panel (sign in/up, GitHub device-flow login,
                        profile, IRMC rank requests, admin tools)
- auth.js               accounts engine (SHA-256 hashing, GitHub OAuth
                        device flow, rank system — 100% client-side)
- iran-minecraft.png    transparent IRMC logo at the top of the ranks page
                        (spins on hover + a slow continuous spin)
- style.css             styles (dark/light, glass, mobile menu, responsive)
- script.js             logic (bilingual, theme, unicode + gradient engine,
                        custom ranks, rank marquee, staff carousel, particles)
- bg-dark.jpg           dark nebula background photo (dark theme)
- staff/                staff avatars for the IRMC Staff's carousel
- data.json             fa/en strings, styles, presets, ranks
- manifest.json         PWA manifest (icons, name, standalone display)
- sw.js                 offline service worker
- icon-192.png          PWA icon
- icon-512.png          PWA icon (+ maskable)
- apple-touch-icon.png  iOS home screen icon

© VOID
