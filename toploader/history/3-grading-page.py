# How the grading page was added on December 22, 2026. Kept for reference: ../index.html has moved on since,
# so this writes 3-result.html here and leaves the app alone.
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src=open('3-base.html').read()
core=open('3-core_add.js').read()
gr=open('3-gr.js').read()
css=open('3-gr.css').read()
def rep(old,new,count=1):
    global src
    n=src.count(old)
    assert n==count,(n,old[:140])
    src=src.replace(old,new)
# ---- core
rep("""    var known = true;
    var out = (rows || []).map(function (x) {
      var p = num(x.p), v = num(x.v);
      p = sum && p > 0 ? p / sum : 0;
      if (v == null) known = false;
      return { g: x.g, p: p, v: v, w: v != null ? round2(p * v) : 0 };
    });
    var ev = round2(out.reduce(function (a, x) { return a + p0(x.p) * (x.v || 0); }, 0));
    var r = num(raw) || 0, f = num(fees) || 0, net = round2(ev - f - r);""",
"""    var known = true;
    var out = (rows || []).map(function (x) {
      var p = num(x.p), v = num(x.v);
      p = sum && p > 0 ? p / sum : 0;
      if (v == null) known = false;
      return { g: x.g, p: p, v: v, w: v != null ? round2(p * v) : 0, f: num(x.f) || 0, lvl: x.lvl };
    });
    var ev = round2(out.reduce(function (a, x) { return a + p0(x.p) * (x.v || 0); }, 0));
    var flat = num(fees) || 0, f = round2(flat + out.reduce(function (a, x) { return a + x.p * x.f; }, 0));
    var r = num(raw) || 0, net = round2(ev - f - r);""")
rep("""      var other = out.reduce(function (a, x) { return a + (x.g === '10' ? 0 : x.p * x.v); }, 0) / (1 - p10.p);
      if (p10.v > other) need = Math.round(Math.min(1, Math.max(0, (r + f - other) / (p10.v - other))) * 1000) / 1000;
      else need = r + f <= other ? 0 : 1;
    }
    return { rows: out, ev: ev, net: net, verdict: verdict, need10: need };""",
"""      // what each grade is worth after its own PSA fee
      var other = out.reduce(function (a, x) { return a + (x.g === '10' ? 0 : x.p * (x.v - x.f)); }, 0) / (1 - p10.p), ten = p10.v - p10.f;
      if (ten > other) need = Math.round(Math.min(1, Math.max(0, (r + flat - other) / (ten - other))) * 1000) / 1000;
      else need = r + flat <= other ? 0 : 1;
    }
    return { rows: out, ev: ev, net: net, verdict: verdict, need10: need, fees: f };""")
rep("""  // normalized); fees is grading plus shipping. The verdict is null until every grade has a value and a chance.""",
"""  // normalized); fees is what every card pays (shipping), and a row's own f is PSA's fee at that grade, since a card that
  // comes back worth more is billed at a higher level. The verdict is null until every grade has a value and a chance.""")
rep("""  function makeId(prefix) {""", core+"""  function makeId(prefix) {""")
rep("""    dayOf: dayOf, sellEstimate: sellEstimate, afterFees: afterFees, spending: spending,
""","""    dayOf: dayOf, sellEstimate: sellEstimate, afterFees: afterFees, spending: spending,
    PSA_FEES: PSA_FEES, PSA_FEES_AT: PSA_FEES_AT, feeTable: feeTable, psaLevel: psaLevel, addFees: addFees, guessOdds: guessOdds, gradePlan: gradePlan,
    cleanGrading: cleanGrading, gradingStage: gradingStage, addDays: addDays, addBizDays: addBizDays, daysBetween: daysBetween,
    cleanSell: cleanSell, sellSignal: sellSignal, duplicates: duplicates, dupKey: dupKey, isStale: isStale, needsCert: needsCert,
""")
# ---- navigation
rep("""        <a href="#check" data-view="check"><svg class="ic"><use href="#i-search"/></svg>Check a listing</a>
""","""        <a href="#check" data-view="check"><svg class="ic"><use href="#i-search"/></svg>Check</a>
        <a href="#grading" data-view="grading"><svg class="ic"><use href="#i-slab"/></svg>Grading</a>
""")
rep("""  <symbol id="i-tag" viewBox""","""  <symbol id="i-slab" viewBox="0 0 24 24"><rect x="5" y="2.8" width="14" height="18.4" rx="2"/><path d="M5 8h14"/><rect x="8.6" y="11" width="6.8" height="7.2" rx=".8"/></symbol>
  <symbol id="i-tag" viewBox""")
rep("var VIEWS = ['vault', 'collection', 'pnl', 'add', 'check', 'sets', 'wants'];","var VIEWS = ['vault', 'collection', 'pnl', 'add', 'check', 'grading', 'sets', 'wants'];")
rep("check: viewCheck, sets: viewSets, wants: viewWants }[view];","check: viewCheck, grading: viewGrading, sets: viewSets, wants: viewWants }[view];")
rep("""S.metaReady = true; if (S.ready && (mounted === 'vault' || mounted === 'pnl')) refresh(); });""",
    """S.metaReady = true; if (S.ready && (mounted === 'vault' || mounted === 'pnl' || mounted === 'grading')) refresh(); });""")
rep("""      item('Export spreadsheet (CSV)', exportCSV),""","""      item('Grading', function () { go('grading'); }),
      h('hr'),
      item('Export spreadsheet (CSV)', exportCSV),""")
# ---- settings shared by every device
rep("""  // ---------- capabilities ----------
  async function initCaps() {""","""  // Settings kept with the collection, so the phone and the desktop agree.
  function saveMeta(patch) {
    if (!S.metaReady) return Promise.reject(new Error('Still loading your settings. Try again in a moment.'));
    S.meta = Object.assign({}, S.meta, patch);
    var m = S.meta;
    return queue(function () { return S.store.putMeta(m); });
  }

  // ---------- capabilities ----------
  async function initCaps() {""")
# ---- vault page
rep("""    add(main, head, h('div', { class: 'score' }, main1, stats), catRow);
""","""    add(main, head, h('div', { class: 'score' }, main1, stats), attentionPanel(), gradingStrip(), catRow);
""")
# the attention list now carries the stale-price warning, with a button
a=src.index("      f.stale ? h('span', { class: 'warn-text', text: ' · ' + f.stale")
b=src.index("\n",a)
src=src[:a].rstrip().rstrip(',')+");"+src[b:]
rep("money(bid, { whole: true }) : '', ckEnds(d)]","money(Math.floor(bid), { whole: true }) : '', ckEnds(d)]")
rep("""  function viewWants(main) {""","""  // ---------- want list ----------
  function viewWants(main) {""")
rep("'Most likely a ' + c.pregrade.mid","'Most likely ' + (c.pregrade.mid === 8 ? 'an ' : 'a ') + c.pregrade.mid")
# ---- collection filters
rep("""['trade', 'For trade'], ['novalue', 'No value yet'], ['example', 'Examples']];""",
    """['trade', 'For trade'], ['stack', 'In the bulk stack'], ['out', 'Out for grading'], ['plan', 'With a sell plan'],
    ['novalue', 'No value yet'], ['stale', 'Price over 2 weeks old'], ['nocert', 'Slabs without a cert'], ['nophoto', 'No photo ($20 and up)'], ['example', 'Examples']];""")
rep("""        case 'novalue': if (TL.num(c.value) != null) return false; break;
""","""        case 'novalue': if (TL.num(c.value) != null) return false; break;
        case 'stack': case 'out': if (TL.gradingStage(c) !== o.filter) return false; break;
        case 'plan': if (!TL.cleanSell(c.sell)) return false; break;
        case 'stale': if (!TL.isStale(c, TL.today())) return false; break;
        case 'nocert': if (!TL.needsCert(c)) return false; break;
        case 'nophoto': if (!lacksPhoto(c)) return false; break;
""")
# ---- tiles and rows
rep("""        c.sealed || c.rookie || c.auto || c.relic || c.example || c.forTrade ? h('span', { class: 'tags' }, flagPills(c), c.forTrade""",
    """        c.sealed || c.rookie || c.auto || c.relic || c.example || c.forTrade || statusPills(c).length ? h('span', { class: 'tags' }, flagPills(c), statusPills(c), c.forTrade""")
rep("""c.serial, c.forTrade ? 'For trade' : '', c.example ? 'Example' : ''].filter(Boolean).join(' · ') })),
      h('div', { class: 'r-val' }""","""c.serial, statusWords(c), c.forTrade ? 'For trade' : '', c.example ? 'Example' : ''].filter(Boolean).join(' · ') })),
      h('div', { class: 'r-val' }""")
# ---- card page
rep("""          h('div', { class: 'chips' }, flagPills(c), c.serial ?""","""          h('div', { class: 'chips' }, flagPills(c), statusPills(c), c.serial ?""")
rep("""icon('tag'), 'Record sale'),
            h('button', { type: 'button', class: 'btn', text: 'Edit', onclick: function () { editCard(c); } })),""",
"""icon('tag'), 'Record sale'),
            gradingButton(c, draw),
            h('button', { type: 'button', class: 'btn', text: 'Edit', onclick: function () { editCard(c); } })),""")
rep("""            fold('details', 'Details', c.cert ?""","""            c.example ? null : fold('sell', 'Sell plan', sellHint(c), sellSection(c, draw)),
            fold('details', 'Details', c.cert ?""")
rep("""              delete n.example;
              saveCard(n).then(function () { toast('Copy added.');""","""              delete n.example;
              delete n.grading;
              saveCard(n).then(function () { toast('Copy added.');""")
rep("""'grades', 'guideUrl', 'pregrade'].forEach(function (k) { if (w[k]) card[k] = w[k]; });""","""'grades', 'guideUrl', 'pregrade', 'grading', 'sell'].forEach(function (k) { if (w[k]) card[k] = w[k]; });""")
rep("""            if (o.pregrade) { var pgr = cleanPregrade(o.pregrade); if (pgr) c.pregrade = pgr; }
""","""            if (o.pregrade) { var pgr = cleanPregrade(o.pregrade); if (pgr) c.pregrade = pgr; }
            var gst = TL.cleanGrading(o.grading), sel = TL.cleanSell(o.sell);
            if (gst) c.grading = gst;
            if (sel) c.sell = sel;
""")
# ---- pre-grade math on the card page
a=src.index("  // Is grading worth it with the scan's chances and the prices saved on the card?")
b=src.index("  function priceSrc(x) {")
src=src[:a]+"""  // Is grading worth it with the scan's chances and the prices saved on the card? Needs the raw value and PSA 9 and 10.
  function pregradeMath(c, pg) { return cardPlan(Object.assign({}, c, { pregrade: pg })); }
"""+src[b:]
rep("""after ' + money(pm.fees) + ' in grading and shipping.'""","""after ' + money(m.fees) + ' in grading and shipping' + feeWords(pm) + '.'""")
rep("""          + (S.ai && !c.grader ? ' Fees are the ones set in Should I grade it?' : '') }));""",
    """          + ' If you sold it either way, eBay\\'s fee makes that ' + money(pm.sold, { sign: true }) + '.' }));""")
# ---- should I grade it?
rep("""    var fee = numIn(lsGet('gradeFee', 30), 'Grading fee');
    var ship = numIn(lsGet('shipFee', 10), 'Shipping and insurance');""",
"""    var fee = numIn(null, 'PSA fee, blank to use the fee table'), inBulk = TL.gradingStage(c) === 'stack';
    fee.placeholder = 'by value';
    var ship = numIn(Math.round(shipEach(inBulk) * 100) / 100, 'Shipping and insurance', '0.01');""")
rep("""      var fees = (TL.num(fee.value) || 0) + (TL.num(ship.value) || 0);
      lsSet('gradeFee', TL.num(fee.value) || 0); lsSet('shipFee', TL.num(ship.value) || 0);
      var raw = TL.num(rawIn.value);
      var m = TL.gradeMath(rows.map(function (x) { return { g: x.g, p: TL.num(x.pct.value), v: TL.num(x.val.value) }; }), raw, fees);""",
"""      var raw = TL.num(rawIn.value), typed = TL.num(fee.value);
      var fr = rows.map(function (x) { return { g: x.g, p: TL.num(x.pct.value), v: TL.num(x.val.value) }; });
      var lvl = TL.addFees(fr, feeTable(), inBulk, typed);
      var m = TL.gradeMath(fr, raw, TL.num(ship.value) || 0);""")
rep("""After ' + money(fees) + ' in fees that is '""","""After ' + money(m.fees) + ' in fees' + (typed != null ? '' : ' (PSA ' + lvl.name + ' at ' + money(lvl.fee) + (fr[0].f > lvl.fee ? ', or ' + fr[0].lvl + ' at ' + money(fr[0].f) + ' if it gets a 10' : '') + ')') + ' that is '""")
rep("""h('span', { text: 'Grading fee' }), fee)""","""h('span', { text: 'PSA fee' }), fee)""")
# ---- check a listing
a=src.index("  // PSA charges by the card's declared (graded) value. The first step is your usual fee;")
b=src.index("  // \"3h 48m\", \"2d 5h\"")
src=src[:a]+"""  // PSA's fee at a graded value, from the shared fee table.
  function ckLevelAt(v) { return TL.psaLevel(v, feeTable(), !!lsGet('ckBulk', false)); }
  function ckFeeAt(v) { return ckLevelAt(v).fee; }
"""+src[b:]
rep("""          ck.graded ? null : setIn('shipFee', 10, 'Shipping to PSA and back'),""",
"""          ck.graded || lsGet('ckBulk', false) ? null : shipIn(),""")
rep("""          setIn('ckCushion', 10, 'Profit cushion %', '1')),
        resultBox));""","""          setIn('ckCushion', 10, 'Profit cushion %', '1')),
        ck.graded ? null : h('label', { class: 'ck-check' }, h('input', { type: 'checkbox', checked: !!lsGet('ckBulk', false), onchange: function (e) { lsSet('ckBulk', e.target.checked); draw(); } }),
          ' Send it with my bulk stack (' + money(feeTable()[0].fee) + ' and a share of the shipping)'),
        resultBox));""")
rep("""      var feeIn = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'auto',""",
"""      function shipIn() {
        var el = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: String(feePrefs().ship) });
        el.addEventListener('change', function () { saveFeePrefs({ ship: ckNum(el.value) || 0 }).then(calc); });
        return h('label', { class: 'field' }, h('span', { text: 'Shipping to PSA and back' }), el);
      }
      var feeIn = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: 'by value',""")
rep("""gradeShip: lsGet('shipFee', 10), cushion: ckCushion()""","""gradeShip: shipEach(!!lsGet('ckBulk', false)), cushion: ckCushion()""")
rep("""(ck.feeOverride != null ? 'yours' : 'about ' + money(m.fee) + ' at this value, more if it comes back worth more; check your tier') + ') and ' + money(ckNum(lsGet('shipFee', 10)) || 0) + ' shipping to PSA'""",
"""(ck.feeOverride != null ? 'yours' : ckLevelAt(m.ev).name + ' at ' + money(m.fee) + (m.rows[0].fee > m.fee ? ', or ' + ckLevelAt(m.rows[0].v).name + ' at ' + money(m.rows[0].fee) + ' if it gets a 10' : '')) + ') and ' + money(shipEach(!!lsGet('ckBulk', false))) + ' shipping to PSA'""")
rep("""      h('label', { class: 'ck-check' }, vault, ' Shipped to the PSA Vault'),
""","""      h('div', { class: 'ck-row' }, h('label', { class: 'ck-check' }, vault, ' Shipped to the PSA Vault'),
        d.graded ? null : h('label', { class: 'ck-check' }, stack, ' Add it to my bulk stack')),
""")
rep("""    var vault = h('input', { type: 'checkbox' });
    var total =""","""    var vault = h('input', { type: 'checkbox' }), stack = h('input', { type: 'checkbox', checked: !!lsGet('ckBulk', false) });
    var total =""")
rep("""          if (d.scan && !d.graded) c.pregrade = d.scan;
""","""          if (d.scan && !d.graded) c.pregrade = d.scan;
          if (!d.graded && stack.checked) c.grading = { stage: 'stack', at: today };
""")
# ---- the new code and its styles
rep("""  // ---------- want list ----------
  // ---------- check a listing ----------""", gr+"""
  // ---------- check a listing ----------""")
rep("""/* check a listing */""", css+"""/* check a listing */""")
open('3-result.html','w').write(src)
print('ok',len(src))
