# Four store-matching mistakes in a TCG lottery app: spelling variants, vague map lookups, shared entry pages, and one page with many products

> Four real cases where matching store names went wrong in a trading-card lottery app: spelling variants, a map lookup that returned Shizuoka, one entry page used by different stores, and one form for six products.

- URL: https://koshinstudio.com/en/notes/tcg-store-matching/
- Original (Japanese): https://koshinstudio.com/notes/tcg-store-matching/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/tcg-store-matching/)

Development log of Toreca Dash / 4 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  Toreca Dash reads store announcements and posts on X to figure out which store is running which lottery. What I got wrong most often was the store’s name. The same store got spelled two ways, different stores shared one link, and vague names landed somewhere far away on the map. Below are four real mistakes I made matching stores, and how I fixed each one, in the order they happened.

  Each section started out as its own post (from 2026-10), with numbers and sources taken from my work logs back then. I combined them into one article on 7 November 2026.

## “ヤマダ電機” versus “ヤマダデンキ”: spelling variants and duplicates had three overlapping causes

  Record from 2026-10-17.

In my app Toreca Dash, one store could show up under different spellings, like “ヤマダ電機” and “ヤマダデンキ” (both Yamada Denki). I got two reports, “spellings vary” and “articles are duplicated for the same reason”, along with the request to “make sure it does not happen for other stores either, thoroughly”.

  It turned out three causes were stacked on top of each other. I fixed them with a general rule rather than a synonym table.

  Written from my work log of 25 August 2026.

### Three causes overlapped

- Store names were only compared with “contains”. Neither Yamada spelling contains the other, so they counted as two stores.

- Deadlines were compared down to the millisecond. “Until 26 Aug” came in as 23:59:00 from the aggregator and 23:59:59 from X, and that 59-second difference was enough to keep them from being treated as duplicates. Four real products had this problem.

- The dedupe job only ran when I triggered it, and it had never run on its own. New articles come in every day, so a one-time cleanup can't keep up with new duplicates.

### The fix: no synonym table

  I added a comparison key (storeNameComparisonKey). It strips company suffixes, symbols and spaces, ignores full-width versus half-width, converts katakana to hiragana, and treats “電機 / 電器 / でんき” as the same.

  I didn't build a table of store-name synonyms. Every new store would bring the problem back. The rule I wrote merges spellings that sound the same.

- Deadlines are now compared by date (in Japan time), and the sale type has to match too, since a first-come sale and a lottery on the same day are different things.

- It now also covers articles with no store name (sellerName) whose store only appears in the category. Most aggregator and official-site articles look like that, and I'd been skipping all of them.

- Anything hidden as a duplicate always gets the hidden flag (hiddenByDuplicate).

- The job now runs every hour on a schedule.

- The displayed spelling goes with whatever most of the real data uses, so there's no list of correct spellings. Ties go to katakana, then string order, so the result stays the same from run to run and the job doesn't keep flipping names back and forth.

### Two dangers found in testing

  I caught both of these while testing the fix.

- Keying only on the part before “＠” gives a really short key to stores with ＠ in their actual name. “Card Shop ＠ Home. Kagoshima” would become something like “card shop” and match other stores. So the key doesn't cut at ＠. (Names with an ad tacked on the end get caught by the contains check.)

- Treating a name as the same when it starts with another name wipes out branch names. “Yellow Submarine” and “Yellow Submarine Akihabara” would merge and the branch would be gone. Now they only count as the same when the extra part starts with a marker for a note, like “＠”, “【” or “（”.

  I ran it on 17 real patterns and got 0 mismatches.

### Result

     | Before | After

      Store-name spelling variants | 2 | 0

      Duplicates with same product, deadline and store | 7 groups | 0 groups

  It also cleaned up 23 store names with ads stuck on the end, like “○○ ＠ staff wanted”. When duplicates are merged, the one that has a price and a results date is the one kept.

### What I learned

> Fix with a general rule, not a list; and run the fixing job automatically.

- “Contains” isn't enough. Two spellings of the same name usually don't contain each other.

- Don't compare deadlines to the millisecond. Date plus sale type works.

- A one-time repair can't keep up with something that happens every day. Put it on a schedule.

- A synonym table breaks every time a new store appears. A rule for spellings that sound alike doesn't.

- Only merge away notes. Branch names stay.

## Looking up an ambiguous store name returns Shizuoka, the middle of Japan: I judged by Google’s own answer, not a list of chains

  Record from 2026-10-17.

Toreca Dash shows stores on a map and sorts them by distance. Someone reported that “the location shows Shizuoka”. The app gets store locations by sending the store name to Google’s place search (Places API).

  It turned out that when the store name is ambiguous, Google answers with somewhere in the middle of Japan (Shizuoka and Aichi). Below is what I measured and how I fixed it without keeping a list of chain names.

  Written from my work log of 25 August 2026.

### Measured: the answer to an ambiguous name is Shizuoka or Aichi

  I send a rectangle covering all of Japan as a location hint (locationbias). When the name is ambiguous and Google has nothing else to go on, it picks the middle of that rectangle, which is Shizuoka and Aichi. I confirmed this by calling the API.

    Query | Google’s answer

      Yamada Denki | Yamada Denki Tecc Land Hamamatsu (Shizuoka)

      San-A | San-A Kaken, Kakegawa Factory (Shizuoka)

      Hobby Station | Toreca Station Toyohashi (Aichi)

      Book Off | BOOKOFF Kakegawa (Shizuoka)

      Hareruya | Hareruya Shizuoka (Shizuoka)

      Omusubi | a rice-ball shop in Hamamatsu (Shizuoka)

  “San-A” was supposed to be a retail chain, but Google returned a factory belonging to a different company with a similar name.

### The fix: judge by Google’s own answer, not a list of chain names

  I didn't keep a list of ambiguous chain names, since every new chain would break it again. I wrote a function (geocodeMatchIsTrustworthy) that decides based on what Google sends back.

- If my query is just the start of the returned name and the rest is a branch name, reject it (Yamada Denki → …Tecc Land Hamamatsu). If the only addition is “store,” it's the same shop.

- If the name includes a branch hint (“… store”, hall, mall…), accept it like before.

- If the returned name matches the query or is part of it, accept. The reverse doesn't count. (San-A ⊂ San-A Kaken is a different company.)

- Otherwise, check whether the name and the address have 2 or more characters in common. (Stores with Ikebukuro, Totsuka, Sapporo or Takadanobaba in the name pass this way.)

  I tested 25 real cases: all 9 wrong ones were rejected and all 16 correct ones were accepted. The one miss was a name written in Roman letters.

  Then I cleared the wrong locations saved on 30 articles and 22 store cache entries, and looked them up again. Each cleared cache entry costs one API call.

### A similar story the same day: the notification’s store name was “LivePocket”

  Another report said “the notification’s store name is LivePocket”. If no store name was found, the code fell back to the category, which was “LivePocket.” But LivePocket is a site for taking entries, not a store. Now it returns null when the store is unknown, and the caller falls back to the article title. LivePocket titles start with the store name, like “Kiddy Land LaLaport Fujimi store …”, so that's more accurate anyway.

### What I learned

> Check an external answer for trustworthiness using the answer itself.

- An outside service with nothing to go on will still give you an answer that looks plausible. Here it was the middle of Japan, Shizuoka and Aichi.

- Skip the list of chain names. A new chain breaks it.

- Containment only works one way. San-A is not part of San-A Kaken.

- Clear the saved wrong values and look them up again. Including the cache.

- If you don't know, return null. No name beats a wrong one.

## “The same application page” does not mean “the same store”: 52 articles showed another store’s name

  Record from 2026-10-17.

A bug report for Toreca Dash said “to users it looks like a different store’s lottery”. An article for a store at Sendai station was labeled “Shinjuku South Exit store,” and one for a flagship in Hachioji said “Noshiro store.” 52 articles had this problem.

  It came from an assumption I'd made that wasn't true: “the same application page means the same store.”

  The numbers are from my work log for 7 September 2026.

### The symptom: store names of other stores

  These articles had the name of another branch of the same chain. You'd open the Sendai store’s lottery and the text would say Shinjuku, and 52 articles were like that.

### The cause: the same page is not the same store

  One job lined up the store name and deadline for all articles pointing to the same application page. My thinking was that one lottery means one deadline and one store means one name. It took the store name from the best article in the group and copied it to all the others.

  That assumption was wrong. Here's what the real data showed:

    Application page | Stores sharing it

      A page (1) | 15 separate stores (Sendai, Hamamatsu, Maebashi, Shiwa, Gamagori, Hiroshima and more)

      A page (2) | 9 branches of one chain

      A page (3) | One shop and three other chains (not even the same chain)

  Plenty of chains use one application page for every store.

  I'd actually hit this before in the code that hides duplicates, and there was already a guard there (from a chain with 51 branches). I just never added it to the code that copies names. Two places made the same decision, and only one of them got the fix.

### A coordinates-only guard was not enough

  My first guard said “if the coordinates disagree, they're different stores.” But in a group where only one article has coordinates, that check can't prove they're different, so it lets them through. In a dry run (no writes), shops from three different chains were about to be merged into one store.

  What actually fixed it was flipping the logic: merge only when it's confirmed to be the same place, instead of skipping only when they're confirmed different. That means both articles need coordinates and they need to match. If coordinates are missing or don't match, each article keeps its own name. Deadlines still get lined up, since it's one lottery on one page.

### Restoring the 52 articles

  I hadn't kept the original names. What saved me was a field this job never touches (category), which gets set from the article's own source when it's created (the store’s X account or the aggregator row). I looked through all 52 by hand, and the category matched the source every time.

  The coordinates were no help, because they come from the store name. After the rewrite they pointed to wherever the wrong name was (category said Sapporo Station, coordinates said Shinjuku). I threw those out too and queued them to be looked up again.

- 51 in the dry run, then the real run.

- Since then, 0 new overwrites, so the guard is doing its job.

- Only 2 visible articles have a name that differs from the category, and both are just two spellings of the same store.

### A bonus bug: items that could not enter the queue

  When I tried to look the coordinates up again, none of the 4 articles I was watching ever got processed. The location fixer has two queues:

    Queue | Contents

      Front (60 at a time) | Articles that want coordinates

      Retry (a 300-item window) | 658 measured, of which only 34 truly lacked coordinates

  The retry queue was still holding items that were already done, because success set the flag to false instead of removing it. 624 finished articles filled up the window, and the 34 that actually needed work never got a turn.

  Now the flag gets deleted once an item is solved, so it drops out of both queues.

### What I learned

> Before assuming “the same”, confirm “the same”.

- Same link, not necessarily same store. Shared pages are common.

- Only merge what you've confirmed is the same. If you can't confirm it, leave it alone.

- If two places make the same decision, fix both. Otherwise the bug survives in the other one.

- If the original is gone, restore it from a field the bug didn't touch, and check each one by hand.

- A flag set to false hasn't been deleted. It's still in the queue.

## “One page = one case” was false: articles of a shop taking 6 products on one form were hidden just for sharing a link

  Record from 2026-10-17.

Toreca Dash got the same report twice: “several products are accepted, yet there is only one article”. I thought I'd fixed it after the first one, and then the second one came in.

  This section covers what was really going on, plus something else from around the same time: a field I created that the app never read.

  Written from my work log of 25 August 2026.

### The real cause: duplicates decided by link alone

  After the first report I'd gotten as far as seeing that articles with the same link were treated as duplicates. But the articles that were already hidden stayed hidden, so the same complaint came back.

  The cause was runHideDuplicateLinkArticles, a job that decides what's a duplicate from the link alone.

  In the real data, one mail order shop runs lotteries for 6 products on a single Google Form, so all 6 articles share a URL. The job hid 5 of them as duplicates, and users only saw one product.

  I changed the grouping from link to link + product, so the same link with a different product counts as a separate lottery. When the product is unknown there's nothing else to tell articles apart, so those are still grouped by link alone like before.

  With card lotteries, one page often covers several products. Lots of stores take entries for multiple products on one form or one announcement page.

  Then I brought back the articles hidden as link duplicates, but only ones whose product or title is different from a visible article with the same link. That was 7 articles: 5 from the mail order shop (all 6 products show now), 1 from a big game store, and 1 from another chain.

### The server created “entry tiers”, and the app never read them

  Starting 23 August, the server had been using AI to read entry conditions and pull out entry tiers (entryTiers), things like “Players Club: identity-verified tier versus unverified tier”, “Group A and Group B”, or “Bic Camera Suica card members only”. The data was there in Firestore.

  But the iOS app never read this field. I was paying for the AI calls and users couldn't see any of it. I added the field to the app, and it now shows on the detail screen as “Entry tiers.”

  Mismatches like this are easy to find mechanically: pull the list of fields the app reads out of the source code (grep) and compare it with what's actually in Firestore.

### Announcement text had got into the product list

  Event notices like “ONE PIECE Card Game corner [advance entry / lottery] Monday 31 August, JUMP SHOP Tokyo Station” had ended up saved as products.

  A list of phrases would never keep up, so I used a general rule instead: reject anything with a specific date in it. Card product names don't include calendar dates like “31 August”. “Vol.3”, “Set 2” and “2025 issue 19” aren't dates, so they're unaffected. I tested 10 patterns with 0 mismatches, then deleted the 6 bad entries already saved.

### What I learned

> Doubt the premise. Check that what you built is used.

- One page can mean several lotteries. Lots of stores take entries for several products on one form.

- After a fix, check the data that's already there. Fixing how new articles come in won't unhide old ones.

- Compare what the server writes with what the app reads. Otherwise you can pay for data nobody sees.

- A general rule holds up better than a list of phrases. If it has a specific date, it isn't a product name.

## Key points of each

- “ヤマダ電機” versus “ヤマダデンキ”: Store names were only compared with “contains,” deadlines were 59 seconds apart, and the dedupe job never ran on its own. I switched to a general comparison key instead of a synonym table, scheduled it hourly, and caught two problems while testing.

- Looking up an ambiguous store name returns Shizuoka, the middle of Japan: When I sent an ambiguous store name to Google’s place search with a rectangle covering Japan, it came back with the middle of the rectangle (Shizuoka/Aichi). Rather than keep a list of chain names, I check Google's answer against four rules.

- “The same application page” does not mean “the same store”: A job that copied one store name across all articles with the same application page turned a Sendai store into “Shinjuku South Exit.” One of those pages was shared by 15 different stores. Now it only merges when the place is confirmed to match, and I restored 52 articles using a field the job never touched.

- “One page = one case” was false: A job that found duplicates by link alone hid 5 of the 6 articles from a shop taking entries for 6 products on one Google Form. I changed it to group by link + product. Around then I also found that the app never read the “entry tiers” the server was creating.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/tcg-store-matching/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
