# Measuring Qiita’s “posting too frequently” limit: a new account could not create another article for about 30 minutes

> After publishing, a new Qiita account could not create the next article. Checking the editor every 5 minutes, two measurements gave about 30 minutes; one was lost.

- URL: https://koshinstudio.com/en/notes/qiita-post-interval/
- Original (Japanese): https://koshinstudio.com/notes/qiita-post-interval/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/qiita-post-interval/)

This site / October 2026

  I've been posting summaries of this site’s articles on Qiita. When I tried to start a second one right after the first, the new-article screen wouldn't open and told me I was “posting too frequently.” I couldn't find anything official on how long you have to wait, so I measured it.

  I measured only this one new account (registered on October 8, 2026). Don't read it as how Qiita works in general.

## How I measured

- I noted when each article was published. For the first one that's “14:19” from Qiita’s notification, which only shows minutes.

- After that, about every 5 minutes, I opened the “new article” screen in a logged-in browser and wrote down the time. If it opened, I logged “allowed.” If it sent me to the trend page, I logged “blocked.”

- As soon as it opened, I published the next article and started logging again.

- I didn't try to sneak a post past the limit. All I checked was whether the screen opened.

## Results

    Interval | Previous article published at | Last blocked check | First allowed check | Publish until it opens

    1st → 2nd | 14:19 | 14:46:34 (blocked) | 14:51:50 (allowed) | about 27.6 to 32.8 min

    2nd → 3rd | 14:52:36 | 15:19:03 (blocked) | 15:24:18 (allowed) | about 26.5 to 31.7 min

    3rd → 4th | 15:24:59 | 15:30:29 (blocked) | 16:10:02 (allowed) | 5.5 to 45.1 min (unknown)

- The first and second were both around 30 minutes. There's a range because I only checked every 5 minutes, so it opened at some point between the last block and the first allow.

- The third is unusable data. After 15:30:29 there's no check in the log until 16:10:02, so the checks weren't running for about 40 minutes. I have not confirmed why (the computer may have gone to sleep). It opened somewhere in that gap, and the interval is unknown.

- The automatic check never captured the “posting too frequently” message, since it just got sent back to the trend page with nothing shown. I saw that wording when I tried it by hand in the browser.

## What I know and what I don't

> On this new account, I could not create the next article for about 30 minutes after publishing.

- Two measurements both came out around 30 minutes, but two is not many. It's not enough to say it's exactly 30 minutes.

- A personal blog from 2018 reported “you cannot post or edit for about 30 minutes after posting.” That's close to what I got, but it's someone else’s report from years ago, and I don't know if it's the same mechanism.

- I do not know whether it is a limit only for newly registered accounts or applies to ordinary ones too. I measured only one account.

- Because the third result was lost, I also don't know if the limit changes with the number of posts, for example getting longer after a certain post.

## What I'd do differently

- The check interval was 5 minutes. That left a 5-minute window every time. Checking every minute would narrow it down.

- I did not notice that the checks had stopped. Something should have warned me when no check had been logged for a while.

- The first publish time was only to the minute. I only had seconds from the second article on, once I started writing the time down.

## What I could not confirm

- Qiita’s official rule on posting intervals (I looked and couldn't find one published).

- The interval for the third (the record is missing).

- The same measurement on other accounts.

- Whether the limit changes with the age of the account or the number of posts.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/qiita-post-interval/).

  More in English

- All English pages (https://koshinstudio.com/en/)
