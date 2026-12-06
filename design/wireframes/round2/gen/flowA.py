import sys; sys.exit("Stale since 6 Dec 2026. The HTML files are the source. Do not run.")
from gen import *

C = lambda term, pro='him': f'You call {pro} <b>{term}</b>'
add_btn = lambda who: f'  <div style="height:16px"></div>\n  <a class="btn secondary">Add to {who}\'s family</a>'
collapsed = lambda title, n: f'  <div class="sec-head is-collapsed"><h2>{title}, {n} people</h2><a class="link">Show <span class="ico sm ico-down"></span></a></div>'

# ---- people as PersonCards (viewer = Tony) ----
def appa(**k): return person('J','Joymon',C('Appa'),'Your father', mem=True, **k)
def amma(**k): return person('M','Mini',C('Amma','her'),'Your mother', **k)
def tinu(**k): return person('T','Tinu',C('Tinu','her'),'Your younger sister', **k)
def appachan(**k): return person('I','Ittoop',C('Appachan'),"Dad's father", mem=True, **k)
def ammachi(action='Add her name', **k): return person('','Name not added',C('Ammachi','her'),"Dad's mother", mem=True, ph=True, action=action, **k)
def achachan(**k): return person('J','Josekutty',C('Achachan'),"Dad's eldest brother", **k)
def valiyamma(**k): return person('L','Lissy',C('Valiyamma','her'),"Achachan's wife", **k)
def annu(**k): return person('A','Annu',C('Annu Chechi','her'),'Your cousin', **k)
def appu(**k): return person('A','Appu',C('Appu Chettan'),'Your cousin', **k)
def ammayi(**k): return person('K','Kunjumol',C('Ammayi','her'),"Dad's younger sister", **k)
def kochachan(**k): return person('K','Kunjumon',C('Kochachan'),"Dad's youngest brother", **k)
def bibin(**k): return person('B','Bibin',C('Bibin Chettan'),"Annu Chechi's husband", **k)
def kunj(**k): return person('K','Kunjoottan',C('Kunjoottan'),"Annu Chechi's elder son, age 8", **k)
def chikku(**k): return person('C','Chikku',C('Chikku'),"Annu Chechi's younger son, age 5", **k)

annu_strip = lambda cls='': strip("Annu Chechi's family", [mini('B','Bibin','Bibin Chettan','husband'), mini('K','Kunjoottan',None,'son, age 8'), mini('C','Chikku',None,'son, age 5')], cls=cls)
achachan_strip = strip("Achachan's family", [mini('L','Lissy','Valiyamma','wife'), mini('A','Annu','Annu Chechi','daughter'), mini('A','Appu','Appu Chettan','son')])
appa_strip = strip("Appa's family", [mini('M','Mini','Amma','wife'), mini('T','Tony','You','son'), mini('T','Tinu',None,'daughter')])
ammayi_strip = strip("Ammayi's family", [mini('T','Thomachan',None,'husband'), mini('C','Chinnu','Chinnu Chechi','daughter'), mini('K','Kuttan',None,'son')])
kochachan_strip = strip("Kochachan's family", [mini('S','Sheeba',None,'wife'), mini('P','Ponnu',None,'daughter')])

# ================= A1 / A2 Home =================
def home(t_appachan=None, t_annu=None):
    b = ['  <a class="search-btn"><span class="ico ico-search"></span>Search by name or relation</a>']
    b += [sec('My household'), appa(), amma(), tinu()]
    b += [sec('Grandparents', id='grandparents'), appachan(t=t_appachan), ammachi(),
          person('V','Varkeychan',C('Valiyappachan'),"Mom's father"),
          person('M','Mariakutty',C('Valiyammachi','her'),"Mom's mother")]
    b += [sec("Dad's side", id='dads-side')]
    b += [house([achachan(), valiyamma()],
                strip('Children', [mini('A','Annu','Annu Chechi', t=t_annu), mini('A','Appu','Appu Chettan')]),
                title="Achachan's family", link='See all (7)', id='achachan-house')]
    b += [house([ammayi(), person('T','Thomachan',C('Thomachan'),"Ammayi's husband")],
                strip('Children', [mini('C','Chinnu','Chinnu Chechi'), mini('K','Kuttan')]),
                title="Ammayi's family", link='See all (4)')]
    b += [house([kochachan(), person('S','Sheeba',C('Sheeba','her'),"Kochachan's wife")],
                strip('Children', [mini('P','Ponnu')]),
                title="Kochachan's family", link='See all (3)')]
    b += [sec("Mom's side")]
    b += [house([person('S','Sunny',C('Ammachan'),"Mom's brother")],
                strip('Children', [mini('U','Unni')]),
                title="Ammachan's family", link='See all (2)')]
    b += ['  <div class="sec-head is-collapsed"><h2>Further family, 0 people</h2><a class="link">Show <span class="ico sm ico-down"></span></a></div>']
    b += ['  <p class="sync-line">Updated today. All changes sent.</p>']
    return '\n'.join(b)

page('A1-home.html', 'A1 Home, top', 'Tap Appachan (tap 1)', topbar('My family', back=False), home(t_appachan=1))
page('A2-home-dads-side.html', "A2 Home, at Dad's side", 'Shortcut: tap Annu Chechi here to reach A5 in 1 tap',
     topbar('My family', back=False), home(t_annu=1), scroll='#dads-side')

# ================= A3 Appachan =================
b = [focus('I','Ittoop',C('Appachan'),"Dad's father", legal='Antony Ittoop', mem=True)]
b += [sec('His wife'), ammachi()]
b += [sec('His children', id='kids')]
b += [house([achachan(t=2)], achachan_strip),
      house([appa()], appa_strip),
      house([ammayi()], ammayi_strip),
      house([kochachan()], kochachan_strip)]
b += [add_btn('Appachan')]
page('A3-appachan-family.html', "A3 Appachan's family", 'Tap Achachan (tap 2)', topbar("Appachan's family"), '\n'.join(b), crumb=crumbs(['Me','Appachan']))

# ================= A4 Achachan (and A9 at 200%) =================
def achachan_view(t=None):
    b = [focus('J','Josekutty',C('Achachan'),"Dad's eldest brother", legal='Jose Antony Kokkad')]
    b += ['  <div class="scroll-anchor" id="a4-scroll"></div>', sec('His wife'), valiyamma()]
    b += [sec('His children', id='kids')]
    b += [house([annu(t=t)], annu_strip(), id='annu'), appu()]
    b += [sec('His parents'), appachan(), ammachi(action=None)]
    b += [sec('His brothers and sisters'), house([appa()], appa_strip), house([ammayi()], ammayi_strip), house([kochachan()], kochachan_strip)]
    b += [add_btn('Achachan')]
    return '\n'.join(b)

page('A4-achachan-family.html', "A4 Achachan's family", "Her sons' names show after 2 taps. Tap Annu Chechi for full cards (tap 3)",
     topbar("Achachan's family"), achachan_view(t=3), crumb=crumbs(['Me','Appachan','Achachan']), scroll='#a4-scroll')
page('A9-achachan-family-200.html', "A9 Achachan at 200% text", 'The strip is now a plain list. Nothing scrolls sideways. No name is cut',
     topbar("Achachan's family"), achachan_view(), crumb=crumbs(['Me','Appachan','Achachan']), scroll='#annu', cls='t200', height=1000)

# ================= A5 Annu Chechi =================
b = [focus('A','Annu',C('Annu Chechi','her'),'Your cousin', legal='Ann Mary Jose')]
b += [sec('Her husband'), bibin()]
b += [sec('Her children', id='kids'), kunj(t=4), chikku()]
b += [sec('Her parents'), achachan(), valiyamma()]
b += [sec('Her brothers and sisters'), appu()]
b += [add_btn('Annu Chechi')]
page('A5-annu-chechi-family.html', "A5 Annu Chechi's family", 'The answer: Kunjoottan and Chikku. To go on, tap Kunjoottan (tap 4)',
     topbar("Annu Chechi's family"), '\n'.join(b), crumb=crumbs(['Me','...','Achachan','Annu Chechi']))

# ================= A6 Kunjoottan (leaf) and A8 sheet =================
def kunj_view(t_details=None):
    b = [focus('K','Kunjoottan',C('Kunjoottan'),"Annu Chechi's elder son, age 8", legal='Aaron Bibin', t=t_details)]
    b += [sec('His parents'), bibin(), annu()]
    b += [sec('His brothers and sisters'), chikku()]
    b += [collapsed('His grandparents', 2)]
    b += [add_btn('Kunjoottan')]
    return '\n'.join(b)

page('A6-kunjoottan-family.html', "A6 Kunjoottan's family", 'A child with no household still re-centres. Tap View details (5), or the ... crumb (6)',
     topbar("Kunjoottan's family"), kunj_view(t_details=5), crumb=crumbs(['Me','...','Annu Chechi','Kunjoottan'], t=6))

def srow(ini, term, sub, cur=False):
    c = ' is-current' if cur else ''
    return f'  <a class="sheet-row{c}">{avatar(ini)}<span class="s-text">{term}<span class="s-sub">{sub}</span></span></a>'
sheet = '''<div class="scrim"></div>
<section class="sheet" role="dialog" aria-label="How you got here">
  <div class="sheet-head"><h2>How you got here</h2><a class="close"><span class="ico sm ico-close"></span>Close</a></div>
  <p class="sheet-sub">Tap anyone to go back to their family.</p>
''' + '\n'.join([
    srow('T','Me','Tony'),
    srow('I','Appachan',"Ittoop. Dad's father"),
    srow('J','Achachan',"Josekutty. Dad's eldest brother"),
    srow('A','Annu Chechi','Annu. Your cousin'),
    srow('K','Kunjoottan','You are here', cur=True)]) + '\n</section>'
page('A8-how-you-got-here.html', 'A8 How you got here (sheet)', 'The whole trail as a list. Tap a row to jump back, or Close',
     topbar("Kunjoottan's family"), kunj_view(), crumb=crumbs(['Me','...','Annu Chechi','Kunjoottan']), overlay=sheet)

# ================= A7 Details =================
b = [focus('K','Kunjoottan',C('Kunjoottan'),"Annu Chechi's elder son, age 8", button=None)]
b += ['''  <section class="sect-card">
    <div class="sect-title"><h3>Names</h3></div>
    <div class="row"><div class="r-text"><div class="r-label">Called name</div><div class="r-value">Kunjoottan</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Full name</div><div class="r-value">Aaron Bibin</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">You call him</div><div class="r-value">Kunjoottan (by his name)</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Photo</div><div class="r-value is-empty">Not added</div></div><a class="act">+ Add</a></div>
  </section>
  <section class="sect-card">
    <div class="sect-title"><h3>How you are related</h3></div>
    <ol class="steps">
      <li><span class="n">1</span><span>Your father, <a>Appa</a></span></li>
      <li><span class="n">2</span><span>his eldest brother, <a>Achachan</a></span></li>
      <li><span class="n">3</span><span>his daughter, <a>Annu Chechi</a></span></li>
      <li><span class="n">4</span><span>her elder son, <b>Kunjoottan</b></span></li>
    </ol>
  </section>
  <section class="sect-card">
    <div class="sect-title"><h3>Dates</h3></div>
    <div class="row"><div class="r-text"><div class="r-label">Age</div><div class="r-value">8</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Birthday</div><div class="r-value is-empty">Not added</div></div><a class="act">+ Add</a></div>
  </section>
  <section class="sect-card">
    <div class="sect-title"><h3>Family</h3></div>
    <div class="row"><div class="r-text"><div class="r-label">Born into</div><div class="r-value">The Puthenpurakkal family</div></div><a class="act">Edit</a></div>
    <div class="row"><div class="r-text"><div class="r-label">Parents</div><div class="r-value">Bibin and Annu</div></div></div>
  </section>
  <a class="danger-link">Remove this person</a>''']
page('A7-kunjoottan-details.html', 'A7 Kunjoottan, details', 'EDIT and + ADD live only here. Show his family returns to A6',
     topbar('Kunjoottan'), '\n'.join(b), foot='<div class="foot"><a class="btn primary">Show his family</a></div>', height=1480)
