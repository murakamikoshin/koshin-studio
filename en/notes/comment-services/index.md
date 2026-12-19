# Comparing comment systems for static sites by their official information: giscus, utterances, Disqus, Remark42 and more

> giscus, utterances, Disqus, Remark42, Cusdis, Staticman and Commento compared by official pages (Oct 2026): storage, ads and tracking, maintenance status.

- URL: https://koshinstudio.com/en/notes/comment-services/
- Original (Japanese): https://koshinstudio.com/notes/comment-services/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/comment-services/)

A comparison / October 2026

  This site uses giscus for comments, set up so nothing connects to an outside site until you press “Open comments.” I wanted to know what the other options look like, so I read only their official descriptions and official repositories and lined them up. giscus is the only one I've actually used.

  I checked all of this on October 8, 2026. Services change, so look at the sources before you pick one.

## Quick table: look up what you want to know

  Answers first. Details and sources are further down.

    What you want to know | What the official pages say

    I do not want ads or tracking | giscus, utterances, Cusdis and Remark42 officially say they have no tracking or ads. The free version of Disqus runs on ads.

    I do not want to run a server | giscus (GitHub Discussions) and utterances (GitHub Issues) keep comments on GitHub. You need a GitHub account to comment on either.

    I want people to write without logging in | Cusdis needs no login, but it has ended. Remark42 can allow anonymous comments if you turn it on (you need your own server).

    I only want ones that are still maintained | giscus (2026-05-26) and Remark42 (2026-09-14) have recent updates. utterances, Staticman and Commento look stopped, and Cusdis has ended.

    I want a Japanese UI | giscus and Remark42 have Japanese translation files. I couldn't confirm it for the others.

  I checked the table against official pages and repositories on October 8, 2026. “Suspected stopped” doesn't mean there's an official closure announcement.

## Where it is stored and who can write

    Service | Storage | What you need to post | Cost

    giscus | GitHub Discussions | A GitHub account | Free (MIT)

    utterances | GitHub Issues | A GitHub account | Free (MIT)

    Disqus | Disqus’s servers (I could not confirm an explicit statement on storage) | Could not confirm | The free version has ads. Paid Plus runs $12 to $35 a month depending on monthly pageviews ($12 up to 100,000, $20 up to 350,000, $35 up to 900,000; official help, 2025-04-30 version).

    Remark42 | Your own server (built-in data store) | Various logins (Google, GitHub and so on), email; anonymous if you turn it on | Free (MIT). You pay for the server.

    Cusdis | Your own server (PostgreSQL and others) | No login needed | OSS (GPL-3.0)

    Staticman | Saved as files in a GitHub or GitLab repository | Could not confirm | OSS (MIT). You host it.

    Commento | Your own server (PostgreSQL) | Supports login and SSO. I could not confirm anonymous posting. | The self-hosted version is free software. The README says the cloud version isn't offered for free.

## What the official pages say about ads and tracking

- giscus and utterances: Both officially say there's no tracking and no ads. Opening giscus comments does connect you to GitHub, though, and what GitHub does with that is a separate question.

- Disqus: The free version runs on ads. Its official help talks about cookies that record visits to advertisers' sites, cookie IDs shared with ad partners and affiliates, and uses wording like “sold or shared.” Of all of these, it looks like the one that would add the most work for consent management and ad notices (I didn't look into how its official policy handles this).

- Cusdis: The README says it doesn't use cookies at all.

- Remark42 and Commento: Their official pages say they don't track users and show no ads.

## Is it still maintained?

  Once you add a comment system you tend to keep it for years, so it matters whether the project is still alive.

    Service | What I confirmed on the official repository or page | Assessment

    giscus | No formal release numbers; it describes itself as “rolling-release.” The latest change was 2026-05-26. There's a warning that features may break when GitHub changes things. | Active

    Remark42 | Latest is v1.17.1 (2026-09-14). | Active

    utterances | Last commit 2022-02-12. No releases. Not archived. | Suspected stopped (no announcement of closure)

    Staticman | Last commit 2020-07-06. The only release is v1.0.0 from 2016. | Suspected stopped (I could not confirm an official announcement)

    Commento | Last tag v1.8.0 (2020-04), last commit 2021-02-28. The cloud site and its info pages all return 404. | Suspected stopped (I could not confirm an official notice)

    Cusdis | The repository was archived on 2026-07-17, and the README says “deprecated.” | Safe to call it ended

    Disqus | The service is up (the pricing help article is dated 2025-04-30). | Running

## Japanese, spam protection and weight

- Japanese UI: giscus and Remark42 have Japanese translation files. I couldn't confirm it for the rest.

- Spam protection: giscus only says you can moderate comments on GitHub and doesn't describe any spam protection. Disqus has a spam filter even on the basic free plan. Cusdis has the admin approve comments before they show.

- Weight: Cusdis is the only one that gives a number (about 5 kb gzipped). giscus has an option to load comments later. utterances calls itself “lightweight” without giving a number.

## What I paid attention to with giscus on this site

  The giscus docs say there's no tracking or ads. Even so, this site doesn't connect to giscus or GitHub at all until you press “Open comments.” That way people who only read don't send any extra traffic, and the page stays lighter. When it connects is explained on the privacy page (https://koshinstudio.com/en/privacy/).

## What I learned

> Before comparing features, check whether the project is still going.

- More of these have stopped than I expected. Of the 7 I looked at, 4 (Cusdis, Staticman, Commento and utterances) had ended or look stopped.

- Free sometimes means you pay with ads or tracking. The free version of Disqus is one example.

- Systems that need a GitHub account to comment (giscus, utterances) limit commenters to people who are into development. Depending on who reads your site, that might not work.

## What I could not confirm

- Disqus: the official pricing page (JavaScript draws its content and I couldn't read it; the prices come from the help article), what account commenters need, a Japanese UI, a clear statement on storage, load weight.

- utterances: a Japanese UI, spam protection.

- Cusdis: pricing for the cloud version, the list of supported languages.

- Staticman: what commenters need, spam protection such as Akismet, anything about ads or tracking, an official announcement of closure.

- Commento: the status and price of the cloud version, a Japanese UI, an official notice of closure.

- How AdSense's official policy treats a comment section (I didn't look into it).

## Sources (all checked on October 8, 2026)

- giscus: repository (https://github.com/giscus/giscus)

- giscus: official configuration page (https://giscus.app/ja)

- utterances: repository (https://github.com/utterance/utterances)

- Disqus: pricing and plans (help) (https://help.disqus.com/en/articles/1717110-comments-pricing-and-plans)

- Disqus: privacy FAQ (https://help.disqus.com/en/articles/1717103-disqus-privacy-faq)

- Remark42: repository (https://github.com/umputun/remark42)

- Cusdis: repository (https://github.com/djyde/cusdis)

- Staticman: repository (https://github.com/eduardoboucas/staticman)

- Commento: repository (GitLab) (https://gitlab.com/commento/commento)

  I read some of the official pages through summaries. The Disqus prices were checked against the original text of the official help article (2025-04-30 version) on 2026-10-08. Disqus’s own pricing page is drawn by JavaScript and could not be read, so please check current prices there.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/comment-services/).

  More in English

- All English pages (https://koshinstudio.com/en/)
