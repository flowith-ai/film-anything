# Add a film

One pull request, one film. It should make someone say "you can film *that*?"

1. Make it: give an agent the skill, the thing and **one sentence**.
2. Add a folder `examples/<thing>-<what it became>/`:
   - `example.json`: copy one from a neighbour. It holds the sentence exactly as you typed it, the source and its licence, and what the run took.
   - the original thing, or a small picture of it
   - `poster.jpg`
3. Attach to the pull request: `web.mp4` (720p, under 8 MB: `film cut film/out/film.mp4 --web --width 1280`) and a zip of `film/`, the plan, pages and sound, so anyone can shoot it again. No frames, no caches. Films live on the branch `films`, so that installing the skill stays quick; we put yours there.
4. Run `node tools/readme.mjs` and `npm test`.

**We merge** films whose source you may use, whose facts can be traced, and that pass `film check`. **We do not merge** films with real people's faces or voices made up, copied characters, logos you do not own, or numbers without a source. If a person touched the film up by hand, say so in `example.json`. That is fine; hiding it is not.

# Improve the skill

The text in `skills/film-anything/` is read by an agent on every run, so every sentence must earn its place. Say which film got better because of your change, and show both takes.

# Improve the code

The branch `films` is large. `git clone --single-branch https://github.com/flowith-ai/film-anything` leaves it out; `git worktree add films films` brings it back when you want to rebuild the gallery.

`npm test` needs Chrome and FFmpeg. No runtime dependencies, please: the command line has none, and that is a feature. `npm run format` before you push.
