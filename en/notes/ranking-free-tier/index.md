# Making a ranking server use only half of the free tier: from 5 calls to 2

> A game ranking on Workers and D1: calls per play from 5 to 2, rows read from 421 to 221. Server-side rank counting and removing the preflight call.

- URL: https://koshinstudio.com/en/notes/ranking-free-tier/
- Original (Japanese): https://koshinstudio.com/notes/ranking-free-tier/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/ranking-free-tier/)

Development log of Sushi Stack / October 2026

  Sushi Stack (https://koshinstudio.com/en/works/) has an online ranking. It runs on Cloudflare Workers and D1 (a database) and stays inside the free tier. I cut the share of the free tier this ranking server uses in half. Below is what I counted and what I changed, using the measured values from my commits.

## The free tier is shared

  Cloudflare’s free tier is per account, and every Worker and D1 database in the account draws from it. If other projects share the account, the ranking should use as little as it can. My commit also notes that from September 1, 2026, D1 really refuses queries at this limit. The limit is 5 million “rows read” a day.

## What one play costs

  I took the most common flow, where a player plays once, submits a score and looks at the ranking once, and counted the server calls and rows read. To get the counts I ran the actual Worker with node:sqlite standing in for D1.

     | Before | After

    Calls | 5 | 2

    Rows read | 421 | 221

    Rows written | 1 | 1

  Rows read is what hits the ceiling first. Divide 5 million rows by the rows each player uses and you get how many people can play per day within the free tier. Before: 5,000,000 ÷ 421 ≈ 11,876 people (the commit says “about 11,000,” a little off from the division). After: 5,000,000 ÷ 221 ≈ 22,624 people (about 22,000 in the commit). Either way you count it, the daily ceiling roughly doubled.

## Two changes

### 1. Count the rank on the server

  The game used to fetch the top-100 list twice and search it for the player’s own entry. Now the server works out the rank and sends it back. It uses a COUNT that stops after a fixed number of top rows (SCAN), so the higher you rank, the fewer rows it reads.

### 2. Remove the preflight call

  I made /submit, the endpoint that receives the score, accept text/plain. The body is still JSON, but with that content type the browser skips the preflight call (OPTIONS), which saves one call.

  The shared database used on the artifact side can't count ranks, so there the game still works it out itself like before. It only fetches the list when submit returns null.

## What I verified

- Two submissions to an empty ranking come back as 1st and 2nd.

- With 500 people in the ranking, the rank from the server is correct, including “outside the top 100.”

- Tampered scores still get rejected like before, in both Japanese and English.

## What I learned

> On the free tier, the thing to watch is calls and rows.

- The limit that matters is whichever runs out first. Here that was rows read, not the number of calls.

- Measure one “ordinary play.” I can say “half” only because I picked one fixed flow and counted it before and after.

- I ran into the same free-tier issue in the 10-second stopwatch ranking article (https://koshinstudio.com/notes/stopwatch-rank/) (in Japanese). That time the limit was writes (1,000 a day on KV).

  The numbers in this article come from my commit record (September 7, 2026). The free-tier limits (such as 5 million rows a day) are as stated in the commit.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/ranking-free-tier/).

  More in English

- All English pages (https://koshinstudio.com/en/)
