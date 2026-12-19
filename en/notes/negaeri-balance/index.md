# Setting the rules of Negaeri Shogi by playing AI against AI: one change that worked, six that broke

> A 6×6 board game where sandwiched pieces defect. Instead of guessing the numbers, I ran 40 to 100 AI-vs-AI games per rule. Flips per move went from 2% to 81%, removing the king guard ended games in 17 moves, and the first-move edge is still unsolved.

- URL: https://koshinstudio.com/en/notes/negaeri-balance/
- Original (Japanese): https://koshinstudio.com/notes/negaeri-balance/
- Published: 2026-10-17
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/negaeri-balance/)

Development log of Negaeri Shogi / September 2026

  Negaeri Shogi (https://koshinstudio.com/en/works/negaeri-shogi/) is a shogi-style game on a 6×6 board played a bit like Othello. Pieces you sandwich defect to your side and are promoted at the same time. If the new moves of a promoted piece create another sandwich, the flips continue. That is a chain.

  The rules come down to about ten numbers, and I didn't pick them by feel. For each candidate I ran dozens of AI-vs-AI games and measured what happened. Only one change really worked, and most of the others broke the game in some way. This page records how they broke.

  The numbers come from the measurement log in the game’s README (as of 13 September 2026). These are AI-vs-AI results. Balance between human players has not been verified enough yet.

## What I measured, and how

  The AI is an alpha-beta search I wrote for this game. I had two depth-3 AIs play each other and counted these:

- Share of drops that cause a flip. When it's low, most moves don't do anything.

- Average game length. Very short games usually mean one side ran away with it.

- First player’s win rate. Closer to 50% is fairer.

- Share of games with a chain of 3 or more. Chains are what the game is about.

- Lead changes. With too few, whoever gets ahead early just wins. With too many, the lead swaps every move and it feels random.

  I compared candidates at 40 games each and used 100 games for the final numbers. You can re-run all of it with the README commands (npm run report, npm run sweep).

## The first rules hardly flipped anything

  At first a sandwich only counted along the directions a piece can move in shogi. In AI-vs-AI games only 2% of drops caused a flip, games lasted 16 moves, and the first player won 71%. For a game built around flipping, almost nothing flipped.

    Stage | Drops that flip | Avg. moves | First player wins

      Start (move directions only, empty board) | 2% | 16 | 71%

      All 8 directions | 8% | — | —

      Formation start position | — | 29 | —

      Pieces next to the king are safe | 42% | 51 | 33%

      One extra pawn in hand for the first player | 42% | 61 | 47%

      Board edge counts as the end of a sandwich | 81% | 53 | 59%

  The first player’s win rate jumps around (71%, 33%, 47%, 59%) because each rule change shifted the advantage somewhere else, so I had to measure again after every change.

## The change that mattered: using the edge as an anchor

  If a run of enemy pieces ends at the edge of the board, I count it as sandwiched, so pieces pushed up against the edge all defect together. That took flipping drops from 42% to 81%. Here it is next to the other ideas, at 40 games each:

    Idea | Flips per move | Games with a 3+ chain | Lead changes

      Before | 0.76 | 15% | 7.0

      Edge as anchor | 2.51 | 85% | 7.4

      + dropped piece is promoted too | 3.06 | 80% | 9.9

      Dropped piece promoted, alone | 0.72 | 13% | 5.0

      Chain limit of 3 | 0.71 | 8% | 5.8

      Piece-count result at 60 moves | 0.69 | 3% | 4.8

  Also promoting the dropped piece adds more flips, but lead changes go up to 9.9 and the lead swaps nearly every move, which waters down the shogi part of the game. I left it out, though one setting turns it on.

## What I tried and dropped

    Idea | What happened

      Off-direction sandwiches reach only 1 square | Games with a 3+ chain fell from 95% to 13%. How far a sandwich reaches is what drives chains.

      5×5 board | Flips per move rose from 2.88 to 5.99, but the first player won 70%. Games were short (35 moves).

      Remove the king guard | Games ended in 17 moves on average and the first player won 95%. Guards defect right away and the king is left exposed.

      Chain limit of 8 | Almost identical (2.86 vs 2.88 flips per move). The limit of 5 hardly mattered.

      Dropped piece promoted by a big flip | More flips, but 9.9 lead changes, so the lead swaps every move.

      Piece-count result at 60 moves | Games with a 3+ chain fell to 3%.

  The most useful row turned out to be “a limit of 8 changes nothing.” You'd expect a higher limit to give more chains, but the result barely moved, which means the limit of 5 wasn't doing much either. I had been about to spend time tuning a number that didn't matter.

## Pieces next to your king never defect

  In this game a piece next to your own king does not defect. Taking that rule out is the third row in the table above: games averaged 17 moves and the first player won 95%. The guards defected in one move and the king fell early. It's a single short line in the rules, but the game falls apart without it.

## Current numbers (100 AI-vs-AI games, depth 3)

    Measure | Value

      Average length | 52.7 moves

      Board fill | 61%

      Drops that flip | 81%

      Flips per move | 3.08

      Games with a 3+ chain | 87%

      Games with a 4+ chain | 38%

      Average lead changes | 10.4

      Games with no lead change | 0%

      Games where the loser led at some point | 98%

      Point at which the result is decided | 81% of the way through

      First player’s win rate | 61%

  The board keeps changing hands and games stay close until late, but it isn't luck: a depth-3 AI beat a depth-2 AI in 20 of 24 games, playing both first and second. 98% of games end with the king taken, so sandwiching is still just a tool and winning is still about the king, like in shogi.

## Not solved yet: the first player’s edge

  In the final measurement the first player won 61% (an earlier, separate run gave 59%), which is 11 points off 50%. I tried five handicap setups and none was clearly better.

    Handicap | First player wins

      None | 33%

      One extra pawn in the first player’s hand (current) | 61%

      One extra pawn on the first player’s side of the board | 38%

      Move one of the first player’s board pawns into hand | 64%

      Extra pawn in hand for the first player and extra pawn on the board for the second | 27%

  You can only add whole pieces, and the same “one pawn” is worth very different amounts depending on where it is placed. A point-symmetric addition moved the result by +5 points one way and −34 the other. Piling up small pieces won't get it to 50%.

  Online, matchmaking gives the first move to the lower-rated player, which offsets part of the gap. I don't count that as a fix. I still need to check games between humans.

## What I learned

> About half of the changes I thought were good ideas broke the game once I measured them.

- Build the measuring tool first. Because AI-vs-AI games ran automatically, I could compare six ideas under the same conditions.

- Some numbers don't do anything. The chain limit gave the same result at 5 and at 8.

- You only see an idea breaking the game when you measure it. “Reach one square” looked like it would bring back each piece’s character, but it cut chains from 95% to 13%.

- Be upfront about what isn't fixed. The first player still wins 61%.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/negaeri-balance/). Numbers come from the README measurement log (13 September 2026). Negaeri Shogi (https://koshinstudio.com/en/works/negaeri-shogi/) is free to play in the browser.

  More in English

- All English pages (https://koshinstudio.com/en/)

- Negaeri Shogi (https://koshinstudio.com/en/works/negaeri-shogi/)
