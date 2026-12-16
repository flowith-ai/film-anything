// ink.js: everything printed or written on the sheet. World units: 1 = 0.2 mm. Draws the sheet at time t into any 2D context
// whose transform already maps world units to pixels. Same t, same ink.
export async function makeInk() {
  const G = window.GIT;
  await Promise.all([document.fonts.load("48px Mono"), document.fonts.load("bold 48px Mono")]);
  const INK = "#1b1815", PENCIL = "#6d6860", RED = "#c4210f";
  const probe = new OffscreenCanvas(8, 8).getContext("2d"); probe.font = "100px Mono";
  const ADV = probe.measureText("0000000000").width / 1000;

  /* ---------------- where things are ---------------- */
  const CF = 96, BF = 44, TF = 40, FF = 10, FLH = 12, R = 1, L90 = 89;
  const L = {};
  L.commit = { x: -Math.round(47 * CF * ADV / 2), y: 0 };
  L.commitName = { x: L.commit.x + 7 * CF * ADV };
  const body = ["tree " + G.tree, "author " + G.author, "committer " + G.author, "", G.message];
  L.bodyX = L.commit.x; L.bodyY = (i) => 150 + i * BF * 1.32;
  L.commitTreeHash = { x: L.bodyX + 5 * BF * ADV };
  L.tree = { x: -Math.round(63 * TF * ADV / 2), y: 640 };
  L.treeY = (i) => L.tree.y + i * TF * 1.25;
  L.treeHash = { x: L.tree.x + 5 * TF * ADV };
  L.entryX = L.tree.x + 12 * TF * ADV;
  L.nameX = L.tree.x + 54 * TF * ADV;
  const entries = G.files.map((f) => ({ pre: "100644 blob ", hash: f.blob, name: "  " + f.name }));
  L.filesY = 1500;
  const widths = G.files.map((f) => Math.max(...f.lines.map((l) => l.length), 44) * FF * ADV);
  const GAP = 52, total = widths.reduce((a, b) => a + b, 0) + GAP * (widths.length - 1);
  let fx = -total / 2;
  L.cols = widths.map((w) => { const col = { x: fx, w }; fx += w + GAP; return col; });
  L.lineY = (i) => L.filesY + 44 + i * FLH;
  const line90 = G.files[R].lines[L90], typo = line90.indexOf("chane"), cut = typo + 4; // between n and e
  L.g = { x: L.cols[R].x + cut * FF * ADV, y: L.lineY(L90) };
  L.typo = { x: L.cols[R].x + (typo + 2.5) * FF * ADV, y: L.lineY(L90) + FF * 0.5 };
  L.blob = { x: L.cols[R].x + 5 * 13 * ADV, y: L.filesY + 24 };
  L.sheet = { x0: -total / 2 - 245, x1: total / 2 + 245, y0: -360, y1: L.lineY(259) + 230 };
  L.note = { x: L.cols[2].x + 24, y: L.lineY(93) + 96 };
  L.cut = cut;

  /* ---------------- helpers ---------------- */
  let c;
  const HEX = "0123456789abcdef";
  const roll = (a, b, t, t0, t1, seed) => {
    let out = ""; const changed = [];
    for (let i = 0; i < 40; i++) {
      const s = t0 + (i / 40) * (t1 - t0) * 0.75, e = s + (t1 - t0) * 0.25;
      if (t < s) { out += a[i]; changed.push(0); }
      else if (t >= e) { out += b[i]; changed.push(a[i] !== b[i] ? 2 : 0); }
      else { out += HEX[Math.floor(film.rand(seed * 977 + i * 31 + Math.floor(t * 30))() * 16)]; changed.push(1); }
    }
    return [out, changed];
  };
  // a name at time t: as committed, turning red, and back
  const nameAt = (orig, neu, k, t) => {
    const [, , r0, r1] = T.hop[k];
    if (t < r0) return [orig, null, 0];
    if (t < T.undo[0]) return [...roll(orig, neu, t, r0, r1, k + 1), 1];
    const u0 = T.undo[0] + (4 - k) * 0.12, u1 = u0 + 0.6;
    if (t < u1) return [...roll(neu, orig, t, u0, u1, k + 9), 1 - film.at(t, u0, u1)];
    return [orig, null, 0];
  };
  const font = (f, bold) => (c.font = `${bold ? "bold " : ""}${f}px Mono`);
  const hashText = (s, ch, x, y, f, bold, redness) => {
    font(f, bold); c.fillStyle = INK;
    if (!ch) return c.fillText(s, x, y);
    const red = film.mix(INK, RED, redness);
    for (let i = 0; i < s.length; i++) { c.fillStyle = ch[i] ? red : INK; c.fillText(s[i], x + i * f * ADV, y); }
  };
  const text = (s, x, y, color = INK) => { c.fillStyle = color; c.fillText(s, x, y); };
  // a line drawn by hand up to p: it wobbles a little and the pressure changes along it
  const stroke = (pts, p, color, width, seed, shake = 1.4) => {
    if (p <= 0) return;
    const seg = []; let len = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); len += l; }
    let left = len * p; const line = [pts[0]];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const a = pts[i - 1], b = pts[i], l = seg[i - 1] || 1e-6, u = Math.min(1, left / l), n = Math.max(1, Math.ceil(l * u / (width * 9)));
      const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
      for (let j = 1; j <= n; j++) {
        const q = (j / n) * u, wob = film.noise(q * l / (width * 34), i, seed) * width * shake * 0.6 * Math.min(1, q * l / (width * 4), (1 - q) * l / (width * 4) + 0.15);
        line.push([a[0] + dx * l * q - dy * wob, a[1] + dy * l * q + dx * wob]);
      }
      left -= l;
    }
    c.strokeStyle = color; c.lineCap = c.lineJoin = "round";
    const step = 6;
    for (let i = 0; i < line.length - 1; i += step) {
      const end = Math.min(line.length - 1, i + step);
      c.lineWidth = width * (0.92 + 0.2 * film.noise(i * 0.13, 2, seed)); c.beginPath(); c.moveTo(...line[i]);
      for (let j = i + 1; j <= end; j++) c.lineTo(...line[j]);
      c.stroke();
    }
  };
  const typed = (t) => Math.max(0, Math.min(40, Math.floor((t - T.hashTypeStart) * T.hashRate)));

  /* ---------------- the correction, as pen strokes (also what the pen in the scene follows) ---------------- */
  const gx = L.g.x, base = L.lineY(L90) + FF * 0.8, cw = FF * ADV;
  const caret = [[gx - 3.4, base + 7.4], [gx, base + 1.8], [gx + 3.4, base + 7.4]];
  const hand = [];
  for (let a = 0; a <= 1.001; a += 0.07) hand.push([gx + 2.1 * Math.cos(-0.7 - a * 5.6), base - 12.4 + 2.6 * Math.sin(-0.7 - a * 5.6)]);
  hand.push([gx + 2.2, base - 15], [gx + 2.2, base - 11], [gx + 2.1, base - 8.4], [gx + 1.2, base - 7.1], [gx - 0.5, base - 6.9], [gx - 2, base - 7.6]);
  const along = (pts, p) => {
    const l = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); let d = p * l.reduce((a, b) => a + b, 0);
    for (let i = 0; i < l.length; i++) { if (d <= l[i]) { const u = d / l[i]; return [film.lerp(pts[i][0], pts[i + 1][0], u), film.lerp(pts[i][1], pts[i + 1][1], u)]; } d -= l[i]; }
    return pts.at(-1);
  };
  const line90At = (t, col) => {
    const drop = film.at(t, ...T.gDrop, "out"), back = film.at(t, T.undo[0], T.undo[0] + 0.45, "inOut"), open = drop * (1 - back);
    font(FF); text(line90.slice(0, cut), col.x, base); text(line90.slice(cut), col.x + cut * cw + open * cw, base);
    const pen = 1 - drop;
    if (pen > 0 && t > T.caret[0]) {
      c.save(); c.globalAlpha = Math.min(1, pen * 1.4);
      stroke(caret, film.at(t, ...T.caret, "linear"), RED, 1.05, 51, 0.5);
      c.translate(cw * 0.5 * drop, 10.5 * drop); stroke(hand, film.at(t, ...T.gWrite, "linear"), RED, 1.05, 52, 0.4);
      c.restore();
    }
    if (open > 0) { c.save(); c.globalAlpha = film.clamp(drop * 1.6 - 0.6) * (1 - back); font(FF, true); text("g", gx, film.lerp(base - 5, base, drop), RED); c.restore(); }
  };

  /* ---------------- the routes between names ---------------- */
  const bx = L.bodyX + 2320;                                     // right of everything in the commit
  const fanX = (i) => L.nameX + 15.4 * TF * ADV + (10 - i) * 13, fanY = (i) => L.filesY - 62 - i * 9;
  const nameEnd = (i) => L.nameX + (G.files[i].name.length + 0.6) * TF * ADV;
  const mid = (i) => L.treeY(i + 1) + TF * 0.52;
  const down = [[L.commitTreeHash.x + 40 * BF * ADV + 16, L.bodyY(0) + BF * 0.5], [bx, L.bodyY(0) + BF * 0.5], [bx, L.tree.y - 46], [L.tree.x + 30, L.tree.y - 46], [L.tree.x + 30, L.tree.y - 2]];
  const under = L.treeY(R + 1) + TF * 1.06;
  const routes = [
    [[gx + 2 * cw, base + 2.6], [L.cols[R].x - 16, base + 2.6], [L.cols[R].x - 16, L.blob.y + 4.5], [L.blob.x + 40 * 13 * ADV, L.blob.y + 4.5]],
    [[L.cols[R].x + 24, L.filesY - 20], [L.cols[R].x + 24, fanY(R)], [fanX(R), fanY(R)], [fanX(R), mid(R)], [nameEnd(R), mid(R)], [L.nameX + 6 * TF * ADV + 4, under], [L.entryX, under]],
    [[L.entryX - 6, under], [L.tree.x - 34, under], [L.tree.x - 34, L.treeY(0) + TF * 1.06], [L.treeHash.x + 40 * TF * ADV, L.treeY(0) + TF * 1.06]],
    [...down].reverse().concat([[L.commitTreeHash.x + 40 * BF * ADV, L.bodyY(0) + BF * 1.06], [L.commitTreeHash.x, L.bodyY(0) + BF * 1.06]]),
    [[L.bodyX - 6, L.bodyY(0) + BF * 1.06], [L.commit.x - 44, L.bodyY(0) + BF * 1.06], [L.commit.x - 44, CF * 1.02], [L.commitName.x + 40 * CF * ADV, CF * 1.02]],
  ];
  const ring = []; for (let a = 0; a <= 1.1; a += 0.02) { const n = -2.4 + a * Math.PI * 2; ring.push([L.typo.x + Math.cos(n) * (31 + a * 4), L.typo.y + Math.sin(n) * (12.5 + a * 1.8)]); }

  /* ---------------- one moment of the sheet ---------------- */
  function draw(ctx, t, vis) {
    c = ctx; c.textBaseline = "alphabetic"; c.globalAlpha = 1;
    if (vis(-40, 140)) {
      const [s, ch, red] = nameAt(G.commit, G.newCommit, 4, t);
      font(CF, true); text("commit", L.commit.x, CF * 0.8); hashText(s.slice(0, typed(t)), ch, L.commitName.x, CF * 0.8, CF, true, red);
    }
    let left = Math.floor(film.at(t, ...T.bodyType, "linear") * body.reduce((a, b) => a + b.length, 0));
    body.forEach((line, i) => {
      const y = L.bodyY(i) + BF * 0.8, n = Math.min(line.length, Math.max(0, left)); left -= line.length;
      if (n <= 0) return;
      font(BF); text(line.slice(0, i ? n : Math.min(5, n)), L.bodyX, y);
      if (!i && n > 5) { const [s, ch, red] = nameAt(G.tree, G.newTree, 3, t); hashText(s.slice(0, n - 5), ch, L.commitTreeHash.x, y, BF, false, red); }
    });
    if (t > T.note) { // pencil: what the number means
      const x = L.bodyX + "author Linus Torvalds <torvalds@ppc970.osdl.org> ".length * BF * ADV, y = L.bodyY(1) + BF * 0.98;
      stroke([[x, y + 3], [x + 10 * BF * ADV, y + 1]], film.at(t, T.note, T.note + 0.6, "linear"), PENCIL, 2.8, 3);
      const s = "Thu 7 Apr 2005, 15:13:13"; font(36); text(s.slice(0, Math.ceil(s.length * film.at(t, T.note + 0.3, T.note + 1.1, "linear"))), x + 17.2 * BF * ADV, L.bodyY(1) + BF * 0.8, PENCIL);
    }
    stroke(down, film.at(t, ...T.treeConnector), PENCIL, 2.8, 5);
    const hn = Math.floor(film.at(t, ...T.treeHeader, "linear") * 45);
    if (hn > 0) {
      const y = L.treeY(0) + TF * 0.8, [s, ch, red] = nameAt(G.tree, G.newTree, 2, t);
      font(TF, true); text("tree ".slice(0, hn), L.tree.x, y); if (hn > 5) hashText(s.slice(0, hn - 5), ch, L.treeHash.x, y, TF, true, red);
    }
    entries.forEach((e, i) => {
      const a = T.treeEntries[0] + i * (T.treeEntries[1] - T.treeEntries[0]) / 11, n = Math.floor(film.at(t, a, a + 0.28, "linear") * (52 + e.name.length)), y = L.treeY(i + 1) + TF * 0.8;
      if (n <= 0) return;
      font(TF); text(e.pre.slice(0, n), L.tree.x, y);
      if (n > 12) { const [s, ch, red] = i === R ? nameAt(e.hash, G.newBlob, 1, t) : [e.hash, null, 0]; hashText(s.slice(0, n - 12), ch, L.entryX, y, TF, false, red); }
      if (n > 52) { font(TF); text(e.name.slice(0, n - 52), L.entryX + 40 * TF * ADV, y); }
    });
    stroke([[L.nameX - 5, under], [L.nameX + 6.3 * TF * ADV, under + 2]], film.at(t, ...T.readmeUnderline, "linear"), PENCIL, 3, 8);
    const fp = film.at(t, ...T.fanLines);
    if (fp > 0) G.files.forEach((f, i) => {
      c.globalAlpha = i === R ? 1 : 0.6;
      stroke([[nameEnd(i), mid(i)], [fanX(i), mid(i)], [fanX(i), fanY(i)], [L.cols[i].x + 24, fanY(i)], [L.cols[i].x + 24, L.filesY - 20]], fp, PENCIL, i === R ? 3 : 2.2, 20 + i, 0.8);
      c.globalAlpha = 1;
    });
    const rows = 259 * film.at(t, ...T.print, "linear");
    if (rows > 0) G.files.forEach((f, i) => {
      const col = L.cols[i];
      if (vis(L.filesY - 20, 60)) {
        font(18, true); text(f.name, col.x, L.filesY);
        const [s, ch, red] = i === R ? nameAt(f.blob, G.newBlob, 0, t) : [f.blob, null, 0];
        font(13); text("blob ", col.x, L.blob.y, PENCIL); hashText(s, ch, col.x + 5 * 13 * ADV, L.blob.y, 13, i === R && !!ch, red);
      }
      font(FF); c.fillStyle = INK;
      for (let j = 0; j < Math.min(f.lines.length, Math.floor(rows)); j++) {
        if (!vis(L.lineY(j) - FLH, FLH * 3)) continue;
        if (i === R && j === L90) { line90At(t, col); font(FF); c.fillStyle = INK; } else c.fillText(f.lines[j], col.x, L.lineY(j) + FF * 0.8);
      }
    });
    const fade = 1 - film.at(t, T.undo[0], T.undo[0] + 0.7);
    if (fade > 0 && t > T.hop[0][0]) {
      c.save(); c.globalAlpha = fade;
      T.hop.forEach(([a, b], k) => stroke(routes[k], film.at(t, a, b, "inOut"), RED, [1.5, 3.4, 3.4, 3.4, 5][k], 40 + k, 0.9));
      c.restore();
    }
    if (t > T.ringPen[0]) { // the last mark: the typo stays, ringed, and somebody wrote down why we came
      stroke(ring, film.at(t, ...T.ringPen, "inOut"), PENCIL, 2, 77, 0.3);
      const [a, b, l1, l2] = T.lastNote, w = (s, x, y, f, from, to, color, bold) => { font(f, bold); text(s.slice(0, Math.round(s.length * film.at(t, from, to, "linear"))), x, y, color); };
      stroke([[L.typo.x + 27, L.typo.y + 10], [L.typo.x + 90, L.note.y - 50], [L.note.x - 46, L.note.y - 13], [L.note.x - 14, L.note.y - 11]], film.at(t, a - 0.25, a + 0.25, "inOut"), PENCIL, 2, 78, 0.6);
      w(l1, L.note.x, L.note.y, 31, a, a + 0.9, INK, true); w(l2, L.note.x, L.note.y + 38, 21, a + 0.9, a + 1.6, PENCIL);
    }
  }
  return { draw, L, ADV, pen: { caret, hand, along } };
}
