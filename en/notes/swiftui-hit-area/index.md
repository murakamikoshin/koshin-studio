# The same report for the third time: a SwiftUI button responded only on its text, and my two earlier “fixes” did nothing

> The “Won” and “Lost” buttons responded only on the text. Two earlier fixes (modifier order) did not work; I built the look inside a ButtonStyle and replaced six places. A mail-order article with coordinates had the same kind of root.

- URL: https://koshinstudio.com/en/notes/swiftui-hit-area/
- Original (Japanese): https://koshinstudio.com/notes/swiftui-hit-area/
- Published: 2026-10-17
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/swiftui-hit-area/)

Development log of the Toreca Dash app / August 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  In my app Toreca Dash, the screen where you log lottery entries has “Won” and “Lost” buttons. I got a report saying “the buttons only respond on the text; hard to use”.

  It was the third time that report had come in (20 July, 1 August and 27 August). I thought I'd fixed it twice already, and the commits even said “fix,” but it had never actually been fixed.

  I wrote this from my work log for 27 August 2026.

## The first two fixes did not work

  The first time I added .contentShape, and the second time I moved .buttonStyle(.plain). Neither helped, because the real problem was the order of the modifiers, and I still had it wrong.

  With SwiftUI’s Button("Won") { … }, the label is just the text. If you add .frame().padding().background() outside the button to make it look bigger, only the text still responds to taps. How big the button looks and how big the tap area is turned out to be two separate things.

## The fix: build the look inside a ButtonStyle

  When you build the look inside a ButtonStyle (the type that defines how a button is drawn), everything you draw becomes tappable. I made an ActionButtonStyle and swapped it in at six places: Won, Lost, Applied, enter announcement date, and “Apply” in two filters.

## Two similar items the same day

  Two other reports I handled that day came from the same kind of mistake.

- “Let me switch status in the deadline calendar.” I'd already added a badge, so I made tapping it toggle between “Applied” and “Not yet.” The catch was that the whole row was a Button, and a button inside it wouldn't respond. I switched the row to a tap gesture (contentShape + onTapGesture). Won and Lost don't toggle, because they're results you've recorded, and if a stray tap wiped one out there'd be no way to get it back.

- “Mailed, yet it has a location.” A Rakuten Books listing (they only sell by mail) had coordinates in Shizuoka. I had been detecting mail order only from the site prefix, so listings that came in through aggregators, with a different prefix, got past it. Now I check the store name as well. There was a second bug too: when a listing got switched to delivery, I didn't clear its coordinates and prefecture. With the prefecture still set, the area filter hid it from users in other prefectures, so a mail order listing only showed up for people in Shizuoka.

## What I learned

> Before writing “fixed”, search for the same shape elsewhere.

- If the same report comes in twice, suspect the fix. A commit that says “fix” doesn't mean it worked.

- How big a button looks and where it responds can differ. Drawing it inside a ButtonStyle lines them up.

- Check every screen for the same pattern. I grep for code written the same way and fix all of it at once.

- Keep stray taps away from records you can't undo. Only “Applied” toggles.

- When I change a value, I fix the values tied to it. Switching to delivery should also clear the coordinates and prefecture.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/swiftui-hit-area/).

  More in English

- All English pages (https://koshinstudio.com/en/)

- Toreca Dash (https://koshinstudio.com/en/works/torecadash/)
