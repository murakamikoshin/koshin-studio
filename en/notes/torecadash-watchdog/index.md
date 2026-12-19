# iOS app freezes and is killed (0x8BADF00D): a SwiftUI computed property ran on every redraw

> An iOS app was force-quit by the watchdog (0x8BADF00D). A SwiftUI computed property re-filtered and re-sorted 951 articles on the main thread every body evaluation.

- URL: https://koshinstudio.com/en/notes/torecadash-watchdog/
- Original (Japanese): https://koshinstudio.com/notes/torecadash-watchdog/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/torecadash-watchdog/)

Development log of Torecadash / October 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  Someone reported that my iOS app Torecadash “crashes a lot.” When I read the device log, it turned out the app was freezing and the OS was killing it. It was reprocessing 951 articles every time the screen redrew. I wrote this up from my commit history.

## What the log showed

  The hang log had the exit code 0x8BADF00D and the line Failed to terminate gracefully after 5.0s, which means the watchdog in the OS killed the app for not responding within 5 seconds. The main thread was stuck in work that went through NSKeyedArchiver. The phone was also running hot (Thermal State: serious), so something that normally takes no time at all went past 5 seconds.

## The real cause

  The freeze happened in the product article list on the “Following” tab, for a user with 951 articles.

  The list (articles) was a plain computed property. SwiftUI evaluates the view (body) over and over, even when the data hasn't changed, and every time it ran four filters, a transform, and a sort over all 951 articles on the main thread.

  Usually that's fast enough that nobody notices. It only goes over 5 seconds and gets killed when heat slows the phone down.

## The fix

  Now it recomputes on a background thread, and only when one of its inputs changes (the article data, the receive mode, or the sort option). The result is stored in display state (displayArticles, @State), so the main thread doesn't get blocked anymore.

  // (Illustration only. Not the actual code.)
// Before: every time body is evaluated
var articles: [Article] { fetched.filter…filter…map…sorted }

// After: compute in the background only on change, and keep the result
@State var displayArticles: [Article] = []
// recompute when fetchedArticles / receiveMode / sortOption change

## What I have not verified

  All the commit records is that xcodebuild passed (BUILD SUCCEEDED). There is no record that the freeze is gone on a real device. An overheating phone is hard to reproduce, so it isn't easy to test. That's why I say here that I found the cause and changed the approach, not that I fixed it.

## What I learned

> Work that is instant on a normal day stops the app on a slow day.
  Computed properties are easy to write, but put one somewhere that runs on every redraw and it slows down as the data grows. 951 items isn't a small list. “Think about how often code gets called before deciding where it goes” sounds obvious, but I only took it to heart after reading a real device log.

  I wrote this from my commit history (October 5, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/torecadash-watchdog/).

  More in English

- All English pages (https://koshinstudio.com/en/)
