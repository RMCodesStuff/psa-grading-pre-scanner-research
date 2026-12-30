src=open('index.live2.html').read()
ck=open('2-ck.js').read()
def rep(old,new,count=1):
    global src
    n=src.count(old)
    assert n==count,(n,old[:100])
    src=src.replace(old,new)
# nav
rep("""        <a href="#add" data-view="add"><svg class="ic"><use href="#i-plus"/></svg>Add cards</a>
""","""        <a href="#add" data-view="add"><svg class="ic"><use href="#i-plus"/></svg>Add cards</a>
        <a href="#check" data-view="check"><svg class="ic"><use href="#i-search"/></svg>Check a listing</a>
""")
rep("""    <a href="#add" data-view="add" class="dock-add"><span class="dock-add-btn"><svg class="ic"><use href="#i-camera"/></svg></span><span>Add</span></a>
""","""    <a href="#add" data-view="add" class="dock-add"><span class="dock-add-btn"><svg class="ic"><use href="#i-camera"/></svg></span><span>Add</span></a>
    <a href="#check" data-view="check"><svg class="ic"><use href="#i-search"/></svg><span>Check</span></a>
""")
rep("grid-template-columns: repeat(6, minmax(0, 1fr)); position: fixed;","grid-template-columns: repeat(7, minmax(0, 1fr)); position: fixed;")
# routing
rep("var VIEWS = ['vault', 'collection', 'pnl', 'add', 'sets', 'wants'];","var VIEWS = ['vault', 'collection', 'pnl', 'add', 'check', 'sets', 'wants'];")
rep("var fn = { vault: viewVault, collection: viewCollection, pnl: viewPnl, add: viewAdd, sets: viewSets, wants: viewWants }[view];",
    "var fn = { vault: viewVault, collection: viewCollection, pnl: viewPnl, add: viewAdd, check: viewCheck, sets: viewSets, wants: viewWants }[view];")
rep("""    S.store.watch('sets', function (list) { S.lists = list; if (S.ready && (mounted === 'sets' || mounted === 'collection')) refresh(); }, function () {});""",
"""    S.store.watch('sets', function (list) { S.lists = list; if (S.ready && (mounted === 'sets' || mounted === 'collection')) refresh(); }, function () {});
    S.store.watch('deals', function (list) { S.deals = list; if (S.ready && mounted === 'check') refresh(); }, function () {});""")
# openPregrade: files, title, save label and a callback instead of saving to a card
rep("""  function openPregrade(c, onDone) {
    if (pgOpen) return;""","""  function openPregrade(c, onDone, opts) {
    opts = opts || {};
    if (pgOpen) return;""")
rep("""        var cur = findCard(c.id) || c;
        var files = await Promise.all([cardPhotoFile(cur, false), cardPhotoFile(cur, true)]);
        if (wait.parentNode) wait.parentNode.removeChild(wait);
        post({ type: 'pg:init', title: TL.cardTitle(cur), front: files[0], back: files[1], theme: document.documentElement.getAttribute('data-theme') || '',
          ai: S.ai && S.aiImages ? { max: S.aiMax || 1 } : null, history: cur.pregrade && cur.pregrade.history || '' });""",
"""        var cur = findCard(c.id) || c;
        var files = opts.files ? [opts.files.front || null, opts.files.back || null] : await Promise.all([cardPhotoFile(cur, false), cardPhotoFile(cur, true)]);
        if (wait.parentNode) wait.parentNode.removeChild(wait);
        post({ type: 'pg:init', title: opts.title || TL.cardTitle(cur), front: files[0], back: files[1], theme: document.documentElement.getAttribute('data-theme') || '',
          ai: S.ai && S.aiImages ? { max: S.aiMax || 1 } : null, history: opts.history || cur.pregrade && cur.pregrade.history || '', saveLabel: opts.saveLabel || '' });""")
rep("""        try { await savePregrade(c, m.result, m.photos); saved = true; d.close(); }""",
"""        try { if (opts.onResult) await opts.onResult(m.result, m.photos); else await savePregrade(c, m.result, m.photos); saved = true; d.close(); }""")
# the checker itself, before the want list
rep("""  function viewWants(main) {""", ck + """  function viewWants(main) {""")
# styles
css = """
/* check a listing */
.ck-drop { display: grid; justify-items: center; gap: 6px; padding: 26px 16px; border: 1.5px dashed var(--line); border-radius: var(--r); background: var(--surface); text-align: center; cursor: pointer; }
.ck-drop.over, .ck-drop:hover { border-color: var(--accent); background: var(--accent-soft); }
.ck-drop .ic { width: 26px; height: 26px; color: var(--muted); }
.ck-thumbs { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 10px; }
.ck-thumbs li { display: grid; gap: 6px; padding: 6px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.ck-thumbs li.role-front, .ck-thumbs li.role-back { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.ck-thumbs img { width: 100%; aspect-ratio: 3 / 4; object-fit: contain; background: var(--surface-2); border-radius: 6px; }
.ck-thumbs select.input { min-height: 32px; padding: 4px 8px; font-size: 13px; }
.ck-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 10px; }
.ck-grid .field.wide { grid-column: span 2; }
.ck-grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; flex: 1; min-width: 240px; }
.ck-row { display: flex; flex-wrap: wrap; align-items: end; gap: 10px 16px; margin-top: 10px; }
.ck-check { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; min-height: 40px; }
.ck-flags { margin: 10px 0 0; padding-left: 18px; color: var(--loss); font-size: 14px; }
.ck-status { margin: 14px 0 0; }
.ck-bigs { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin-top: 14px; }
.ck-big { display: grid; gap: 2px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--r); background: var(--surface); }
.ck-big span { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.ck-big b { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
.ck-big small { color: var(--muted); font-size: 12.5px; }
.ck-big.main { border-color: var(--accent); box-shadow: inset 0 -4px 0 var(--accent); }
.ck-verdict { margin: 14px 0 0; font-weight: 600; }
.ck-deals { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.ck-deal { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.ck-deal.on { border-color: var(--accent); }
.ck-deal img, .ck-deal .ck-ph { width: 48px; height: 66px; object-fit: cover; border-radius: 5px; background: var(--surface-2); }
.ck-deal-t { display: grid; gap: 2px; min-width: 0; }
.ck-deal-t b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 560px) { .ck-deal { grid-template-columns: 44px minmax(0, 1fr); } .ck-deal .btn-row { grid-column: 1 / -1; } .ck-grid .field.wide { grid-column: auto; } .ck-big b { font-size: 24px; } }
"""
rep(""".grade-table { width: 100%; border-collapse: collapse;""", css.strip()+"\n"+""".grade-table { width: 100%; border-collapse: collapse;""")
open('index.html','w').write(src)
print('ok',len(src))
