# How bullet-hell patterns work: ring, aimed, rain, spiral and homing, with formulas and live demos

> The exact math behind ring, aimed (odd vs even), rain, spiral and homing bullet-hell patterns, from a real danmaku game, with live demos.

- URL: https://koshinstudio.com/en/notes/danmaku-patterns/
- Original (Japanese): https://koshinstudio.com/notes/danmaku-patterns/
- Published: 2026-11-07
- Author: Koshin (https://koshinstudio.com/en/about/)
- Site: Koshin Studio

  日本語版 (https://koshinstudio.com/notes/danmaku-patterns/)

Development log of Danmaku Maker / November 2026

  However complex a bullet-hell (danmaku) pattern looks, each piece is a short formula. Here are the formulas my danmaku game Danmaku Maker (https://koshinstudio.com/en/works/danmaku-maker/) really uses, each with a live demo you can play with. If you want to design bullet patterns or put them in your own game, this should help.

  The formulas are copied from the app’s bullet code (Simulation.swift and AdPatterns.swift in DanmakuCore). The demos run the same formulas ported to JavaScript. The ship follows your finger or mouse, and nothing can hit it. The small white circle on the ship shows the size of the game's hitbox.

## A pattern is an emitter and four numbers

  In Danmaku Maker, bullets come from an emitter, and a stage can have up to 16 of them. Each emitter is mostly defined by four numbers:

    Symbol | Meaning | Unit

      i | Interval between shots | seconds (0.05–2)

      c | Bullets per shot | count (1–36)

      v | Bullet speed | ×60 px/s (1–5)

      r | Angle (rotation, spread or swing, depending on the pattern) | degrees

  The field is computed at 360×540 and stepped every 1/120 s. On shot number k, bullet j (0 to c−1) leaves at angle θ with speed v × 60, and from then on it just flies straight (homing and a few others are exceptions). The shape of a pattern is decided almost entirely by how the angle is chosen at the moment of firing.

## Ring: evenly spaced around a circle

  This is the simplest pattern. It fires c bullets in directions spaced evenly around a circle.

  θ = 2π × j ÷ c + k × r°

  With r = 0 every shot points the same way, so the rings spread out as concentric circles. The demo fires 16 bullets once a second.

    Bullets
    Ring (16 bullets, no rotation)

  You dodge by slipping through a gap in the ring, and the more bullets there are, the narrower the gaps get.

## A rotating ring is not a real spiral

  If you set the ring's r to anything but 0, the whole ring turns by r degrees on every shot. Use a short interval (0.12 s) and only a few bullets (3), and the trails look like spiral arms.

    Rotation
    Rotating ring (3 bullets, every 0.12 s, turning 11°)

  Still, every bullet flies straight. The spiral look comes from the firing direction shifting a little each time. Danmaku Maker used to call this one “spiral” as well.

  Later I added a real spiral where the bullets themselves curve. For 8 seconds after firing, each bullet turns 30° per second, all in the same direction.

    Real spiral (bullets curve 30° per second)

  If you watch both, the rotating ring's arms straighten out as they travel and the real spiral's arms keep winding. You dodge them differently too. With the rotating ring you step into the gap between arms, and with the real spiral the arms sweep around at you.

  Changing the old “spiral” math would have changed how already published stages play. So I kept the old calculation as is, hid it from the editor, and added the real spiral as its own pattern.

## Aimed shots: odd and even counts need opposite dodges

  The emitter aims at wherever the player is when it fires, then spreads a fan of r degrees around that direction.

  b = atan2(player y − emitter y, player x − emitter x)
θ = b + (j ÷ (c−1) − 0.5) × r°

  An odd or even bullet count changes how you have to dodge:

- Odd (e.g. 5): the middle bullet (j = (c−1)÷2) has angle exactly b, so it flies straight at where you are now. If you stand still you get hit, so keep drifting sideways.

- Even (e.g. 6): with no middle bullet, where you are now is exactly a gap. Staying still dodges it, and a panicked move is what gets you hit.

    Aimed, odd (5 bullets)

    Aimed, even (6 bullets)

  Keep the ship still in the demos and you'll see the difference. If a stage mixes odd and even aimed shots, the player has to keep deciding whether to move or stay.

## Rain: scattered from the top of the screen

  Rain ignores where the emitter is. Bullets start at a random x along the top edge and fall almost straight down, off by at most ±0.15 radians (about ±8.6°).

  x = random × 360, y = −8, θ = 90° + (random − 0.5) × 0.3

    Rain (2 bullets every 0.25 s)

  It looks random, but the numbers come from a seed fixed per stage (mulberry32), so a given stage rains the same way for everyone. Without that, rankings would come down to luck.

## Sweeping fan: swinging around straight down

  The fan points straight down (90°) on average and swings left and right on a sine wave from one shot to the next. Its width stays at 0.5 radians (about 29°).

  center = 90° + sin(0.25 × k) × r°

    Swing
    Sweeping fan (swing 60°)

  A bigger number in place of the 0.25 in 0.25 × k makes it swing faster, and a bigger r makes it swing wider. The band of bullets ripples, and you dodge by reading which side it's swinging back toward.

## Homing: it only turns for the first 2.5 seconds

  A homing bullet turns toward the player every frame, but how far it can turn per second is capped (max(25°, 2 × |r|°)). It will only home for 2.5 seconds after firing, then it flies straight.

    Homing (3 bullets)

  If homing never stopped, bullets would circle the player until they hit, and a bullet you can't dodge just feels unfair. I settled on bullets that follow you but miss if you draw them in and sidestep, which still feels like a game.

## The hitbox is smaller than it looks

  In Danmaku Maker you are hit when the distance between a bullet’s center and the ship’s center is under 5.5 px (in code, distance squared under 30.25). Bullets are drawn with a 6 px colored radius, so a bullet that only brushes the ship visually doesn't count. Bullet-hell games usually make the hitbox smaller than the sprite, and that's why squeezing through gaps feels good.

  There's also a cap of 1,600 bullets on screen, and anything past that simply isn't fired. Phones can keep up at that count, and it's already enough to nearly fill the screen.

## Tips for designing patterns

- Shape comes from the firing angle. Ring, aimed and sweep each fit in one line.

- A rotating ring isn't the same as curving bullets. Both look like a spiral, but you dodge them differently.

- Pick odd or even aimed shots on purpose. Odd tells the player to move and even tells them to stay.

- Seed the randomness. The same stage should fire the same bullets.

- Put a time limit on homing. A bullet nobody can dodge isn't fun.

## Try building one

  Ring, aimed and rain can be built straight away in the free browser version of Danmaku Maker (https://koshinstudio.com/en/works/danmaku-maker/try/) (no sign-up). Once you clear your own stage, you can send it to a friend as a link. Spiral, sweeping fan, homing, flower, star, lasers, mines and plenty of others are in the iPhone and iPad app (https://koshinstudio.com/en/works/danmaku-maker/).

  Build bullet patterns in your browser (https://koshinstudio.com/en/works/danmaku-maker/try/)

  This is the English version of the original Japanese article (https://koshinstudio.com/notes/danmaku-patterns/).

  More in English

- All English pages (https://koshinstudio.com/en/)
