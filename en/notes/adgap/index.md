# Measuring the gap between ads in time, not in plays

> Why I replaced “one ad every 5 plays” with “7 minutes since the last ad” in a browser game, how it behaves, and what I still do not know.

- URL: https://koshinstudio.com/en/notes/adgap/
- Original (Japanese): https://koshinstudio.com/notes/adgap/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/adgap/)

Development log of Sushi Stack / October 2026

  Sushi Stack can put one ad in the break between one game and the next. I first set it to “one ad per 5 plays,” then changed it the next day to count time instead of plays. Here's why, and how it behaves now.

  This site doesn't show ads yet (the ad loader is left empty). I built this ahead of time so it's ready when ads go on.

## The first rule: one ad per 5 plays

  The first version went in on September 7. Every 5 plays, an ad came up before “one more game,” and never on the first play, because I didn't want an ad to be anyone's first impression. The game checks whether it's running on CrazyGames, Poki or Google and uses that SDK if it finds one. If not, it just carries on.

## Why it did not fit

  I dropped play counting the next day, September 8. The commit lists two reasons.

- If one game is long, ads never appear. A game can last 30 minutes, which puts the 5th play 2.5 hours in. Hardly anyone plays that long.

- If games end quickly, ads appear one after another. Lose a few quick games in a row and you get several ads within minutes.

  Both problems come from counting plays. Players don't really mind how many ads they see; they mind the time between ads. So I switched to counting time.

## The rule after the change

- No ad on the first game, same as before.

- If someone hasn't seen an ad yet, they get one at the break after their second game.

- From then on, an ad shows at the next break only if at least 7 minutes have passed since the last one.

  The browser keeps the time of the last ad (localStorage) and nothing goes to a server. Here's what I checked:

    Situation | Ad

    First play | None

    Second play (no ad shown yet) | Shown

    1 minute / 6 minutes since the last ad | None

    8 minutes since the last ad | Shown

    After a long game (40 minutes) | Shown

  With the old version (one ad per 5 plays) I ran 7 games against a fake CrazyGames SDK. I confirmed that “an ad appears once after the 5th game” and that “with no SDK, none appears and there are zero errors.” With the time version I also made sure the game screen always comes back after an ad finishes.

## What I noticed while writing

  The commit doesn't say how I landed on “7 minutes.” I didn't write the reason down anywhere.

  The part that bugs me most is game length. The commit says “a game can take 30 minutes,” and the September 10 commit later spelled it out as “median 7.5 minutes in auto-play, 30 minutes for a human.” So the 30 minutes was a guess and not a measured number. Only the auto-play figure of 7.5 minutes (7.7 minutes in the conger eel article (https://koshinstudio.com/notes/anago/), in Japanese) was actually measured.

  Also, on September 10 games got half as long, which makes the first table out of date. I redid the numbers, taking an auto-play game as half of 7.7 minutes, so about 3.8 minutes:

    Length of one game | One per 5 plays (old) | One per 7 minutes (new)

    About 3.8 min (auto-play, after halving) | One per about 19 min | About one per 2 games

    About 15 min (half of “30 for a human”) | One per about 75 min | Every game

  I still haven't measured how long a game takes a real person, and without that I can't say whether 7 minutes is too long or too short. I need to measure game length before I turn ads on.

## What I learned

> When you count plays, ad frequency swings with how people play. When you count time, it stays steady.
  Switching to time didn't automatically make the frequency right, though. Until I know how long a person takes per game, I can't tell if 7 minutes is a good gap. That's the first thing I'll measure when ads are about to go on.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/adgap/).

  More in English

- All English pages (https://koshinstudio.com/en/)
