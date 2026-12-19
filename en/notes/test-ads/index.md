# With no ads, 25 real-device checks were blocked: test ads in developer mode only, and no hard-coded prize names

> Before ads were served, 25 of 163 real-device checklist items could not be verified. In developer mode only, the app switches to Google’s test ad units. Prize names are read from one setting and never hard-coded, including in the checklist.

- URL: https://koshinstudio.com/en/notes/test-ads/
- Original (Japanese): https://koshinstudio.com/notes/test-ads/
- Published: 2026-10-17
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/test-ads/)

Development log of the Toreca Dash app / September 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  My app Toreca Dash had a daily fortune draw (omikuji). You tap “Watch a video to try,” watch a video ad, and then the draw animation plays.

  On 11 September 2026 I went through my real-device checklist and hit a wall: ads weren't being served yet, so I couldn't check 25 of the 163 items.

  The numbers are from my work log for 11 September 2026.

## Without an ad, you cannot check what follows

  Until the app passes review and ads start serving, my ad unit has nothing to show. The omikuji button just says “Preparing an ad…” and can't be tapped, so I couldn't test anything after it: the draw, the animation, the prize being applied, or entering a delivery address. That blocked 25 of the 163 items (15%) on the checklist.

## Use test ads only in developer mode

  Google publishes test ad units, and those always have an ad ready. I switch to them only in developer mode, so I can test the whole flow to the end on the same code path as production.

     | Production | Developer mode

      Banner | My ad unit | Google’s test unit

      Rewarded (video) | My ad unit | Google’s test unit

      Native | My ad unit | Google’s test unit

      App open | My ad unit | Google’s test unit

  Developer mode turns on only if you tap the version number 7 times, on a device with my device ID. Users never see it. The ad rules say test ads should only run on your own device, and this keeps it that way.

## Never hard-code prize names anywhere

  A related problem came up too. After I changed the omikuji prizes, I was told “some text is still the old one”. I change the prizes regularly, so this would keep happening.

  When I looked into it, the display side was fine:

- The prize list, the terms, and the result card all read the same single setting (lotteryConfig/publicStatus).

- When prizes change, “current” and “public” get written in one transaction, so they can't get out of sync.

- Whether a prize temporarily unlocks Pro features comes from its own field (perk), not from the prize name.

  The old text came from two places where I'd typed prize names in by hand:

- Three items on the real-device checklist (which is shown in the app), worded like “Medium luck says ‘ads hidden for 24 hours’”.

- The fallback text shown before the setting loads.

  I reworded the checklist so it doesn't name any prizes (“the prize names currently set in the admin page appear as they are”) and changed the fallback to “Prizes are being prepared”. I also added one item, “right after changing prizes, the prize list, terms and result card all show the new prizes,” which brings it to 164. Since the prizes keep changing, it helps to have the things to check every time in a single item.

  I left the old wording in the server’s defaults (used when no setting exists), because there the text and the effect go together: the “ads hidden” text matches the ad-free unlock. If I'd made only the text generic, users would get the unlock with nothing explaining it.

## What I learned

> Make a way to verify what you cannot verify; do not hard-code what changes.

- Anything that depends on an outside service, like ads, needs a test path. If you wait for real inventory, everything after it goes untested.

- Only developers should reach the test path. I lock it behind 7 taps and the device ID.

- Don't hard-code text that keeps changing. Read it from one setting and write it in one transaction.

- If two things go together, change both. The wording and the effect get updated at the same time.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/test-ads/).

  More in English

- All English pages (https://koshinstudio.com/en/)

- Toreca Dash (https://koshinstudio.com/en/works/torecadash/)
