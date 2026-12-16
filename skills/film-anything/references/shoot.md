# Shooting: the plan, the page, the engines

## film.json

```json
{
  "title": "The boat", "logline": "A film where we see …, and by the end we understand …",
  "size": [1920, 1080], "fps": 30, "sound": "sound/mix.wav", "props": { "name": "Ada" },
  "shots": [
    { "name": "ice",   "page": "shots/ice.html", "seconds": 5.5 },
    { "name": "wave",  "run": "\"$BLENDER\" -b shots/wave.blend -P shots/wave.py", "output": "shots/wave.mp4", "seconds": 7, "uses": ["shots/wave.py"] },
    { "name": "photo", "clip": "footage/harbour.mp4", "from": 2, "seconds": 4 }
  ],
  "forms": { "tall": { "size": [1080, 1920], "props": { "wide": false } } }
}
```

One page can be the whole film (`"page": "index.html", "seconds": 30`), which is best when shots flow into each other. Use several shots when the engines differ. Shots are cached: change one, and only that one is filmed again.

`film shoot film` · `--draft` half size, 15 fps · `--still 4.2` one frame · `--form tall` · `--set name=Grace` · `--blur 8` · `--size 3840x2160`.

## A page

`film new film` gives you `film.js`. The page draws the whole film at any moment:

```html
<script src="film.js"></script>
<script>
  film.seek = (t) => { /* draw everything for second t */ };
</script>
```

**Same t, same picture.** Compute from `t`; never add to a variable frame by frame. Then eight windows film it at once, any frame can be checked alone, and nothing drifts. If something truly remembers its past (a simulation), precompute it into an array while loading and read from that, or set `"order": true` on the shot.

Wait for things to load: `const img = await film.wait(load("bark.jpg"))`. `Math.random`, `Date`, timers, CSS animations, `<video>` and GSAP timelines registered in `window.__timelines` are all held to film time, so ordinary web code works too.

What `film.js` gives you:

| | |
| --- | --- |
| `film.at(t, 2, 3.5, "outQuint")` | 0→1 between two times, eased |
| `film.span(t, 1, 5, .4, .6)` | in, hold, out |
| `film.keys(t, [[0, 10], [2, 40, "out"], [5, 0]])` | keyframes for numbers, arrays, colours |
| `film.ease.*` | linear soft in out inOut outQuint inOutQuint outExpo back spring |
| `film.rand(7)` · `film.noise(x, y, seed)` · `film.drift(t)` | seeded random, smooth noise, a held camera |
| `film.follow(t, (t) => target, { stiff, damp })` | a weight on a spring |
| `film.mix(a, b, t)` · `film.contrast(a, b)` | clean colour mixing, readability |
| `film.fit(el, w, h)` · `film.split(el, "words")` · `film.count(0, 6477, p)` | type |
| `film.caption(words, t)` | captions from `film words` |
| `film.level(curve, t)` · `film.since(hits, t)` | drive pictures from `source/sound.json` |
| `film.props` `film.form` `film.width` `film.height` `film.seconds` `film.fps` | settings |

Open the page in a browser to play and scrub it (space, arrows). It needs a local server if it loads modules or files: `npx serve film`.

## Canvas, at print quality

```js
const [c, W, H] = film.canvas();      // scaled for any output size
film.seek = (t) => { c.clearRect(0, 0, W, H); … };
```

Draw what never changes once into an `OffscreenCanvas` and copy it. Draw a line as it grows by measuring the path (`getTotalLength`, `getPointAtLength`) and giving it width that varies with speed. For a material, write a WebGL fragment shader: it costs nothing per pixel and lets light move over it.

## three.js

`film new film --3d` starts with `lens.js`: each frame is 32–128 renders added together, from different points on the lens, the lights and the shutter. That is how you get depth of field, soft shadows, contact shadows, motion blur and clean edges without tricks.

```js
const cam = lens(renderer, scene, camera, {
  samples: 64,                        // 16 for a draft, 96–128 for the final of a slow shot
  aperture: 0.04, focus: () => thing.position,
  shutter: 0.5, soft: [[key, 1.2]],   // light, and how big it is
  dome: sky,                          // a lamp that visits the whole sky: ambient shadow
  look: "neutral", exposure: 0, grain: 0.012, glow: 0, vignette: 0,
});
film.seek = (t) => cam.shoot(t, (t) => { /* place things and the camera for time t */ });
```

Fit the shadow cameras tightly around the subject. Load models with `GLTFLoader`, and centre and scale them by their bounding box first. Keep the pages working offline: download the library next to the page when you can.

Outdoor: `Sky` from three/addons for the sun's colour, a large ground with real height, fog for distance. Water: several summed Gerstner waves displaced on a fine grid, with the normal worked out analytically, foam where the surface folds.

## Blender

`film` passes `FILM_OUT`, `FILM_SECONDS`, `FILM_FPS`, `FILM_FRAMES`, `FILM_WIDTH`, `FILM_HEIGHT` to every `run` shot. Set up the render like this, then spend your time on the scene:

```python
import bpy, os
s = bpy.context.scene; E = os.environ
s.render.resolution_x, s.render.resolution_y = int(E["FILM_WIDTH"]), int(E["FILM_HEIGHT"]); s.render.resolution_percentage = 100
s.render.fps = int(float(E["FILM_FPS"])); s.frame_start, s.frame_end = 0, int(E["FILM_FRAMES"]) - 1
s.render.engine = "CYCLES"; s.cycles.samples = 96; s.cycles.use_adaptive_sampling = True; s.cycles.use_denoising = True
p = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "METAL", "HIP", "ONEAPI"):
    try: p.compute_device_type = kind
    except TypeError: continue
    p.get_devices()
    if any(d.type == kind for d in p.devices):
        for d in p.devices: d.use = True
        s.cycles.device = "GPU"; break
s.render.use_motion_blur = True; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
s.render.filepath = os.path.splitext(E["FILM_OUT"])[0] + "-frames/"; s.render.image_settings.file_format = "PNG"
# … build the scene …
bpy.ops.render.render(animation=True)
```

Then FFmpeg the frames into `FILM_OUT` (`-framerate $FILM_FPS -i …/%04d.png -c:v libx264 -crf 14 -pix_fmt yuv420p`). Rendering to frames means a stopped render continues where it left off. Use EEVEE for drafts. Time one frame at full size before you start the whole shot, multiply, and choose samples so it finishes.

## Other engines, as they are

- **HyperFrames**: `"run": "npx hyperframes render -o \"$FILM_OUT\" ./scene"`, or film its page directly: its timelines are understood.
- **Remotion**: `"run": "npx remotion render Main \"$FILM_OUT\" --props=\"$FILM_PROPS\""`
- **Manim**: `"run": "uvx manim -qh --fps $FILM_FPS scene.py Scene && cp media/videos/scene/1080p$FILM_FPS/Scene.mp4 \"$FILM_OUT\""`
- **Motion Canvas, p5.js, PixiJS, D3, MapLibre, Lottie**: they run in a page. Drive them from `film.seek`.

## One film, many times

Put what changes in `props`, read it from `film.props`, and run `film batch people.csv film`: one film for every row. Use it for year-in-review films, certificates, listings, localised versions.
