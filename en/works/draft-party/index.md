# Draft Party — a free multiplayer draft game you play in your browser

> Draft Party is a free browser game. Scout fictional rookies by their abilities and draw lots on ties, then watch several seasons of stats, standings and head-to-head results together. Play with friends or strangers, in four languages.

- URL: https://koshinstudio.com/en/works/draft-party/
- Japanese page: https://koshinstudio.com/works/draft-party/
- Play / use: https://koshinstudio.com/draft/
- Made by: Koshin Studio (https://koshinstudio.com/en/about/)

      Look at the players’ abilities, make your picks, and draw lots when two teams want the same player.
A draft game you play in the browser with friends or strangers.

      Play now (free) (https://koshinstudio.com/draft/)
      Free, no signup. Japanese, English, Korean and Traditional Chinese

  12teams at most2modes4languages

## Draft fictional rookies with friends

    Name your team and pick fictional rookies. In Round 1 everyone bids at the same time, hidden from the others, and all bids are revealed together. If teams chose the same player, they draw lots: the competing teams take turns picking one hidden paper, and when everyone has picked, all papers open at once. Only the winner gets the negotiating rights. The other teams bid again on a different player.

    From Round 2, teams pick one at a time, and the order flips every round. At the end the contract talks are announced as “signed” or “refused”. You can turn your result into an image and share it on X.

    Looking for a draft game or a draft simulator? The flow and rules are laid out on their own pages: Baseball draft simulator (https://koshinstudio.com/draft/en/simulator/).

## What makes it different

-

### Sealed bids in round one
Everyone bids at the same time, hidden from the others. The bids are revealed together, and teams that picked the same player draw lots.

-

### Scout mode
Raise your own player through three years of high school, then enter the draft. Signed players develop over several years, and all teams play a round robin.

-

### Choices mode
The host prepares the options, such as everyone in class or 50 favorite anime, and you draft from those.

-

### Careers and a world ranking
Read each pick’s career from rookie year to retirement. Your draft gets a Draft Score and goes on the world ranking.

    Same pick?
Draw lots.

## How to play

- 1

### Make or join a room
Friends join with a 6 letter code or a link. You can also browse open rooms or use Quick join.

- 2

### Draft
Round one is sealed bids. From round two, teams pick one at a time, with the order reversing each round.

- 3

### See who signs
At the end you find out who signs and who refuses. You can share the result as an image.

## After the draft: careers and the world ranking

    When the draft ends you can read how each drafted player’s life turned out. Some break out as rookies, some climb up from the minors, get traded, come back after being released or move overseas, and each story runs until retirement. Each team’s headline pick is shown first, and you can open everyone else’s too. The events and endings you find are collected in a “career log”.

    Players who want to go to the majors may refuse to sign. An “omen” can appear before the result is announced, but sometimes they sign anyway.

    Your draft gets a Draft Score (the CPU teams’ average is 50) and goes on the world ranking (https://koshinstudio.com/draft/ranking) (today, this week, all time). Only rooms with the standard settings (12 teams, 6 rounds) count. “Multiplayer” (two or more humans) and “solo” are separate boards. You can share the result on X as an image card.

    A player you raised in Scout mode who then signed also goes on the “raised players” board. The server scores them from total ability, special skills and potential.

## With friends or with strangers

- Friends room: enter with a 6-character room code or a link. The host sets the number of teams, rounds, time limit, refusals and mode, and nothing starts until the host presses Start. If the room is made public it appears in the list of open rooms and strangers can join. The host can remove anyone who causes trouble.

- Find an open room: browse public rooms and see their rules (teams, rounds, time limit, refusals) before you join.

- Quick join: if you don’t want to search, one tap puts you in an open room. If there is none, CPU teams join and the draft starts without a wait.

    Every team gets an original emblem automatically (you can pick another), and you can use your own image in any room (inappropriate images are hidden after reports).

## How it is built

    The server (Cloudflare Workers with Durable Objects) runs the whole draft and makes every ruling. Round 1 bids are not sent to anyone until the reveal, and only the server knows which paper wins a lottery until everyone has drawn. So the host cannot peek at bids or rig a lottery either. There is no login. Sound effects and music are generated in the browser (no audio files).

    The players in Scout mode are fictional people generated at random each time. They have no connection to real players, teams or results, and this game has no connection to any professional league or team.

## What is stored

    To run a room, a number made on your device, your team name, what you pick, chat messages and the room settings are kept only while that room exists. All of it is deleted 10 minutes after the game ends. The world ranking records only your team name, Draft Score, grade (S–D) and date when a game ends (no device number and no chat). When you share an image card on X, the result image and its text are kept on the server for 7 days. Details are on the privacy page (https://koshinstudio.com/en/privacy/).

## FAQ

      Is it free?Yes. It runs in your browser with no signup.

      Can I play without a full group?Yes. Quick join puts you in an open room, and CPU teams fill in if nobody is there.

      Are real players or teams used?No. Scout mode players are fictional people made at random each time, and the game is not affiliated with NPB or any team.

## Get some friends and run a draft.

    It’s free, runs in your browser and takes up to 12 teams.

    Play now (free) (https://koshinstudio.com/draft/)

  日本語版 (https://koshinstudio.com/works/draft-party/)
