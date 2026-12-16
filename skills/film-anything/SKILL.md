---
name: film-anything
description: Turn anything into a finished film with code. Give it a link, repo, PDF, spreadsheet, photo, drawing, song, chat, route, 3D model, code, DNA, date or one sentence; it finds the story, designs the look, films it frame by frame (HTML, Canvas, SVG, three.js, Blender, Manim), scores it and checks it. Use when someone wants a video, film, animation, trailer, launch film, explainer, data video, music video, title sequence or short made from something they have, or says "film this", "make a video of this", "拍成视频", "做个片子".
license: MIT
---

# Film Anything

Someone hands you a thing. You open it, find the film inside, and shoot it with code. They should not have to know anything about film. If all you got is one sentence, make every choice yourself and tell them at the end; stop to ask only if you cannot tell what the thing is.

`film` below means `node <this skill's folder>/scripts/film.mjs`. Run `film doctor` once to see what this computer has.

## 1. Open it

If they want to see something at once, `film first <thing>` makes eight seconds with no decisions from you: their thing on paper, a lens, a red pencil round the place that stands out. Hand it over as a first look, never as the film.

`film open <thing> -o film`, then read `film/source/source.md` to the end and look at every picture it lists. If it is an idea or a name, research it first and write each fact into `source.json` with where you found it.

Every number, name, quote and date on screen must come from there. Never make one up, and never fake a logo, a review or a person's words.

## 2. Find the film

Write down five things in the source that surprised you. Cross out the ones anybody would have said. From what is left, write one line:

> A film where we see **___** happen, and by the end we understand **___**.

The first blank must be something you can *see*, not a topic. "We see 6,477 planets arrive one by one, and by the end our own is the one we cannot find" is a film. "A video about exoplanets" is not.

Then answer three questions in `film/treatment.md`, a page at most:

- **What changes?** The last picture must mean something the first one did not.
- **What is the one picture** a stranger would describe to a friend? Build toward it and give it the most time.
- **What carries us?** One thing to follow from start to end: a letter, a boat, a drop, a dot, a hand.

If it could be about something else by swapping the words, throw it away and start again. `references/story.md` has shapes that work, with timings.

## 3. Let the thing choose its look

Take the look from the source: what it is made of, when it was made, who used it, what tools marked it. A birch-bark drawing is filmed in scratches on bark. A 1960 NASA report is typewriter ink and graph paper. A log of a storm is salt, pencil and dark water.

Never by default: a dark background with glowing gradients, glass cards, floating particles, neon grids, a centred title over a subtitle, icons in circles, emoji. If you could swap the subject and keep the design, the design is wrong. `references/look.md` covers colour, type, light and camera.

## 4. Choose how to shoot each shot

| The shot needs | Use |
| --- | --- |
| type, drawing, paper, data, maps, interfaces | a page: SVG, Canvas, CSS |
| objects, products, rooms, landscape | three.js with `lens.js` (`film new --3d`): real depth of field, soft shadows, motion blur, about a second a frame or less |
| photographic materials, glass, water, cloth, large scenes | Blender, if `film doctor` finds it |
| equations and proofs | Manim, or draw them yourself on a page |
| a project the person already has in Remotion, HyperFrames, GSAP or Motion Canvas | keep it: use its own render command as a `run` shot |
| real faces, crowds, places code cannot draw | footage or stills from an image or video model, then cut them in. `references/flowith.md` |

Mix them in one film. `references/shoot.md` has the plan format, the page rules and working recipes. Do not build from nothing what a good library already does: `references/toolbox.md` lists the best open ones and their licences.

## 5. Stills before motion

`film new film`, write the shots into `film.json`, then make the three most important frames and look at them: `film shoot film --still 4.2`. Each should be good enough to print and hang. Fix composition, light and type here, where it takes a second. Do not animate an ugly frame.

## 6. Move

- One idea a shot. One camera move a shot, with a reason: to follow, to reveal, to come closer. Start it and stop it gently.
- The world is bigger than the frame. Things enter, leave, pass in front of each other.
- Cut on a shape, a direction or a sound: the last thing in one shot becomes the first thing in the next.
- Vary shot length. Hold the important picture longer than feels comfortable.
- Show it, do not caption it. Words stay up for a second plus a third of a second each.
- Open on your strongest picture already moving. No logo, no title on black, no fade from black.
- Nothing stands dead still for two seconds, and nothing jitters.

## 7. Sound

Silence is a choice; forgetting sound is not. Decide what we hear before you lock the timing: room, object, music, voice. Put picture changes on the hits. `film play` computes music and effects from a small score, `film say` narrates, `film words` times captions, `film mix` balances everything. `references/sound.md`.

## 8. Draft, look, fix, twice

1. `film shoot film --draft`, then `film sheet film/out/film-draft.mp4`. Open the sheet and look at it.
2. Write down the three weakest moments and why. Not "could be better": what exactly a paying client would point at.
3. Fix them at the root, usually by changing the shot, not by adding an effect.
4. Do 1–3 again.

If you can start another agent, show it only the sheet and the film, never your plan, and ask: what is this about, what would you remember, where did you stop watching? If its answer does not match your one line, the film is not clear yet.

## 9. Deliver

`film shoot film`, then `film check film/out/film.mp4`. Fix every `fix` line and look at every `look` line. Watch the final sheet once more. Then give the person:

- `film.mp4`, a poster (`film cut film/out/film.mp4 --poster --at <best moment>`), and the `film/` folder, so they can change a word and shoot again;
- three sentences: what the film says, the choices you made for them, and anything you could not verify;
- one thing they could try next: another shape (`--form tall`), one film for each row of a table (`film batch`), another language.

Length: as long as the idea and no longer. 20–45 seconds for most things; under 15 for an ad; up to 90 for a story with a voice. Default 1920×1080 at 30 fps, or 1080×1920 if it is for a phone.
