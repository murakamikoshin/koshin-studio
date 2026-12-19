# Five records of measuring, then cutting, AI and Firestore costs: a broken Gemini meter, 91% of reads in one place, and crawl costs

> Five records of cutting AI (Claude, Gemini), Firestore and crawling costs in an indie app: doubting the meter first, converting to yen, and counting where the money actually went.

- URL: https://koshinstudio.com/en/notes/ai-cost-cutting/
- Original (Japanese): https://koshinstudio.com/notes/ai-cost-cutting/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/ai-cost-cutting/)

Development log of Toreca Dash / 5 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  For an app like mine, the monthly bill matters. Toreca Dash pays for AI calls, database reads and page fetches. These five records are about measuring again before cutting, including the times I was sure something would go down and it didn't.

  Each section first went up as its own record (from 2026-10). Numbers and sources are as they were in the work logs at the time. I gathered them into one article per theme on 7 November 2026.

## Migrating from the Claude API to the Gemini API (gemini-3.1-flash-lite): 16 call sites into one function

  Record from 2026-10-08.

The server side of my iOS app Torecadash uses AI for jobs like working out which product an article is about. On July 25, 2026, I moved all of it from Anthropic's Claude (Haiku 4.5) to Google's Gemini (gemini-3.1-flash-lite). Below is what I decided, how I put the calls together, and what I added afterward, written up from my handover notes.

  This site has a page for Torecadash (Works (https://koshinstudio.com/en/works/)). This is a development log. I do not write amounts of money.

### What triggered it

  My notes say I hit Anthropic's API usage limit and got a charge I hadn't planned for. Only Gemini has run since then. I took the Anthropic SDK and key out of the code and out of the secret store (Secret Manager), and a check on July 30 found 0 mentions of Anthropic left in the code.

### How I chose the model

  I went with gemini-3.1-flash-lite. My notes also say why I skipped the alternative.

- Gemini 2.5 Flash-Lite is cheaper, but it was scheduled to be shut down on October 16, 2026, so I passed (that's from my notes; when I looked at the official deprecation list on October 8, 2026, this model said “no shutdown date announced.” I haven't checked whether that entry changed later).

- gemini-3.1-flash-lite, the one I picked, shuts down on May 7, 2027. When I migrated on July 25, that was still about nine and a half months off.

  Pick on price alone and the model may shut down soon, and then you migrate all over again. So I added the shutdown date to what I look at when choosing.

### 16 call sites into one function

  AI was called from 16 places (deciding the sales format, matching products, finding listings and so on). I routed all of them through one function (createGeminiInteraction) at the top of functions/index.js, which calls client.interactions.create() from @google/genai.

  Callers still pass arguments shaped much like the old Anthropic ones (system_instruction, max_output_tokens in generation_config, input), and get text back (output_text). That way I only swapped the inside and barely had to touch the callers.

### Web search had no “call count cap” setting

  Four of those places have the AI search the web: finding listings, finding sellers, a Rakuten Books lookup and a list-price lookup. With Gemini that's tools: [{type: "google_search"}] (grounding with Google Search).

  This is where I got caught. Anthropic's web search had max_uses to cap the number of searches, but Gemini has nothing like it, so the model searches as many times as it wants. My notes put it this way: “the absence of this setting can itself be a cause of unexpected cost.”

  So on July 26, the day after the migration, I added a circuit breaker with a daily counter inside createGeminiInteraction (300 calls a day max). Past the limit it returns an error to the caller. The price review treats that error separately and doesn't mix it up with “could not find the list price” (more on that in another article (https://koshinstudio.com/notes/silent-failures/#s7), in Japanese).

### A switch to stop it

  I also added AI_CALLS_PAUSED, one switch that stops every AI call. My notes from July 25 include this: “I thought I had stopped the calls, but they had not actually stopped, and the automatic job running every 10 minutes kept producing errors.” Now, if the budget is about to run over, I set it to true first and everything stops immediately.

### A note when adding new processing

  Any function that calls AI (Cloud Functions) needs secrets: ["GEMINI_API_KEY"]. Leave it out and the deploy succeeds, then the function fails with a permission error.

### What I have not verified

  I wrote this from the AI section of my handover notes, and they don't include any before/after comparison of decision accuracy. So I'm not saying here whether Gemini does better or worse.

### What I learned

> Put all the calls in one place and you only need one place to stop them.

- Send every call through one function. The migration, the safety limit and the stop switch can all live there.

- Treat a missing setting as a risk. If the new service has no cap on calls, build the cap yourself.

- Make sure the stop switch actually stops things. Thinking you've stopped when you haven't is the most expensive mistake.

  This article is written from my hand-over notes (AI API information, July 25 and 26, 2026).

## “It should shrink” was wrong twice: cutting AI calls and what I measured afterward

  Record from 2026-10-07.

My iOS app Torecadash collects reservation, lottery and first-come sale information for trading cards (Pokémon, Yu-Gi-Oh!, One Piece) and sends notifications. It uses an AI (Gemini) to work out which product an article is about. While I was trying to cut calls to that AI, two things I'd written down as “it should shrink” turned out wrong. Here they are in order, with the numbers from my commits:

  This is a development log of the app.

### What I ask the AI

  The AI gets the article title (for example “30th CELEBRATION Premium Deck Set Espeon”) and a list of recent product candidates (the latest 60), and tells me which product it is. One call is about 3,083 tokens, and about 1,800 of those were the same fixed instructions every time.

### First: if the title is exactly a product name, no need to ask

  When a title exactly matches a known product name, there's no reason to ask the AI. I added this shortcut and checked it on real data: it matched 43% of X monitoring, with 0 disagreements (cases where the shortcut and the AI gave different answers). So I wrote down that it should cut about 45%.

  But 90 minutes after deploying, the shortcut had not fired once. When I recounted, I got this:

    Source | Could short-circuit | Already free before | Newly saved

    X monitoring | 813 | 768 | 45 (2%)

    Others | 419 | 188 | 231 (32%)

  There was already a free path ahead of this step that checks the official catalog, and most of the articles the shortcut could handle were settled there first. What it newly saves adds up to about 39 calls a day, about 4.5% of the total. So 4.5%, not 45%.

> How often a rule matches and how many calls it actually removes are two different numbers.
  When a free path runs first, you have to count only the difference. I wrote that in the lessons field of the commit. The logic was correct and safe, so I kept it, but it barely reduced AI calls.

### Second: ask in batches

  The next big idea was to put several articles in one call, so the fixed instructions get paid for only once. Articles in the same genre share “the latest 60,” so the combined candidate list hardly grows.

  I was careful about two things in the design.

- Don't add waiting time. When I measured, a short window of a few hundred milliseconds batched nothing (articles arrived in the same second only 12 times in 24 hours). Waiting a few minutes, on the other hand, would make X monitoring rounds 5 times slower. So the batch goes out the moment every article still being processed is waiting. The safety cap is 20 seconds.

- Don't lose accuracy. In a batch the candidate list is everyone's lists combined, so one article can see another's candidates. The AI answers with a real product ID, and I always check that the ID is in that article's own candidates. If it isn't, I reject it. If an article gets no answer, I ask again for just that one.

  To measure the effect, I rebuilt candidate lists from the real articles of the last two days and counted characters sent.

    Batch size | One by one | Batched | Reduction

    2 | 21,762 | 13,427 | −38%

    3 | 32,673 | 14,964 | −54%

    4 | 43,571 | 16,192 | −63%

    6 | 65,000 | 17,729 | −73%

### Third: deployed, and it never batched once

  Six hours after deploying there had been 47 product-matching calls and 0 batches. Even when 2 to 7 calls came in within the same minute, each went out on its own.

  The send condition was the problem. I was checking “number waiting ≥ number of unfinished jobs (pending),” but jobs that were already waiting also counted as pending. X monitoring runs 32 accounts at once, so if 31 had already finished, pending was 1. As soon as the last one started waiting, the condition was true and it went out by itself.

  I changed the check to “are there zero jobs that haven't started waiting yet,” meaning: send once finished jobs plus waiting jobs equal the total. I also cut the safety cap from 20 seconds to 6. When only one item arrives, a 20-second wait every time is longer than an entire X monitoring run (17.8 seconds measured) and would hold up the rounds.

  While I was checking this, I also looked at the shortcut from earlier. Over 6 hours it handled 28 of 47 calls (60%) without the AI, so it was working fine.

### What I learned

- Don't report how often a rule matches as the amount it saves. If a free path runs first, you only save the difference.

- Deployed doesn't mean it ran. I only caught “0 batches” because I recounted. If I'd planned ahead for a log line saying “batched,” I'd have seen it sooner.

- None of the three numbers (4.5%, −38 to 73%, 60%) are what I first estimated. I got all of them by measuring real data again after deploying.

  The numbers in this article come from my commit record (September 4 and 5, 2026). I do not write amounts of money.

## I re-measured a “nothing can be done” assumption and scraping cost dropped to one eighth

  Record from 2026-10-08.

My iOS app Torecadash regularly visits online shop sales pages to collect lottery and first-come sale information. Pages go through an outside service (Scrape.do), and each fetch setting costs a different number of credits. For one site I measured again something I'd written off as unavoidable, and it got 3 times faster on about one eighth of the credits. This comes from my commit record.

  This is a development log of the app. I do not write amounts of money, only numbers of credits.

### The reason for “it cannot be helped” was cost

  I'd assumed I couldn't fetch two sites, AEON Style Online and Amiami, any more often, because fetching them was expensive. That conclusion was based on an old unit price, so I measured again.

### Fetching the same page with three settings

  There are three levels: a plain fetch (1 credit), rendering in a browser before fetching (render, 5 credits), and rendering through a stronger route (super + render, 25 credits). I fetched AEON's list page with each one and compared what came back, two pages, three times each.

    Setting | Credits | Size (bytes) | Products | Prices

    Plain | 1 | 649,734 | 20 | 25

    render | 5 | 663,026 | 20 | 25

    super + render | 25 | 669,510 | 20 | 25

  All three gave back exactly the same products and prices, so the rendering was completely wasted. I'd been paying 25 credits for something 1 credit could do.

### The fix

- Try the cheap setting first. AEON now gets a plain fetch first. It only moves up to a stronger setting when it gets the “access is busy” page that shows up when a first-come sale opens.

- Interval from 15 minutes to 5 minutes. Every 5 minutes is 288 runs a day, so 576 credits for 2 pages. Before, it was about 4,600 credits a day (the figure in the commit). That's 3 times faster on about one eighth.

- I used the same measurement for Amiami. Dropping the rendering took each fetch from 5 credits to 1, which saves about 1,200 credits a day.

  I left Amiami's interval at 15 minutes, though. It had timed out twice that day and one run took 284 seconds. Fetching in general was getting crowded, so I didn't touch it. My measurement answered whether rendering was needed. It said nothing about whether a shorter interval was safe.

### What I learned

> Find out when the number behind “it cannot be helped” was measured.

- Measure old conclusions again. Prices, settings and the way sites are built all change. “Nothing can be done about AEON” wasn't true once I measured it.

- Strong settings tend to get added just in case. Comparing the results tells you if they're needed. Same result means the cheaper setting is enough.

- When you fix one thing, look at the other conditions too. The same measurement fixed Amiami's setting, but I left its interval alone because of a separate problem (timeouts).

  The numbers in this article come from my commit record (September 7, 2026). “4,600” is the figure written in the commit. It's a little off from 25 credits × 2 pages × 96 runs (every 15 minutes) = 4,800.

## Firestore cost in yen: 91% of reads came from one place, and my first cache did not work

  Record from 2026-10-17.

The back end of my iPhone app Toreca Dash (a Japanese trading-card lottery and restock alert app) runs on Firebase's Firestore database plus a set of scheduled jobs. Every day I was reporting the Gemini (AI) cost and the scraping service cost in yen. Firestore wasn't in the report at all.

  On the night of 4 September 2026 I put it in yen for the first time, and it was nearly as much as Gemini. Below is how I found that 91% of the reads came from one place, why my first cache didn't work, and how I fixed it properly.

  Numbers come from my work log of 4 September 2026. Prices are the real Tokyo-region prices.

### Once it was in yen, there was a cost nobody was watching

    Day | Reads | Writes | Cost per day

      28 Aug | 2.18 million | 120k | ¥226 (about ¥6,777 a month)

      1 Sep | 3.66 million | 134k | ¥368 (about ¥11,028 a month)

      3 Sep | 4.21 million | 162k | ¥427 (about ¥12,810 a month)

  The free tier is 50,000 reads a day, and I was reading 84 times that. It had grown 89% in a week and kept growing with every new article. About ¥13,000 a month was going out, and nobody noticed because it wasn't in the report.

### A meter found it in three minutes

  I added a meter that counts how much each job reads from each collection. The answer showed up right away.

  8,725 reads  X monitor | products   ← 91% of the 9,593 measured
  197 reads  X monitor | news_items
  For every post, the X monitor asks an AI which product it's about. To build the candidate list, it was reading every product in the genre again each time. The Pokémon genre has 693 products, so matching one post cost 693 reads. Searching the code for this would have taken me far longer. Count first, then search.

### The first cache barely helped

  The fix sounds easy: keep the list after reading it once. I started with a 60-second cache, and it barely helped.

  The X monitor handles up to 32 accounts at the same time (Promise.all). Here's what was going on:

- The first call finds nothing in the cache and starts reading.

- Before that read finishes, the other 31 calls also find nothing in the cache.

- They all read the same 693 products at once.

  I measured one full re-read every 23 seconds. A cache holds a finished result, so calls that show up while the read is still running find nothing there.

  The fix was to store the pending promise instead of the result. The first call saves its promise and the other 31 wait on that same promise. No matter how many calls arrive together, there's one read.

  // An illustration of the idea: cache the pending promise, not the result
cache.set(genre, { at: Date.now(), promise: loadProducts(genre) });
// callers always await cache.get(genre).promise
  I added three rules along with it:

- Drop the cache as soon as a product is created or deleted. If you don't, the list shows products that are gone, or the same product gets created twice.

- Another function was reading the same products with the same conditions. I put both on one cache so neither side misses an update.

- Each genre's cache lasts 10 minutes.

  Measured in a quiet period and scaled to a day, 5.07 million reads became 277,000.

### Another one: reading 3,085 documents every 5 minutes and using 146

  With the product cache in, the next thing at the top of the meter was a job that rechecks Rakuten Books stock every 5 minutes using this query:

  news_items where saleType in ["reservation", "guerrilla"]
  It pulled 3,085 documents and then filtered down to Rakuten Books in code. Only 146 mattered, so 95% was wasted. At 288 runs a day that's about 888,000 reads, roughly ¥2,400 a month.

- I cache the target list (just references and ISBNs) for 2 hours.

- The fields used for decisions still get read fresh every time, so nothing is written from stale values. That's only 146 documents, so it's cheap.

  Reads went from 888,000 to about 79,000 a day (−91%).

### What I learned

> If I don't see a cost in yen, I don't notice it.

- Fix the meter first. Costs nobody looks at can grow quietly.

- Count before searching. A single “job × collection” tally showed me where 91% went in three minutes.

- In concurrent code, cache the pending promise. If you only cache finished results, everyone who arrives at the same moment walks right past the cache.

- Filter before you read. Reading everything to keep 5% means paying for the 95% you throw away.

- Check the final numbers the next day. “5.07 million to 277,000” came from a quiet period.

## Before cutting Gemini cost, I doubted the meter: price, breakdown and cache were all wrong, and the cache threshold changed when I re-measured

  Record from 2026-10-17.

My iPhone app Toreca Dash uses Google's Gemini (AI) to classify posts and match products. It's pay as you go, so I've gone after the cost more than once. Two of those rounds are written up here.

- 4 September: before cutting anything I checked the measurements, and all three parts were broken.

- 16 October: I measured again when the cache kicks in, and the result didn't match what I'd concluded in September.

  Numbers come from my work logs of 4 September and 16 October 2026. The model is gemini-3.1-flash-lite.

### Three parts of the meter were broken

  I'd been asked to cut cost, but the first thing I did was check whether the numbers were even right. If the meter is broken you end up cutting the wrong things. I found three problems.

    Fault | What happened

      Wrong prices | The code had $0.10 input and $0.40 output per million tokens. The actual prices are $0.25 and $1.50, so cost was under-reported by about 2.6×.

      Labels collapsed | The per-purpose tally read a key that doesn't exist (params.system; the real one is system_instruction). 31 purposes ended up in one lump, so I couldn't tell which prompt was expensive.

      Cache not counted | 31% of input was cache hits billed at 1/10 the price, but everything was counted at full price, which made it about 40% too high.

  Also, the “second most expensive” item, “(outside jobs)” at ¥195 a day, wasn't a production problem at all. That was me running things by hand. Manual runs need to be left out when you judge production.

  With the meter fixed, it came to about ¥606 a day (¥18,168 a month), or about ¥13,200 a month after the cache discount. Almost all of it was input tokens, meaning the instructions and candidate lists I send again on every call.

### September: the cache starts above about 8,000 tokens

  Gemini gives a discount on long prompts it has seen before (implicit caching), starting from the second call, and the cached part costs 1/10. I sent the same instruction three times at different lengths.

    Prompt length (input tokens) | Cached tokens

      5,209 | 0

      8,490 | 4,079

      17,070 | 12,263

  My conclusion at the time was that it kicks in above about 8,000 tokens. You pay for input − 0.9 × cached effective tokens, so padding a prompt up to the threshold costs more: stretching 4,200 tokens to 8,500 leaves 4,814 effective tokens, which is more than you started with. The cache only helps prompts that are big to begin with.

### October: the threshold was about 4,000 tokens

  I measured again with the production key, this time going through the interactions API, and got a different answer.

    Prompt length (input tokens) | Cached tokens

      1,770 | 0

      4,093 | 2,031 (from the 2nd call)

      7,017 | 4,076

  This time it worked from about 4,000 tokens, in chunks of about 2,038 tokens. September said 8,000 and October said 4,000, and I haven't found out why. Maybe I measured differently, maybe the service changed; I don't know which. What I can say is that the cache threshold isn't a fixed number, so measure it again.

  My production prompts ran 1,000 to 2,500 tokens. The fixed part never got near the threshold, and hits were 0 all day. Since input is nearly the whole bill (output is about 1%), getting the cache to work looked like a big win.

### Padding the prompt shifted 9% of the answers

  I tried padding the prompt to about 2,300 tokens with “notes that do not affect the judgement,” then compared old and new answers on 90 real cases.

- 8 answers (9%) changed, moving between “other”, “lottery” and “first-come sale”.

- Even at about 2,600 tokens it still didn't hit the cache.

  So it hurt accuracy and didn't even get cache hits. I pulled it before it ever shipped. Text that supposedly “does not matter” still moves an AI's answers, so I don't add any without testing first.

### What is left

  On real data, product matching is the biggest single item: 7,151 input tokens on average, 297 calls a day, about ¥83. Narrower candidate lists, batching, and skipping the AI when the title equals the product name are all in place already. Cutting further would mean fewer candidates, which means worse accuracy, so I stopped there.

  If I do cut more, I'll shorten prompts and check agreement on real data each time. I won't pad prompts to chase the cache again.

### What I learned

> Check the meter before you trust what it says about cost.

- Don't write prices from memory. Look at the official price page. The 2.6× under-report came from a copied price.

- Print one real breakdown and actually read it. Even with 31 purposes collapsed into one, the total still came out right, so the total alone told me nothing.

- Make sure your own manual runs aren't mixed into production numbers.

- Measure the conditions again. The 8,000 I got in September was 4,000 in October.

- Test “harmless” changes on real data. 90 cases were enough to show a 9% shift.

## Key points of each

- Migrating from the Claude API to the Gemini API (gemini-3.1-flash-lite): How I moved an iOS app backend from Claude Haiku 4.5 to Gemini 3.1 Flash-Lite. I picked the model by its shutdown date, put every call behind one wrapper, and added a search cap and a kill switch.

- “It should shrink” was wrong twice: Cutting AI calls in a trading-card app. A cut I predicted at 45% came out at 4.5%, and batching ran zero times after deploy. What recounting showed, with numbers.

- I re-measured a “nothing can be done” assumption and scraping cost dropped to one eighth: I thought two sites couldn't be fetched more often because it cost too much. Comparing three Scrape.do settings showed the rendering was wasted, and fetching got 3x faster on 1/8 the credits.

- Firestore cost in yen: Once I put it in yen, Firestore came to about ¥13,000 a month, close to Gemini. 91% of reads were one product list being read again for every post. A 60-second cache didn't help because 32 jobs ran at once; caching the pending promise did.

- Before cutting Gemini cost, I doubted the meter: The cost meter was wrong in three places (prices under-reported 2.6×, 31 purposes merged, cache not counted). The cache threshold measured about 8,000 tokens in September and about 4,000 in October, and padding the prompt changed 9% of answers.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/ai-cost-cutting/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
