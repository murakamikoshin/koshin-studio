# Online play that trusts nothing the client says: the server decides moves, clocks and results

> Online play without login. Moves are validated by the rules engine, the clock lives only on the server, a disconnect gets 30 seconds, tokens are signed with HMAC, and ratings use pre-match numbers. With real values from the server code.

- URL: https://koshinstudio.com/en/notes/negaeri-online/
- Original (Japanese): https://koshinstudio.com/notes/negaeri-online/
- Published: 2026-10-17
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/negaeri-online/)

Development log of Negaeri Shogi / September 2026

  Negaeri Shogi (https://koshinstudio.com/en/works/negaeri-shogi/) has online play against strangers, with no sign-up or login. You press a button and get matched with whoever else is waiting.

  The first rule I set for online play was to trust nothing the client says. Whoever owns the client can rewrite it and have it send lies like “the board is like this”, “I have 2 minutes left” or “I won”. Here's how I built the server so those lies don't matter. The numbers and mechanisms below are taken straight from the server code.

  This page covers how it works. Balance between human players is still not verified enough (see how I set the rules by AI-vs-AI play (https://koshinstudio.com/en/notes/negaeri-balance/)).

## The server decides and the client only asks

  The client can send just three kinds of message:

- join: join this match (with a signed identity token).

- move: play this move.

- resign: resign.

  It has no way to send the board, the remaining time or the result. When a move comes in, the rules engine checks it against the server’s own board, and that engine is the same file the screen uses. Because the rules are written in one place, the server never rejects a move the screen allowed.

## Each match gets its own small server

  The server runs on Cloudflare Workers. Each match lives in one Durable Object (a small server that keeps state), and both players connect to it over a WebSocket. Moves and clocks are saved as soon as each move is committed.

  A Durable Object goes to sleep when idle, and when it wakes up it replays the saved moves from the start to rebuild the board. Storing just the moves is less prone to drift than storing the board itself.

## What the server does when a move arrives

- Check for a timeout first. If the player to move is out of time, the move is refused and they lose on time.

- Check whose turn it is. A move sent out of turn gets back “it is not your turn”.

- Validate with the rules. An illegal move makes that player lose (reason: illegal move).

- Apply the move. Update the board, add the move to the list, update the clock and save.

- Tell both players. They get the move, the order the pieces flipped in, the chain count and the new clocks.

  An illegal move isn't quietly ignored. It costs you the game.

## Only the server holds the clock

  Each player gets 3 minutes, plus 5 seconds per move (Fischer clock). Only the server keeps the clock. The time on screen just shows what the server last sent.

  // when a move is committed
const used = now - clock.turnStartedAt;
clock.remaining[mover] = Math.max(0, clock.remaining[mover] - used) + INCREMENT_MS;
clock.turnStartedAt = now;
  It subtracts the time used, adds 5 seconds and starts the other player’s turn. Math.max(0, …) stops it from going below 0.

  There's a second problem: who notices a timeout when nobody moves? If no message arrives, the server never runs. So I set an alarm, which wakes the server at a set time. The next wake time is whichever comes first of “the player to move runs out” and “the disconnect grace period ends”, and it's always at least 1 second ahead.

## A disconnect gets 30 seconds

  Phone connections drop all the time, and losing a game to a brief dropout would be harsh. So after a disconnect the server waits 30 seconds, and the opponent sees that the player left and how long the wait is. If the player comes back in time, the server resends every move and the clock state (a sync) so their screen catches up, and play continues. Otherwise they lose on time.

  If the same person opens the match on another screen, the older connection is closed. That way two screens can't send conflicting moves.

## Identifying people without sign-up

  Without logins, the server still needs to know that you really are that ID. It hands out an ID and signs it with a secret key (HMAC-SHA256), which gives a token shaped like “ID.signature” that the client keeps.

  Pretending to be someone else would take a valid signature for their ID, and you can't make one without the key. I compare signatures with a comparison that checks every character to the end, because a normal comparison stops at the first mismatch and the timing difference can leak the signature.

  The token only works while it's on the device, so clearing the device’s data turns you into a new player. That's the price of not asking people to register.

## Matchmaking: close ratings first, wider the longer you wait

  It tries to pair players with similar ratings. The allowed gap starts at ±100 and grows by 100 for every 10 seconds of waiting. I wanted similar strength without making people wait long, and this was the compromise.

  Two players get paired if the gap fits either player’s allowed range. The person who has waited longer effectively gets priority, and nobody waits forever. When several people are waiting, it starts with whoever has waited longest and picks the closest rating for them.

  The lower-rated player moves first. Moving first is a slight advantage, so giving it to the weaker player makes up for part of the gap.

## Ratings: Elo, computed from pre-match numbers

  Ratings are Elo and start at 1500. The expected score is:

  1 / (1 + 10 ** ((opponentRating - myRating) / 400))
  The step size (K) is big while you've played only a few games: 40 up to 30 games, 20 up to 100, and 10 after that. New players reach their real level faster that way.

  One thing I was careful about: do not update the two ratings one after the other. If you update one player and then compute the other, the second calculation uses an opponent rating that has already changed, which isn't fair. Both are computed from pre-match ratings.

  The ranking only lists players with 10 or more games, so nobody can win once and sit on a lucky rating.

## How I check it

- Unit tests: 126 tests covering the rules, the AI, clocks, ratings, matchmaking and signatures.

- End-to-end tests: some open two browsers and play an online match between them, and others talk to the server directly.

  Not yet verified: how it behaves with lots of strangers playing, and whether the first-player edge (61% in AI-vs-AI play (https://koshinstudio.com/en/notes/negaeri-balance/)) is the same for humans.

## What I learned

> Treat everything the client sends as a request, and let the server make the call.

- The server holds the clock, the board and the result. Whatever you leave to the client can be tampered with.

- Use the same rules for the screen and the server. Two copies will drift apart sooner or later.

- Assume connections break. Work out how long to wait and how to restore before it happens.

- Updating one rating after the other is unfair. Compute both from pre-match numbers.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/negaeri-online/).

  More in English

- All English pages (https://koshinstudio.com/en/)

- Negaeri Shogi (https://koshinstudio.com/en/works/negaeri-shogi/)
