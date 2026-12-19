# Seven silent failures: real lotteries discarded, pages never read, and errors swallowed without a trace

> Seven real cases where nothing raised an error yet real data was being dropped or never read: regexes, dates without a year, truncated AI answers, t.co relays, notice pages, swallowed try? failures, and fail-open.

- URL: https://koshinstudio.com/en/notes/silent-failures/
- Original (Japanese): https://koshinstudio.com/notes/silent-failures/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/silent-failures/)

Development log of Toreca Dash / 7 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  The worst bugs are the ones that raise no error. The job reports success and the screen shows something, while real lotteries get thrown away or links never actually get read. Here are seven of these silent failures, how I noticed each one and how I fixed it, in the order they happened.

  Each section was first published as a separate record (from 2026-10). Numbers and sources come from the work logs at the time. I combined them into one article per theme on 7 November 2026.

## Four real lotteries silently thrown away: a regex, dates without a year, batched answers and null

  Record from 2026-10-17.

My iPhone app Toreca Dash has lots of places that decide something is out of scope and throw an item away. Throwing things away feels safe, since if it's wrong, you'd think the worst case is a bit of junk missing from the screen.

  The trouble is that these mistakes give you no reason to notice them. A real lottery disappears and nothing looks wrong. Below are four cases where I silently dropped real lotteries, or came close to it.

  Numbers and dates come from my work logs between 28 August and 20 September 2026.

### 1. “x.com” matched “e-starbox.com” (31 August)

  A social-media link isn't a store page, so I skip those. I listed the sites to exclude and joined them into one regular expression.

  new RegExp(["x\\.com", "note\\.com", ...].join("|"))
  The problem is that it also matches inside other host names. x\.com matches the end of e-starbox.com, and note\.com matches mynote.com.

  This actually hurt the lottery service “Lottery Rotobox” (shoplottery.e-starbox.com). Its application links were treated as social media and never adopted once.

  Now host-only entries only match right after // or a dot ((?:^|//|\.) in front). I tested it on 13 examples, both URLs that should pass and URLs that should be blocked. Nobody questions an exclusion list because it seems like the cautious choice.

### 2. A date with no year was read as six years ago (28 August)

  Store and aggregator posts write dates like “30 August (Sun)” without a year, and I was having an AI read the text to pull out deadlines.

  For one aggregator, Pokémon card items came back as 30 August 2020, six years in the past. The intake check rejects past deadlines, so all Pokémon card items from that source were never imported. One Piece and Dragon Ball happened to come back as 2026, which hid the problem.

  I added today’s date to the prompt along with “do not fill in a year before today”, and readable items went from 0 to 46. Asking for “a year consistent with the post date” isn't enough, because when the post date is unknown there's nothing to anchor the year.

### 3. The number of batched answers did not match (19 September)

  One AI request per post adds up, so I batched several posts into one call to classify their sale type. I joined the post bodies, which can be several lines long, as “1. text”, “2. text” with newlines in between.

  The AI can't tell a newline inside a post from the break between posts. On the day X monitoring started again, the number of answers did not match 8 times. When that happened, the code marked the whole group out of scope, so any real lotteries in those groups went with it.

  Worse, even when the count did match, some answers belonged to different posts, and a Yu-Gi-Oh! lottery got thrown out as out of scope.

  Now I pass a JSON array ([{no, text}]) or headings that can't show up in the text (“[Article N]”), have the reply include the numbers, and on a mismatch ask one by one instead of falling back to “out of scope”.

### 4. “Cannot decide” read as “none” (20 September)

  One function guesses the card genre of a post. If two or more genres show up, it returns null (“cannot decide”).

  Another job used it as !fn(text) to detect posts with no card words (toy-only announcements), and there null was read as “none”.

  A roundup post that lists Pokémon, One Piece, Yu-Gi-Oh!, Dragon Ball and Gundam model kits has several genres, so it returns null. That got read as zero card words, and since “Gundam” was in there, as a toy announcement.

  If I hadn't caught it, the daily bulk job at 05:15 would have hidden 129 real, displayed lotteries (for 9 products such as 30th CELEBRATION). I caught it because I ran a count-only dry run before the real run, and seeing 129 made me look.

  To detect “none” properly, I now use the function that returns all matched genres and check that its length is 0.

### What I learned

> Nobody complains about things that silently get thrown away, so you have to count them yourself.

- Exclusion lists are wrong too. The safer something looks, the less anyone questions it.

- Test what should pass, too. If you only test what should be blocked, you can miss that good items are blocked too (case 1 used 13 examples of both).

- Give the AI every premise. Today’s date, how items are separated. Leave something out and it quietly assumes something else.

- Do not default to “out of scope” on a count mismatch. If the fallback is to discard, real items vanish along with the rest.

- “None” and “cannot decide” are different answers. Do not blindly negate null.

- Count before a daily bulk job. I knew about the 129 before anything happened.

## Candidates were found, yet reading the answer failed every time: a URL cut at 200 tokens, and a search that returned 400 on hyphens

  Record from 2026-10-17.

In Toreca Dash, articles that come from aggregators get their links swapped for the store’s official announcement page. Yet developer-mode reports kept coming in, seven in a row, saying “the correct announcement URL is this one; do it properly”.

  When I dug in, candidates were being found, and the step that reads the answer failed every time. Below is the real cause, plus a very similar case from around the same time.

  Numbers come from my work logs of 23 and 24 August 2026.

### The cause: the AI’s reply got cut off at 200 tokens

  The step that picks the official announcement page ends by asking an AI which candidate is the store’s announcement. I had set the reply length limit (max_output_tokens) to 200.

  The reply includes a long URL with Japanese percent-encoded, which is over 200 characters by itself. So the reply got cut off, couldn't be parsed as JSON and threw Unterminated string in JSON.

  WARN [application link] official page judgement failed [shop / …]: Unterminated st…
→ all 10 targets: "not found"
  The candidates were there all along. It fell over every time at reading the answer. I raised the limit to 800 and added a fallback: if the reply still gets cut, it pulls out just the "url": "… part instead of throwing the whole thing away.

### Still 0 adopted after the fix, because the AI did what I told it

  With the JSON fixed, 0 were still adopted. The log listed candidates and then “none adopted”. It turned out the AI was following the instruction faithfully. Store announcements look like this:

  "[App members only] Reprint / Pokémon Card Game, 4 types, about the lottery sale"
  They don't name any individual product, and my instruction said “do not choose it if the product differs”, so the AI said no.

  I changed two things:

- Besides searching by product name, it now always also searches site:store-domain lottery and merges the candidates. (My earlier “only when the search came up empty” rule never kicked in, because there was always at least one unrelated page in the results.)

- Add to the instruction: “if the store’s own announcement page covers several products and gives no individual names, you may choose it”. Other stores and aggregator sites are still never chosen, even if they cover several products.

  After that, 3 of 10 were replaced with the store’s official announcement page.

  I also made a list of app-only stores (ones that only post lottery info in their own app), so Toreca Dash can tell users “please check in the app”. A store only goes on the list if I know it has an app. I don't guess.

### A similar case: Rakuten’s keyword search choked on hyphens (24 August)

  The log kept showing “Rakuten Ichiba per-set search failed”, for 8+ sets of Yu-Gi-Oh! alone. Depending on how hyphens are used in the keyword, Rakuten’s API failed the whole request with 400 wrong_parameter.

    Keyword shape | Result

      "A - B" (spaces around the hyphen) | 400

      "A B " (trailing space only) | 400

      "A B-" (ends with a hyphen) | 400

      "AB-" (a word with no space, trailing hyphen) | 200 (OK)

  Yu-Gi-Oh! product names often wrap a subtitle in hyphens, like “LIMIT OVER COLLECTION - THE RIVALS -”. Sets of that form had never once been found by the per-set search.

  The fix takes two steps: (1) remove spaces right after a hyphen, and (2) drop trailing hyphens and spaces. “LIMIT OVER COLLECTION - THE RIVALS -” becomes “LIMIT OVER COLLECTION -THE RIVALS” and returns 200. The Rakuten Books API has the same problem, so I applied the same cleanup to all four functions that send keywords.

### What I learned

> If candidates are found but the result is 0, look at the code that reads the answer.

- Set a reply length limit from what is returned. Percent-encoded URLs get long.

- Salvage failures instead of throwing them away. You can often pull what you need out of cut-off JSON.

- An AI is faithful to instructions. If the instruction doesn't match how real pages are written, it will refuse, and it'll be right to.

- Pin down an external API’s quirks by testing. Whether I got 400 or 200 came down to where the hyphen was.

- The same quirk exists wherever the same API is used. Rakuten Books had it too.

## “Checked” marks on articles that had never been read: the t.co relay page

  Record from 2026-10-17.

My iPhone app Toreca Dash collects trading-card lottery info from store posts on X (Twitter). Each post links to an application form, and the app opens that link to check the deadline and whether entries have already closed.

  Someone reported “the deadline is wrong”. It was worse than that: the app had never read the linked page at all, even though the article had a “checked” mark.

  I wrote this from my work log of 16 October 2026 (the investigation and its numbers).

### The symptom: a closed form still shown as open

  The lottery in question was a game shop’s “30th CELEBRATION card set, 9 types” announcement on X. The Google Form it linked to said “Responses are no longer accepted”, but the app still showed the lottery with an empty deadline.

  The strange part was that the article had a “checked whether it has closed” timestamp. If it had been checked and the closed form still slipped through, the check wasn't really looking at the page.

### The cause: t.co sends a different page to browsers

  Links in X posts go through the short URL t.co, which normally redirects to the real page (HTTP 301).

  If you open it with a browser User-Agent, though, there's no redirect. You get a roughly 500-byte page that redirects with JavaScript. Both of my reading functions opened t.co with a browser User-Agent and “follow redirects” turned on, so:

- There was no redirect, so the final URL was still t.co.

- What I read was the relay page’s HTML, not the form.

- I had never read the form at all.

  I had added the browser User-Agent on 6 August, and this bug was a side effect of that change.

### How many articles were affected?

  To see whether this was a one-off, I went through every displayed X lottery or reservation article with a t.co link.

    What I checked | Result

      Displayed articles with a t.co link | 220

      Of those, relay page returned | 220 (all)

      Of those, actually a closed form but still displayed | 9

  The 9 came from several different stores, so the problem was systemic.

  There was another clue I'd missed. A daily job that fills in empty deadlines had been reporting “126 targets, 0 updated” every day. That didn't mean there was nothing to fix. It meant the job couldn't read the pages, so it couldn't fix anything.

### The fix

  I moved the redirect lookup into one function, fetchTcoTarget:

- Open t.co without a User-Agent, and do not follow redirects (redirect: "manual"). It takes only the first target.

- If a target comes back, use it.

- If a relay page comes back, read its meta refresh tag to find the real target.

- Then open that target with the browser User-Agent.

  Sending a User-Agent or not changes what comes back, so the two jobs are split: resolving a short URL sends none, and reading the real page sends the browser one. I added a regression test for it.

### What to do with the wrong “checked” marks

  Fixing the code wasn't the end of it. The wrong marks stay on the articles. Any article with the mark counts as already checked and gets skipped.

  I cleared the mark on 195 articles (X lottery/reservation posts that link to a post and have a t.co link), then ran the closed-entry check and the deadline re-extraction by hand.

    Job | Before | After

      Deadline re-extraction (targets / updated) | 126 targets, 0 updated (every day) | 123 targets, 14 updated

  That day I also changed the closed-entry check. Articles with no deadline are now checked every 6 hours (every 24 with a deadline), at 80 articles per run instead of 40, for 7 minutes at most. Now that t.co links can be read, a closed form shouldn't stay up for a whole day.

### What I learned

> Only mark something as checked if you actually managed to read it.

- Write the mark only on success. A page wrongly marked as checked never gets looked at again, even after you fix the bug.

- After fetching an external page, check it is the page you meant. See if the final URL is still the short URL, and whether the text looks like the right kind of page.

- “0 updated” every day can be a symptom. Make sure you can tell “nothing to do” apart from “couldn't do it”.

- When you change a network setting, review everything that uses it. A User-Agent I added in August was still breaking t.co two months later.

## What I read as “fetched” was just a notice page: three days of zero products

  Record from 2026-10-08.

My iOS app Torecadash regularly visits online shops’ sales pages to collect lottery and first-come sale info. One day I noticed that Pokémon Center Online had been returning zero products for three days straight. No errors showed up, because every fetch counted as “fetched.” I put this together from my commit record.

  This is a development log of the app.

### My “fetched” check let too much through

  Pages are fetched through an external service (Scrape.do). Its settings go from cheap to expensive, and the idea is that if the cheap setting fails, it escalates to a stronger one (the same mechanism as in my article on scraping cost (https://koshinstudio.com/notes/ai-cost-cutting/#s3), in Japanese).

  The problem was how it decided whether a fetch worked. With the cheap setting, the Pokémon Center page came back as a 2,410-byte page saying “Please enable JavaScript”, which is a notice, not a product list. My code read this as “fetched” and treated it as a success, and a success never escalates to the stronger setting.

  So for three days from September 4, fetches kept “succeeding” and the product count stayed at zero.

### The fix

- Gather the “fetched” check in one place. It had been spread across several spots. Now one function (scrapeDoResultLooksBlocked) decides whether a page is a block page, and everything calls it.

- Remember the setting that worked. Once a setting succeeds, the next fetch starts from it. That cut the credits per fetch from 36 to 25.

### Another problem found the same day

  While I was in there I found something else. The logic that spots mismatched alternative spellings of a product name was written separately at the entrance of matching and in the cleanup side, and only the cleanup copy was missing the “different product type” check. Because of that, an alternative spelling of a trial deck stayed attached to a booster pack product and kept triggering wrong matches every day. I turned the check into a shared function and removed 46 entries across 27 products.

  I also fixed the “no document to update” error (64 in 7 days). Products now get re-read when their cache is stale, and articles that no longer exist are skipped so the rest of the dedupe keeps going.

### What I learned

> A fetch that “succeeded” didn't necessarily get the content.

- Judge success by the contents. The request going through doesn't mean you got what you wanted. If “zero items fetched” keeps happening, treat that as an anomaly and watch for it.

- Keep each check in one place. If the same check lives in two places, one copy goes stale, like the matching entrance and the cleanup did.

- No errors doesn't mean things are working.

  I wrote this from my commit record (September 7, 2026). The commit doesn't say how I noticed the three days of zero.

## I opened the links of displayed articles and compared them: about 60 mistakes, and three mistakes in my own first check

  Record from 2026-10-17.

Articles in Toreca Dash link to store and shopping-site pages. The title and price can be right, but if the linked page is closed or about a different product, the article is useless to the user.

  On the night of 15 September 2026, after a request to “check the destination content too”, I actually opened the links of displayed articles and compared the content with the article, looking at product, store, whether it was open, sale type, deadline and price. About 60 mistakes turned up.

  Numbers come from my work log of 15 September 2026. The check itself didn't write anything. I fixed what it found separately.

### How I checked

- X posts (361): 0 deleted. Earlier checks had already compared the text.

- Non-X (703, excluding Yahoo!): I read each destination directly or through the scraping service (with a Japanese IP) and had an AI judge it. Amazon always goes through the scraping service.

  The first version of my check got three things wrong:

- I opened Amazon from Singapore. Prices came up in Singapore dollars with a different seller, and the check called that wrong.

- I read Rakuten as garbled text. I hadn't detected the character encoding (EUC-JP).

- I opened 501 Yahoo! pages six at a time. The production IP got refused with HTTP 489 (see another article (https://koshinstudio.com/en/notes/data-repair/#s6)). I stopped partway through the Yahoo! pages.

  A broken checking tool inflates the number of “mistakes”. I fixed the encoding detection, opened Amazon from Japan and judged only by stock for this exact item, then ran it again.

### Mistakes found (about 60)

    What | Count | Fix

      Amazon “invitation request” shown as pre-order or first-come | 10 | Make it a lottery

      Amazon “pre-order” shown as first-come | 7 | Make it a reservation

      Rakuten Books “pre-orders open” shown as first-come | 3 | Make it a reservation

      Shops closed temporarily (Yahoo!) | 6 | Hide

      Sold out or closed but still displayed | many | Hide

      Link goes to a different store or an ended lottery | 3 | Go back to the store’s X post

      Link goes to a different product | 2 | Hide

      Price mismatch | about 10 | Correct

      Empty store name | 1 | Fill in

  The most common was the wrong sale type. Amazon has “invitation requests”, which are neither first-come nor pre-order. If one is shown as first-come, users can't buy it no matter how fast they are. The old code only flagged the invitation and left the sale type as it was.

  Some sold-out pages didn't use the wording I was matching. A Yahoo! sold-out page shows “out of stock” but hit none of my keywords. So now I go by the stock data embedded in the page for that item ("stock":{"isAvailable":false), which is more reliable than whatever the screen says.

### “Opening the application link goes to the site’s top page”

  Another check that day turned this up. The QR code on a store’s lottery image pointed to a URL that, actually opened, redirects to the site’s top page instead of an application page.

  I added a check to the one gate that adopts application links. It opens the URL, and if the original URL has a path other than the top but the destination path is empty (or is a file name that looks like a top page), the link is rejected. If the page can't be read (403, timeout), it's still adopted, since lots of stores use bot protection and an unreadable page isn't a bad sign by itself. Results for the same URL are kept for 6 hours.

### What I didn't fix, and what I couldn't

  I was careful not to call every finding a “mistake”. Some I checked and did not fix.

- Rakuten Ichiba “sold out”: the page data said in stock (a setting hides stock counts), and the AI misread it.

- Amazon “See all buying options”: other sellers exist, so it isn't necessarily sold out.

- Amazon English titles: the names were auto-translated, but the product was right.

- 85 pages I could not read: Rakuten Ichiba (via ad links), membership sites, LINE, Google Forms and so on.

  I sort the results into three groups, each with reasons: fixed, not fixed, could not read. Anything “not fixed” gets a reason as well.

### What I learned

> The title and price can match and the link can still be wrong. You have to open it.

- Actually open the link. The article alone won't tell you the destination has closed.

- Check the checking tool first. Get the country, encoding or parallelism wrong and the “mistake” count goes up.

- Embedded data beats screen wording. Decide sold-out from stock data, not text.

- Not every finding is a “mistake”. Write down why you left something alone.

- Do not treat “could not read” as bad. With bot protection everywhere, unreadable pages are normal.

## If you throw failure away, the screen lies: a calendar that said “registered” with none added, a frozen OCR, a notification without a store name

  Record from 2026-10-17.

While working on Toreca Dash I hit several bugs of the same kind in a row: failures I had swallowed made the app show a false success. Here are three of them.

  Written from my work log of 25 August 2026.

### 1. “Registered N events” while none reached the calendar

  The app can export lottery deadlines to the iPhone calendar. A build warning (result of 'try?' is unused) made me look at that code again. try? is Swift’s way of discarding a failure, and the feature saved with try? store.save(...) and try? store.commit(), throwing failures away.

  So:

- Nothing made it to the calendar, but it said “Registered N events”.

- The only thing left behind was the “exported” record.

- Pressing the button again said “no new items to register”, so they could never be registered.

  Now failures go back to the caller and I count only successes. A device with no default calendar is detected up front and the user is told. Error messages also depend on the cause now, where before every failure said “access is not allowed”.

### 2. Failed text recognition froze the screen

  The feature that reads text from an application image (OCR) also threw away failures with try? handler.perform([request]). When recognition failed, the callback was never called, so the “reading…” spinner kept going and the only way out was to close the screen.

  Now a failure also moves to a “finished recognising (found nothing)” state.

  The build warning result of 'try?' is unused is a hint that something is being swallowed. It's worth building and reading the warnings regularly.

### 3. A notification without the store name, lost in the buffer

  This one has the same shape. Someone reported “the notification has no store name”. The article had the right store name (sellerName), but the notification didn't show it.

  Lottery and reservation notifications are put in a buffer and sent in batches, so they can be held during quiet hours and rate limited. The catch was that the store name was not carried into the buffer. At send time there was no store name to find, and only the category (“LivePocket”) was left.

  An earlier fix partly brought this to light. When I fixed notifications arriving under the name LivePocket, I made the code return null when the store name is unknown. So the missing field went from showing the wrong store name to showing none.

  Both buffers (by genre and by product) had the same gap, so I fixed both. For the 5 notifications already waiting, I filled in the store name from the article and confirmed it showed up when they were sent.

  The same thing had happened on 17 August with a different field (product names). So: when putting something in a buffer, carry every field that will be used at send time. The other two buffers store the finished text as is, so they don't have this problem.

### What I learned

> Swallow a failure and the screen ends up showing something false.

- Return failures to the caller. If you discard them, what the screen shows drifts from what happened.

- On failure too, return to a “finished” state. A callback that never fires leaves the screen frozen.

- Record success only on success. A success record left after a failure blocks any retry.

- Read the build warnings. A try? warning means something is being swallowed.

- Put every field used at send time into the buffer. Otherwise the same gap turns up again with a different field.

## It let things through when it could not check: how “fail-open” brought in resale items

  Record from 2026-10-08.

Three in-app bug reports for my iOS app Torecadash said “lots of resale prices are coming in from Amazon.” One of them was an obvious resale item at ¥79,800. It came down to a blind spot in a design I had put in on purpose: “if it cannot be confirmed, let it pass.” I wrote this from my hand-over notes and the commit record (July 30, 2026).

  This is a development log of the app.

### The price gate and its “let it pass” rule

  The app picks up listings from online shops (Rakuten, Yahoo! Shopping, Amazon and others) and shows them in a feed. A “price gate” checks whether a listing’s price is reasonable against the product’s list price. It has an AI with web search look up the list price and rejects resale items priced way above it.

  The gate had a rule: “if the list price could not be confirmed, let it pass without review.” I did that on purpose. If you block every product whose list price the AI really doesn't know, you also wipe out legitimate listings. This is what's called fail-open: when the check fails, let the item through.

### The blind spot: hitting the search cap went down the same path

  The AI’s web search is capped at 300 calls a day, as a circuit breaker against surprise costs. The gate, however, did not distinguish the reason it couldn't confirm a list price.

- The AI said “I do not know the list price of this product.”

- The daily cap had been hit, so the check itself could not be done.

  Both took the same “price unknown → let it pass” path. The first case is what I intended. In the second, the gate never even got to look, and still the gate became wide open.

### Why the hole caused real damage

  An earlier change, the one that widened Amazon’s scope, is what exposed the hole. The wider scope suddenly meant a lot more products needed a price check, so the daily cap got hit often. Whenever it was hit, the gate stood open and resale items poured in.

  It got worse from there. A “list price unknown” result was cached for 24 hours no matter the reason, so a product that hit the cap once stayed open for up to 24 hours even after the cap was released.

### The fix: tell the two reasons apart

  I added a separate marker (QUOTA_EXCEEDED) so the two cases can be told apart.

    Situation | What the gate does

    The AI genuinely did not know the list price (null) | Let it pass as before (still fail-open)

    The daily cap meant the check itself could not be done (QUOTA_EXCEEDED) | Exclude (fail-close)

  The cap case also stays out of the 24-hour cache, so the gate tries again next time it's called. Every feature that uses price review goes through this gate (Rakuten, Yahoo! Shopping, Amazon, AI listing discovery, first-come Rakuten Books and more), so the one fix covered a lot (the commit record says 18 functions were deployed).

  I hid the three reported items by hand. From there, the re-review batch that runs every 5 minutes should catch any other misses like them.

  What I have not verified: my notes say “check in the next session whether resale-price reports stopped after the cap reset.” There is no result for that in the record at the time of writing.

### Is the same hole in other decisions?

  In a later check (July 30, 2026) I went through the other AI decisions, like picking the sales format and matching products. They all fall back to the safe side (exclude, or null) when they fail, and I found no new fail-open hole.

### What I learned

> “Could not confirm” can mean two things: the AI didn't know, or it never got to look.

- Before using a let-it-pass design, make clear the reason it is fine to let through. Letting something through because you don't know is not the same as letting it through because you couldn't look.

- Do not cache the result of a failure regardless of its reason. I ended up locking in a temporary failure for 24 hours.

- One change can turn a hole elsewhere into real damage. Widening Amazon’s scope is what exposed the cap problem.

  I wrote this from my hand-over notes (session 182) and the commit record (July 30, 2026).

## Key points of each

- Four real lotteries silently thrown away: “x.com” matched “e-starbox.com”, so those application links were never used. A date with no year was read as 2020, so no Pokémon items got imported. Batched answers got out of step, and “cannot decide” was read as “none”, which nearly hid 129 lotteries.

- Candidates were found, yet reading the answer failed every time: An AI reply picking an official announcement page got cut off at 200 tokens and failed every time. After that fix the result was still 0, because store announcements don't name a product and the AI followed my instruction. Separately, Rakuten’s search returned 400 depending on where the hyphens were.

- “Checked” marks on articles that had never been read: With a browser User-Agent, t.co returned a relay page instead of redirecting. All 220 displayed articles had never been read, and 9 were closed forms. Covers the fix and how I cleared the wrong “checked” marks.

- What I read as “fetched” was just a notice page: A scraper returned zero products for three days because a 2,410-byte “enable JavaScript” page counted as success. Covers how I moved the check into one place.

- I opened the links of displayed articles and compared them: I opened more than 1,000 destination pages and compared them with the articles. I found Amazon invitation requests shown as first-come, closed or sold-out items still displayed, links to other stores or products, and application links that redirected to a site’s top page. My first check was wrong in three ways as well.

- If you throw failure away, the screen lies: Because try? discarded failures, the calendar said “registered N events” with 0 added and could never register them again. An OCR failure froze the screen, and the notification buffer dropped the store name.

- It let things through when it could not check: A gate that let items through when the list price couldn't be confirmed had a blind spot in the daily search cap. The fix was telling “did not know” apart from “could not look.”

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/silent-failures/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
