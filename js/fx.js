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
  };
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
    if (!b.classList.contains('go')) sfx('click');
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
  window.AXAC_FX = { sfx, toast, confetti, _music: { chain, playStep, STEP } };
  window.addEventListener('pagehide', () => { if (el && !el.paused) ss.set({ i: ti, t: el.currentTime }); });
})();
