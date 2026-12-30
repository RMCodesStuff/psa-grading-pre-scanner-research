  // ---------- check a listing ----------
  // Screenshots of a listing go in. Out come a pre-grade, the odds of each grade, and the most to bid to grade the card
  // or to keep it raw, after sales tax, shipping, PSA's fee and eBay's selling fee. A listing worth watching is saved
  // as a deal and becomes a card when it's won.
  var CK_G = ['10', '9', '8', '7'];
  var CK_LABEL = { '10': 'PSA 10', '9': 'PSA 9', '8': 'PSA 8', '7': 'PSA 7 or lower' };
  S.check = { photos: [], card: {}, graded: false, listing: {}, prices: {}, priceSrc: {}, odds: null, scan: null, flags: [], status: '', busy: false, dealId: null };
  S.deals = [];
  function ckNum(v) { var n = TL.num(v); return n != null && isFinite(n) ? n : null; }
  function ckTax() { var v = ckNum(lsGet('ckTax', 0)); return v != null && v >= 0 ? v : 0; }
  function ckCushion() { var v = ckNum(lsGet('ckCushion', 10)); return v != null && v >= 0 ? v : 10; }
  // PSA charges by the card's declared (graded) value. The first step is your usual fee; the steps above it are rough,
  // so the page says so and lets you type your own.
  function ckFeeAt(v) {
    var base = ckNum(lsGet('gradeFee', 30)); if (base == null) base = 30;
    if (!(v > 0) || v <= 500) return base;
    return v <= 1500 ? Math.max(base, 75) : v <= 2500 ? Math.max(base, 150) : v <= 5000 ? Math.max(base, 300) : v <= 10000 ? Math.max(base, 500) : Math.max(base, 1000);
  }
  // "3h 48m", "2d 5h", "21m 9s left" -> milliseconds
  function ckParseLeft(s) {
    s = String(s || '').toLowerCase(); var ms = 0, m, re = /(\d+)\s*(d|h|m|s)/g, unit = { d: 864e5, h: 36e5, m: 6e4, s: 1e3 };
    while ((m = re.exec(s))) ms += (+m[1]) * unit[m[2]];
    return ms > 0 ? ms : null;
  }
  // The money. o: { graded, slabValue, raw, vals: {g: $}, odds: {g: share}, tax %, ship, gradeShip, cushion %, gradeFee? }
  function ckMath(o) {
    var tax = (ckNum(o.tax) || 0) / 100, ship = ckNum(o.ship) || 0, gship = ckNum(o.gradeShip) || 0, cushion = (ckNum(o.cushion) || 0) / 100;
    var raw = ckNum(o.raw), res = { tax: tax, ship: ship, cushion: cushion };
    var cost = function (p) { return p * (1 + tax) + ship; };
    res.cost = cost;
    if (o.graded) {
      var v = ckNum(o.slabValue);
      if (v > 0) {
        var net = v - TL.saleFee('eBay', v);
        res.hold = Math.max(0, (v - ship) / (1 + tax));
        res.flipEven = Math.max(0, (net - ship) / (1 + tax));
        res.flip = Math.max(0, (net / (1 + cushion) - ship) / (1 + tax));
        res.slabNet = net;
      }
      return res;
    }
    if (raw > 0) res.hold = Math.max(0, (raw - ship) / (1 + tax));
    var p = {}, vals = {}, sum = 0, filled = [];
    CK_G.forEach(function (g) { var x = ckNum(o.odds && o.odds[g]); p[g] = x > 0 ? x : 0; sum += p[g]; });
    CK_G.forEach(function (g) {
      var v = ckNum(o.vals && o.vals[g]);
      if (!(v > 0) && raw > 0 && (g === '8' || g === '7')) { v = g === '8' ? raw : Math.round(raw * 75) / 100; filled.push(g); }
      vals[g] = v > 0 ? v : null;
    });
    res.filled = filled;
    if (!sum) { res.need = 'odds'; return res; }
    if (CK_G.some(function (g) { return p[g] > 0 && vals[g] == null; })) { res.need = 'prices'; return res; }
    var ev = 0; CK_G.forEach(function (g) { if (p[g]) ev += p[g] / sum * vals[g]; });
    var base = ckNum(o.gradeFee); if (base == null) base = ckFeeAt(ev);
    res.rows = CK_G.map(function (g) {
      var v = vals[g], fee = ckNum(o.gradeFee) != null ? base : Math.max(base, ckFeeAt(v)), sell = TL.saleFee('eBay', v);
      return { g: g, p: p[g] / sum, v: v, fee: fee, sell: sell, net: v - sell - fee - gship };
    });
    res.ev = ev; res.fee = base;
    res.evNet = res.rows.reduce(function (a, r) { return a + r.p * r.net; }, 0);
    res.even = Math.max(0, (res.evNet - ship) / (1 + tax));
    res.max = Math.max(0, (res.evNet / (1 + cushion) - ship) / (1 + tax));
    res.lossAt = function (price) { var c = cost(price); return res.rows.reduce(function (a, r) { return a + (r.net < c ? r.p : 0); }, 0); };
    return res;
  }
  // A phone screenshot keeps only its photo (the same trim the scanner uses), for thumbnails and saved photos.
  async function ckTrim(file) {
    try {
      var bmp = await loadBitmap(file), W = bmp.width, H = bmp.height;
      if (H / W < 1.6 && W / H < 1.6) return file;
      var sc = Math.min(1, 480 / Math.max(W, H)), w = Math.max(8, Math.round(W * sc)), hh = Math.max(8, Math.round(H * sc));
      var c = document.createElement('canvas'); c.width = w; c.height = hh; var g = c.getContext('2d'); g.drawImage(bmp, 0, 0, w, hh);
      var d = g.getImageData(0, 0, w, hh).data, lum = function (i) { return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
      var flat = function (s, s2, n) { var m = s / n, v = Math.sqrt(Math.max(0, s2 / n - m * m)); return v < 3.5 && (m > 238 || m < 22); };
      var fr = new Uint8Array(hh), y, x;
      for (y = 0; y < hh; y++) { var s = 0, s2 = 0; for (x = 0; x < w; x++) { var v = lum((y * w + x) * 4); s += v; s2 += v * v; } fr[y] = flat(s, s2, w) ? 1 : 0; }
      var bs = -1, bl = 0, cs = -1;
      for (y = 0; y <= hh; y++) { if (y < hh && !fr[y]) { if (cs < 0) cs = y; } else if (cs >= 0) { if (y - cs > bl) { bl = y - cs; bs = cs; } cs = -1; } }
      if (bs < 0 || bl < 0.18 * hh || bl > 0.92 * hh) return file;
      var fc = new Uint8Array(w);
      for (x = 0; x < w; x++) { var t = 0, t2 = 0; for (y = bs; y < bs + bl; y++) { var u = lum((y * w + x) * 4); t += u; t2 += u * u; } fc[x] = flat(t, t2, bl) ? 1 : 0; }
      var x0 = 0, x1 = w; while (x0 < x1 - 1 && fc[x0]) x0++; while (x1 > x0 + 1 && fc[x1 - 1]) x1--;
      var X0 = Math.floor(x0 / sc), Y0 = Math.floor(bs / sc), X1 = Math.min(W, Math.ceil(x1 / sc)), Y1 = Math.min(H, Math.ceil((bs + bl) / sc));
      if ((X1 - X0) * (Y1 - Y0) > 0.9 * W * H) return file;
      var blob = await drawBlob(bmp, 1600, 0.88, [X0 / W, Y0 / H, X1 / W, Y1 / H]);
      return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
    } catch (e) { return file; }
  }
  function ckPrompt(n) {
    return [
      'You are helping a collector decide whether to buy a trading card that is listed for sale. The ' + n + ' image' + (n > 1 ? 's are' : ' is') + ' from one listing: phone screenshots of a marketplace app (the photo viewer, the item page, or a price guide), or photos of the card.',
      'Reply with only JSON:',
      '{"card": {"category": "pokemon", "name": "Charizard", "year": 2000, "brand": "Wizards of the Coast", "set": "Base Set 2", "number": "4/130", "variant": "Holo", "rookie": false, "auto": false, "serial": ""},',
      ' "graded": false, "grader": "", "grade": "", "cert": "",',
      ' "listing": {"title": "", "price": 290, "type": "auction", "bids": 12, "timeLeft": "3h 48m", "shipping": 6.03, "condition": "", "authenticityGuarantee": false, "vaultEligible": false, "seller": "", "feedback": null},',
      ' "seen": {"raw": null, "psa8": null, "psa9": null, "psa10": null, "note": ""},',
      ' "photos": [{"i": 0, "kind": "front"}],',
      ' "flags": []}',
      'Rules:',
      '- "category" is "baseball", "basketball", "football", "pokemon", "starwars", "memorabilia" or "other". Read the card and the listing title; leave a field empty or null when you cannot tell.',
      '- Money in US dollars as plain numbers; null when not shown. "price" is the current bid or the Buy It Now price shown. "shipping" is 0 for free shipping.',
      '- "type" is "auction", "buy_it_now", "best_offer" or "unknown". "timeLeft" exactly as shown (for example "3h 48m"), else "".',
      '- "seen": only sale prices printed in a screenshot of sold listings or a price guide for this exact card and grade (raw, PSA 8, PSA 9, PSA 10): give the middle of what is shown, else null. Never estimate a price yourself.',
      '- "photos": one entry per image, in order, i from 0. "kind" is "front" (the card\'s front), "back" (the card\'s back), "listing" (the item page or its text), "guide" (a price guide or sold list), "closeup" (a zoomed corner or edge) or "other".',
      '- If the card is in a graded slab, set "graded": true with the grader, grade and cert number from the label.',
      '- "flags": up to 4 short notes a buyer should know from the images, such as photos that seem to show different copies, visible whitening, creases or scratches, a card that looks fake, or "no returns". [] if none.',
    ].join('\n');
  }
  function ckCardFrom(o) {
    var c = TL.cleanCard(o || {});
    ['grader', 'grade', 'cert', 'condition', 'qty', 'paid', 'paidAt', 'value', 'valueAt', 'valueSrc', 'location', 'tags', 'forTrade', 'notes'].forEach(function (k) { delete c[k]; });
    return c;
  }
  function ckTitle() {
    var c = S.check.card || {};
    var t = c.name ? TL.cardTitle(c) : '';
    if (t && S.check.graded && S.check.grader) t += ' · ' + S.check.grader + ' ' + (S.check.grade || '');
    return t || 'This card';
  }
  // Prices already in your vault for the same card (same name and number), so a re-check starts from them.
  function ckFromVault() {
    var c = S.check.card || {}, nm = TL.norm ? TL.norm(c.name) : String(c.name || '').toLowerCase(), no = String(c.number || '').replace(/^#/, '').toLowerCase();
    if (!nm) return null;
    var hit = S.cards.filter(function (x) {
      var xn = TL.norm ? TL.norm(x.name) : String(x.name || '').toLowerCase();
      return xn === nm && (!no || String(x.number || '').replace(/^#/, '').toLowerCase() === no) && (!c.set || !x.set || (TL.norm ? TL.norm(x.set) === TL.norm(c.set) : true));
    })[0];
    if (!hit) return null;
    var inp = TL.gradeInputs(hit, nowIso());
    return { card: hit, raw: inp.raw && !hit.grader ? inp.raw.v : null, vals: inp.vals || {} };
  }
  function ckSetPrice(k, v, src) {
    if (!(v > 0)) return;
    S.check.prices[k] = Math.round(v * 100) / 100;
    S.check.priceSrc[k] = src;
  }
  async function ckRead(redraw) {
    var ck = S.check;
    if (!S.ai || !S.aiImages || !ck.photos.length) return;
    ck.busy = true; ck.status = 'Claude is reading the listing…'; redraw();
    try {
      var n = Math.max(1, Math.min(S.aiMax || 1, ck.photos.length, 6));
      var imgs = [];
      for (var i = 0; i < n; i++) imgs.push(await drawBlob(await loadBitmap(ck.photos[i].file), 1400, 0.85));
      var res = await S.ai.json(ckPrompt(n), { images: imgs });
      if (!res || typeof res !== 'object') throw new Error('empty');
      ck.card = Object.assign({}, ck.card, ckCardFrom(res.card));
      ck.graded = res.graded === true || /^(true|yes)$/i.test(String(res.graded));
      ck.grader = ck.graded ? String(res.grader || 'PSA').slice(0, 12) : '';
      ck.grade = ck.graded ? String(res.grade || '').slice(0, 12) : '';
      ck.cert = ck.graded ? String(res.cert || '').replace(/[^\d]/g, '').slice(0, 12) : '';
      var L = res.listing || {};
      ck.listing = {
        title: TL.str(L.title).slice(0, 200), price: ckNum(L.price), type: ['auction', 'buy_it_now', 'best_offer'].indexOf(L.type) >= 0 ? L.type : 'unknown',
        bids: ckNum(L.bids), timeLeft: TL.str(L.timeLeft).slice(0, 30), shipping: ckNum(L.shipping), condition: TL.str(L.condition).slice(0, 60),
        ag: L.authenticityGuarantee === true, vault: L.vaultEligible === true, seller: TL.str(L.seller).slice(0, 60), feedback: ckNum(L.feedback),
      };
      var left = ckParseLeft(ck.listing.timeLeft);
      ck.listing.endsAt = left ? new Date(Date.now() + left).toISOString() : null;
      var seen = res.seen || {};
      if (!ck.graded) {
        if (ck.prices.raw == null) ckSetPrice('raw', ckNum(seen.raw), 'Your screenshot');
        if (ck.prices['8'] == null) ckSetPrice('8', ckNum(seen.psa8), 'Your screenshot');
        if (ck.prices['9'] == null) ckSetPrice('9', ckNum(seen.psa9), 'Your screenshot');
        if (ck.prices['10'] == null) ckSetPrice('10', ckNum(seen.psa10), 'Your screenshot');
      } else {
        var gk = String(ck.grade || '').replace(/[^\d.]/g, '');
        var sv = gk === '10' ? seen.psa10 : gk === '9' ? seen.psa9 : gk === '8' ? seen.psa8 : null;
        if (ck.prices.slab == null) ckSetPrice('slab', ckNum(sv), 'Your screenshot');
      }
      // photo roles from Claude for the images it saw; the rest stay as they were
      var gotF = false, gotB = false;
      (Array.isArray(res.photos) ? res.photos : []).forEach(function (x) {
        var i = parseInt(x && x.i, 10), k = String(x && x.kind || '');
        if (!(i >= 0 && i < n)) return;
        if (k === 'front' && !gotF) { gotF = true; ck.photos.forEach(function (p) { if (p.role === 'front') p.role = ''; }); ck.photos[i].role = 'front'; }
        else if (k === 'back' && !gotB) { gotB = true; ck.photos.forEach(function (p) { if (p.role === 'back') p.role = ''; }); ck.photos[i].role = 'back'; }
        else if (ck.photos[i].role !== 'front' && ck.photos[i].role !== 'back') ck.photos[i].role = '';
      });
      ck.flags = (Array.isArray(res.flags) ? res.flags : []).map(TL.str).filter(Boolean).slice(0, 4).map(function (s) { return s.slice(0, 200); });
      var v = ckFromVault();
      if (v) {
        if (ck.prices.raw == null && v.raw) ckSetPrice('raw', v.raw, 'Your Toploader');
        CK_G.forEach(function (g) { if (ck.prices[g] == null && v.vals[g]) ckSetPrice(g, v.vals[g].v, 'Your Toploader'); });
      }
      ck.status = '';
    } catch (e) {
      ck.status = e && e.name === 'AbortError' ? '' : 'Claude could not read the listing. Fill in the card and price below.';
    }
    ck.busy = false; redraw();
  }
  async function ckLookUp(redraw) {
    var ck = S.check;
    var tmp = Object.assign({ id: 'check' }, ck.card, ck.graded ? { grader: ck.grader, grade: ck.grade } : {});
    var key = TL.sourcesFor(tmp).filter(function (k) { return TL.SOURCES[k].kind === 'guide'; })[0];
    if (!key || !canPull()) { ck.status = 'Price look-up needs the built-in browser. Type the prices in instead.'; redraw(); return; }
    ck.busy = true; ck.status = 'Opening ' + TL.SOURCES[key].label + '…'; redraw();
    try {
      var url = TL.sourceUrl(key, tmp), text = await browserRead(url, { wait: 1200 });
      ck.status = 'Claude is reading ' + TL.SOURCES[key].label + '…'; redraw();
      var r = await readWithClaude(key, tmp, text, url, null, null);
      var pr = r && r.prices || {}, label = TL.SOURCES[key].label;
      if (r && r.found) {
        if (ck.graded) { var gk = String(ck.grade || '').replace(/[^\d.]/g, ''); ckSetPrice('slab', ckNum(gk === '10' ? pr.psa10 : pr['grade' + gk.replace('.', '_')]), label); }
        else {
          ckSetPrice('raw', ckNum(pr.ungraded), label); ckSetPrice('10', ckNum(pr.psa10), label);
          ckSetPrice('9', ckNum(pr.grade9), label); ckSetPrice('8', ckNum(pr.grade8), label); ckSetPrice('7', ckNum(pr.grade7), label);
        }
        ck.status = label + (r.product ? ': ' + r.product : '') + '. Check these match the card before you rely on them.';
      } else ck.status = label + ' did not list this card' + (r && r.candidates && r.candidates.length ? ' clearly (several close matches)' : '') + '. Type the prices in instead.';
    } catch (e) { ck.status = 'Could not look up prices: ' + (e && e.message ? e.message : 'try again') + '.'; }
    ck.busy = false; redraw();
  }
  function ckScan(redraw) {
    var ck = S.check, f = ck.photos.filter(function (p) { return p.role === 'front'; })[0], b = ck.photos.filter(function (p) { return p.role === 'back'; })[0];
    if (!f) { toast('Pick which photo is the front first.'); return; }
    // where the card has been sets the scanner's starting point: a listing marked played, or an old card, starts lower
    var cond = String(ck.listing.condition || '').toLowerCase(), yr = ckNum(ck.card.year);
    var hist = /played|\blp\b|\bmp\b|\bhp\b|damaged|poor|crease/.test(cond) ? 'handled' : yr && yr < 2008 ? 'vintage' : 'sleeved';
    openPregrade({ id: 'check' }, null, {
      title: ckTitle(), files: { front: f.file, back: b ? b.file : null }, saveLabel: 'Use this scan', history: hist,
      onResult: function (r) {
        var pg = cleanPregrade(Object.assign({}, r, { at: TL.today() }));
        if (!pg) throw new Error('The scan result could not be read.');
        ck.scan = pg;
        var tot = CK_G.reduce(function (a, g) { return a + (pg.odds[g] || 0); }, 0) || 1;
        ck.odds = {}; CK_G.forEach(function (g) { ck.odds[g] = Math.round((pg.odds[g] || 0) / tot * 100); });
        redraw();
      },
    });
  }
  function ckReset() {
    S.check.photos.forEach(function (p) { if (p.url) URL.revokeObjectURL(p.url); });
    S.check = { photos: [], card: {}, graded: false, listing: {}, prices: {}, priceSrc: {}, odds: null, scan: null, flags: [], status: '', busy: false, dealId: null };
  }
  async function ckAddFiles(files, redraw) {
    var ck = S.check, list = Array.prototype.filter.call(files || [], function (f) { return f && /^image\//.test(f.type || 'image/'); });
    if (!list.length) return;
    for (var i = 0; i < list.length && ck.photos.length < 16; i++) {
      var f = list[i], t = await ckTrim(f);
      ck.photos.push({ file: f, thumb: t, url: URL.createObjectURL(t), role: '' });
    }
    if (!ck.photos.some(function (p) { return p.role === 'front'; })) ck.photos[0].role = 'front';
    if (!ck.photos.some(function (p) { return p.role === 'back'; }) && ck.photos.length > 1) {
      var nb = ck.photos.filter(function (p) { return p.role !== 'front'; })[0]; if (nb) nb.role = 'back';
    }
    redraw();
    if (S.ai && S.aiImages) ckRead(redraw);
  }
  function ckDealFrom(m) {
    var ck = S.check;
    return {
      card: ck.card, graded: ck.graded, grader: ck.grader || '', grade: ck.grade || '', cert: ck.cert || '',
      listing: ck.listing, prices: ck.prices, priceSrc: ck.priceSrc, odds: ck.odds, scan: ck.scan, flags: ck.flags,
      tax: ckTax(), maxGrade: m && m.max != null ? Math.round(m.max) : null, even: m && m.even != null ? Math.round(m.even) : null,
      maxRaw: m && m.hold != null ? Math.round(m.hold) : null, flip: m && m.flip != null ? Math.round(m.flip) : null,
    };
  }
  async function ckSaveDeal(m) {
    var ck = S.check, prev = ck.dealId ? S.deals.filter(function (d) { return d.id === ck.dealId; })[0] : null;
    var deal = Object.assign({}, prev || {}, ckDealFrom(m), { id: ck.dealId || TL.makeId('d'), at: prev ? prev.at : nowIso(), upd: nowIso() });
    var f = ck.photos.filter(function (p) { return p.role === 'front'; })[0], b = ck.photos.filter(function (p) { return p.role === 'back'; })[0];
    if (f && f.thumb instanceof Blob) Object.assign(deal, await storePhoto(f.thumb, false));
    if (b && b.thumb instanceof Blob) Object.assign(deal, await storePhoto(b.thumb, true));
    await queue(function () { return S.store.put('deals', deal); });
    ck.dealId = deal.id;
    ck.photos.forEach(function (p) { if (p.role === 'front' || p.role === 'back') p.thumb = null; });
    toast('Saved to Watching.');
  }
  function ckLoadDeal(d) {
    ckReset();
    var ck = S.check;
    ['card', 'graded', 'grader', 'grade', 'cert', 'listing', 'prices', 'priceSrc', 'odds', 'scan', 'flags'].forEach(function (k) { if (d[k] != null) ck[k] = JSON.parse(JSON.stringify(d[k])); });
    ck.prices = ck.prices || {}; ck.priceSrc = ck.priceSrc || {}; ck.listing = ck.listing || {}; ck.card = ck.card || {}; ck.flags = ck.flags || [];
    ck.dealId = d.id;
    [[false, 'front'], [true, 'back']].forEach(function (s) {
      var src = photoSrc(d, s[0]);
      if (src) ck.photos.push({ file: null, src: src, url: src, role: s[1], saved: true });
    });
  }
  // A saved photo comes back as a File so the scanner can use it again.
  async function ckPhotoFile(p) {
    if (p.file) return p.thumb || p.file;
    try { var b = await (await fetch(p.src)).blob(); return new File([b], p.role + '.jpg', { type: b.type || 'image/jpeg' }); } catch (e) { return null; }
  }
  function ckWon(d) {
    var body = h('div');
    var price = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: d.listing && d.listing.price != null ? String(d.listing.price) : '' });
    var ship = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: d.listing && d.listing.shipping != null ? String(d.listing.shipping) : '0' });
    var tax = h('input', { class: 'input', type: 'number', min: '0', step: '0.1', inputmode: 'decimal', value: String(d.tax != null ? d.tax : ckTax()) });
    var vault = h('input', { type: 'checkbox' });
    var total = h('p', { class: 'note', style: 'margin:10px 0 0' });
    function upd() {
      var p = ckNum(price.value) || 0, s = ckNum(ship.value) || 0, t = vault.checked ? 0 : (ckNum(tax.value) || 0) / 100;
      total.textContent = 'Paid: ' + money(p * (1 + t) + s) + (vault.checked ? ' (no sales tax: sent to the PSA Vault)' : '');
    }
    [price, ship, tax].forEach(function (el) { el.addEventListener('input', upd); }); vault.addEventListener('change', upd); upd();
    add(body,
      h('p', { class: 'note', style: 'margin:0 0 12px', text: 'This adds the card to your collection with what you paid, the photos, the scan and the prices from the check, and takes it off Watching.' }),
      h('div', { class: 'ck-grid3' },
        h('label', { class: 'field' }, h('span', { text: 'Final price' }), price),
        h('label', { class: 'field' }, h('span', { text: 'Shipping' }), ship),
        h('label', { class: 'field' }, h('span', { text: 'Sales tax %' }), tax)),
      h('label', { class: 'ck-check' }, vault, ' Shipped to the PSA Vault'),
      total,
      h('div', { class: 'btn-row', style: 'margin-top:14px' },
        h('button', { type: 'button', class: 'btn primary', text: 'Add to collection', onclick: async function () {
          var p = ckNum(price.value), s = ckNum(ship.value) || 0, t = vault.checked ? 0 : (ckNum(tax.value) || 0) / 100;
          if (!(p > 0)) { toast('Enter the final price.'); return; }
          var c = Object.assign({}, d.card || {});
          if (d.graded) { c.grader = d.grader || 'PSA'; c.grade = d.grade || ''; if (d.cert) c.cert = d.cert; }
          c = TL.cleanCard(c);
          var today = TL.today(), pr = d.prices || {}, grades = {};
          CK_G.forEach(function (g) { if (!d.graded && pr[g] > 0 && g !== '7') grades[g] = { v: pr[g], src: (d.priceSrc && d.priceSrc[g]) || 'Listing check', at: today }; });
          var value = d.graded ? pr.slab : pr.raw;
          Object.assign(c, {
            id: TL.makeId('c'), at: nowIso(), upd: nowIso(), paid: Math.round((p * (1 + t) + s) * 100) / 100, paidAt: today,
            location: vault.checked ? 'PSA Vault (on its way)' : 'Shipping to you',
            notes: 'Won on ' + fmtDate(today) + ' for ' + money(p) + (s ? ' plus ' + money(s) + ' shipping' : '') + (t ? ' and ' + (t * 100).toFixed(1) + '% tax' : '') + '.' + (d.listing && d.listing.title ? ' Listing: ' + d.listing.title + '.' : ''),
          });
          if (value > 0) { c.value = value; c.valueAt = today; c.valueSrc = 'Other'; c.valueNote = 'From your listing check (' + ((d.priceSrc && d.priceSrc[d.graded ? 'slab' : 'raw']) || 'typed in') + ')'; }
          if (Object.keys(grades).length) c.grades = grades;
          if (d.scan && !d.graded) c.pregrade = d.scan;
          ['photo', 'photoBack', 'thumb', 'thumbBack'].forEach(function (k) { if (d[k]) c[k] = d[k]; });
          await saveCard(c);
          await queue(function () { return S.store.remove('deals', d.id); });
          if (S.check.dealId === d.id) ckReset();
          closeSheet(); toast('Added to your collection.');
          location.hash = 'collection';
        } }),
        h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: closeSheet })));
    openSheet('I won it', body);
  }
  function ckEnds(d) {
    var e = d.listing && d.listing.endsAt ? Date.parse(d.listing.endsAt) : NaN;
    if (isNaN(e)) return '';
    var ms = e - Date.now();
    if (ms <= 0) return 'Ended ' + fmtDate(d.listing.endsAt);
    var hrs = Math.floor(ms / 36e5), mins = Math.floor(ms % 36e5 / 6e4);
    return 'Ends in ' + (hrs >= 48 ? Math.round(hrs / 24) + ' days' : hrs ? hrs + 'h ' + mins + 'm' : mins + 'm');
  }
  function viewCheck(main) {
    var root = h('div', { class: 'ck' });
    add(main, root);
    var resultBox = h('div', { class: 'ck-result' });
    function redraw() { if (mounted === 'check') draw(); }
    function draw() {
      clear(root);
      var ck = S.check;
      add(root, h('div', { class: 'page-head' },
        h('div', null, h('div', { class: 'eyebrow', text: 'Before you bid' }), h('h1', { text: 'Check a listing' }),
          h('p', { text: 'Add the listing\'s photos or screenshots. Toploader trims the phone screen, reads the card and price, pre-grades it, and tells you the most to bid to grade it or to keep it raw.' })),
        ck.photos.length ? h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn', onclick: function () { ckReset(); draw(); } }, icon('x'), 'Start over')) : null));
      // watching
      var deals = S.deals.slice().sort(function (a, b) { return String(a.listing && a.listing.endsAt || 'z').localeCompare(String(b.listing && b.listing.endsAt || 'z')); });
      if (deals.length) {
        add(root, h('section', { class: 'section ck-watch' }, h('div', { class: 'section-head' }, h('h3', { text: 'Watching' }), h('span', { class: 'note', text: deals.length + (deals.length === 1 ? ' listing' : ' listings') })),
          h('ul', { class: 'ck-deals' }, deals.map(function (d) {
            var src = photoSrc(d, false), bid = d.graded ? d.flip || d.maxRaw : d.maxGrade, now = d.listing && d.listing.price;
            return h('li', { class: 'ck-deal' + (ck.dealId === d.id ? ' on' : '') },
              src ? h('img', { src: src, alt: '', loading: 'lazy' }) : h('span', { class: 'ck-ph' }),
              h('div', { class: 'ck-deal-t' },
                h('b', { text: TL.cardTitle(d.card || {}) || 'Listing' }),
                h('span', { class: 'note', text: [d.graded ? (d.grader || '') + ' ' + (d.grade || '') : d.scan ? 'Scan ' + d.scan.lo + '–' + d.scan.hi : '', now != null ? 'Now ' + money(now) : '', bid != null ? 'Bid up to ' + money(bid, { whole: true }) : '', ckEnds(d)].filter(Boolean).join(' · ') })),
              h('div', { class: 'btn-row' },
                h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: function () { ckLoadDeal(d); draw(); window.scrollTo(0, 0); } }),
                h('button', { type: 'button', class: 'btn sm primary', text: 'I won it', onclick: function () { ckWon(d); } }),
                h('button', { type: 'button', class: 'btn sm ghost', 'aria-label': 'Remove from Watching', title: 'Remove', onclick: function () {
                  queue(function () { return S.store.remove('deals', d.id); }).then(function () { if (S.check.dealId === d.id) S.check.dealId = null; toast('Removed from Watching.'); });
                } }, icon('trash'))));
          }))));
      }
      // step 1: photos
      var inp = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
      inp.addEventListener('change', function () { var fs = Array.prototype.slice.call(inp.files || []); inp.value = ''; ckAddFiles(fs, redraw); });
      var drop = h('label', { class: 'ck-drop' }, inp, icon('image'), h('b', { text: ck.photos.length ? 'Add more photos' : 'Add the listing\'s photos or screenshots' }),
        h('span', { class: 'note', text: 'Front, back and corner shots work best. You can also paste a screenshot.' }));
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); ckAddFiles(e.dataTransfer && e.dataTransfer.files, redraw); });
      var thumbs = ck.photos.length ? h('ul', { class: 'ck-thumbs' }, ck.photos.map(function (p, i) {
        var sel = h('select', { class: 'input', 'aria-label': 'Photo ' + (i + 1) + ' is' },
          [['front', 'Front'], ['back', 'Back'], ['', 'Other']].map(function (o) { return h('option', { value: o[0], text: o[1], selected: p.role === o[0] }); }));
        sel.addEventListener('change', function () {
          var v = sel.value;
          if (v) ck.photos.forEach(function (q) { if (q !== p && q.role === v) q.role = ''; });
          p.role = v; draw();
        });
        return h('li', { class: p.role ? 'role-' + p.role : '' }, h('img', { src: p.url, alt: 'Photo ' + (i + 1) }), sel);
      })) : null;
      add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: '1. Photos' })), drop, thumbs));
      if (!ck.photos.length) { if (!deals.length) add(root, h('p', { class: 'note', style: 'margin-top:14px', text: 'Nothing on Watching yet. Listings you save here show what to bid and when they end.' })); return; }
      if (ck.status) add(root, ck.busy ? h('div', { class: 'thinking', style: 'margin:16px 0' }, h('span', { text: ck.status }), h('div', { class: 'bar-anim' })) : h('p', { class: 'note ck-status', text: ck.status }));
      // step 2: card and listing
      function txt(obj, k, label, o) {
        o = o || {};
        var el = h('input', { class: 'input', type: o.type || 'text', value: obj[k] != null ? String(obj[k]) : '', placeholder: o.ph || '', inputmode: o.type === 'number' ? 'decimal' : null, step: o.type === 'number' ? 'any' : null });
        el.addEventListener('input', function () { obj[k] = o.type === 'number' ? ckNum(el.value) : el.value; if (o.onchange) o.onchange(); else calc(); });
        return h('label', { class: 'field' + (o.wide ? ' wide' : '') }, h('span', { text: label }), el);
      }
      var L = ck.listing;
      var gradedBox = h('label', { class: 'ck-check' }, h('input', { type: 'checkbox', checked: !!ck.graded, onchange: function (e) { ck.graded = e.target.checked; if (ck.graded && !ck.grader) ck.grader = 'PSA'; draw(); } }), ' Already graded (in a slab)');
      add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: '2. Card and listing' }),
        S.ai && S.aiImages && !ck.busy ? h('button', { type: 'button', class: 'btn sm', text: 'Read again', onclick: function () { ckRead(redraw); } }) : null),
        h('div', { class: 'ck-grid' },
          txt(ck.card, 'name', 'Card', { ph: 'Charizard', wide: true, onchange: function () {} }),
          txt(ck.card, 'set', 'Set', { ph: 'Base Set 2', onchange: function () {} }),
          txt(ck.card, 'number', 'Number', { ph: '4/130', onchange: function () {} }),
          txt(ck.card, 'year', 'Year', { ph: '2000', onchange: function () {} }),
          txt(ck.card, 'variant', 'Variant', { ph: 'Holo, Silver Prizm…', onchange: function () {} })),
        h('div', { class: 'ck-row' }, gradedBox, ck.graded ? h('div', { class: 'ck-grid3' }, txt(ck, 'grader', 'Grader', { onchange: function () {} }), txt(ck, 'grade', 'Grade', { onchange: function () { calc(); } }), txt(ck, 'cert', 'Cert', { onchange: function () {} })) : null),
        h('div', { class: 'ck-grid' },
          txt(L, 'price', L.type === 'auction' ? 'Current bid' : 'Price', { type: 'number' }),
          txt(L, 'shipping', 'Shipping', { type: 'number' }),
          txt(L, 'timeLeft', 'Time left', { ph: '3h 48m', onchange: function () { var l = ckParseLeft(L.timeLeft); L.endsAt = l ? new Date(Date.now() + l).toISOString() : null; } })),
        ck.flags && ck.flags.length ? h('ul', { class: 'ck-flags' }, ck.flags.map(function (f) { return h('li', { text: f }); })) : null,
        L.ag || L.vault || L.condition || L.seller ? h('p', { class: 'note', style: 'margin:8px 0 0', text: [L.condition ? 'Listed as ' + L.condition : '', L.ag ? 'eBay Authenticity Guarantee' : '', L.vault ? 'PSA Vault eligible (no sales tax if you vault it)' : '', L.seller ? 'Seller ' + L.seller + (L.feedback != null ? ' (' + L.feedback + ')' : '') : ''].filter(Boolean).join(' · ') }) : null));
      // step 3: scan
      if (!ck.graded) {
        var sc = ck.scan;
        add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: '3. Pre-grade' }),
          h('button', { type: 'button', class: 'btn sm' + (sc ? '' : ' primary'), onclick: async function () {
            for (var i = 0; i < ck.photos.length; i++) if (!ck.photos[i].file && ck.photos[i].saved) { var f = await ckPhotoFile(ck.photos[i]); if (f) { ck.photos[i].file = f; ck.photos[i].thumb = null; } }
            ckScan(redraw);
          } }, icon('camera'), sc ? 'Scan again' : 'Pre-grade the photos')),
          sc ? h('div', { class: 'pg-trio' },
            h('div', null, h('small', { text: 'Low' }), h('b', { text: String(sc.lo) })),
            h('div', { class: 'mid' }, h('small', { text: 'Mid' }), h('b', { text: String(sc.mid) })),
            h('div', null, h('small', { text: 'High' }), h('b', { text: String(sc.hi) }))) : h('p', { class: 'note', style: 'margin:0', text: 'The scanner measures centering and checks corners and edges from the front and back photos. If it outlines the sleeve or toploader instead of the card, use Adjust card edges in the scanner.' }),
          sc ? h('p', { class: 'note', style: 'margin:8px 0 0', text: 'Confidence ' + Math.round((sc.conf || 0) * 100) + '%' + (sc.front ? ' · front centering ' + sc.front.lr + ' left/right, ' + sc.front.tb + ' top/bottom' : '') + '. You can change the chances below.' }) : null));
      }
      // step 4: prices and chances
      var pr = ck.prices;
      function priceIn(k, label) {
        var el = h('input', { class: 'input grade-in', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: pr[k] != null ? String(pr[k]) : '', 'aria-label': label });
        el.addEventListener('input', function () { pr[k] = ckNum(el.value); ck.priceSrc[k] = 'You'; calc(); });
        return el;
      }
      var lookBtn = canPull() ? h('button', { type: 'button', class: 'btn sm', disabled: ck.busy || !ck.card.name, onclick: function () { ckLookUp(redraw); } }, icon('search'), 'Look up prices') : null;
      var prSec = h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: ck.graded ? '3. Price' : '4. Prices and chances' }), lookBtn));
      if (ck.graded) {
        add(prSec, h('table', { class: 'grade-table' }, h('tbody', null,
          h('tr', null, h('td', { text: (ck.grader || 'Graded') + ' ' + (ck.grade || '') + ' value' }), h('td', null, priceIn('slab', 'Graded value')), h('td', { class: 'note', text: ck.priceSrc.slab || '' })))));
      } else {
        var odds = ck.odds || {};
        var oddIn = function (g) {
          var el = h('input', { class: 'input grade-in', type: 'number', min: '0', max: '100', step: '1', inputmode: 'numeric', value: odds[g] != null ? String(odds[g]) : '', 'aria-label': 'Chance of ' + CK_LABEL[g] });
          el.addEventListener('input', function () { ck.odds = ck.odds || {}; ck.odds[g] = ckNum(el.value); calc(); });
          return el;
        };
        add(prSec, h('table', { class: 'grade-table' },
          h('thead', null, h('tr', null, h('th', { text: 'Grade' }), h('th', { text: 'Chance %' }), h('th', { text: 'Value' }), h('th', { text: 'Source' }))),
          h('tbody', null,
            CK_G.map(function (g) { return h('tr', null, h('td', { text: CK_LABEL[g] }), h('td', null, oddIn(g)), h('td', null, priceIn(g, CK_LABEL[g] + ' value')), h('td', { class: 'note', text: ck.priceSrc[g] || (g === '8' ? 'blank = raw value' : g === '7' ? 'blank = 75% of raw' : '') })); }),
            h('tr', { class: 'raw-row' }, h('td', { text: 'Raw (near mint)' }), h('td'), h('td', null, priceIn('raw', 'Raw value')), h('td', { class: 'note', text: ck.priceSrc.raw || '' })))));
        if (!ck.odds) add(prSec, h('p', { class: 'note', style: 'margin:8px 0 0', text: 'Run the pre-grade to fill in the chances, or type your own.' }));
      }
      add(root, prSec);
      // step 5: costs and the answer
      function setIn(key, def, label, step) {
        var el = h('input', { class: 'input', type: 'number', min: '0', step: step || 'any', inputmode: 'decimal', value: String(lsGet(key, def)) });
        el.addEventListener('input', function () { lsSet(key, ckNum(el.value) || 0); calc(); });
        return h('label', { class: 'field' }, h('span', { text: label }), el);
      }
      var feeIn = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'auto', value: ck.feeOverride != null ? String(ck.feeOverride) : '' });
      feeIn.addEventListener('input', function () { ck.feeOverride = ckNum(feeIn.value); calc(); });
      add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: ck.graded ? '4. Your costs' : '5. Your costs' })),
        h('div', { class: 'ck-grid' },
          setIn('ckTax', 0, 'Sales tax %', '0.1'),
          ck.graded ? null : h('label', { class: 'field' }, h('span', { text: 'PSA fee (blank = by value)' }), feeIn),
          ck.graded ? null : setIn('shipFee', 10, 'Shipping to PSA and back'),
          setIn('ckCushion', 10, 'Profit cushion %', '1')),
        resultBox));
      calc();
      add(root, h('div', { class: 'btn-row', style: 'margin-top:18px' },
        h('button', { type: 'button', class: 'btn primary', onclick: function () { ckSaveDeal(ckMathNow()).catch(function (e) { console.error('save deal', e); toast('Could not save. Try again.'); }); } }, icon('star'), ck.dealId ? 'Update on Watching' : 'Save to Watching'),
        h('button', { type: 'button', class: 'btn', onclick: function () { ckReset(); draw(); window.scrollTo(0, 0); } }, 'Check another')));
    }
    function ckMathNow() {
      var ck = S.check;
      return ckMath({ graded: ck.graded, slabValue: ck.prices.slab, raw: ck.prices.raw, vals: ck.prices, odds: ck.odds, tax: ckTax(), ship: ck.listing.shipping, gradeShip: lsGet('shipFee', 10), cushion: ckCushion(), gradeFee: ck.feeOverride });
    }
    function calc() {
      var ck = S.check, m = ckMathNow(), now = ckNum(ck.listing.price), out = [];
      clear(resultBox);
      var big = function (label, v, sub, cls) {
        return h('div', { class: 'ck-big' + (cls ? ' ' + cls : '') }, h('span', { text: label }), h('b', { text: v != null ? money(Math.floor(v), { whole: true }) : '—' }), sub ? h('small', { text: sub }) : null);
      };
      if (ck.graded) {
        if (m.hold == null) { add(resultBox, h('p', { class: 'note', text: 'Enter what this grade sells for to see your maximum.' })); return; }
        add(resultBox, h('div', { class: 'ck-bigs' },
          big('To keep it', m.hold, 'what it sells for, after tax and shipping'),
          big('To flip it', m.flip, 'after eBay\'s fee, with your ' + Math.round(m.cushion * 100) + '% cushion (break-even ' + money(Math.floor(m.flipEven), { whole: true }) + ')')));
        if (now != null) out.push(ckVs(now, m.hold, m));
      } else {
        if (!m.rows) {
          add(resultBox, h('div', { class: 'ck-bigs' }, big('To keep it raw', m.hold, m.hold != null ? 'what raw copies sell for, after tax and shipping' : 'enter the raw value')),
            h('p', { class: 'note', text: m.need === 'odds' ? 'Add the chances of each grade (run the pre-grade) to see what to bid to grade it.' : 'Add a value for every grade with a chance above zero.' }));
          return;
        }
        add(resultBox, h('div', { class: 'ck-bigs' },
          big('Bid up to', m.max, 'to grade it, with your ' + Math.round(m.cushion * 100) + '% cushion', 'main'),
          big('Break-even', m.even, 'to grade it, before any cushion'),
          big('To keep it raw', m.hold, m.hold != null ? 'what raw copies sell for' : 'enter the raw value')));
        var c = now != null ? m.cost(now) : null;
        add(resultBox, h('table', { class: 'grade-table', style: 'margin-top:12px' },
          h('thead', null, h('tr', null, h('th', { text: 'If it gets' }), h('th', { text: 'Chance' }), h('th', { text: 'Sells for' }), h('th', { text: 'You keep' }), c != null ? h('th', { text: 'At ' + money(now) }) : null)),
          h('tbody', null, m.rows.map(function (r) {
            return h('tr', null, h('td', { text: CK_LABEL[r.g] }), h('td', { text: Math.round(r.p * 100) + '%' }), h('td', { text: money(r.v) }), h('td', { text: money(r.net) }),
              c != null ? h('td', { class: r.net - c >= 0 ? 'gain' : 'loss', text: money(r.net - c, { sign: true }) }) : null);
          }))));
        add(resultBox, h('p', { class: 'note', style: 'margin:8px 0 0', text: '"You keep" is after eBay\'s fee, PSA\'s fee (' + (ck.feeOverride != null ? 'yours' : 'about ' + money(m.fee) + ' at this value, more if it comes back worth more; check your tier') + ') and ' + money(ckNum(lsGet('shipFee', 10)) || 0) + ' shipping to PSA' + (m.filled.length ? '. ' + m.filled.map(function (g) { return CK_LABEL[g]; }).join(' and ') + ' filled in from the raw value' : '') + '.' }));
        if (now != null) out.push(ckVs(now, m.max, m, m.lossAt ? m.lossAt(now) : null));
      }
      out.forEach(function (x) { add(resultBox, x); });
    }
    function ckVs(now, max, m, loss) {
      var ck = S.check, c = m.cost(now), diff = max != null ? max - now : null;
      var t = (ck.listing.type === 'auction' ? 'The current bid is ' : 'The price is ') + money(now) + (m.ship ? ' plus ' + money(m.ship) + ' shipping' : '') + ', ' + money(c) + ' with tax. ';
      t += diff == null ? '' : diff >= 0 ? 'That\'s ' + money(Math.floor(diff), { whole: true }) + ' under your maximum.' : 'That\'s already ' + money(Math.ceil(-diff), { whole: true }) + ' over your maximum.';
      if (loss != null) t += ' At this price there\'s about a ' + Math.round(loss * 100) + '% chance grading loses money.';
      return h('p', { class: 'ck-verdict ' + (diff == null ? '' : diff >= 0 ? 'gain' : 'loss'), text: t });
    }
    draw();
    return function () { draw(); };
  }
  document.addEventListener('paste', function (e) {
    if (mounted !== 'check') return;
    var items = e.clipboardData && e.clipboardData.files;
    if (items && items.length) { e.preventDefault(); ckAddFiles(items, function () { if (mounted === 'check') mount(); }); }
  });

