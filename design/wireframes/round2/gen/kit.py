import sys; sys.exit("Stale since 6 Dec 2026. The HTML files are the source. Do not run.")
from gen import *
L = lambda s: f'  <div class="kit-label">{s}</div>'
N = lambda s: f'  <p class="kit-note">{s}</p>'
b = []
b += [L('1. Frame'), N('Status bar, top bar (.topbar), breadcrumb (.crumbs), scroll area (.body), optional sticky foot (.foot), bottom nav (.nav). All are direct children of body.screen. Breadcrumb variants:')]
b += ['<div style="margin:0 -8px">' + crumbs(['Me','Appachan','Achachan']) + crumbs(['Me','...','Achachan','Annu Chechi']) + '</div>']

b += [L('2. PersonCard (.person)'), N('Fixed order: photo, called name, You call, relationship to me. Whole card is one target.')]
b += [person('J','Josekutty','You call him <b>Achachan</b>',"Dad's eldest brother")]
b += [N('In memory: tag on the relationship line. Photo is never greyed.'), person('I','Ittoop','You call him <b>Appachan</b>',"Dad's father", mem=True)]
b += [N('Placeholder (.is-placeholder): dashed avatar, inline action.'), person('','Name not added','You call her <b>Ammachi</b>',"Dad's mother", mem=True, ph=True, action='Add her name')]
b += [N('Not sure (.p-call.unsure): never guess a term.'), '''  <div class="person" role="button">
    <span class="avatar">G</span>
    <div class="p-text">
      <div class="p-name">Georgekutty</div>
      <div class="p-call unsure">Achachan or Kochachan? <a>Add birth order</a></div>
      <div class="p-rel"><span>Dad's brother</span></div>
    </div>
  </div>''']
b += [N('New (.is-new): 3px border and NEW tag.'), person('C','Chikku','You call him <b>Chikku</b>',"Annu Chechi's younger son, age 5", cls='is-new', extra='\n      <span class="tag new">New</span>')]

b += [L('3. FocusCard (.focus)'), N('Inverse, full bleed, top of a re-centred view. One action only.')]
b += [focus('L','Lissy','You call her <b>Valiyamma</b>',"Achachan's wife", legal='Lissy Jose', tags=['Married in, from the Chiramel family'])]

b += [L('4. Section headers (.sec-head)')]
b += [sec('Her children'), sec("Dad's side", 'See all (6)'),
      '  <div class="sec-head is-collapsed"><h2>Her birth family (Chiramel), 2 people</h2><a class="link">Show <span class="ico sm ico-down"></span></a></div>',
      '  <div class="sec-head is-collapsed"><h2>Her birth family (Chiramel), 2 people</h2><a class="link">Hide <span class="ico sm ico-up"></span></a></div>']

b += [L('5. Household card on Home (.house)'), N('Title, couple as full rows, children in a HouseholdStrip.')]
b += [house([person('J','Josekutty','You call him <b>Achachan</b>',"Dad's eldest brother"),
             person('L','Lissy','You call her <b>Valiyamma</b>',"Achachan's wife")],
            strip('Children', [mini('A','Annu','Annu Chechi'), mini('A','Appu','Appu Chettan')]),
            title="Achachan's family", link='See all (7)')]

b += [L('6. Household card on a re-centred view'), N('Head row, then a strip of the spouse and children. Mini card: name, what you call them if different, short role.')]
b += [house([person('A','Annu','You call her <b>Annu Chechi</b>','Your cousin')],
            strip("Annu Chechi's family", [mini('B','Bibin','Bibin Chettan','husband'), mini('K','Kunjoottan',None,'son, age 8'), mini('C','Chikku',None,'son, age 5')]))]

b += [L('7. HouseholdStrip with peek and See all (.strip, .mini)'), N('Up to 3 people fit with no scrolling. At 4 or more add .scrolls: the next card peeks. Cap of 6, then a See all card. The header link repeats See all.')]
b += [house([person('M','Mathaikutty','You call him <b>Valiyachan</b>',"Appachan's brother")],
            strip("Valiyachan's family", [mini('R','Rosamma','Valiyammachi','wife'), mini('B','Baby',None,'son'), mini('S','Saly',None,'daughter'), mini('T','Tomy',None,'son'), mini('J','Jessy',None,'daughter'), mini('B','Biju',None,'son'), '      <a class="mini see-all">See all (8)</a>'], link='See all (8)', cls='scrolls'))]

b += [L('8. Strip reflowed (.strip.reflow)'), N('At 150% text and above, and for screen readers, the strip is a plain vertical list.')]
b += [house([person('A','Annu','You call her <b>Annu Chechi</b>','Your cousin')],
            strip("Annu Chechi's family", [mini('B','Bibin','Bibin Chettan','husband'), mini('K','Kunjoottan',None,'son, age 8'), mini('C','Chikku',None,'son, age 5')], cls='reflow'))]

b += [L('9. Search'), N('Search button on Home (.search-btn):'),
 '  <a class="search-btn"><span class="ico ico-search"></span>Search by name or relation</a>',
 N('Search field with Speak (.search-field, .speak). Goes in .topbar.has-search:'),
 '  <div class="search-field"><span class="ico ico-search"></span><span class="q caret">annu</span><a class="speak"><span class="ico ico-mic"></span>Speak</a></div>',
 N('Group header (.group-head) and result row (.result). The matched line shows only for a legal-name match.'),
 '  <div class="group-head">Names</div>',
 '''  <a class="result">
    <span class="avatar">A</span>
    <div class="p-text">
      <div class="p-name">Annu</div>
      <div class="p-call">You call her <b>Annu Chechi</b></div>
      <div class="p-rel"><span>Your cousin. Achachan's daughter</span></div>
      <div class="p-match">matched: <b>Ann Mary</b> Jose</div>
    </div>
  </a>''',
 '  <p class="cant-find" style="padding:16px 0">Can\'t find them? <a>Add a person</a></p>']

b += [L('10. Section card for Details (.sect-card)'), N('Simple-style. EDIT on a set row, + ADD on an empty row.'),
'''  <section class="sect-card">
    <div class="sect-title"><h3>Names</h3></div>
    <div class="row"><div class="r-text"><div class="r-label">Called name</div><div class="r-value">Kunjoottan</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Full name</div><div class="r-value">Aaron Bibin</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Birthday</div><div class="r-value is-empty">Not added</div></div><a class="act">+ Add</a></div>
  </section>''',
N('Path list (.steps) for "How you are related":'),
'''  <section class="sect-card">
    <div class="sect-title"><h3>How you are related</h3></div>
    <ol class="steps">
      <li><span class="n">1</span><span>Your father, <a>Appa</a></span></li>
      <li><span class="n">2</span><span>his brother, <a>Achachan</a></span></li>
    </ol>
  </section>''']

b += [L('11. Buttons'), N('One .btn.primary per screen. 56 high.'),
 '  <a class="btn primary">Save</a>', '<div style="height:8px"></div>',
 '  <a class="btn secondary">Add to Annu Chechi\'s family</a>', '<div style="height:8px"></div>',
 '  <a class="btn text">Text button</a>',
 '  <a class="danger-link">Remove this person</a>',
 '  <div class="kit-inv"><a class="btn secondary" style="background:#000;color:#fff;border-color:#fff">View details (on FocusCard)</a></div>']

b += [L('12. Tags (.tag)'),
 '  <p style="margin:0 8px;line-height:2"><span class="tag">In memory</span> &nbsp; <span class="tag">Married in, from the Chiramel family</span> &nbsp; <span class="tag new">New</span></p>']

b += [L('13. Avatars (.avatar)'), N('Initials on grey, or dashed silhouette for a missing photo. Sizes: 56, .md 64, .lg 88.'),
 '  <p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 8px">' + avatar('A') + avatar('A','md') + avatar('A','lg') + avatar('',ph=True) + avatar('','md',True) + '</p>']

b += [L('14. Form fields (.field, .input)'),
'''  <div class="photo-add"><span class="avatar lg placeholder"></span><a class="btn secondary small" style="width:auto"><span class="ico ico-camera"></span>Add photo</a></div>
  <div class="field"><label>Called name</label><div class="input is-focus">Chikku</div><div class="hint">The name the family uses.</div></div>
  <div class="field"><label>Full name <span class="opt">(optional)</span></label><div class="input is-empty"></div></div>
  <div class="field has-error"><label>Called name</label><div class="input"></div><div class="error"><span class="ico ico-warn"></span><span>Please enter the name the family uses.</span></div></div>
  <div class="field"><span class="f-label">You will call him</span><div class="input">Chikku <a class="change">Change</a></div></div>''',
 N('Two-option toggles (.toggle). Selected is inverse with a tick.'),
'''  <div class="field"><span class="f-label">How old is he?</span>
    <div class="toggle"><span class="opt-btn on"><span class="ico sm ico-check"></span>Age</span><span class="opt-btn">Date of birth</span></div>
    <div class="input">5</div>
  </div>
  <div class="field"><span class="f-label">Is he with us?</span>
    <div class="toggle"><span class="opt-btn on"><span class="ico sm ico-check"></span>Alive</span><span class="opt-btn">In memory</span></div>
  </div>''']

b += [L('15. Bottom sheet and scrim (.scrim, .sheet)'), N('Both are direct children of body.screen, after the nav. Shown here in a stage box.'),
'''  <div class="kit-stage">
    <div style="padding:16px">''' + person('A','Annu','You call her <b>Annu Chechi</b>','Your cousin') + person('B','Bibin','You call him <b>Bibin Chettan</b>',"Annu Chechi's husband") + '''</div>
    <div class="scrim"></div>
    <div class="sheet">
      <div class="sheet-head"><h2>Add to Annu Chechi's family</h2><a class="close"><span class="ico sm ico-close"></span>Close</a></div>
      <a class="sheet-row"><span class="ico ico-person"></span><span class="s-text">Son</span></a>
      <a class="sheet-row"><span class="ico ico-person"></span><span class="s-text">Daughter</span></a>
      <a class="sheet-row is-current"><span class="ico ico-person"></span><span class="s-text">Current row<span class="s-sub">You are here</span></span></a>
    </div>
  </div>''']

b += [L('16. Lines'), N('Persistent status (.note), empty state (.empty), sync (.sync-line), inline error (.error).'),
 '  <div class="note"><span class="ico ico-check"></span><span>Added Chikku to Annu Chechi\'s family.</span></div>',
 '  <div class="empty">No one from his birth family has been added.<a class="btn secondary small">Add to Bibin Chettan\'s family</a></div>',
 '  <div class="error"><span class="ico ico-warn"></span><span>This date is in the future. Please check it.</span></div>',
 '  <p class="sync-line">Updated 2 days ago. 3 changes waiting to send.</p>']

b += [L('17. Tap marker (.tapped + .tap)'), N('Annotation only, never UI. A numbered black disc and a 3px dashed outline on the element the user taps.'),
 '<div style="height:10px"></div>',
 person('I','Ittoop','You call him <b>Appachan</b>',"Dad's father", mem=True, t=1),
 '<div style="height:10px"></div>',
 house([person('A','Annu','You call her <b>Annu Chechi</b>','Your cousin')],
       strip("Annu Chechi's family", [mini('B','Bibin','Bibin Chettan','husband', t=2), mini('K','Kunjoottan',None,'son, age 8')])),
 '  <div class="kit-inv"><a class="btn secondary tapped" style="background:#000;color:#fff;border-color:#fff">View details<span class="tap" style="background:#fff;color:#000;border-color:#000;box-shadow:0 0 0 2px #fff">3</span></a></div>']

page('00-kit.html', '00 Kit sheet', 'Every component, labelled', topbar("Achachan's family"), '\n'.join(b), crumb=crumbs(['Me','Appachan','Achachan']), height=8600)
