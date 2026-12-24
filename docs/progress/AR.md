# AR Art bench

Status: done. The shares that are not met yet are in part 5.

`npm run bake` turns a model into the pictures of the park and the shapes that move, the same bytes on every machine
(the rasteriser is in Node). All models of the sketch were baked first, so that the park was full from the start. A model
with `live: true` has shapes and no pictures. `tools/pack` makes the sheets of each set and one file of shapes for each.
`tools/gallery.html` shows a model from four sides, in all its frames, in colour, in grey, its points and roles, and what
it costs. How to make a model: [how-to.md](../how-to.md).

## The "Done when" lines

- **All sets of the sketch together at most 42 MB, once.** 41.4 MB at the first push, where the sketch took 80.8.
- **Each set has a share, with a test.** `tests/tools/pack` holds the table of architecture.md section 8. A set without a
  share fails.
- **Old and new side by side for all models of the sketch.** In the gallery. Seen: the same shapes, sizes and colours. On
  large round surfaces the edge between light and shade is a little more ragged than in the sketch. That is left so.
  The sketch's models had no points to hang things and no colour roles; the packages that own the models add them.
- **One model bakes in under 20 s.** The slowest one measured, the sketch's elephant, took 6.7 s.
- **`--check` finds one changed number.** Tried on the carousel.
- **A new model follows the how-to without a question.** Tried with a small fountain, from nothing to the gallery, by the
  one who wrote the how-to. Nobody else was watched doing it; the packages that came after have made their models with it.

## The lessons

- **Outlines, ears and tails too:** the bake makes each outline from all triangles of all frames at the height of a
  visitor, and refuses a point on the ground outside it.
- **Memory counted from the first day, for each set:** the test came with the first push.
- **What moves on a ride is drawn live:** `live: true`. A small horse keeps its legs and its pole, a visitor its eyes,
  ears and paws, also in the smaller sizes, with a test.
- **Everything in grey:** the gallery has a switch; all models of the sketch were looked at with it.

## Which sheets are loaded together

Since rides move as shapes, **everything of version 1 is loaded together** and nothing is thrown away while playing
(architecture.md section 8). Measured today: 31.5 MB of pictures and 7.0 MB of shapes, besides what the painter draws
into. What may come and go: the themes (at most three at once, 1 MB each), and the picture for live rides, which is given
back while riding along.

**About 10% that nobody would see:** shadows as bits, done. A baked shadow is black or white; eight pixels of it now
lie in a byte, so they take 0.55 MB and no longer 4.4. The park draws the same pixels as before: compared by morning,
noon and evening in Chromium.

Larger steps, if the oldest iPad needs them: the largest size of each set on pages of its own, loaded only for what is
near (most of the 30.8 MB of colours), and the foot of the mountain that clouds hide.

## What I did not check

- No real iPad or phone, and the gallery not in Safari.
- The new format beside the sketch was compared by day and evening before the painter existed. It was not compared again
  in the finished park, at night.
- `npm run e2e` was not run on my machine; GitHub runs it.

## What is needed from others

- **Shapes:** their files are 7.0 MB and may be 10; with the pictures they may be 9.5 MB as sent. The test holds both.
  What they take on the graphics chip is GL's limit of 4 MB (architecture.md section 8).
- **The first download** counts as it is sent, and GitHub Pages compresses the shapes: when the shapes were 5.4 MB, 10.0 MB of
  files were 6.2 MB sent. 1.2 MB of that are sets of later versions, which D2 takes out.
- **Sets over their share:** none. `garden` (4.86 of 5) may still go up to 5.1 until its rides are in.
- **Open, mine:** a live part keeps at least 60 triangles far out, so a ride of many small parts stays heavy there. A
  field in the model for a lower floor is a small change, but it makes every baked file stale. Do it when the rides are
  in, or when the measurement on the old iPad asks for it. Until then: what moves together is one model.
- **Everyone who bakes:** a change in `tools/bake/` or in the palette makes all baked files stale. After a rebase with a
  conflict in `art/baked`, take theirs, run `npm run bake` and add `art/baked`.

## For the other Pip games

The rasteriser in Node, for any pictures made from models: no browser needed, and `--check` sees every changed pixel.
