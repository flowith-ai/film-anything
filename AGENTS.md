# For agents working in this repository

- Someone wants a film: read `skills/film-anything/SKILL.md` and follow it. Work in a folder of their own, not in this repository.
- Someone wants a change here: `skills/film-anything/` is the product. `scripts/film.mjs` is the command line, `scripts/lib/` its parts, `runtime/` what runs inside a film's page. `runtime/first.html` and `runtime/pick.js` are used by `film first` and, unchanged, by the gallery: they must work in both. It must keep working when that one folder is copied somewhere else, with no packages installed.
- Same time, same picture: anything that makes rendering depend on the order of frames or the speed of the computer is a bug. `tests/shoot.test.mjs` proves it by filming with one window and with four.
- Run `npm test` (needs Chrome and FFmpeg). Run `npm run format`.
- `README.md` and `README.zh-CN.md` say the same thing. The film tables are written by `node tools/readme.mjs` from `examples/*/example.json`; do not edit them by hand.
- Plain words. No claim without a number behind it, and no number without a source.
