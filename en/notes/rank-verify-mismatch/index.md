# Sushi Stack scores stopped reaching the leaderboard: I changed the game’s numbers and forgot the server’s re-check (twice)

> Honest runs of a browser game stopped reaching the online leaderboard: two game values changed without updating the server that re-checks scores. The fix, and a test that compares both sides with the same seeds.

- URL: https://koshinstudio.com/en/notes/rank-verify-mismatch/
- Original (Japanese): https://koshinstudio.com/notes/rank-verify-mismatch/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/rank-verify-mismatch/)

Development log of Sushi Stack / October 2026

  My browser game Sushi Stack (https://koshinstudio.com/en/works/sushitsumu/) has an online leaderboard. At some point runs that were played normally to the end stopped appearing on it, and the screen said “Your record did not add up, so it could not be posted.” It turned out I had changed numbers in the game and not updated the same numbers in the server’s re-check. Even after I thought I'd fixed it, there was a second mismatch left.

  I wrote this from my work on October 23, 2026 and the commits in the repository.

## What the leaderboard re-check does

  If anyone can post to a leaderboard, people will post fake scores. So along with the score, the game sends the sequence of play (when, what was dropped, what merged). The server adds the score up again and refuses it if the totals don't match (server/verify.js).

  It doesn't replay the physics (how the toppings rolled), because that won't fit in the free tier’s CPU time (10 ms per call). It just checks that the books balance:

- Drop sequence: the toppings dropped match the sequence regenerated from the seed

- Inventory: nothing merged without two of the same topping existing

- Score: adding up the recorded events gives the claimed score

- Timing: drop intervals, chain parents and order contents are within the rules

  The catch with this design is that if even one number differs between the game and the server, honest records get rejected too.

## Mismatch 1: the golden-tub bonus was still 8,000

  On September 10 I adjusted run length and rewards so that a “double golden tub” (making two golden tubs and merging them) was actually reachable. Part of that change raised the bonus for merging two golden tubs (GOLDEN_BONUS) from 8,000 to 25,000 (commit 174bb2b), but the re-check was still using 8,000.

     | Game (index.html) | Re-check (verify.js)

      Merging two golden tubs | +25,000 | +8,000

  Any run that merged two golden tubs got 25,000 from the game and 8,000 from the server, so the two always disagreed. The best runs, the ones good enough to reach a double golden tub, were exactly the ones kept off the board. I fixed it (commit 2753293) and deployed the leaderboard server.

## Mismatch 2: the falling toppings were still 3 kinds

  After the fix someone reported “A normal run that ended quickly was not posted either.” That run never got near a golden tub, so the first mismatch couldn't explain it.

  Digging further, I found that another commit from the same day, September 10 (6ebabc3), had increased the falling toppings from 3 kinds to 5: rice, egg and shrimp, plus salmon and tuna, drawn with weights (ROLL_W = [1, 1, 2, 3, 2]). The re-check was still drawing from 3 kinds with equal odds.

     | Game | Re-check

      Kinds of topping | 5 (weighted) | 3 (equal)

      How each drop is drawn | One random number, subtract weights until it runs out | One random number × 3, rounded down

  So the sequence rebuilt from the seed drifts almost every time, and the first drop that differs gets rejected as “sequence does not match.” That means since September 10, almost every normal run should have been rejected, golden tub or not. The golden-tub bug had been hiding behind this bigger one.

  I can't tell how many players were affected, because the server code didn't count rejected records.

## There was a warning comment, and it happened anyway

  Since the first version, the top of verify.js has said:

> The constants here must equal the ones in index.html. Touching only one side rejects honest records, so always change both.

  So the warning was right there. Even so, in about 30 minutes on September 10 (14:05 to 14:34) I pushed five tuning commits to the game and none of them touched the re-check. A note in the code doesn't keep the code in sync. I assumed it would break again and made a script check it instead.

  tools/verify-sync.mjs checks two things:

- The scoring constants (merge points, golden-tub bonus, chain cap, drop interval and so on) and formulas (chain multiplier, order rewards) are the same in the game and the re-check

- Given the same 6 seeds, the game’s rollItem() and the re-check’s makeRoller() each produce 2,000 drops, and the sequences match

  When I ran it on the code from before the fix, it caught both the golden-tub bonus and the sequence mismatch (on all 6 seeds). After the fix all 12,000 drops matched. It's also the first step of the combined check (tools/check.mjs).

  A test that only compared constants wouldn't have found the second mismatch (the weights), since what changed was the way of drawing itself rather than a number. It took a test that runs both sides and compares their output.

## Confirming with the real game

  Even with the comparison passing, I wanted to know that records from the real game would pass. I used my balance tool, which fast-forwards the game on a virtual clock and has a bot play, and fed records written by the actual game into the re-check.

    Mode | Runs | Re-check | Score range

      Free play | 4 | All 4 passed | 36,368 – 54,836

      Orders | 4 | All 4 passed | 81,857 – 166,105

  All 8 matched, right down to the recounted score. After that I deployed the leaderboard server again and played the live game to confirm the score was posted.

  None of the 8 bot runs reached a double golden tub, so the path through merging two golden tubs is confirmed only by comparing constants, not by a real record.

## What I learned

- If the same number lives in two places, changing one breaks the other. A comment didn't stop it.

- “Fixed” may mean only one cause is fixed. Before calling it done, I should have checked whether the cause I fixed explained the reported symptom (runs not posted even without a golden tub).

- I was not counting rejections. The server rejected records silently, so I don't know how many people hit this. Next I want to count rejections by reason (sequence, score and so on) so I notice when they go up.

- Turn comparison tests into tests that run both sides. Comparing numbers can't catch a change in how values are drawn.

  Related: halving the leaderboard’s free-tier usage (https://koshinstudio.com/en/notes/ranking-free-tier/) and making the 10-second game’s ranking fair (https://koshinstudio.com/en/notes/stopwatch-rank/).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/rank-verify-mismatch/).

  More in English

- All English pages (https://koshinstudio.com/en/)
