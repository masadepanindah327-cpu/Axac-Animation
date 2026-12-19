// Suara, musik, toast, confetti, ripple, huruf kinetik, dan scroll reveal.
// Semua suara disintesis lewat WebAudio (tanpa file audio) dan default MATI sampai pengunjung menyalakan.
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const get = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const put = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* storage diblokir */ } };
  let ac, bus, sfxOn = get('axac.sfx'), musOn = get('axac.mus');

  function audio() {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .6; bus.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(f, t, d, type, v) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .02);
  }
  const SFX = {
    click: [[660, 0, .05]],
    send: [[880, 0, .05], [1175, .05, .08]],
    ok: [[523, 0, .09], [659, .09, .09], [784, .18, .09], [1047, .27, .22]],
    err: [[247, 0, .12, 'sawtooth'], [175, .12, .22, 'sawtooth']],
  };
  function sfx(n) {
    if (!sfxOn || !SFX[n]) return;
    try { audio(); const t = ac.currentTime; for (const [f, o, d, ty] of SFX[n]) tone(f, t + o, d, ty || 'square', .07); } catch { /* audio tidak tersedia */ }
  }

  // Musik loop asli: akor C - F - G - Am, arpeggio ringan dan bass lembut.
  const CH = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [57, 60, 64]], ARP = [0, 1, 2, 1, 0, 1, 2, 1], STEP = 60 / 96 / 2;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  let timer, next = 0, idx = 0;
  function tick() {
    while (next < ac.currentTime + .4) {
      const c = CH[(idx >> 3) % 4], s = idx % 8;
      tone(hz(c[ARP[s]] + 12), next, STEP * .9, 'triangle', .045);
      if (s % 4 === 0) tone(hz(c[0] - 24), next, STEP * 3.5, 'sine', .09);
      idx++; next += STEP;
    }
  }
  function music(on) {
    clearInterval(timer);
    if (!on) return;
    try { audio(); next = ac.currentTime + .05; timer = setInterval(tick, 120); } catch { /* audio tidak tersedia */ }
  }
  document.addEventListener('visibilitychange', () => { if (ac && musOn) document.hidden ? ac.suspend() : ac.resume(); });
  addEventListener('pointerdown', () => { if (musOn) music(true); }, { once: true });

  function paint() {
    const a = $('#sfxBtn'), b = $('#musBtn');
    a.textContent = 'Suara: ' + (sfxOn ? 'nyala' : 'mati'); a.setAttribute('aria-pressed', sfxOn);
    b.textContent = 'Musik: ' + (musOn ? 'nyala' : 'mati'); b.setAttribute('aria-pressed', musOn);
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
  window.AXAC_FX = { sfx, toast, confetti };
})();
