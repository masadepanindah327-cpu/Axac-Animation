(() => {
  const C = window.AXAC_CONFIG || {};
  const live = !!(C.supabaseUrl && C.supabaseKey);
  const FX = window.AXAC_FX || { sfx() {}, toast() {}, confetti() {} };
  const $ = s => document.querySelector(s);
  const TABS = ['request', 'global', 'admin'];
  const POSE = {
    request: ['ngacung', 'Aku ikut! Isi formnya dulu.', 'Axac mengacungkan tangan'],
    global: ['lambai', 'Halo! Chat di sini kelihatan semua orang.', 'Axac melambai'],
    admin: ['ngetik', 'Ada yang mau ditanya ke admin? Ketik aja.', 'Axac mengetik di ponsel'],
    senang: ['senang', 'Masuk daftar! Cek statusnya di bawah.', 'Axac senang'],
    kaget: ['kaget', 'Waduh, gagal. Coba lagi sebentar.', 'Axac kaget'],
    bosan: ['bosan', 'Masih sepi. Jadi yang pertama, yuk.', 'Axac duduk bosan'],
  };
  const ST = { menunggu: 'Menunggu dicek', masuk: 'Masuk video', ditunda: 'Ditunda' };

  // ---------- penyimpanan lokal (aman kalau storage diblokir) ----------
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage penuh atau diblokir */ } },
  };
  const thread = (() => {
    let t = ls.get('axac.thread', '');
    if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); ls.set('axac.thread', t); }
    return t;
  })();

  // ---------- lapisan data: Supabase REST atau lokal ----------
  async function rest(path, opt = {}) {
    const r = await fetch(C.supabaseUrl + '/rest/v1/' + path, {
      ...opt,
      headers: { apikey: C.supabaseKey, ...(C.supabaseKey.startsWith('eyJ') ? { Authorization: 'Bearer ' + C.supabaseKey } : {}), 'Content-Type': 'application/json', ...(opt.method === 'POST' && !path.startsWith('rpc/') ? { Prefer: 'return=minimal' } : {}), ...opt.headers },
    });
    if (!r.ok) throw new Error(String(r.status));
    return r.status === 201 || r.status === 204 ? null : r.json();
  }
  const store = {
    async requests() { return live ? rest('requests?select=*&order=created_at.desc&limit=100') : ls.get('axac.req', []); },
    async addRequest(r) {
      if (live) return rest('requests', { method: 'POST', body: JSON.stringify(r) });
      ls.set('axac.req', [{ ...r, status: 'menunggu', created_at: new Date().toISOString() }, ...ls.get('axac.req', [])]);
    },
    async global() {
      if (live) return (await rest('messages?room=eq.global&select=name,body,created_at,is_admin&order=created_at.desc&limit=60')).reverse();
      return ls.get('axac.global', []);
    },
    async sendGlobal(m) {
      if (live) return rest('messages', { method: 'POST', body: JSON.stringify({ ...m, room: 'global' }) });
      ls.set('axac.global', [...ls.get('axac.global', []), { ...m, created_at: new Date().toISOString() }].slice(-60));
    },
  };

  // ---------- maskot ----------
  const img = $('#mascot'), bubble = $('#bubble');
  // Axac digambar langsung dari engine canvas (js/axac*.js), jadi tidak ada file gambar.
  function draw(c, pose, o) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawAxacPose(x, pose, o); }
  draw($('#avatar'), 'senang', { x: 47.4, y: 238.9, s: 214 });
  function mascot(key) {
    const [pose, say, alt] = POSE[key];
    draw(img, pose, { x: 392, y: 1070, s: 960 }); img.setAttribute('aria-label', alt); bubble.textContent = say;
    img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
  }

  // ---------- helper tampilan ----------
  const fmt = iso => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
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
      const li = el('li');
      const top = el('p', 'top2');
      top.append(el('b', '', '@' + r.username.replace(/^@/, '')));
      top.append(el('span', 'st st-' + (r.status || 'menunggu'), ST[r.status] || ST.menunggu));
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

  const skel = (list, n) => {
    if (list.children.length) return;
    list.replaceChildren(...Array.from({ length: n }, () => { const li = el('li', 'sk'); li.setAttribute('aria-hidden', 'true'); return li; }));
  };
  // ---------- muat data per tab ----------
  let reqCache = [];
  async function load(tab) {
    if (tab === 'admin') return;
    const s = $({ request: '#rState', global: '#gState' }[tab]);
    try {
      if (tab === 'request') { skel($('#rList'), 3); s.textContent = 'Memuat request.'; reqCache = await store.requests(); renderRequests(reqCache, $('#cari').value.trim()); }
      if (tab === 'global') {
        skel($('#gList'), 3); s.textContent = 'Memuat pesan.'; const m = await store.global(); renderChat($('#gList'), m);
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
  setInterval(() => { if (!document.hidden && current !== 'request') load(current); }, 8000);

  // ---------- form ----------
  const last = {}; // cooldown 3 detik per form
  function guard(errEl) {
    if (Date.now() - (last[errEl.id] || 0) < 3000) { errEl.textContent = 'Tunggu beberapa detik sebelum kirim lagi.'; return false; }
    return true;
  }
  $('#reqForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#rErr'); err.textContent = '';
    const username = $('#rUser').value.trim().replace(/^@/, ''), wish = $('#rWish').value.trim();
    if (!username) { err.textContent = 'Isi username TikTok dulu.'; $('#rUser').focus(); return; }
    if (!wish) { err.textContent = 'Tulis permintaan lu, misalnya "rumah ada kolam".'; $('#rWish').focus(); return; }
    if (!guard(err)) return;
    const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
    try {
      await store.addRequest({ username, char_name: $('#rChar').value.trim() || null, wish });
      last.rErr = Date.now(); e.target.reset(); mascot('senang'); FX.confetti(); FX.sfx('ok'); FX.toast('Request terkirim. Statusnya bisa dicek di bawah.'); await load('request');
      $('#rState').textContent = 'Request terkirim. Statusnya akan berubah setelah admin cek.';
    } catch { err.textContent = 'Request gagal terkirim. Coba lagi sebentar.'; mascot('kaget'); FX.sfx('err'); FX.toast('Request gagal terkirim.', 'err'); }
    btn.disabled = false; btn.classList.remove('busy');
  });
  $('#cari').addEventListener('input', e => renderRequests(reqCache, e.target.value.trim()));

  function chatForm(formId, nameId, textId, errId, send, tab) {
    const name = $(nameId); name.value = ls.get('axac.name', '');
    $(formId).addEventListener('submit', async e => {
      e.preventDefault();
      const err = $(errId); err.textContent = '';
      const n = name.value.trim(), body = $(textId).value.trim();
      if (!n) { err.textContent = 'Isi nama dulu.'; name.focus(); return; }
      if (!body) { err.textContent = 'Pesannya masih kosong.'; $(textId).focus(); return; }
      if (!guard(err)) return;
      const btn = e.submitter; btn.disabled = true; btn.classList.add('busy');
      try { await send({ name: n, body }); last[errId.slice(1)] = Date.now(); ls.set('axac.name', n); $(textId).value = ''; FX.sfx('send'); FX.toast('Pesan terkirim.'); await load(tab); }
      catch { err.textContent = 'Pesan gagal terkirim. Coba lagi sebentar.'; mascot('kaget'); FX.sfx('err'); FX.toast('Pesan gagal terkirim.', 'err'); }
      btn.disabled = false; btn.classList.remove('busy');
    });
  }
  chatForm('#gForm', '#gName', '#gText', '#gErr', m => store.sendGlobal(m), 'global');

  // ---------- mulai ----------
  $('#now').textContent = [C.statusText, C.rilisText].filter(Boolean).join(' ');
  if (!live) $('#demo').hidden = false;
  route();
})();
