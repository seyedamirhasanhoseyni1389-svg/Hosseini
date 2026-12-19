==========================================
 VOID — Pure Static Site (HTML/CSS/JS)
==========================================

[فارسی]

این پوشه یک سایت کامل و استاتیک است: فقط ۸ فایل، بدون هیچ زیرپوشه،
بدون Next.js / React / npm / مرحله بیلد. برای انتشار روی GitHub Pages:

1) محتویات همین پوشه (۸ فایل، نه خود پوشه) را در ریشه‌ی مخزن GitHub
   آپلود کنید — یعنی index.html باید دقیقاً در ریشه‌ی مخزن باشد.
2) در مخزن به Settings → Pages بروید.
3) در بخش «Build and deployment»، گزینه‌ی Source را روی
   «Deploy from a branch» بگذارید.
4) Branch را main و Folder را / (root) انتخاب کنید و Save بزنید.
5) بعد از یک دقیقه، سایت روی https://<username>.github.io/<repo-name>/
   (یا <username>.github.io برای مخزن username.github.io) در دسترس است.

نکته: صفحه‌ها را با دابل‌کلیک از روی هارد باز نکنید (file://)؛ چون
مرورگرها fetch('data.json') را در حالت file:// مسدود می‌کنند. سایت باید
روی HTTP/HTTPS سرو شود — روی GitHub Pages همینطور است.

فایل‌ها:
- index.html        صفحه‌ی اصلی (خانه / درباره / سازنده)
- fonts.html        فونت‌ساز یونیکد (۵۲ استایل)
- minecraft.html    نام گرادیانی ماینکرفت
- ranks.html        رنک‌های IRMC (پیش‌نمایش + کپی کد RGB/HEX)
- style.css         استایل (تم تاریک/روشن، گلس، گرادیان، ریسپانسیو)
- script.js         منطق (دوزبانه، تم، موتور یونیکد و گرادیان)
- data.json         متن‌های فارسی/انگلیسی، نام استایل‌ها، پریست‌ها، رنک‌ها
- README.txt        همین فایل

[English]

This folder is a complete static site: exactly 8 flat files, no
subfolders, no Next.js / React / npm / build step. To publish on
GitHub Pages:

1) Upload the CONTENTS of this folder (the 8 files, not the folder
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

© VOID — Created by AmirHassan Hosseini
