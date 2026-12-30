  // ---------- grading ----------
  // The way a raw card becomes a slab: picked for the bulk stack, sent, and back with a grade. The state lives on the
  // card (c.grading), so a card added or edited anywhere shows up here. PSA's fees come from one table (TL.PSA_FEES,
  // with the owner's changes in the shared settings), used here, on the card page and when checking a listing.
  var GR_CO = [['PSA', 'PSA'], ['BGS', 'Beckett'], ['CGC', 'CGC'], ['SGC', 'SGC'], ['TAG', 'TAG']];
  function coName(k) { var x = GR_CO.filter(function (o) { return o[0] === k; })[0]; return x ? x[1] : k || ''; }
  function feePrefs() {
    var f = S.meta && S.meta.fees || {}, ship = TL.num(f.ship), batch = TL.num(f.batch);
    return { t: f.t || {}, ship: ship != null ? ship : TL.num(lsGet('shipFee', 10)) || 0, batch: batch != null ? batch : 40 };
  }
  function saveFeePrefs(patch) {
    return saveMeta({ fees: Object.assign({}, S.meta && S.meta.fees, patch) }).catch(function (e) { if (e && e.code) storeFail(e); else toast(e.message); });
  }
  function feeTable() { return TL.feeTable(feePrefs().t); }
  function bulkMin() { return TL.PSA_FEES[0].min; }
  // Cards at a stage, worked out once per change to the collection.
  var stageMemo = { of: null, by: {} };
  function inStage(s) {
    if (stageMemo.of !== S.cards) {
      stageMemo = { of: S.cards, by: {} };
      S.cards.forEach(function (c) { var k = TL.gradingStage(c); if (k) (stageMemo.by[k] = stageMemo.by[k] || []).push(c); });
    }
    return (stageMemo.by[s] || []).slice();
  }
  // Shipping for one card: its share of the batch (a full one at least), or both ways on its own.
  function shipEach(bulk) { var p = feePrefs(); return bulk ? p.batch / Math.max(bulkMin(), inStage('stack').length) : p.ship; }
  function cardPlan(c, bulk) {
    bulk = bulk || TL.gradingStage(c) === 'stack';
    return TL.gradePlan(c, { now: nowIso(), table: feeTable(), bulk: bulk, ship: shipEach(bulk) });
  }
  function feeWords(pm) { return ' (PSA ' + pm.level.name + (pm.up ? ', or ' + pm.up.name + ' at ' + money(pm.up.fee) + ' if it gets a 10' : '') + ')'; }
  function lacksPhoto(c) { return (TL.num(c.value) || 0) >= 20 && !photoSrc(c); }

  function statusPills(c) {
    var out = [], st = TL.gradingStage(c), sig = c.example ? null : TL.sellSignal(c);
    if (st === 'stack') out.push(h('span', { class: 'pill stage', text: 'Bulk stack' }));
    if (st === 'out') out.push(h('span', { class: 'pill stage', text: c.grading && c.grading.co ? 'At ' + coName(c.grading.co) : 'Out for grading' }));
    if (sig) out.push(h('span', { class: 'pill ' + (sig.kind === 'hit' ? 'hit' : 'low'), text: sig.kind === 'hit' ? 'Sell target' : 'Under floor' }));
    return out;
  }
  function statusWords(c) { return statusPills(c).map(function (p) { return p.textContent; }).join(' · '); }

  async function stackAdd(c) {
    c = findCard(c.id) || c;
    var g = { stage: 'stack', at: TL.today() }, q = TL.qtyOf(c);
    if (q < 2) { await saveCard(Object.assign({}, c, { grading: g, upd: nowIso() })); toast('Added to your bulk stack.'); return; }
    // one copy goes to the stack as its own entry; the rest stay where they are
    var one = Object.assign(plain(c), { id: TL.makeId('c'), grading: g, upd: nowIso() }), rest = Object.assign({}, c, { qty: q - 1, upd: nowIso() });
    delete one.qty;
    if (rest.qty === 1) delete rest.qty;
    try {
      await queue(function () { return S.store.put('cards', one); });
      try { await queue(function () { return S.store.put('cards', rest); }); }
      catch (e) { await queue(function () { return S.store.remove('cards', one.id); }); throw e; }
      toast('One copy added to your bulk stack. ' + (q - 1) + ' left in this entry.');
    } catch (e) { storeFail(e); }
  }
  function stackRemove(c) {
    var n = Object.assign({}, findCard(c.id) || c, { upd: nowIso() });
    delete n.grading;
    return saveCard(n).then(function () { toast('Taken out of the stack.', { label: 'Undo', run: function () { stackAdd(n); } }); });
  }
  function gradingButton(c, redraw) {
    if (c.example) return null;
    var st = TL.gradingStage(c), btn = function (label, fn) { return h('button', { type: 'button', class: 'btn', onclick: fn }, icon('slab'), label); };
    if (st === 'out') return btn('It\'s back', function () { grBackSheet(c); });
    if (st === 'stack') return btn('Take out of the stack', function () { stackRemove(c).then(redraw); });
    return !st && !c.grader && !c.sealed && c.category !== 'memorabilia' ? btn('Add to bulk stack', function () { stackAdd(c).then(redraw); }) : null;
  }

  // ---- the page ----
  function grRow(c, o) {
    return h('li', { class: 'gr-row' },
      h('button', { type: 'button', class: 'gr-th', 'aria-label': 'Open ' + TL.cardTitle(c), onclick: function () { openCard(c.id); } }, faceImg(c)),
      h('div', { class: 'gr-t' }, h('button', { type: 'button', class: 'gr-nm', text: c.name + (c.number ? ' #' + String(c.number).replace(/^#/, '') : ''), onclick: function () { openCard(c.id); } }),
        (o.lines || []).filter(Boolean).map(function (t) { return typeof t === 'string' ? h('span', { text: t }) : t; })),
      o.right ? h('div', { class: 'gr-v' }, h('strong', { class: o.right.cls || null, text: o.right.v }), h('span', { text: o.right.t })) : null,
      h('div', { class: 'gr-act' }, o.acts));
  }
  function grScanBtn(c) {
    return h('button', { type: 'button', class: 'btn sm', onclick: function () { openPregrade(c, null); } }, icon('camera'), c.pregrade && c.pregrade.odds ? 'Scan again' : 'Scan');
  }
  function planPrices(p) { return 'Raw ' + money(p.raw.v) + ' · PSA 9 ' + money(p.nine.v) + ' · PSA 10 ' + money(p.ten.v); }
  function planRight(p) {
    if (p.odd) return { v: '—', t: 'price looks off' };
    if (p.scanned) return { v: money(p.m.net, { sign: true, whole: Math.abs(p.m.net) >= 100 }), t: 'expected from grading', cls: p.m.net >= 0 ? 'gain' : 'loss' };
    var n = p.m.need10;
    return n == null ? null : n <= 0 ? { v: 'No 10 needed', t: 'pays at the usual mix of lower grades' } : n >= 1 ? { v: 'Never', t: 'even a 10 loses money', cls: 'loss' } : { v: Math.max(1, Math.round(n * 100)) + '%', t: 'chance of a 10 to break even' };
  }
  function planWarn(p) {
    if (p.odd) return h('span', { class: 'warn-text', text: 'Check the PSA 10 price: it is more than 100 times the PSA 9.' });
    if (p.level.k !== 'bulk') return h('span', { class: 'warn-text', text: 'Worth more than Bulk takes. It goes in as ' + p.level.name + ', ' + money(p.level.fee) + '.' });
    return p.up ? h('span', { text: 'A 10 is billed as ' + p.up.name + ', ' + money(p.up.fee) + '.' }) : null;
  }
  function scanLine(c) { var pg = c.pregrade; return pg && pg.odds ? 'Scan: ' + (pg.lo === pg.hi ? pg.mid : pg.lo + ' to ' + pg.hi + ', most likely ' + pg.mid) + ' · ' + Math.round((pg.odds['10'] || 0) * 100) + '% chance of a 10' : ''; }

  // Raw cards worth a look, best first: scanned cards that gain on average, then the ones a 10 pays for most easily.
  function grCandidates() {
    var odd = 0, list = [];
    S.cards.forEach(function (c) {
      if (c.example || c.grader || c.sealed || c.category === 'memorabilia' || TL.gradingStage(c)) return;
      var p = cardPlan(c, true);
      if (!p) return;
      if (p.odd) { odd++; return; }
      var ten = p.m.rows[0], win = ten.v - ten.f - p.ship - p.raw.v;
      if (p.scanned ? p.m.net > 0 : p.m.need10 != null && p.m.need10 <= 0.5 && win >= 25) list.push({ c: c, p: p, win: win });
    });
    list.sort(function (a, b) { return a.p.scanned !== b.p.scanned ? (a.p.scanned ? -1 : 1) : a.p.scanned ? b.p.m.net - a.p.m.net : a.p.m.need10 - b.p.m.need10 || b.win - a.win; });
    return { list: list, odd: odd };
  }

  function viewGrading(main) {
    var root = h('div', { class: 'gr' }), showAll = false;
    add(main, root);
    function draw() {
      clear(root);
      var stack = inStage('stack'), out = inStage('out'), back = inStage('back'), T = feeTable(), min = bulkMin();
      add(root, h('div', { class: 'page-head' }, h('div', null, h('div', { class: 'eyebrow', text: 'Raw to slab' }), h('h1', { text: 'Grading' }),
        h('p', { text: 'Build a bulk order, track what you have sent, and record the grades when cards come back.' }))));

      // the stack
      var plans = stack.map(function (c) { return { c: c, p: cardPlan(c, true) }; });
      var sec = h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: 'Bulk stack' }), h('span', { class: 'note', text: stack.length + ' of ' + min + ' cards for a bulk order' })),
        h('div', { class: 'gr-bar', role: 'img', 'aria-label': stack.length + ' of ' + min + ' cards' }, h('span', { style: 'width:' + Math.min(100, stack.length / min * 100) + '%' })),
        h('p', { class: 'note', style: 'margin:8px 0 12px', text: 'PSA Bulk: ' + money(T[0].fee) + ' a card for Collectors Club members, ' + min + ' cards or more, up to ' + TL.PSA_FEES[0].cap + ' a month, each worth ' + money(T[0].max, { whole: true }) + ' or less.' }));
      if (stack.length) {
        add(sec, h('ul', { class: 'gr-list' }, plans.map(function (x) {
          return grRow(x.c, {
            lines: [x.p ? planPrices(x.p) : 'Save a raw, PSA 9 and PSA 10 price to see whether it pays.', [x.c.variant, scanLine(x.c) || 'Not scanned yet'].filter(Boolean).join(' · '), x.p ? planWarn(x.p) : null],
            right: x.p ? planRight(x.p) : { v: '—', t: 'no prices' },
            acts: [grScanBtn(x.c), h('button', { type: 'button', class: 'btn sm ghost', 'aria-label': 'Take ' + x.c.name + ' out of the stack', title: 'Take out', onclick: function () { stackRemove(x.c); } }, icon('x'))] });
        })));
        var sc = plans.filter(function (x) { return x.p && x.p.scanned && !x.p.odd; }), sum = function (f) { return sc.reduce(function (a, x) { return a + f(x.p); }, 0); };
        var fees = plans.reduce(function (a, x) { return a + (x.p ? x.p.level.fee : T[0].fee); }, 0);
        add(sec, h('p', { class: 'gr-sum' }, 'PSA fees about ', h('b', { text: money(fees) }), ' plus shipping. ',
          sc.length ? h('span', null, 'The ' + (sc.length === 1 ? 'scanned card adds ' : sc.length + ' scanned cards add '), h('b', { class: sum(function (p) { return p.m.net; }) >= 0 ? 'gain' : 'loss', text: money(sum(function (p) { return p.m.net; }), { sign: true }) }),
            ' on average, or ', h('b', { text: money(sum(function (p) { return p.sold; }), { sign: true }) }), ' if you sell them on eBay.') : 'Scan the cards to see what grading is likely to add.'));
        add(sec, h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn' + (stack.length >= min ? ' primary' : ''), onclick: function () { grSentSheet(stack); } }, icon('check'), 'Mark as sent')));
      } else add(sec, h('p', { class: 'panel gr-empty', text: 'Nothing in the stack yet. Add cards from the list below, or from any raw card\'s page.' }));
      add(root, sec);

      // out for grading, one block per order
      if (out.length) {
        var groups = {};
        out.forEach(function (c) { var g = c.grading && c.grading.stage === 'out' ? c.grading : {}; var k = [g.sentAt || '', g.co || '', g.sub || ''].join('|'); (groups[k] = groups[k] || []).push(c); });
        add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: 'Out for grading' }), h('span', { class: 'note', text: out.length + (out.length === 1 ? ' item' : ' items') })),
          Object.keys(groups).sort().map(function (k) {
            var list = groups[k], g = list[0].grading && list[0].grading.stage === 'out' ? list[0].grading : {}, left = g.backBy ? TL.daysBetween(TL.today(), g.backBy) : null;
            var cost = list.reduce(function (a, c) { return a + (c.grading && c.grading.cost || 0); }, 0);
            return h('div', { class: 'gr-order' },
              h('div', { class: 'gr-ohead' }, h('div', null,
                h('strong', { text: [coName(g.co) || 'Grading company not set', g.sentAt ? 'sent ' + fmtDate(g.sentAt) : ''].filter(Boolean).join(', ') }),
                h('span', { class: left != null && left < 0 ? 'warn-text' : 'note', text: [left == null ? 'No return date' : left < 0 ? -left + (left === -1 ? ' day' : ' days') + ' past the return date' : 'Due back by ' + fmtDate(g.backBy) + ' (' + left + (left === 1 ? ' day' : ' days') + ')', g.level, g.sub ? 'order ' + g.sub : '', cost ? money(cost) + ' in fees' : ''].filter(Boolean).join(' · ') })),
                h('button', { type: 'button', class: 'btn sm', text: g.co ? 'Edit' : 'Add details', onclick: function () { grSentSheet(list, true); } })),
              h('ul', { class: 'gr-list' }, list.map(function (c) {
                var v = TL.num(c.value);
                return grRow(c, { lines: [[c.variant || c.set, scanLine(c)].filter(Boolean).join(' · ')], right: v != null ? { v: money(v), t: c.category === 'memorabilia' ? 'current value' : 'raw value' } : null,
                  acts: [h('button', { type: 'button', class: 'btn sm primary', text: 'It\'s back', onclick: function () { grBackSheet(c); } })] });
              })));
          })));
      }

      // back: how the scanner did
      if (back.length) {
        add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: 'Back from grading' }), h('span', { class: 'note', text: 'How the scans compared' })),
          h('ul', { class: 'gr-list' }, back.sort(function (a, b) { return String(b.grading.backAt || '').localeCompare(String(a.grading.backAt || '')); }).slice(0, 20).map(function (c) {
            var v = TL.num(c.value), p = TL.num(c.paid);
            return grRow(c, { lines: [TL.gradeLabel(c) + (c.grading.backAt ? ', back ' + fmtDate(c.grading.backAt) : ''), scanLine(c)],
              right: v != null ? { v: money(v), t: p != null ? money(v - p, { sign: true }) + ' vs. paid' : 'value' } : null });
          }))));
      }

      // candidates
      var cand = grCandidates(), shown = showAll ? cand.list : cand.list.slice(0, 8);
      add(root, h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: 'Worth a look' }), h('span', { class: 'note', text: cand.list.length ? cand.list.length + (cand.list.length === 1 ? ' raw card' : ' raw cards') : '' })),
        h('p', { class: 'note', style: 'margin:0 0 12px', text: 'Your raw cards that grading could pay for at the Bulk price. Until a card is scanned, the percentage is how often it must get a 10 to break even, if the rest come back mostly 9s (lower for cards from before 2010). PSA 10 prices on new sets can fall before a bulk order is back, about five months later.' }),
        shown.length ? h('ul', { class: 'gr-list' }, shown.map(function (x) {
          return grRow(x.c, { lines: [planPrices(x.p), [x.c.set, x.c.variant, x.c.location].filter(Boolean).join(' · '), scanLine(x.c), planWarn(x.p)], right: planRight(x.p),
            acts: [grScanBtn(x.c), h('button', { type: 'button', class: 'btn sm primary', onclick: function () { stackAdd(x.c); } }, icon('plus'), 'Add')] });
        })) : h('p', { class: 'panel gr-empty', text: 'No raw card has the raw, PSA 9 and PSA 10 prices to pay for grading. Refresh prices on the Collection page, or use Should I grade it? on a card.' }),
        cand.list.length > 8 ? h('div', { class: 'more-row' }, h('button', { type: 'button', class: 'btn', text: showAll ? 'Show fewer' : 'Show all ' + cand.list.length, onclick: function () { showAll = !showAll; draw(); } })) : null,
        cand.odd ? h('p', { class: 'note', style: 'margin:10px 0 0', text: cand.odd + (cand.odd === 1 ? ' card is' : ' cards are') + ' left out because the saved PSA 10 price is more than 100 times the PSA 9, which is usually a bad price.' }) : null));
      add(root, h('div', { class: 'folds' }, fold('fees', 'PSA fees', 'Used everywhere in Toploader', feeEditor())));
    }
    draw();
    return draw;
  }

  function feeEditor() {
    var pr = feePrefs(), T = feeTable(), changed = Object.keys(pr.t).length > 0;
    function cell(x, k, label) {
      var el = h('input', { class: 'input grade-in', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: x[k] != null ? String(x[k]) : '', 'aria-label': label });
      el.addEventListener('change', function () {
        var v = TL.num(el.value);
        if (v == null || v < 0) { el.value = String(x[k]); return; }
        var t = plain(feePrefs().t); t[x.k] = Object.assign({}, t[x.k]); t[x.k][k] = v;
        saveFeePrefs({ t: t }).then(function () { toast('Fee saved.'); });
      });
      return el;
    }
    function ship(k, label, hint) {
      var el = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: String(pr[k]) }), o = {};
      el.addEventListener('change', function () { o[k] = TL.num(el.value) || 0; saveFeePrefs(o).then(function () { toast('Shipping saved.'); }); });
      return h('label', { class: 'field' }, h('span', { text: label }), el, h('small', { class: 'note', text: hint }));
    }
    return h('div', null,
      h('p', { class: 'note', style: 'margin:0 0 10px', text: 'Prices published by card-grading guides as of ' + fmtDate(TL.PSA_FEES_AT) + '. PSA changes them often, so check its site before you send an order, and type over anything that is different.' }),
      h('div', { class: 'table-wrap' }, h('table', { class: 'grade-table gr-fees' },
        h('thead', null, h('tr', null, h('th', { text: 'Level' }), h('th', { text: 'Per card' }), h('th', { text: 'Card worth up to' }))),
        h('tbody', null, T.map(function (x) { return h('tr', null, h('td', { text: x.name }), h('td', null, cell(x, 'fee', x.name + ' fee')), h('td', null, x.max != null ? cell(x, 'max', x.name + ' limit') : h('span', { class: 'note', text: 'Above that, check with PSA' }))); })))),
      h('div', { class: 'grid-form', style: 'margin-top:14px' }, ship('ship', 'Shipping, one card', 'Both ways, with insurance'), ship('batch', 'Shipping, whole bulk order', 'Both ways, shared by the cards')),
      h('div', { class: 'btn-row', style: 'margin-top:12px' }, h('a', { class: 'btn sm', href: 'https://www.psacard.com/services/tradingcardgrading', target: '_blank', rel: 'noopener' }, 'PSA\'s price list', icon('out')),
        changed ? h('button', { type: 'button', class: 'btn sm', text: 'Undo my changes', onclick: function () { saveFeePrefs({ t: {} }).then(function () { toast('Back to the published prices.'); }); } }) : null));
  }

  function selectOf(opts, val, label) { return h('select', { class: 'input', 'aria-label': label || null }, opts.map(function (o) { return h('option', { value: o[0], text: o[1], selected: o[0] === val }); })); }
  function labeled(label, el, hint) { return h('label', { class: 'field' }, h('span', { text: label }), el, hint || null); }

  // Mark cards as sent, or (edit) change the details of an order that is already out.
  function grSentSheet(cards, edit) {
    var g0 = edit && cards[0].grading && cards[0].grading.stage === 'out' ? cards[0].grading : {}, T = feeTable(), memo = cards.every(function (c) { return c.category === 'memorabilia'; });
    var co = selectOf((edit && !g0.co ? [['', 'Choose…']] : []).concat(GR_CO), g0.co || (edit ? '' : 'PSA'));
    var lvl0 = T.filter(function (x) { return x.name === g0.level; })[0];
    var lvl = selectOf([['', 'Not listed']].concat(T.map(function (x) { return [x.k, x.name + ', ' + money(x.fee)]; })), edit ? (lvl0 ? lvl0.k : '') : cards.length >= bulkMin() ? 'bulk' : 'value');
    var lvlField = labeled('Service level', lvl);
    var sent = h('input', { class: 'input', type: 'date', value: g0.sentAt || (edit ? '' : TL.today()) });
    var due = h('input', { class: 'input', type: 'date', value: g0.backBy || '' }), dueNote = h('small', { class: 'note' });
    var sub = h('input', { class: 'input', type: 'text', value: g0.sub || '', autocomplete: 'off' });
    var bill = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal' });
    var addPaid = h('input', { type: 'checkbox', checked: true }), share = h('p', { class: 'note', style: 'margin:8px 0 0' });
    var dueTouched = !!g0.backBy, billTouched = false;
    var picks = cards.map(function (c) { return { c: c, box: h('input', { type: 'checkbox', checked: true }) }; });
    function chosen() { return picks.filter(function (x) { return x.box.checked; }).map(function (x) { return x.c; }); }
    function upd() {
      var psa = co.value === 'PSA', L = T.filter(function (x) { return x.k === lvl.value; })[0], n = chosen().length;
      lvlField.hidden = !psa || memo;
      if (!dueTouched) due.value = psa && L && L.days && sent.value ? TL.addBizDays(sent.value, L.days) : '';
      dueNote.textContent = dueTouched ? '' : due.value ? 'PSA\'s ' + L.days + ' business days for ' + L.name : 'Leave blank if you do not know';
      if (edit) return;
      if (!billTouched) bill.value = psa && L ? (L.fee * n + (L.k === 'bulk' ? feePrefs().batch : feePrefs().ship)).toFixed(2) : '';
      var b = TL.num(bill.value);
      share.textContent = n && b ? money(b / n) + ' a card' + (billTouched ? '.' : ', estimated from the fee table. Type what you were billed.') : 'Type the total you were billed, with shipping.';
    }
    [co, lvl, sent].forEach(function (el) { el.addEventListener('change', upd); });
    due.addEventListener('change', function () { dueTouched = !!due.value; upd(); });
    bill.addEventListener('input', function () { billTouched = bill.value !== ''; upd(); });
    picks.forEach(function (x) { x.box.addEventListener('change', upd); });
    upd();
    var saveBtn = h('button', { type: 'button', class: 'btn primary', text: edit ? 'Save' : 'Mark as sent', onclick: async function () {
      var list = chosen();
      if (!list.length) { toast('Pick at least one card.'); return; }
      if (!co.value) { toast('Pick the grading company.'); return; }
      if (due.value && sent.value && due.value < sent.value) { toast('The return date is before the day it was sent.'); return; }
      saveBtn.disabled = true;
      var L = T.filter(function (x) { return x.k === lvl.value; })[0], total = edit ? null : TL.num(bill.value), each = total ? Math.floor(total / list.length * 100) / 100 : null, noPaid = 0;
      for (var i = 0; i < list.length; i++) {
        var c = findCard(list[i].id) || list[i], was = c.grading || {};
        var g = Object.assign({}, was, { stage: 'out', co: co.value, sentAt: sent.value, backBy: due.value, sub: TL.str(sub.value), level: co.value === 'PSA' && !memo && L ? L.name : '' });
        var n = Object.assign({}, c, { upd: nowIso() });
        if (!edit) {
          if (c.location) g.from = c.location;
          n.location = 'Out for grading';
          if (each != null) {
            // the last card takes the odd cents so the shares add up to the bill
            g.cost = i === list.length - 1 ? Math.round((total - each * (list.length - 1)) * 100) / 100 : each;
            if (addPaid.checked) { if (TL.num(c.paid) != null) { n.paid = Math.round((TL.num(c.paid) + g.cost) * 100) / 100; g.inPaid = true; } else noPaid++; }
          }
        }
        n.grading = TL.cleanGrading(g);
        await saveCard(n);
      }
      closeSheet();
      toast(edit ? 'Saved.' : list.length + (list.length === 1 ? ' card' : ' cards') + ' marked as sent.' + (noPaid ? ' ' + noPaid + ' had no price paid, so the fee is kept with the order instead.' : ''));
    } });
    openSheet(edit ? 'Grading order' : 'Mark as sent', h('div', { class: 'gr-form' },
      h('div', { class: 'grid-form' }, labeled('Company', co), lvlField, labeled('Date sent', sent), labeled('Due back by', due, dueNote), labeled('Order number', sub), edit ? null : labeled('Total bill ($)', bill)),
      edit ? null : share, edit ? null : h('label', { class: 'ck-check' }, addPaid, ' Add each card\'s share to what I paid'),
      h('fieldset', { class: 'fieldset gr-picks' }, h('legend', { text: edit ? 'Cards in this order' : 'Cards' }), picks.map(function (x) { return h('label', { class: 'ck-check' }, x.box, ' ' + TL.cardTitle(x.c)); })),
      h('div', { class: 'btn-row' }, saveBtn, h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: closeSheet }),
        edit && g0.co ? h('button', { type: 'button', class: 'btn ghost', text: memo ? 'Not sent after all' : 'Not sent: back to the stack', onclick: async function () {
          var list = chosen();
          for (var i = 0; i < list.length; i++) await grUnsend(list[i]);
          closeSheet(); toast(memo ? 'Taken off the list.' : 'Moved back to the stack.');
        } }) : null)));
  }
  function grUnsend(c) {
    c = findCard(c.id) || c;
    var g = c.grading || {}, n = Object.assign({}, c, { upd: nowIso() });
    if (g.from) n.location = g.from; else delete n.location;
    if (g.inPaid && g.cost && TL.num(c.paid) != null) n.paid = Math.max(0, Math.round((TL.num(c.paid) - g.cost) * 100) / 100);
    if (c.category === 'memorabilia') delete n.grading; else n.grading = { stage: 'stack', at: TL.today() };
    return saveCard(n);
  }

  // What the card's saved prices say a grade is worth.
  function gradedValue(c, co, grade) {
    var g = String(grade).trim(), k = co === 'PSA' ? TL.gradeInputs(c, nowIso()).vals[g] : null;
    if (k) return { v: k.v, src: k.src };
    var guide = TL.gradeGuide(c), n = parseFloat(g);
    if (!guide || !isFinite(n)) return null;
    var p = TL.gradePrice(guide.r.prices, { grader: co, grade: g }).price;
    return p != null ? { v: p, src: TL.SOURCES[guide.key].label } : null;
  }
  function grBackSheet(c) {
    c = findCard(c.id) || c;
    var g0 = c.grading || {}, memo = c.category === 'memorabilia';
    var opts = memo ? TL.AUTHENTICATORS.map(function (a) { return [a, a]; }) : GR_CO.concat([['Other', 'Other']]);
    var co = selectOf(opts, memo ? { PSA: 'PSA/DNA', BGS: 'Beckett' }[g0.co] || 'PSA/DNA' : g0.co || 'PSA');
    var grade = h('input', { class: 'input', type: 'text', inputmode: 'decimal', placeholder: '10', autocomplete: 'off' });
    var cert = h('input', { class: 'input mono', type: 'text', inputmode: memo ? null : 'numeric', autocomplete: 'off' });
    var val = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: memo && TL.num(c.value) != null ? String(c.value) : '' }), valNote = h('small', { class: 'note' });
    var loc = h('input', { class: 'input', type: 'text', value: g0.from && !/shipping|on the way|out for/i.test(g0.from) ? g0.from : '', placeholder: 'Home, PSA Vault…' });
    var status = h('p', { class: 'note', role: 'status', style: 'margin:10px 0 0' }), found = null, typed = false;
    function upd() {
      if (memo || typed) return;
      found = grade.value ? gradedValue(c, co.value, grade.value) : null;
      val.value = found ? String(found.v) : '';
      valNote.textContent = !grade.value ? '' : found ? 'From ' + found.src : 'No saved price for this grade';
    }
    co.addEventListener('change', function () { upd(); if (look) look.hidden = co.value !== 'PSA'; });
    grade.addEventListener('input', upd);
    val.addEventListener('input', function () { typed = val.value !== ''; valNote.textContent = ''; });
    // The desktop app can read PSA's page for the cert, which has the grade on it.
    var look = !memo && canPull() ? h('button', { type: 'button', class: 'btn sm', hidden: co.value !== 'PSA', onclick: async function () {
      var num = cert.value.replace(/\D/g, '');
      if (!num) { toast('Type the cert number first.'); cert.focus(); return; }
      look.disabled = true;
      try {
        var tmp = Object.assign({}, c, { grader: 'PSA', cert: num }), url = TL.sourceUrl('cert', tmp);
        status.textContent = 'Opening PSA\'s page for this cert…';
        var text = await browserRead(url, { wait: 1200 });
        var r = await readWithClaude('cert', tmp, text, url, null, { status: function (t) { status.textContent = t; } });
        var m = r.found && /(\d{1,2}(?:\.5)?)\s*$/.exec(String(r.cert.grade || ''));
        if (!m) { status.textContent = r.blocked ? 'PSA\'s site blocked the page. Type the grade in instead.' : 'PSA does not list that cert yet. Type the grade in instead.'; }
        else {
          grade.value = m[1]; upd();
          status.textContent = 'PSA says ' + r.cert.grade + (r.cert.subject ? ' for ' + r.cert.subject : '') + '.' + (r.verified ? '' : ' That does not look like this card, so check the number.');
        }
      } catch (e) { status.textContent = pullFail(e); }
      look.disabled = false;
    } }, icon('search'), 'Look up the grade') : null;
    var saveBtn = h('button', { type: 'button', class: 'btn primary', text: 'Save', onclick: async function () {
      var gr = TL.str(grade.value), v = TL.num(val.value), day = TL.today();
      if (!memo && !gr) { toast('Type the grade first.'); grade.focus(); return; }
      saveBtn.disabled = true;
      var cur = findCard(c.id) || c, n = Object.assign({}, cur, { grader: co.value, upd: nowIso() });
      if (!memo) { n.grade = gr.slice(0, 12); delete n.condition; }
      if (TL.str(cert.value)) n.cert = TL.str(cert.value).slice(0, 40);
      if (TL.str(loc.value)) n.location = TL.str(loc.value); else delete n.location;
      n.grading = TL.cleanGrading(Object.assign({}, cur.grading, { stage: 'back', backAt: day, co: memo ? '' : co.value }));
      if (v != null && v >= 0 && (!memo || v !== TL.num(cur.value))) {
        var src = found && !typed ? (TL.VALUE_SOURCES.filter(function (s) { return found.src.indexOf(s) === 0; })[0] || 'Other') : 'Other';
        n.value = v; n.valueAt = day; n.valueSrc = src; n.history = TL.pushHistory(cur.history, day, v, src);
        n.valueNote = found && !typed ? co.value + ' ' + gr + ' price saved before it was graded (' + found.src + ').' : 'Set when it came back from grading.';
      }
      if (!memo && cur.market && cur.market.length) n.marketNote = ((cur.marketNote ? cur.marketNote + ' ' : '') + 'Sales before ' + day + ' are for raw copies.').slice(0, 200);
      await saveCard(n);
      var pg = cur.pregrade;
      closeSheet();
      toast(TL.gradeLabel(n) + ' saved.' + (pg && pg.odds && !memo ? ' The scan said ' + pg.lo + ' to ' + pg.hi + '.' : ''));
    } });
    upd();
    openSheet('It\'s back', h('div', { class: 'gr-form' }, h('p', { style: 'margin:0 0 12px;font-weight:600', text: TL.cardTitle(c) }),
      h('div', { class: 'grid-form' }, labeled(memo ? 'Authenticator' : 'Company', co), memo ? null : labeled('Grade', grade), labeled(memo ? 'Certificate number' : 'Cert number', cert), labeled('Value now ($)', val, valNote), labeled('Where it is', loc)),
      look ? h('div', { class: 'btn-row', style: 'margin-top:10px' }, look) : null, status,
      h('div', { class: 'btn-row', style: 'margin-top:14px' }, saveBtn, h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: closeSheet }))));
  }

  // ---------- sell plan (card page) ----------
  function sellHint(c) {
    var s = TL.cleanSell(c.sell), sig = TL.sellSignal(c);
    if (!s) return 'Not set';
    if (sig) return sig.kind === 'hit' ? 'Target reached' : 'Under your floor';
    return [s.list ? 'List ' + money(s.list, { whole: true }) : '', s.accept ? 'accept ' + money(s.accept, { whole: true }) : ''].filter(Boolean).join(', ') || 'Floor ' + money(s.floor, { whole: true });
  }
  function signalText(c, sig) {
    if (sig.kind === 'low') return 'Its value, ' + money(sig.v) + ', is under your ' + money(sig.goal) + ' floor.';
    return (sig.by === 'sale' ? 'One sold for ' + money(sig.v) + ' on ' + fmtDate(sig.d) : 'Its value, ' + money(sig.v) + ',') + (sig.by === 'sale' ? ', at' : ' is at') + (sig.v > sig.goal ? ' or above' : '') + ' your ' + money(sig.goal) + ' target.';
  }
  function sellSection(c, redraw) {
    var s = TL.cleanSell(c.sell) || {}, sig = TL.sellSignal(c), p = TL.num(c.paid), fields = {};
    var est = TL.sellEstimate(Object.assign({}, c, { value: 100 }));
    var rows = [['list', 'List it at'], ['accept', 'Accept offers from'], ['floor', 'Turn down offers under']].map(function (x) {
      var el = fields[x[0]] = h('input', { class: 'input', type: 'number', min: '0', step: '0.01', inputmode: 'decimal', value: s[x[0]] != null ? String(s[x[0]]) : '' }), out = h('small', { class: 'note' });
      var upd = function () {
        var v = TL.num(el.value), e = v > 0 ? TL.sellEstimate(Object.assign({}, c, { value: v })) : null;
        out.textContent = !e ? '' : 'You keep ' + money(e.net) + (p != null ? ', ' + money(e.net - p, { sign: true }) + ' on what you paid' : '');
      };
      el.addEventListener('input', upd); upd();
      return labeled(x[1], el, out);
    });
    return h('div', null,
      sig ? h('p', { class: 'gr-sig ' + (sig.kind === 'hit' ? 'gain' : 'loss'), text: signalText(c, sig) }) : null,
      h('div', { class: 'grid-form' }, rows),
      h('p', { class: 'note', style: 'margin:10px 0 12px', text: 'After the ' + (est.venue === 'eBay' ? 'eBay fee and about ' + money(est.ship) + ' shipping' : 'PSA Vault\'s selling fee') + '. The card gets a Sell target badge when its value, or a sale since you made the plan, reaches the offer you would accept.' }),
      h('div', { class: 'btn-row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Save plan', onclick: function () {
        var v = function (k) { return TL.num(fields[k].value); }, plan = TL.cleanSell({ list: v('list'), accept: v('accept'), floor: v('floor'), at: s.at || TL.today() });
        if (!plan) { toast('Type at least one price.'); return; }
        if (plan.accept && plan.list && plan.accept > plan.list) { toast('The offer you accept is higher than the list price.'); return; }
        if (plan.floor && plan.accept && plan.floor > plan.accept) { toast('The floor is higher than the offer you accept.'); return; }
        saveCard(Object.assign({}, findCard(c.id) || c, { sell: plan, upd: nowIso() })).then(function () { toast('Sell plan saved.'); redraw(); });
      } }),
        c.sell ? h('button', { type: 'button', class: 'btn sm', text: 'Remove plan', onclick: function () { var n = Object.assign({}, findCard(c.id) || c, { upd: nowIso() }); delete n.sell; saveCard(n).then(function () { toast('Sell plan removed.'); redraw(); }); } }) : null));
  }

  // ---------- needs attention (vault page) ----------
  function showFilter(key) { Object.assign(S.coll, { q: '', cat: 'all', set: '', filter: key, limit: 120 }); saveCollPrefs(); go('collection'); }
  function attentionPanel() {
    var today = TL.today(), cards = S.cards.filter(function (c) { return !c.example; }), items = [];
    var few = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
    var item = function (ic, title, sub, label, fn, cls) { items.push(h('li', { class: 'att' + (cls ? ' ' + cls : '') }, icon(ic), h('div', null, h('strong', { text: title }), sub ? h('span', { class: 'note', text: sub }) : null), h('button', { type: 'button', class: 'btn sm', text: label, onclick: fn }))); };
    var sigs = cards.map(function (c) { return { c: c, s: TL.sellSignal(c) }; }).filter(function (x) { return x.s; });
    sigs.slice(0, 3).forEach(function (x) {
      item('tag', x.c.name + ' ' + [x.c.variant, TL.gradeLabel(x.c)].filter(Boolean).join(', ') + (x.s.kind === 'hit' ? ' reached its sell target' : ' is under its floor'), signalText(x.c, x.s), 'Open', function () { S.folds.sell = true; openCard(x.c.id); }, x.s.kind);
    });
    if (sigs.length > 3) item('tag', few(sigs.length - 3, 'more card', 'more cards') + ' at a sell target or floor', '', 'Show', function () { showFilter('plan'); });
    var out = inStage('out'), late = out.filter(function (c) { return c.grading && c.grading.backBy && c.grading.backBy < today; }), undated = out.filter(function (c) { return !(c.grading && c.grading.backBy); });
    if (late.length) item('slab', few(late.length, 'card is', 'cards are') + ' past the grading return date', late.slice(0, 3).map(function (c) { return c.name; }).join(', '), 'Open', function () { go('grading'); });
    if (undated.length) item('slab', few(undated.length, 'item is', 'items are') + ' out for grading with no return date', undated.slice(0, 3).map(function (c) { return c.name; }).join(', ') + (undated.length > 3 ? '…' : ''), 'Add dates', function () { go('grading'); });
    var stack = inStage('stack').length;
    if (stack >= bulkMin()) item('slab', 'Your bulk stack is ready to send', stack + ' cards, and PSA Bulk takes ' + bulkMin() + ' or more', 'Open', function () { go('grading'); });
    var stale = cards.filter(function (c) { return TL.isStale(c, today); });
    if (stale.length) item('trend', few(stale.length, 'price is', 'prices are') + ' more than two weeks old', 'Cards worth $5 and up, ' + money(stale.reduce(function (a, c) { return a + TL.num(c.value) * TL.qtyOf(c); }, 0), { whole: true }) + ' in all', 'Show', function () { showFilter('stale'); });
    var certs = cards.filter(TL.needsCert);
    if (certs.length) item('check', few(certs.length, 'slab has', 'slabs have') + ' no cert number', certs.slice(0, 3).map(function (c) { return c.name; }).join(', '), certs.length === 1 ? 'Add it' : 'Show', function () { if (certs.length === 1) editCard(certs[0]); else showFilter('nocert'); });
    var dups = TL.duplicates(cards, S.meta && S.meta.dis);
    if (dups.length) item('layers', few(dups.length, 'card may be', 'cards may be') + ' entered twice', dups.slice(0, 3).map(function (l) { return l[0].name; }).join(', ') + (dups.length > 3 ? '…' : ''), 'Check', dupSheet);
    var pics = cards.filter(lacksPhoto);
    if (pics.length) item('image', few(pics.length, 'card', 'cards') + ' worth $20 or more ' + (pics.length === 1 ? 'has' : 'have') + ' no photo', pics.slice(0, 3).map(function (c) { return c.name; }).join(', '), 'Show', function () { showFilter('nophoto'); });
    if (!items.length) return null;
    return h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h3', { text: 'Needs attention' }), h('span', { class: 'note', text: few(items.length, 'thing', 'things') })), h('ul', { class: 'atts' }, items));
  }
  function gradingStrip() {
    var stack = inStage('stack').length, out = inStage('out'), next = out.map(function (c) { return c.grading && c.grading.backBy; }).filter(Boolean).sort()[0];
    if (!stack && !out.length) return null;
    return h('section', { class: 'section' }, h('ul', { class: 'atts' }, h('li', { class: 'att' }, icon('slab'), h('div', null, h('strong', { text: 'Grading' }),
      h('span', { class: 'note', text: [stack ? stack + ' of ' + bulkMin() + ' in the bulk stack' : '', out.length ? out.length + ' out' + (next ? ', due back by ' + fmtDate(next) : '') : ''].filter(Boolean).join(' · ') })), h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: function () { go('grading'); } }))));
  }
  function dupSheet() {
    var body = h('div');
    function draw() {
      clear(body);
      var dups = TL.duplicates(S.cards, S.meta && S.meta.dis);
      if (!dups.length) { closeSheet(); toast('No duplicates left.'); return; }
      add(body, h('p', { class: 'note', style: 'margin:0 0 14px', text: 'Each group is the same card entered more than once. If you own that many copies, keep them. If not, open the extra one and delete it.' }),
        dups.map(function (l) {
          return h('div', { class: 'gr-order' }, h('div', { class: 'gr-ohead' }, h('strong', { text: TL.cardTitle(l[0]) }),
            h('button', { type: 'button', class: 'btn sm', text: 'I own ' + l.length, onclick: function () {
              var d = Object.assign({}, S.meta && S.meta.dis); d[TL.dupKey(l)] = 1;
              saveMeta({ dis: d }).then(draw, function (e) { if (e && e.code) storeFail(e); else toast(e.message); });
            } })),
            h('ul', { class: 'gr-list' }, l.map(function (c) {
              return grRow(c, { lines: [[c.variant, c.location || 'No location', 'added ' + fmtDate(c.at)].filter(Boolean).join(' · '), c.notes ? c.notes.slice(0, 90) : ''], right: c.value != null ? { v: money(c.value), t: c.paid != null ? 'paid ' + money(c.paid) : 'value' } : null,
                acts: [h('button', { type: 'button', class: 'btn sm', text: 'Open', onclick: function () { openCard(c.id); } })] });
            })));
        }));
    }
    draw();
    openSheet('Entered twice?', body);
  }

