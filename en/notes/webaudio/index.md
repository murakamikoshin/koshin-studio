# I could not listen, so I measured the waveform: building Japanese instruments with WebAudio for Sushi Stack

> A browser game with no audio files: koto, taiko and gong synthesized with WebAudio. I could not listen, so I set volume by measuring waveform peaks.

- URL: https://koshinstudio.com/en/notes/webaudio/
- Original (Japanese): https://koshinstudio.com/notes/webaudio/
- Published: 2026-10-09
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/webaudio/)

Development log of Sushi Stack / October 2026

  The sound of Sushi Stack (https://koshinstudio.com/en/works/) doesn't use any audio files. The Japanese instruments are synthesized live with the browser’s audio API (WebAudio). The catch was that I couldn't listen to anything while building it, so I measured the waveforms and set the volumes from those. The numbers below are the ones recorded in my commits.

## Why no audio files

  The game ships as a single file and works offline, and external libraries or audio files would break that. So I built the koto (plucked), taiko, hyoshigi (wooden clappers) and kane (gong) out of WebAudio nodes and wrote the music in the yo scale, a Japanese pentatonic scale.

- BGM: a look-ahead scheduler plays it in eighth notes. It gets fuller in four steps as the tub fills, adding more taiko the closer you are to losing.

- Sound effects: they get more layered and heavier in this order: merge, chain, otoro, spiny lobster / golden, golden with golden.

- Ranking up or beating your best score plays a short celebration phrase. There's a button to turn sound off, and the device remembers it.

## I cannot listen, so I measure the waveform

  Normally you'd balance volume by ear, but I had no way to hear the output. Instead I ran the same synthesis functions through OfflineAudioContext, which only renders, exported each sound as a waveform, and measured its peak amplitude.

  Here's where things started:

- The jackpot sound peaked at 1.18. Anything over 1.0 clips and distorts.

- The merge sound peaked at 0.072, so quiet the BGM drowned it out.

  After tuning, the effects step up neatly from just below the BGM peak of 0.179.

    Sound | Peak

    BGM (reference) | 0.179

    Merge | 0.16

    3-chain | 0.48

    Otoro | 0.49

    Golden | 0.85

    Jackpot | 0.81

  The distortion is gone, and the numbers confirm that bigger rewards get louder sounds. What this method can't tell me is whether it actually sounds nice.

## I re-drew the ranks from measurements, too

  That same day I went over the rank thresholds. I ran auto-play 12 times and looked at the scores:

    Mode | Score range | Moves placed

    Omakase | 12,532 to 22,413 | 172 to 267

    Menu | 20,992 to 46,395 | 171 to 306

  Under the old thresholds (legend = 30,000 points), auto-play with no strategy at all made the top rank. I raised them past that (0 / 4,000 / 10,000 / 18,000 / 30,000 / 50,000 / 85,000), and since Menu scores run about 1.8 times higher, I scaled its thresholds by the same amount. Auto-play now tops out at “journeyman” in both modes, and head chef and above take real skill.

  The next day I ran 120 games to see how the ranks spread out (apprentice 6%, journeyman 32%, head chef 40%, master 14%, legend 8%). Auto-play plays better than most people, so it never lands in the bottom two ranks; those are there for human players.

## I also changed how chains are shown

- Omakase now gets the chain bonus too, which nearly doubles the score under the same conditions.

- 3-chains happened over 20 times a game, so announcing them meant nothing. The big notice in the middle of the screen now starts at 4-chain; 2- and 3-chains just get floating text and a sound.

## What I learned

> Even if you cannot listen, you can measure.

- When I can't judge something by feel, I use numbers. The audio balance and the ranks both came from measurements.

- Measuring something isn't the same as checking it. A waveform shows distortion and which sound is louder, but not whether it sounds good.

- Throw something at a threshold that ought to fail it. If auto-play with no strategy can hit the top rank, the threshold isn't doing its job.

  The numbers in this article come from my commit record (September 7 and 8, 2026). The sizes of the pieces changed after those days (the conger eel article (https://koshinstudio.com/notes/anago/), in Japanese), so the current score ranges and thresholds differ from what is written here.

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/webaudio/).

  More in English

- All English pages (https://koshinstudio.com/en/)
