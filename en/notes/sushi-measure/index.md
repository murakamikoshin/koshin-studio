# “The pile settles at 89%” was wrong: my measurement was what was wrong

> Rebalancing a merge puzzle, I found my measurement had counted falling pieces. Three causes: a backward size ladder, a pit-shaped tub, and pieces tunneling the floor.

- URL: https://koshinstudio.com/en/notes/sushi-measure/
- Original (Japanese): https://koshinstudio.com/notes/sushi-measure/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/sushi-measure/)

Development log of Sushi Stack / October 2026

  Sushi Stack (https://koshinstudio.com/en/works/) is a falling puzzle: drop toppings, bump matching ones together so they merge into bigger ones, and keep going until the tub fills up. While I was tuning the balance, I found out that one of my own measurements had been wrong. Below is what was off, how I caught it, and how I fixed it, using the numbers from my commits.

  The numbers in this article are as of September 7, 2026. After this, the sizes of the pieces were scaled by 0.8 across the board, and changed again on September 10 (the kinds of falling pieces and the shape of the tub) (written in the conger eel article (https://koshinstudio.com/notes/anago/), in Japanese). So today's numbers are different.

## “It settles at 89%” was wrong

  My first measurement said the pile “settles at 89% of the tub’s height.” If that were true, you could keep stacking forever without overflowing, and you'd never lose.

  When I measured again, I saw that the number was off because I had counted the piece that was still falling. The pile actually kept rising, just very slowly: after 240 drops, the tub was only a third full. So you couldn't lose, but not because the game was well balanced. The pile simply never got high enough to lose.

## Three causes

  In the commit I split the problem into three causes, and I measured each one to confirm it before fixing it.

### 1. The size ladder went backward in three places

  I lined up the pieces by equivalent radius (the radius of a circle with the same area) and found three spots where a merge gave you a smaller piece than the one before it.

- Tamago was smaller than shari

- Otoro was smaller than uni

- Anago was smaller than otoro

  Because merges shrank things, more than half of what I dropped disappeared right away on the busiest step, “shari → tamago.” I rebuilt the sizes as a ladder that only goes up, with each step 1.19 times the last.

### 2. The pieces were too small for the tub

  I had been using the whole 9:16 portrait area as the tub, so it looked more like a deep pit than a sushi tub. I made the tub shallow enough to sit in the lower half of the screen and filled the space above with a noren curtain (with the game name on it) and a plank wall. The deadline line, where you lose if the pile crosses it, is now just the rim of the tub.

### 3. Big pieces fell through the floor

  In the physics, the walls and floor were only 12 thick, same as the drawing, so heavy pieces tunneled through that one plank and dropped out of the tub. I raised the thickness to 80 and nudged merged pieces back out when they spawned inside a wall. I also added a cleanup step for anything that still spills out (sweepStrays).

## The numbers after the fix

    What I measured | Before | After

    How full the tub is after dropping 240 | about a third | —

    Drops until game over | not reached | 385 (rank: journeyman)

    Score (same conditions) | 7,298 | 10,658

  Now the pile creeps up and down near the rim, then a big merge suddenly clears space, which is the kind of tension this sort of game needs. The score went up because the pieces that used to fall through the floor stay in play. I checked that the 9:16 layout holds from iPhone SE to 15 Pro Max, in landscape, and on desktop, with no overflow or errors, and that it stays at 60 fps with a full tub.

## What I learned

> What you measure is not necessarily what you want to know.
  The first “89%” included the falling piece, so it never measured the height of the pile at all. Next time a result looks too good, I'll check what's being counted before I trust the number. After the fix, I measured again the same way as in the conger eel article (https://koshinstudio.com/notes/anago/) (hundreds of auto-played games).

  The numbers in this article come from my commit record (September 7, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/sushi-measure/).

  More in English

- All English pages (https://koshinstudio.com/en/)
