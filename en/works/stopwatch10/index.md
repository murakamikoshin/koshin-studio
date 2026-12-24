# Stop at exactly 10 seconds!

> A free browser game: press start and count ten seconds in your head, with no numbers or sound on screen. Three modes, millisecond precision, and a fair daily ranking.

- URL: https://koshinstudio.com/en/works/stopwatch10/
- Japanese page: https://koshinstudio.com/works/stopwatch10/
- Play / use: https://koshinstudio.com/play/stopwatch10/
- Made by: Koshin Studio (https://koshinstudio.com/en/about/)

      Press start and count ten seconds in your head.
Stop when you think it is time.

      Play now (free) (https://koshinstudio.com/play/stopwatch10/)
      Free, no install or signup. The screen text is Japanese, but it is just a button and numbers

  3attempts per game3modes0.001second precision

## Ten seconds with no ticks and no sound

    The screen shows no numbers or ticks and plays no sound. Nothing moves between pressing and stopping, so all you have is your sense of time.

    You stop three times and see your error from the target. Some people are off by 0.5 seconds, and some stop within 0.02. It is shown per attempt instead of as a total, because that makes it easier to see how far off you were. The best single attempt of the three is also kept. The average is closer to your real skill, and the best single attempt has some luck in it.

## What makes it different

-

### Nothing on screen moves
While you count there are no numbers, ticks or sound, and nothing blinks or animates. You only have your sense of time.

-

### Scored per attempt
Stop three times and see your error. It is shown per attempt, so it’s easy to see how far off you were.

-

### Three modes
Ten seconds with no hint, ten seconds with the clock shown for the first three, and one shot at 100 seconds.

-

### Fair on every device
Browser clocks differ in precision by device, so results stop at three decimals and every device is on equal terms.

    Nothing on screen moves.
You count the seconds.

## How to play

- 1

### Press start
From that moment the screen does not move at all.

- 2

### Count in your head
One, two, three. Nothing on screen helps you.

- 3

### Stop at ten
See your error per attempt and your best of three.

## Why three decimals

    Browser clocks differ in coarseness by device. performance.now() is deliberately made less precise as a Spectre countermeasure: Chrome in 5 µs steps, Safari and Firefox in 1 ms steps.

    If six decimals were shown, a device with a coarser clock would more often end in 000 and gain an advantage. In a game about being “exact,” the luck of your device would decide the ranking. So I cut results at three decimals, which puts every device on equal terms.

## Nothing moving

    While building it, I once put a blinking lamp in the display. It became a stand-in metronome. If something flashes at 1 Hz where you can see it, you can count along with it, and then it is no longer a game about counting in your head.

    Now nothing moves on a cycle while the timer runs. Buttons don’t pulse, nothing blinks, and there is no animation. The screen stays still from the press until you stop.

## How it is made

    The whole thing is one HTML file with no external libraries. The digits are drawn as SVG polygons in a seven-segment shape, so it needs no font either. The sound effects use no audio files and are generated on the spot.

    The stop time is taken from event.timeStamp of pointerdown, because waiting for click adds extra delay. Your records are kept on your device for each mode.

## FAQ

      Is it free?Yes. No install and no signup. Records are kept on your device for each mode.

      Why only three decimals?Browser clocks are coarser on some devices. Showing six digits would favor coarse clocks, so results are cut at three.

## How far off is your ten seconds?

    Free. It starts the moment you open it.

    Play now (free) (https://koshinstudio.com/play/stopwatch10/)

  日本語版 (https://koshinstudio.com/works/stopwatch10/)
