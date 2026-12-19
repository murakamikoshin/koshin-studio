# Python splitlines() breaks JSONL: the culprit was U+2028, an invisible line separator

> Python splitlines() broke a JSONL file because 2 of 7,247 records contained U+2028 (LINE SEPARATOR). Why it happens and the one-line fix: split on the newline only.

- URL: https://koshinstudio.com/en/notes/u2028/
- Original (Japanese): https://koshinstudio.com/notes/u2028/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/u2028/)

Development log of the Anime Type Quiz / October 2026

  While building the data for the Anime Type Quiz (https://koshinstudio.com/en/works/shindananime/), I ran into a bug where the JSON broke. The culprit was splitlines(), which I'd always thought of as a boring, harmless function.

## What broke

  The quiz data comes from Filmarks and is stored in data/filmarks_works.jsonl. JSONL has one JSON object per line, so you read it by splitting it into lines and handing each one to json.loads. My first version in Python looked like this:

  for line in path.read_text(encoding='utf-8').splitlines():
    r = json.loads(line)
  When a synopsis contained U+2028 (LINE SEPARATOR), though, the line got cut in half. json.loads then received JSON that stopped partway through a string, and it failed.

## What U+2028 is

  U+2028 is the Unicode “line separator” character, and it looks a lot like a newline. JSON allows it unescaped inside a string, and json.dumps(..., ensure_ascii=False) writes it out as is.

  The trouble was in how I read the file. Python’s str.splitlines() splits on \n, and also on other Unicode line boundaries like U+2028, while split('\n') only splits on \n.

  s = json.dumps({"a": "x\u2028y"}, ensure_ascii=False)
len(s.splitlines())   # 2  (one line splits in two)
len(s.split('\n'))    # 1
  Give either half to json.loads and you get Unterminated string, which is exactly what the short example above shows.

## The numbers in the real data

  I counted the lines in the current data file both ways.

    How it is split | Number of lines

    split('\n') (real newlines only) | 7,247

    splitlines() | 7,255

  That's a gap of 8, and the file has exactly 8 U+2028 characters, all in the entries for 2 works. Two works out of 7,247 (under 0.03%) were enough to make the whole file unreadable.

## The fix

  It was a one line change:

  - for line in path.read_text(encoding='utf-8').splitlines():
+ for line in path.read_text(encoding='utf-8').split('\n'):
  I added a comment so I won't be confused later: the JSONL writer only ever uses \n between records, so the reader should only split on \n.

## Why it is hard to notice

- It's invisible. Depending on the editor, U+2028 shows up as a newline or a space, so you won't spot it by reading the synopsis.

- It's rare. Only 2 of 7,247 works had it. With a small test sample you might never see it; it only shows up once you've fetched the full dataset.

- The writer did nothing wrong. Everything in the file is valid JSON. The reader just had a different idea of what counts as a “line.”

## One more fix from the same day

  The same commit fixed another bug with characters that look the same but aren't. When I matched titles, Annict’s ＜物語＞ (full-width angle brackets) and Filmarks’s 〈物語〉 (Japanese angle brackets) didn't match, even though it was the same work. NFKC normalization converts the full-width ＜＞ to half-width but leaves 〈〉 alone, so I strip both kinds out of the string before comparing.

  Both bugs came from trusting how a character looked.

## What I learned

> A function I used “for newlines” had a wider idea of newlines than I assumed.
  Don't read JSONL with splitlines(). Split on whatever separator the writer used (\n), or use for line in f:, which only splits on \n. I'm noting it here for the next time the data grows.

  The numbers here come from recounting the data file on October 7, 2026.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/u2028/).

  More in English

- All English pages (https://koshinstudio.com/en/)
