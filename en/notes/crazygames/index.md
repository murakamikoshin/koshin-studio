# Rejected by CrazyGames with no reason given: I recorded the game and found four problems

> A game portal rejected my game with only “overall quality below expectations.” I recorded what the reviewer saw, found four causes and fixed them by measuring.

- URL: https://koshinstudio.com/en/notes/crazygames/
- Original (Japanese): https://koshinstudio.com/notes/crazygames/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/crazygames/)

Development log of Sushi Stack / October 2026

  I submitted Sushi Stack (https://koshinstudio.com/en/works/), my merge puzzle game, to the browser-game portal CrazyGames, and it was rejected. The only reason given was that “overall quality does not meet expectations.” So I recorded the game myself, went looking, and found four problems. I wrote this up from my commit record.

## When no reason is given

  “Quality” doesn't tell you what's wrong. My commit notes say the problems only became obvious once I recorded the game and watched it back. A reviewer plays for a few minutes and judges whatever is on the screen, so I wanted to see that same screen.

## The four I found

### 1. A black line across the screen

  The darkening effect for the background left the edge where the wall meets the floor, so a black straight line ran across the screen and a vertical seam showed at the rim of the tub, which made the whole thing look broken. I blended the boundary and made the edge fade curve off instead of stopping in a straight cut.

### 2. On a wide screen, the play area was only 30%

  On a wide screen the play area used 30% of the width and everything else was empty dark space. I moved the evolution chain (what merges into what) into the left side. Players of merge games look for that first, and I'd tucked it away inside the encyclopedia.

### 3. You couldn't see the silhouettes of tiers you hadn't reached

  Tiers you haven't reached yet show up as silhouettes. I had drawn them dark brown on a dark background, so you couldn't see them at all. Now the code can take a lighter silhouette color.

### 4. Tension never happened

  This one went deeper than looks. With auto-play, the median game took 594 moves, about 7.5 minutes, and my commit says “30 minutes for a human.” The tub never got close to full, so the dangerous moments never came, and a reviewer playing for a few minutes would never feel any pressure at all.

## How I fixed it: measuring first

  I left the size and area ratio of each tier alone, because changing them would weaken the feel of merging into something bigger. Instead I used auto-play to find what I could change without hurting that. I let my balance-testing tool take sizes and the spawn distribution as outside settings, then ran a batch of candidates and compared them.

    What changed | Before | After

    Items that fall | 3 kinds | 5 kinds (added salmon and tuna)

    Moves per game (auto-play median) | 594 | 279

    Tub rim / height | 320 / 308 | 250 / 378

    Share of screen used by the play area | 45% | 62%

    Area ratio, conger eel to spiny lobster | 1.76 | 1.40

    Leftover width when two gold tubs sit side by side | 0 px | 36 px

  Two gold tubs now fit side by side, so a gold-tub merge (merging gold tubs together) can actually happen in play. The code for it already existed, but it hadn't triggered once in 300 games. Games are about half as long now, and scores fell by roughly 20% (auto-play median went from 59,305 to 46,529), so I recalculated the ranking thresholds.

## What I learned

> “Low quality” turned out to be four separate problems.
  Two were visual, one was about where information sat on the screen, and one was about the game itself. If a rejection comes with no reason, I'd start by looking at the screen the other person saw. Tension that only builds after 30 minutes means nothing to someone who plays for a few.

  This article is written from my commit record (September 10, 2026). The result of a re-review is not included.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/crazygames/).

  More in English

- All English pages (https://koshinstudio.com/en/)
