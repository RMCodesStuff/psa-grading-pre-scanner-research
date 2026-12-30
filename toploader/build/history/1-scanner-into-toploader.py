import sys
src=open('index.orig.html').read()
def rep(old,new):
    global src
    n=src.count(old)
    if n!=1: sys.exit(f'anchor count {n} for: {old[:80]!r}')
    src=src.replace(old,new)

# A. styles
rep("@media (min-width: 760px) { .sheet { margin: auto; border-radius: 18px; max-height: 88vh; } }",
"""@media (min-width: 760px) { .sheet { margin: auto; border-radius: 18px; max-height: 88vh; } }
/* ---------- pre-grade scan: pregrade.html full screen in a frame ---------- */
.pg-dlg { border: 0; padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px); margin: 0; width: 100vw; height: 100vh; height: 100dvh; max-width: none; max-height: none; background: var(--surface); color: var(--ink); box-sizing: border-box; overflow: hidden; }
.pg-dlg[open] { display: block; }
.pg-dlg::backdrop { background: rgba(8, 12, 22, .55); }
.pg-dlg iframe { display: block; width: 100%; height: 100%; border: 0; }
.pg-wait { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 12px; color: var(--muted); pointer-events: none; }
.pg-trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0 0 10px; max-width: 420px; }
.pg-trio div { background: var(--surface-2); border: 1px solid var(--line-2); border-radius: var(--r-sm); padding: 8px 10px; text-align: center; }
.pg-trio small { display: block; font-size: 12px; color: var(--muted); }
.pg-trio b { font: 700 30px/1.1 var(--f-display); }
.pg-trio .mid { border-color: var(--accent); background: var(--accent-soft); }
.pg-facts { margin: 0 0 12px; padding-left: 18px; font-size: 14px; }
.pg-facts li + li { margin-top: 2px; }""")

# B. keep the scan when the card is edited
rep("'history', 'valueNote', 'example', 'comps', 'market', 'marketNote', 'grades'].forEach(function (k) { if (w[k]) card[k] = w[k]; });",
    "'history', 'valueNote', 'example', 'comps', 'market', 'marketNote', 'grades', 'pregrade'].forEach(function (k) { if (w[k]) card[k] = w[k]; });")

# C. and when a backup is imported
rep("if (o.grades) { var gr = TL.cleanGrades(o.grades); if (Object.keys(gr).length) c.grades = gr; }",
    "if (o.grades) { var gr = TL.cleanGrades(o.grades); if (Object.keys(gr).length) c.grades = gr; }\n            if (o.pregrade) { var pgr = cleanPregrade(o.pregrade); if (pgr) c.pregrade = pgr; }")

# D. card detail: the scan section for raw cards
rep("marketSection(c, draw),", "!c.grader ? pregradeSection(c, draw) : null,\n          marketSection(c, draw),")

# E. the Claude grade check hears about the scan
rep("cur.notes ? 'Owner notes: ' + String(cur.notes).slice(0, 400) : '',",
    "cur.notes ? 'Owner notes: ' + String(cur.notes).slice(0, 400) : '',\n        cur.pregrade ? 'The owner ran a photo pre-grade scanner on this copy on ' + cur.pregrade.at + '. Its centering is measured from the flattened photos (the larger border as a share of both), so trust it over your own eye. Its grade chances come from photos alone and know nothing of this card\\'s gem rate: ' + JSON.stringify(pregradeBrief(cur.pregrade)) : '',")

# F. and can take its chances
rep("result, even, h('div', { class: 'btn-row', style: 'margin-top:8px' }, saveBtn),",
    "result, even, h('div', { class: 'btn-row', style: 'margin-top:8px' }, saveBtn, scanBtn),")
rep("    var anyEst = rows.some(",
r"""    var pgr = (findCard(c.id) || c).pregrade;
    var scanBtn = pgr && pgr.odds ? h('button', { type: 'button', class: 'btn sm', text: 'Use the scan\'s chances', title: 'Fill in the chances from your pre-grade scan of ' + fmtDate(pgr.at), onclick: function () {
      var gs = ['10', '9', '8', '7'], tot = gs.reduce(function (a, g) { return a + (TL.num(pgr.odds[g]) || 0); }, 0);
      if (!tot) return;
      var vals = gs.map(function (g) { return (TL.num(pgr.odds[g]) || 0) / tot * 100; });
      var whole = vals.map(Math.floor), rest = 100 - whole.reduce(function (a, v) { return a + v; }, 0);
      vals.map(function (v, i) { return [v - whole[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, rest).forEach(function (o) { whole[o[1]]++; });
      rows.forEach(function (x, i) { x.pct.value = String(whole[i]); });
      calc();
      toast('Chances set from the pre-grade scan.');
    } }) : null;
    var anyEst = rows.some(""")

# G. the scanner glue
rep("  async function gradeCheck(c, box) {", r"""  // ---------- pre-grade scan ----------
  // pregrade.html is the photo scanner. It opens full screen in a frame, gets the card's photos (and Claude, when this
  // page has it) from here by postMessage, and sends back its estimate, which is kept on the card as c.pregrade.
  var GS = ['10', '9', '8', '7'];
  function cleanPregrade(r) {
    if (!r || typeof r !== 'object') return null;
    var gr = function (v) { v = TL.num(v); return v != null && v >= 1 && v <= 10 ? Math.round(v * 2) / 2 : null; };
    var pr = function (v) { v = TL.num(v); return v != null && v > 0 ? Math.round(Math.min(1, v) * 1000) / 1000 : 0; };
    var mid = gr(r.mid);
    if (mid == null) return null;
    var odds = {};
    GS.forEach(function (g) { odds[g] = pr(r.odds && r.odds[g]); });
    var out = { lo: gr(r.lo) || mid, mid: mid, hi: gr(r.hi) || mid, conf: pr(r.conf), odds: odds, at: /^\d{4}-\d{2}-\d{2}$/.test(String(r.at || '')) ? r.at : TL.today() };
    var cen = function (x) {
      if (!x || typeof x !== 'object') return null;
      var o = {};
      if (x.okLR !== false) { var a = TL.num(x.lr); if (a != null && a >= 50 && a <= 100) o.lr = Math.round(a * 10) / 10; }
      if (x.okTB !== false) { var b = TL.num(x.tb); if (b != null && b >= 50 && b <= 100) o.tb = Math.round(b * 10) / 10; }
      return o.lr != null || o.tb != null ? o : null;
    };
    var fc = cen(r.front), bc = cen(r.back);
    if (fc) out.front = fc;
    if (bc) out.back = bc;
    if (/^(fresh|sleeved|handled|vintage)$/.test(String(r.history || ''))) out.history = r.history;
    if (Array.isArray(r.drivers)) { var d = r.drivers.map(TL.str).filter(Boolean).slice(0, 3).map(function (x) { return x.slice(0, 200); }); if (d.length) out.drivers = d; }
    if (typeof r.ai === 'string' && r.ai.trim()) out.ai = r.ai.trim().slice(0, 500);
    return out;
  }
  function splitText(v) { var a = Math.round(v); return a + '/' + (100 - a); }
  function cenText(x) {
    return [x.lr != null ? splitText(x.lr) + ' left/right' : '', x.tb != null ? splitText(x.tb) + ' top/bottom' : ''].filter(Boolean).join(', ');
  }
  function pregradeBrief(pg) {
    return { estimate: { low: pg.lo, mid: pg.mid, high: pg.hi }, chances: pg.odds, frontCentering: pg.front ? cenText(pg.front) : 'not measured',
      backCentering: pg.back ? cenText(pg.back) : 'not measured', flagged: pg.drivers || [], claudePhotoCheck: pg.ai || undefined };
  }
  // Is grading worth it with the scan's chances and the prices saved on the card? Needs the raw value and PSA 9 and 10.
  function pregradeMath(c, pg) {
    var inp = TL.gradeInputs(c, nowIso());
    if (!inp.raw || !inp.vals['10'] || !inp.vals['9']) return null;
    var raw = inp.raw.v, filled = [];
    var rows = GS.map(function (g) {
      var k = inp.vals[g];
      if (!k) filled.push(g);
      return { g: g, p: pg.odds[g], v: k ? k.v : g === '8' ? raw : Math.round(raw * 75) / 100 };
    });
    var fees = (TL.num(lsGet('gradeFee', 30)) || 0) + (TL.num(lsGet('shipFee', 10)) || 0);
    return { m: TL.gradeMath(rows, raw, fees), fees: fees, raw: inp.raw, ten: inp.vals['10'], nine: inp.vals['9'], filled: filled };
  }
  function priceSrc(x) { return x.src + (x.at ? ', ' + fmtDate(x.at) : ''); }
  function pregradeSection(c, redraw) {
    var pg = c.pregrade && c.pregrade.odds ? c.pregrade : null;
    var hasPhoto = !!photoSrc(c);
    var btn = h('button', { type: 'button', class: 'btn sm' + (pg ? '' : ' primary'), onclick: function () { openPregrade(c, function (saved) { if (saved) redraw(); }); } },
      icon('camera'), pg ? 'Scan again' : hasPhoto ? 'Scan the photos' : 'Open the scanner');
    var head = h('div', { class: 'section-head' }, h('h3', { text: 'Pre-grade scan' }), h('span', { class: 'note', text: pg ? 'Scanned ' + fmtDate(pg.at) : 'Works from your photos' }));
    if (!pg) {
      return h('div', { class: 'section' }, head,
        h('p', { class: 'note', style: 'margin:0 0 10px', text: (hasPhoto ? '' : 'This card has no photo yet: add one here or in the scanner. ') + 'The scanner flattens the front and back photos, measures centering against PSA\'s limits, checks corners and edges for wear, and gives a low, mid and high grade with the chance of each.' }),
        h('div', { class: 'btn-row' }, btn));
    }
    var pct = function (v) { return Math.round((v || 0) * 100) + '%'; };
    var facts = ['Confidence ' + pct(pg.conf) + ' · chance of a 10: ' + pct(pg.odds['10']) + ' · of a 9: ' + pct(pg.odds['9'])];
    if (pg.front) facts.push('Front centering ' + cenText(pg.front));
    if (pg.back) facts.push('Back centering ' + cenText(pg.back));
    (pg.drivers || []).forEach(function (d) { facts.push(d); });
    var pm = pregradeMath(c, pg), mathEl;
    if (pm && pm.m.verdict) {
      var m = pm.m;
      var fill = pm.filled.length ? ' No saved price for ' + pm.filled.map(function (g) { return g === '7' ? 'PSA 7 or lower' : 'PSA ' + g; }).join(' or ') + ', so '
        + [pm.filled.indexOf('8') >= 0 ? 'PSA 8 counts at the raw price' : '', pm.filled.indexOf('7') >= 0 ? 'PSA 7 or lower at three quarters of it' : ''].filter(Boolean).join(' and ') + '.' : '';
      mathEl = h('div', { class: 'value-box', style: 'margin:0 0 12px' },
        h('strong', { class: m.net >= 0 ? 'gain' : 'loss', text: { grade: 'Worth grading', maybe: 'Borderline', skip: 'Probably not worth grading' }[m.verdict] }),
        h('p', { style: 'margin:4px 0 0', text: 'With these chances it is worth ' + money(m.ev) + ' graded, on average: ' + money(m.net, { sign: true }) + ' compared with keeping it raw at ' + money(pm.raw.v) + ', after ' + money(pm.fees) + ' in grading and shipping.'
          + (m.need10 == null ? '' : m.need10 <= 0 ? ' It pays even without a 10.' : m.need10 >= 1 ? ' It does not pay even with a 10.' : ' It pays if the chance of a 10 is above ' + Math.round(m.need10 * 100) + '%.') }),
        h('p', { class: 'note', style: 'margin:4px 0 0', text: 'Raw ' + money(pm.raw.v) + ' (' + priceSrc(pm.raw) + '), PSA 9 ' + money(pm.nine.v) + ' (' + priceSrc(pm.nine) + '), PSA 10 ' + money(pm.ten.v) + ' (' + priceSrc(pm.ten) + ').' + fill
          + (S.ai && !c.grader ? ' Fees are the ones set in Should I grade it?' : '') }));
    } else {
      mathEl = h('p', { class: 'note', style: 'margin:0 0 12px', text: 'Save the raw value and PSA 9 and 10 prices on this card ' + (S.ai ? '(Should I grade it? finds them) ' : '') + 'to see whether grading pays with these chances.' });
    }
    return h('div', { class: 'section' }, head,
      h('div', { class: 'pg-trio' }, [['Low', pg.lo], ['Mid · most likely', pg.mid, 'mid'], ['High', pg.hi]].map(function (x) {
        return h('div', { class: x[2] || null }, h('small', { text: x[0] }), h('b', { class: 'num', text: String(x[1]) }));
      })),
      h('ul', { class: 'pg-facts' }, facts.map(function (t) { return h('li', { text: t }); })),
      pg.ai ? h('p', { class: 'note', style: 'margin:-4px 0 12px', text: 'Claude\'s look at the photos: ' + pg.ai }) : null,
      mathEl,
      h('div', { class: 'btn-row' }, btn),
      h('p', { class: 'note', style: 'margin:8px 0 0', text: 'An estimate from photos, not a PSA grade. Fine scratches, print lines and dents often only show in hand.' }));
  }
  async function cardPhotoFile(c, back) {
    var src = photoSrc(c, back);
    if (!src || /^https?:/.test(src)) return null;
    try {
      var b = await (await fetch(src)).blob();
      if (!b || !b.size) return null;
      return new File([b], (back ? 'back' : 'front') + '.jpg', { type: b.type || 'image/jpeg' });
    } catch (e) { return null; }
  }
  async function savePregrade(c, r, photos) {
    var pg = cleanPregrade(Object.assign({}, r, { at: TL.today() }));
    if (!pg) throw new Error('The scan result could not be read.');
    var cur = findCard(c.id) || c;
    var n = Object.assign({}, cur, { pregrade: pg, upd: nowIso() }), newPics = 0;
    var sides = [['front', false], ['back', true]];
    for (var i = 0; i < sides.length; i++) {
      var f = photos && photos[sides[i][0]];
      if (!(f instanceof Blob) || !f.size) continue;
      var fields = await storePhoto(f, sides[i][1]);
      Object.assign(n, fields);
      Object.keys(fields).forEach(function (k) { if (fields[k] == null) delete n[k]; });
      newPics++;
    }
    await saveCard(n);
    toast(newPics ? 'Pre-grade and new ' + (newPics === 2 ? 'photos' : 'photo') + ' saved to the card.' : 'Pre-grade saved to the card.');
  }
  var pgOpen = false;
  function openPregrade(c, onDone) {
    if (pgOpen) return;
    pgOpen = true;
    var saved = false, aiCtl = {};
    var frame = h('iframe', { src: 'pregrade.html#embed', title: 'Pre-grade scanner' });
    var wait = h('div', { class: 'pg-wait' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('p', { text: 'Opening the scanner…' }));
    var d = h('dialog', { class: 'pg-dlg', 'aria-label': 'Pre-grade scan' }, wait, frame);
    function post(m) { try { frame.contentWindow.postMessage(m, '*'); } catch (e) { /* frame gone */ } }
    async function onMsg(e) {
      if (!frame.contentWindow || e.source !== frame.contentWindow) return;
      var m = e.data || {};
      if (m.type === 'pg:ready') {
        var cur = findCard(c.id) || c;
        var files = await Promise.all([cardPhotoFile(cur, false), cardPhotoFile(cur, true)]);
        if (wait.parentNode) wait.parentNode.removeChild(wait);
        post({ type: 'pg:init', title: TL.cardTitle(cur), front: files[0], back: files[1], theme: document.documentElement.getAttribute('data-theme') || '',
          ai: S.ai && S.aiImages ? { max: S.aiMax || 1 } : null, history: cur.pregrade && cur.pregrade.history || '' });
      } else if (m.type === 'pg:ai') {
        if (!S.ai) { post({ type: 'pg:ai-res', id: m.id, error: { code: 'sampling_disabled' } }); return; }
        var ctl = aiCtl[m.id] = new AbortController();
        try {
          var res = await S.ai.json(String(m.prompt || ''), { images: Array.isArray(m.images) ? m.images.slice(0, S.aiMax || 1) : undefined, signal: ctl.signal, modelTier: 'default' });
          post({ type: 'pg:ai-res', id: m.id, result: res });
        } catch (err) {
          post({ type: 'pg:ai-res', id: m.id, error: { code: err && err.code || 'error', reason: err && err.reason || '' } });
        } finally { delete aiCtl[m.id]; }
      } else if (m.type === 'pg:ai-cancel') {
        if (aiCtl[m.id]) aiCtl[m.id].abort();
      } else if (m.type === 'pg:save') {
        try { await savePregrade(c, m.result, m.photos); saved = true; d.close(); }
        catch (err) { post({ type: 'pg:error', text: err && err.message ? err.message : 'Could not save. Try again.' }); }
      } else if (m.type === 'pg:close') d.close();
    }
    d.addEventListener('close', function () {
      window.removeEventListener('message', onMsg);
      Object.keys(aiCtl).forEach(function (k) { aiCtl[k].abort(); });
      if (d.parentNode) d.parentNode.removeChild(d);
      pgOpen = false;
      if (onDone) onDone(saved);
    });
    window.addEventListener('message', onMsg);
    document.body.appendChild(d);
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
  }

  async function gradeCheck(c, box) {""")

open('index.html','w').write(src)
print('ok', len(src))
