# Themes: a ride, an area or the whole park dressed for a feast

Designed and tried on the sketch of the pixel park, 2026-12-24; the code of it is in [`reference/themes/`](reference/themes/README.md). **The owner chose: Christmas, Chinese New Year and Halloween are all in version 1.** The packages are TH1 to TH3 in [plan.md](plan.md). The room in models, palette and save is in [architecture.md](architecture.md) section 4, "Room for themes". Say "theme" in code; on screen the button is "Feest" (party).

## 1. What the child does
- One button, **Feest**, beside rides and stalls. It opens a row of themes, each with a picture and its name, and "Zonder" (without).
- Pick a theme, then tap: **a ride or stall** dresses that one; **the grass** dresses that whole area; the button **Heel het park** dresses everything.
- Everything is free, on any day of the year. The button is on the free island from the start, and in the own park from day 7, so that no day brings two new things ([onboarding.md](onboarding.md)). A theme never goes away by itself and never has to be earned.
- The largest wins last: dressing an area also changes the rides in it, dressing the park changes everything. A child who taps "whole park" expects the whole park. Undo brings every single choice back.
- "Zonder" on one ride in a dressed park keeps that ride plain.
- What the child painted itself stays saved underneath and comes back.
- **No date is ever a reason.** No theme that is only there in December, no reminder, no countdown. At most Pip wears a hat in December and the matching theme lies first in the row. That is all the calendar may do.
- A theme changes nothing in the day: nobody gets happier, no wish asks for it. Checked on the sketch: the worked-out day of the full park is identical with and without each theme.

## 2. How a theme is made
Three layers, so that a new ride gets every theme without extra work.

| Layer | What | Costs |
| --- | --- | --- |
| Colour | Rows of the palette: rides and stalls, petals, leaves (two for autumn, so a wood is not one colour), land. Rails and supports of a coaster | Nothing but the row |
| Hung | 13 to 15 small pieces per theme, on the fixed points | One small sheet per theme, one list to draw |
| New | One great piece in place of the fountain, a hat or lantern, something that falls, colours of the fireworks and lamps | In the same sheet, the rest is numbers |

**The pieces** are the same in every theme: `cord`, one to three lights, `hang` (what hangs from each hook), `top`, `hub` (heart of a wheel, middle of the gate), `post`, `foot0`, `foot1`, `lamp`, `rim` (round a flower bed), `hat`, `pip`, `giant`, `wonder`. Whoever makes a theme fills in this list and the rows.

**The points** of a ride are `rim`, `top`, `front`, `post`, `foot`, `head`.
- A ride with a roof: a string round the rim, something on top, two things on the ground.
- A ride without a roof gets posts at the corners of its own lot with strings over the left, the back and the right. **The front stays open**, or the string hangs before the faces of the riders.
- A coaster: rails in the colour of the theme and a light on every second piece of track, by turns left and right.
- A tree: lights in a spiral on the side we see, or three lanterns.
- Everything on the ground stands inside the outline of the thing itself, so nobody's way changes.

**Snow has no pictures.** The shader makes what grows white where it faces up. What is built has snow only along the top of its outline, so that stripes stay whole and a floor under a roof stays as it is. Snow drifts over the edges of the paths. A feast without snow lets petals or leaves lie along the paths in the same way.

**Light.** Only when the whole park wears the theme, the light changes colour: by day a breath, in the evening a dark of its own, so that the lamps and strings win: blue on the snow at Christmas, plum for Chinese New Year, violet with the glow of a moon for Halloween. The pieces of a theme may also glow further and stronger (`glow`). The sun stays the sun of the game.

## 3. The first three

| | Christmas | Chinese New Year | Halloween |
| --- | --- | --- | --- |
| Rides | Red and white, green and white | Red and gold | Orange and cream, purple and white |
| Ground | Snow, paths stay readable | Grass with blossom | Autumn grass with leaves |
| Trees | Snow, coloured lights | Pink blossom, lanterns | Orange, yellow, red |
| Strings | Fir with bows and lights | Gold cord with red lanterns | Lights and small pumpkins |
| On the ground | Fir tree, presents, snowman | Mandarin tree in a pot, lantern on a stand | Pumpkins, friendly ghost |
| Middle of the park | Tall fir with presents | Blossom tree with lanterns | Large laughing pumpkin with a hat |
| Visitors, about half | Red hat | Small lantern in the paw | Pointed hat |
| Pip and the elephant | A hat each | A lantern on Pip's flagpole and a big one on the elephant's tower; nothing on their heads | A hat each |
| Falls | Snow | Blossom, a little | Leaves, a little |
| Rises in the evening | Nothing | Nothing | Little ghosts |
| Fireworks | White, red, green, gold | Red, gold, pink | Orange, purple, green |

In calm mode nothing falls and nothing rises.

**Readable without colour.** In grey the three differ by shape: star and fir tree, round lantern and blossom tree, pumpkin and pointed hat. In each, the paths stay apart from the ground in grey (test).

### The evening
The evening is where a feast shines, so light gets the most care. All of this also suits an ordinary evening.
- **Every lamp has a halo.** The picture says itself which pixels are a lamp: the sprite shader writes it into the alpha of the drawn park. One small picture (a quarter of the width and height) keeps only those pixels, is made soft in two passes, and is added when the park is enlarged, in 16 steps so that it stays pixel art. The cost is the same for ten lamps or ten thousand: three drawings and 0.45 MB at 1024x768.
- **Only true lamps.** On the sketch a yellow chick has the colour of a lamp and shone too. A picture has to say that its lit colour is a lamp.
- **Lanterns and pumpkins light from inside:** a lamp picture is a little warmer in its middle.
- **The great piece in the middle is the brightest thing in the park.** In Christmas the glow on the snow is held back a little for it; snow makes every lamp twice as bright.
- Halloween's grass gets bluer green in the evening. With the light of the evening it became flat brown.
- **Fireworks:** two of three rockets open into the shape of the feast: a star, a blossom, a laughing pumpkin. The others, and those of an ordinary evening, are two rings. The shape stands still for a moment, then the sparks fall, twinkle and fade, each at its own time. The sky over the park gets 30% darker beforehand, slowly, or the sparks are lost against the light.
- A rocket follows from the tick alone, so the sun can be turned back through it (checked: the same picture). At most 11% of the picture gets more than 20% brighter within a third of a second (measured on a film of 9 seconds per theme; the limit is a quarter).

### Rules for a feast that belongs to people
1. Take what the people who celebrate it put up themselves, and look up what it means: red lanterns (happiness), mandarin or kumquat trees (wealth and luck), plum and peach blossom (spring, a new beginning; not cherry), red and gold.
2. **No writing that we cannot check.** So no characters on banners. If the owner knows someone who reads it, that can come later.
3. **No costume that makes somebody's looks a joke.** In this theme nobody wears a dress or anything on the head; visitors carry a lantern.
4. White is the colour of mourning in Chinese tradition, so no white decoration.
5. The name: "Chinees Nieuwjaar", as the owner says it. Lunar New Year is the wider word; Vietnamese Tet and Korean Seollal look different and are not in this theme, so that wider name would promise too much. Have it looked at by somebody who celebrates it before it goes live. What we found on the web, with the names in all sixteen languages: [research/chinese-new-year.md](research/chinese-new-year.md).
6. No animal of the year: it would make the theme wrong after a year. No green caps (an insult in Chinese: a visitor with one wears red), nothing in fours, no sky lanterns (banned in many places, harmful to animals).
7. Christmas is trees, snow, lights and presents, no scenes from a church.
8. Halloween for a seven-year-old: laughing pumpkins, friendly ghosts, warm light. No blood, bones, teeth, spiders on faces, screams or sudden movement.

## 4. More themes, in this order
Not made yet, only chosen on paper: each brings another mood and can be filled in on the same list.
1. **Spring:** painted eggs, daffodils, ribbons, a tall flower pole. Bunnies already live in the park.
2. **Summer sea:** shells, flags of cloth, a ship in the middle, buoys as lights.
3. **Carnival:** masks on a stick, confetti that falls, streamers. Paper hats for everyone.
4. **Space:** stars, planets on the strings, a rocket in the middle. Finest in the evening.
5. **Under water:** coral, bubbles that rise instead of fall, weed on the posts.

Three feasts that people of a faith would want to see (such as the Sugar Feast, Diwali, Hanukkah) deserve the same care as Chinese New Year. Make them only together with somebody who celebrates them.

## 5. What it costs
Measured on the sketch in Chromium at 1024x768, full park (32 rides and giants, 420 visitors). Not on a real iPad.

| | Christmas | Chinese New Year | Halloween |
| --- | --- | --- | --- |
| Sheet in memory, format of the game (4 bytes, shadow 1) | 0.89 MB | 0.73 MB | 0.81 MB |
| The same in the format of the sketch | 1.59 MB | 1.34 MB | 1.45 MB |
| To download (webp, format of the sketch) | 55 KB | 68 KB | 70 KB |
| Pieces hung in the whole park | 7,837 | 5,726 | 6,216 |
| List of those pieces (24 bytes each) | 0.19 MB | 0.14 MB | 0.15 MB |

- Drawings: by day from 61 to 65, whole island from 72 to 76, evening from 49 to 52, of which 3 for the halo. **About four more, whatever the number of rides**, because one theme is one list. Three themes at once: about eleven more.
- Changing the theme took 0.2 to 0.3 seconds in all on a computer, most of it loading the sheet and joining the list again. It has to be spread over a few pictures on an old iPad; the game dresses one block of the island a frame, and a whole area or park goes over from the middle of the screen in under a second (calm: at once).
- The game loads only the themes that are in the park. Allow **at most three at once**, next to paint: 2.4 MB. A fourth: the least used goes plain for the eye, not in the save. Or simply allow all and measure first; five is about 4 MB.
- Colour rows: in the game seven per theme from row 200: two for what is built, two for trees, one for other things that grow, one for flower beds (a cap of snow on their tops), one for the land and the pieces.
- The pieces are drawn only where the camera looks if the list is cut in blocks like the land. The sketch does not do that yet (it draws all 7,837). Do this in the game: a pad of 2014 does not need the back of the island.

## 6. Riding along in 3D
The ride dresses its park with the very code that dresses the park, so colours, pieces, hats, light, snow, blossom and leaves are the same, and no ride knows of a theme (`render/along/feast.js`). Four things are made for the ride:
- **Strings** are one mesh for the whole island: thin rods for the cords and a small bulb for each light. As pieces they would be thousands of shapes.
- **What would come into the car, the basket or a seat is left out of the ride**, a string from hook to hook; in the park it stays (`feast-room.js`).
- **Ghosts** are things of the park that float round the pumpkins. The park's own are pictures over the screen, which from a seat would lie over Pip.
- **Pip** wears the hat of the feast on the crown of his head, small and round, and his ears lean out to make room. At Chinese New Year, when nobody wears anything on their head, two red ribbons with golden ends hang from the knot of his scarf down his back (`feast-pip.js`). No costume of a people.
- **In the evening** Pip and whoever is close by are drawn in a warm lamp's light, so that a face can be read (`who.js`).

## 7. Sound
Each feast has a tune and a set of voices of its own (since 2026-12-25; before that only the voices changed). A dressed place plays the feast's tune, four phrases long, and then its own, in turn, with the voices of the feast. So the feast is heard at once, every place stays itself, and nothing plays all day. The feast's tune is moved to the key of the place and takes its tempo, so that going from place to place still works, dressed or not:
- Christmas: hand bells sing the tune, and sleigh bells walk with the beat. No existing carol.
- Chinese New Year: plucked strings sing and run, and in the evening a soft gong sounds once in a phrase. The tune uses five notes, as its track does. No borrowed tune, and nothing "that sounds Chinese" as a joke: let somebody listen who knows the music. Nobody has yet.
- Halloween: pizzicato, a low clarinet, a wooden xylophone. Funny, never frightening.

The feast of the area that is looked at, or of the whole park, decides (`audio/music/feast.js`); tune and voices change at the next bar line, in the same bar of the tune, and the
ride keeps them. A ride dressed on its own does not change the music. The notes of an undressed park are not held beside those of a dressed one.

## 8. Adding to it
**A new ride:** give its points and use the colours with a role. Then look at it in every theme once.
**A new theme:** fill in the list of section 2, the rows, what falls, the light, the fireworks. Look at it by day, in the evening and in grey.

**Later, with the parties of version 2** ([lasting.md](lasting.md)): things that stand alone, such as a string between two lamps, a small dance floor and a party stall. They are ordinary things to put down, dressed by the theme they stand in.

## 9. Not checked
An old iPad, frames per second, a real phone, a child. The ride along in a theme was seen only as pictures from a headless browser. Of the giants only the elephant is dressed. How the halo runs on an old iPad: it reads the whole drawn park once more for each picture, which is the first thing to measure there. While a child drags the picture, halos of single small lamps may shimmer a little; not looked at in motion. Trees in the snow area stay snowy in every theme. In Christmas the green trees and the coloured lights carry the difference between areas that snow takes away: look whether a child still finds the desert.

## 10. Looked at
How parks do it: strings of small lights on trees and roof lines, decorated stalls, one great piece in the middle, and a quick change between Halloween and Christmas.
- Tivoli, Halloween and Christmas: https://www.inparkmagazine.com/halloween-christmas-tivoli-style
- What the things of Chinese New Year mean: https://thehoneycombers.com and https://www.chinahighlights.com (also on the names, Tet, Seollal and numbers to avoid)
- Hong Kong Disneyland on flowers for the new year (its blog, 2023)
