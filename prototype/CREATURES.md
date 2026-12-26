creatures.js is usable (API below is stable; looks and motion still get better). Imports only three. Try-out page: ../animals/creatures.html
import { readCreature, makeCreature, puffShape, stampPicture, markPicture, stampOver, SKINS } from './creatures.js';

plan = readCreature(outline, inside, texture, { view })   never fails
  outline: closed [[x,y]...] in -1..1, y up (bodyFromStrokes(...).points); inside: array of strokes in the same units, or relief data, or null
  texture: canvas or THREE.Texture covering -1.15..1.15 like puffGeometry's uv, or null
  plan.view 'side'|'front'|'snake', plan.gait 'walk'|'biped'|'waddle'|'hop'|'slither'|'swim'|'flutter', plan.eyes, plan.mouth, plan.legs, plan.limbs, plan.box
c = makeCreature(plan, { kind:'pet'|'dino'|'unicorn'|'plain', size: .5 (scene units per drawing unit), parts, texture, color, face, calm, shadow, say })
  scene.add(c.object); c.place(x, z, heading)       heading 0 = right, PI/2 = to the viewer
  c.update(dt, world) once per frame, world (all optional except bounds):
    { bounds:{x0,x1,z0,z1}, night:0..1, finger:{x,y,z}|null, others:[creatures], avoid:[{x,z,r}], ground:(x,z)=>y, viewer:{x,y,z}, say(name, c, extra) }
    say names: step{x,z,heading,w,side,v} land hop roar giggle happy bite{food,n} yum{food} kick{ball} sleep wake sparkle fly
  c.wish(what, target): come{x,z} go{x,z,done} run look{x,y,z} stroke play(ball{x,z,r,kick(dx,dz,c),gone}) eat(food{x,y,z,bite(n,c),done(c)})
    sit sleep wake jump spin roar sparkle giggle dance stretch fly stop       stroke: call again at every finger move
  c.held = {x,y,z} while dragged (y = height above ground), null = drops softly
  c.hit(raycaster, slack) -> null | {what:'eye'|'mouth'|'part'|'body', part, x, y, point, distance};  c.screen(cam,W,H) -> {x,y,r}
  c.spot('mouth'|'head'|'back'|'eye') -> Vector3 in the scene;  c.pose('photo'|'draw'|null) stands still;  c.hold = true: no walking about
  c.setTexture(canvas|texture) c.resize(size) c.setFace({eye:[x,y],mouth:[x,y]}) c.face() c.addPart({type,points,color,texture}) c.clearParts() c.dispose()
  fields: c.x c.z c.radius c.size c.mode 'awake'|'sit'|'sleep', c.grow (0 = nothing, 1 = full, springs: use it for being born)
Set a changed canvas texture: c.setTexture(sameCanvas) or texture.needsUpdate = true yourself.
Pattern: stamp = stampPicture([{points,color,width}]) (points y down) or markPicture('spot'|'stripe'|'scale'|'fur', color);
  stampOver(ctx of the 512 painting canvas, plan, stamp, {size:.2, by:'loose'|'grid', at:[x,y]})
Cost: one skinned mesh of 3-15k triangles plus 3-6 small meshes each, one shader for all bodies.

In worldkit (added later): makeCreature(plan, { ..., anchor: root }) where root is the Object3D you hand to the kit as BODY.root: root.add(c.object). The kit may move and
  scale root; the creature stays in scene units, so after c.update() set root.position to (c.x, ground, c.z) and give sizes with c.resize(base * t.s). `grows: true`.
  While the kit drags it: c.held = { x: root.position.x, z: root.position.z, y: .3 }; on held(false): c.held = null. Picking by ray works by itself (cheap, by shape).
freeCreatures() in your stop(); creatureSamples() -> list for samples(kit).   addPart also takes `frame` {x,y,s}: the part's own units inside the body's units.
Later: a wished sleep by day lasts about 9 s. The kit writes its own fields on a BODY (at, born, box, jump, held9, lift9): do not use these names for your own.
Second round (all additions, nothing renamed): c.home = {x, z, r} or null: a herd friend strolls round its own place, sleeps there and greets others from where it stands.
  c.flat(raycaster) -> [x, y] in drawing units under the finger, whatever lies in front (null for snakes).  bounds may carry `flare`: the land widens by that much per unit of depth.
  setFace({mouth}) on a mouth the child drew: a living mouth takes its place. Eyes the child drew stay in the painting; wild-close.js (makeCoat) shows how to close the skin over them.
Third round (nothing to change for users of the file): two tips side by side on top are ears (plan.ears), eyes go below them; long ears whose gap the pen closed are opened again;
ears of a side view sit left and right on the head; with many thin limbs the face is on the middle and the thing walks instead of flying; a hanging tail stays whole;
addPart() slides a part that was drawn beside the body onto it (spikes and mane follow the back); wish('jump', { h, to: { x, z } }) jumps to a place.
