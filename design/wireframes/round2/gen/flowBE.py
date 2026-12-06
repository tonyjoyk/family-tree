import sys; sys.exit("Stale since 6 Dec 2026. The HTML files are the source. Do not run.")
from gen import *
from flowA import C, appa, appachan, achachan, ammayi, kochachan, achachan_strip, appa_strip, ammayi_strip, kochachan_strip, add_btn

def result(ini, name, call, rel, match=None, t=None, mem=False):
    m = f'\n      <div class="p-match">{match}</div>' if match else ''
    tag = ' <span class="tag">In memory</span>' if mem else ''
    return f'''  <a class="result{tcls(t)}">
    {avatar(ini)}
    <div class="p-text">
      <div class="p-name">{name}</div>
      <div class="p-call">{call}</div>
      <div class="p-rel"><span>{rel}</span>{tag}</div>{m}
    </div>{tap(t)}
  </a>'''

def stop(q, caret=True, ph=False):
    cls = 'q ph' if ph else ('q caret' if caret else 'q')
    return f'<header class="topbar has-search"><div class="search-field"><span class="ico ico-search"></span><span class="{cls}">{q}</span><a class="speak"><span class="ico ico-mic"></span>Speak</a></div></header>'

G = lambda s: f'  <div class="group-head">{s}</div>'
def foot(t=None):
    return f'<div class="foot"><p class="cant-find{tcls(t)}" style="padding:8px 0">Can\'t find them? <a>Add a person</a>{tap(t)}</p></div>'
KBD = '<div class="kbd" aria-hidden="true">Keyboard</div>'

r_annu = lambda t=None: result('A','Annu',C('Annu Chechi','her'),"Your cousin. Achachan's daughter", t=t)

# B1
b = [G('Recent'), r_annu(),
     result('J','Josekutty',C('Achachan'),"Dad's eldest brother"),
     result('K','Kunjumol',C('Ammayi','her'),"Dad's younger sister"),
     '  <p class="try-line">Try a name, a word like <b>Ammayi</b>, or a phrase like <b>dad\'s sister</b>.</p>']
page('B1-search-empty.html', 'B1 Search, empty', 'Type a name, what you call them, or a phrase. Or tap Speak',
     stop('Name or relation', ph=True), '\n'.join(b), foot=foot() + '\n' + KBD, navcur=None)

# B2
b = ['  <p class="echo"><b>1 person</b> matches annu.</p>', G('Names'), r_annu(t=1),
     G('Similar names'), result('A','Appu',C('Appu Chettan'),"Your cousin. Achachan's son"),
     result('U','Unni',C('Unni'),"Your cousin. Ammachan's son")]
page('B2-search-annu.html', 'B2 Results for annu', 'Tap Annu. Her family opens (A5) with a new trail: Me, Annu Chechi',
     stop('annu'), '\n'.join(b), foot=foot(), navcur='search')

# B3
b = ['  <p class="echo">Dad\'s brother\'s daughter: <b>2 people</b></p>', G('Relationship'),
     result('A','Annu',C('Annu Chechi','her'),"Your cousin. Achachan's daughter"),
     result('P','Ponnu',C('Ponnu','her'),"Your cousin. Kochachan's daughter"),
     G('Full names'),
     result('K','Kunjoottan',C('Kunjoottan'),"Annu Chechi's elder son, age 8", match='matched: <b>Aaron</b> Bibin') if False else '']
page('B3-search-phrase.html', 'B3 Search by a phrase', 'A phrase finds people by how they are related. It works offline',
     stop("dad's brother's daughter"), '\n'.join(x for x in b[:4]), foot=foot(), navcur='search')

# B4
b = ['  <p class="echo"><b>No one matches shaji.</b></p>', G('Did you mean'),
     result('S','Shaju',C('Shaju'),"Valiyamma's brother. Chiramel family"),
     '  <p class="try-line">You can also try what you call them, or a phrase like <b>mom\'s brother</b>.</p>']
page('B4-search-no-results.html', 'B4 No results', 'Adding always starts from a search. Tap Add a person (D1)',
     stop('shaji'), '\n'.join(b), foot=foot(t=1), navcur='search')

# E1 Ammachi placeholder
b = [focus('','Name not added',C('Ammachi','her'),"Dad's mother", mem=True, ph=True, button='Add her name', t=1)]
b += [sec('Her husband'), appachan()]
b += [sec('Her children'), house([achachan()], achachan_strip), house([appa()], appa_strip), house([ammayi()], ammayi_strip), house([kochachan()], kochachan_strip)]
b += [add_btn('Ammachi')]
page('E1-ammachi-placeholder.html', 'E1 Placeholder: Ammachi', 'She has a place and a word, but no name yet. Tap Add her name',
     topbar("Ammachi's family"), '\n'.join(b), crumb=crumbs(['Me','Ammachi']))

# E2 Appa details, in memory
def row(label, value, act='Edit', empty=False):
    a = f'<a class="act">{act}</a>' if act else ''
    e = ' is-empty' if empty else ''
    return f'    <div class="row"><div class="r-text"><div class="r-label">{label}</div><div class="r-value{e}">{value}</div></div>{a}</div>'
def card(title, rows):
    return f'  <section class="sect-card">\n    <div class="sect-title"><h3>{title}</h3></div>\n' + '\n'.join(rows) + '\n  </section>'
b = [focus('J','Joymon',C('Appa'),'Your father', mem=True, button=None)]
b += [card('Dates', [row('In memory since','12 January 2019'), row('Ormma (day we remember him)','12 January', act=None), row('Born','1958')])]
b += [card('Names', [row('Called name','Joymon'), row('Full name','Joy Antony'), row('You call him','Appa')])]
b += ['''  <section class="sect-card">
    <div class="sect-title"><h3>How you are related</h3></div>
    <ol class="steps">
      <li><span class="n">1</span><span>Your father, <b>Appa</b></span></li>
    </ol>
  </section>''']
b += [card('Family', [row('Born into','The Kokkad family'), row('Parents','Ittoop and Ammachi', act=None), row('Married to','Mini', act=None)])]
b += ['  <a class="danger-link">Remove this person</a>']
page('E2-appa-in-memory.html', 'E2 In memory: Appa, details', 'Never greyed. In memory tag, and an Ormma day in place of a birthday',
     topbar('Joymon'), '\n'.join(b), foot='<div class="foot"><a class="btn primary">Show his family</a></div>', height=1330)

# E3 Dates tab
def drow(ini, date, what, who, term, rel, mem=False):
    tag = ' <span class="tag">In memory</span>' if mem else ''
    return f'''  <a class="result">
    {avatar(ini)}
    <div class="p-text">
      <div class="p-name">{date}</div>
      <div class="d-what">{what}: <b>{who}</b> ({term})</div>
      <div class="p-rel"><span>{rel}</span>{tag}</div>
    </div>
  </a>'''
b = ['  <p class="echo">Coming up, from today, 6 December.</p>',
     G('December'), '  <div class="empty" style="margin-top:8px">No more dates this month.</div>',
     G('January'), drow('J','12 January','Ormma','Joymon','Appa','Your father', mem=True),
     G('March'), drow('I','3 March','Ormma','Ittoop','Appachan',"Dad's father", mem=True),
     G('May'), drow('M','9 May','Birthday','Mini','Amma','Your mother'),
     G('September'), drow('T','21 September','Birthday','Tinu','Tinu','Your younger sister')]
page('E3-dates.html', 'E3 Dates tab', 'Birthdays and Ormma days in date order. Tap a row to open that family',
     topbar('Dates', back=False), '\n'.join(b), navcur='dates')
