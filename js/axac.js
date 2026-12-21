// ---------- AXAC: reel-local accessory layer (skill files stay untouched) ----------
// Base body/head/face = drawStick(). Hair + backward cap are drawn around it in the
// same head transform. Layer order: rear hair -> drawStick(hat none) -> temple tuft ->
// fringe (tucked under cap edge) -> cap crown -> cap details.
const AX = {
  hair: '#34306a', hairHi: 'rgba(140,130,230,.55)', bolt: '#ffd23a',
  cap: '#19b8c8', capDk: '#0e8796', capLt: '#6fe3ee', patch: '#1f2340',
  torso: PAL.purple,
};
const AX_HY = -.765, AX_HR = .19;

function axHeadTransform(ctx, o) {
  const s = o.s || 400, flip = o.flip || 1;
  ctx.translate(o.x, o.y);
  ctx.scale(s * flip, s * (o.squash || 1));
  ctx.rotate(o.lean || 0);
  ctx.translate(0, o.bob || 0);
  ctx.translate(0, AX_HY); ctx.rotate(o.headTilt || 0); ctx.translate(0, -AX_HY);
}
// one hair spike: base centre angle a (rad) at radius rb, tip at radius R, angle a+sw
function axSpike(ctx, a, R, sw, w = .2, fill = AX.hair, hi = true) {
  const hx = 0, hy = AX_HY, rb = .14;
  const b1 = [hx + Math.cos(a - w) * rb, hy + Math.sin(a - w) * rb];
  const b2 = [hx + Math.cos(a + w) * rb, hy + Math.sin(a + w) * rb];
  const tp = [hx + Math.cos(a + sw) * R, hy + Math.sin(a + sw) * R];
  const mid = [hx + Math.cos(a + sw * .3) * (R * .62), hy + Math.sin(a + sw * .3) * (R * .62)];
  ctx.beginPath(); ctx.moveTo(...b1);
  ctx.quadraticCurveTo(mid[0] + Math.sin(a) * .055, mid[1] - Math.cos(a) * .055, ...tp);
  ctx.quadraticCurveTo(mid[0] - Math.sin(a) * .02, mid[1] + Math.cos(a) * .02, ...b2);
  ctx.closePath(); fillStroke(ctx, fill, .015);
  if (hi) { ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * .2, hy + Math.sin(a) * .2); ctx.lineTo(hx + Math.cos(a + sw * .8) * (R * .93), hy + Math.sin(a + sw * .8) * (R * .93)); ctx.lineWidth = .005; ctx.strokeStyle = AX.hairHi; ctx.lineCap = 'round'; ctx.stroke(); }
}
const deg = d => d * Math.PI / 180;
function axRearHair(ctx) {
  const hy = AX_HY;
  const L = [[212, .36, .26], [160, .32, .18], [138, .29, .12]];
  const R = [[-24, .37, -.3], [-2, .38, -.26], [20, .32, -.18], [42, .28, -.12]];
  for (const [a, r, sw] of [...L, ...R]) axSpike(ctx, deg(a), r, sw, .34);
  // signature: chunky yellow lightning lock, left side, tip pointing up-left
  const B = [[.04, -.5], [-.12, .05], [-.01, .05], [-.05, .5], [.13, -.08], [.01, -.08], [.08, -.5]];
  ctx.save(); ctx.translate(-.255, hy - .075); ctx.rotate(1.92); const k = .31; ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(...B[0]); B.slice(1).forEach(q => ctx.lineTo(...q)); ctx.closePath(); fillStroke(ctx, AX.bolt, .05);
  ctx.restore();
}
function axCapBrim(ctx) {
  const hy = AX_HY;
  ctx.beginPath(); ctx.moveTo(-.175, hy - .19);
  ctx.bezierCurveTo(-.16, hy - .385, .16, hy - .385, .175, hy - .19);
  ctx.bezierCurveTo(.11, hy - .27, -.11, hy - .27, -.175, hy - .19); ctx.closePath();
  fillStroke(ctx, AX.capDk, .015);
}
function axEdgeY(x, xe) { const hy = AX_HY, ye = hy - .13, cy = hy - .066; const u = x / xe; return ye + (cy - ye) * (1 - u * u) / 2; }
function axFringe(ctx, tx) {
  const hy = AX_HY, xe = .165;
  // fringe spikes hanging from the cap edge
  const F = [[-.115, .022, -.02, AX.hair], [-.06, .012, .01, AX.hair], [-.012, .036, -.016, AX.hair], [.035, .014, .01, AX.hair], [.11, .02, .016, AX.hair]];
  for (const [x, len, lean, col] of F) {
    const xx = x + tx * .07, by = axEdgeY(x, xe) - .006;
    ctx.beginPath(); ctx.moveTo(xx - .026, by); ctx.quadraticCurveTo(xx - .01 + lean * .5, by + len * .7, xx + lean, by + len);
    ctx.quadraticCurveTo(xx + .012, by + len * .5, xx + .026, by); ctx.closePath(); fillStroke(ctx, col, .013);
  }
}
function axCap(ctx, o, tx, flipV) {
  const hy = AX_HY, xe = .165, ye = hy - .13, cy = hy - .066;
  const crown = () => { ctx.beginPath(); ctx.moveTo(-xe, ye); ctx.bezierCurveTo(-xe - .035, hy - .33, xe + .035, hy - .33, xe, ye); ctx.quadraticCurveTo(0, cy, -xe, ye); ctx.closePath(); };
  ctx.save(); ctx.translate(tx * .04, 0);
  crown(); ctx.fillStyle = AX.cap; ctx.fill();
  ctx.save(); crown(); ctx.clip();
  // sweatband strip along lower edge
  ctx.beginPath(); ctx.moveTo(-xe - .01, ye + .0); ctx.quadraticCurveTo(0, cy, xe + .01, ye); ctx.lineTo(xe + .01, ye - .026); ctx.quadraticCurveTo(0, cy - .026, -xe - .01, ye - .026); ctx.closePath(); ctx.fillStyle = AX.capDk; ctx.fill();
  // panel seams
  ctx.strokeStyle = AX.capDk; ctx.lineWidth = .007; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, hy - .274); ctx.quadraticCurveTo(sd * .085, hy - .26, sd * .08, hy - .1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hy - .274); ctx.quadraticCurveTo(sd * .17, hy - .245, sd * .165, hy - .12); ctx.stroke();
  }
  // stitching along sweatband top
  ctx.setLineDash([.011, .009]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = .004;
  ctx.beginPath(); ctx.moveTo(-xe, ye - .032); ctx.quadraticCurveTo(0, cy - .032, xe, ye - .032); ctx.stroke(); ctx.setLineDash([]);
  // shade right, shine left
  ctx.fillStyle = 'rgba(0,40,70,.2)'; ctx.fillRect(.05, hy - .3, .2, .25);
  ctx.beginPath(); ctx.ellipse(-.085, hy - .245, .05, .018, -.5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
  ctx.restore();
  crown(); ctx.lineWidth = .015; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  // eyelets + top button
  for (const sd of [-1, 1]) { circle(ctx, sd * .122, hy - .2, .0085); fillStroke(ctx, AX.capDk, .005); }
  circle(ctx, 0, hy - .274, .013); fillStroke(ctx, AX.capDk, .007);
  // adjuster strap (front, because the cap is backwards)
  const sy = axEdgeY(0, xe) - .046;
  ctx.beginPath(); ctx.roundRect(-.047, sy, .094, .03, .006); fillStroke(ctx, '#2b2f3a', .008);
  for (const hx of [-.02, .02]) { circle(ctx, hx, sy + .015, .0065); ctx.fillStyle = '#9aa3b5'; ctx.fill(); }
  // emblem patch: navy disc, white A, lightning crossbar
  ctx.save(); ctx.translate(tx * .03, hy - .205);
  if (flipV < 0) ctx.scale(-1, 1);
  circle(ctx, 0, 0, .04); fillStroke(ctx, AX.patch, .008);
  ctx.setLineDash([.008, .006]); circle(ctx, 0, 0, .034); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = .003; ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(-.02, .02); ctx.lineTo(0, -.024); ctx.lineTo(.02, .02); ctx.lineWidth = .009; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-.013, .006); ctx.lineTo(-.002, .003); ctx.lineTo(-.005, .012); ctx.lineTo(.012, .004); ctx.lineWidth = .006; ctx.strokeStyle = AX.bolt; ctx.stroke();
  ctx.restore();
  ctx.restore();
}
function drawAxac(ctx, o) {
  const tx = (o.face && o.face.turn) || 0, flip = o.flip || 1;
  const o2 = Object.assign({}, o, { hat: 'none', cols: o.cols || AX.torso });
  ctx.save(); axHeadTransform(ctx, o); axRearHair(ctx); axCapBrim(ctx); ctx.restore();
  drawStick(ctx, o2);
  ctx.save(); axHeadTransform(ctx, o); axFringe(ctx, tx); axCap(ctx, o, tx, flip); ctx.restore();
}
