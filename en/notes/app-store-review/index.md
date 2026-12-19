# Where App Store review stopped me: “Guideline 2.1 Information Needed” on the first submission, and four rejections

> Records of an indie iOS app stuck in App Store review: the six items asked for in Guideline 2.1 Information Needed on the first submission, and four rejections including iPad screenshots.

- URL: https://koshinstudio.com/en/notes/app-store-review/
- Original (Japanese): https://koshinstudio.com/notes/app-store-review/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/app-store-review/)

Development log of Toreca Dash / 2 records in one place

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  The first time you submit an app to the App Store, review will stop you a few times. These two records cover where Toreca Dash actually got stuck: first a request for more information instead of a rejection, then the four things that blocked it after that.

  Each section first went up as its own record (from 2026-10). Numbers and sources are as they were in the work logs at the time. I gathered them into one article per theme on 7 November 2026.

## App Store review sent “Guideline 2.1 Information Needed”: the six things Apple asked for

  Record from 2026-10-08.

I sent my iOS app Torecadash to App Review for the first time on October 6 (4:24 a.m. Pacific time). It wasn't rejected. Instead I got an email saying “additional information is needed.” Here's what Apple asked for.

  I do not write the review result in this article. I will add it once there is one.

### What arrived

  The email was Guideline 2.1 “Information Needed — New App Submissions.” The stated reason was that my developer account doesn't have much review history, so Apple wanted more information to understand the app and finish the review. It wasn't saying anything was wrong with the app.

### The six things requested

  They asked me to reply in App Store Connect and to put the same content in the “App Review Information” notes field. Here are the six items, summarized:

- A screen recording on a physical device. Use a device on the latest OS, start from launching the app, and walk through normal use. If the app has account registration, login and deletion, user-generated content (with the report and block features), or paid features, show those too.

- The purpose of the app and its intended users. What problem it solves and what it gives people.

- How to get started with the main features. If login is required, the credentials or sample files.

- A list of the external services used. Data providers, authentication, payments, AI, and so on.

- Differences in features or content by region. If there aren't any, say it works the same everywhere.

- Proof of rights if the app is in a heavily regulated field or uses protected material from someone else.

  The email also listed common problems, such as bugs and crashes on a real device, missing demo accounts when login is required, screenshots that don't show the app in use, and in-app purchase products not submitted along with the app.

### How it connects to what I fixed before

  The first item mentions account deletion and reporting user-generated content. I'd already dealt with those before submitting (https://koshinstudio.com/notes/app-store-review/#s2) (Japanese). Deleting an account also removed the user's map posts and revoked the Sign in with Apple token, and posts went through a banned-word check and a report review queue. I'd even drafted the review notes already: the main features work without login, where to find deletion, how to report posts, and what Pro includes.

  So the features were there, but I had nothing that showed them working. The screen recording in item 1 fills exactly that gap.

### What I learned

> On a first review, the reviewer needs to see it working.

- The recording on a real device has to start from launching the app. They say so explicitly.

- Put the same content in the notes field as in your reply, and you can reuse it next time you submit.

- Before you submit, see if you can answer the six questions yourself. If you can answer them quickly, you skip a round trip with review.

  This article summarizes the email I received. It does not include the submission ID or other identifiers.

## Four things that stopped my iOS app before App Review: iPad screenshots, ITMS-91064, account deletion, reporting posts

  Record from 2026-10-08.

When I tried to send my iOS app Torecadash to App Review, I got stopped several times before I could even submit. Some were caught by Apple's automated checks, some by the submission screen, and some I found by checking the guidelines myself. Here are four of them, from my commit record.

  The result of review is not included in this article.

### 1. I was asked for iPad screenshots

  When I went to submit in App Store Connect, it stopped me with “You must upload a screenshot for 13-inch iPad displays.” The project had been set to iPhone and iPad (1,2) from the start.

  But I'd never actually built it with iPad in mind. All my device testing and layout work was on iPhone. Shipping it as “iPad supported” without testing was risky, so I switched it to iPhone only (1).

### 2. “Invalid Binary” in the automated check (ITMS-91064)

  Apple's automated review rejected build 877 as an “invalid binary.” The problem was in the privacy manifest (PrivacyInfo.xcprivacy): it said the app tracks (NSPrivacyTracking=true), but the list of tracking domains (NSPrivacyTrackingDomains) was empty. Apple's check treats that combination as a contradiction and rejects it.

  The app shows AdMob ads (banner, native, app-open) that are personalized after ATT consent. It really does track, so “true” was right, and the empty domain list was the thing to fix. Google doesn't publish an official list of AdMob domains, so I added the commonly used ad domains (googlesyndication.com, googleadservices.com, doubleclick.net, google.com) and checked that a Release build passed.

### 3. Account deletion (Guideline 5.1.1(v))

  If an app lets you create an account, you have to be able to delete it inside the app. Deleting also removes the user's map posts (sighting reports) and the data tied to them (owner, reports, flags, thanks). For Sign in with Apple users, the app re-authenticates with Apple, deletes on the server, and revokes the token. I also updated the settings screen text and the privacy policy to match what actually happens.

  Also, deleting the account doesn't cancel a subscription. Review requires you to say so, so I added it to the settings text and to the deletion confirmation screen.

### 4. User-generated posts (Guideline 1.2)

  Users can write whatever they like in map posts. Until then I only checked format (length, coordinate range), and nothing looked at content. I added a simple banned-word check to the three free-text fields (shop name, product name, note). If a post matches, it still gets created, but it starts out pending review.

  There was another gap. Nobody would see reports on posts unless I remembered the admin screen's URL and went there. So I added the number of items waiting for review to my daily operations notice, so they don't get missed.

### What I learned

> Half of review happens before you submit, when you check things yourself.

- Two of the four (iPad, ITMS-91064) were caught by a machine. I found the other two (deletion, posts) by reading the guidelines and checking.

- Not shipping anything I hadn't tested was quicker and safer than trying to support everything (the iPad case).

  This article is written from my commit record (September 16 to October 6, 2026).

## Key points of each

- App Store review sent “Guideline 2.1 Information Needed”: My first App Store submission came back with a request for more information (Guideline 2.1) instead of a rejection. The six things Apple asked for, and how they tie in with fixes I'd already made.

- Four things that stopped my iOS app before App Review: Four things blocked my iOS app before submission: iPad screenshots, ITMS-91064, account deletion (5.1.1(v)) and reporting user content (1.2). How I fixed each one.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/app-store-review/).

  More development logs, by theme: Notes (https://koshinstudio.com/en/notes/). About the app: Toreca Dash (https://koshinstudio.com/en/works/torecadash/).
