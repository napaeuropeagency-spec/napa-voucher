/* NAPA ভাউচার মেকার — form, saved list, PDF saving, install and offline. */
(() => {
  const $ = id => document.getElementById(id);
  const FIELDS = ['name', 'passport', 'nationality', 'others', 'hotel', 'address', 'city', 'hphone', 'ci', 'co', 'room', 'rooms', 'guests', 'board', 'status', 'via', 'reflabel', 'pnr', 'policy', 'cur', 'total', 'pay', 'paid', 'pdate', 'pmethod'];
  const DEF = { nationality: 'Bangladesh', rooms: '1', guests: '1', board: 'No meals included', status: 'ok', via: 'ZenHotels', reflabel: 'Hotel confirmation number', cur: 'AMD', pay: 'Pay at the hotel' };
  const LABEL = { name: 'অতিথির নাম', passport: 'পাসপোর্ট নম্বর', nationality: 'জাতীয়তা', others: 'অন্য অতিথি', hotel: 'হোটেলের নাম', address: 'হোটেলের ঠিকানা', city: 'শহর ও দেশ', hphone: 'হোটেলের ফোন', room: 'রুমের ধরন', board: 'খাবার', via: 'যেখান থেকে বুকিং', pnr: 'বুকিং নম্বর', policy: 'বাতিলের নিয়ম', cur: 'মুদ্রা', pmethod: 'যেভাবে দেওয়া হয়েছে' };
  const KEY = 'napa-vouchers-v1', DRAFT = 'napa-vouchers-draft-v1';
  const inClaude = !!(self.claude && self.claude.use);
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const V = window.NapaVoucher;

  $('logo').src = window.NAPA_LOGO;

  /* ---------- messages ---------- */
  const say = (t, bad) => { const m = $('msg'); m.hidden = !t; m.textContent = t || ''; m.className = bad ? 'bad' : ''; if (t) m.scrollIntoView({ block: 'nearest' }); };

  /* ---------- form ---------- */
  const read = () => { const o = {}; for (const k of FIELDS) o[k] = $(k).value.trim(); return o; };
  const fill = o => { for (const k of FIELDS) $(k).value = o[k] ?? DEF[k] ?? ''; sync(); };

  /* What goes on the vouchers: tidy the text and work out the amount paid from the payment status. */
  const tidy = o => {
    const t = { ...o, name: o.name.toUpperCase().replace(/\s+/g, ' '), passport: o.passport.toUpperCase(), cur: o.cur.toUpperCase(), total: +o.total || 0 };
    t.paid = t.pay === 'Paid in full' ? t.total : t.pay === 'Part paid' ? +o.paid || 0 : 0;
    if (!t.paid) { t.pdate = ''; t.pmethod = ''; }
    return t;
  };

  const check = (t, kind) => {
    if (!t.name || !t.hotel || !t.city || !t.ci || !t.co || !t.via || !t.pnr) return 'তারকা (*) দেওয়া সব ঘর পূরণ করুন।';
    if (t.co <= t.ci) return 'চেক-আউট চেক-ইনের পরের তারিখ হতে হবে।';
    for (const k in LABEL) if (/[^\x20-\x7E\xA0-\xFF]/.test(t[k] || '')) return `"${LABEL[k]}" ঘরটি ইংরেজিতে লিখুন। ভাউচারে বাংলা অক্ষর ছাপা যায় না।`;
    if (t.total && !/^[A-Z]{3}$/.test(t.cur)) return 'মুদ্রার ৩ অক্ষরের কোড দিন, যেমন AMD, USD, EUR।';
    if (kind === 'p' && !t.total) return 'পেমেন্ট ভাউচারের জন্য মোট দাম লিখুন।';
    if (t.pay === 'Part paid' && !(t.paid > 0 && t.paid < t.total)) return 'কিছু টাকা দেওয়া হলে সেই অঙ্ক লিখুন, যা মোট দামের চেয়ে কম।';
    if (t.pay === 'Paid in full' && !t.total) return 'পুরো টাকা দেওয়া হলে মোট দাম লিখুন।';
    return '';
  };

  function sync() {
    const o = read(), part = o.pay === 'Part paid', paidAny = o.pay !== 'Pay at the hotel';
    $('w-paid').hidden = !part; $('w-pdate').hidden = !paidAny; $('w-pmethod').hidden = !paidAny;
    const t = tidy(o), bits = [];
    if (t.ci && t.co && t.co > t.ci) bits.push(`${bn(V.nights(t))} রাত`);
    if (t.total) { bits.push(`মোট ${V.money(t, t.total)}`); bits.push(`দেওয়া ${V.money(t, t.paid)}`); bits.push(`বাকি ${V.money(t, V.due(t))}`); }
    $('sum').textContent = bits.length ? bits.join('  ·  ') : 'তারিখ ও দাম লিখলে এখানে হিসাব দেখাবে।';
  }

  /* ---------- saved list (this device only) ---------- */
  let list = [], editing = null;
  const loadList = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); list = Array.isArray(a) ? a : []; } catch { list = []; } };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
  const draft = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ editing, o: read() })); } catch {} };
  const upsert = o => {
    // A changed guest name or booking number is a different voucher, so it gets its own entry.
    const old = list.find(r => r.id === editing), same = old && old.name.toUpperCase() === o.name.toUpperCase() && old.pnr === o.pnr;
    const rec = { ...o, id: same ? old.id : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() };
    list = [rec, ...list.filter(r => r.id !== rec.id)]; editing = rec.id; draft();
    const ok = store(); draw(); return ok;
  };
  const shortDate = s => s ? `${+s.slice(8, 10)}/${+s.slice(5, 7)}/${s.slice(0, 4)}` : '';
  const btn = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (cls) b.className = cls; b.onclick = fn; return b; };
  function draw() {
    const q = $('q').value.trim().toLowerCase();
    const rows = list.filter(r => !q || [r.name, r.hotel, r.pnr, r.passport, r.city].join(' ').toLowerCase().includes(q));
    $('empty').hidden = rows.length > 0; $('empty').textContent = list.length ? 'কিছু মেলেনি।' : 'এখনো কিছু সেভ করা হয়নি।'; $('q').hidden = !list.length;
    $('list').replaceChildren(...rows.map(r => {
      const li = document.createElement('li'), t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small');
      t.className = 't'; b.textContent = r.name || '(নাম নেই)'; s.textContent = [r.hotel, `${shortDate(r.ci)} – ${shortDate(r.co)}`, r.pnr].filter(Boolean).join('  ·  '); t.append(b, s);
      const del = btn('মুছুন', 'd', () => {
        if (del.dataset.sure) { list = list.filter(x => x.id !== r.id); if (editing === r.id) editing = null; store(); draw(); say('মুছে ফেলা হয়েছে।'); return; }
        del.dataset.sure = '1'; del.textContent = 'নিশ্চিত? আবার চাপুন'; setTimeout(() => { delete del.dataset.sure; del.textContent = 'মুছুন'; }, 4000);
      });
      li.append(t, btn('খুলুন', '', () => { editing = r.id; fill(r); draft(); say('ফর্মে খোলা হয়েছে।'); scrollTo({ top: 0, behavior: 'smooth' }); }), del);
      return li;
    }));
  }

  /* ---------- saving a PDF ---------- */
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /* iPhone only saves a file from a fresh tap, so show one button to tap. */
  const shareSheet = file => new Promise(done => {
    const bar = document.createElement('div'); bar.setAttribute('role', 'dialog');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99;display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:14px 16px calc(14px + env(safe-area-inset-bottom));background:#0b1f4d;color:#fff;box-shadow:0 -4px 18px rgba(0,0,0,.25)';
    const t = document.createElement('span'); t.textContent = 'PDF তৈরি হয়েছে।'; t.style.cssText = 'flex:1 1 140px';
    const end = () => { bar.remove(); done(); };
    const go = btn('সেভ / শেয়ার করুন', '', async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== 'AbortError') return; } end(); });
    go.style.cssText = 'background:#fff;color:#0b1f4d;border-color:#fff';
    const no = btn('বন্ধ', '', end); no.style.cssText = 'background:transparent;color:#fff;border-color:#8fa3d6';
    bar.append(t, go, no); document.body.append(bar); go.focus();
  });
  /* Inside Claude the page may not start a download itself: Claude's own save is asked for once, at load. */
  const claudeSave = inClaude ? Promise.resolve().then(() => self.claude.use('downloads')).catch(() => null) : null;
  /* Inside the Android app (APK) the page cannot download: the file is written by the phone and the share sheet opens. */
  const cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const toBase64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  async function saveNative(filename, blob) {
    const { Filesystem, Share } = cap.Plugins, data = await toBase64(blob);
    let kept = false;
    try { await Filesystem.writeFile({ path: 'NAPA Vouchers/' + filename, data, directory: 'DOCUMENTS', recursive: true }); kept = true; } catch {}
    const f = await Filesystem.writeFile({ path: filename, data, directory: 'CACHE' });
    try { await Share.share({ title: filename, files: [f.uri], dialogTitle: 'PDF সেভ বা শেয়ার করুন' }); } catch (e) { if (!kept && !/cancel/i.test((e && e.message) || '')) throw e; }
    return kept ? ' ফোনের Documents > NAPA Vouchers ফোল্ডারে রাখা হয়েছে।' : '';
  }
  async function save(filename, blob) {
    if (native) return saveNative(filename, blob);
    if (inClaude) {
      const dl = await Promise.race([claudeSave, new Promise(r => setTimeout(() => r(null), 8000))]);
      if (!dl) throw new Error('এখানে ডাউনলোড চালু নেই। Claude-এ সাইন ইন করে পেজটি খুলুন।');
      return dl.save({ filename, data: blob });
    }
    if (isIOS) { const file = new File([blob], filename, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [file] })) return shareSheet(file); }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  async function make(kind) {
    const o = read(), t = tidy(o), bad = check(t, kind);
    if (bad) return say(bad, true);
    if (!window.jspdf) return say('PDF অংশ লোড হয়নি। পেজটি আবার খুলুন।', true);
    const file = (kind === 'h' ? 'NAPA_Hotel_Voucher_' : 'NAPA_Payment_Voucher_') + (t.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Guest') + '.pdf';
    let blob;
    try { blob = (kind === 'h' ? V.hotel(t) : V.payment(t)).output('blob'); } catch (e) { console.error(e); return say('PDF বানানো যায়নি। তথ্যগুলো দেখে আবার চাপুন।', true); }
    upsert(o);
    try { const where = await save(file, blob); say((kind === 'h' ? 'হোটেল ভাউচার' : 'পেমেন্ট ভাউচার') + ' তৈরি হয়েছে: ' + file + (typeof where === 'string' ? where : '')); } catch (e) { say((e && e.message) || 'PDF সেভ হয়নি। আবার চাপুন।', true); }
  }

  /* ---------- wiring ---------- */
  $('form').addEventListener('submit', e => e.preventDefault());
  $('form').addEventListener('input', () => { sync(); draft(); });
  $('b-hotel').onclick = () => make('h');
  $('b-pay').onclick = () => make('p');
  $('b-save').onclick = () => { const o = read(), bad = check(tidy(o), 'h'); if (bad) return say(bad, true); const ok = upsert(o); say(ok ? 'সেভ হয়েছে।' : 'সেভ হয়নি। এই ডিভাইসে জায়গা বা অনুমতি নেই।', !ok); };
  $('b-new').onclick = () => { editing = null; fill({}); draft(); say('নতুন ফর্ম খোলা হয়েছে।'); };
  $('q').addEventListener('input', draw);

  loadList();
  let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch {}
  if (d && d.o) { editing = d.editing || null; fill(d.o); } else fill({});
  draw();

  /* ---------- install and offline (outside Claude only) ---------- */
  if (inClaude || native) return;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
  if (!/^https?:$/.test(location.protocol)) return; // opened as a file: nothing to install
  let installEvt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let later = false; try { later = !!sessionStorage.getItem('napa-voucher-install-later'); } catch {}
  if (standalone || later) return;
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok/i.test(navigator.userAgent);
  const bar = document.createElement('section');
  bar.style.cssText = 'margin:16px 0 0;padding:14px 16px;border-radius:10px;background:var(--navy);color:#fff;display:flex;flex-wrap:wrap;gap:10px;align-items:center';
  const t = document.createElement('div'); t.style.cssText = 'flex:1 1 170px';
  const h = document.createElement('b'); h.textContent = 'NAPA ভাউচার অ্যাপ'; h.style.cssText = 'display:block;font-size:18px';
  const s = document.createElement('span'); s.textContent = 'হোম স্ক্রিনে বসিয়ে নিন। ইন্টারনেট ছাড়াও চলবে।'; s.style.cssText = 'font-size:15px;color:#cdd7f0';
  t.append(h, s);
  const steps = document.createElement('ol'); steps.hidden = true; steps.style.cssText = 'flex:1 1 100%;margin:4px 0 0;padding-left:22px;line-height:1.7';
  const show = lines => { steps.replaceChildren(...lines.map(x => { const li = document.createElement('li'); li.textContent = x; return li; })); steps.hidden = false; };
  const go = btn('ইনস্টল করুন', '', async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null; if (r && r.outcome === 'accepted') bar.remove(); return; }
    if (inApp) return show(['এই পেজটি অন্য অ্যাপের ভেতরে খুলেছে।', isIOS ? 'মেনু (⋯) থেকে "Open in Safari" চাপুন।' : 'মেনু (⋮) থেকে "Open in Chrome" চাপুন।', 'তারপর আবার "ইনস্টল করুন" চাপুন।']);
    if (isIOS) return show(['Share বোতাম চাপুন (চৌকো বাক্স থেকে ওপরে তীর)।', 'তালিকা থেকে "Add to Home Screen" চাপুন।', 'ওপরে ডানে "Add" চাপুন। হয়ে গেল।']);
    show(['ব্রাউজারের মেনু (⋮) খুলুন।', '"Install app" অথবা "Add to Home screen" চাপুন।', '"Install" চাপুন। হয়ে গেল।']);
  });
  go.style.cssText = 'background:#fff;color:#0b1f4d;border-color:#fff';
  const no = btn('পরে', '', () => { try { sessionStorage.setItem('napa-voucher-install-later', '1'); } catch {} bar.remove(); });
  no.style.cssText = 'background:transparent;color:#fff;border-color:#8fa3d6';
  addEventListener('appinstalled', () => bar.remove());
  bar.append(t, go, no, steps);
  document.querySelector('.lead').before(bar);
})();
