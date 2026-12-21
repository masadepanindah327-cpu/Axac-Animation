// Perumahan Axac: satu rumah untuk tiap penghuni (data asli dari tabel requests), digambar di canvas.
// Status "masuk video" = rumah lebih besar + bendera; permintaan "kolam" = ada kolam renang.
(() => {
  const cv = document.getElementById('scene'); if (!cv) return;
  const ctx = cv.getContext('2d'), tip = document.getElementById('tip');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LW = 1200, LH = 340, WALL = ['#e0392f', '#2f63c9', '#f2b52a', '#3fa35b', '#7a4bc4', '#19b8c8'];
  let houses = [], extra = 0, k = 1, visible = true, raf = 0, lastT = 0, spots = [];
  const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  let trees = [];
  function layout() {
    const slot = i => { const back = i % 2 === 0, col = i >> 1; return { x: (back ? 75 : 130) + col * 112, base: back ? 190 : 322, back }; };
    spots = houses.map((h, i) => ({ ...slot(i), sc: h.big ? 1.22 : 1 }));
    trees = Array.from({ length: Math.max(0, 20 - houses.length) }, (_, j) => ({ ...slot(houses.length + j), sc: .9 + ((j * 37) % 5) / 20, tree: true }));
  }
  function tree(x, base, sc) {
    ctx.fillStyle = '#8a6a5a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(x - 5 * sc, base - 30 * sc, 10 * sc, 30 * sc); ctx.strokeRect(x - 5 * sc, base - 30 * sc, 10 * sc, 30 * sc);
    const C = [[0, -56, 23], [-17, -40, 19], [17, -40, 19]];
    ctx.lineWidth = 6; for (const [dx, dy, r] of C) { circle(ctx, x + dx * sc, base + dy * sc, r * sc); ctx.stroke(); }
    for (const [dx, dy, r] of C) { circle(ctx, x + dx * sc, base + dy * sc, r * sc); ctx.fillStyle = '#5fb36f'; ctx.fill(); }
    circle(ctx, x - 8 * sc, base - 62 * sc, 7 * sc); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
  }
  function update(items) {
    const seen = new Set(), list = [];
    for (const r of items || []) { if (!seen.has(r.username)) { seen.add(r.username); list.push(r); } }
    houses = list.slice(0, 20).map(r => ({ r, h: hash(r.username), big: r.status === 'masuk' || /mewah|besar|luas/i.test(r.wish || ''), pool: /kolam/i.test(r.wish || ''), flag: r.status === 'masuk' }));
    extra = Math.max(0, list.length - 20); layout();
    const inVideo = list.filter(r => r.status === 'masuk').length;
    document.getElementById('sceneCount').textContent = list.length
      ? `${list.length} rumah berdiri, ${inVideo} sudah masuk video.` : 'Lahan masih kosong. Jadi penghuni pertama lewat form request.';
    cv.setAttribute('aria-label', `Perumahan Axac: ${list.length} rumah, satu untuk tiap penghuni.`);
    const chips = document.getElementById('chips');
    chips.replaceChildren(...list.slice(0, 14).map(r => { const li = document.createElement('li'); li.textContent = '@' + r.username; if (r.status === 'masuk') li.className = 'in'; return li; }));
    draw(performance.now());
  }

  function house(x, base, sc, col, h, t) {
    const w = 74 * sc, ht = 56 * sc, top = base - ht, roofH = 34 * sc;
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.rect(x + w * .18, top - roofH * .7, w * .14, roofH * .7); ctx.fillStyle = '#8a6a5a'; ctx.fill(); ctx.stroke(); // cerobong
    ctx.beginPath(); ctx.rect(x - w / 2, top, w, ht); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(30,10,40,.16)'; ctx.fillRect(x + w * .22, top + 2, w * .28 - 2, ht - 4); // sisi teduh
    ctx.beginPath(); ctx.moveTo(x - w * .6, top); ctx.lineTo(x, top - roofH); ctx.lineTo(x + w * .6, top); ctx.closePath(); ctx.fillStyle = '#4a4350'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(x - w * .09, base - ht * .55, w * .18, ht * .55); ctx.fillStyle = '#fff5dc'; ctx.fill(); ctx.stroke(); // pintu
    const glow = .75 + .25 * Math.sin(t / 700 + h);
    for (const sx of [-.32, .32]) { ctx.beginPath(); ctx.rect(x + sx * w - w * .09, top + ht * .22, w * .18, w * .16); ctx.fillStyle = `rgba(255,226,120,${glow})`; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  function draw(t) {
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, LW, LH);
    const sec = t / 1000;
    // matahari
    const sx = 1090, sy = 62; ctx.save(); ctx.translate(sx, sy); ctx.rotate(sec * .15);
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(0, -52); ctx.lineTo(7, -34); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore(); circle(ctx, sx, sy, 30); fillStroke(ctx, '#ffd23a', 4);
    // awan melayang
    for (const [i, y, s, v] of [[0, 52, 34, 9], [1, 96, 26, 6], [2, 40, 22, 12]]) drawCloud(ctx, ((sec * v + i * 420) % (LW + 240)) - 120, y, s, i + 2, .95);
    // bukit
    ctx.fillStyle = '#9fd8dc'; ctx.beginPath(); ctx.ellipse(250, 160, 340, 78, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c4b3ea'; ctx.beginPath(); ctx.ellipse(820, 165, 400, 66, 0, Math.PI, 0); ctx.fill();
    // halaman, jalan
    ctx.fillStyle = '#a8dcae'; ctx.fillRect(0, 150, LW, 52);
    ctx.fillStyle = '#e8dfcf'; ctx.fillRect(0, 196, LW, 10); ctx.fillRect(0, 240, LW, 8);
    ctx.fillStyle = '#5b5560'; ctx.fillRect(0, 206, LW, 34);
    ctx.fillStyle = '#f6f1e6'; for (let x = -((sec * 20) % 60); x < LW; x += 60) ctx.fillRect(x, 222, 30, 3);
    ctx.fillStyle = '#8fd19e'; ctx.fillRect(0, 248, LW, LH - 248);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(LW, 150); ctx.moveTo(0, 248); ctx.lineTo(LW, 248); ctx.stroke();
    // bunga di halaman depan
    const FL = ['#ffd23a', '#e0392f', '#fff5dc', '#7a4bc4'];
    for (let i = 0; i < 44; i++) { const fx = (i * 97) % 1180 + 10, fy = 256 + (i * 53) % 74; circle(ctx, fx, fy, 3); ctx.fillStyle = FL[i % 4]; ctx.fill(); }
    // rumah dan pohon (belakang dulu)
    const all = [...spots.map((p, i) => ({ p, i })), ...trees.map(p => ({ p, i: -1 }))].sort((a, b) => a.p.base - b.p.base);
    for (const { p, i } of all) {
      if (i < 0) { tree(p.x, p.base, p.sc); continue; }
      const h = houses[i], col = WALL[h.h % WALL.length];
      if (h.pool) { rrect(ctx, p.x + 46 * p.sc, p.base - 10, 44, 18, 6); fillStroke(ctx, '#8fd8ff', 3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(p.x + 52 * p.sc, p.base - 6, 14, 3); }
      house(p.x, p.base, p.sc, col, h.h, t);
      if (h.flag) { const fy = p.base - (56 + 34) * p.sc - 4; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, fy + 34); ctx.lineTo(p.x, fy); ctx.stroke(); const wv = Math.sin(sec * 4 + h.h) * 3; ctx.beginPath(); ctx.moveTo(p.x, fy); ctx.lineTo(p.x + 26, fy + 6 + wv); ctx.lineTo(p.x, fy + 14); ctx.closePath(); ctx.fillStyle = '#ffd23a'; ctx.fill(); ctx.stroke(); }
    }
    for (let n = 0; n < 4; n++) { // lampu jalan
      const lx = 230 + n * 300, pulse = .55 + .25 * Math.sin(sec * 2 + n);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx, 200); ctx.lineTo(lx, 150); ctx.stroke();
      circle(ctx, lx, 146, 15); ctx.fillStyle = `rgba(255,226,120,${pulse * .5})`; ctx.fill(); circle(ctx, lx, 146, 7); fillStroke(ctx, '#ffd23a', 3);
    }
    if (!houses.length) { // lahan kosong: papan nama dan Axac sedih
      ctx.fillStyle = '#8a6a5a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.fillRect(560, 120, 8, 40); ctx.strokeRect(560, 120, 8, 40);
      rrect(ctx, 470, 72, 260, 58, 8); fillStroke(ctx, '#fff5dc', 4); text(ctx, 'LAHAN KOSONG', 600, 101, 26, INK);
      drawAxacPose(ctx, 'sedih', { x: 360, y: 306, s: 120 });
    } else {
      const w = sec * 5; const wx = ((sec * 42) % (LW + 200)) - 100, swing = Math.sin(w * 2);
      drawAxacPose(ctx, 'jalan', { x: wx, y: 244 + Math.abs(swing) * -1.5, s: 78, legs: { L: [.55 * swing, -.15 - .25 * Math.max(0, -swing)], R: [-.55 * swing, -.15 - .25 * Math.max(0, swing)] }, arms: { L: [-.35 * swing, -.3], R: [.35 * swing, -.3] } });
    }
    if (extra) text(ctx, `+${extra} rumah lagi`, 1100, 330, 18, INK);
  }
  function loop(now) { raf = 0; if (!visible || document.hidden) return; if (now - lastT > 33) { lastT = now; draw(now); } raf = requestAnimationFrame(loop); }
  function start() { if (!RM && !raf && visible) raf = requestAnimationFrame(loop); }
  function resize() { const w = cv.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2); k = w * dpr / LW; cv.width = Math.round(w * dpr); cv.height = Math.round(LH * k); draw(performance.now()); }
  new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) start(); }, { threshold: .05 }).observe(cv);
  document.addEventListener('visibilitychange', start);
  // keterangan saat disentuh atau di-hover
  function hit(e) {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LW, y = (e.clientY - r.top) / r.height * LH;
    const i = spots.findIndex(p => Math.abs(x - p.x) < 44 * p.sc && y < p.base + 4 && y > p.base - 100 * p.sc);
    if (i < 0) { tip.hidden = true; return; }
    const h = houses[i].r, st = { menunggu: 'menunggu dicek', masuk: 'masuk video', ditunda: 'ditunda' }[h.status] || '';
    tip.textContent = `@${h.username}: ${h.wish} (${st})`; tip.hidden = false;
    tip.style.left = Math.min(Math.max(e.clientX - r.left, 80), r.width - 80) + 'px'; tip.style.top = Math.max(e.clientY - r.top - 12, 8) + 'px';
  }
  cv.addEventListener('pointermove', hit); cv.addEventListener('pointerdown', hit); cv.addEventListener('pointerleave', () => { tip.hidden = true; });
  window.AXAC_SCENE = { update };
  resize(); update([]); start();
})();
