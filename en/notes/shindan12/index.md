# What changes when an anime quiz goes from 50 questions to 12?

> A 50-question anime quiz now gives a result after 12. Measured with 1,000 synthetic respondents: the type mostly matches, but the single recommended title changes a lot.

- URL: https://koshinstudio.com/en/notes/shindan12/
- Original (Japanese): https://koshinstudio.com/notes/shindan12/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/shindan12/)

Development log of the Anime Type Diagnosis / October 2026

  The Hardcore Anime Type Diagnosis (https://koshinstudio.com/en/works/shindananime/) has 50 questions in total. People told me that was too long, so I made it possible to get a result from just the first 12 questions. The other 38 are there if you want to keep going.

  A shorter quiz is bound to change the result somewhat, and I wanted an actual number for how much instead of a guess.

## How the 12 were chosen

  The quiz measures taste on 6 axes (worldview, aftertaste, structure, subtaste, visuals, viewing style), and the 12-question version takes 2 questions from each axis, 12 in total. The result is calculated the same way as with 50. Unanswered questions just don't count.

  The 50 questions are 18 on the 6 axes, 2 on image quality and era, and 30 on taste elements (romance, horror, robots and so on). The 12-question version skips the last two groups (era and taste elements), so they have no effect on the order of titles.

## How I measured: 1,000 synthetic respondents

  Getting real people to answer both 12 and 50 questions takes time I didn't have, so I used synthetic respondents. To be clear from the start, the numbers below don't come from real people.

- Each respondent gets a “true taste”: a random number from −1 to +1 for each of the 6 axes, era and the 30 taste elements.

- Their answer to each question is that true taste plus some noise, rounded to 5 levels (leans A, slightly A, neither, slightly B, leans B).

- I run those answers through the same code as the real app (logic.js), once with only 12 questions and once with all 50.

  I do not know how big the noise really is. People answer a bit differently even in the same mood, so I tried three levels: small (0.3), medium (0.5) and large (0.8). I used the 6,074 titles that have enough data on the axes.

## With 12 questions the type mostly matches

  First I checked whether the 6-letter type code comes out the same with 12 and 50 questions.

    Answer noise | All 6 letters match | Match per letter

    Small (0.3) | 75.6% | 94.7 to 96.1%

    Medium (0.5) | 60.8% | 90.9 to 93.7%

    Large (0.8) | 43.2% | 85.5 to 87.6%

  Letter by letter, more than 90% land on the same side even with medium noise. Getting all 6 letters to match is harder, since it has to be right six times in a row, and 90% six times over is only a little over half.

## The “title of fate” changes a lot

  The “title of fate” shown at the end is another story, because it's one pick out of 6,074 titles.

    Answer noise | Same single title | Any of the top 3 in common

    Small (0.3) | 21.7% | 63.4%

    Medium (0.5) | 15.7% | 52.7%

    Large (0.8) | 12.4% | 39.9%

  The title shown with 12 questions comes first with 50 questions for about 1 person in 5 to 8. With medium noise, about half share at least one title in the top 3.

## Where does it start changing?

  I wanted to see if the 30 taste-element questions were the whole reason. So I added a step between 12 and 50 with 18 questions on the 6 axes only (no taste elements or era) and compared the top title (medium noise, 600 respondents).

    Compared | Same single title

    12 and 18 (axes only) | 33.8%

    18 and 50 | 27.5%

    12 and 50 | 15.0%

  Just adding 6 axis questions before adding taste elements changes the single title for 2 in 3 people. When you're picking one out of 6,000, a small change in input reshuffles the order. The taste elements weren't the problem.

## Is 50 questions really closer to the right answer?

  Since this setup knows each respondent’s true taste, the title picked from that taste can serve as the correct answer. I checked how often 12 and 50 questions land on it (medium noise).

     | Same as the correct title | In the correct top 3

    12 questions | 8.2% | 14.9%

    50 questions | 14.3% | 28.5%

  50 questions is about 1.7 to 1.9 times closer to the correct answer. With small noise, the difference is 17.9% to 29.0% (single title) and 29.0% to 52.6% (top 3). So the other 38 questions do help, but even with all 50, hitting the exact title only happens a little over one time in ten.

## Limits of this measurement

- The respondents are synthetic. Real tastes aren't spread out like random numbers, and real people are noisy in other ways.

- The noise size is a placeholder. I do not know the real value, which is why I tried three.

- The “correct answer” is correct on the quiz’s own yardstick. I didn't measure whether the person would actually love it.

- I only measured whether the results match, not whether the quiz is fun.

## What I learned

> The type holds up in the short version, while the title of fate moves around every time you add questions.
  These numbers fit the current setup, where you get a result at 12 and the rest is optional. If you only want to know your type, 12 questions are enough, and only those who want a more accurate single title need continue. I think the result screen should say that.

  What I'd really like is data from real people: show the same person both the 12-question and the 50-question result and ask which one feels right. If I get to that, I'll write it up next.

  The measuring script is in the quiz’s repository. The random seed is fixed, so you'll get the same numbers if you run it.

  Take the quiz (https://koshinstudio.com/app/shindananime/en/)About the quiz (https://koshinstudio.com/en/works/shindananime/)

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/shindan12/).

  More in English

- All English pages (https://koshinstudio.com/en/)
