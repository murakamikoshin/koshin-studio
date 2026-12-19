# Works on my machine, breaks when deployed: four incidents shipping a static site to Cloudflare Pages

> Stale cache, breadcrumbs that multiplied each build, a symlink into my own environment, and local-only images: four deploy incidents on Cloudflare Pages.

- URL: https://koshinstudio.com/en/notes/deploy-gotchas/
- Original (Japanese): https://koshinstudio.com/notes/deploy-gotchas/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/deploy-gotchas/)

Development log of Koshin Studio / October 2026

  This site is assembled from HTML and deployed to Cloudflare Pages. One day in September I hit four “works on my machine, breaks when deployed” problems, one after another. Here they are in order, taken from my commit record.

## 1. I fixed it, but the old version kept running

  I fixed the way the logo bursts, but returning visitors kept seeing the old animation. The file names of style.css and motion.js did not change, so any browser that had loaded them once kept its copy for a day. My own screen always had the fresh files after a deploy, which is why I missed it.

  The fix was to add a tag built from the file's contents (the first 8 hex digits of its sha1) to the name, like style.css?v=19008d13. If the contents change, the browser sees a new file and fetches it. I did the same for the font, because when I rebuilt it with more characters, browsers still holding the old one showed empty boxes (tofu) instead of text.

  With names changing on every edit, I could raise the cache lifetime from 1 day to 30 days. I also checked that a rebuild doesn't stack extra tags and that identical contents always get the same tag.

## 2. Contents multiplied every time I rebuilt

  The breadcrumb list on the Sushi Stack page had grown to 14 items. My build rewrites finished HTML: it removes whatever it inserted last time, then inserts again. When the removal step fails to match, copies pile up with every build.

- Breadcrumbs: the regular expression for removal only looked for class="crumbs", and the real element also had an aria-label, so it never matched.

- RSS link: nothing removed it at all, so a new one got added each time.

  I wrote a check to catch this kind of bug automatically. Mainly it will build twice and report any page that differs by even one character, and it also looks for duplicated headers, footers, bodies, breadcrumbs and headings. It caught the RSS bug as soon as I added it.

## 3. I had committed a symlink that points into my own environment

  tools/node_modules was a symbolic link pointing inside this environment. Once it was committed, it pointed at nothing on any other machine, and the deploy tool (wrangler) got stuck while counting files. That really did happen. I untracked it and added a check that flags any symlink in the tracked files.

## 4. It worked only on my machine

  My machine has images that aren't in git, plus leftovers from earlier builds. Thanks to those, things work only locally and give a 404 once deployed. The favicon on the play pages was one of these.

  So I added a check that copies only what's committed into a separate folder, rebuilds it there and loads every page. Files I chose not to ship (the ones in .assetsignore) get left out of the copy the same way they are on deploy. On that run 8 files were left out, and nothing was missing on any of the 12 pages.

## What I learned

> My own machine was the thing I should have trusted least.

- If a file keeps the same name, browsers keep the old contents. I put a tag of the contents in the name now.

- I find rebuild bugs by building twice and comparing. The first build always looks fine.

- What's on my machine isn't what I ship. I check from a fresh clone.

  I didn't spot any of the four by clicking through the site. They were found only after I added checks.

  This article is written from my commit record (September 8, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/deploy-gotchas/).

  More in English

- All English pages (https://koshinstudio.com/en/)
