# Japanese text garbled in the CrazyGames preview: the file was correct, the cause was never found, so I escaped to ASCII

> One character broke in a game portal’s preview though the file bytes were correct. How I made the game immune without finding the cause.

- URL: https://koshinstudio.com/en/notes/ascii-text/
- Original (Japanese): https://koshinstudio.com/notes/ascii-text/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/ascii-text/)

Development log of Sushi Stack / October 2026

  Someone reported that when Sushi Stack (https://koshinstudio.com/en/works/) was opened in a game portal's preview, just one character, 連 in “大連鎖！” (Big Chain!), showed up broken. I checked the file and the character was stored correctly. I never found the cause, so I changed the text into a form where breakage can't happen. This comes from my commit record.

## Only one character breaks

  The report came from the CrazyGames preview. When you get a chain in the game, “大連鎖！” pops up, and that one character, 連, was drawn broken. Everything else was fine.

  The first thing I checked was the game file. The bytes were correct, so my file wasn't the problem. It had to be breaking somewhere on the way to the portal, or in how the portal read it, and the commit doesn't say which. I have not identified the cause.

## How to fix something whose cause you cannot find

  If the cause is somewhere I can't touch, the next best thing is text that survives no matter where things break.

- Write displayed text in ASCII only. No Japanese characters go into the file directly: scripts use \uXXXX, and HTML text and attributes use &#xXXXX;. Multibyte characters can get mangled along the way, but plain ASCII has nothing to mangle.

- Let a tool do the replacing (tools/asciify.mjs). I write in Japanese and then run the tool, which gives the same output however many times I run it. Comments stay in Japanese so I can still read them (they never show on screen).

- Add a font with the kanji at the end of the font stack. That covers the case where a font simply doesn't have the character.

## Two other problems found in the same check

- Emoji don't show on some devices. The globe and mobile phone emoji were missing on some devices, so I redrew them as SVG shapes.

- Floating text during a chain piles up and can't be read. Text that pops up close together now shifts upward so it doesn't overlap.

## The next day: do 14 languages fit in their boxes?

  The game supports 14 languages. Translations often run longer than the Japanese and spill out easily, especially in the PC side column (192 px wide) and inside cards. I added a tool that cycles through every language and counts anything that pokes out of its parent box or makes the page scroll sideways.

  Result: no overflow in 14 languages × 2 screen sizes. Like the broken character, “nothing overflows” is something I trust more when it's counted than when I eyeball it.

## What I learned

> If I can't find the cause, I stop relying on the part where it lives.

- A correct file doesn't guarantee a correct screen. I can't fix what happens on the way or how the portal reads the file.

- Write down what you don't know. I still don't know why 連 broke. Escaping to ASCII didn't fix the cause; it just made the game immune to it.

- Let a machine count visual breakage. Checking 14 languages by eye isn't realistic.

  This article is written from my commit record (September 7 and 8, 2026). The cause of the broken character isn't in the record, so it isn't written here.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/ascii-text/).

  More in English

- All English pages (https://koshinstudio.com/en/)
