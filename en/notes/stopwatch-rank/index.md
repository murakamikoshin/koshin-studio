# Making a 10-second stopwatch ranking fair: 3 decimals, ties and write counts

> Why I truncate to three decimals so coarse clocks get no advantage, how ties (a 1/333 chance) are broken, and how I counted KV writes on the free tier.

- URL: https://koshinstudio.com/en/notes/stopwatch-rank/
- Original (Japanese): https://koshinstudio.com/notes/stopwatch-rank/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/stopwatch-rank/)

Development log of the 10-second stopwatch / October 2026

  Stop at exactly 10 seconds! (https://koshinstudio.com/en/works/) is a game where you count ten seconds in your head and hit stop. You get three tries, and a smaller error is better. Adding a ranking meant deciding what counts as fair in three places. I wrote this from the README and the code comments in the repository.

## Showing three decimals

  The error is measured with the browser’s performance.now(). According to the README, browsers make this clock less precise on purpose as a security measure (Spectre): Chrome uses 5-microsecond steps, and Safari and Firefox use 1 millisecond.

  If the error were shown to 6 decimal places, a device with a coarser clock would land on 000 more often and get an advantage. The README guesses iPhones would end up at the top. So I decided to cut to 3 decimals and align all devices. To start the timer I use the event.timeStamp of pointerdown rather than click, since click adds a bit of delay.

## Ties are more common than you'd expect

  With 3 decimals, each attempt has a 1/1000 chance of an exact 0.000, so the chance that one of three attempts is 0.000 is about 1/333. On a “best of three” board, ties at 0.000 will pile up.

  To break ties, the one with the smaller total error in the other two attempts ranks higher, and if that's equal too, whoever submitted first wins. That way someone who hit 0.000 and did well on the other two ranks above someone who got lucky once.

  The “total” and “average” rankings always have the same order (one is the other divided by 3), so I made them one board. I added a separate “best single attempt” board, with the idea that the average shows skill and the best single shows luck.

## Counting writes

  The ranking runs on Cloudflare Workers and KV (a key-value store). The code comments say the free tier allows 1,000 KV writes a day, so I set these rules to stay under that:

- Each mode’s board is stored under one key, so a submission writes at most twice (today’s board and all-time).

- If a submission doesn't make the ranking, or it's worse than that name’s previous entry, it's not written at all.

- Each name keeps only one row, so nobody can fill the board with their own entries.

  Scores are reported by the client, so there's no stopping cheating, and the README says as much. The plan is that it is reset every day. Days roll over on Japan time, and each day’s board is deleted after 3 days.

## Fixes around launch

- The range of accepted error. It accepts anything up to the slowest result the screen can display (99.999 seconds in 10-second mode). Bad results are fine to accept because they won't stay on the board anyway.

- Do not cache the read before a write. With even a short cache on KV reads, the new value gets written on top of stale data and submissions that came in between disappear. So the read right before a write skips the cache, and reads that only display the board still use it.

- Retry when it could not connect. Originally, if the game couldn't reach the ranking on load, it hid the ranking box and never tried again, even if the backend came back while you were playing. Now, if the box is still hidden after your three attempts, it tries once more.

- Stay quiet. Until it connects, there's no ranking box and no apology message. I'd rather show nothing than an empty box or red error text.

## A mistake on launch day

  The first time I deployed to Cloudflare Pages I left out --branch, and whatever working branch I was on got registered as the production branch. From then on, deploying with --branch main only made a preview and the public URL stayed the same. I did not notice for an hour.

  I set the production branch back to main in the dashboard. Something else that confused me: the branch name on the “Production” row of the deployment list is the name at the time that deployment was made, and changing the setting doesn't update it. The actual setting is in the “Production branch” column of the project list.

## What I learned

> Whether a ranking feels fair came down to decimal places, tie rules and how many writes I could afford.
  None of that sounds like it has anything to do with fun. Still, cutting to three decimals and deciding tie-breaking in advance make a real difference to whether players believe the ranking.

  I wrote this from the repository’s README, the code comments and the commit record (September 8 to 12, 2026). The clock precision per browser is as stated in the README.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/stopwatch-rank/).

  More in English

- All English pages (https://koshinstudio.com/en/)
