# The conger eel was too big: finding why a merge puzzle’s last piece was out of reach

> I could never reach my puzzle’s last piece. Statistics from hundreds of auto-played games showed the real cause: everything was too big for the tub.

- URL: https://koshinstudio.com/en/notes/anago/
- Original (Japanese): https://koshinstudio.com/notes/anago/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/anago/)

Development log of Sushi Stack / September 2026

  Added on October 8, 2026. The numbers in this article are from the September 8 version. I changed the sizes and the falling pieces again on September 10 (see “Afterward” at the bottom).

  After I finished Sushi Stack (https://koshinstudio.com/works/sushitsumu/), one thing kept bugging me: I could never get to the last piece, the golden sushi tub.

  No matter how many times I played, I barely even saw the spiny lobster, the piece right before it. My gut said the conger eel (anago) was too big. But adjusting sizes by feel usually breaks something else, so I decided to measure first.

## Building a way to measure

  The game is a single HTML file and runs on requestAnimationFrame. Normally a game takes minutes, so I swapped in my own clock: I intercept requestAnimationFrame and setTimeout and run them as fast as I want. With the drawing code emptied out too, a game finishes in about 2 seconds.

  Then I wrote a so-so bot that merges first and waits for the pile to settle before placing, and let it play.

## What a hundred games showed

  First I ran a hundred games without changing anything.

  score   min 12,337 / median 21,664 / max 44,622
best piece reached   otoro 43 games  anago 52  spiny lobster 4  golden tub 0
  The golden tub: zero. To see where it got stuck, I lined up the yield for each step up (how often two of one piece actually became one of the next), and the answer jumped out.

    Merge | Yield

    Salmon → tuna | 94.0%

    Tuna → ikura gunkan | 91.9%

    Ikura gunkan → uni gunkan | 86.9%

    Uni gunkan → otoro | 71.4%

    Otoro → anago | 55.2%

    Anago → spiny lobster | 13.1%

    Spiny lobster → golden tub | 0.0%

  The yield slides down slowly, then drops off a cliff at the anago. Of the 61 anago made, 53 (87%) were still sitting there when the game ended, and only 8 ever merged.

## The conger eel really was off

  Once I put the sizes side by side, it was obvious. The tub is 336 wide on the inside.

    Piece | Width | Height | Width / inner | Growth from previous

    Otoro | 149 | 83 | 44% | ×1.34

    Anago | 247 | 71 | 74% | ×1.66

    Spiny lobster | 230 | 107 | 68% | ×0.93

    Golden tub | 210 | 210 | 62% | ×0.91

  The anago was the widest piece in the whole game, wider than the spiny lobster after it and even the golden tub at the end. Its width jumps by 1.66, while the other tiers grow by 1.0 to 1.34.

  So when an anago lies flat, the space left next to it is 336 − 247 = 89. Nothing bigger than salmon (width 85) fits there, so uni and otoro can't. The anago stretched across the tub and blocked everything behind it.

  The areas, on the other hand, stepped up neatly. Every tier was 0.70 to 0.71 times the combined area of the two pieces below it. Only the widths were out of order.

## Fix it, but measure first

  I cut only the width to 4/5 (247 → 198) and ran another hundred games.

     | Median | Max | Anago | Spiny lobster | Anago → lobster yield

    247 × 71 (original) | 21,664 | 44,622 | 61 | 4 | 13.1%

    198 × 71 | 24,858 | 47,392 | 79 | 12 | 30.4%

    205 × 85 (keep the area) | 25,149 | 36,350 | 33 | 1 | 6.1%

  The third row surprised me. Making it thinner but keeping the same area left the late game completely stuck. Thinness itself wasn't what helped. What helped was that the anago no longer reached across the tub, so big pieces could sit next to it.

## Still, the golden tub is out of reach

  Spiny lobsters now showed up three times as often, but the golden tub was still at zero, and I ran into another wall.

  Only three kinds of pieces fell: shari, tamago and shrimp. Take away the gari and each drop is worth just 2.217 shari-equivalents. Compare that with what each piece costs:

    To make | In shari | Drops needed with zero waste

    1 anago | 256 | 115

    1 spiny lobster | 512 | 231

    1 golden tub | 1,024 | 462

  Measured games had a median of 280 drops and 426 at most. Even with zero waste, a game didn't have enough moves. A spiny lobster needs 231, right on the edge, which fits the 12 in a hundred I measured.

## The real cause: the sushi was too big

  In Suika Game some players manage “twin watermelons,” which only works because the last fruit is small enough for the box. So I checked mine.

  With one golden tub in place, I must make a second spiny lobster
  golden tub 210 + lobster 107 + lobster 107 = 424px  >  usable height 302px
  side by side: lobster 230 × 2 = 460px               >  inner width 336px
  It fits neither on top nor side by side. Luck and skill don't come into it: there's simply no room for it.

  So I tried shrinking every piece to 0.8 of its size. That takes the golden tub from 210 across to 168, exactly half of the tub's inner width of 336.

     | Median | Max | Reach golden tub | Reach lobster | One game

    Original size | 24,858 | 47,392 | 0 / 100 games | 12% | 3.7 min

    0.8x | 58,741 | 103,630 | 7% | 65% | 7.7 min

  Finally the way was open. The spiny lobster shows up in most games, and the golden tub about once every dozen or so. No game out of sixty made a second one, and I think that's fine. The golden tub now feels rare but reachable.

## I redrew the ranks too

  Scores came out 2.4 times higher, so every rank threshold had to be redone. Every game that reached the golden tub scored 86,000 or more, so I put the top rank at 85,000. That's the same number as before, but it means something different now. It used to be a line nobody could reach. Now it means “make the golden tub and you are a legend.”

## I measured again after release

  I ran three hundred games again on the fixed version, with the same contents as the published one. The picture looked the same as it did at 100 games.

    Measured | 300 games

    Median score | 59,305

    Highest score | 163,426

    Reached grilled anago | 99%

    Reached spiny lobster | 73%

    Reached golden sushi tub | 10% (31 games)

    Two golden tubs in one game | 0

    Length of one game (median) | 7.7 min

    Pieces placed (median) | 589

    Longest chain | 10

  The bot is tools/sim/bot.js. It merges first and waits for the pile to settle before placing. A person might play better or worse, but it's good enough for comparing before and after on the same terms.

## What I learned

> My hunch was right, but the cause wasn't where I expected.
  I was right that the anago was too big. But making only the anago thinner didn't change the late game, and the real problem turned out to be that all the sushi was too big for the tub. If I'd picked one suspect and fixed just that, I doubt I'd ever have found it.

  Getting stats from three hundred games took about ten minutes all told. That was far quicker and more trustworthy than adjusting by feel three times and playing to check.

## Afterward (September 10): I changed it again

  After writing this, I submitted the game to CrazyGames and got rejected (details in another article (https://koshinstudio.com/en/notes/crazygames/)). Looking back, the tub never got tense even once in the few minutes a reviewer plays. The commit has the numbers: with auto-play, a median game is 594 moves and 7.5 minutes. 30 minutes for a human. The tub never fills up, so the close calls never come.

  I kept every tier's size and area ratio as they were. I only changed things that wouldn't spoil the feel of pieces growing as you merge, and I picked each change by measuring with auto-play.

- Falling pieces from 3 kinds to 5. Salmon and tuna joined shari, tamago and shrimp (weights 1:1:2:3:2). Each move adds more to the pile, so the median dropped from 594 to 279 moves, and more games reach the higher tiers.

- The shape of the tub. The rim went from 320 to 250 and the height from 308 to 378, so the play area now covers 62% of the screen instead of 45%.

- Spiny lobster and golden tub scaled another 0.89x. The area ratio from anago to spiny lobster had jumped to 1.76 on its own; it's now 1.40, in line with the rest. With two golden tubs side by side, the leftover space went from 0 px to 36 px, so a double golden tub (two golden tubs merging) can actually happen in play now. The code for it already existed, but it hadn't happened once in 300 games.

  With games half as long, scores dropped by about 20% too (auto-play median from 59,305 to 46,529). I set new rank thresholds from the quantiles of 60 games so the spread matches what it was before (apprentice 7%, journeyman 28%, head chef 40%, master 17%, legend 8%). I also raised the double golden tub reward from 8,000 to 25,000, since the merges leading up to one golden tub already add up to about 34,000 points.

  A double golden tub needs 275 moves even with zero waste. Auto-play takes about 2.0 times the ideal number of moves to make one golden tub, so it can't get there (0 in 40 games). The idea is that only a player who keeps the pile tidy and plays well can reach it.

  The numbers in the “0.8x” table above (median 58,741, 7.7 minutes a game and so on) are from the September 8 version and don't match the current game.

  Related

- Sushi Stack (work page, Japanese) (https://koshinstudio.com/works/sushitsumu/)

  Play (https://koshinstudio.com/play/sushitsumu/)

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/anago/).

  More in English

- All English pages (https://koshinstudio.com/en/)
