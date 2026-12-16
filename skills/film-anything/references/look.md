# Look: colour, type, light, camera

The source chooses the look. Your job is to notice it.

## Find its material

Before any colour, finish this sentence: *this film is made of ___*. Bark and bone stylus. Copperplate ink on rag paper. Phosphor on glass. Salt, rope and lead pencil. Enamel and chrome. Then build that material properly, once, and use it for everything, words included. One material done well beats five effects.

How to build a material that holds up full screen:

- **Two scales of detail**: a large slow variation (stain, cloud, wear) and a fine one (grain, fibre, scratch). One without the other looks like a filter.
- **Light on it**: turn the detail into a height map and light it from one side, so it answers when the light or camera moves.
- **Edges**: ink spreads, paint builds up, paper has thickness. Perfectly clean edges are what makes code look like code.
- Use the source itself: its scan as texture, its colours from `source.json` (`palette`), its own handwriting as a typeface.

## Colour

- Start from the source's own palette. Three colours and a paper tone are plenty. Keep one strong colour back for the moment that matters.
- Mix in OKLab (`film.mix`) so blends stay clean. Never pure black on pure white: ink is warm or cold.
- Colour carries meaning and keeps it for the whole film. If Earth is blue once, only Earth is blue.

## Type

- Two typefaces at most, three sizes at most in a film. Large is at least 8% of the frame's height, small is never under 2.4%.
- Choose the face from the period and the hand, then check its licence (Google Fonts are open: `references/toolbox.md`). Put the font files in the film's folder; never rely on what this computer has.
- Contrast at least 4.5:1 (`film.contrast`). Text on a busy picture needs a calm place, not a shadow.
- Set it: line height 1.0–1.15 for large type, tighter tracking as it grows, real quotes and dashes, figures of equal width when numbers count.
- Chinese, Japanese and Korean want a face of their own, no negative tracking, and line height around 1.3.
- Place words where the eye already is. Left-aligned and off-centre reads better than centred, nearly always.

## Light (3D)

- One key light, big and soft, from the side or behind. The shadow side may go dark. Light the background separately.
- Things sit on the ground because the crease under them is dark: use the `dome` lamp in `lens.js`, or Cycles.
- Reflections sell metal, glass and paint: give them large soft boxes to reflect (`studio()` in `lens.js`), never a tiny light.
- Nothing in the world is one flat colour or perfectly smooth. Vary roughness. Round every edge a little.
- Expose for the subject, let the rest fall off. Use a filmic curve (`look: "neutral"` for products, `"agx"` for scenes with strong light).

## Camera

- Choose the lens as a photographer would: 24–35 mm to be in a place, 50 to look at someone, 85–135 to admire an object. In three.js the vertical `fov` is about 38° for 35 mm, 27° for 50, 16° for 85.
- Put the camera somewhere a camera could be. Low for large things, level for people, high for maps.
- Something near, something in the middle, something far. Let the near thing pass.
- Focus is a pointing finger: move it from one thing to another to change the subject without cutting.
- Ease every move. Let it settle. `film.drift` gives a held camera its breath; keep it under half a degree.

## Motion

- Things have weight. Heavy starts slow and stops slow; light things overshoot a little, once.
- Parts of one thing do not all move together: the leading edge first, the rest follows by 2–4 frames.
- Motion blur makes fast things real: `blur: 8` in `film.json` for pages, `shutter: 0.5` in `lens.js`.
- 30 fps and smooth, or on twos on purpose for a drawn look. Never a random wobble on every frame.

## Composition check, one frame at a time

Squint. Is there one thing to look at? Is it large enough on a phone? Is anything almost touching the edge or almost aligned? Is there empty space, and is it doing something? Would you stop on this picture if it were still?

## Signs that a machine made it without looking

Purple-to-blue gradients. Everything fading up in order. Centre, centre, centre. Cards with rounded corners holding three words. Glow on text. A spinning globe. Particles that mean nothing. Numbers that count up for no reason. The same ease and the same length on every shot. Inter, everywhere. If you see one, it goes.
