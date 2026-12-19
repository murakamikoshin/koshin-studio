# A function named “load from iCloud if newer” compared nothing: a 20-record history could become 1

> The iCloud sync function never checked whether data was newer and replaced everything. A fresh device with an empty state could overwrite another device’s 20 records with 1. I added update-time comparison and never overwrite with empty.

- URL: https://koshinstudio.com/en/notes/icloud-overwrite/
- Original (Japanese): https://koshinstudio.com/notes/icloud-overwrite/
- Published: 2026-10-17
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/icloud-overwrite/)

Development log of the Toreca Dash app / August 2026

  Toreca Dash ended its service on November 22, 2026. It is no longer available on the App Store. This article stays up as a development log.

  My iPhone app Toreca Dash has a record of applications that users build up themselves: which lotteries they entered and how they turned out. People type it in by hand, so if it's lost there's no getting it back.

  On 23 August 2026 I went through a file I hadn't reviewed yet (1,076 lines) and found a path where this record could vanish entirely. The bug came from code that trusted a function's name.

  Written from my work log of 23 August 2026.

## The name says “if newer,” but nothing gets compared

  The function that syncs with iCloud was called loadFromICloudIfNewer, meaning “load from iCloud if it is newer”. The body never checked whether anything was newer, though. Any time iCloud changed, it replaced everything with that content.

  Here's how that can go wrong:

- Device A has 20 records (and so does iCloud).

- The app is freshly installed on device B. iCloud's first sync runs in the background, so right after launch the records can be empty.

- Someone adds one record on device B, and saving it overwrites iCloud with [1 record].

- Device A receives the change notice and goes from 20 records to 1 (19 lost).

  The code also had an export/import feature whose comment said it was “to prevent all data vanishing when you change phones”. So whoever wrote it knew this part was fragile.

## How I fixed it: compare update times and refuse empty overwrites

- Both the device and iCloud now store an update time (entriesUpdatedAt), and the app imports only when the other side is newer. The function finally does what its name says.

- Old data that has no timestamp yet is covered too: the app will always prevent overwriting with empty content.

- The first restore on a new device takes over iCloud's timestamp.

## What I learned

> A function's name can promise something its body never does.

- I read the body now, whatever the name says. “IfNewer” compared nothing.

- I'm extra careful with writes to data that can't be recovered. Records people typed in by hand don't come back.

- “Empty” is a dangerous value. Refusing to overwrite with empty is my last safety net.

- First sync is asynchronous. An empty list right after launch doesn't mean there's no data.

- Unreviewed files deserve a read. The big old ones hide the most.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/icloud-overwrite/).

  More in English

- All English pages (https://koshinstudio.com/en/)

- Toreca Dash (https://koshinstudio.com/en/works/torecadash/)
