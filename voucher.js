/* NAPA vouchers: draws the Hotel Voucher and the Payment Voucher as A4 PDFs.
   Both take one booking object:
   { name, passport, nationality, others, hotel, address, city, hphone, ci, co, room, rooms, guests,
     board, policy, status ('ok' | 'cancel'), reflabel, pnr, via, pay, cur, total, paid, pdate, pmethod } */
window.NapaVoucher = (() => {
  const ME = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CFG = { wa: '+3197010278539', mail: 'office@napaeurope.eu', web: 'napaeurope.eu', cmail: 'napaeuropeagency@gmail.com', cmob: '+3197010278539' };
  const TIPS = ['Show your passport at the hotel reception.', 'Keep the hotel confirmation with you as well.', 'Call the hotel if you will arrive late.', 'Check the cancellation rule before changing dates.'];
  const VIEW = 'https://napaeuropeagency-spec.github.io/napa-portal/';
  const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

  const day = s => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
  const nights = t => Math.round((day(t.co) - day(t.ci)) / 864e5);
  const longDate = s => `${+s.slice(8, 10)} ${ME[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
  const money = (t, v) => `${t.cur || ''} ${(+v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim();
  const due = t => Math.max(Math.round(((+t.total || 0) - (+t.paid || 0)) * 100) / 100, 0);
  const today = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
  const lower1 = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* The QR code opens NAPA's public viewer page with the voucher details packed into the link. */
  const pack = s => { let n = 1n; for (const c of new TextEncoder().encode(s)) n = n * 256n + BigInt(c); let o = ''; while (n) { o = B62[Number(n % 62n)] + o; n /= 62n; } return o; };
  const link = t => {
    const z = v => encodeURIComponent(String(v || '').replace(/[*~]/g, ' ')).replace(/%20/g, '+');
    const n = s => s.replace(/\D/g, '').slice(2, 8);
    return VIEW + '#h-' + pack(['1', t.name, t.pnr, t.status === 'ok' ? 'o' : 'x', t.hotel, t.address, t.city, t.hphone, n(t.ci), n(t.co), t.room, t.rooms, t.guests, t.board, t.pay, t.via].map(z).join('*'));
  };

  function hotel(t) {
    const d = new jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = 595.28, M = 34, R = W - M; let y;
    const N = [11, 31, 77], G = [91, 100, 120], K = [24, 32, 52], LN = [205, 212, 226], BG = [236, 241, 250], OK = [20, 102, 58], BAD = [163, 18, 47], WH = [255, 255, 255];
    const BL = [24, 72, 150], RD = [142, 18, 48], GD = [205, 128, 40], LI = [120, 140, 180], sand = [252, 245, 232];
    const ok = t.status === 'ok', SC = ok ? OK : BAD, SD = R - 172, RT = { align: 'right' }, CT = { align: 'center' };
    const statusText = ok ? 'Confirmed' : 'Cancelled';
    const T = (x, y, s, z, b, c, o = {}, w) => { d.setFont('helvetica', b ? 'bold' : 'normal'); d.setFontSize(z); s = String(s || '-'); if (w) while (z > 6.5 && d.getTextWidth(s) > w) d.setFontSize(z -= .5); d.setTextColor(...c); d.text(s, x, y, o); };
    const bead = (x, p, c, r) => { d.setFillColor(...WH).circle(x, p, r + 1.8, 'F'); d.setFillColor(...c).circle(x, p, r, 'F'); d.setFillColor(255, 255, 255).circle(x - r * .32, p - r * .32, r * .26, 'F'); };
    const net = (P, E, c) => { d.setDrawColor(...c).setLineWidth(.6); E.forEach(([a, b]) => d.line(...P[a], ...P[b])); P.forEach((q, k) => d.setFillColor(...[[205, 217, 238], [240, 222, 196], [234, 205, 212]][k % 3]).circle(q[0], q[1], [3.4, 2.4, 2.8][k % 3], 'F')); };
    net([[W / 2 - 90, 40], [W / 2 - 52, 26], [W / 2 - 40, 62], [W / 2 - 6, 44], [W / 2 + 22, 70], [W / 2 + 40, 28], [W / 2 + 78, 52]], [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 6], [5, 6], [4, 5]], [226, 232, 243]);
    net([[W - 250, 752], [W - 205, 722], [W - 190, 776], [W - 146, 742], [W - 112, 700], [W - 96, 772], [W - 58, 730], [W - 22, 762], [W - 16, 696]], [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [3, 5], [2, 5], [4, 6], [5, 6], [6, 7], [6, 8], [4, 8], [5, 7]], [226, 232, 243]);

    // header
    d.addImage(window.NAPA_LOGO, 'JPEG', M, 24, 118, 58.1);
    T(R, 48, 'Hotel Voucher', 12.5, 1, N, RT); T(R, 61, 'Prepared by NAPA Europe Agency', 8, 0, G, RT);

    // guest card with the confirmation number on the right
    const PH = 108; y = 100;
    d.setFillColor(...WH).setDrawColor(...LN).setLineWidth(.8).roundedRect(M, y, W - 2 * M, PH, 8, 8, 'FD');
    d.setFillColor(...BG).roundedRect(SD, y + .4, R - SD - .4, PH - .8, 7.6, 7.6, 'F').rect(SD, y + .4, 12, PH - .8, 'F');
    { const x = M + 23, p = y + 23; d.setFillColor(...SC).circle(x, p, 7, 'F'); d.setDrawColor(...WH).setLineWidth(1.5);
      if (ok) d.line(x - 3.2, p + .2, x - .8, p + 2.8).line(x - .8, p + 2.8, x + 3.6, p - 2.6); else d.line(x, p - 3.6, x, p + .8).line(x, p + 3.2, x, p + 3.6);
      T(x + 13, p + 4, statusText, 10, 1, SC); }
    { const v = t.name.toUpperCase(); let z = 9.5; d.setFont('helvetica', 'normal'); while (z > 7 && d.setFontSize(z).getTextWidth(v) > 150) z -= .5;
      T(M + 16, y + 45, 'Guest details', 8.5, 1, N);
      d.setFont('helvetica', 'normal').setFontSize(z).setTextColor(...K).setDrawColor(...K).setLineWidth(.28); d.text(v, M + 16, y + 61, { renderingMode: 'fillThenStroke' }); d.text(' ', M, y, { renderingMode: 'fill' }); }
    if (t.passport) { T(M + 16, y + 76, 'Passport number', 7.8, 0, G); T(M + 86, y + 76, t.passport, 8, 1, K, {}, 98); }
    { const c2 = M + 190; d.setDrawColor(...LN).setLineWidth(.5).line(c2 - 6, y + 38, c2 - 6, y + PH - 10); T(c2 + 4, y + 45, 'Contact information', 8.5, 1, N);
      [['Email', CFG.cmail], ['Mobile', CFG.cmob]].forEach(([l, v], k) => { T(c2 + 4, y + 60 + k * 13, l, 7.8, 0, G); T(c2 + 52, y + 60 + k * 13, v, 8, 1, K, {}, SD - c2 - 58); }); }
    { const m = (SD + R) / 2, q = y + 8; T(m, q + 24, t.reflabel, 8, 1, G, CT, 154); T(m, q + 46, t.pnr, 14, 1, RD, CT, 150); d.setDrawColor(...LN).setLineWidth(.6).line(SD + 22, q + 62, R - 22, q + 62); T(m, q + 77, t.via || ' ', 8, 1, G, CT, 154); }

    // stay details
    y += PH + 22; T(M, y, 'Stay details', 9.5, 1, N); T(R, y, 'Dates are local to the hotel', 8, 0, G, RT); y += 9;
    const dorm = /dorm/i.test(t.room);
    const SI = [['Room', t.room || 'See hotel confirmation'], [dorm ? 'Beds and guests' : 'Rooms and guests', `${t.rooms || 1} ${dorm ? 'bed' : 'room'}${+t.rooms > 1 ? 's' : ''}, ${t.guests || 1} guest${+t.guests > 1 ? 's' : ''}`], ['Meals', t.board || 'See hotel confirmation'], ['Payment', t.pay], ['Cancellation', t.policy || 'See hotel confirmation'], ['Booking status', statusText]];
    const h = 286, X = M + 16, Z = SD - 16, c = (X + Z) / 2, y0 = y;
    d.setFillColor(...BG).roundedRect(SD, y + 20, R - SD, h - 20, 8, 8, 'F').rect(SD, y + 20, 12, h - 20, 'F');
    d.setFillColor(...N).roundedRect(M, y, W - 2 * M, 32, 8, 8, 'F').rect(M, y + 16, W - 2 * M, 16, 'F');
    d.setDrawColor(...WH).setLineWidth(1.5).line(M + 16, y + 10, M + 16, y + 22).line(M + 16, y + 19, M + 32, y + 19).line(M + 32, y + 16, M + 32, y + 22).line(M + 20, y + 15.5, M + 32, y + 15.5);
    T(M + 42, y + 20, t.hotel, 9.5, 1, WH, {}, 300); T(R - 16, y + 20, t.city, 8.5, 1, [225, 232, 248], RT, 160);
    const q = y + 44, B = (x, l, v, o) => { T(x, q + 8, l, 8, 0, G, o); T(x, q + 27, longDate(v), 12.5, 1, K, o); T(x, q + 41, WD[day(v).getDay()], 8.5, 1, BL, o); };
    B(X, 'Check-in', t.ci, {}); B(Z, 'Check-out', t.co, RT);
    const nn = nights(t); d.setDrawColor(...LI).setLineWidth(.9).line(c - 34, q + 23, c + 34, q + 23); bead(c - 34, q + 23, BL, 3.6); bead(c + 34, q + 23, RD, 3.6); T(c, q + 15, nn + (nn > 1 ? ' nights' : ' night'), 8.5, 1, N, CT);
    d.setDrawColor(...LN).setLineWidth(.5).line(X, q + 58, Z, q + 58);
    let u = q + 76;
    for (const [l, v] of [['Hotel', t.hotel], ['Address', [t.address, t.city].filter(Boolean).join(', ')], ['Hotel phone', t.hphone || 'See hotel confirmation'], ['Booked through', t.via], ['Guests', [t.name.toUpperCase(), t.others].filter(Boolean).join(', ')]]) {
      T(X, u, l, 8, 0, G); d.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...K); const a = d.splitTextToSize(String(v), Z - X - 84).slice(0, 2); d.text(a, X + 84, u); u += 20 + (a.length - 1) * 11;
    }
    u = y0 + 54;
    SI.forEach(([l, v], n) => { bead(SD + 17, u - 2.6, n === 5 ? SC : [BL, GD, RD, N][n % 4], 2.8); T(SD + 27, u, l, 8, 1, G); d.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...K); d.text(d.splitTextToSize(String(v), 134).slice(0, 2), SD + 27, u + 12); if (n < 5) d.setDrawColor(...LN).setLineWidth(.5).line(SD + 27, u + 27, R - 16, u + 27); u += 40; });
    d.setDrawColor(...LN).setLineWidth(.8).roundedRect(M, y0, W - 2 * M, h, 8, 8, 'S'); y = y0 + h + 16;

    // tips and help
    const bw = (W - 2 * M - 14) * .6, x2 = M + bw + 14;
    d.setDrawColor(...LN).setLineWidth(.8).setFillColor(...WH).roundedRect(M, y, bw, 108, 8, 8, 'FD'); T(M + 16, y + 23, 'Before you check in', 9.5, 1, N);
    TIPS.forEach((s, k) => { bead(M + 20, y + 40.5 + k * 16, [BL, RD, GD, N][k], 2.2); T(M + 30, y + 43.5 + k * 16, s, 8, 0, K, {}, bw - 42); });
    d.setFillColor(...sand).roundedRect(x2, y, R - x2, 108, 8, 8, 'F'); T(x2 + 16, y + 23, 'Need help? Contact NAPA', 9.5, 1, N);
    T(x2 + 16, y + 44, 'WhatsApp', 7.5, 0, G); T(x2 + 16, y + 57, CFG.wa, 9, 1, K, {}, R - x2 - 32); T(x2 + 16, y + 77, 'Email', 7.5, 0, G); T(x2 + 16, y + 90, CFG.mail, 9, 1, K, {}, R - x2 - 32);
    y += 122;

    // QR code and price
    if (window.qrcode) {
      const Q = qrcode(0, 'L'); Q.addData(link(t)); Q.make();
      const n = Q.getModuleCount(), z = 80 / n; d.setFillColor(...WH).rect(M - 4, y - 4, 88, 88, 'F'); d.setFillColor(0, 0, 0);
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (Q.isDark(a, b)) d.rect(M + b * z, y + a * z, z + .05, z + .05, 'F');
      T(M + 96, y + 30, 'Scan to view this voucher', 9.5, 1, N); T(M + 96, y + 44, 'Shows guest, status, hotel, dates and room.', 8, 0, G); T(M + 96, y + 56, 'Prepared by NAPA Europe Agency.', 8, 0, G);
    }
    if (+t.total) {
      const paid = +t.paid > 0, FH = 45 + (paid ? 30 : 0); let v = y + 18;
      const L = (l, a, b, col) => { T(x2 + 16, v, l, b ? 9 : 8, b, b ? K : G); T(R - 16, v, money(t, a), b ? 9.5 : 8.5, 1, col || K, RT); };
      d.setFillColor(...WH).setDrawColor(...LN).setLineWidth(.8).roundedRect(x2, y, R - x2, FH, 8, 8, 'FD'); T(x2 + 16, v, 'Price details', 9.5, 1, N); v += 17;
      L('Total', t.total, 1, N); if (paid) { v += 15; L('Paid', t.paid); v += 15; L('Balance due', due(t), 1, due(t) > 0 ? BAD : OK); }
    }

    // footer
    const F = 800; d.setDrawColor(...N).setLineWidth(.8).line(M, F, R, F);
    T(M, F + 14, 'NAPA EUROPE AGENCY', 8, 1, N); T(R, F + 14, `WhatsApp ${CFG.wa}   |   ${CFG.mail}   |   ${CFG.web}`, 8, 0, K, RT, 400);
    T(M, F + 26, ok ? 'Voucher prepared by NAPA from the hotel booking. Keep the hotel confirmation with you as well.' : 'This hotel booking has been cancelled.', 7, 0, G);
    d.setProperties({ title: 'NAPA Hotel Voucher - ' + t.name.toUpperCase(), author: 'NAPA Europe Agency' });
    return d;
  }

  function payment(t) {
    const d = new jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = 595.28, H = 841.89, M = 34;
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const NAVY = hex('#0b1f4d'), INK = hex('#101b36'), MUT = hex('#6b7391'), BLUE = hex('#0b3fa8'), RED = hex('#a3122f'), GREEN = hex('#14663a'), AMBER = hex('#9a5b06');
    const EDGE = hex('#cfd6ea'), PANEL = hex('#eaeefa'), CREAM = hex('#fdf3e0'), NET = hex('#dfe6f6'), WHITE = [255, 255, 255];
    // Positions are measured from the bottom of the page, as in the first version of this template.
    const text = (x, y, s, size = 8.5, col = INK, bold = false, align, maxw) => { d.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size); s = String(s); if (maxw) while (size > 6.5 && d.getTextWidth(s) > maxw) d.setFontSize(size -= .5); d.setTextColor(...col); d.text(s, x, H - y, align ? { align } : {}); };
    const card = (x, y, w, h, fill) => { d.setDrawColor(...EDGE).setLineWidth(.8); if (fill) d.setFillColor(...fill); d.roundedRect(x, H - y - h, w, h, 9, 9, fill ? 'FD' : 'S'); };
    const line = (x1, y1, x2, y2, col = EDGE, w = .8) => d.setDrawColor(...col).setLineWidth(w).line(x1, H - y1, x2, H - y2);
    const net = (pts, links, dots) => { links.forEach(([a, b]) => line(...pts[a], ...pts[b], NET, .7)); dots.forEach(([i, c]) => d.setFillColor(...hex(c)).circle(pts[i][0], H - pts[i][1], 2.6, 'F')); };
    const total = +t.total || 0, paid = +t.paid || 0, balance = due(t), issue = today();
    const number = 'NPV-' + t.pnr.replace(/\W/g, '').slice(-10);
    const tone = t.pay === 'Paid in full' ? 'ok' : 'mid', col = tone === 'ok' ? GREEN : AMBER;

    // header
    d.addImage(window.NAPA_LOGO, 'JPEG', M, 26, 118, 58);
    net([[208, H - 40], [252, H - 60], [290, H - 44], [322, H - 68], [338, H - 28], [376, H - 50], [256, H - 28], [228, H - 62]], [[0, 1], [0, 6], [6, 2], [1, 2], [2, 3], [2, 4], [4, 5], [3, 5], [7, 1], [6, 4]],
      [[0, '#c9d6f2'], [2, '#c9d6f2'], [3, '#f3e3b0'], [4, '#f5c6cf'], [5, '#c9d6f2'], [6, '#f3e3b0'], [7, '#f5c6cf']]);
    text(W - M, H - 46, 'Payment Voucher', 13, NAVY, true, 'right'); text(W - M, H - 59, 'Prepared by NAPA Europe Agency', 7.5, MUT, false, 'right');

    // card 1: payment status, guest, contact | voucher number
    let y = H - 102; const h = 118, split = W - M - 152;
    card(M, y - h, W - 2 * M, h);
    d.setFillColor(...PANEL).roundedRect(split, H - (y - h + .6) - (h - 1.2), W - M - split - .6, h - 1.2, 9, 9, 'F').rect(split, H - (y - h + .6) - (h - 1.2), 12, h - 1.2, 'F');
    d.setFillColor(...col).circle(M + 22, H - (y - 21), 6.5, 'F');
    if (tone === 'ok') { line(M + 18.8, y - 21.2, M + 21.2, y - 23.6, WHITE, 1.4); line(M + 21.2, y - 23.6, M + 25.4, y - 18.6, WHITE, 1.4); }
    else { line(M + 22, y - 18, M + 22, y - 22.4, WHITE, 1.4); d.setFillColor(...WHITE).circle(M + 22, H - (y - 24.6), .9, 'F'); }
    text(M + 34, y - 24, t.pay, 9.5, col, true);
    text(M + 16, y - 42, 'Guest details', 8, NAVY, true); text(M + 16, y - 58, t.name.toUpperCase(), 9.5, INK, true, null, 150);
    if (t.passport) { text(M + 16, y - 73, 'Passport number', 7.5, MUT); text(M + 84, y - 73, t.passport, 8, INK, true, null, 84); }
    if (t.nationality) { text(M + 16, y - 86, 'Nationality', 7.5, MUT); text(M + 84, y - 86, t.nationality, 8, INK, true, null, 84); }
    const cx = M + 184; line(cx - 12, y - 38, cx - 12, y - 92);
    text(cx, y - 42, 'Contact information', 8, NAVY, true);
    text(cx, y - 58, 'Email', 7.5, MUT); text(cx + 44, y - 58, CFG.cmail, 7.5, INK, true); text(cx, y - 72, 'Mobile', 7.5, MUT); text(cx + 44, y - 72, CFG.cmob, 8, INK, true);
    const mid = (split + W - M) / 2;
    text(mid, y - 30, 'Payment voucher number', 7.5, MUT, true, 'center'); text(mid, y - 53, number, 13.5, RED, true, 'center', 132);
    line(split + 24, y - 72, W - M - 24, y - 72); text(mid, y - 87, 'Issued ' + longDate(issue), 7.5, MUT, true, 'center');

    // booking
    y -= h + 26; text(M, y, 'Booking', 9, BLUE, true); text(W - M, y, 'Amounts are those shown by ' + t.via, 7.5, MUT, false, 'right', 300);
    y -= 12; const bar = 30, nn = nights(t);
    const rows = [['Hotel', t.hotel], ['Stay', `${longDate(t.ci)} to ${longDate(t.co)}, ${nn} night${nn !== 1 ? 's' : ''}`], ['Room', t.room],
      ['Rooms and guests', `${t.rooms || 1} room${+t.rooms > 1 ? 's' : ''}, ${t.guests || 1} guest${+t.guests > 1 ? 's' : ''}`], [t.reflabel, t.pnr], ['Booked through', t.via],
      ['Booking status', t.status === 'ok' ? 'Confirmed' : 'Cancelled']].filter(r => r[1]);
    const body = 18 + 19 * rows.length;
    card(M, y - bar - body, W - 2 * M, bar + body);
    d.setFillColor(...NAVY).roundedRect(M, H - y, W - 2 * M, bar, 9, 9, 'F').rect(M, H - y + bar - 10, W - 2 * M, 10, 'F');
    text(M + 16, y - 19, t.hotel, 9, WHITE, true, null, 320); text(W - M - 16, y - 19, t.city, 8, WHITE, true, 'right', 170);
    let ry = y - bar - 22;
    for (const [lab, val] of rows) { text(M + 16, ry, lab, 7.5, MUT); d.setFont('helvetica', 'bold').setFontSize(8.5); text(M + 150, ry, d.splitTextToSize(String(val), W - 2 * M - 170)[0], 8.5, INK, true); ry -= 19; }
    y -= bar + body + 22;

    // price details and help
    const pw = (W - 2 * M - 14) * .56, ph = 104;
    card(M, y - ph, pw, ph); text(M + 16, y - 22, 'Price details', 9, NAVY, true);
    let ly = y - 44;
    for (const [lab, val, c] of [['Total price of the booking', money(t, total), BLUE], ['Amount paid', money(t, paid), INK], ['Balance due' + (t.pay === 'Pay at the hotel' && balance ? ' at the hotel' : ''), money(t, balance), balance ? RED : GREEN]]) {
      text(M + 16, ly, lab, 8.5, INK, true); text(M + pw - 16, ly, val, 9.5, c, true, 'right'); line(M + 16, ly - 8, M + pw - 16, ly - 8); ly -= 22;
    }
    const hx = M + pw + 14, hw = W - M - hx;
    d.setFillColor(...CREAM).roundedRect(hx, H - y, hw, ph, 9, 9, 'F');
    text(hx + 16, y - 22, 'Need help? Contact NAPA', 9, NAVY, true); text(hx + 16, y - 42, 'WhatsApp', 7, MUT); text(hx + 16, y - 55, CFG.wa, 8.5, INK, true); text(hx + 16, y - 74, 'Email', 7, MUT); text(hx + 16, y - 87, CFG.mail, 8.5, INK, true);
    y -= ph + 18;
    const bits = paid ? [t.pdate ? `Paid on ${longDate(t.pdate)}.` : '', t.pmethod ? `Payment method: ${t.pmethod}.` : ''].filter(Boolean) : [];
    bits.push(`The amounts and the payment status are those shown by ${t.via} for ${lower1(t.reflabel)} ${t.pnr} on ${longDate(issue)}.`);
    d.setFont('helvetica', 'normal').setFontSize(7.5);
    for (const ln of d.splitTextToSize(bits.join(' '), W - 2 * M)) { text(M, y, ln, 7.5, MUT); y -= 11; }

    // lower-right network and footer
    net([[W - 250, 112], [W - 205, 96], [W - 170, 128], [W - 118, 92], [W - 82, 136], [W - 48, 104], [W - 226, 140]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [3, 5], [6, 2], [6, 0]],
      [[0, '#c9d6f2'], [1, '#f5c6cf'], [2, '#c9d6f2'], [3, '#f5c6cf'], [4, '#c9d6f2'], [5, '#f3e3b0'], [6, '#f3e3b0']]);
    line(M, 58, W - M, 58, NAVY, 1.1);
    text(M, 44, 'NAPA EUROPE AGENCY', 7.5, NAVY, true); text(W - M, 44, `WhatsApp ${CFG.wa}   |   ${CFG.mail}   |   ${CFG.web}`, 7.5, INK, false, 'right');
    text(M, 31, t.status === 'ok' ? 'Voucher prepared by NAPA from the hotel booking. Keep the hotel confirmation with you as well.' : 'This hotel booking has been cancelled.', 6.8, MUT);
    d.setProperties({ title: 'NAPA Payment Voucher - ' + t.name.toUpperCase(), author: 'NAPA Europe Agency' });
    return d;
  }

  return { hotel, payment, nights, money, due };
})();
