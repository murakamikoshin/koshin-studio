# Nine things that happened running scheduled jobs and a server: timeouts, time budgets, re-runs on deploy and a VPS migration

> Nine records from the jobs that run hourly and daily, and the server under them: moving from Cloud Functions to a VPS, a timeout fixed three times, checks that never ran, re-runs on every deploy, and secrets in logs.

- URL: https://koshinstudio.com/en/notes/scheduled-jobs/
- Original (Japanese): https://koshinstudio.com/notes/scheduled-jobs/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/scheduled-jobs/)

Development log of Toreca Dash / 9 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  Behind Toreca Dash, hundreds of jobs run every hour and every day. Bugs pile up there without anyone noticing, like jobs that quietly stopped or jobs running far more often than they should. Below are nine problems I ran into with scheduled jobs and server operations, and how I fixed them, in the order they happened.

  Each section was first published as a separate record (from 2026-10). Numbers and sources come from the work logs at the time. I combined them into one article per theme on 7 November 2026.

## Moving from Cloud Functions to a ¥4,300 server: ¥3,700 a day, Yahoo! failing in the EEA, and five traps

  Record from 2026-10-17.

The back end of my iPhone app Toreca Dash started out on Google Cloud Functions, which bills each function for the time it runs. The free trial ended on 16 August 2026, and from 17 August it was costing about ¥3,700 a day (about ¥106,000 a month).

  I moved that code, almost unchanged, to a server (VPS) that costs about ¥4,300 a month. This section covers what I decided, what I had to correct later and the traps I fell into.

  Numbers come from my work log of 20 August 2026. Server addresses and connection details are left out.

### Why move: I was paying for waiting time

  About 97% of the Cloud Functions bill was CPU time (vCPU seconds), yet nearly all of my functions spend their time waiting for scraping targets and AI replies. I was paying full price for all that waiting.

  On a server with a flat monthly price, that waste goes away.

  I looked at Cloudflare Workers too, but the Firestore admin SDK doesn't run there, and I'd have had to rewrite hundreds of call sites for another API. On a VPS the existing code just runs.

### What I picked, and what I got wrong the first time

    Item | Details

      Provider | Hetzner Cloud

      Spec | 2 vCPU, 4 GB memory, 80 GB SSD

      Location | Singapore

      Price | €26.99 a month (about ¥4,300)

  My first build was in Helsinki (€5.99 a month). Then I rebuilt it.

  Yahoo! Shopping’s API blocks access from the EEA and the UK. From Helsinki, instead of an API response I got a notice page titled “For customers in the European Economic Area and the UK” with HTTP 403. All 15 genres failed. This is a legal geo-block rather than bot detection, so retrying never helps. From Singapore it returns HTTP 200 as usual.

  I deleted the Helsinki server, which had cost me €0.02 (about ¥3).

  Hetzner gives a €7 a month discount only in three European locations, and its cheapest line (CX) is only sold in Europe. So the cheap locations are all in the EEA, where Yahoo! doesn't work. Note to self: don't move back to Europe to save money.

  Singapore is also closer to Japanese sites, which helped. The Pokémon card new-arrival check went from 52.7 seconds to 15.8 seconds (3.3× faster).

### Running the code unchanged by intercepting require

  I wrote a runner (runner.js). The original code (index.js) stays exactly as it was.

  Rather than copy 132 schedules by hand, I intercept require and swap in my own firebase-functions, where the calls that register schedules just add an entry to a list. Loading the original code then collects every definition automatically. Here's what it collected:

  132 scheduled jobs / 256 HTTP endpoints / 9 Firestore triggers
  Skipping the hand copy paid off. One schedule is written as the template string `every ${X_CHECK_INTERVAL_MINUTES} minutes`, which I would have copied wrong by eye. I compared all 132 with a script and they all matched.

  The 9 Firestore triggers (functions that fire when data changes) can't fire on the VPS, so I left them on Cloud Functions, where they cost almost nothing since they only run on events. The 256 HTTP endpoints also stayed there, because the app and the admin page call them.

### Five traps during the move

  1. There were 15 secrets, not 5
  My earlier notes said “5 secrets”, but when I counted every environment variable in the code I got 15. The missing 10 included Rakuten, Google Maps, Yahoo!, X authentication, the billing integration, a membership-site session and a debug secret.

  A missing secret doesn't throw an error. It just quietly returns 0 results. Pull the variable names out of the code with a script and count them.

  2. A secret value contained newlines
  The membership-site session secret has one line per site, so the value itself contains newlines. If you paste it straight into an env file, everything from line two on gets read as separate variables and 3 of 4 sites quietly die. I made the env-file reader handle escaped newlines (\n).

  3. A write-blocked rehearsal looped forever
  Rakuten’s and Yahoo!’s APIs need a gap between calls (rate limiting). The code writes the last call time to Firestore and waits until it advances. In a rehearsal where every write was swallowed, that time never moved and the loop never ended. (Cloud Functions was also updating it every 1.5 seconds, so the code kept seeing “someone else updated it, wait again” forever. I only found out because a Rakuten Ichiba job hadn't returned after more than 15 minutes.) For the rehearsal I let that one rate-limit record through.

  4. “Writes on, notifications off” silently deletes notifications
  The job that sends notifications in batches deletes the pending list once it considers them sent. If I stubbed out the sending but allowed writes, it would delete without sending and the notifications would be lost. So during rehearsal I didn't register seven notification-related schedules on the VPS at all. They come off the skip list only when notifications are turned on.

  5. A new exit IP quietly stops one scraper
  One supermarket site was fetched with a plain request and had no fallback. From Japan it returned 200, and from Singapore 403. I compared all 75 hosts from both places: 6 were visible from Japan but not from Singapore, and 5 of those already used the scraping service or had a fallback, so they were fine. Only one actually broke. A 403 from Singapore doesn't prove something is broken, so check whether it goes through the scraping service first.

### Moving in stages so notifications don't go out twice

- Stage 1: read only (no writes, no notifications) and compare fetch counts with Cloud Functions.

- Stage 2: write, but leave notifications to Cloud Functions.

- Stage 3: delete only the 132 scheduled functions from Cloud Functions.

- Stage 4: turn notifications on in the VPS.

  At every stage exactly one side sends notifications. If both did, users would get everything twice.

### What I learned

> Paying by run time is a bad deal for code that mostly waits.

- Look at the billing unit. If waiting is billed, scraping and AI calls get expensive.

- Hosting has legal limits. The cheapest location might be one you can't use.

- Look for a way to move without rewriting. Intercepting require and checking with a script kept copy mistakes out.

- Count settings with a script. It was 15, not 5.

- Move in stages so notifications aren't duplicated.

## A secret token was in the logs in plain text: scrub at the one exit that cannot be forgotten

  Record from 2026-10-17.

On 24 August 2026, while going through the server logs for Toreca Dash, I found an external service’s secret (an API token) was written in plain text.

  I had this on my to-do list marked “no deadline, optional”. Once I looked at the real logs, it really had leaked. Here's the cause and the fix, which was to scrub in one place that can't be skipped.

  Written from my work log of 24 August 2026. No real value is included.

### A real token was in the log

  The server log had lines like this (with the real token in it):

  WARN [recheck] fetch via the scraping service failed [https://…]:
request to https://api.scrape.do/?token=<the real token>&url=… failed, reason: read ETIMEDOUT
  The cause was that the error message of the HTTP library (node-fetch) includes the request URL as is, and the token= in that URL is the secret.

### I had already “fixed” this once

  On 19 August the same thing had happened with the Rakuten API credentials, and I wrote a function to scrub secrets from log strings (redactSecretsForLog). The problem is that it only works where it is called explicitly. Over 50 places call the scraping service, and I had missed some.

### The fix: scrub where every log passes through

  To avoid fixing this a third time, I did two things:

- Scrub at the log exit (fmt()). Every server log passes through it, so it cannot be forgotten. It scrubs URL query values like token, api_key, secret, applicationId, accessKey, affiliateId and setCookies, and also the raw form of the X-monitoring login cookies.

- Rebuild the error in the function that calls the scraping service. It creates a new error with the scrubbed text before handing it back to the caller. The event-driven side (Cloud Functions triggers) uses the same function, so those logs are covered too.

  I tested it on four real log strings, and also made sure ordinary log lines do not change. An unrelated = like deadline=2026-08-30 shouldn't get scrubbed.

### What about the logs that were already written?

  Even after the fix, logs that were already written still contain the real token. Only someone with admin rights on the server can read them, so it wasn't urgent, but the safe move is to reissue the token in the service’s dashboard and update the server’s settings. When I wrote this, I still hadn't decided whether to do that.

### What I learned

> If there are 50 places you could forget, do it once in the one place you can't.

- A countermeasure you must call explicitly leaks when forgotten. Miss one of 50 and the secret gets out.

- Scrub at the single exit. Put it where every log passes.

- Check you are not scrubbing too much. Test that normal logs come out the same.

- Things already written do not vanish. Decide whether to reissue the secret.

- Do not trust a third-party library’s error messages. They may contain the full URL.

## I fixed a timeout three times and it did not stop: the culprit was a second process under the same lock

  Record from 2026-10-17.

The Toreca Dash job that rechecks Rakuten Books stock timed out 17 times a day, meaning the run didn't finish within its 480-second limit.

  I fixed it three times, and it did not stop. Each time the real culprit was somewhere I hadn't looked. This is how I tracked it down.

  Written from my work log of 25 August 2026.

### First fix: fetches had no timeout

  First I noticed the fetches had no time limit, so if an external site never replied, the process would wait forever. I added a limit, but the 17 timeouts a day did not stop.

### Second fix: screening items that became buyable

  Next I suspected the resale-price screening for items that had just become purchasable. It calls an external API, so there was still a path that could hang. And when screening skips an item, the notification count just stays at 0, so nothing in the symptoms points to it.

  I moved everything done for one item into a single function (processOne()) and wrapped it in a Promise.race (whichever finishes first wins) with the remaining time as the limit. After deploying there were 0 timeouts in 7 minutes, and the log said “checked: 12 (rest next time because time ran out)”, which is a normal finish.

  What I took from this: putting a limit only on “the spot that looks stuck” is not enough. The time budget is only checked at the top of the loop, so any unbounded wait left inside one item lets the job run all the way to the hard limit. The limit belongs on the whole processing of one item.

  Even so, the timeouts had not stopped.

### Third fix: the culprit was a second process under the same lock

  The three fixes didn't work because none of the places I limited was the real one.

  The culprit was a second process (runRevalidateRakutenBooksAvailability) running under the same “prevent double runs” lock.

- It re-fetches every Rakuten Books reservation and first-come article and calls the API one by one.

- Rakuten’s API has a 1.5-second interval limit.

- It had no time limit at all.

  No matter how many limits I put on the first process (the stock check), the second one kept running to 480 seconds. The log showed the first process’s completion message, so it looked like “it finishes normally yet times out”.

  I gave the second process a remaining-time limit too. It runs every minute anyway, so cutting it short costs nothing. 15 minutes after deploying there were 0 timeouts.

### Also: a site that failed every time

  I found another bug along the way. A game company’s shop site returned an infinite redirect loop (maximum redirect reached) on a plain fetch and logged an error on every recheck, a dozen or so a day. The scraping service’s “escalation memory” already knew this site needed a stronger setting.

  So now hosts remembered in the escalation memory go straight through the scraping service without trying a plain fetch. I didn't write a list of host names. The memory fills in on its own from real failures, so new sites need no extra work.

### What I learned

> When you're chasing a timeout, start by listing everything the function calls.

- One scheduled function can contain two or more processes. I looked only at the first one, three times.

- Put the limit on the whole processing of one item. Limiting one suspicious spot isn't enough.

- “Finishes normally yet times out” means suspect another process. The completion message you see might belong to the first one.

- Log the time of each segment. Next time the slow part will be obvious right away.

- Prefer memory built from real failures to hand-written lists. It covers new sites without extra work.

## “Automate everything that can be”: counting showed 66 repair jobs had never run on a schedule, and I added only six

  Record from 2026-10-17.

The instruction for Toreca Dash was “automate everything that can be automated”.

  On 28 August 2026 I started by counting, and found 66 repair processes that had never once been called from a schedule. Below is how I counted, and why I didn't schedule all 66.

  Numbers come from my work log of 28 August 2026.

### 66 only ran if someone hit the URL by hand

  I matched 319 HTTP endpoints against 184 scheduled jobs by function calls, not by name, since a scheduled job can call something under a different name.

  It turned out 66 only ran if someone hit the URL by hand. Articles these could fix stayed broken until I remembered to run them.

### I didn't schedule all 66

  The 66 split into three groups:

- Needed continuously (whenever new data comes in) → schedule.

- One-off migrations (backfill*, reclassify* and so on) → do not schedule. Running them every day wastes work and just adds chances for accidents.

- Destructive or needing human judgement (deleting orphaned products, manual re-linking) → do not schedule.

  A new scheduled job runs once as soon as it's deployed, so before adding any, I rehearsed all of them with a dry run (no writes) to see what they would hit.

### The six I added

    Job | Dry-run result

      Fix empty deadlines on X articles | 32 targets, 0 updated

      Fix aggregator-derived store names | 5 (an account’s promotional text had become the seller)

      Fix shipping fees counted in the price | 0

      Fix links to generic products | 0

      Fix titles of split articles | newly built

      Fix aggregator-derived deadlines | newly built

  I staggered their start times, since running them together means fighting over concurrency slots and a longer queue. Scheduled jobs went from 184 to 190.

  The other candidates (deadline repair, broken product-image repair, Rakuten affiliate-link repair) take over 2 minutes, and their dry runs didn't finish in time, so I held off. I do not add one without checking it.

### The product catalogue was already automated

  The next question was whether the product catalogue could be automated too, and it already was. All 15 genres imported from the official catalogue, last updated an hour before. Articles get linked to products automatically, and 1,406 of the 1,415 I checked were linked. The rest were new sets the official site didn't list yet, and they get picked up once it does.

### A queue that kept growing

  While counting I also noticed the queue length was growing 81, 86, 91 within 45 seconds.

  The function that adds jobs (enqueue) only checked whether a job was running and did not check jobs already waiting in the queue. While the concurrency limit was maxed out, every-minute jobs kept coming due, so the same job piled up many times.

  I made it track the names of waiting jobs and not add them twice. After that the queue stayed at 0.

### What I learned

> Automating doesn't mean scheduling everything. I count first, sort, check with a dry run, and only then add.

- Count first. 66 had never been called. Match by calls rather than names.

- Sort. Only schedule what's needed continuously. Leave out one-off migrations and destructive jobs.

- Check with a dry run before adding. A new scheduled job runs as soon as it's added.

- Spread the times. Jobs that start together make the queue longer.

- Before queueing, check “is it waiting” too. If you only check “running”, jobs pile up.

## “The server went down and I cannot recover it” was wrong: only inbound SSH had been blocked

  Record from 2026-10-17.

The Toreca Dash server became unreachable from 3:10 a.m. on 28 August 2026, and I wrote in my notes: “the server went down; I cannot recover it from here”.

  That was wrong, though I only found out when it came back at 10:15. Here's why I got it wrong and what came out of the work I did in the meantime.

  Written from my work log of 28 August 2026.

### What I saw and what I concluded

- Ports 22 (SSH), 80 and 443 of the server were all closed.

- A traceroute got to a carrier backbone in Singapore and stopped just past it.

- The hosting provider’s (Hetzner) status page showed no incident for that region.

  So I decided “the server has stopped, and I cannot recover it from here (it needs a restart in the provider’s console)”.

### What actually happened: the server never stopped

  Once I could reach it at 10:15, I checked:

    What I checked | Result

      Server processes | had been running all along (uptime 7 days 10 hours)

      Jobs completed | 4,100

      192 scheduled jobs | kept running normally

      What was blocked | only inbound SSH

  The server was fine. Only connections from outside (SSH) were blocked. Everything behind the app kept working.

### A second mistake: I caused the “pile of repairs” myself

  In the meantime I noticed “41 hourly repairs have piled up” and blamed that on the server as well.

  Actually I had caused it. I called an endpoint that does not accept a dry run (a no-write rehearsal), thinking it was a check, and what I thought was a check ran production work 41 times.

### Plan B: deploy just what I needed somewhere else

  Since I couldn't get into the server, I deployed just the checks and repairs I needed to Cloud Functions, individually (firebase deploy --only functions:name), without touching any scheduled jobs. Those HTTP endpoints are still there after the server came back, and I can keep using them for checks.

  I also wrote down what to do once it was back: deploy that day’s changes to the server first. I'd added 8 scheduled jobs that day, so they would run as catch-ups right after the deploy. I had already run each one by hand, dry run and then for real, so that was safe.

### What I learned

> Not being able to connect doesn't mean it stopped.

- Don't decide from one signal. Ports can be closed while the process keeps running.

- Look at other signals. Check whether notifications are arriving, whether data is updating and what the app shows. Some of that is visible from outside.

- Before writing “cannot recover”, write how much you actually know. All I really knew was that SSH didn't connect.

- Do not run production while “checking”. An endpoint without a dry run can't be rehearsed.

- Keep a backup route for when you can't get in. Being able to deploy single functions elsewhere saved me.

## Checks that logged “deferred to next run” had never run: three time budgets counted from the same start

  Record from 2026-10-17.

Toreca Dash has a process that checks and fixes each article’s “sale type”, and part of it ran “25 checks in rotation”.

  On 11 September 2026 I added timing for each stage and found that those 25 checks had never run once. The log kept saying “deferred 18 items to the next run for the time budget”, and that 18 was all of them, every time.

  Numbers come from my work log of 11 September 2026.

### Three budgets were counted from the same start time

  The process had three stages, and each had its own time budget.

    Stage | Budget | Measured

      ① Main loop | 420 s | uses all 425 s

      ② Always-run slot | 780 s (total) | only 360 s really usable; ends at 861 s

      ③ Rotating 25 checks | 700 s (total) | ② overruns 700 s, so 0 checks every time

  All three budgets were counted from the same start time: ① 420 seconds, ② 780 in total, ③ 700 in total. On paper every stage has room. But once ① had used 425, ② only had 360 of its 780 left, and by the time ② ended (861 seconds), ③’s 700 had long run out. ③ was “out of budget” before it even started, every single run, so it did 0 checks.

  So “deferred 18 items to the next run” meant sending everything to the next run each time, and that next run never came.

### The fix: split the job’s time limit instead of guessing

  I stopped bumping the numbers up by feel and now allocate from the job’s own time limit. The limit lives in one place (REPAIR_SALE_TYPES_TIMEOUT_SEC), and each stage’s deadline is a fixed ratio of it.

    Stage | Deadline (share of the limit)

      ① Main | 23%

      ② Always-run slot | 67%

      ③ Rotation | 93%

  The limit is now 1,800 seconds. Each deadline is a share of the whole instead of whatever the previous stage left over, so later stages keep their budget even if an earlier one uses all of its own.

### Timing each step, since I couldn't see which was slow

  Part of the problem was that I had widened the limit without knowing which of the 12 was heavy. Now I log how many seconds each step takes. Here they are, slowest first:

    Step | Time

      Attach replacement articles to hidden, already-notified ones | 119 s

      Find the application link from the QR in the announcement image | 102 s

      Fix the unit of the reference price | 48 s

      Copy the reference price | 46 s

      Fix articles with neither a link nor an application method | 41 s

### What I learned

> Deferring to the next run only works if that run is sure to happen.

- Counting budgets from the same start starves the later stages. If an earlier stage uses it up, the later one gets 0.

- Count the “deferred” log lines. If everything gets deferred every time, it has never run.

- Allocate from the job’s total limit, not by feel.

- Measure each stage first. Raising limits without knowing what's slow won't help.

## Before widening concurrency slots: widening a 2-core server from 8 to 14, and the earlier conclusion that was half wrong

  Record from 2026-10-17.

The Toreca Dash back end runs over 200 scheduled jobs on one small server (2 cores, 3.8 GB of memory). There's a cap on how many can run at once, which I call the concurrency slots.

  On 7 September 2026 I shortened some intervals to speed up first-come monitoring, and the monitor I most wanted fast was slowed by waiting for a slot. I raised the slots from 8 to 11 and then 14. Here's how I decided, and what to check before doing the same.

  Numbers come from my work log of 7 September 2026.

### 8 slots weren't enough

  After I shortened several intervals for first-come monitoring, the one-minute “instant sell-out monitor” started getting skipped because all 8 slots were full.

     | 8 slots (after shortening) | 11 slots

      Queue length | 17–29 | 0

      Running at once | pinned at 8 | 6 / 11 (room)

      Monitor skips | 6 per 10 min | 1 per 10 min

      Load average | 1.62 | 1.24

      Memory | 1,161 MB | 667 MB

  With 11 slots the queue dropped to 0, and load and memory went down. Most jobs just wait on network replies and barely touch the CPU. The cap was the slots, not the CPU.

  The slot count lives only in a settings file on the server (runner.env) and never enters git, since the deploy script doesn't send it. You can't see this change in the repository, so I wrote it down and kept a backup of the old value.

### “Only 2 cores, so no more” was half wrong

  Later I added a lane for popular sets and a fastest lane. Concurrency sat at 11, the queue grew to 15, and the monitor got skipped twice (effective interval 1.0 to 1.4 minutes).

- 2 cores, load 1.66, 83% of them.

- Long Rakuten jobs hold a slot while sleeping on the API’s 1.5-second wait: stock recheck 240 s, marketplace 181 s, new listings 110 s, stock 104 s.

- They use no CPU but still take up slots, which makes them the hardest culprit to spot.

  At the time I decided “with 2 cores, widening the slots would just slow everything” and cut back the Rakuten popular lanes.

     | After adding | After reducing

      Concurrency | pinned at 11 | 9–11

      Queue | up to 15 | 0–1

      Monitor skips | 2 per 10 min | 0

      Monitor effective interval | 1.4 min | 1.0 min

      Load | 1.66 | 1.25

  That turned out to be half wrong. The Rakuten jobs holding slots are asleep on the API wait and use no CPU, so more slots just lets more of them sleep at once without adding CPU contention. I measured again with 11 and 14:

     | 11 slots | 14 slots

      Monitor skips | 1 per 5 min | 0 per 6.7 min

      Effective interval | 1.3 min | 1.0 min

      Load | 1.25 | 1.25 (unchanged)

### What decides it: CPU-bound or waiting?

- If waiting jobs hold the slots, widen them, then check that load (uptime) doesn't go up.

- If CPU-bound jobs hold them, widening will slow everything down.

  I look at two things. One is the queue length (queued in the health check). If it never drops below 1, there's no spare capacity. The other is the average run time per job, sorted longest first. If long Rakuten-API jobs are at the top, they're the ones sleeping in slots.

  That day I made the same mistake four times: Amazon every 5 minutes, an Amazon-like store every 5 minutes, batched Rakuten popular lanes, and Rakuten popular lanes every 10 minutes. Every time I was trying to speed something up, and instead it ate slots and slowed down the monitor I cared about.

### What I learned

> Don't just count slots. Look at what's sitting in them.

- A job whose run time ≥ its interval occupies a slot. The more often it runs, the longer everything else waits.

- Measure what the limit really is. Check load and memory to see if it's CPU or slots.

- A previous conclusion can be half wrong. “Only 2 cores” didn't matter for jobs that just wait.

- Record settings that are not in git. You won't find a server-only value by reading the repository.

- Speeding one thing up slows something else down. Decide first what you want to protect.

## Four things from a full sweep of 61 audits: 51 jobs clumped at 4 a.m., a lock that expired in 55 seconds, and a price-filling idea I decided not to add

  Record from 2026-10-17.

Toreca Dash has 61 audits that look for anomalies. In the early hours of 8 September 2026 I ran all of them and checked every item that was not 0 against real data, one by one.

  Four things came out of it. I fixed three, and for the fourth I measured, and deliberately did not add it.

  Numbers come from my work log of the evening of 7 to the morning of 8 September 2026.

### 1. 51 once-a-day jobs were clumped at 4 and 5 a.m.

  At 04:53 things looked like this:

- All 14 concurrency slots were full, with 8 waiting.

- 6 jobs timed out at the 540-second limit.

- The “instant sell-out monitor” and the “Amazon fastest lane”, the two I most wanted to protect, were each skipped 9 times an hour.

  The jobs were bunched up in time. Of the once-a-day jobs, 27 ran at 4 o’clock and 24 at 5, while 1 o’clock and 10 through 21 had 0.

  Editing the times one by one wouldn't help with jobs I add later, so I changed the mechanism that spreads start times. It used to spread them over a flat 270 seconds. Jobs with an interval of 6 hours or more now spread over up to 1,800 seconds (30 minutes). 27 jobs over 30 minutes comes to about one every 67 seconds, so 3 to 5 run at the same time.

  I capped it at 30 minutes so jobs don't spill into the next hour and break orderings like “check at 2, fill at 3”.

### 2. A patrol meant to be “every minute” took 181 to 480 seconds per run

  The Rakuten Ichiba patrol was supposed to run every minute, but one run actually took 181 to 480 seconds. That caused three problems:

- It held a concurrency slot almost all the time.

- It hit the 480-second limit (4 times in 2 hours), and those results were thrown away.

- It hogged the Rakuten API allowance (one call per 1.5 seconds, shared by every job) the whole time, which cut into what the instant sell-out monitor could use.

  Its real interval was 3.5 to 6 minutes. On top of that, after a timeout it restarts from the same first genre every time, so the later genres never got a turn.

  I switched it to the five-genres-at-a-time rotation that already worked for Rakuten Books.

     | Before | After

      One run | 181–480 s | 50–83 s

      Timeouts | 4 per 2 hours | 0

      Interval per genre | 3.5–6 min | 3 min

  I found one more problem. The lock that stops a new run while the previous one is still going expired after only 55 seconds. With a 480-second limit and real runs of 181–480 s, anything that got past the runner’s skip (a manual run, or a catch-up right after a restart) could run twice at once, which doubles Rakuten API use and hurts first-come monitoring. I set both to 480,000 ms. A lock’s expiry should be at least the job’s timeout.

### 3. Stop counting anomalies you can't fix

  Counting things nobody can fix buries the real anomalies. I went back over three of them.

- “Lottery with no deadline: 77” became 0. I scanned the text of all 89 real cases. Only 5 had anything like a date, and none of those were application deadlines (“lottery results 9/5”, “pick up by 9/13”). The store simply did not write one, and there's nothing I can do about that. Now an item only counts as an anomaly if its text has both deadline wording and a date.

- “3 stopped scrapers” became 0. What it counted were state records with no run time, not actual jobs. The main code already skipped them, and only the audit didn't.

- One store’s “0 items for 173 hours” was normal. Fetching its three categories worked (16 and 6 items), and everything was “point-exchange only” (0 yen). There just wasn't a lottery or pre-order on at the time.

  Still, “0 items” has two meanings: (a) no product matches (normal), or (b) the page layout changed and nothing can be read (broken). If you can't tell which, real breakage gets buried (the previous day’s Pokémon Center (https://koshinstudio.com/en/notes/silent-failures/#s4) was exactly this). So the completion message now includes the number scanned.

### 4. Something I measured and chose not to add

  397 products had no known official price, which blocks first-come notifications. When I measured the job that fills them in, it had zero results.

  Official price unset: 397
Has a price at a regular store: 51
Two or more stores agree: 0
  Its “two or more stores agree” condition had basically never been met. Accepting one store would fill 51. All of those were products with no catalogue price (imported Magic cards and the like).

  I still did not add it. Ordinary stores give discounts, and if a discounted price gets saved as the official one, the price check’s ceiling (official price × 1.08 plus margin) ends up lower than the real price. Then legitimate listings get removed as resale. At 10% off, the real price is 1.11× and goes over the ceiling. Nobody complains about listings that quietly disappear, so I wouldn't notice.

  I wrote down what to do first if I ever add it:

- Compare the 51 prices by eye against official sites and the manufacturer’s suggested price, to see whether they're discounted (no guessing a factor).

- Flag prices that come from a single store and add margin to the ceiling only for those.

- Once it's in, count hidden articles before and after.

### What I learned

> You don't see bunching until you count it. Write down the decisions not to add things, too.

- Count how jobs bunch up in time. 27 at 4 o’clock, 0 from 10 to 21.

- Jobs hold things you can't see. A lock’s expiry should be at least the timeout.

- Do not count anomalies you cannot fix. When a number looks off, question how it's counted.

- Tell apart the two meanings of “0 items”. Show the number scanned.

- If you decide not to add something, keep the reason and the conditions. Even if the numbers show a gain, I won't add something that risks deleting too much.

## Every deploy re-ran the daily jobs: 477 runs in 48 hours, 46.6% of that day’s Gemini cost

  Record from 2026-10-17.

One of the scheduled jobs behind Toreca Dash was supposed to run once a day. When I counted a day’s logs, it had run 43 times.

  The bug behind it: every deploy (replacing the code and restarting) re-ran the daily jobs from scratch.

  Numbers come from my work log of 1 September 2026.

### 477 catch-up runs in 48 hours

  Jobs are triggered by cron, and a restart loses any run that was due at that moment. So on startup I look for jobs whose last run is too old and catch them up. The rule was “last run older than 1.05 × the interval”.

  Over 48 hours there were 477 catch-up runs. A daily job that repairs product links ran 43 times in one day and made up 46.6% of that day’s Gemini cost, 1,295 calls. It kept having the AI price the same articles and got nothing new out of it.

### The cause: the “it finished” record never got written

  A job that goes over its time limit (540 seconds) gets recorded as “timed out”. JavaScript can't actually stop a running job, though, so the job keeps running to the end after “timed out” is recorded.

  The last run time was only written on success. If the job timed out, no run time got saved even when the work itself finished. So on every restart the logic went:

- This job has no (or an old) last-run record.

- It is older than 1.05 × the interval, so it was missed.

- Run it now.

  So a daily job re-ran on every restart, and a few deploys a day added up to 43 runs.

### The fix: a recorded timeout doesn't mean it didn't run

  Even when a timeout was recorded, if the body finished, I now record the run as having happened. The run is left unrecorded only when it actually failed.

  I had to ship this together with the lower time limit. Lowering the limit by itself doesn't stop catch-ups if the run time never gets recorded.

### The opposite problem: catching up too much or too little

  The catch-up logic also failed the other way. On 31 August a deploy of mine landed right at 08:00, and since cron only fires at that exact moment, the 08:00 digest notification was never sent.

  The digest goes out five times a day (6, 8, 12, 18, 21 h), 4.8 hours apart on average. That's under the 6-hour minimum for catch-up, so the logic just waited for the next one. Users who had picked that time lost a whole day’s digest.

  Now, only for jobs that deliver something to users, startup checks whether anything in the last 55 minutes of schedule was missed and runs it once. For the first 10 minutes after the scheduled time it holds off, since the job may simply not have run yet.

  Do not extend this to all jobs. On real data, 33 jobs looked missed on every restart, and most of them had simply been interrupted by the restart. Catching all of them up would burn scraping and API quota. Before adding a job to this list I ask: if it misses a run, does something a user was owed disappear?

### What I learned

> A missing record doesn't always mean the job didn't run.

- Write the run record after every outcome. If you only write it on success, timed-out runs look like they never happened.

- Catch-up fails both ways. Catch up on deliveries and let everything else wait for its next run.

- Count what runs at each deploy. I had no idea about the 477 in 48 hours until I counted.

- Repeating the same work burns money. 46.6% of that day’s cost went to calls that produced nothing.

## Key points of each

- Moving from Cloud Functions to a ¥4,300 server: After the free trial, Cloud Functions cost about ¥3,700 a day because I was paying for waiting time. I moved the code, almost unchanged, to a Singapore VPS (about ¥4,300 a month). Helsinki didn't work because Yahoo! blocks the EEA, and there turned out to be 15 secrets, not 5.

- A secret token was in the logs in plain text: An HTTP library put the request URL in its error message, so a scraping-service token ended up in the logs. My earlier scrubbing function only worked where it was called, and there are over 50 callers. I moved the scrubbing to the one exit every log passes through.

- I fixed a timeout three times and it did not stop: A Rakuten Books stock check timed out 17 times a day. Limiting fetches didn't help, and neither did limiting each item. On the third try I found another process under the same lock that re-fetched everything with no time limit.

- “Automate everything that can be”: Matching 319 HTTP endpoints against 184 scheduled jobs by call turned up 66 that only ran by hand. After dry runs I scheduled just the six that are needed continuously, and fixed a queue that let the same job pile up.

- “The server went down and I cannot recover it” was wrong: From 3:10 a.m. I couldn't connect to the server and assumed it had stopped. Its processes had actually been up for over 7 days, all 192 scheduled jobs were fine, and only inbound SSH was blocked.

- Checks that logged “deferred to next run” had never run: A process had three stages whose time budgets all counted from the same start time, so the 25 rotating checks ran 0 times per run, and “Deferred 18 items” meant all of them. I split the job’s time limit between the stages and started logging how long each step takes.

- Before widening concurrency slots: Shorter intervals left the 1-minute first-come monitor waiting for a slot. I widened slots from 8 to 11 and 14 and measured. The real cap was jobs holding slots while they slept on the Rakuten API’s 1.5-second wait, not the CPU.

- Four things from a full sweep of 61 audits: Once-a-day jobs were bunched up, 27 at 4 o’clock and 24 at 5. A Rakuten patrol took 181–480 s per run with a 55-second lock. I stopped counting anomalies nobody can fix, and I measured a way to fill official prices from one store but chose not to add it.

- Every deploy re-ran the daily jobs: A once-a-day job ran 43 times and used 46.6% of a day’s Gemini cost, because timed-out runs never saved their last-run time and every restart treated them as missed. A deploy at 08:00 also swallowed that morning’s digest.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/scheduled-jobs/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
