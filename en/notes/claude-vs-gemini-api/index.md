# Claude API vs Gemini API by official numbers: small-model prices, web search, spend limits and deprecation

> Claude and Gemini API compared by official pages (Oct 2026): small-model prices, web search cost and caps, spend limits, deprecation notice.

- URL: https://koshinstudio.com/en/notes/claude-vs-gemini-api/
- Original (Japanese): https://koshinstudio.com/notes/claude-vs-gemini-api/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/claude-vs-gemini-api/)

A comparison / October 2026

  Torecadash moved from the Claude API to the Gemini API (I wrote about it in the migration article (https://koshinstudio.com/en/notes/ai-cost-cutting/#s1)). This page lines up the official numbers I didn't write down back then. I only use what the official pages say. I left out accuracy and speed, since there are no official numbers for those.

  I read every number off the official pages on October 8, 2026. Prices and limits change, so check each source again before you rely on it. Where the official pages said nothing, I write “could not confirm,” not “does not exist.”

## Quick table: look up what you want to know

  Answers first. Details and sources are further down.

    What you want to know | What the official pages say

    Which is cheapest? | In the current official tables, Claude Haiku 5.5 (input $0.10, output $0.50) and Gemini 2.5 Flash-Lite ($0.10, $0.40) are about the same. Gemini 3.1 Flash-Lite is $0.25 and $1.50.

    I want a setting to cap the number of searches | Claude has max_uses. For Gemini, I didn't find any setting for the number of searches on the official pages.

    I want to use search for free | Gemini's paid tier includes up to 5,000 requests a month for free, but on the free tier, search isn't available for 3.1 Flash-Lite. Claude charges $10 per 1,000 searches.

    I want a spend cap that stops me | Both have a monthly spend limit and stop until the 1st of next month once you hit it (Claude from Start at $500, Gemini from Tier 1 at $250).

    I want a promise about deprecation notice | Claude says “at least 60 days before retirement.” For Gemini I couldn't find a promised number of days; the date in the table is the “earliest shutdown date.”

    I want official numbers for Japanese | Claude's multilingual page has them (93.5% of English for Haiku 4.5). For Gemini I couldn't confirm any.

  I checked the numbers in the table on official pages on October 8, 2026. This doesn't tell you which one to pick. It just sorts out what the official pages actually say.

## Prices of small models

  In US dollars per million tokens. Before the migration I was using Claude Haiku 4.5.

    Model | Input | Output

    Claude Haiku 4.5 | $1 | $5

    Claude Haiku 5.5 | $0.10 (prompts up to 100,000 tokens) / $0.50 (beyond that) | $0.50 (up to 100,000) / $2.50 (beyond that)

    Gemini 3.1 Flash-Lite (where I moved) | $0.25 (text, image, video) / $0.50 (audio) | $1.50

    Gemini 3.5 Flash-Lite | $0.30 | $2.50

    Gemini 2.5 Flash-Lite | $0.10 | $0.40

- In the current official price tables, Haiku 5.5 costs less than Gemini 3.1 Flash-Lite. When I migrated I compared against Haiku 4.5, and I haven't checked whether Haiku 5.5 was out yet at that point.

- Claude offers batch (50% off) and a cheap rate for cache reads. I couldn't confirm Gemini's batch discount.

- The official pages say that from Claude 4.7 on, a new tokenizer turns the same text into about 30% more tokens. I couldn't confirm whether that applies to Haiku 5.5.

## How web search works and what it costs

     | Claude | Gemini

    Price | $10 / 1,000 searches (plus normal token cost for the results) | Paid tier: up to 5,000 requests a month free, then $14 / 1,000 requests. On the free tier, search is not available for 3.1 Flash-Lite.

    How it is counted | Per search. Not charged on error. | For Gemini 3 models, per search query the model runs (multiple queries mean multiple charges).

    A setting to cap the count | Yes (max_uses). Beyond it, the search result is a max_uses_exceeded error. | I did not find a setting to cap the count on the search page (I cannot say it does not exist).

    Domain restrictions | Allowed and blocked domains can be specified. | Could not confirm.

  The problem from the migration article, that web search has no cap on the number of calls, still holds as far as the official pages go. Gemini's search page doesn't mention anything like Claude's max_uses. I may just have missed it.

## Limits and how they stop

  This part is closest to why I migrated.

     | Claude | Gemini

    Monthly spend limit | Start $500 / Build $1,000 / Scale $200,000 | From Tier 1 $250 / Tier 2 $2,000 / Tier 3 $20,000

    When the limit is reached | HTTP 429 (enforced_spend_limit_reached). Stops until 00:00 UTC on the 1st of next month. | Every project in the billing account stops until the 1st of next month.

    A limit you set lower yourself | You can set one (HTTP 400 when you hit it). | You can set one per project in AI Studio (an experimental feature; billing shows up about 10 minutes late, so you can go over).

    Free tier | New accounts get a small free credit. I didn't find an ongoing free allowance. | Yes. 3.1 Flash-Lite tokens are free, but caching and search grounding aren't available on the free tier.

    Per-minute limits for small models | Start: Haiku 4.5 / 5.5 both get 1,000 requests per minute, 2 million input and 400,000 output tokens per minute. | The documentation gives no specific numbers (you check in AI Studio).

  In the migration article, my reason was “I hit Anthropic's usage limit and got an unplanned charge.” But Claude's official pages say usage stops at the limit, and I couldn't find anything there that explains how an unplanned charge would happen. What that article says comes from my own records, and no official document backs it up.

## How deprecation is announced

     | Claude | Gemini

    Notice promise | For released models, notice comes at least 60 days before retirement (by email and in the docs). | It says “the exact shutdown date will be announced in advance,” but I couldn't find a promised number of days. The date in the table is the “earliest shutdown date.”

    How it is written | “Not sooner than X” (it won't be retired before X). | A table with release date, shutdown date and suggested replacement.

    Examples | Haiku 3.5: about 2 months from announcement (2025-12-19) to retirement (2026-02-19). Haiku 4.5: not retired sooner than 2026-10-15. | 3.1 Flash-Lite: released 2026-05-07, shutdown 2027-05-07 (12 months after release). 2.0 Flash: shutdown 2026-06-01.

  The official table also lists May 7, 2027 as the shutdown date for gemini-3.1-flash-lite, the model I picked, which matches the migration article. But the article's line “2.5 Flash-Lite is scheduled to be shut down on October 16” doesn't match the current official table, which says “no shutdown date announced.” I added a correction to that article.

## Structured output, tool calling and Japanese

- Output in a specified JSON shape: Both can do it. Claude says it “guarantees conformance to the schema.” Gemini says it supports “only some JSON schema features” and that “the meaning of values needs validation.”

- Tool calling: Both have it. Combining structured output with tools like search only works on Gemini 3 models and is labeled a “preview feature.”

- Japanese: Claude's multilingual page gives a score for Japanese relative to English at 100% (Haiku 4.5 gets 93.5%). I couldn't find an official statement about supported languages on the Gemini 3.1 Flash-Lite page. That doesn't mean Gemini is bad at Japanese. It means I couldn't compare them with official numbers.

## What I learned

> A price table alone isn't enough to choose.

- Prices swap places over time. Whichever was cheaper when I migrated may cost more now.

- Safety features don't show up in the price table. Search call caps, spend limits, and what happens at the limit (does usage stop, or does billing keep going) aren't in a unit price table.

- Deprecation notices differ in whether there's a promise at all. If one side promises a number of days and the other only shows the earliest date, you plan a switch differently.

## What I could not confirm

- Actual per-minute and per-day limits for Gemini's free tier and each paid tier (the documentation gives no numbers).

- Gemini's batch discount rate.

- Whether Gemini's search has a setting to cap the count (I just didn't find one on the page, so I can't say it doesn't exist).

- The minimum number of days' notice Gemini gives before a shutdown.

- An official statement on Gemini's Japanese, or numbers to compare.

- A clear statement that Claude Haiku 4.5 / 5.5 support the web search tool (the official pages say to check supported models through the API).

- Accuracy and speed comparisons (official primary sources don't have them, so I didn't do any).

## Sources (all checked on October 8, 2026)

- Claude: pricing (https://platform.claude.com/docs/en/about-claude/pricing)

- Claude: rate limits and spend limits (https://platform.claude.com/docs/en/api/rate-limits)

- Claude: web search tool (https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool)

- Claude: model deprecations (https://platform.claude.com/docs/en/about-claude/model-deprecations)

- Claude: structured outputs (https://platform.claude.com/docs/en/build-with-claude/structured-outputs)

- Claude: multilingual support (https://platform.claude.com/docs/en/build-with-claude/multilingual-support)

- Gemini: pricing (https://ai.google.dev/gemini-api/docs/pricing)

- Gemini: rate limits (https://ai.google.dev/gemini-api/docs/rate-limits)

- Gemini: billing (https://ai.google.dev/gemini-api/docs/billing)

- Gemini: grounding with Google Search (https://ai.google.dev/gemini-api/docs/google-search)

- Gemini: model deprecations (https://ai.google.dev/gemini-api/docs/deprecations)

- Gemini: structured output (https://ai.google.dev/gemini-api/docs/structured-output)

- Gemini: function calling (https://ai.google.dev/gemini-api/docs/function-calling)

- Gemini: 3.1 Flash-Lite (https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite)

  I read some of the official pages through summaries (the numbers have not been checked against the originals character by character). Always check the original text of the sources before deciding.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/claude-vs-gemini-api/).

  More in English

- All English pages (https://koshinstudio.com/en/)
