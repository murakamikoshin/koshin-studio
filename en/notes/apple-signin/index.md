# Firebase Auth: force-quitting the app created anonymous accounts in bulk (waiting for currentUser to restore)

> Force-quitting the app made Firebase create a new anonymous account each launch: 17 of 19 users were throwaway. Cause: reading currentUser too early.

- URL: https://koshinstudio.com/en/notes/apple-signin/
- Original (Japanese): https://koshinstudio.com/notes/apple-signin/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/apple-signin/)

Development log of Torecadash / October 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  A user of my iOS app Torecadash reported: “once I kill the app, it asks me to sign in with Apple again.” When I dug in, 17 of the 19 users turned out to be anonymous accounts that were created and then abandoned. The culprit was a single line that checked sign-in right after launch. This comes from my handover notes and the commit record (August 14, 2026).

## The symptom

  It only happened when someone swiped the app away to fully quit it and then opened it again. Going to the home screen and back didn't cause it.

## Looking at the real data

  I opened the Authentication user list in the Firebase console:

    Users | Count

    Total | 19

    Signed in with Apple | 2

    Throwaway anonymous accounts (created and last signed in on the same day) | 17

  Ten of the 17 came from August 13 alone. Every time the app started from scratch, it made another anonymous account.

## Cause: reading something that had not been restored yet, synchronously

  Right after launch, the app looked at Auth.auth().currentUser immediately, and if nobody was signed in, it made a new anonymous account.

  The problem is that, as Firebase's own docs say, right after launch currentUser is not guaranteed to be restored from the Keychain yet. If the restore is slow, it looks like nobody is signed in, so the app makes a new anonymous account just before the existing Apple sign-in comes back. Classic race condition.

  It only happens on a cold start. Coming back from the background doesn't initialize Firebase again, so the race never comes up. That lined up exactly with the report.

## The fix

- Stop checking synchronously. You know the restore is done at the first call of the state listener (addStateDidChangeListener), so that's the only place the app decides now.

- Add one safety net. At launch, the account code (AccountStore) now checks the real state on the server with reload(), fixes any mismatch with what it has stored locally, and writes a diagnostic log.

## One more thing I found

  While looking into this, I found out that Sign in with Apple had never once worked on a real device since I built it on August 7.

- The first error said the sign-in provider configuration couldn't be found. I'd never turned on the Apple provider in the Firebase console.

- Once I turned it on, I got a new error saying the credential was already linked. An attempt from before I enabled it had actually gotten partway through, so the Apple ID was already linked to the anonymous account on that device. The app showed an error, but the user was really signed in, so I changed it to count that as success.

## What I have not verified

  This change is on the iOS side, so I can't confirm it works on a real device until it's in TestFlight. My notes say the first thing to check is that the Apple link survives force-quitting and reopening several times. As of writing, there's no result for that in the record.

## What I learned

> Right after launch, the app's state hasn't settled yet.

- “Not restored yet” and “nothing there” are different. Decide it's nothing without waiting, and you end up making a new one.

- Real data shows the symptoms. One look at the console showed 17 throwaway accounts. Trying to reproduce the sign-in vanishing on my phone would have taken much longer.

- If something never worked, there's no record of it working. What tipped me off was that not a single registered account had any Apple information.

  This article summarizes my hand-over notes and the commit record (August 14, 2026).

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/apple-signin/).

  More in English

- All English pages (https://koshinstudio.com/en/)
