# The streaming buttons were shown even for titles you could not watch: making the quiz result screen true

> The anime quiz showed the same two streaming buttons for every title; about 29% were wrong. How I narrowed buttons by availability and fixed image problems.

- URL: https://koshinstudio.com/en/notes/result-screen/
- Original (Japanese): https://koshinstudio.com/notes/result-screen/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/result-screen/)

Development log of the Anime Type Diagnosis / October 2026

  The result screen of the Hardcore Anime Type Diagnosis (https://koshinstudio.com/en/works/shindananime/) shows the cover of your title of fate and “where to watch” buttons. In the first version, both the buttons and the images showed things that differed from reality. I went back to my data to count how far off they were.

## The streaming buttons were the same two for every title

  At first the result screen had streaming buttons for only DMM TV and U-NEXT, the same two for every title. A button takes you to that service’s search page, but the title isn't always on that service.

  The quiz data records which services stream each title (from Filmarks streaming information), and 4,489 (73.7%) of the 6,091 titles have it. For those 4,489, I checked whether the two old buttons actually led somewhere you could watch:

    The two buttons of that time | Titles | Share

    Both point to a place you can watch | 3,192 | 71.1%

    At least one points to a place you cannot watch | 1,297 | 28.9%

      of which both are places you cannot watch | 295 | 6.6%

  For roughly one title in three or four, the button didn't find the title and you ended up on “page not found.”

## The fix: only show services that have the title

- I increased the services from 2 to 12 (Netflix, Prime Video, Disney+, U-NEXT, Hulu, DMM TV, ABEMA, d Anime Store, FOD, TELASA, Lemino, Bandai Channel). I opened each search URL in a browser to check it worked.

- A title gets buttons only for services in that title’s availability.

- Showing every one would make the result card too tall, so I put the big services first (in the order Netflix, Prime Video, Disney+, U-NEXT, Hulu) and show only the top 3.

- For titles with unknown availability (the other 26.3%) I can't check, so they get the 3 most popular services like before.

  While doing this I noticed DMM TV’s search URL was returning 404 (I changed /vod/search/ to /vod/list/).

  Availability is as of when the data was collected. Streaming lineups change, so a title may be gone by the time you press the button.

## The images had the same problem

  Some cover images were wrong, and some didn't show up at all.

- http images do not appear. The quiz is served over https, so the browser blocks any http:// image as mixed content. (One official site had no certificate at all.) I now treat http images as missing and use a later https image instead.

- Placeholder pictures were shown as real. “No image” placeholders and generic images an official site reuses everywhere aren't the actual art, so I reject them now.

- Logos got mixed in. Filmarks’ sharing image is a 240×240 square, and when the poster isn't square they fill the margin with their logo. I switched to preferring another image on the page (260×364, which keeps the poster ratio). After fetching all 7,247 entries again, 4,477 use a poster-ratio image (89 are still the old shape).

- No image at all. Mostly this was because Annict and Filmarks split titles differently, so the titles didn't match up. Borrowing images from the same series took the share with an image from 77% to 86%.

  Now 92.5% of the 6,091 titles in the quiz have an image.

## What I learned

> People trust a result screen based on what happens when they tap it, more than on how it looks.

- Showing the same thing to everyone is easy, but wrong nearly 3 times in 10. Check the real data (availability) and filter on it.

- Decide what to show when you “don’t know.” For the 26.3% with unknown availability I fall back to the usual top 3.

- Reject what is not the real thing. I decided a blank is better than a placeholder, a generic image or one with a logo on it.

  The shares in this article were counted on the quiz data (6,091 titles) as of October 8, 2026. The image counts come from the commit record (September 25, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/result-screen/).

  More in English

- All English pages (https://koshinstudio.com/en/)
