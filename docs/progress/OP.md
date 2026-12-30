# OP The friends who work the rides, from close by

Status: done. Not seen on a real device.

## What was wrong

From the seat of the coaster the friend in the booth fell apart: eyes and cap hung in the air. They were a rough figure of their own, with no finer shape. In a full park the smaller sizes are drawn also close by; there the head shrinks to a few triangles, while the eyes, which every size keeps, stay where they were. It was not the packing of the shapes (Q8: number for number the same) and not the movement.

The same look round every ride found more: everybody who stands and the friends at the stalls had pointed eyes and torn aprons, at three tiles everybody lost their legs, friends who walk did not step, and the mole of the Moon ferry was not drawn at all while waving.

And who works there went through things. In a booth the belly was deeper than the room behind the counter, the arm met the post on its way up, and straps of the apron stuck out of the chest. At the station the hand rail of the walk beside the lift ran on over the platform, right through the friend. The mole of the Moon ferry had its nightcap in the hill.

## What changed

- `art/models/friends/booth.js`: the friend at a ride is the mole of the visitors, with an apron and a cap with a badge, on a higher crate and further back, without the tail there is no room for. `ferry-mole.js`: the same mole in a nightcap, with a lantern.
- `src/render/along/keeper.js`: in the ride along, head and arm are pieces of their own. They shift their weight, look at who rides by, and wave. The arm goes up before the body, past the post, and then out, while the head leans away from it. The calm version stands still with the arm up.
- `art/models/rides/station.js`: the back platform has a bay behind the booth (`STATION.bay`), with the railing round it, of loose faces: its thin round posts ran to a point in the smaller size of the shape. `render/track/geometry.js`: the walk beside the lift begins where the platforms end. `render/track/boathouse.js`: the mole stands 0.2 further from the hill.
- `render/crowd/friends.js`: the short friends step up behind a counter (`STEP_UP`): the nose of the mole lay on its edge.
- `friends.js`: the apron is cut out of the coat instead of lying over it, so that no size tears it, and its straps are painted on the chest.
- `art/models/animals/near.js`: finer shapes with round eyes for who stands (760 triangles) and who works (`FINER` in `along/who.js`).
- `along/batch.js`: somebody wider than 34 pixels never gets the coarsest size (`FACE`).
- `along/shaders.js`: the light in an eye goes by how the head is held. Before, a head that tips showed a ring with the coat in it.

## Checked

- Pictures before and after from the seats of coaster, Moon ferry, chair swing, swing boat and Sun Clock, at 1024x768 and 375x667, by day and in the evening; everybody from 0.95 and 3.2 tiles; the waving in steps of 0.1 s; the park itself.
- `tests/render/along/booths.test.js` measures it by the triangles (`tools/ride-room/through.mjs`): each booth, the stations of coaster and Moon ferry in both directions, the mole at the hill, at rest and in each step of waving, and all six friends at each stall to each side go through no counter, post, rail, roof or track, and no hand through its own face.
- `tests/render/along/keeper.test.js`: joints where the figure has them, no jump of the hand, one piece, calm stands still, and everybody with a face has a finer shape.
- Triangles of a frame at the station of a full park: 38,700, before 37,000, limit 43,000. Shapes 10.49 of 10.5 MB, sent 5.73 of 6.3 MB. The largest size of both stations gave 300 of its 5,600 triangles for that. No limit was moved.

## Not checked

- No iPad or phone, and no frames per second.
- From the Moonflower, its petals hid everybody at the moment looked at.

## For the other Pip games

Nothing to carry over: riding in 3D exists only here.
