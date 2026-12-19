# A canvas becomes twice as large on Retina: inset:0 does not stretch it (a bug in a logo that bursts when you tap it)

> Burst particles appeared in the wrong place on high-DPI screens. A canvas with only inset:0 keeps its pixel size, so it was 2x larger in CSS on Retina.

- URL: https://koshinstudio.com/en/notes/logo-pop/
- Original (Japanese): https://koshinstudio.com/notes/logo-pop/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/logo-pop/)

Development log of Koshin Studio / October 2026

  The top page of this site has a big logo, and tapping a letter makes it pop and throw off particles. After I rebuilt the logo with my own typeface, I was told “the particles come out of a strange place, not from the letter” and “it is still shifted to the right.” Fixing it took three stages. Below I go through the causes and how I tracked them down, with the numbers I measured.

## Rebuilding the logo with my own typeface

  The old logo used Latin letters built on a Mincho skeleton. I swapped in my own typeface, Koshin Pop, which has rounded Latin letters I drew from scratch. It's under the SIL Open Font License 1.1, so using it in a logo is fine.

  I extract the outlines of the nine letters K O S H I N T U D from the font file and turn them into SVG paths (tools/logotype_pop.py). Since the logo goes out as an image, the site doesn't need to ship the font file. Each letter has a few alternate shapes (base, pop1, pop2), so I tried three combinations side by side and kept the one that looked best.

## Stage 1: after a tap, the letter did not return to its place

  I logged letter positions over time after a tap, and the letters did not return to where they started.

    Letter | Center before | 2 s after

    K (top left) | (327, 306) | (320, 313)

    S (bottom left) | (331, 442) | (323, 435)

  They ended up about 7 px off. A matrix(1, 0, 0, 1, -46, -42) was still applied, with the scale back at 1 but the position offset left behind.

  Cause: the letter's SVG <g> already had a position (transform="translate(x,0)"), and the animation library (GSAP) rewrote it with its own math. Part of that correction stuck around after the animation.

  Fix: I split the element into a layer that holds the position (outer <g transform>) and a layer that moves (inner <g class="ks-ch">), and moved the animation over to the browser's Web Animations, which drop the effect and restore the original state when they finish. On all 12 letters the centers stayed put, and the transform went back to none afterward.

## Stage 2: “it is still to the right”

  Even after that, I heard the animation still sat to the right. My numbers said particles started within 2 to 13 px of the letter's center. What I measured and what was seen disagreed.

  I'd been measuring on a 1x display, reading particle positions in screen coordinates. Once I measured on 2x (Retina) and 3x (phone) displays, I could see the CSS size of the particle canvas (#burst) was wrong.

    Display | Viewport width | Canvas width (before) | (after)

    1280 px, 1x | 1280 | 1280 | 1280

    1440 px, 2x | 1440 | 2880 | 1440

    390 px, 3x (phone) | 390 | 780 | 390

  Cause: I positioned the canvas with inset:0 in CSS, but a replaced element such as a canvas does not stretch to fill with inset:0 alone. It stays at its intrinsic size, meaning its pixel count. A 2x display doubles the pixel count, so the CSS size doubled as well and particles showed up at twice the coordinates, off toward the lower right. On a 1x display the two sizes are the same, which hides the bug.

  Fix: I set width and height to 100% explicitly, and after that the canvas matched the viewport at every pixel ratio.

## Stage 3: emit from the letter itself

  The last request was for particles to come out of the letter itself. Up to then they started at the center of the letter's box, so with a hollow letter like “O” they seemed to appear out of nowhere.

  Now I pick points along the outline of the letter's path (getPointAtLength), convert them to screen positions, and send particles outward from the letter's center with a bit of scatter. The bottom row draws each letter as a mask, so there I look up the path inside the mask the rect points to. In my screen captures, “O” throws particles from around its ring and “U” along its curve.

## What I learned

> If my numbers disagree with what people see, I check how I measured before anything else.

- Other people's screens aren't mine. I only measured on a 1x display and decided the offset was small. On a 2x display the particles came out at twice the position.

- Measure in the space people actually look at. I was counting logical coordinates, so I never saw the offset on screen.

- Check the state after an animation ends, too. Watching only the motion, I couldn't tell the letters weren't going back.

- Keep position and motion on different layers. When one element holds both, they overwrite each other.

  The numbers come from using this site's top page in a real browser (Chrome) on October 8, 2026. I have not confirmed the fix on an actual Retina device. I reproduced the 2x and 3x pixel ratios with browser settings.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/logo-pop/).

  More in English

- All English pages (https://koshinstudio.com/en/)
