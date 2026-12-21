// Preset pose & ekspresi Axac. Pakai: drawAxacPose(ctx, 'smug', { x, y, s })
// x,y = posisi telapak kaki (tengah), s = skala (tinggi badan kira-kira 1.05 * s px)
const AXAC_POSES = {
  netral:   { face: { eyes: 'normal', mouth: 'smile' } },
  smug:     { face: { eyes: 'smug', mouth: 'smirk', browAng: .15 }, headTilt: .06 },
  senang:   { face: { eyes: 'happy', mouth: 'grin' }, arms: { L: [2.2, .3], R: [2.2, .3] } },
  semangat: { face: { eyes: 'happy', mouth: 'teeth' }, arms: { L: [2.7, .3], R: [2.7, .3] } },
  kaget:    { face: { eyes: 'wide', mouth: 'o', browUp: 1 }, arms: { L: [2.5, .3], R: [2.5, .3] } },
  stop:     { face: { eyes: 'wide', mouth: 'o', browUp: 1 }, arms: { L: [.55, -.3], R: [1.9, 1.0] } },
  berpikir: { face: { eyes: 'half', look: [-.7, -.6], mouth: 'smirk', browOne: 1 }, arms: { L: [.3, -.1], R: { ik: [.03, -.74], bend: -1 } }, headTilt: .08 },
  lambai:   { face: { eyes: 'happy', mouth: 'grin' }, arms: { L: [.3, -.1], R: [2.35, .35] } },
  nunjuk:   { face: { eyes: 'normal', mouth: 'grin', look: [.8, 0] }, arms: { L: [.3, -.1], R: { ik: [.3, -.7], bend: 1 } } },
  jalan:    { face: { eyes: 'normal', mouth: 'smile' }, legs: { L: [.5, -.1], R: [-.4, -.7] }, arms: { L: [-.2, -.3], R: [.8, -.3] } },
  lari:     { lean: .18, face: { eyes: 'squint', mouth: 'teeth' }, legs: { L: [1.0, -.9], R: [-.7, -.2] }, arms: { L: [-.9, -.6], R: [1.3, -.8] } },
  sedih:    { sit: true, headTilt: .12, face: { eyes: 'normal', mouth: 'frown', look: [0, .7], browAng: .3 }, arms: { L: [.25, -.15], R: [.25, -.15] } },
  bosan:    { sit: true, face: { eyes: 'half', mouth: 'flat', look: [0, .5], browAng: .2 }, arms: { L: { ik: [-.12, -.7], bend: -1 }, R: { ik: [.12, -.7], bend: -1 } } },
  // pose tambahan untuk web
  ngetik:   { headTilt: .1, face: { eyes: 'half', mouth: 'smile', look: [.1, .6], browAng: .05 }, arms: { L: { ik: [.06, -.42], bend: 1 }, R: { ik: [.2, -.44], bend: -1 } } },
  pede:     { face: { eyes: 'smug', mouth: 'grin', browAng: .1 }, headTilt: -.05, arms: { L: [.9, -2.2], R: [.9, -2.2] } },
  ngacung:  { face: { eyes: 'wide', mouth: 'grin', browUp: .6 }, arms: { L: [.3, -.1], R: [2.55, .2] } },
};
function drawAxacPose(ctx, name, o = {}) {
  const p = AXAC_POSES[name] || AXAC_POSES.netral, s = o.s || 400;
  const opts = Object.assign({ x: 0, y: 0, s, shadow: false, cols: AX.torso }, p, o);
  if (p.sit) { opts.y += .2 * s; opts.legs = { L: [1.55, -2.1], R: [1.55, -2.1] }; }
  drawAxac(ctx, opts);
}
