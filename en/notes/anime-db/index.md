# From 16,177 titles to 6,091: how the anime quiz database was built by dropping over 60%

> An anime quiz picks from about 6,000 titles. Where they came from, the criterion that cut 62.3% of 16,177, what remains, and the biases of the method.

- URL: https://koshinstudio.com/en/notes/anime-db/
- Original (Japanese): https://koshinstudio.com/notes/anime-db/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/anime-db/)

Development log of the Anime Type Diagnosis / October 2026

  The Hardcore Anime Type Diagnosis (https://koshinstudio.com/en/works/shindananime/) picks your “one anime of fate” from a database of more than 6,000 titles. I went back through the repository's commits and the current numbers to see where those 6,000 came from and how they got narrowed down.

## Three sources

- The title list from Annict (an anime tracking service): 15,971 entries.

- Anime listed on Filmarks (a movie and anime review service): 7,247 entries.

- My own list of classics: about 500 titles.

  Duplicates get merged, which leaves 16,177 entries. From there I keep only the ones the quiz can actually use.

## The criterion for keeping: “clues to place it on the axes”

  The quiz rates every title on 6 axes (worldview, aftertaste, structure, subtaste, visuals, viewing style) and picks the one closest to your answers. For that, each title needs enough clues to place it on those axes.

  I estimate the clues by counting words that show up in reviews. The review text itself isn't stored, only the word counts. Negative or negated phrases like “the animation collapsed” or “I did not cry” don't count, and something like “god-tier animation” isn't counted twice. The result is a “richness of clues” score from 0 to 1, and anything under 0.25 is dropped.

  By default I also leave out sequels of TV series and spin-off movies (Doraemon or Conan movies, for example). Original standalone films stay in.

     | Count | Share

    Titles after merging | 16,177 | 100%

    Dropped for too few clues | 10,086 | 62.3%

    Kept (the database) | 6,091 | 37.7%

  Over 60% of titles were dropped for not having enough clues. The quiz also skips titles that sit near neutral on every axis (absolute value 0.15 or less), which takes out 17 more, so it really works with 6,074 titles.

## What the remaining 6,091 look like

  I built the data on September 25, 2026, and counted it again on October 8.

    Source | Titles

    Listed on both Annict and Filmarks | 4,354

    Filmarks only | 1,077

    Annict only | 619

    My classics list only | 41

    Richness of clues | Titles | Share

    0.8 or more (plenty) | 3,388 | 55.6%

    0.6 to 0.8 | 639 | 10.5%

    0.4 to 0.6 | 1,148 | 18.8%

    0.25 to 0.4 (barely) | 916 | 15.0%

  The median richness is 0.92, but 15% only just scraped through, and the axis values for those titles are shakier than the rest.

    Decade of broadcast | Titles

    2020s | 2,591

    2010s | 1,996

    2000s | 926

    1990s | 291

    1980s | 166

    1970s | 83

    1960s | 20

  Titles from 2000 on make up 90.5%. My guess is that older shows get fewer words in reviews and so have a harder time passing (I haven't confirmed this). 5,632 titles (92.5%) have an image.

## Weak points of this method

- It favors new titles that people talk about a lot. More words in reviews means a better chance of staying, so older or less discussed shows tend to fall out. The quiz asks a decade question that sets how much to weigh down older titles, but the pool already leans new before that.

- Counting clues measures how much people said, not what the show is like. Guessing 6 axes from word counts is rough.

- The data is frozen at the date it was made. New shows need adding every season.

## What I learned

> The “6,000 titles” are mostly what was left of 16,000 after I kept only the ones with enough clues.
  It'd be easy to claim the quiz “covers all anime,” but more than 60% got dropped for lack of clues. Writing down how many I dropped and what it took to stay feels like the honest way to present it.

  The numbers in this article come from the quiz’s data (made on September 25, 2026 and recounted on October 8). Titles, review contents and rating scores are not included.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/anime-db/).

  More in English

- All English pages (https://koshinstudio.com/en/)
