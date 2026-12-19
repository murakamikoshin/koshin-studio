# Seven lessons from repairing bad data: existing records, bulk-job accidents, counting duplicates and the notification gate

> Seven real lessons from repairing bad data: fixing the gate does not fix existing data, cleanup can hide entry bugs, a bulk job that hit everything, how duplicates were counted, and notifications that cannot be undone.

- URL: https://koshinstudio.com/en/notes/data-repair/
- Original (Japanese): https://koshinstudio.com/notes/data-repair/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/data-repair/)

Development log of Toreca Dash / 7 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  Fixing the entry point does not fix data that already got in, and a cleanup job that runs afterwards can hide the entry bug completely. Below are seven real mistakes I made while repairing data, in the order they happened, along with the rules I set for myself after each.

  Each section first went up as a separate record (from 2026-10). Numbers and sources are as they appeared in my work logs at the time. I combined them into one article on 7 November 2026.

## A bulk update hit “all articles”: count before you write, and break your tests to prove they work

  Record from 2026-10-08.

In my iOS app Torecadash, a new job that fixes article status in bulk hit every article, including ones I never meant to target, the first time I ran it. 18 items from other sites were wrongly made visible again. Using my hand-over notes, here's how I cleaned that up and how I checked that the test I wrote afterward to cover the same hole actually works.

  This is a development log of the app.

### What the job was for

  The app has a “price gate” that checks whether a listing’s price is reasonable (I wrote about it in another article (https://koshinstudio.com/en/notes/silent-failures/#s7)). I added a job that looks at articles this gate hid only because of price, and restores those that were actually correct and had been hidden because of a product mix-up. It restores an article when “the correct product’s list price matches the listing price.”

### The accident: it hit all articles

  On its first run the job hit all articles without distinguishing the source, and 18 articles from other sites (Amazon, Card Labo, Ministop and others) became visible again when they should have stayed hidden.

  I fixed it in two steps.

- Narrow the scope. The job now only touches articles from that one source (where the site identifier starts with it).

- Undo the restore. I found the 18 articles in the status history (statusHistory) and set them back to how they were (hidden, rejected by price).

  One thing I couldn't undo for those 18. The job had overwritten the original list-price field with the listing price, and that field still holds the listing price.

  The root cause was that I never counted how many articles the job would touch before letting it write. My notes put it as “count the target range before a bulk write.”

### Building tests to close the same hole

  To make sure the problems found in that day’s inspection (wrong splitting of 9-pack sets, single cards slipping in, non-card products slipping in) never happen again, I wrote tests: 66 cases in catalog-guards.test.js, plus a single script (run-all.sh) that runs all six test files at once.

  My daily operations notice also got new warnings. They fire when the matching rate drops below target (Chusen Zukan 80%, Pokechu 75%, X roundup 75%), when nothing has run for 30 hours, or when single cards or non-card names show up in the product list. The checks are pure functions with no side effects, so a warning goes away on its own at the next run once the problem is fixed.

### Breaking it to check that the tests work

  Writing a test doesn't tell you it works, and a test that always passes might be guarding nothing. So I took a copy of the production code and removed its rules one at a time to make sure the tests would fail.

- Remove one rule (break it).

- Run the tests.

- If they fail, the test is protecting that rule.

  Doing this, I tried 6 kinds of modification, and the tests failed for all 6, so every one was caught.

  I also made myself a rule: any time I touch functions/index.js, I run the full test suite before deploying.

### What I learned

> I count before any bulk write, and I break my tests on purpose to see that they catch it.

- Before writing, count “how many it will hit.” Without a dry run, you only find out the range was wrong after the writes are done.

- Write in a way you can undo. I could restore the 18 because the history told me which ones they were. The overwritten field is gone for good.

- A test that fails when the code breaks is worth more than one that passes. I trust a test only after I've removed a rule and watched it fail.

  This article is written from my hand-over notes (§272) (October 7, 2026). The counts are as written in the notes.

## I counted “duplicates are practically zero,” but the audit reported 112 pairs

  Record from 2026-10-08.

My iOS app Torecadash runs a nightly job that merges “duplicates,” cases where one product got registered as several. One day I ran a count and wrote down “duplicates are practically zero.” Then the repository audit reported 112 pairs. My way of measuring was wrong. Here's what happened, from my commit record.

  This is a development log of the app.

### I counted zero, and 112 pairs appeared

  In those 112 pairs, one trading-card booster pack was split into 7 entries, even though the merge job was supposed to be running every night.

### Cause: it timed out partway through, every night

  Merging every genre takes about 15 minutes, but I had given the nightly run a budget of 480 seconds (8 minutes). It always started from the same genre (Pokémon), so every night it timed out in the middle of Pokémon, and the later genres were never reached.

  I got zero because the only range I looked at, the first genre, happened to be the clean one.

### The fix

- Rotate. Each run picks up at the genre where the last one stopped and quits when its 6 minute budget runs out. The next night carries on from there.

- Run it to the end by hand once. One full manual pass over every genre took duplicates from 112 pairs to 0 and products from 2,753 to 2,570.

### What I already knew: one pass is not enough

  Two days earlier (September 5) I'd learned something else about merging. When A is merged into B, B’s name can become the same as another C. When that happens, one pass won't catch everything. On real data:

    Pass | Merged | Result

    1st | 138 | 53 new same-name pairs appeared

    2nd | 54 | 0 same-name duplicates

  Products went from 2,935 to 2,713. Since then the daily run repeats until nothing is merged (up to 3 times). The timeout problem came before any of that repeating could even start.

### Three more things the same day

- Six open lotteries had disappeared because of another product’s list price. A 7,200 yen lottery (the official 360 yen × 20 packs) had been checked against another product’s list price of 27,500 yen still sitting on the article, and got rejected on price. I added a condition so the job will “fix only when it can be proven.” Across all real data, 10 articles matched it and every one was a normally priced sale. I made 11 visible again.

- False alarms in matching. Of 17 “article exists but hidden,” 9 had a visible replacement under a different spelling of the same shop (two kanji spellings of one store name, for example). A visible replacement now counts as covered, which took coverage from 87% to 90% and hidden items from 17 to 4.

- The audit itself had stopped. The parser the audits use read a regular expression right after => as a division, and four audits were failing with ReferenceError. Now any name it can't extract gets reported with a reason instead of skipped without a word.

### What I learned

> When I get zero, the first thing I question is what I counted.

- What I looked at may not be everything. The job only ever got through the first genre, so counting that genre made things look clean.

- For a job with a time limit, check that it finished. A job can run every night and still never reach the end.

- The counting tool can break too. A stopped audit reports “0 items,” so I need some way to tell that it stopped.

  This article is written from my commit record (September 5 and 7, 2026).

## “It gets cleaned up later” hid an entrance bug: 400 near-identical products were re-created every day

  Record from 2026-10-17.

My app Toreca Dash has a nightly clean-up job that merges duplicate products. I figured anything that slipped through would get cleaned up later, so it was fine. Meanwhile an entrance bug was re-creating near-identical products every day.

  A full check on 27 August 2026 showed that 437 products had been created that day alone, and 410 of them had no articles attached.

  Numbers come from my work log of 27 August 2026.

### The cause: it only looked for an exact name match

  The step that registers products from the official catalogue checked whether a product already existed by exact name match only.

  Existing "Expansion Pack「Ancient Roar」"  ↔  Catalogue "Expansion Pack Ancient Roar"
Existing "V Starter Deck Grass (full-width space) Bulbasaur"  ↔  Catalogue "V Starter Deck Grass Bulbasaur"
  A different bracket, an extra space or a full-width character was enough for it to decide the product didn't exist yet, so near-identical products were re-created every day.

  The weekly and daily merge jobs cleaned the duplicates up afterward, which is why I never noticed. In the meantime, users saw the same product twice and article links got split between them.

  I switched the check to the same normalisation the merge job uses, which ignores brackets, spaces and full/half-width. The catalogue has its own spelling-variant duplicates too, so each run keeps one entry per key.

  What I took from it: a mechanism with a clean-up job “for later” hides entrance bugs. If the cleanup removes about the same number every time, they are being created every day.

### Another: six products absorbed into one

  Six Magic: The Gathering “FINAL FANTASY” Commander decks (Psionic Spell, Limit Break, Counter-Blitz, Trans-Reanimate and others) were all absorbed into one product.

- Another set’s name gets into a product’s aliases.

- It shows up as an AI candidate.

- It leads to the next wrong match.

  Each wrong match sets up the next one, so the loop is self-multiplying. Cleaning the aliases alone didn't fix it, since the AI kept picking the same product. I also applied a filter that removes products whose quoted proper name differs (namesDifferentQuotedVariant) to the candidate list. Once the wrong product is out of the candidates, the AI can answer “new product” and the right one gets created.

  To cut false positives, quoted text that is a generic word, place name, store name, quantity or state doesn't count as a proper name. On real data, before I added that condition, 6 of 12 were false positives.

  There was also an idea I did not adopt, a strict rule to “delete if the product’s proper name is not in the aliases”. It gave 6 false positives out of 43 (different sets sharing a code, names with “+” in them), so I dropped it.

### My own repair put a deadline on first-come sales

  I ran a repair job that copies dates between articles from the same announcement page (inheritDatesFromSameAnnouncement). It gave a first-come sale (sold until stock runs out) the deadline of a lottery article on the same page. First-come sales don't have deadlines, so users would have seen a false “you can buy until that day”.

  Both places that copy dates (the save step and the repair job) now skip first-come articles. I deleted the one article that had been affected.

  Since then, after any repair job I compare the audit before and after. If I only look at how many things got fixed, I miss the new problems I caused myself.

### What I learned

> A cleanup that runs later can hide a bug at the entrance.

- A cleanup count that never changes means something is making new ones daily.

- Use the same normalisation at the entrance and in the cleanup. If the entrance is stricter, the cleanup quietly covers for it.

- Cleaning aliases alone does not stop self-multiplication. The wrong product also has to come out of the AI's candidates.

- Count false positives before adding a strict rule. At 6 out of 43, I dropped it.

- Compare audits before and after a repair. That's how I catch the problems I added.

## “Weird articles keep multiplying”: I counted by creation route and closed the entrances, and my counting was wrong twice

  Record from 2026-10-17.

For my app Toreca Dash the instruction came: “weird articles keep multiplying. No deadlines, so many odd articles. Solve it permanently. Investigate the articles made by other routes thoroughly too.”

  This section covers how I counted articles by the route that created them, closed off the entrances, and got the counting wrong twice along the way.

  Numbers come from my work log of 28 August 2026.

### I counted by route

  Articles come in through several routes (stores’ official X posts, store sites, aggregator sites, AI discovery). For each route I counted which kinds of “weird articles” it produced.

    Route | Lotteries | No deadline | Link is a search result | Link is a top page | Link is the aggregator itself

      X (store official) | 118 | 11 | 0 | 1 | 0

      Store site (direct) | 63 | 1 | 1 | 0 | 0

      Aggregator A | 39 | 33 | 3 | 2 | 8

      Aggregator B | 28 | 11 | 0 | 1 | 5

      AI discovery | 4 | 2 | 0 | 0 | 0

      Total | 252 | 58 | 4 | 4 | 13

### I corrected my counting twice

- First I counted over all articles and said “1,204 of 1,398 have no deadline (86%)”. But deadlines exist only for lotteries. First-come sales (1,055) and reservations (91) never had one, and I'd counted without checking what the field meant.

- I wrote “the saved chunk is another store’s (98%)”, but what was actually stored was the full post text, which just happened to start with Amazon. I'd jumped to a conclusion from the first marker in the text.

### Holes found and fixes

  1. Ended rounds left in the aggregator’s table were imported every day (33)
  The aggregator keeps past rounds in its table. In real data, a store's “13–14 July” got imported on 27 August. The deadline was already past, so it was thrown out, and the result was an article with an empty deadline. The job that removes expired articles never touches an article with no deadline, so it would have stayed up forever.

  I blocked this at the entrance with three checks:

- Parse the entry period as a date and skip rows that have already ended.

- If a deadline cannot be read, do not create the article.

- If the store’s row has ended, do not create it.

  To test it, I cleared the mark and re-ran the import. It read 24 stores and created 0 new.

  2. The application link was not an application page (5 reports)
  Some articles had a search-results page (?keywords=) or a site's top page as their link. I added “looks like a search result URL” and “looks like a site top page URL” checks to the one gate that accepts application links. Every route passes through that gate, so fixing it there was enough.

  3. The article holds the full post text, so a reader who forgets to cut reads the first store (39)
  The article's source text (sourceText) now holds only that store’s chunk, and the full text goes in a separate field for checking. No matter how the parser behaves, it can't grab another store's value anymore.

  4. The deadline disagreed with the store’s own row (5 of 6)
  The deadline comes from “the text chunk, the page linked, the attached image”, checked in that order. But the last two are not necessarily that store’s information. In real data the saved deadline was off from the store's row by 53, 18 and 20 days, and each case was a finished lottery shown as open.

  I wrote a function that returns a value “only when an end is stated explicitly”, and added a final gate when setting a deadline: if it disagrees with the row, trust the row. One catch: a function that also returns a date for a row with only a start, like “from 19 June”, shouldn't be used as is for overwriting.

### Cleaning up, after a dry run

- The job “hide articles with no deadline”: 33. Before running it, I read each article's own row and confirmed all 33 had ended and 0 were open.

- The job “align the deadline to the row”: 5. This one doesn't hide anything. If the date has passed, the existing expiry job removes the article.

  Both repairs now run automatically every day at 4:20 and 4:30 (from 190 to 192 jobs).

### Result

     | Before | After

      Displayed lotteries | 252 | 199

      No deadline | 58 | 25

      Aggregator A with no deadline | 33 | 0

      Shown past the deadline | 5 | 0

      “Other site ended, mine open” | 12 | 7

  The 7 left over are probably cases where mine has caught the newer round and the other site's table is out of date.

### What I learned

> Counting by route showed me where the bad articles came from, and also where my own counting was off.

- Count by route. The table makes it obvious which entrance the weird articles use.

- Check what a field means before counting it. Deadlines only apply to lotteries.

- Don't draw conclusions from the first marker in a text. The full text was what got stored.

- If no deadline can be read, do not create the article. An article with an empty deadline never goes away.

- Make it impossible to pick up another store’s value. Being careful in the parser isn't enough.

- If they disagree, trust that store’s row. The linked page and image may be about some other store.

## Fixing a gate does not fix existing data: a “tried already” mark, a URL marker and a lookup table

  Record from 2026-10-17.

While developing my app Toreca Dash, I kept getting the same kind of report: “I fixed it, but it is not fixed”. The code was fixed and the tests passed, but the screen still showed the mistake.

  That's because fixing code doesn't rewrite data that is already saved. Here are three ways that bit me, with real cases.

  Numbers come from my work logs of 26 August, 3 September and 8 September 2026.

### 1. I loosened a gate, but a “tried already” mark remained (3 September)

  A product-matching gate had a bug. I fixed it and deployed, and still 12 of the 32 existing articles stayed wrong.

  The culprit was a skip mark. Once the gate decides “this pairing is wrong”, the article gets a “tried already” mark and is not retried for 7 days, so a fixed judgement never gets another look while the mark is there. Those 12 included 4 open lotteries closing on 5 and 6 September. Lotteries close within days, so by the time the mark expired they'd be gone. That same day I found the same pattern somewhere else (a 14-day cooldown in a process that splits articles into multiple products).

  Now, before skipping an article because of a mark, the job will re-check with the current judgement. When the check is a pure function with no AI and no external calls, that's free. If you also save what the decision was based on (say, whether the image was looked at), you can retry only when there's something new to look at.

### 2. A state marker was stored in the URL (3 September)

  Articles that come from a split (children) need a marker saying they've already been split. Back then I put it in a part of the URL (?_product=product-name), meaning “never split again if this is present”.

  But this project later rewrites application URLs to the store's official page, and that same day I started running the rewrite over everything. Anything kept in the URL was bound to get wiped. Of 832 child articles, 111 lost their marker, looked like unsplit parents, and got split again. Broken articles listing themselves as their own “replacement” went from 8 to 14 in 30 minutes. This same route had once turned 1 article into 18.

  The fix was to base the decision on a field that does not get rewritten, such as splitFromArticleId. I also learned that on any day I widen a process from some articles to all of them, I should check what depends on the fields that process rewrites.

### 3. Removing a key from a table does not remove written values (26 August)

  I took a store chain out of the “nearest branch” lookup table, so it was gone from the code. The “nearest branch key” written on articles stayed, though. The app saw a key, tried to show a distance and never got an answer (the server returns 400 for a key it can't resolve). Three articles were stuck like that for good.

  Editing a table only changes code, and the data doesn't migrate by itself. When I remove something from a table now, I clean the existing data in the same change. It's the mirror image of another mistake I made, adding a new hidden flag and forgetting it in the restore step. That one was a miss when adding, and this one was a miss when removing.

  Cleaning up can make new problems show up in the audits. Those are real holes that were hidden before, and I didn't put the key back just to hide them again.

### Five reports of one shape (8 September)

  On 8 September I ran all 61 audits, and five of the seven things they found had the same shape: “a mechanism exists to fix it, but it does not reach the target, or never gets its turn”.

    Symptom | Root

      Opening days mixed into store names (4th report) | The fixer and the gate were different functions; the comment “same yardstick” was false

      A notification opens an article that does not exist (322) | The mark (split) was missing from the target query of the filling job

      Official events still displayed | The rejecting gate existed, but its re-apply never got a turn

      Wrong-unit reference prices (24) | The fix was buried in a 25-job rotation, one lap 2.5 days

      “19 deferred to the next run for time budget” | A cheap fix shared a budget and rotation with an expensive one

  A gate only protects new articles. Fixing the existing ones is a separate process, and if it doesn't run, you get “fixed but not fixed” over and over. When the same report keeps coming back, it usually means the entrance got fixed and the exit (existing data) didn't.

  The fix for all five was to pull “re-apply the save-time gate to existing articles” out of the rotation and run it on every pass. It reads articles once and runs them through the gate (no AI or external calls, at most 20 articles and 50 marks per run).

### What I learned

> Whenever I fix the entrance, I go back and fix the existing data too.

- When I add a gate, I make sure its re-apply runs every time. Otherwise it only protects new articles.

- Re-check “tried already” marks with the current judgement. By the time a mark expires, the lottery may be over.

- Put state markers in fields that are not rewritten. URLs get replaced later on.

- When removing from a table, clean the data as well. Changing code doesn't move data.

- A report that comes back twice usually points at existing data.

## Four times my own tools hurt me: a summary dropped conditions, one undefined stopped saving, a check locked out production, alerts that never cleared

  Record from 2026-10-17.

Not every bug came from outside. A few times, something I built, or a check I ran, harmed me. Here are four, each one fixed after the numbers made it show up.

  Numbers and dates come from my work logs between 28 August and 15 September 2026.

### 1. “About 15 characters” dropped the entry conditions (14 September)

  The app has an AI summarise each lottery's entry conditions (follow and repost, membership card needed and so on) for display. I used an AI to compare 671 displayed lotteries against the original posts, text and images.

  There were more omissions than contradictions.

    Missing condition | Count

      Repost | 23

      Membership | 20

      App | 13

      LivePocket (entry service) | 13

  The prompt was to blame. It asked for “about 15 characters”, so the AI trimmed the conditions down to one or two. And a rule saying “do not write receiving or purchase conditions” got stretched to cover “membership card checked at purchase”, which really is an entry condition, since you can't buy without the card.

  Give an AI a length limit and it has to pick what to leave out, and a rule about what to leave out catches borderline cases too. I changed the prompt to “include everything, up to N characters”, and list what must stay. For the check itself, I didn't just tally the AI's verdicts. AI reviews are noisy, so I compared typical cases against the original images by hand.

### 2. One undefined value made every save fail (28 August)

  One job saved a whole map of scraping-service settings in a single write. One day that write started failing every time with:

  Cannot use "undefined" as a Firestore value (found in field "domains.`www.yamada-denkiweb.com`.super")
  One undefined in one site’s entry made every later save fail.

  The damage showed up somewhere else. The record that says “pause sites that cannot be fetched with any setting for 6 hours” couldn't be saved, so one site got hit on every round with all three settings (1 + 10 + 25 = 36 credits). That burned 13,183 credits in a day, 41% of that day’s total. The service spreads its daily budget across the day, so one site eating 41% leaves less for everything else.

  If you write a whole map back at once, one dirty value breaks the whole save. I strip undefined before writing now, and failed saves make noise.

### 3. My check locked my production IP out (15 September)

  I ran a stock-check script on the same server as production. It fetched 501 Yahoo Shopping product pages six at a time with plain requests. Within minutes the server's IP address was getting HTTP 489 (access denied), and the block lasted for hours.

  Production imports and stock rechecks read Yahoo from that same IP, so my check blinded production. On top of that, the check passed every page it couldn't read to the scraping service and burned credits.

  My rule now for bulk reads of shopping sites from the production server is one at a time with a pause after each. I try a handful first and confirm the status is still 200. For stock, I check the page's structured data on a small sample and leave the full check to the production recheck job.

### 4. Four alerts that kept ringing after the fix (29 August)

  I've added a lot of alerts. On the night of 29 August, I fixed three alerts that kept ringing although there was a way to resolve them, and made a fourth myself, an “AI credit ran out” mark that stuck around for 24 hours even after I topped up.

  I'd run into the same pattern before:

- A data-fetching cost alert that “always exceeds 80% at month end”.

- A scraping-service alert that “always has 20% left at month end”.

- An alert that fires on 0 items when 0 is normal.

- A cancelled official price that the catalogue wrote back the next morning.

  Alerts that never clear end up burying real problems. Now whenever I write one, I write what clears it at the same time, and ask myself:

- When the problem is fixed, who clears this alert?

- Does it fire just because time passes, such as month end?

- Is 0, or a low value, a normal state?

  If nothing would clear an alert, I don't add it. The code that clears the mark on success ships in the same change as the alert.

### What I learned

> The tools I build can cause damage to my own system too.

- A length cap forces the AI to drop things. If I set one, I also list what has to stay.

- A single write of everything fails on one dirty value. I clean the data first.

- A check must not disturb production. It shares the same IP and limits, so it has to go slowly.

- Every alert gets a way to clear it, written at the same time.

## Notifications cannot be recalled: 19% of the last 72 hours’ notifications were wrong, and the gate worked after the fact

  Record from 2026-10-17.

My iPhone app Toreca Dash collects trading-card lottery information and sends a push notification when something new appears. Every collected article goes through a gate (filter) that checks whether it's a lottery you can really apply to, and keeps out winner announcements, buy-back notices, non-card products and so on.

  A check on 20 September 2026 showed that about one notification in five went out for an article the gate should have rejected. The gate was there, but it wasn't stopping the notifications.

  Written from my work log of the 20 September 2026 re-check.

### I counted every notification of the last 72 hours

  I took every article that triggered a notification in the last 72 hours and judged each one again.

    Notified | Wrong | Share

    644 | 122 | 19%

    Reason | Count

      Winner-only notice (cannot apply) | 30

      Old post (days old, notified as if new) | 27

      Expired | 11

      No way to apply | 14

      Not a card product | 10

      Lottery with entry conditions | 8

      Other | 22

### The gate decided “show it?” after the fact

  Part of the gate worked by hiding articles after they were saved. A notification goes out about 0.6 seconds after the article is saved, though, and hiding the article afterward doesn't pull it back.

  Of 30 articles the gate hid after the fact, 25 had already been pushed. They vanished from the app, but the notifications were already on people's phones.

### A second cause: catch-up made old posts look new

  X monitoring had been down for a while. A catch-up started at 12:44 on 19 September, and posts from 13 to 18 September were notified as new, 367 at once.

  Importing the posts from the outage was the right call. But judging “new” by when the system found a post instead of the post date made week-old posts look like fresh news.

### The fix: run the same gate at the sender

  More gates at save time weren't enough. Since a notification can't be taken back, I made the notification function’s entrance run the same check as the article gate.

- New checks go into the pre-save gate (screenArticleBeforeSave), and the notification entrance calls that same function, so the two can't disagree.

- Old posts are judged by post date, not save date.

- After a catch-up or restart, always check the breakdown of skipped notifications.

### What I learned

> Anything that can't be taken back has to be stopped before it goes out.

- Put the gate in front of the step that can't be undone. An article can be hidden later, and a notification can't be recalled.

- Use the same check at save time and at the exit. If only one has it, there's a way around.

- “New” goes by the post date, not the day the system found it.

- Count everything. The 19% only showed up after I judged all 644 notifications one by one.

## Key points of each

- A bulk update hit “all articles”: A bulk job hit every article and wrongly restored 18 items. How I reverted them from status history and proved new tests work by breaking rules one at a time.

- I counted “duplicates are practically zero,” but the audit reported 112 pairs: A nightly merge job timed out partway through the first genre, so later genres were never reached. My count of zero saw only that genre. Fixed with a rotating budget.

- “It gets cleaned up later” hid an entrance bug: Catalogue registration looked up existing products by exact name only, so brackets, spaces and full/half-width differences re-created near-identical products daily: 437 in one day, 410 with no articles. The nightly merge job hid it.

- “Weird articles keep multiplying”: 252 displayed lotteries were counted by route. Ended rounds left in an aggregator’s table were imported daily with empty deadlines (33); links to search results or top pages and deadlines disagreeing with the store’s own row were closed at the entrance.

- Fixing a gate does not fix existing data: After fixing a judgement, 12 of 32 existing articles stayed wrong (the skip mark lasts 7 days); a marker stored in the URL was lost on link rewrite and 111 articles were split again; removing a table key left written values. Five reports had one shape.

- Four times my own tools hurt me: A “15 characters” prompt dropped entry conditions in 671 checked lotteries; one undefined broke every save and burned 41% of a day’s credits; six parallel requests got the production IP blocked; I made alerts that kept ringing after the fix.

- Notifications cannot be recalled: Of 644 notifications in 72 hours, 122 (19%) were wrong. The article gate hides articles later, but a notification goes out about 0.6 seconds after saving; 25 of 30 hidden articles had already been pushed. I put the same gate at the notification entrance.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/data-repair/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
