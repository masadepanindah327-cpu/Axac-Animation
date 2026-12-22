// Perumahan Axac: satu rumah untuk tiap penghuni (data asli dari tabel requests), digambar di canvas.
// Status "masuk video" = rumah lebih besar + bendera; permintaan "kolam" = kolam renang; kostum penghuni mengikuti permintaannya.
(() => {
  const cv = document.getElementById('scene'); if (!cv) return;
  const ctx = cv.getContext('2d'), tip = document.getElementById('tip'), hero = cv.closest('.hero');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LW = 1400, LH = 340, MAX = 24, WALL = ['#e0392f', '#2f63c9', '#f2b52a', '#3fa35b', '#7a4bc4', '#19b8c8'];
  const SHIRT = [PAL.red, PAL.blue, PAL.yellow, PAL.green, PAL.purple, PAL.navy];
  let houses = [], spots = [], trees = [], walkers = [], extra = 0, k = 1, visible = true, raf = 0, lastT = 0, shown = 0, total = 0, tween = 0;
  const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const WHITE = ['#f6f1e8', '#f6f1e8'], SUIT = ['#2b2230', '#2b2230'];
  function costume(h) { // kostum dari permintaan asli
    const w = h.r.wish || '';
    if (/dokter|ustadz/i.test(w)) return { cols: WHITE, hat: 'none' };
    if (/polisi/i.test(w)) return { cols: PAL.navy, hat: 'sailor' };
    if (/tentara/i.test(w)) return { cols: PAL.green, hat: 'captain' };
    if (/ceo|bos|kaya/i.test(w)) return { cols: SUIT, hat: 'none' };
    return { cols: SHIRT[h.h % SHIRT.length], hat: h.h % 3 === 0 ? 'bandana' : 'none' };
  }
  function layout() {
    const slot = i => { const back = i % 2 === 0, col = i >> 1; return { x: (back ? 80 : 135) + col * 108, base: back ? 190 : 322, back }; };
    spots = houses.map((h, i) => ({ ...slot(i), sc: h.big ? 1.2 : 1 }));
    trees = Array.from({ length: Math.max(0, MAX - houses.length) }, (_, j) => ({ ...slot(houses.length + j), sc: .9 + ((j * 37) % 5) / 20 }));
    walkers = houses.slice(0, 16).map((h, i) => ({ ...costume(h), h: h.h, back: i % 2 === 0, speed: 14 + (h.h % 22), dir: h.h % 2 ? 1 : -1, off: (h.h % 1400) }));
  }
  function update(items) {
    const seen = new Set(), list = [];
    for (const r of items || []) { if (!seen.has(r.username)) { seen.add(r.username); list.push(r); } }
    houses = list.slice(0, MAX).map(r => ({ r, h: hash(r.username), big: r.status === 'masuk' || /mewah|besar|luas/i.test(r.wish || ''), pool: /kolam/i.test(r.wish || ''), flag: r.status === 'masuk' }));
    extra = Math.max(0, list.length - MAX); layout();
    total = list.length; const inVideo = list.filter(r => r.status === 'masuk').length;
    const label = document.getElementById('sceneCount');
    const say = n => { label.textContent = n ? `${n} rumah berdiri, ${inVideo} sudah masuk video.` : 'Lahan masih kosong. Jadi penghuni pertama lewat form request.'; };
    if (RM || !total) { shown = total; say(total); } else { const t0 = performance.now(); cancelAnimationFrame(tween); const step = now => { const p = Math.min(1, (now - t0) / 900); shown = Math.round(total * (1 - Math.pow(1 - p, 3))); say(shown); if (p < 1) tween = requestAnimationFrame(step); }; tween = requestAnimationFrame(step); }
    cv.setAttribute('aria-label', `Perumahan Axac: ${total} rumah, satu untuk tiap penghuni.`);
    document.getElementById('chips').replaceChildren(...list.slice(0, 24).map(r => { const li = document.createElement('li'); li.textContent = '@' + r.username; if (r.status === 'masuk') li.className = 'in'; return li; }));
    draw(performance.now());
  }

  function tree(x, base, sc) {
    ctx.fillStyle = '#8a6a5a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(x - 5 * sc, base - 30 * sc, 10 * sc, 30 * sc); ctx.strokeRect(x - 5 * sc, base - 30 * sc, 10 * sc, 30 * sc);
    const C = [[0, -56, 23], [-17, -40, 19], [17, -40, 19]];
    ctx.lineWidth = 6; for (const [dx, dy, r] of C) { circle(ctx, x + dx * sc, base + dy * sc, r * sc); ctx.stroke(); }
    for (const [dx, dy, r] of C) { circle(ctx, x + dx * sc, base + dy * sc, r * sc); ctx.fillStyle = '#5fb36f'; ctx.fill(); }
    circle(ctx, x - 8 * sc, base - 62 * sc, 7 * sc); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
  }
  function house(x, base, sc, col, h, t, smoke) {
    const w = 74 * sc, ht = 56 * sc, top = base - ht, roofH = 34 * sc;
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
    if (smoke) for (let i = 0; i < 3; i++) { const p = ((t / 1800) + i / 3) % 1; circle(ctx, x + w * .25 + Math.sin(p * 6 + h) * 6, top - roofH * .7 - p * 46, 5 + p * 9); ctx.fillStyle = `rgba(246,241,230,${.85 * (1 - p)})`; ctx.fill(); }
    ctx.beginPath(); ctx.rect(x + w * .18, top - roofH * .7, w * .14, roofH * .7); ctx.fillStyle = '#8a6a5a'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(x - w / 2, top, w, ht); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(30,10,40,.16)'; ctx.fillRect(x + w * .22, top + 2, w * .28 - 2, ht - 4);
    ctx.beginPath(); ctx.moveTo(x - w * .6, top); ctx.lineTo(x, top - roofH); ctx.lineTo(x + w * .6, top); ctx.closePath(); ctx.fillStyle = '#4a4350'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(x - w * .09, base - ht * .55, w * .18, ht * .55); ctx.fillStyle = '#fff5dc'; ctx.fill(); ctx.stroke();
    const glow = .75 + .25 * Math.sin(t / 700 + h);
    for (const sx of [-.32, .32]) { ctx.beginPath(); ctx.rect(x + sx * w - w * .09, top + ht * .22, w * .18, w * .16); ctx.fillStyle = `rgba(255,226,120,${glow})`; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  function car(x, y, col, dir) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    rrect(ctx, -26, -14, 52, 16, 5); fillStroke(ctx, col, 3);
    ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-8, -25); ctx.lineTo(10, -25); ctx.lineTo(17, -14); ctx.closePath(); fillStroke(ctx, col, 3);
    ctx.fillStyle = '#cfeaf7'; ctx.fillRect(-6, -22, 7, 7); ctx.fillRect(4, -22, 7, 7);
    for (const wx of [-14, 14]) { circle(ctx, wx, 2, 6); fillStroke(ctx, '#2b2230', 2.5); }
    ctx.restore();
  }
  function bird(x, y, t) { const f = Math.sin(t * 9) * 6; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 12, y - f); ctx.quadraticCurveTo(x - 5, y - 6, x, y); ctx.quadraticCurveTo(x + 5, y - 6, x + 12, y - f); ctx.stroke(); }
  function walker(w, sec, y) {
    const span = LW + 120, raw = (sec * w.speed + w.off) % span, x = w.dir > 0 ? raw - 60 : LW + 60 - raw, sw = Math.sin(sec * 4 + w.h);
    drawStick(ctx, { x, y: y - Math.abs(sw) * 1.5, s: 36, flip: w.dir, cols: w.cols, hat: w.hat, shadow: false, face: { eyes: 'normal', mouth: 'smile' },
      legs: { L: [.5 * sw, -.15], R: [-.5 * sw, -.15] }, arms: { L: [-.4 * sw, -.25], R: [.4 * sw, -.25] } });
  }

  function draw(t) {
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, LW, LH);
    const sec = RM ? 0 : t / 1000;
    const sx = 1290, sy = 62; ctx.save(); ctx.translate(sx, sy); ctx.rotate(sec * .15);
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(0, -52); ctx.lineTo(7, -34); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore(); circle(ctx, sx, sy, 30); fillStroke(ctx, '#ffd23a', 4);
    for (const [i, y, s, v] of [[0, 52, 34, 9], [1, 96, 26, 6], [2, 40, 22, 12], [3, 74, 30, 7]]) drawCloud(ctx, ((sec * v + i * 380) % (LW + 240)) - 120, y, s, i + 2, .95);
    for (let i = 0; i < 4; i++) bird(((sec * (46 + i * 9) + i * 330) % (LW + 80)) - 40, 36 + (i * 23) % 70 + Math.sin(sec * 1.5 + i) * 6, sec + i);
    ctx.fillStyle = '#9fd8dc'; ctx.beginPath(); ctx.ellipse(280, 160, 380, 78, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c4b3ea'; ctx.beginPath(); ctx.ellipse(950, 165, 460, 66, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#a8dcae'; ctx.fillRect(0, 150, LW, 52);
    ctx.fillStyle = '#e8dfcf'; ctx.fillRect(0, 196, LW, 10); ctx.fillRect(0, 240, LW, 8);
    ctx.fillStyle = '#5b5560'; ctx.fillRect(0, 206, LW, 34);
    ctx.fillStyle = '#f6f1e6'; for (let x = -((sec * 20) % 60); x < LW; x += 60) ctx.fillRect(x, 222, 30, 3);
    ctx.fillStyle = '#8fd19e'; ctx.fillRect(0, 248, LW, LH - 248);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(LW, 150); ctx.moveTo(0, 248); ctx.lineTo(LW, 248); ctx.stroke();
    const FL = ['#ffd23a', '#e0392f', '#fff5dc', '#7a4bc4'];
    for (let i = 0; i < 52; i++) { const fx = (i * 97) % 1380 + 10, fy = 256 + (i * 53) % 74; circle(ctx, fx, fy, 3 + Math.sin(sec * 2 + i) * .6); ctx.fillStyle = FL[i % 4]; ctx.fill(); }
    // rumah, pohon, dan penghuni yang berjalan: diurutkan dari belakang ke depan
    const all = [...spots.map((p, i) => ({ p, i, b: p.base })), ...trees.map(p => ({ p, i: -1, b: p.base })), ...walkers.map(w => ({ w, b: w.back ? 202 : 252 }))].sort((a, b) => a.b - b.b);
    for (const it of all) {
      if (it.w) { walker(it.w, sec, it.b); continue; }
      if (it.i < 0) { tree(it.p.x, it.p.base, it.p.sc); continue; }
      const h = houses[it.i], p = it.p, col = WALL[h.h % WALL.length];
      if (h.pool) { rrect(ctx, p.x + 46 * p.sc, p.base - 10, 44, 18, 6); fillStroke(ctx, '#8fd8ff', 3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(p.x + 52 * p.sc + Math.sin(sec * 3) * 6 + 6, p.base - 6, 14, 3); }
      house(p.x, p.base, p.sc, col, h.h, t, h.big);
      if (h.flag) { const fy = p.base - (56 + 34) * p.sc - 4; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, fy + 34); ctx.lineTo(p.x, fy); ctx.stroke(); const wv = Math.sin(sec * 4 + h.h) * 3; ctx.beginPath(); ctx.moveTo(p.x, fy); ctx.lineTo(p.x + 26, fy + 6 + wv); ctx.lineTo(p.x, fy + 14); ctx.closePath(); ctx.fillStyle = '#ffd23a'; ctx.fill(); ctx.stroke(); }
    }
    for (let n = 0; n < 5; n++) { const lx = 230 + n * 300, pulse = .55 + .25 * Math.sin(sec * 2 + n); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx, 200); ctx.lineTo(lx, 150); ctx.stroke(); circle(ctx, lx, 146, 15); ctx.fillStyle = `rgba(255,226,120,${pulse * .5})`; ctx.fill(); circle(ctx, lx, 146, 7); fillStroke(ctx, '#ffd23a', 3); }
    // mobil di jalan
    for (const [sp, y, col, dir, off] of [[95, 226, '#e0392f', 1, 0], [75, 234, '#2f63c9', -1, 500], [60, 226, '#f2b52a', 1, 900]]) {
      const raw = (sec * sp + off) % (LW + 160); car(dir > 0 ? raw - 80 : LW + 80 - raw, y, col, dir);
    }
    if (!houses.length) {
      ctx.fillStyle = '#8a6a5a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(660, 120, 8, 40); ctx.strokeRect(660, 120, 8, 40);
      rrect(ctx, 570, 72, 260, 58, 8); fillStroke(ctx, '#fff5dc', 4); text(ctx, 'LAHAN KOSONG', 700, 101, 26, INK);
      drawAxacPose(ctx, 'sedih', { x: 420, y: 306, s: 120 });
    } else {
      const wx = ((sec * 42) % (LW + 200)) - 100, sw = Math.sin(sec * 10);
      drawAxacPose(ctx, 'jalan', { x: wx, y: 244 - Math.abs(sw) * 1.5, s: 78, legs: { L: [.55 * sw, -.15 - .25 * Math.max(0, -sw)], R: [-.55 * sw, -.15 - .25 * Math.max(0, sw)] }, arms: { L: [-.35 * sw, -.3], R: [.35 * sw, -.3] } });
    }
    if (extra) text(ctx, `+${extra} rumah lagi`, 1290, 330, 18, INK);
  }
  function loop(now) { raf = 0; if (!visible || document.hidden) return; if (now - lastT > 33) { lastT = now; draw(now); } raf = requestAnimationFrame(loop); }
  function start() { if (!RM && !raf && visible) raf = requestAnimationFrame(loop); }
  function resize() { const w = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2); k = w * dpr / LW; cv.width = Math.round(w * dpr); cv.height = Math.round(LH * k); draw(performance.now()); }
  new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }, { threshold: .05 }).observe(cv);
  document.addEventListener('visibilitychange', start);
  function hit(e) {
    const r = cv.getBoundingClientRect(), hr = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LW, y = (e.clientY - r.top) / r.height * LH;
    const i = spots.findIndex(p => Math.abs(x - p.x) < 44 * p.sc && y < p.base + 4 && y > p.base - 100 * p.sc);
    if (i < 0) { tip.hidden = true; return; }
    const h = houses[i].r, st = { menunggu: 'menunggu dicek', masuk: 'masuk video', ditunda: 'ditunda' }[h.status] || '';
    tip.textContent = `@${h.username}: ${h.wish} (${st})`; tip.hidden = false;
    tip.style.left = Math.min(Math.max(e.clientX - hr.left, 90), hr.width - 90) + 'px'; tip.style.top = Math.max(e.clientY - hr.top - 12, 8) + 'px';
  }
  cv.addEventListener('pointermove', hit); cv.addEventListener('pointerdown', hit); cv.addEventListener('pointerleave', () => { tip.hidden = true; });
  window.AXAC_SCENE = { update };
  resize(); update([]); start();
})();
