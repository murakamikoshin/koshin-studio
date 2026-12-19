# No builds arriving in TestFlight: I had used up the 25 free Xcode Cloud hours (my first diagnosis was wrong)

> New builds stopped appearing in TestFlight. My first diagnosis (“[ci skip] is blocking builds”) was wrong; the workflow built the iOS app on every commit.

- URL: https://koshinstudio.com/en/notes/torecadash-ci/
- Original (Japanese): https://koshinstudio.com/notes/torecadash-ci/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/torecadash-ci/)

Development log of Torecadash / October 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  While I was building my iOS app Torecadash, new builds stopped showing up in TestFlight. The first cause I came up with was wrong. Using the numbers in my handover notes and commits, I'll go through where I went wrong, how I noticed, and what was really going on.

## The first diagnosis: “[ci skip] is the cause”

  On September 2 I got a report saying there had been no builds since 9/1. I decided right away that the [ci skip] in my commit messages was blocking the builds. I'd been adding it to commits that only touched docs, so they wouldn't eat into Xcode Cloud’s free tier (25 hours a month). I was confident enough that I wrote a rule along with it: “do not use [ci skip].”

## The timeline did not fit

  Then I opened Xcode Cloud in App Store Connect, and it said:

> You have reached your usage limit. The limit resets on September 8, your renewal date.
  Over the last 30 days I'd used 493 builds, 28 hours 14 minutes, well past the 25 free hours a month.

  The dates are what gave it away. Only three commits had [ci skip], and all of them were from September 2, but the builds had stopped on September 1. Something that happened afterward couldn't have caused it. My new rule was also doing harm: with the quota already short, banning that marker would only burn through it faster.

## Why did it run 493 times?

  The workflow was set to start whenever any file changed. Here are the commit counts for the last 30 days:

    Last 30 days | Count

    All commits | 1,146

    of which touched the iOS app | 219 (19%)

    Builds run by Xcode Cloud | 493 (3.4 minutes each on average)

  That means 80% of the time I was building the entire iOS app when only server code or docs had changed. “Clean build” was also checked, so every build ignored the cache and took the longest possible time.

## The fix is a setting, not a marker

- Set the start condition to custom file and folder rules that only cover the iOS app folder and the Xcode project.

- Turn off “Clean build.”

  According to my handover notes, this should cut builds from 493 to about 94 and the time from 28 hours to about 5.4 hours a month. I calculated that; I haven't measured it since the change.

## What I learned

> Check whether a cause explains the facts, using the timeline, before settling on it.
  I stopped at the first cause that sounded right. Checking it against the dates would have taken a minute, and I should have done that before telling anyone. I left a note in my handover notes (§183) saying “this diagnosis was wrong,” so the record is there.

  The numbers here come from my handover notes and commit history (September 2, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/torecadash-ci/).

  More in English

- All English pages (https://koshinstudio.com/en/)
