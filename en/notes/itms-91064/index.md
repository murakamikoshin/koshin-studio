# ITMS-91064 “Invalid Binary”: NSPrivacyTracking was true but NSPrivacyTrackingDomains was empty

> An iOS build was rejected by Apple's automated review with ITMS-91064. NSPrivacyTracking was true while NSPrivacyTrackingDomains was an empty array. How it was fixed, and what was not verified.

- URL: https://koshinstudio.com/en/notes/itms-91064/
- Original (Japanese): https://koshinstudio.com/notes/itms-91064/
- Published: 2026-10-08
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/itms-91064/)

Development log of Torecadash / October 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  I uploaded my iOS app, Torecadash, and Apple's automated review rejected build 877 as an “Invalid Binary”. The error code was ITMS-91064. The problem was how two entries in the privacy manifest (PrivacyInfo.xcprivacy) fit together. Below is what happened and how I fixed it, based on my commit history.

## What happened

  Build 877 was rejected as an “Invalid Binary” by Apple's automated review (October 6, 2026). A machine check stopped it before any human reviewer looked at it.

## The cause: tracking declared, but the domain list was empty

  The privacy manifest had these two entries:

    Key | Value

    NSPrivacyTracking (whether the app tracks) | true

    NSPrivacyTrackingDomains (domains used for tracking) | an empty array

  Apple's check treats this pair as a contradiction, since the app says it tracks and then lists no domains.

  Setting NSPrivacyTracking to false would have been wrong. The app shows AdMob ads (banner, native and app-open) and personalizes them for users who agreed to ATT (App Tracking Transparency), so it really does track and true is correct. What needed fixing was the empty domain list.

## The fix: list the domains

  Google does not publish an official list of tracking domains for AdMob, so I added the ad-serving domains that are commonly used:

- googlesyndication.com

- googleadservices.com

- doubleclick.net

- google.com

  Then I checked that the Release configuration still builds (xcodebuild reported BUILD SUCCEEDED).

## What I have not verified

  All the commit records is a successful build. As I write this, I have no record of whether Apple accepted the fixed build. With no official list, I also couldn't check whether these domains cover every domain AdMob uses for tracking.

## What I learned

> Apple's tools check a declaration against what's listed under it.

- If I declare tracking, I list the domains too. Having one without the other gets flagged as a contradiction.

- Deleting the declaration to get past a rejection is the wrong move. If the app really tracks, the declaration stays true and the list gets filled in.

- When there's no official list, I write down how far I checked.

  This article was written from the commit record (October 6, 2026). It is the English version of the original Japanese article (https://koshinstudio.com/notes/itms-91064/).

  More in English

- All English pages (https://koshinstudio.com/en/)
