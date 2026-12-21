(() => {
  const C = window.AXAC_CONFIG || {};
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const say = (t, kind) => { $('#state').textContent = t || ''; };
  const MASCOT = { out: ['lambai', 'Buat akun dulu, lalu chat sama admin.'], user: ['ngetik', 'Tulis pesan lu di bawah.'], admin: ['pede', 'Halo admin. Ada yang perlu dibalas?'], err: ['kaget', 'Waduh, ada yang salah.'], ok: ['senang', 'Berhasil!'] };
  function draw(c, pose, o) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawAxacPose(x, pose, o); }
  function mascot(k) { const [p, t] = MASCOT[k]; draw($('#mascot'), p, { x: 392, y: 1070, s: 960 }); $('#mascot').setAttribute('aria-label', 'Axac: ' + p); $('#bubble').textContent = t; }
  draw($('#avatar'), 'senang', { x: 47.4, y: 238.9, s: 214 });

  if (!C.supabaseUrl || !window.supabase) { say('Chat belum aktif: database belum disambungkan atau skrip gagal dimuat.'); mascot('err'); return; }
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);
  const DOMAIN = C.chatEmailDomain || 'axacchat.app';
  const emailOf = u => `${u}@${DOMAIN}`;
  const RE = /^[a-z0-9_]{3,20}$/;

  let me = null, mode = 'in', target = null, targetName = '', timer = null, last = 0;
  const show = id => { for (const s of ['auth', 'room']) $('#' + s).hidden = s !== id; };
  const fmt = iso => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // ---------- masuk dan daftar ----------
  function setMode(m) {
    mode = m; $('#tabIn').setAttribute('aria-pressed', m === 'in'); $('#tabUp').setAttribute('aria-pressed', m === 'up');
    $('#submit').textContent = m === 'in' ? 'Masuk' : 'Buat akun'; $('#p').autocomplete = m === 'in' ? 'current-password' : 'new-password';
    $('#hint').hidden = m !== 'in'; $('#err').textContent = '';
  }
  $('#tabIn').onclick = () => setMode('in'); $('#tabUp').onclick = () => setMode('up');
  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#err'); err.textContent = '';
    const u = $('#u').value.trim().toLowerCase(), p = $('#p').value;
    if (!RE.test(u)) { err.textContent = 'Username 3 sampai 20 karakter: huruf kecil, angka, atau _.'; return $('#u').focus(); }
    if (p.length < 8) { err.textContent = 'Password minimal 8 karakter.'; return $('#p').focus(); }
    const btn = $('#submit'); btn.disabled = true; btn.classList.add('busy');
    try {
      if (mode === 'up') {
        const free = await sb.rpc('username_free', { u });
        if (free.error) throw free.error;
        if (!free.data) { err.textContent = 'Username itu sudah dipakai. Pilih yang lain.'; return; }
        const r = await sb.auth.signUp({ email: emailOf(u), password: p, options: { data: { username: u } } });
        if (r.error) throw r.error;
        if (!r.data.session) { err.textContent = 'Akun dibuat, tapi login otomatis gagal. Coba masuk dengan username dan password tadi.'; return; }
      } else {
        const r = await sb.auth.signInWithPassword({ email: emailOf(u), password: p });
        if (r.error) { err.textContent = 'Username atau password salah.'; return; }
      }
      $('#p').value = ''; await start();
    } catch (x) {
      err.textContent = /invalid/i.test(x.message || '') ? 'Pendaftaran ditolak server (email tidak valid). Kabari admin.' : 'Gagal terhubung. Coba lagi sebentar.'; mascot('err');
    } finally { btn.disabled = false; btn.classList.remove('busy'); }
  });
  $('#out').onclick = async () => { clearInterval(timer); await sb.auth.signOut(); me = null; target = null; say(''); show('auth'); mascot('out'); };

  // ---------- ruang chat ----------
  async function start() {
    say('Memuat.');
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { say(''); show('auth'); return mascot('out'); }
    const r = await sb.from('profiles').select('username,is_admin').eq('id', user.id).limit(1);
    if (r.error || !r.data.length) { say('Profil tidak ditemukan. Keluar lalu masuk lagi.'); return mascot('err'); }
    me = { id: user.id, ...r.data[0] }; say(''); show('room');
    $('#who').textContent = `Masuk sebagai @${me.username}${me.is_admin ? ' (admin)' : ''}`;
    $('#adminPane').hidden = !me.is_admin;
    target = me.is_admin ? null : me.id;
    $('#convTitle').textContent = me.is_admin ? 'Pilih percakapan di inbox' : 'Percakapan dengan admin';
    $('#sendForm').hidden = !target;
    mascot(me.is_admin ? 'admin' : 'user'); await refresh();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden) refresh(); }, 6000);
  }
  async function refresh() {
    if (!me) return;
    if (me.is_admin) {
      const r = await sb.rpc('admin_inbox');
      if (!r.error) {
        const rows = r.data.sort((a, b) => new Date(b.last_at) - new Date(a.last_at));
        $('#inbox').replaceChildren(...(rows.length ? rows.map(x => {
          const li = el('li'), b = el('button', 'tool inb', ''); b.type = 'button';
          b.append(el('b', '', '@' + x.username), el('span', 'st' + (x.last_from_admin ? '' : ' st-menunggu'), x.last_from_admin ? 'Sudah dibalas' : 'Perlu dibalas'), el('span', 'who', x.last_body.slice(0, 60)));
          if (target === x.user_id) b.setAttribute('aria-pressed', 'true');
          b.onclick = () => { target = x.user_id; targetName = x.username; $('#convTitle').textContent = 'Percakapan dengan @' + x.username; $('#msgLabel').textContent = 'Balasan untuk @' + x.username; $('#sendForm').hidden = false; refresh(); };
          li.append(b); return li;
        }) : [el('li', 'who', 'Belum ada pesan masuk.')]));
      }
    }
    if (!target) return $('#list').replaceChildren();
    const m = await sb.from('dm').select('body,created_at,from_admin').eq('user_id', target).order('created_at', { ascending: true }).limit(200);
    if (m.error) { say('Gagal memuat pesan. Coba lagi sebentar.'); return; }
    say(m.data.length ? '' : 'Belum ada pesan. Tulis yang pertama di bawah.');
    const list = $('#list'), stick = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    const prev = list.querySelectorAll('.msg').length;
    list.replaceChildren(...m.data.map((x, i) => {
      const li = el('li', (x.from_admin ? 'msg admin' : 'msg') + (prev && i >= prev ? ' new' : '')), h = el('p', 'meta');
      h.append(el('b', '', x.from_admin ? 'Admin' : me.is_admin ? '@' + targetName : 'Pesan lu'), ...(x.from_admin ? [el('span', 'tag', 'axacown')] : []), el('time', '', fmt(x.created_at)));
      li.append(h, el('p', 'body', x.body)); return li;
    }));
    if (stick) list.scrollTop = list.scrollHeight;
  }
  $('#sendForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#sErr'); err.textContent = '';
    const body = $('#msg').value.trim(); if (!body) { err.textContent = 'Pesannya masih kosong.'; return $('#msg').focus(); }
    if (Date.now() - last < 2000) { err.textContent = 'Tunggu beberapa detik sebelum kirim lagi.'; return; }
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    const r = await sb.from('dm').insert({ user_id: target, from_admin: !!me.is_admin, body });
    btn.disabled = false; btn.classList.remove('busy');
    if (r.error) { err.textContent = 'Pesan gagal terkirim. Coba lagi sebentar.'; return mascot('err'); }
    last = Date.now(); $('#msg').value = ''; mascot('ok'); await refresh();
  });

  setMode('in'); start();
})();
