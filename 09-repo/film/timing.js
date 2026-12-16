// One clock for picture and sound. Seconds. Read by index.html and by sound/score.mjs.
(typeof window !== "undefined" ? window : globalThis).T = {
  end: 44.5,
  hashTypeStart: -0.5, hashRate: 10,          // the opening name, typed
  pullToCommit: [3.6, 5.4],
  bodyType: [4.6, 7.3],                         // commit body, typed fast
  note: 7.5,                                    // pencil: what 1112911993 means
  toTree: [9.0, 11.0],
  treeConnector: [9.1, 9.8], treeHeader: [9.6, 10.1], treeEntries: [10.1, 11.6],
  readmeUnderline: [12.0, 12.6],
  toWide: [12.8, 16.4],
  fanLines: [13.0, 13.8], print: [13.5, 15.7],
  toLine90: [19.4, 22.6],
  caret: [23.3, 23.65], gWrite: [23.6, 23.9], gDrop: [24.0, 24.35],
  // the cascade: [thread start, thread end, reroll start, reroll end]
  hop: [
    [24.9, 25.6, 25.5, 26.2],   // README blob name
    [26.2, 26.8, 26.8, 27.4],   // tree entry
    [27.4, 27.7, 27.7, 28.3],   // tree name
    [28.4, 28.9, 28.9, 29.5],   // commit's tree line
    [29.5, 29.8, 29.8, 30.8],   // commit name
  ],
  undo: [34.1, 35.0],
  toFinal: [34.0, 39.0],
  ring: [39.2, 40.2],                           // the chord
  ringPen: [39.75, 40.55],                      // the pencil, once the lens is close enough to see it
  // the last words are written on the sheet itself, beside the ring
  lastNote: [40.5, 44.5, "Line 90 still says “chane”.", "— git/git @ e83c516, 7 April 2005"],
  captions: [
    [0.7, 3.4, "git’s first commit is called"],
    [7.7, 10.6, "“All objects are named by their content.”", "— README, in this commit"],
    [16.6, 19.4, "11 files. 1,244 lines. One name on top."],
    [31.0, 33.9, "Fix one letter, and every name above it changes."],
    [34.6, 40.2, "“You can’t later fake any step of the way", "once you have the name of a changeset.”  — README"],
  ],
};
