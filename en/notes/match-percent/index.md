# “80% was chosen over 82%”: the quiz’s match percentage disagreed with its ranking

> An anime quiz’s match percentage used a different yardstick from its ranking. With the old display, 35 to 40% of 1,000 synthetic respondents saw a reversed top 3.

- URL: https://koshinstudio.com/en/notes/match-percent/
- Original (Japanese): https://koshinstudio.com/notes/match-percent/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/match-percent/)

Development log of the Anime Type Diagnosis / October 2026

  At the end, the Hardcore Anime Type Diagnosis (https://koshinstudio.com/en/works/shindananime/) shows “the one anime of fate” and two runners-up. Each one comes with a number like “match 82%.” For a while that number disagreed with the ranking, so you could get “a title at 80% was chosen over a title at 82%.” I went back and measured how often that happened, and this is the write-up.

## The number and the ranking were measured differently

  The quiz measures your taste on 6 axes and works out a “closeness” (cosine similarity) for each title. Closeness alone doesn't decide the final order, though. Titles are sorted by closeness × 0.82 plus the title’s rating (stars), popularity, era and taste elements (total).

  The match percentage on screen, on the other hand, came from closeness alone. So the order used the total while the display used closeness. A title could come first on the total and still have lower closeness than the one in second, and then the screen would say “1st 80%, 2nd 82%.”

## The fix

  On September 25, 2026 I switched the percentage to come from the same total that sets the order. That day I also fixed a smaller contradiction: when an axis bar sat at exactly 0, it still said “leans X 50%,” which claims a lean that isn't there. Now the lowest it shows is 51%.

## How often did they disagree?

  The commit from back then doesn't record how often it happened, so I measured it with the same 1,000 synthetic respondents (answering all 50 questions) as in the 12-question article (https://koshinstudio.com/notes/shindan12/) (in Japanese). For the top 3 titles I compared how the screen would look under each display method:

- Old: integer % computed from closeness.

- Middle: integer % computed from total.

- Now: % to one decimal place computed from total.

  I counted a “Reversal” when 1st place showed a lower % than 2nd or 3rd, and a “Tie” when 1st and 2nd showed the same %. I ran it with small (0.3), medium (0.5) and large (0.8) answer noise.

    Display | Answer noise | Reversal | 1st and 2nd tied

    Old (closeness, integer) | Small | 40.3% | 14.1%

    Medium | 37.7% | 15.3%

    Large | 35.1% | 15.3%

    Middle (total, integer) | Small | 0.0% | 31.7%

    Medium | 0.0% | 30.1%

    Large | 0.0% | 27.7%

    Now (total, one decimal) | Small | 0.0% | 3.6%

    Medium | 0.0% | 3.9%

    Large | 0.0% | 3.8%

  With the old display, the top three were shown in reversed order for 35 to 40% of respondents. That works out to roughly 2 in 5 people seeing their top pick scored below a runner-up.

## The fix caused a new problem

  Using the total brought reversals down to 0%. With whole-number percentages, though, the share where 1st and 2nd look like the same % went up to around 30%. The titles near the top tend to have close totals, and rounding to integers wipes out the gap so they land on the same number.

  I changed the display to one decimal place (like 99.6%), and ties fell to about 4%. They don't hit 0% because sometimes the totals really are less than 0.1% apart.

## Limits of this measurement

- The respondents are synthetic. Real people won't answer the same way.

- “Old” is a reconstruction: today’s ordering with the old display method applied. I didn't run the code from back then. Ratings and taste boosts had no cap at that point, so the real numbers may have been different.

- This only checks whether the display agrees with the ranking. Whether the ranking suits the person is a separate question I didn't measure.

## What I learned

> Make the number you show from the same yardstick you used to sort.
  Obvious when you say it, but as I added more to the calculation, only the order got updated and the displayed number stayed on the old formula. The other lesson is that rounding can erase a difference in rank. When the gaps are small, showing one more digit is enough to make the order visible again.

  The numbers in this article were measured on October 8, 2026 with 1,000 synthetic respondents (random numbers fixed). The commit record of that time is September 25, 2026.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/match-percent/).

  More in English

- All English pages (https://koshinstudio.com/en/)
