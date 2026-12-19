# Firebase 12 does not work with Xcode 15.2 (Swift 6.0 required): why I pinned Firebase 11.4.0 and AdMob 11.5.0

> On an old Mac stuck on Xcode 15.2, newer Firebase and AdMob SDKs fail to build. Which versions break, which I pinned (Firebase 11.4.0, AdMob 11.5.0), and why.

- URL: https://koshinstudio.com/en/notes/xcode152-sdk/
- Original (Japanese): https://koshinstudio.com/notes/xcode152-sdk/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/xcode152-sdk/)

Development log of Torecadash / October 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  I build my iOS app Torecadash on a 2017 Mac with Xcode 15.2, and on this setup recent versions of the Firebase iOS SDK and the AdMob (Google Mobile Ads) SDK won't build. Here's where each one breaks and which version I pinned, taken from my handover notes (July 2026).

  The version numbers are from July 2026, and things may have changed with newer releases.

## The environment

- Mac: MacBook Pro 13-inch (2017). It can't go past macOS Ventura (13.7.8).

- Xcode: 15.2, the newest version that runs on Ventura. Official support goes up to iOS 17.2.

- My iPhone is on iOS 26, so I can't plug it in and install from my local Xcode. To test on the phone I have to build in Xcode Cloud and install through TestFlight.

- Locally all I do is make sure xcodebuild compiles. SwiftUI previews hardly ever render on this Mac.

## Firebase: pinned to 11.4.0

  Each new Firebase iOS SDK needs a newer Xcode. Here's what I wrote down:

    Firebase version | What happens

    12.0.0 and later | Requires a Swift 6.0 toolchain (Xcode 16.2 or later)

    11.12.0 and later | Also requires Xcode 16.2

    11.5.0 onward | A bug in FirebaseDataEncoder.swift (Firebase issue #15029)

    11.4.0 | Confirmed to work reliably

  I set the Swift Package Manager rule to Exact Version 11.4.0. Xcode keeps offering the latest version, and I keep ignoring it.

  This part tripped me up at first. Xcode Cloud builds with the latest Xcode, but it respects the pinned version, so cloud builds work fine. A version pinned for the old local Xcode builds on the newer Xcode in the cloud too.

## AdMob: pinned to 11.5.0

  I pinned the AdMob SDK (swift-package-manager-google-mobile-ads) to 11.5.0 for the same reason (July 22, 2026).

- 11.6.0 and later: These depend on Apple's MarketplaceKit, which needs Xcode 15.3 or later. On Xcode 15.2 the build fails at the link step with MarketplaceKit Undefined symbols errors.

- A caveat for 11.5.0: This version doesn't have the newer Swift-style class names yet (BannerView, RewardedAd, and so on), so you're stuck with the old names that start with GAD (GADBannerView, GADRewardedAd, GADRequest, GADMobileAds, GADFullScreenContentDelegate, and so on).

  So when I eventually upgrade Xcode and bump the version, I'll have to rename the classes as well as change the version number. I wrote that in my notes.

## What I would tell someone in the same situation

- Use “Exact Version.” With an “up to next” rule, Xcode will grab a newer version that won't build for you.

- Write down the exact version where it starts breaking. Months later, when you've forgotten why you pinned it, the reason is still there.

- The limits of your local environment can be relaxed in the cloud. You can keep testing on a real device through Xcode Cloud and TestFlight even with an old Mac. (The free tier has a monthly limit, though. See builds not arriving in TestFlight (https://koshinstudio.com/notes/torecadash-ci/), in Japanese.)

## What I have not verified

  The version numbers here come from my July 2026 notes. I have not checked how later releases behave on Xcode 15.2. Where I say a version breaks, that's what the builds did at the time.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/xcode152-sdk/).

  More in English

- All English pages (https://koshinstudio.com/en/)
