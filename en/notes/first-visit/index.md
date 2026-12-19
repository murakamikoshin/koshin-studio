# Cutting six buttons to one: first-time players did not know what to press

> A browser game title screen had six things to press. I made the first step one button, and fixed saves vanishing inside an iframe and play continuing in a hidden tab.

- URL: https://koshinstudio.com/en/notes/first-visit/
- Original (Japanese): https://koshinstudio.com/notes/first-visit/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/first-visit/)

Development log of Sushi Stack / October 2026

  The title screen of Sushi Stack (https://koshinstudio.com/en/works/) had six things you could press, and people opening it for the first time didn't know where to start. Before launching on a game portal, I cut what a new player presses first down to one button. I also fixed two other problems around then, saves vanishing and what happens when you switch away, and wrote those up here from my commits too.

## What a portal measures you by

  According to my commit, the portal I picked (CrazyGames) starts every game with a two week trial (Basic Launch) shown to a limited audience. Whether it moves up to the next stage (Full Launch) depends on these numbers from that period:

- The share of people who start playing

- Average time played

- The share of people who come back

  There are no ads during the trial, so nothing else counts yet. I needed the design itself to help with two things: “people who open it start playing” and “they come back.”

## I narrowed it to one thing to press

  The six were Play, Menu, Ranking, Encyclopedia, Words and Info. To someone new, they all look equally important. I rearranged them like this:

- One large “Play.”

- “Menu” as a thin second option.

- Ranking, Encyclopedia, Words and Info moved into a thin row underneath.

  I see the ranking and the encyclopedia as “reasons to come back,” but they are not the first step the first time.

## From the second visit, show that there is more

  The title shows your high score and how much of the encyclopedia you've filled, but not to first-timers. A screen saying 0 points and 0 kinds tells a new player nothing.

## Inside the portal, saves vanish

  The portal runs the game in an iframe on another domain. Some browsers block saving to the device (localStorage) inside that frame, so high scores and the encyclopedia vanish every time.

  Now, if the portal offers its own storage (CrazyGames’ Data Module), the game saves there, and otherwise it saves on the device like before. The portal's script loads after the game does, so the game keeps checking until it shows up.

  To test it, I plugged in fake storage. When it's there, the game writes to it instead of the device. And in a setup where saving to the device throws an error, the game still starts and plays fine.

## Leave the screen and it stops

  Before this, if you switched tabs, only the deadline kept advancing, and the game was over by the time you came back. Now it pauses in the background and the sound stops as well. I fired the hidden screen event (visibilitychange) myself and checked that the game stops, the score stays put after 1.5 seconds, and play picks up again afterward.

## What I verified

- It fits on an iPhone SE screen in all 14 languages.

- The 9:16 layout holds up across 7 screens × 3 languages.

- Two full playthroughs (163 moves in Japanese, 263 in English) at 60 fps with 0 errors.

## What I learned

> A new player needs one obvious first step more than a list of choices.

- A reason to come back is a separate thing from a first step. The ranking and the encyclopedia matter, just not as the first thing a new player taps.

- Saving may be unavailable depending on where it runs. Working on my machine told me nothing about how it behaves inside a frame.

- Decide what happens when someone leaves the screen. I'd built it as if players never look away.

  This article is written from my commit record (September 7, 2026). The portal’s review conditions are as stated in the commit. After this, the game was rejected in review (Rejected by CrazyGames (https://koshinstudio.com/en/notes/crazygames/)).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/first-visit/).

  More in English

- All English pages (https://koshinstudio.com/en/)
