(() => {
  const C = window.AXAC_CONFIG || {};
  const $ = s => document.querySelector(s);
  const FX = window.AXAC_FX || { sfx() {}, toast() {}, confetti() {} };
  const TABS = ['request', 'global', 'admin'];
  const POSE = {
    request: ['ngacung', 'Aku ikut! Masuk dulu, lalu isi formnya.', 'Axac mengacungkan tangan'],
    global: ['lambai', 'Halo! Chat di sini kelihatan semua orang.', 'Axac melambai'],
    admin: ['ngetik', 'Ada yang mau ditanya ke admin? Ketik aja.', 'Axac mengetik di ponsel'],
    senang: ['senang', 'Masuk daftar! Cek statusnya di bawah.', 'Axac senang'],
    kaget: ['kaget', 'Waduh, gagal. Coba lagi sebentar.', 'Axac kaget'],
    bosan: ['bosan', 'Masih sepi. Jadi yang pertama, yuk.', 'Axac duduk bosan'],
  };
  const ST = { menunggu: 'Menunggu dicek', masuk: 'Masuk video', ditunda: 'Ditunda' };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = iso => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // ---------- maskot: Axac digambar langsung dari engine canvas (js/axac*.js) ----------
  const img = $('#mascot'), bubble = $('#bubble');
  function draw(c, pose, o) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawAxacPose(x, pose, o); }
  draw($('#avatar'), 'senang', { x: 47.4, y: 238.9, s: 214 });
  function mascot(key) {
    const [pose, say, alt] = POSE[key];
    draw(img, pose, { x: 392, y: 1070, s: 960 }); img.setAttribute('aria-label', alt); bubble.textContent = say;
    img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
  }

  if (!C.supabaseUrl || !window.supabase) { $('#rState').textContent = 'Database belum tersambung. Muat ulang halaman.'; mascot('kaget'); return; }
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey);

  // ---------- akun ----------
  let me = null;
  async function loadMe() {
    const { data: { session } } = await sb.auth.getSession();
    me = null;
    if (session) {
      const r = await sb.from('profiles').select('username,role,banned').eq('id', session.user.id).limit(1);
      if (r.data && r.data[0]) me = { id: session.user.id, ...r.data[0] };
      if (me && me.banned) { me = null; await sb.auth.signOut(); FX.toast('Akun ini diblokir oleh admin.', 'err'); }
    }
    const on = !!me;
    for (const [form, gate] of [['#reqForm', '#rGate'], ['#gForm', '#gGate']]) { $(form).hidden = !on; $(gate).hidden = on; }
    $('#acct').textContent = on ? '@' + me.username : 'Masuk / Daftar';
    $('#rAs').textContent = $('#gAs').textContent = on ? 'Kirim sebagai @' + me.username : '';
    applyLock();
  }
  // pengaturan dari admin (teks status, kunci chat) dibaca dari database
  let locked = false;
  function applyLock() {
    const closed = locked && !(me && me.role === 'admin');
    $('#gLock').hidden = !locked; $('#gText').disabled = closed; $('#gForm button').disabled = closed;
  }
  async function loadSettings() {
    const r = await sb.from('site_settings').select('key,value');
    if (r.error) return;
    const m = Object.fromEntries(r.data.map(x => [x.key, x.value]));
    $('#now').textContent = [m.status_text, m.rilis_text].filter(Boolean).join(' ');
    locked = m.chat_locked === 'true'; applyLock();
  }
  sb.auth.onAuthStateChange(() => { setTimeout(loadMe, 0); });

  // ---------- tampilan ----------
  const skel = (list, n) => {
    if (list.children.length) return;
    list.replaceChildren(...Array.from({ length: n }, () => { const li = el('li', 'sk'); li.setAttribute('aria-hidden', 'true'); return li; }));
  };
  function renderChat(list, items) {
    const stick = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    const prev = list.querySelectorAll('.msg').length;
    list.replaceChildren(...items.map((m, i) => {
      const li = el('li', (m.is_admin ? 'msg admin' : 'msg') + (prev && i >= prev ? ' new' : ''));
      const head = el('p', 'meta');
      head.append(el('b', '', m.name));
      if (m.is_admin) head.append(el('span', 'tag', 'admin'));
      head.append(el('time', '', fmt(m.created_at)));
      li.append(head, el('p', 'body', m.body));
      return li;
    }));
    if (stick) list.scrollTop = list.scrollHeight;
  }
  function renderRequests(items, q) {
    const f = q ? items.filter(r => r.username.toLowerCase().includes(q.toLowerCase())) : items;
    $('#rList').replaceChildren(...f.map(r => {
      const li = el('li'), top = el('p', 'top2');
      top.append(el('b', '', '@' + r.username), el('span', 'st st-' + (r.status || 'menunggu'), ST[r.status] || ST.menunggu));
      li.append(top);
      if (r.char_name) li.append(el('p', 'who', 'Karakter: ' + r.char_name));
      li.append(el('p', '', r.wish));
      if (r.video) li.append(el('p', 'who', 'Video: ' + r.video));
      return li;
    }));
    const s = $('#rState');
    if (!items.length) { s.textContent = 'Belum ada request. Kirim yang pertama lewat form di atas.'; mascot('bosan'); }
    else if (!f.length) s.textContent = 'Tidak ada request dengan username itu. Cek ejaannya atau kirim request baru.';
    else s.textContent = '';
  }

  // ---------- muat data per tab ----------
  let reqCache = [];
  async function load(tab) {
    if (tab === 'admin') return;
    const s = $({ request: '#rState', global: '#gState' }[tab]);
    try {
      if (tab === 'request') {
        skel($('#rList'), 3); s.textContent = 'Memuat request.';
        const r = await sb.from('requests').select('username,char_name,wish,status,video,created_at').order('created_at', { ascending: false }).limit(100);
        if (r.error) throw r.error;
        reqCache = r.data; renderRequests(reqCache, $('#cari').value.trim());
        if (window.AXAC_SCENE) window.AXAC_SCENE.update(reqCache);
      } else {
        skel($('#gList'), 3); s.textContent = 'Memuat pesan.';
        const r = await sb.from('messages').select('name,body,created_at,is_admin').eq('room', 'global').order('created_at', { ascending: false }).limit(60);
        if (r.error) throw r.error;
        const m = r.data.reverse(); renderChat($('#gList'), m);
        s.textContent = m.length ? '' : 'Belum ada pesan. Tulis yang pertama di bawah.';
      }
    } catch {
      document.querySelectorAll('.sk').forEach(n => n.remove());
      s.textContent = 'Gagal memuat data. Cek koneksi lu lalu buka tab ini lagi.'; mascot('kaget'); FX.sfx('err');
    }
  }

  // ---------- routing lewat hash ----------
  let current = 'request';
  function route() {
    const h = location.hash.slice(1);
    current = TABS.includes(h) ? h : 'request';
    for (const t of TABS) $('#' + t).hidden = t !== current;
    document.querySelectorAll('nav a').forEach(a => a.dataset.tab === current ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    mascot(current); load(current);
  }
  addEventListener('hashchange', route);
  setInterval(() => { if (!document.hidden && current === 'global') load('global'); }, 8000);

  // ---------- form ----------
  const last = {}; // cooldown 3 detik per form
  const cooling = errEl => { if (Date.now() - (last[errEl.id] || 0) < 3000) { errEl.textContent = 'Tunggu beberapa detik sebelum kirim lagi.'; return true; } return false; };
  $('#reqForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#rErr'); err.textContent = '';
    const wish = $('#rWish').value.trim();
    if (!me) { err.textContent = 'Masuk dulu supaya request bisa dikirim.'; return; }
    if (!wish) { err.textContent = 'Tulis permintaan lu, misalnya "rumah ada kolam".'; $('#rWish').focus(); return; }
    if (cooling(err)) return;
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    const r = await sb.from('requests').insert({ char_name: $('#rChar').value.trim() || null, wish });
    btn.disabled = false; btn.classList.remove('busy');
    if (r.error) { err.textContent = 'Request gagal terkirim. Coba lagi sebentar.'; mascot('kaget'); FX.sfx('err'); FX.toast('Request gagal terkirim.', 'err'); return; }
    last.rErr = Date.now(); e.target.reset(); mascot('senang'); FX.confetti(); FX.sfx('ok'); FX.toast('Request terkirim. Statusnya bisa dicek di bawah.');
    await load('request'); $('#rState').textContent = 'Request terkirim. Statusnya akan berubah setelah admin cek.';
  });
  $('#cari').addEventListener('input', e => renderRequests(reqCache, e.target.value.trim()));
  $('#gForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('#gErr'); err.textContent = '';
    const body = $('#gText').value.trim();
    if (!me) { err.textContent = 'Masuk dulu supaya pesan bisa dikirim.'; return; }
    if (!body) { err.textContent = 'Pesannya masih kosong.'; $('#gText').focus(); return; }
    if (cooling(err)) return;
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    const r = await sb.from('messages').insert({ room: 'global', body });
    btn.disabled = false; btn.classList.remove('busy');
    if (r.error) { err.textContent = 'Pesan gagal terkirim. Coba lagi sebentar.'; mascot('kaget'); FX.sfx('err'); FX.toast('Pesan gagal terkirim.', 'err'); return; }
    last.gErr = Date.now(); $('#gText').value = ''; FX.sfx('send'); FX.toast('Pesan terkirim.'); await load('global');
  });

  // ---------- mulai ----------
  $('#now').textContent = [C.statusText, C.rilisText].filter(Boolean).join(' ');
  loadMe().then(route); loadSettings();
})();
