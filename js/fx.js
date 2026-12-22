// Suara, musik, toast, confetti, ripple, huruf kinetik, dan scroll reveal.
// Semua suara disintesis lewat WebAudio (tanpa file audio) dan default MATI sampai pengunjung menyalakan.
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const get = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const put = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* storage diblokir */ } };
  let ac, bus, mus, noise, sfxOn = get('axac.sfx'), musOn = get('axac.mus');

  // Rantai keluaran: filter + kompresor supaya tidak pecah di speaker HP.
  function chain(c) {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .01; comp.release.value = .2;
    const sfx = c.createGain(); sfx.gain.value = .8; const m = c.createGain(); m.gain.value = 0;
    sfx.connect(lp); m.connect(lp); lp.connect(comp); comp.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * .2, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return { sfx, mus: m, noise: n };
  }
  function audio() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ({ sfx: bus, mus, noise } = chain(ac)); }
    if (ac.state !== 'running') ac.resume();
  }
  // satu nada: attack singkat, lalu meluruh (tanpa klik)
  function note(c, dest, f, t, d, type, v, a = .01) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05);
  }
  const SFX = {
    click: [[660, 0, .05]],
    send: [[880, 0, .05], [1175, .05, .08]],
    ok: [[523, 0, .09], [659, .09, .09], [784, .18, .09], [1047, .27, .22]],
    err: [[247, 0, .12, 'sawtooth'], [175, .12, .22, 'sawtooth']],
    unban: [[392, 0, .1], [523, .1, .1], [659, .2, .1], [784, .3, .25]],
    del: [[440, 0, .07, 'triangle'], [330, .07, .07, 'triangle'], [220, .14, .14, 'triangle']],
    save: [[659, 0, .07], [988, .08, .16]],
    pw: [[1319, 0, .05], [1175, .06, .05], [1568, .12, .2]],
  };
  // palu blokir: dentuman rendah + retakan singkat
  function thud() {
    if (!sfxOn) return;
    try {
      audio(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + .28);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.9, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + .45);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), ng = ac.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 1800;
      ng.gain.setValueAtTime(.6, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .09); s.connect(f); f.connect(ng); ng.connect(bus); s.start(t); s.stop(t + .12);
    } catch { /* audio tidak tersedia */ }
  }
  // klik mouse ala ASMR: tik tipis + dentum kecil, nadanya sedikit acak tiap klik; tekan lebih tajam daripada lepas
  function asmr(up) {
    if (!sfxOn) return;
    try {
      audio(); const t = ac.currentTime, v = up ? .5 : 1, r = .94 + Math.random() * .12;
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; s.playbackRate.value = r; bp.type = 'bandpass'; bp.frequency.value = (up ? 2500 : 3300) * r; bp.Q.value = 1.3;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55 * v, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + (up ? .02 : .032));
      s.connect(bp); bp.connect(g); g.connect(bus); s.start(t); s.stop(t + .05);
      const o = ac.createOscillator(), og = ac.createGain();
      o.frequency.setValueAtTime((up ? 150 : 115) * r, t); o.frequency.exponentialRampToValueAtTime(52, t + .045);
      og.gain.setValueAtTime(.0001, t); og.gain.linearRampToValueAtTime(.38 * v, t + .002); og.gain.exponentialRampToValueAtTime(.0001, t + .055);
      o.connect(og); og.connect(bus); o.start(t); o.stop(t + .07);
    } catch { /* audio tidak tersedia */ }
  }
  const CLICKABLE = 'a, button, select, summary, label[for], [role=button], input[type=checkbox], input[type=radio]';
  let downOn = false;
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest(CLICKABLE); downOn = !!b && !b.disabled; if (downOn) asmr(false); }, true);
  document.addEventListener('pointerup', () => { if (downOn) { downOn = false; asmr(true); } }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && e.target.closest && e.target.closest('button, a, summary')) asmr(false); }, true);
  document.addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button, a, summary')) asmr(true); }, true);
  function sfx(n) {
    if (!sfxOn || !SFX[n]) return;
    try { audio(); const t = ac.currentTime; for (const [f, o, d, ty] of SFX[n]) note(ac, bus, f, t + o, d, ty || 'square', .07); } catch { /* audio tidak tersedia */ }
  }

  // ---------- musik: loop asli 8 bar, akor C - Am - F - G, 88 BPM ----------
  const STEP = 60 / 88 / 2, hz = m => 440 * 2 ** ((m - 69) / 12);
  const PAD = [[60, 64, 67], [60, 64, 69], [60, 65, 69], [59, 62, 67]], ROOT = [48, 45, 41, 43];
  const MEL = [
    [76, 0, 79, 0, 81, 79, 0, 76], [76, 0, 74, 0, 72, 0, 74, 76], [81, 0, 79, 0, 76, 0, 79, 81], [79, 0, 76, 74, 76, 0, 74, 0],
    [84, 0, 81, 79, 81, 0, 79, 76], [76, 79, 0, 81, 0, 79, 76, 0], [81, 0, 84, 0, 81, 79, 0, 76], [79, 0, 74, 0, 79, 0, 0, 0],
  ];
  function playStep(c, d, nz, idx, t0) {
    const bar = (idx >> 3) % 8, s = idx % 8, ch = bar % 4, t = t0 + (s % 2 ? STEP * .1 : 0);
    if (s === 0) for (const m of PAD[ch]) note(c, d, hz(m), t0, STEP * 7.4, 'sine', .03, .18);
    if (s === 0) note(c, d, hz(ROOT[ch]), t0, STEP * 3.6, 'triangle', .13, .02);
    if (s === 4) note(c, d, hz(ROOT[ch]), t0, STEP * 2.6, 'triangle', .1, .02);
    if (s === 6 && bar % 2) note(c, d, hz(ROOT[ch] + 7), t0, STEP * 1.4, 'triangle', .07, .02);
    if (s % 4 === 0) { // kick lembut
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + .1);
      g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.2, t0 + .005); g.gain.exponentialRampToValueAtTime(.0001, t0 + .22);
      o.connect(g); g.connect(d); o.start(t0); o.stop(t0 + .25);
    }
    if (s % 2) { // hi-hat tipis
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = nz; f.type = 'highpass'; f.frequency.value = 6000;
      g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); src.connect(f); f.connect(g); g.connect(d); src.start(t); src.stop(t + .06);
    }
    if (s % 2 === 0) note(c, d, hz(PAD[ch][(s / 2) % 3] + 12), t, STEP * 1.6, 'triangle', .028, .005);
    if (MEL[bar][s]) note(c, d, hz(MEL[bar][s]), t, STEP * 1.9, 'triangle', .06, .01);
  }
  let timer, next = 0, idx = 0;
  function tick() { while (next < ac.currentTime + .4) { playStep(ac, mus, noise, idx, next); idx++; next += STEP; } }
  function synth(on) {
    clearInterval(timer);
    try {
      audio(); const now = ac.currentTime; mus.gain.cancelScheduledValues(now);
      if (on) { idx = 0; next = now + .1; mus.gain.setTargetAtTime(1.4, now, .2); timer = setInterval(tick, 100); }
      else { mus.gain.setTargetAtTime(0, now, .08); timer = 0; }
    } catch { /* audio tidak tersedia */ }
  }

  // ---------- pemutar lagu: file lokal dulu (audio/), lalu server incompetech, lalu musik sintesis ----------
  const BASE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
  const TRACKS = ['Carefree', 'Cheery Monday', 'Happy Happy Game Show', 'Pixelland', 'Hyperfun', 'Monkeys Spinning Monkeys'];
  let el, ti = 0, stage = 0, failed = 0, useSynth = false;
  const ss = { get: () => { try { return JSON.parse(sessionStorage.getItem('axac.mp')) || {}; } catch { return {}; } }, set: v => { try { sessionStorage.setItem('axac.mp', JSON.stringify(v)); } catch { /* diblokir */ } } };
  const srcOf = () => (stage ? BASE : 'audio/') + encodeURIComponent(TRACKS[ti]) + '.mp3';
  function now(t) { const n = $('#nowp'); n.hidden = !t; n.textContent = t ? 'Memutar: ' + t + ' oleh Kevin MacLeod' : ''; }
  function fallback() {
    useSynth = true; now(''); synth(true);
    toast('Lagu online gagal dimuat, memakai musik bawaan.', 'err');
  }
  function playTrack(resume) {
    if (!el) {
      el = new Audio(); el.preload = 'none'; el.volume = .6;
      el.addEventListener('ended', () => { ti = (ti + 1) % TRACKS.length; stage = 0; playTrack(); });
      el.addEventListener('timeupdate', () => { if (Math.abs(el.currentTime - (el._w || 0)) > 2) { el._w = el.currentTime; ss.set({ i: ti, t: el.currentTime }); } });
      el.addEventListener('error', () => {
        if (!stage) { stage = 1; el.src = srcOf(); el.play().catch(() => {}); return; }
        if (++failed >= TRACKS.length) return fallback();
        ti = (ti + 1) % TRACKS.length; stage = 0; playTrack();
      });
    }
    const saved = ss.get(); if (resume && Number.isInteger(saved.i)) { ti = saved.i % TRACKS.length; }
    el.src = srcOf();
    if (resume && saved.t) el.addEventListener('loadedmetadata', () => { try { el.currentTime = saved.t; } catch { /* belum bisa seek */ } }, { once: true });
    el.play().then(() => { failed = 0; now(TRACKS[ti]); }).catch(() => {});
  }
  function music(on) {
    if (!on) { if (el) el.pause(); synth(false); useSynth = false; now(''); return; }
    useSynth ? synth(true) : playTrack(true);
  }
  $('#nextBtn').addEventListener('click', () => { if (!el || useSynth) return; ti = (ti + 1) % TRACKS.length; stage = 0; playTrack(); });
  document.addEventListener('visibilitychange', () => { if (ac && musOn) document.hidden ? ac.suspend() : ac.resume(); });
  addEventListener('pointerdown', () => { if (musOn && !(el && !el.paused) && !timer) music(true); }, { once: false });

  function paint() {
    const a = $('#sfxBtn'), b = $('#musBtn');
    a.textContent = 'Suara: ' + (sfxOn ? 'nyala' : 'mati'); a.setAttribute('aria-pressed', sfxOn);
    b.textContent = 'Musik: ' + (musOn ? 'nyala' : 'mati'); b.setAttribute('aria-pressed', musOn); $('#nextBtn').hidden = !musOn;
  }
  $('#sfxBtn').addEventListener('click', () => { sfxOn = !sfxOn; put('axac.sfx', sfxOn); paint(); sfx('ok'); });
  $('#musBtn').addEventListener('click', () => { musOn = !musOn; put('axac.mus', musOn); paint(); music(musOn); });
  paint();

  // ---------- toast ----------
  function toast(msg, kind) {
    const t = document.createElement('p'); t.className = 'toast' + (kind === 'err' ? ' err' : ''); t.textContent = msg;
    $('#toasts').append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3500);
  }

  // ---------- confetti ----------
  function confetti() {
    if (RM) return;
    const c = $('#fx'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const cols = ['#5f3a9e', '#19b8c8', '#ffd23a', '#221c22', '#f6f1e6'];
    const P = Array.from({ length: 48 }, () => ({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 11, vy: -Math.random() * 9 - 3, r: Math.random() * 7 + 6, c: cols[Math.random() * 5 | 0], a: Math.random() * 6 }));
    let f = 0;
    (function step() {
      x.clearRect(0, 0, c.width, c.height);
      for (const p of P) {
        p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2;
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.strokeStyle = '#221c22'; x.lineWidth = 2;
        x.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); x.strokeRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); x.restore();
      }
      if (++f < 75) requestAnimationFrame(step); else x.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ---------- klik: bunyi + ripple ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('.go, nav a, .tool'); if (!b) return;
    if (RM) return;
    const r = b.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'ripple'; s.style.left = e.clientX - r.left + 'px'; s.style.top = e.clientY - r.top + 'px';
    b.append(s); setTimeout(() => s.remove(), 600);
  });

  // ---------- huruf kinetik pada judul ----------
  function split() {
    const h = document.querySelector('main section:not([hidden]) h2');
    if (!h || h.dataset.split || RM) return;
    h.dataset.split = 1; const txt = h.textContent; h.setAttribute('aria-label', txt);
    h.replaceChildren(...[...txt].map((ch, i) => { const s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); s.textContent = ch; return s; }));
  }
  addEventListener('hashchange', split); addEventListener('DOMContentLoaded', split); split();

  // ---------- scroll reveal ----------
  if (!RM && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('h3, .rules').forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }
  // ---------- animasi layar penuh untuk aksi admin ----------
  const ANIM = {
    ban(x, W, H, t) {
      const s = Math.min(W, H * 1.1), cx = W / 2, cy = H * .56;
      x.fillStyle = `rgba(140,20,20,${.3 * Math.sin(Math.PI * t)})`; x.fillRect(0, 0, W, H);
      rrect(x, cx - s * .26, cy, s * .52, s * .14, 10); fillStroke(x, '#8a6a5a', 5);
      const th = t < .4 ? lerp(0, 1.2, easeOut(t / .4)) : t < .55 ? 1.2 : t < .65 ? lerp(1.2, 0, easeIn(inv(.55, .65, t))) : 0;
      x.save(); x.translate(cx + s * .3, cy - s * .02); x.rotate(th);
      x.beginPath(); x.rect(-s * .42, -7, s * .42, 14); x.fillStyle = '#c9a27a'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
      rrect(x, -s * .48, -s * .1, s * .12, s * .2, 8); fillStroke(x, '#5b5560', 5); x.restore();
      drawAxacPose(x, 'smug', { x: cx - s * .5, y: cy + s * .35, s: s * .5 });
      if (t > .65) {
        burst(x, cx - s * .12, cy - s * .02, s * .2 * backOut(inv(.65, .8, t)) + 2, 12, '#ffd23a');
        text(x, 'BAN!', cx, cy - s * .3, s * .2 * backOut(inv(.62, .82, t)) + 1, '#fff', INK, s * .02);
      }
    },
    unban(x, W, H, t) {
      const s = Math.min(W, H * 1.1), cx = W / 2, cy = H * .6;
      drawAxacPose(x, 'senang', { x: cx, y: cy + s * .3, s: s * .5 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 2, r = s * (.2 + .22 * easeOut(t)); sparkle(x, cx + Math.cos(a) * r * 1.4, cy - s * .1 + Math.sin(a) * r, 12 + (i % 3) * 6, Math.sin(Math.PI * t)); }
      text(x, 'DIBUKA', cx, cy - s * .38, s * .12 * backOut(inv(0, .3, t)) + 1, '#fff', INK, s * .014);
    },
    del(x, W, H, t) {
      const s = Math.min(W, H), cx = W / 2, cy = H * .5;
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, d = s * .22 * easeOut(t); puff(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .7, s * .09 + s * .06 * t, t, '#f3efe6', i + 3, 1 - t); }
      text(x, 'DIHAPUS', cx, cy, s * .1 * backOut(inv(0, .3, t)) + 1, '#fff', INK, s * .012);
    },
    save(x, W, H, t) {
      const s = Math.min(W, H), cx = W / 2, cy = H * .5, p = easeOut(Math.min(1, t * 1.6));
      circle(x, cx, cy, s * .16 * backOut(Math.min(1, t * 3))); fillStroke(x, '#3fa35b', s * .012);
      x.beginPath(); x.moveTo(cx - s * .08, cy); x.lineTo(cx - s * .02, cy + s * .07); x.lineTo(cx + s * .09, cy - s * .06);
      x.setLineDash([s * .4]); x.lineDashOffset = s * .4 * (1 - p); x.lineWidth = s * .03; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]);
    },
    pw(x, W, H, t) {
      const s = Math.min(W, H * 1.1), cx = W / 2, cy = H * .6;
      drawAxacPose(x, 'berpikir', { x: cx - s * .15, y: cy + s * .3, s: s * .5 });
      x.save(); x.translate(cx + s * .22, cy - s * .05); x.rotate(Math.sin(t * 8) * .25);
      circle(x, 0, 0, s * .07); fillStroke(x, '#ffd23a', s * .012); x.fillStyle = '#ffd23a'; x.fillRect(s * .06, -s * .012, s * .16, s * .024); x.strokeRect(s * .06, -s * .012, s * .16, s * .024);
      x.fillRect(s * .17, 0, s * .024, s * .05); x.restore();
      text(x, 'PASSWORD BARU', cx, cy - s * .38, s * .07 * backOut(inv(0, .3, t)) + 1, '#fff', INK, s * .01);
    },
  };
  const DUR = { ban: 1700, unban: 1300, del: 900, save: 900, pw: 1300 };
  function action(kind, label) {
    if (label) toast(label, kind === 'ban' || kind === 'del' ? 'err' : '');
    if (kind === 'ban') setTimeout(thud, DUR.ban * .62); else sfx(kind === 'pw' ? 'pw' : kind);
    if (RM || !ANIM[kind]) return;
    const c = $('#fx'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const t0 = performance.now(), dur = DUR[kind] || 1000;
    if (kind === 'ban') setTimeout(() => { document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 480); }, dur * .65);
    if (kind === 'save') confetti();
    (function frame(now) {
      const t = Math.min(1, (now - t0) / dur); x.clearRect(0, 0, c.width, c.height);
      x.globalAlpha = t > .85 ? 1 - (t - .85) / .15 : 1; ANIM[kind](x, c.width, c.height, t); x.globalAlpha = 1;
      if (t < 1) requestAnimationFrame(frame); else x.clearRect(0, 0, c.width, c.height);
    })(t0);
  }
  window.AXAC_FX = { action, sfx, toast, confetti, _music: { chain, playStep, STEP } };
  window.addEventListener('pagehide', () => { if (el && !el.paused) ss.set({ i: ti, t: el.currentTime }); });
})();
