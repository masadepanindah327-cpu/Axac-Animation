(() => {
  const C = window.AXAC_CONFIG || {};
  const $ = s => document.querySelector(s);
  const FX = window.AXAC_FX || { sfx() {}, toast() {}, action() {} };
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
  const RE = /^[a-z0-9_][a-z0-9_.]{0,22}[a-z0-9_]$/; // sama dengan aturan nama TikTok (huruf kecil)

  let me = null, mode = 'in', tool = 'inbox', target = null, targetName = '', timer = null, last = 0;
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
    if (!RE.test(u)) { err.textContent = 'Username 2 sampai 24 karakter: huruf kecil, angka, _ atau titik (bukan di awal atau akhir).'; return $('#u').focus(); }
    if (p.length < 8) { err.textContent = 'Password minimal 8 karakter.'; return $('#p').focus(); }
    const btn = $('#submit'); btn.disabled = true; btn.classList.add('busy');
    try {
      if (mode === 'up') {
        const free = await sb.rpc('username_free', { u });
        if (free.error) throw free.error;
        if (!free.data) { err.textContent = 'Username itu sudah dipakai atau dipesan. Pilih yang lain.'; return; }
        const r = await sb.auth.signUp({ email: emailOf(u), password: p, options: { data: { username: u } } });
        if (r.error) throw r.error;
        if (!r.data.session) { err.textContent = 'Akun dibuat, tapi login otomatis gagal. Coba masuk dengan username dan password tadi.'; return; }
      } else {
        const r = await sb.auth.signInWithPassword({ email: emailOf(u), password: p });
        if (r.error) { err.textContent = /ban/i.test(r.error.message || '') ? 'Akun ini diblokir oleh admin.' : 'Username atau password salah.'; return; }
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
    const r = await sb.from('profiles').select('username,is_admin,role,banned').eq('id', user.id).limit(1);
    if (r.error || !r.data.length) { say('Profil tidak ditemukan. Keluar lalu masuk lagi.'); return mascot('err'); }
    me = { id: user.id, ...r.data[0] };
    if (me.banned) { await sb.auth.signOut(); me = null; show('auth'); say('Akun ini diblokir oleh admin.'); return mascot('err'); }
    say(''); show('room');
    $('#who').textContent = `Masuk sebagai @${me.username} (${me.role})`;
    $('#adminPane').hidden = !me.is_admin;
    target = me.is_admin ? null : me.id;
    $('#convTitle').textContent = me.is_admin ? 'Pilih percakapan di inbox' : 'Percakapan dengan admin';
    $('#sendForm').hidden = !target; setTool('inbox');
    mascot(me.is_admin ? 'admin' : 'user'); await refresh();
    clearInterval(timer); timer = setInterval(() => { if (!document.hidden) refresh(); }, 6000);
  }
  async function refresh() {
    if (!me) return;
    if (me.is_admin && tool !== 'inbox') return;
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
  // ---------- alat admin ----------
  const stamp = s => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  function setTool(t) {
    tool = t;
    document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t));
    const inbox = t === 'inbox';
    $('#inbox').hidden = !inbox; $('#conv').hidden = !inbox; $('#addForm').hidden = t !== 'req'; $('#annForm').hidden = t !== 'ann'; $('#memQ').hidden = t !== 'mem'; $('#admList').hidden = inbox; $('#memCount').hidden = t !== 'mem';
    $('#admList').replaceChildren(); say(''); if (me && me.is_admin) (inbox ? refresh() : loadTool());
  }
  document.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => setTool(b.dataset.tool); });
  // tombol hapus dua langkah: klik pertama minta konfirmasi, klik kedua menghapus
  function twoStep(label, run) {
    const b = el('button', 'tool', label); b.type = 'button'; let armed = false;
    b.onclick = async () => {
      if (!armed) { armed = true; b.textContent = 'Yakin hapus?'; setTimeout(() => { armed = false; b.textContent = label; }, 3000); return; }
      b.disabled = true; await run(); b.disabled = false;
    };
    return b;
  }
  $('#addForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#aErr'); err.textContent = '';
    const username = $('#aU').value.trim(), wish = $('#aW').value.trim();
    if (!username) { err.textContent = 'Isi nama dari komentar dulu.'; return $('#aU').focus(); }
    if (!wish) { err.textContent = 'Isi permintaannya, misalnya "aku ikut".'; return $('#aW').focus(); }
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    const r = await sb.from('requests').insert({ username, char_name: $('#aC').value.trim() || null, wish, status: $('#aS').value, video: $('#aV').value.trim() || null });
    btn.disabled = false; btn.classList.remove('busy');
    if (r.error) { err.textContent = 'Gagal menambah penghuni. Coba lagi sebentar.'; return; }
    e.target.reset(); FX.action('save', 'Penghuni @' + username + ' ditambahkan.'); loadTool();
  });
  async function loadTool() {
    const list = $('#admList'); say('Memuat.');
    if (tool === 'req') {
      const r = await sb.from('requests').select('id,created_at,username,char_name,wish,status,video').order('created_at', { ascending: false }).limit(100);
      if (r.error) return say('Gagal memuat request.');
      say(r.data.length ? '' : 'Belum ada request masuk.');
      list.replaceChildren(...r.data.map(x => {
        const li = el('li', 'admrow'), top = el('p', 'top2'); top.append(el('b', '', '@' + x.username), el('span', 'who', stamp(x.created_at)));
        li.append(top); if (x.char_name) li.append(el('p', 'who', 'Karakter: ' + x.char_name)); li.append(el('p', '', x.wish));
        const sel = el('select'); sel.setAttribute('aria-label', 'Status @' + x.username);
        for (const [v, t] of [['menunggu', 'Menunggu dicek'], ['masuk', 'Masuk video'], ['ditunda', 'Ditunda']]) { const o = el('option', '', t); o.value = v; o.selected = x.status === v; sel.append(o); }
        const vid = el('input'); vid.value = x.video || ''; vid.placeholder = 'video, misal Bagian 4'; vid.maxLength = 40; vid.setAttribute('aria-label', 'Video untuk @' + x.username);
        const save = el('button', 'tool', 'Simpan'); save.type = 'button';
        save.onclick = async () => { save.disabled = true; const u = await sb.from('requests').update({ status: sel.value, video: vid.value.trim() || null }).eq('id', x.id); save.disabled = false; if (u.error) say('Gagal menyimpan.'); else FX.action('save', 'Tersimpan untuk @' + x.username + '.'); };
        const row = el('div', 'admact'); row.append(sel, vid, save, twoStep('Hapus', async () => { const d = await sb.from('requests').delete().eq('id', x.id); if (d.error) say('Gagal menghapus.'); else { FX.action('del', 'Request dihapus.'); loadTool(); } }));
        li.append(row); return li;
      }));
    } else if (tool === 'glob') {
      const r = await sb.from('messages').select('id,created_at,name,body,is_admin').eq('room', 'global').order('created_at', { ascending: false }).limit(40);
      if (r.error) return say('Gagal memuat chat global.');
      say(r.data.length ? '' : 'Chat global masih kosong.');
      list.replaceChildren(...r.data.map(x => {
        const li = el('li', 'admrow'), top = el('p', 'top2'); top.append(el('b', '', x.name + (x.is_admin ? ' (admin)' : '')), el('span', 'who', fmt(x.created_at)));
        li.append(top, el('p', '', x.body), twoStep('Hapus', async () => { const d = await sb.from('messages').delete().eq('id', x.id); if (d.error) say('Gagal menghapus.'); else { FX.action('del', 'Pesan dihapus.'); loadTool(); } })); return li;
      }));
    } else if (tool === 'mem') {
      const r = await sb.from('profiles').select('id,username,role,created_at,banned,banned_reason').order('created_at', { ascending: false }).limit(200);
      if (r.error) return say('Gagal memuat anggota.');
      memCache = r.data; say(''); renderMembers();
    } else if (tool === 'sum') {
      const r = await sb.rpc('admin_stats');
      if (r.error) return say('Gagal memuat ringkasan.');
      say(''); const d = r.data, dl = el('dl', 'stat');
      for (const [k, v] of [['Anggota', d.anggota], ['Admin', d.admin], ['Diblokir', d.diblokir], ['Request menunggu', d.req_menunggu], ['Request masuk video', d.req_masuk], ['Request ditunda', d.req_ditunda], ['Chat global 24 jam', d.chat_24_jam], ['Percakapan perlu dibalas', d.perlu_dibalas]]) { dl.append(el('dt', '', k), el('dd', '', v)); }
      list.replaceChildren(el('li', 'admrow')); list.firstChild.append(dl);
    } else if (tool === 'ann') {
      const r = await sb.from('site_settings').select('key,value');
      if (r.error) return say('Gagal memuat pengumuman.');
      say(''); const m = Object.fromEntries(r.data.map(x => [x.key, x.value]));
      $('#nStatus').value = m.status_text || ''; $('#nRilis').value = m.rilis_text || ''; $('#nLock').checked = m.chat_locked === 'true';
    }
  }
  let memCache = [];
  function renderMembers() {
    const q = $('#memQ').value.trim().toLowerCase(), rows = memCache.filter(x => !q || x.username.includes(q));
    const adm = memCache.filter(x => x.role === 'admin').length, ban = memCache.filter(x => x.banned).length;
    $('#memCount').textContent = `${memCache.length} akun: ${adm} admin, ${memCache.length - adm - ban} member, ${ban} diblokir.`; $('#memCount').hidden = false;
    $('#admList').replaceChildren(...rows.map(x => {
      const li = el('li', 'admrow'), p = el('p', 'top2');
      p.append(el('b', '', '@' + x.username), el('span', 'st', x.banned ? 'diblokir' : x.role), el('span', 'who', 'daftar ' + stamp(x.created_at)));
      li.append(p);
      if (x.banned && x.banned_reason) li.append(el('p', 'ban-note', 'Alasan: ' + x.banned_reason));
      if (x.role === 'member') {
        const row = el('div', 'admact');
        if (x.banned) {
          const un = el('button', 'tool', 'Buka blokir'); un.type = 'button';
          un.onclick = async () => { un.disabled = true; const u = await sb.rpc('admin_unban', { target: x.id }); if (u.error) { say('Gagal membuka blokir.'); un.disabled = false; } else { FX.action('unban', '@' + x.username + ' dibuka blokirnya.'); setTimeout(loadTool, 1100); } };
          row.append(un);
        } else {
          const why = el('input'); why.placeholder = 'alasan blokir (boleh kosong)'; why.maxLength = 200; why.setAttribute('aria-label', 'Alasan blokir @' + x.username);
          row.append(why, twoStep('Blokir', async () => { const b = await sb.rpc('admin_ban', { target: x.id, reason: why.value.trim() || null }); if (b.error) say('Gagal memblokir.'); else { FX.action('ban', '@' + x.username + ' diblokir.'); setTimeout(loadTool, 1800); } }));
        }
        const pw = el('input'); pw.placeholder = 'password baru (min 8)'; pw.maxLength = 72; pw.setAttribute('aria-label', 'Password baru @' + x.username);
        const rp = el('button', 'tool', 'Reset password'); rp.type = 'button';
        rp.onclick = async () => {
          if (pw.value.length < 8) return say('Password baru minimal 8 karakter.');
          rp.disabled = true; const u = await sb.rpc('admin_reset_password', { target: x.id, new_password: pw.value }); rp.disabled = false;
          if (u.error) say('Gagal mereset password.'); else { FX.action('pw', 'Password @' + x.username + ' direset. Kasih tahu orangnya.'); pw.value = ''; }
        };
        row.append(pw, rp); li.append(row);
      }
      return li;
    }));
  }
  $('#memQ').addEventListener('input', renderMembers);
  $('#annForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#nErr'); err.textContent = '';
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    const r = await sb.from('site_settings').upsert([{ key: 'status_text', value: $('#nStatus').value.trim() }, { key: 'rilis_text', value: $('#nRilis').value.trim() }, { key: 'chat_locked', value: String($('#nLock').checked) }], { onConflict: 'key' });
    btn.disabled = false; btn.classList.remove('busy');
    if (r.error) { err.textContent = 'Gagal menyimpan pengumuman.'; return; }
    FX.action('save', $('#nLock').checked ? 'Tersimpan. Chat global terkunci.' : 'Pengumuman tersimpan.');
  });
  $('#pwForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#pwErr'); err.textContent = '';
    if ($('#pw1').value.length < 8) { err.textContent = 'Password minimal 8 karakter.'; return $('#pw1').focus(); }
    const r = await sb.auth.updateUser({ password: $('#pw1').value });
    if (r.error) { err.textContent = 'Gagal mengganti password. Coba masuk ulang lalu ulangi.'; return; }
    $('#pw1').value = ''; FX.action('pw', 'Password berhasil diganti.');
  });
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
