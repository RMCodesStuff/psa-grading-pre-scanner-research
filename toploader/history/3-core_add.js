  // ---------- PSA fees ----------
  // PSA's published levels as of PSA_FEES_AT: price per card, the most a card may be worth at that level, and the slow
  // end of its turnaround in business days (left out where the sources disagree). PSA bills the level that fits what the
  // card is worth once graded, so a card that comes back worth more than its level allows is charged the higher one.
  var PSA_FEES_AT = '2026-12-21';
  var PSA_FEES = [
    { k: 'bulk', name: 'Bulk', fee: 31.99, max: 500, days: 110, min: 15, cap: 50 },
    { k: 'value', name: 'Value', fee: 39.99, max: 500, days: 100 },
    { k: 'standard', name: 'Standard', fee: 59.99, max: 1000 },
    { k: 'priority', name: 'Priority', fee: 79.99, max: 1500, days: 60 },
    { k: 'express', name: 'Express', fee: 199, max: 2500, days: 30 },
    { k: 'superx', name: 'Super Express', fee: 349, max: 5000 },
    { k: 'premier', name: 'Premier', fee: 599, max: 10000, days: 10 },
    { k: 'premium1', name: 'Premium 1', fee: 999, max: null },
  ];
  // The table with the owner's own numbers over it. saved: { bulk: { fee, max }, ... }
  function feeTable(saved) {
    saved = saved && typeof saved === 'object' ? saved : {};
    return PSA_FEES.map(function (x) {
      var s = saved[x.k] || {}, fee = num(s.fee), max = num(s.max);
      return Object.assign({}, x, fee != null && fee >= 0 ? { fee: fee } : {}, max != null && max > 0 && x.max != null ? { max: max } : {});
    });
  }
  // The cheapest level that takes a card worth v. Bulk counts only for a card going in with a bulk order.
  function psaLevel(v, table, bulk) {
    var list = (table || PSA_FEES).filter(function (x) { return x.k !== 'bulk' || bulk; });
    v = num(v) || 0;
    return list.filter(function (x) { return x.max == null || v <= x.max; }).sort(function (a, b) { return a.fee - b.fee; })[0] || list[list.length - 1];
  }
  // Puts PSA's fee on each row ({ g, p, v }): the level for the card's expected graded value, or a higher one when that
  // grade is worth more than the level allows. A typed fee replaces the table. Returns the level the card goes in at.
  function addFees(rows, table, bulk, typed) {
    typed = num(typed);
    var sum = rows.reduce(function (a, x) { return a + p0(num(x.p)); }, 0);
    var ev = sum ? rows.reduce(function (a, x) { return a + p0(num(x.p)) / sum * (num(x.v) || 0); }, 0) : 0;
    var lvl = psaLevel(ev, table, bulk);
    rows.forEach(function (x) {
      var own = psaLevel(num(x.v), table, bulk);
      var up = own.fee > lvl.fee;
      x.f = typed != null ? typed : up ? own.fee : lvl.fee;
      x.lvl = up ? own.name : lvl.name;
    });
    return lvl;
  }
  // How the grades that are not a 10 usually split, for a card nobody has scanned yet. Older cards come back lower.
  function guessOdds(c) {
    var old = parseInt(c && c.year, 10) < 2010;
    return old ? { '10': 0, '9': 0.3, '8': 0.35, '7': 0.35 } : { '10': 0, '9': 0.65, '8': 0.25, '7': 0.1 };
  }
  // The whole grading decision for a raw card from what is saved on it: null without a raw value and PSA 9 and 10 prices.
  // o: { now, table, bulk, ship (per card) }. A card without a scan has no chances, so only the break-even chance counts.
  function gradePlan(c, o) {
    o = o || {};
    var inp = gradeInputs(c, o.now || new Date().toISOString());
    if (!inp.raw || !inp.vals['10'] || !inp.vals['9']) return null;
    var pg = c.pregrade && c.pregrade.odds ? c.pregrade : null, odds = pg ? pg.odds : guessOdds(c);
    var raw = inp.raw.v, ship = num(o.ship) || 0, filled = [];
    var rows = GRADE_ROWS.map(function (x) {
      var g = x[0], k = inp.vals[g];
      if (!k) filled.push(g);
      return { g: g, p: num(odds[g]) || 0, v: k ? k.v : g === '8' ? raw : round2(raw * 0.75) };
    });
    var lvl = addFees(rows, o.table, o.bulk), m = gradeMath(rows, raw, ship);
    var ten = rows[0], out = { m: m, raw: inp.raw, ten: inp.vals['10'], nine: inp.vals['9'], filled: filled, level: lvl, ship: ship, scanned: !!pg,
      up: ten.f > lvl.fee ? { name: ten.lvl, fee: ten.f } : null, odd: ten.v > 100 * rows[1].v };
    // the same decision when the card is sold either way, with eBay's fee on both sides
    out.sold = round2(m.rows.reduce(function (a, x) { return a + x.p * (x.v - saleFee('eBay', x.v)); }, 0) - m.fees - (raw - saleFee('eBay', raw)));
    return out;
  }

  // ---------- cards sent for grading ----------
  // c.grading = { stage: 'stack' | 'out' | 'back', co, level, sentAt, backBy, backAt, sub, cost, inPaid, from }
  function cleanGrading(o) {
    if (!o || typeof o !== 'object' || ['stack', 'out', 'back'].indexOf(o.stage) < 0) return null;
    var g = { stage: o.stage };
    ['co', 'level', 'sub', 'from'].forEach(function (k) { var v = str(o[k]); if (v) g[k] = v.slice(0, 60); });
    ['at', 'sentAt', 'backBy', 'backAt'].forEach(function (k) { var d = str(o[k]).slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(d)) g[k] = d; });
    var cost = num(o.cost); if (cost != null && cost >= 0) g.cost = round2(cost);
    if (o.inPaid === true) g.inPaid = true;
    return g;
  }
  // 'stack', 'out', 'back' or ''. A card whose location says it is out for grading counts even without the details,
  // and one that already has a grade is no longer waiting for it.
  function gradingStage(c) {
    var g = c && c.grading, done = !!(c && c.grader);
    if (!c) return '';
    if (g && g.stage === 'back') return 'back';
    if (done || c.sealed) return '';
    if (g && g.stage === 'out') return 'out';
    if (/out for (grading|authentication)/i.test(str(c.location))) return 'out';
    return g && g.stage === 'stack' && c.category !== 'memorabilia' ? 'stack' : '';
  }
  function addDays(day, n) { return new Date(Date.parse(day + 'T12:00:00Z') + n * 86400e3).toISOString().slice(0, 10); }
  function addBizDays(day, n) {
    var d = day, left = n;
    while (left > 0) { d = addDays(d, 1); var w = new Date(d + 'T12:00:00Z').getUTCDay(); if (w && w !== 6) left--; }
    return d;
  }
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400e3); }

  // ---------- sell plan ----------
  // c.sell = { list, accept, floor, at }: the asking price, the offer to take, and the offer to turn down.
  function cleanSell(o) {
    if (!o || typeof o !== 'object') return null;
    var s = {};
    ['list', 'accept', 'floor'].forEach(function (k) { var v = num(o[k]); if (v != null && v > 0) s[k] = round2(v); });
    if (!Object.keys(s).length) return null;
    var d = str(o.at).slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(d)) s.at = d;
    return s;
  }
  // Has the market reached the plan? The card's value counts, and so does any single sale since the plan was made.
  function sellSignal(c) {
    var s = cleanSell(c && c.sell), v = num(c && c.value);
    if (!s) return null;
    var goal = s.accept != null ? s.accept : s.list;
    if (goal != null && v != null && v >= goal) return { kind: 'hit', goal: goal, v: v, by: 'value' };
    if (goal != null) {
      var hit = cleanMarket(c.market).filter(function (p) { return p.k !== 'avg' && p.v >= goal && (!s.at || p.d > s.at); }).pop();
      if (hit) return { kind: 'hit', goal: goal, v: hit.v, by: 'sale', d: hit.d };
    }
    return s.floor != null && v != null && v < s.floor ? { kind: 'low', goal: s.floor, v: v, by: 'value' } : null;
  }

  // ---------- needs attention ----------
  // Cards entered more than once: the same card, variant, grade and serial. Copies bought at different prices, and
  // slabs with different certs, are separate cards, and so is a copy picked out for grading. skip holds the ids (joined) the owner already said are separate.
  function duplicates(cards, skip) {
    var by = {};
    (cards || []).forEach(function (c) {
      if (c.example || !c.name || c.grading || gradingStage(c)) return;
      var k = [c.category, c.name, c.year, c.set || c.brand, str(c.number).split('/')[0].replace(/^#?0*/, ''), c.variant, c.grader, c.grade, c.serial, c.sealed ? 's' : ''].map(norm).join('|');
      (by[k] = by[k] || []).push(c);
    });
    return Object.keys(by).map(function (k) {
      var marks = {}, list = by[k];
      list.forEach(function (c) { marks[str(c.cert) ? 'c' + c.cert : num(c.paid) != null ? 'p' + num(c.paid) : ''] = 1; });
      // every copy has its own cert or price paid: nothing to check
      return Object.keys(marks).length === list.length && !marks[''] ? [] : list;
    }).filter(function (l) { return l.length > 1 && !(skip && skip[dupKey(l)]); });
  }
  function dupKey(list) { return list.map(function (c) { return c.id; }).sort().join('+'); }
  function isStale(c, today, days, min) {
    var v = num(c.value) || 0, d = str(c.valueAt).slice(0, 10);
    return !c.example && v >= (min == null ? 5 : min) && (!d || d < addDays(today, -(days || 14)));
  }
  function needsCert(c) { return !!(c.grader && c.category !== 'memorabilia' && !str(c.cert)); }

