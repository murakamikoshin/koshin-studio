# Seven records of cutting misses in crawling and monitoring: pagination, X monitoring, measuring coverage and waiting rooms

> Seven records of counting and cutting misses while crawling and monitoring lottery and first-come sales: aggregator pagination, gaps in X monitoring, how coverage was measured, intervals vs delivery, and waiting-room pages.

- URL: https://koshinstudio.com/en/notes/crawl-monitoring/
- Original (Japanese): https://koshinstudio.com/notes/crawl-monitoring/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/crawl-monitoring/)

Development log of Toreca Dash / 7 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  If you miss a lottery or a first-come sale, it's gone. Toreca Dash crawled store sites, aggregator sites and X to catch them. Below are seven records of counting the misses and cutting them, and a few of them are about times my measuring was wrong.

  Each section first went up as a separate record (from 2026-10). Numbers and sources are as they appeared in my work logs at the time. I combined them into one article on 7 November 2026.

## An aggregator crawl read only page 1: card articles were on pages 2–4, and only the first 6,000 characters went to the AI

  Record from 2026-10-17.

One of my app Toreca Dash’s sources is an aggregator site for stock information, which collects lottery articles in one place. Two separate problems kept things that should have shown up from showing up.

  Written from my work log of 28 August 2026.

### Cause 1: only the first page of the list was read

  The function that reads the aggregator’s list of lottery articles (fetchNyukaNowChusenArticles) read only page 1. The 11 items on page 1 were mostly game consoles, a virtual pet and plush toys, and the trading-card articles were further back.

    Kind of article | Where it was

      Pokémon cards | a later page

      Gundam card game | page 2

      Dragon Ball, Digimon, Duel Masters | page 3

      Union Arena, Weiss Schwarz | page 4

  A lot of existing articles came from one Pokémon-card roundup, and yet the crawl no longer read that article itself. I changed it to follow up to 12 pages.

### Cause 2: only the first 6,000 characters of the body went to the AI

  A Pokémon-card roundup lists 15 or more stores on one page. I was only giving the AI the first 6,000 characters of the body, so the later stores dropped out entirely. That's also why the count per run bounced around (48, 39, 40).

  Now it will read all of it in 5,000-character pieces with a 600-character overlap, and the import uses the same function.

### Found the same day: dates with no year

  The aggregator's table just says “30 August (Sun)”. I wasn't telling the AI today's date, so Pokémon-card items came back as 30 August 2020. The entrance gate rejects past deadlines, so nothing Pokémon from this route got imported at all. Once I added today's date and “do not fill in a year before today” to the prompt, the open items it could read went from 0 to 46. (This is also told in another article (https://koshinstudio.com/en/notes/silent-failures/#s1).)

### What I learned

> This import was losing data in three places: pages, characters and years.

- Read a list to its last page. What you want may not be on page 1.

- Make sure the AI's character limit isn't cutting off the second half. A count that jumps around is a hint.

- Pass the whole text in order, with some overlap. Pass only the start and the rest is lost.

- For dates with no year, give today’s date. Otherwise it fills in six years ago.

- If the crawl no longer reads where existing articles came from, something is being missed.

## Four gaps in monitoring X: posts missing from search, accounts that change hands, a store-finding query, and catching up after an outage

  Record from 2026-10-17.

Of all Toreca Dash's sources, the fastest and the easiest to miss is stores’ own posts on X (Twitter). Stores post lotteries and first-come sales on X before anywhere else, so the app checked registered store accounts on a schedule.

  On 19 September 2026 I found four gaps in this monitoring, all in one day.

  Numbers come from my work logs of 19–20 September 2026. Private individuals’ accounts are not named.

### 1. Some posts do not appear in search

  The monitor found posts through X search. For four stores, though, lottery posts didn't show up even after fetching 751 posts without any keyword filter, or when searching store by store. X search can leave out some of a store's posts.

  Reading the store's timeline (its own list of posts) directly with profileTweets did work.

  What makes this nasty is that a store for which no article can ever be created stays “no track record”. Patrol priority and fixes are both based on track record, so those stores never get picked. A store you can't see stays invisible, a chicken-and-egg problem.

  So now the monitor reads store timelines on top of search. Timeline reads can't be filtered by keyword and every post read costs money, so stores with a track record get read daily and the rest weekly, capped per store (10 and 8 posts).

    Estimate | Value

      Posts per day, stores with a track record | 13.5

      Posts per day, randomly chosen stores | 4.5

      Monthly cost after adding | about $51 (the plan includes $39)

  The cost depends heavily on how often each store posts, so I always estimate from real measurements. It shuts off by itself once the month passes $62, and a pace check works out whether the remaining budget covers reading every store daily. If it doesn't, the list gets narrowed.

### 2. A registered store had quietly stopped being a store

  Two accounts on the monitoring list as “stores” weren't stores anymore. One, added in August as a branch of a second-hand shop, had turned into someone's personal account. The other, added in May, was an individual's info account, and its “[PR] lottery sale” posts were becoming articles as if a store had posted them.

  Articles from these accounts show up as information straight from the store, so the wrong information goes out in notifications as is.

  I had only checked the list once, when adding each account, and nothing caught it when an account changed owners or purpose.

  For the check, I matched the store name in the list comments against the display name on articles from the last 30 days, looking for any 2 characters in common. Out of 828, I went through the mismatches by eye and found 2 that had become personal accounts. Most mismatches were accounts registered as “unknown” that now had an official name, so I made the calls myself and didn't automate it.

### 3. The store-finding search found only 11 of 63 stores

  X accounts for new stores get found by web search. The query was “store name genre name lottery site:x.com”, and it looked at the top 5 results. Out of 63 stores, it found an X account for only 11. Aggregators and customers' posts ranked higher and then failed the store-name match.

  On 8 stores whose X account I already knew, the old query found 5 and a plain “store name site:x.com” query found 7 (each ranked first).

  In a dry run right after I widened the query, though, it picked up personal or unrelated accounts. Search-result titles include the whole post, so a store name mentioned in someone's post counted as a match. I changed it to use only the display-name part of the title. Getting more hits also means getting more wrong ones, so after changing a query I always do a dry run and look at every account it picks up.

### 4. Catching up after an outage took half a day

  The budget for the data-fetching service (Apify) ran out, and X monitoring was down for 6 days. In the first 2 hours after I restarted it, it got through 185 of 2,866.

  The patrol is a rotation: stores with a track record every 3 hours and the rest every 12 hours. That works when every account is about equally behind, but after an outage some are far more behind than others. Catching up would have taken more than half a day, and lotteries closing the next day would end before being read.

  New accounts had the same problem. They landed in the middle of the “no track record” list and could wait up to 12 hours to be read.

  I added a slot to the rotation that reads the longest-unread items, oldest first. Attempts are tracked separately so accounts that keep failing don't take over the slot. I also ran a manual catch-up right after restarting.

### Aside: a “this month only” budget stopped everything twice

  The whole catch-up happened because the budget ran out. I used to adjust the cap every month, things like “this month only $44” and “automatically go back to $29 on 6 September”. When the value it went back to was lower than what that month had already used, all X monitoring stopped at the cycle start. That happened twice (28 August and 13 September).

  On 19 September I settled on one monthly cap of $70, and the interval not changed by month (every account once per 6 hours). The real monthly cost is about $10 to $18, and I'm not going back to monthly caps.

### What I learned

> I can't count posts I never see.

- Do not rely on search alone. It doesn't return everything, and nobody complains about posts they never knew existed.

- Checking an account once at registration isn't enough. Owners change, so I compare the registered name with the current display name on a schedule.

- Do a dry run after changing a query. More hits come with more mistakes.

- Catching up after an outage needs its own logic. The normal rotation handles it badly.

- Don't change a cost cap every month. Forget to set it back, or set back the wrong value, and everything stops.

## Comparing with other sites to count gaps: the first “23% coverage” was a measuring mistake and the truth was 49%

  Record from 2026-10-17.

One goal for Toreca Dash was to show lottery information without leaving anything out. The best way I know to find gaps is to compare against other sites that publish the same information and count what they have that I don't.

  I did this in the early hours of 29 August 2026. The first number I got was “23% coverage”, and it turned out to be a mistake in how I measured. Here are the five problems I found as the number went from 23% to 49% and then to 90%.

  Numbers come from my work log of 29 August 2026. I do not name other sites.

### First, I surveyed every competitor

  The request was: “remove every article competitors publish that this app does not”. I started by listing every possible competitor, and decided whether I could import from each by reading the robots.txt (the request to machines) and the terms of use in full.

    What I found | Count | Handling

      Sites I already imported from | 3 | Unchanged

      Site newly added this time (Site A) | 1 | Per-case entries, with application links

      Sites whose terms have no prohibition and can be imported | 2 | Compared by hand this time

      Explainer-style sites with no per-store list | several | Skipped: almost no difference

      Sites whose robots.txt and terms prohibit automated fetching | 2 | Not imported. Not allowed as application links either

      A site whose domain no longer exists | 1 | Removed from the list

  One site puts the prohibition in Japanese right at the top of its robots.txt. Being technically able to fetch a page doesn't make it okay.

### The comparison site was finer-grained than mine

  The site I added (Site A) lists “store × product × deadline × application link”, 90 entries on a single page. My sources were organised by article, while A has one entry per case, and its application links go straight to the external forms (Google Forms, LivePocket, Lottery Rotobox, the store’s official X). That made it useful both for counting gaps and for filling them.

### Problem 1: a different way of writing a product name counted as “missed”

  The first number was 23% coverage, and the first thing dragging it down was how product names are written.

  Them  30th CELEBRATION BOX
Mine  Expansion Pack "30th CELEBRATION"
  Neither name contains the other, so a simple “contains” check never matches, and 60 entries were counted as missed because of it.

  Treating names as the same whenever one contains the other doesn't work either. “30th CELEBRATION” is contained in “30th CELEBRATION Premium Deck Set”, so that rule would count a different product as covered and hide real gaps.

  I ended up stripping set-type words (expansion pack, high-class pack) and quantity words (BOX, n-piece set, n types), then trying to link to a catalogue product ID. It tries an exact match first, then the longest catalogue name contained in their name, and the reverse only when there's exactly one candidate.

### Problem 2: an expired article counted as “covered”

  The second problem affected 5 entries. An article at one store with a 29 July deadline got paired with their 30 August case and reported as “article exists but hidden”, but it was an earlier, separate lottery. With these two fixed, the real number was 49%.

### Problem 3: articles made to fill gaps landed on the wrong product

  To fill a gap, the system creates an article. I was handing the other site's product name to an AI as is, and the AI matched “30th CELEBRATION BOX” to “30th CELEBRATION FUTURISTIC BOX”, priced at ¥27,500. 10 articles ended up on the wrong product.

  The counting side had already narrowed things down to one catalogue product, so the right fix was to give the creating side my catalogue name. Now counting and creating use the same match.

  I made another mistake during the repair. I wrote product IDs truncated to the first 10 characters and created 10 articles pointing at IDs that didn't exist. My check printed IDs with slice(0, 10) so they'd be easy to read, and I copied those short values straight into the fix. I corrected it right away, and my rule now is to never use an ID shortened for display in processing.

### Problem 4: application links other than t.co were always discarded

  The step that attaches application links to aggregator-derived articles passed each store’s URL through a link-expanding function. That function only looks at t.co (X’s short URL), since links in X posts are always shortened. Other sources store application URLs as plain links, so running them through it returned 0 results every time and everything fell back to web search.

  Of 32 articles made from Site A, 17 pointed to the source site’s page rather than the application form, and I had already ruled out sending users to the source site.

  Now plain, unshortened URLs go in as candidates directly, and the usual check still decides which one to use. For existing articles, I added a step that rewrites the application link on every comparison, which fixed 16.

### Problem 5: articles hidden for “no deadline” had no way back

  One job hid aggregator articles whose deadline was unknown, and that's all it did. Even if the deadline became known later, it stayed hidden forever, much like an alert that keeps ringing after the fix. Now, when the other site gives a deadline, I set it and restore the article (articles hidden for other reasons stay hidden). Two came back this way.

  I also fixed how deadline times were handled. The parser returned dates shifted to Japan time, and saving that as is would have made the deadline 9 hours off. 23:59 Japan time is 14:59 UTC, and the parser now returns the real time.

### Result

     | Count

      Open cases Site A lists | 86

      Shown in my app | 77 (90% coverage)

      Missing from the feed | 0

      Article exists but hidden | 2

      Cannot create because they do not identify the product | 7

  Along the way I created 32 articles, rewrote 16 application links and restored 2 by giving them deadlines.

  I know why each of the remaining 9 is missing:

- One store’s premium deck set is deliberately excluded, because its application page says only “for one box of the expansion pack”. In this case the other site has it wrong.

- Seven “Starter Set ex, 3 types” entries: the other site does not say which 3 types either. If I guessed, I'd risk listing articles for the wrong products, so I leave them out.

- The last one is an article hidden because it hadn't been seen recently. It may need a way back too, and it's on my to-do list.

### What I learned

> A bug in the counting tool can make gaps disappear from the numbers.

- Question how coverage is measured. The first 23% was really 49%, and from there I got to 90%.

- Don't treat names as equal just because one contains the other. That counts a different product as covered.

- The other site's entries can be wrong too. One of the leftovers was exactly that.

- Use one match for counting and creating. Otherwise the product you counted and the product you created can differ.

- Never use a value shortened for display in processing.

- Anything that hides articles needs a way to bring them back, built at the same time.

- Read the terms before importing. Being able to fetch a site doesn't mean you're allowed to.

## A “1-minute” monitor checked each item once per 10 minutes: before speeding up, count the revisit interval and what was delivered

  Record from 2026-10-17.

First-come sales sell out in minutes, so speed matters most. That's why I built the first-come monitor in Toreca Dash to “run every minute”.

  On 7 September 2026 I measured how fast it really reacted, and it was about 10× off from what I had designed. Then, when I sped things up, something else slowed down.

  Numbers come from my measurement log of 7 September 2026.

### “Every minute” was once per 10 minutes per item

    What I measured | Value

      Job interval | about 61 seconds (as designed)

      Items watched | 63

      Items checked per run | 4 to 9 (48 of 53 runs hit the time budget)

      Revisit interval per item | about once per 10 minutes

      First-come sales caught in 7 days | 3 (8,648 empty runs)

  “Runs every minute” sounds fast, but what users notice is how often each item is checked. Checking 4 to 9 of 63 per run means one full pass takes about 10 minutes. The formula is items ÷ items per run × interval, and since I'd never worked it out, the monitor kept running without ever catching much.

### Cause: equal sharing of a shared external API

  The Rakuten API I use for stock checks allows one call per 1.5 seconds. Five jobs split that evenly, so the most urgent monitor got only 13%.

  I changed it so the batch jobs stay out of the way while the urgent job is running. There was one trap:

- If the “yield” flag goes up and down around each call, the other jobs grab the slot back and it is taken back between calls. In one measurement, 13 of 20 runs were still stuck at “4 items”.

- Holding the flag for the whole patrol got 30 to 33 items per run.

- The jobs that step aside need a cap on how long they'll wait, or they never get a turn.

### Speeding things up slowed down the one I cared about

  That same day I shortened the intervals on several jobs. Once I set the Amazon check to 5 minutes, the Rakuten Books instant-sellout monitor got slower.

     | Before | After shortening | After reverting

      Rakuten Books monitor completion interval | 60–80 s | 2 min 41 s / 3 min 52 s | 60–110 s

      Skips of that monitor (per 10 min) | 0 | 6 | 0

      Jobs waiting in the queue | 0 | 17–29 | 0

  The Amazon check takes 5 to 8 minutes per run, and I'd given it a 5-minute interval. When a run takes at least as long as its interval, the job holds one of the 8 concurrency slots all the time and other jobs queue up behind it. Putting the interval back fixed it.

### One more: “not screened” means “not notified”

  Before a first-come notification goes out, the listing's price is checked against the official price to catch resellers. If the units didn't match, the check returned “not screened”, and a code comment called that “safe, no guessing”.

  An unscreened listing gets a “price unverified” mark, though, and then notifications stop. Here's what 148 first-come listings over 7 days looked like:

    Result | Listings

      Notified | 41

      Skipped (official price unverified) | 25

  Of 55 displayed, 45% never got a notification. The article still appears in the feed, so the audits miss it and nobody complains. Getting detection down from 10 minutes to 80 seconds didn't help much while about half the listings were quietly dropped afterward.

  The idea that the prices couldn't be compared was wrong, too. The catalogue price of 5,280 yen divided by 12 packs per box is 440 yen, which is a normal single-pack price. That amount was already the price of one box, so I could have compared it directly.

### What I learned

> When something needs to be faster, I first look for what's getting lost along the way.

- Measure how often each item is revisited, not how often the job runs. items ÷ per run × interval.

- Count what was delivered. Notifications sent matter more than articles created.

- Write down what a gate does when it can't decide. If the default is that users get nothing, that isn't the safe choice.

- Speeding one job up can slow another down. There are only so many concurrency slots.

- Take a second look at anything marked “cannot compare”. Once I lined up the units, it could be compared.

## When you cannot watch everything quickly: popular 128 of 427 sets run fast, and the fastest lane yields to the budget

  Record from 2026-10-17.

My app Toreca Dash searches shopping sites by set (a release unit of products) to collect first-come and pre-order information. There are 427 sets in all. I'd love to watch every one of them closely, but scraping costs money and external services limit how often I can call them.

  On the night of 7 September 2026 I decided to watch only the popular sets closely, and built that. Here's what I sped up, what I let go, and how I kept costs in check.

  Numbers come from my work log of 7 September 2026.

### Policy: three popular genres, latest and last two years only

  The plan was that “for Pokémon cards, ONE PIECE cards and Dragon Ball, the latest sets and the last two years of sets are enough”. Three genres × the last 24 months comes to 128 sets, about 30% of all 427.

  The original search went through all 427 sets in order, and one full lap took a different amount of time on each site.

     | One lap over 427 sets | Popular lane, 128 sets

      Amazon | 4 hours | every 30 minutes (about 450 s per run)

      Rakuten Books | 24 hours | 22 sets every 10 minutes, one lap per hour

      Rakuten Ichiba | 24 hours | 22 sets every 10 minutes, one lap per hour

      Yahoo! | 8 hours | 128 sets every 2 hours

  The popular lane keeps a separate cursor from the normal lane, because sharing one would mess up the normal lane's progress.

  Two sites (Amiami and AEON Style) don't have a popular lane at all. Instead of searching by set, the crawler will read a list page whole in one go. There's nothing to narrow down, so going faster just means a shorter interval, and that comes down to cost.

### Batching them stopped another monitor

  Right after adding this I broke something on Rakuten and had to fix it on the spot. At first I ran Rakuten as “128 sets in one go every hour”. Rakuten's API allows one call per 1.5 seconds shared by all jobs, though, and the instant sell-out monitor alone uses 30 calls a minute, 75% of the allowance all the time. One batch took over 13 minutes, and during that time even the sell-out monitor got skipped as “previous run still going”.

  Running the same 128 sets per hour scattered as 22 sets every 10 minutes avoids the pile-up. I also staggered the start minutes (Rakuten Books lane at :03, :13…, Ichiba lane at :08, :18…). Right after the change, the sell-out monitor ran 8 times in 9 minutes with 0 skips and an average of 44.9 s, so it was no slower than before.

### Fastest lane: popular items truly once a minute

  There was also a request: “I want popular items checked every minute.” That was the third time that day I ran into what I wrote about before (https://koshinstudio.com/en/notes/crawl-monitoring/#s4): a job that runs every minute doesn't check each item every minute.

- Rakuten Books sell-out monitor: 62 to 92 items were un-notified, about 30 could be checked per run, one lap 3 minutes. Only 18 of them were in the three popular genres (Pokémon 9, Dragon Ball 5, One Piece 4). Checking those first on every run gets them to once a minute for real, at no extra cost, and the other 44 come around about every 3.7 minutes. The cursor should only move for the rotating part. If the popular items move it, it gets stuck there and the other items never get a turn.

- Amazon fastest lane: 28 sets (popular genres, before release or within 60 days after), rotating 10 sets per minute, so one lap takes about 2.8 minutes. In testing it took 27.4 s per run with 0 skips.

  Checking all 28 sets every minute isn't possible. That would be 40,320 requests a day, or 1.96 million a month, over my 1.25 million contract. At 10 sets a minute it's 14,400 a day. To make room, I slowed Amazon's popular lane (128 sets) from 30 to 60 minutes.

    Amazon lane | Target | Cycle

      Fastest | 28 sets before / just after release | about 2.8 min

      Popular | 128 sets, three genres | 1 hour

      Normal | All 427 sets | 4 hours

### What I couldn't speed up

- Rakuten Ichiba: the sell-out monitor already uses 75% of the 1.5-second allowance, and adding every-minute checks would break it. The popular lane (every 20 minutes) is as fast as it can go.

- Yahoo!: once a minute would be 40,000 calls a day, way beyond the limit, and it hadn't saved anything new lately anyway (0). It stays at every 2 hours.

### The fastest lane yields when it exceeds the budget pace

  Amazon is a priority host that passes the scraping service’s daily throttling unconditionally, since first-come sales there are what the app lives on. That's fine by itself, but if the every-minute lane gets the same free pass, Amazon eats the whole allowance and every other site is throttled.

  Picking a safe fixed number is less reliable than having the job look at actual consumption and stop automatically. I added a check (isScrapeDoOverPace()) that skips the run when spending is ahead of where the budget should be at that point in time.

  Over a 2-minute window I measured 55 requests and 55 credits, which is 27.5 credits a minute (about 39,600 a day). The allowance had 1,147,389 left with 23 days to the reset, or 47,392 a day. Watch out for window length, though. Measured over 10 minutes, it looked like 47.5 credits a minute (68,400 a day), because an expensive job that runs every 3 hours (25 credits each) happened to land in that window. Extrapolating from a short window is wrong; check the next day’s daily total.

### What I learned

> If I can't speed everything up, I pick what gets faster and what gets slower to pay for it.

- Narrow the target. 128 of 427, and even then only 18 or 28 could really be checked once a minute.

- Spread work out instead of batching it. The same amount without a pile-up doesn't block other jobs.

- With a shared allowance, making one job faster makes another slower. Decide what to protect first.

- Let the job back off on its own when it's over budget. Stopping on real usage works better than a fixed count.

- Do not extrapolate from a short window. Check the daily record.

## When first-come sales start, the site becomes a waiting-room page: a 15 KB notice slipped through an 8,000-byte gate

  Record from 2026-10-17.

My app Toreca Dash reads shopping-site pages to collect first-come and lottery information. As I wrote in an earlier article (https://koshinstudio.com/en/notes/silent-failures/#s4), my “was it fetched?” check had a hole and treated a notice page as success. On the very day I fixed it (7 September 2026), I found another hole of the same kind in a different shape.

  This one showed up exactly when a miss hurts the most.

  Numbers come from my work log of 7 September 2026.

### When first-come sales start, the site becomes a waiting-room page

  I got a report: “AEON Style Online seems to have first-come sales too”, “it seems to have started at exactly 14:00”. So I tried fetching the site right then.

    Method | Result

      Plain request | 403 (blocked by bot protection)

      Scraping service, cheap setting | 200, 15,188 bytes, title “Notice: heavy access”

      Scraping service, super | 200, 15,188 bytes, same

      Scraping service, super + render | 200, 15,459 bytes, same

  As soon as a first-come sale starts, the whole site turns into a waiting-room page, and every setting gets the same notice back.

### A 15 KB notice slipped through an 8,000-byte gate

  The “not fetched” check I'd added earlier that day only looked for a JavaScript notice in pages under 8,000 bytes, since big normal pages contain the same sentence.

  The waiting-room page is about 15 KB, so it got through and was read as “fetch succeeded, 0 products”. It failed silently at the moment I most needed it.

  Now the check looks at the title instead of the size. If the title contains “heavy access” or “we will guide you in order”, the fetch counts as failed. I limited it to the title so normal pages that happen to mention those words don't get caught.

  I also raised the frequency from every 3 hours to every 15 minutes. At about 21 credits a run it isn't cheap, but about 6,000 credits a day stays within 92% of the remaining balance.

### Two more causes of slowness found the same day

  Amazon’s 13 minutes were AI screening, not fetching. The Amazon monitor ran every 30 minutes, one scan took 13 minutes, and the worst delay was about 43 minutes. The meter showed the time going to AI screening of new listings (421 a day, about ¥10), while fetching cost only 1,047 credits a day. It was handling 15 genres one at a time. They don't depend on each other, so I ran 4 in parallel, every 10 minutes with 8-minute runs. AI screening only runs on new listings, so checking more often doesn't raise the cost.

  Even when found fast, 17% were not notified. Finding things sooner doesn't help if the notifications get stopped later. Counting what was actually delivered turned up another hole (see the article on counting notifications (https://koshinstudio.com/en/notes/crawl-monitoring/#s4)).

### What I learned

> A weak check tends to fail at the busiest moment.

- Notice pages come in more than one form. Some are short and some are big waiting-room pages, so size can't tell them apart.

- Where you look matters. Checking the title instead of the body keeps normal pages from getting caught.

- When a report comes in, measure right then. “It started at 14:00” was my only chance to reproduce it.

- Find out where the time really goes. Amazon's 13 minutes were AI screening done one genre at a time, not fetching.

## “Not just noticing; not letting it happen”: turning a report-only monitor into one that fills gaps on the spot

  Record from 2026-10-17.

The goal of my app Toreca Dash is to show lottery information without missing any. The user’s instruction was: “don’t just notice; make sure missing things do not happen in the first place”.

  On 27 August 2026 I changed the monitoring so that, instead of finding gaps and reporting them, it fills them on the spot.

  Numbers come from my work log of 27 August 2026.

### A report-only monitor does not fill until a person notices

  The old gap monitor (reportCoverageGap) only reported, and a gap stayed open until someone noticed and ran a fix by hand. I made it create the missing articles itself, three times a day after the import.

- It goes through the existing creation path, and the existing check (hasExistingCoverageForStore) keeps it from making duplicates.

- If the import works properly, this creates 0 articles. Anything created here means the import side still has a hole, so I read the count as how much is still leaking through.

### I added a log to the branch that silently dropped things

  An early return in one function (touchLastSeenIfExists) was the only branch that moved on without saying anything, while every other branch logged something. Because it was silent, another bug (24 stores getting the same article ID) went unnoticed for a long time. Bugs hide in branches that drop things without logging.

### Even with no link, show “how to apply”

  Of 32 articles with an unknown application link, 17 were not given a URL in the other table either (a store’s app, an in-store QR and so on). The other site does describe “how to apply” and “conditions” in plain text, though, so I imported that text and fed it to the code that detects how to apply. “Apply in the app” or “apply with the QR code in store” is more useful than “we do not know where to apply”.

### Articles missed by the link repair

  Articles marked “application link unknown” that were neither app-only nor pointing to an aggregator never got picked up for repair. Only 15 of 34 did. I made the mark itself the condition for being a target.

### The final numbers

     | Before | After

      Gap coverage (against one site, 24 items) | 92% | 100% (96% on the way)

      Displayed articles | 1,444 | 1,488 (+44)

      Articles with an application link | 97.4% | 97.8%

  That 100% is a number for one site, though. A gap check against the X roundups found 3 stores, but the saved text was cut off at 500 characters, so that is a lower bound. I planned to measure again once X monitoring was back up.

### What I learned

> Whatever finds a gap should also be what fills it.

- A monitor that only reports leaves the gap open until a person sees it. Mine fills it right away now.

- The number of articles filled shows how much is still leaking. The goal is 0.

- Add logs to branches that drop things silently. One quiet spot can hide a bug for a long time.

- Without a link you can still show how to apply. “Apply in the app” is better than “unknown”.

- Pick repair targets by the mark itself. A combination of conditions lets some slip through.

- 100% only covers what you measured. I call it a lower bound.

## Key points of each

- An aggregator crawl read only page 1: The crawl of a stock-information aggregator read only page 1 (mostly consoles), while Pokémon and Gundam articles were on later pages. Only the first 6,000 characters went to the AI, so later stores dropped. I followed 12 pages and read all the text.

- Four gaps in monitoring X: Four stores’ lottery posts did not appear in search even after 751 posts; a registered store had become a person; store-finding found 11 of 63; and after a 6-day outage only 185 of 2,866 were read in 2 hours. Fixes and cost estimates.

- Comparing with other sites to count gaps: Counting whether I show lotteries other sites list: the first 23% was distorted by product-name spelling and expired articles. After fixing it, 49%; after fixing five gap-filling problems, 90%. Sites whose terms prohibit automated fetching were not imported.

- A “1-minute” monitor checked each item once per 10 minutes: A first-come monitor watched 63 items but checked 4–9 per run, so each item once per 10 minutes, and caught 3 sales in 7 days. Shortening other intervals slowed it further, and “not screened” meant 45% of first-come listings got no notification.

- When you cannot watch everything quickly: Full laps over 427 sets took 4 to 24 hours. A separate lane for 128 popular sets and truly once-a-minute checks for popular items; batching stopped another monitor and measuring over a short window misjudged cost.

- When first-come sales start, the site becomes a waiting-room page: On AEON Style Online, a first-come sale turned the whole site into a 15 KB “heavy access” page. It passed the 8,000-byte check added earlier that day and was read as “success, 0 products”. I switched to a title check; Amazon’s 13 minutes were serial AI screening.

- “Not just noticing; not letting it happen”: The gap monitor only reported and nothing was filled until a person noticed. I made it create missing articles on the spot, logged a branch that dropped silently, and showed how to apply even with no link. Coverage went from 92% to 100%.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/crawl-monitoring/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
