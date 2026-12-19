# Eight product-matching failures in a TCG lottery app: English vs katakana, splitting sets, official catalogs and spreading typos

> Eight real failures in matching trading-card lottery articles to products: English vs katakana names, splitting 9-pack sets, products seeded from official catalogs, spreading typos, and leaked values.

- URL: https://koshinstudio.com/en/notes/tcg-product-matching/
- Original (Japanese): https://koshinstudio.com/notes/tcg-product-matching/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/tcg-product-matching/)

Development log of Toreca Dash / 8 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  The heart of Toreca Dash is figuring out which product each lottery article is about. Product names show up in endless variations: English or katakana, abbreviations, different ways of writing set names, plain typos. Below are eight times my product matching went wrong, in the order they happened, with how I fixed each and the numbers I measured.

  Each section started out as its own post (from 2026-10), with numbers and sources taken from my work logs back then. I combined them into one article on 7 November 2026.

## English and katakana names share no characters: a fingerprint gate rejected 42 correct matches

  Record from 2026-10-17.

Toreca Dash pulls each product’s market price from a site with real sales records and shows it beside the official price. Then the health check reported this:

  Market-price link rate dropped: 177 / 449 (39%)
  It would have been easy to assume the newer sets just weren't on that site yet. But when I searched it myself, the products were there. Here's what was really going on and how I fixed it.

  Written from my work log of 24 August 2026.

### The products were on the market-price site

  Mine     Expansion Pack "30th CELEBRATION"
Market   Pokémon Card Game MEGA Expansion Pack "30th Anniversary Celebration" Box (exists)

Mine     QUARTER CENTURY TRINITY BOX
Market   Yu-Gi-Oh! OCG Duel Monsters Quarter Century Trinity Box (in katakana; exists)

Mine     Start Deck Blue Kuzan [ST-33]
Market   One Piece Card Game Start Deck "Blue Kuzan" (exists)

### The cause: a fingerprint check that structurally cannot match

  After the AI picks a candidate, the code double-checks it by asking whether the proper-name tokens of the two products actually overlap (a fingerprint check, productNamesShareFingerprint). I added it on 8 August to stop unrelated products from being merged and corrupting the data, and the check itself is fine.

  For the market price match, though, it can never pass. My product names use the maker’s official English names, and the market site often writes them in katakana, so the two don't share a single character.

  Over 26 hours of real logs, 42 candidates were rejected for “fingerprint mismatch”. When I went through them, most were correct matches.

    Mine | Market site

      PHOTON HYPERNOVA | Photon Hypernova Box (katakana)

      CHAOS IMPACT | Chaos Impact Box (katakana)

      ROMANCE DAWN [OP-01] | Booster Pack Romance Dawn Box (katakana)

      RAGE OF THE ABYSS | Rage of the Abyss Box (katakana)

      Expansion Pack “30th CELEBRATION” | Expansion Pack “30th Anniversary Celebration” Box

  One of those 42 was the exact product from report [111], “the market price is too cheap, suspicious” (30th CELEBRATION). I'd already fixed lottery prices leaking into the market price, but the bigger problem was still there: the product had never been linked to its real market price in the first place.

### The fix: keep the fingerprint check and add a narrow second check just for this match

  If I loosened the fingerprint check, it would get looser everywhere else it's used too (registering aliases, merging duplicates), and the old corruption would come back. So I leave it as strict as it is.

  Instead, for candidates the market match rejects on the fingerprint, there's now a second check that asks one thing: are these the English and katakana versions of the same name? (snkrdunkNamesAreTransliterationMatch).

- If the product codes conflict, it's rejected before the AI is even asked. (OP-01 vs OP-17, no matter how alike they sound.)

- The AI only answers whether the two sound like the same name, and it has to say false if it isn't sure. Something like “English version” counts as a different product.

- Every match that passes gets logged (“confirmed as an English/katakana spelling variant”) so I can review it against real data later.

### Check on real data: dry run first

  Once a product is marked “not found,” it waits 7 days before being retried. I cleared that wait for just the 148 products with visible articles and ran them again. Since it rewrites a lot of data at once, I did a dry run first to check the numbers.

### What I learned

> A correct gate can structurally reject correct matches. Do not weaken the gate; add a narrow second judgement.

- Go look before deciding it can't be helped. The products were right there.

- Count what a check rejects, and read through it. Most of the 42 were correct.

- Leave the strict check alone. Loosening it breaks everything else it protects.

- Add a narrow second check instead. Code conflicts get rejected without the AI, and the AI says false when unsure.

- Log what gets through. Then you can check it against real data later.

## Three mix-ups in splitting one article into products: a child treated as a parent, a shared link pointing to another store, a name owned by two products

  Record from 2026-10-17.

Toreca Dash has a step that splits a store announcement into separate articles, one per product. If an announcement says “lotteries for Pokémon card A and B,” you get one article for A and one for B. I call the split articles children and the original the parent.

  I found three mix-ups around this step. Each time, a real lottery vanished without any sign on screen.

  The numbers are from my work logs for September 2026 (including 5 and 20 September).

### 1. Parent-level processing was applied to a child again (20 September)

  During a wide check I noticed that 60 lotteries (23 stores) closing at 23:59 that day were all missing from the feed.

  A child keeps the parent’s flyer image and title (splitFromTitle). One job re-checks articles that mention several products. It looked at a child, read it as “9 products,” cleared the child’s product field, and relabeled it “9 items.” The next day, a job that cleans up generic articles (ones not tied to any product) saw an article with no product and hid it.

  The product IDs it would have split into were the same as the existing siblings, so no new articles were created. That one product just disappeared.

  The same root cause showed up somewhere else too. The check that spots results announcements and winner notices missed children, because a child’s title is only the product name and the body (the parent’s title) never got passed to the check (16 articles).

  Now, whenever I add a job that gathers, judges or hides articles, I decide up front whether to skip children (articles with splitFromArticleId) or to pass in the parent title as the body. The child marker lives in a field on the article rather than in the URL, because anything in the URL gets lost when application links are rewritten.

### 2. Looking up the parent by link alone returned another store’s article

  Ten announcements from one store chain, each with two products, never got split. The function that finds the parent was looking it up by link alone.

  That chain uses one page for all its stores, so 13 stores have the same link. Looking up by link alone could return any of these:

- an ID built from the link alone,

- whichever article with that link came first,

- a child that lost its marker when the link was rewritten (and so has the parent’s link).

  So it kept splitting some other store’s article, or a child, over and over. The log said “split into 2 products” for the same parent every time.

  A link can't identify a store. Shared pages, quoted posts and aggregator posts all end up giving several articles the same link. The lookup now also matches on site and store name, and it never treats a child as a parent. I also learned to get suspicious when the log shows the same parent ID over and over.

### 3. A name claimed by two products identifies neither (5 September)

  Products can have aliases. “30th CELEBRATION BOX” was an alias for both the expansion pack “30th CELEBRATION” and a separate product, “30th CELEBRATION FUTURISTIC BOX”.

  A name like that can't point to either one. When the AI sees it as a candidate, which product you get depends on which one it happens to pick. 25 visible articles ended up under the wrong product’s name.

  When I counted names shared by two or more products, there were 267 pairs, covering 321 articles.

  The same thing happened with stores. A step that cut store names off at the ＠ merged three branches of one shop into one store, and two of them got hidden as duplicates every day.

  So whenever the system identifies something by name, I now count how many things claim that name, and an audit keeps that count at zero. A shared name stays only where the code can settle it (exactly one product uses it as its official name); otherwise it's removed from all of them. The same rule has to be in both the import step and the cleanup job, or removed names just get added back.

### What I learned

> A split-off article is not the original. A name works as a key only if it has one owner.

- Don't run the parent’s processing again on its children. Keep the child marker in a field on the article.

- A link isn't a key. Use site and store name too.

- Check how many things share a name. If two claim it, it identifies neither.

- When a job hides something, check that something else is actually showing in its place. If you only look at what got hidden, you won't notice when too much goes.

## Splitting a “9-pack set” by contents created 80 fake products

  Record from 2026-10-08.

While going through the product list in my iOS app Torecadash, I found 80 products that don't exist around the Pokémon Card “30th CELEBRATION Card Set.” There are only 9 official products. The other 80 came from splitting a “9-pack set” by what was inside it. This is what happened and how I fixed it, based on my handover notes.

  This is a development log of the app.

### The 9-pack set was “one product”

  When a shop runs a lottery for a “card set (9-pack set),” that's one product, listed in the catalog as a “9-kinds set” (10,800 yen). But the matching step that splits multi-product articles split this title by its contents, so each of the nine items inside, like “Mega Mewtwo X” and “Nyabby,” became its own product.

  Here's what that left behind:

    State | Count

    Original articles that had been split (parents) were hidden | 22

    Articles created by splitting (children) | 190 (63 visible)

    Fake products created for the children | 80

  On screen, a single lottery looked like a separate lottery for each item in the set.

### The fix: stop the entry, then put things back

- Stop splitting these at import. Titles shaped like “card set” + “N kinds” are left alone.

- Bring back the parents. I moved the 22 hidden parents back onto the “9-kinds set” product. Each needed slightly different handling: 5 went back to visible, 3 counted as duplicates because the shop already had a visible 9-pack set, 13 were past their deadline, and 1 had no deadline.

- Cut the children loose. I gave the 190 children a “wrong split” flag (hiddenByWrongSplit), hid them, and unlinked them from any product.

- Delete the fake products. I removed all 80, after checking that nothing pointed to them and saving a backup.

  One exception: a listing like “Starter Set ex Nyaoha / Hogator / Quaxly 3-kinds set,” where the title names every product, still gets split like before. The thing I didn't know until now is that an “N-kinds set” is sold as a single product.

### Other fake products found in the same inspection

- Things that aren't cards. Between September 3 and October 3, products had been created for apparel, figures, tournaments and music CDs. I added a check at import for names that aren't cards (looksLikeNonCardMerchOrEventName), confirmed it had 0 false hits on the whole catalog, and deleted 25.

- Single cards. I deleted 30 single-card products that came from Snkrdunk listings. Some had a “list price,” which I'd assumed meant they were checked against an official source. They weren't; imageIsOfficial is what actually shows that.

- A product made of three packs. I deleted one unofficial product that strung several set names together. All 49 of its linked articles had expired.

  To keep an eye on this, I added an audit (audit_catalog_clean.js) that counts five things each run: single-card products, products with several set names, application page titles that don't match their product, list prices that have drifted from the product they were copied from, and products with names that aren't cards.

### What I learned

> A “split” process needs a “do not split” condition.

- Splitting one product into several creates fake products. Only split after confirming it really is several products.

- Check references before deleting. I only deleted once I'd confirmed zero references and had a backup.

- Block fake products at import and clean up what's already there. An import check alone leaves the old ones, and the audit counts whatever is left.

  I wrote this from my handover notes (§272) (October 7, 2026), and the counts are the ones in those notes.

## The “9-pack set” was nine different products: the same product that never matched

  Record from 2026-10-08.

My iOS app Torecadash gathers trading card lotteries and first-come sales and sends alerts. To find what it's missing, I match listings on other roundup sites (Chusen Zukan, Pokechu) against my own articles and count the results. When I did this on October 7, most of the gaps came down to one small thing: the same product that never matched itself. This comes from my handover notes and commit history.

  This is a development log of the app.

### What I measured

  Using read-only access, I checked whether every lottery on the roundup sites was showing in the app.

- Chusen Zukan: 49 of 90 (54%) open lotteries were showing in the app. 12 had an article that was hidden, and 29 weren't in the feed at all.

- Pokechu: 18 of 21 (86%).

- X roundup posts: 606 posts in 72 hours, and only 9 of them linked to an article.

### Of the 12 hidden, 7 were because the row was wrong

  In 7 of the 12 hidden ones, the roundup site’s row named a different product than the application page did. Four shops from one chain were listed as “energy card set,” and three others as “expansion pack.” The application page (the lottery form) and the shop’s X account both showed it was really a “card set, 9-pack set, 10,800 yen.”

  The app’s price check (which rejects a listing when its price doesn't match the product’s list price) was rejecting them correctly. The problem was the wrong product, not the check. I assigned the right products and made them visible again.

### What the “9-pack set” really was

  This “9-pack set” is the Pokémon Card 30th CELEBRATION card set, made up of 9 products, one for the starter trio of each of nine generations. The catalog had all 9 registered correctly from the start. But for several of the 9, a bug created an extra product named after just one of the three starters whenever a marketplace listing or X monitoring brought in a new article. One example was a product called only “Hinoarashi.”

### The same product, never matching

  The matcher builds a “key” from each product name to compare them, and the two sides weren't built the same way.

- For the incoming listing, “card set 9-pack” had the trailing “9-pack” stripped before comparing.

- For the catalog, “card set 9-kinds set” kept its suffix.

  So the same product could never match, and the listing got resolved to some other product like “energy card set” or “expansion pack.” That's where the mix-up came from. I now apply the same rule to both sides (strip “N packs,” “N kinds” and “set”), and names with a number in them can no longer be settled by a partial match. I checked that there are 0 key collisions in the whole catalog.

### Another hole: the previous article blocked the next round

  Most of the “not in the feed” cases had a different cause. Article IDs were built from roundup URL + shop + product, and left out which round of the lottery it was. So the expired article from the last round blocked the new round’s article for the same shop and product (“the same article ID already exists”). Now, if the new deadline is more than 1 day after the previous one, the article gets a different ID with the date added.

### Result

    Coverage | Before | After

    Chusen Zukan (90 open) | 54% (49) | 91% (82)

    Pokechu | 86% | 90%

  What's left are cases like an application page that only says “various products,” so there's no way to tell which product it is, or a page with nothing that identifies the shop. Some of those I chose to skip to be safe. The misses didn't go to zero.

### What I learned

> A gate that rejected correctly and wrong data are different problems.

- Find out why something was rejected before blaming the check. The price check was right; the product was wrong.

- A failed match can come from comparing the two sides differently. The data was fine; the rules didn't line up.

- You won't see the gaps until you measure coverage. I didn't know where to look until I saw 54%.

  The numbers here come from my handover notes (§272, §281) and commit history (October 7, 2026).

## 393 “work-name-only” products from an official list: the name field did not contain the product form

  Record from 2026-10-17.

Part of Toreca Dash’s product list comes from importing the official sites’ product lists. When I counted how many products that import created each day, one day had 502, when it's normally 1 to 10.

  379 of them were Weiss Schwarz, with names like these:

  GA Bunko
Makai Senki Disgaea 4
Goddess of Victory: NIKKE
Love Live! Nijigasaki High School Idol Club
  Every one was the name of a series, not a product. Below is why that happened, and a side effect that came up after I cleaned it up.

  The numbers are from my work log for 7 September 2026.

### The cause: the product form was outside the name

  On the official list page, the name field (products__name) only has the series name. Whether it's a booster pack or a trial deck lives in the category, which is part of the page URL.

    Category | Real data in the name field

      booster-pack | “Azur Lane Vol.3”, “Stellasora”, “anemoi”

      trial-deck | “Girls und Panzer Oarai Girls Academy”, “GA Bunko”

  A proper product name includes the type, like “Trial Deck GA Bunko,” and in that form it lines up with existing products such as “Booster Pack D4DJ Groovy Mix”.

### The fix: at the entrance, and for what was already made

  At import: the type now comes from the category (trial-deck becomes trial deck, booster-pack becomes booster pack, and so on). If there's no clear type (“others”), nothing is added and no product gets created.

  For what was already there: I wrote a cleanup tool. It only previews unless you pass delete=true, and it only deletes items where all four of these hold:

- it came from the official list,

- the name has no product type in it,

- no articles are attached,

- it has no official price and no image.

  The preview found 393, and after the real run the product count went from 811 to 418. “[Oshi no Ko] Vol.3” has articles attached, so I kept it. Nobody reports a product that was wrongly deleted, so I keep the conditions strict.

  After the cleanup I re-imported the official list, which brought back 328 Weiss Schwarz entries with proper names that include the type, like “Trial Deck Is the Order a Rabbit??”. None of them are missing a type now.

### Why no audit caught it

  The name audit looks for product names that look off: symbols, line breaks, URLs. A normal Japanese series title doesn't look off at all. “Love Live! Nijigasaki High School Idol Club” is a perfectly normal name.

  The other problem was that nothing was counting. A daily count of new products would have made 502 jump out. If you only check what's on screen, you won't notice something quietly piling up.

### A side effect: alias collisions from 0 pairs to 250

  Adding 328 properly named products caused a new problem with aliases. An existing product had the alias “Booster Pack Is the Order a Rabbit??”, and it collided with the official name of one of the new products. The audit that counts aliases shared by two or more products jumped from 0 pairs to 250.

  I ran the repair tool the audit recommends, previewing first. The rule is that the product using the name as its official name keeps it, and the other one loses the alias. That removed 253 ambiguous aliases (220 products), and the audit went back to 0.

### What I learned

> After a change that grows the catalogue, run the audits again.

- Look at what a source field really holds in real data. A field called “name” may not have the product name.

- Count how many get created each day. 502 would have stood out.

- Only delete when every condition holds. Anything with articles stays.

- More names, more collisions. If I'd stopped after fixing the import, the next run of an audit that should read 0 would have shown 250.

## A typo born once multiplied across shops: the “30th SEREBRATION” incident

  Record from 2026-10-08.

A user of my iOS app Torecadash reported: “this article duplicates another one, and the product name is odd.” When I checked, a misspelled product that had been created once was getting reused for every new article from a shop, so it kept spreading. Here's the cause, the fix, and what the fix doesn't cover, from my commit history.

  This is a development log of the app.

### What was reported

  Articles for the Pokémon Card product “30th CELEBRATION” were showing up at several shops under the name “30th SEREBRATION” (CELEBRATION misspelled), and they duplicated the correctly named articles for the same product.

### Root cause: a short heading did not match the official name

  Roundup sites use short headings like “‘30th CELEBRATION’,” while the catalog’s official name is “Expansion Pack ‘30th CELEBRATION’.” The check only asked whether the article title contained the official name, and a heading shorter than the name can't contain it.

  With no match, the article went to AI matching, and somewhere along that path a product called “30th SEREBRATION” got created, just once. My commit guesses it came from converting another catalog spelling (“30th セレブレーション” in katakana) into Latin letters wrong.

  The bigger problem came after that. Once the misspelled product existed, it kept getting reused as an “existing product.” Every new article from a shop produced the same typo and the same duplicate again.

### First, fix the data

  I went through every shop. At three of them (Bic Camera, Sanyodo Shoten and Game Plaza) it duplicated a correctly named article, so I hid one of each pair. The other 10 articles just needed the right product assigned, which makes 13 articles in total. Then I deleted the misspelled product.

  One thing I left alone on purpose: my product merge tool saw “SEREBRATION” and “CELEBRATION” as different products and refused to merge them. It's strict by design, so I didn't loosen it and fixed these by hand instead.

### The real prevention: pick up short headings by “exact match”

  Fixing the data wouldn't stop it from happening again, so I changed how titles get matched to the official catalog. The matcher strips one generic product type (like “Expansion Pack”) off the front of the official name, and treats it as the same product only if the rest exactly matches the article title.

  I went with an exact match rather than “contains” so it won't grab more specific products that are actually different, like “30th CELEBRATION Card Set X.” Now these titles match the official catalog right away and never reach the AI path where the typo came from. Here's what I confirmed:

- “30th CELEBRATION” matches the official product.

- The misspelled “30th SEREBRATION” doesn't match, so it isn't mistaken for the official one.

- Existing exact matches, other games and unrelated set names work the same as before.

### Safety net: an edit-distance check, and its limits

  Just in case, I also added a check right before a product gets created: if a new name is only a few edits away from something in the official catalog, it's probably a typo, so reject it. On its own, though, this check can't catch “30th SEREBRATION” against “Expansion Pack ‘30th CELEBRATION’.” The lengths are too different, so the edit distance comes out large (I tested this).

  So the safety net doesn't help here, and the exact match fix is what does the work. I kept the safety net anyway to catch typos where the length stays about the same (like Weiss Schwarz names missing a “/”). I also wrote a read-only audit that looks for likely typos in the catalog. When I committed it, it flagged 21 of the same kind.

### What I learned

> A mistake born once becomes “existing,” and multiplies.

- Bad data spreads on its own. Whatever got created is what gets reused next time, so fixing the data isn't enough. You have to fix the path that created it.

- Prefer an exact match to “contains.” Loose matching pulls in other products.

- Test what a safety net can't catch, and write it down. I checked whether it would catch this typo instead of assuming it would, and it didn't.

- Leave strict checks strict. The merge tool was right to refuse.

  I wrote this from my commit history (September 28, 2026). Where the typo came from is only the commit’s guess.

## Fixing product genre from the official catalogue: three dry runs took 13 changes down to 4

  Record from 2026-10-17.

A report for Toreca Dash said: “this product being treated as a Pokémon card is wrong in the first place”. The product was “Winning enemy! Reversal, the Oni’s ∞ Dispectar!!”, a Duel Masters product that had been saved as Pokémon and was showing in the Pokémon feed.

  The fix was to let the official catalogue decide each product's game. It took three dry runs before it was safe to apply to everything, and this is how that went.

  The numbers are from my work log for 11 September 2026.

### Why a Duel Masters product became Pokémon

  The store's X account is watched as a “Pokémon card” account, and the product takes its game from the article. This product’s name has no game name and no product code, so neither of the two existing checks (guessing from words in the name, or from the product code) had anything to go on.

  The official catalogue lists it as “DM26-RP3 Duel Masters TCG Reverse Card chapter 3 Winning enemy! Reversal, the Oni’s ∞ Dispectar!!”. The official source already decides the product name, image and price, so it should decide the game too. I added a check that takes the game from the official catalogue and put it in both the import step (new products) and the step that re-applies fixes to existing products.

### Dry run 1: nine correct products were about to be moved to another game

  My first rule was: if the name appears in full inside a set name from exactly one game, use that game. A dry run (results only, no writes) found 13 products to change, and nine of them were correct Weiss Schwarz products that would have been moved to Union Arena.

    Run | Rule | To fix | What was in it

      1 | Name wholly contained in one genre’s set | 13 | 9 correct Weiss products moved to Union Arena

      2 | + ambiguity checked on the work name with form words removed | 9 | 5 Weiss products still misfired

      3 | + only when the official set name itself names the game or a code | 4 | 0 misfires

### The real cause: the official list does not cover old sets

  The bad results came from the official list leaving out older sets (it has 64 for Weiss Schwarz, all recent). On top of that, a set name that's just a product type plus a series name, like “Booster Pack Chainsaw Man,” can't tell you the game, since the same series has cards in several games.

  Now a match only counts when the set name includes a game name like “Duel Masters TCG” or “ONE PIECE,” or a code that only one game uses, like [SB02], [EVX13] or DM26-RP3.

  The four that were left were all correct:

  pokemon    → onepiece     "Heroines Edition"        (ONE PIECE ... [EB-03])
pokemon    → duelmasters  "Winning enemy! Reversal..." (the reported one)
yugioh     → dragonball   "MANGA BOOSTER 02"        ([SB02])
dragonball → gundam       "Premium Card Collection 02" ([EVX13])

### One more: a product name written across lines was treated as “not written”

  The same day, another automatic report came in: “rejected a match whose product-name fingerprint did not match”. Stores often write product names across several lines in their X posts.

  [On sale today]
○ Union Arena
Advanced Deck
∟ BLEACH Thousand-Year Blood War
Limit one per person

* Booster Pack "BLEACH Thousand-Year Blood War Vol.3" is
sold by lottery. Only winners may buy.
  The matcher has a rule that if the chosen product name appears in full in the title, it lets it through. But it didn't strip the “∟” at the start of the line, so it decided the name wasn't in the title. Then it pointed to a different product in the same post (“Booster Pack BLEACH Thousand-Year Blood War Vol.3”) and rejected a correct match.

  Posts with several products are common. I added these line markers (∟ └ ┗ ├ ┣ ⇒ → ▶ >) to the normaliser that's only used for comparing. It's called from 6 places, so the one change covers all of them. I checked on real data that the rejected match now goes through.

### What I learned

> One dry run is not enough.

- Official lists have gaps. Being on the list isn't enough; only trust it when the set name says which game it is.

- Do a dry run before writing anything. Run 1 found 13, run 3 found 4, with 0 mistakes.

- Use the same check at import and when re-applying. Having it in only one place leaves a hole.

- Clean up formatting before comparing. A single “∟” was enough to throw out a correct match.

## “That’s just a Beyblade” came back after I added a gate: the blocked value leaked in another form

  Record from 2026-10-17.

Toreca Dash got three reports saying “this is just a Beyblade”. A trading card app had a toy, Beyblade, listed as a product.

  On 6 September I'd added a check that refuses to create a product if its name includes a toy’s name, and it came back anyway. This section is about something I'd blocked getting back in under a different form.

  The numbers are from my work logs for 6 to 11 September 2026.

### I added the gate, but the toy’s name had vanished from the product name

  Here's the store announcement:

  New toy: Beyblade X
(1) CX-19 Random Booster Kuro Tread set
(2) CX-00 Tigerage FT3-60T
  An AI turns that into product names, and these are the products it created:

  "CX-19 Random Booster Kuro Tread Select"
"CX-00 'Tigerage' FT3-60T"
  Neither one has the word “Beyblade” in it. My check looked for a toy’s name in the product name, and the AI had dropped it, so the check let them through. What I'd blocked (the toy’s name) came back as a product name that didn't include it.

### The fix: judge on the announcement text, not the product name

  I moved the check to the announcement text instead of the product name, since the announcement does name the toy.

  Rejecting anything that mentions a toy wouldn't work, though. Some announcements list toys and card games together, like “[Beyblade] [Dragon Ball Card Game]”, and real lotteries would get thrown out. So it only rejects when there's no card game word anywhere in the text.

  Here's how that played out on real data:

    What I checked | Count

      Articles that touch a toy line | 44

      Of those, matching the rule (no card-game word) | 31

      Of those, displayed | only the reported one

      Articles with a card-game word (all kept) | 13

### What I learned

> A blocked value comes back in another form. Follow where the value goes.

- After adding a check, follow where the blocked thing goes next. Stop it from becoming a product and it can survive in a title or some other field.

- Check as close to the source as you can. The original announcement is more reliable than a product name the AI rewrote.

- Don't reject just because a word appears. Listings mix things, so only reject when nothing else is there.

- For a rule that rejects things, count what it keeps. I made sure the 13 stayed.

## Key points of each

- English and katakana names share no characters: The market price link rate dropped to 39%. The products were on the market site, but my English names and its katakana names had no characters in common, so 42 matches got rejected in 26 hours. I kept the strict check and added a narrow second check just for this match.

- Three mix-ups in splitting one article into products: Running the parent's processing on a split “child” hid 60 lotteries closing that day (23 stores). Looking up parents by a link shared by 13 stores picked another store’s article. And 267 pairs of products shared a name. In every case, real items disappeared without anything showing on screen.

- Splitting a “9-pack set” by contents created 80 fake products: One real product got split by its contents, creating 80 products that don't exist. I stopped it at import, restored 22 parents, unlinked 190 children, and added an audit.

- The “9-pack set” was nine different products: Comparing my app with roundup sites showed only 54% of lotteries on screen. The causes were a product mix-up, name keys built differently on each side, and an article ID that blocked new rounds.

- 393 “work-name-only” products from an official list: Importing an official list created 502 products in one day (usually 1–10). The name field only had the series name, and the product type was in the category. After I removed 393 and re-added 328 with proper names, alias collisions went from 0 pairs to 250.

- A typo born once multiplied across shops: A misspelled product got created once and was then reused as an existing product for every shop. I fixed 13 articles, switched to exact matching, and checked what the safety net can't catch.

- Fixing product genre from the official catalogue: A Duel Masters product was saved as Pokémon. When I made the official catalogue decide the game, my first dry run would have moved nine correct Weiss Schwarz products to another game. By the third dry run there were 0 mistakes.

- “That’s just a Beyblade” came back after I added a gate: My check against product names containing a toy’s name got bypassed because the AI left the toy’s name out of the product name. I moved the check to the announcement text, and it only rejects when no card game word appears.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/tcg-product-matching/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
