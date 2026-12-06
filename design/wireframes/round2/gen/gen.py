import sys; sys.exit("Stale since 6 Dec 2026. The HTML files are the source. Do not run.")
import pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'html'

def tap(n): return f'<span class="tap">{n}</span>' if n else ''
def tcls(n): return ' tapped' if n else ''

def avatar(ini, size='', ph=False):
    c = 'avatar' + (f' {size}' if size else '') + (' placeholder' if ph else '')
    return f'<span class="{c}" aria-hidden="true">{"" if ph else ini}</span>'

def person(ini, name, call, rel, mem=False, t=None, ph=False, action=None, id=None, cls='', extra=''):
    tag = ' <span class="tag">In memory</span>' if mem else ''
    act = f'\n      <a class="p-action">{action}</a>' if action else ''
    idv = f' id="{id}"' if id else ''
    c = 'person' + (' is-placeholder' if ph else '') + (f' {cls}' if cls else '') + tcls(t)
    return f'''  <div class="{c}"{idv} role="button">
    {avatar(ini, ph=ph)}
    <div class="p-text">
      <div class="p-name">{name}</div>
      <div class="p-call">{call}</div>
      <div class="p-rel"><span>{rel}</span>{tag}</div>{extra}{act}
    </div>{tap(t)}
  </div>'''

def mini(ini, name, call=None, rel=None, t=None, ph=False):
    c = f'<span class="m-call">{call}</span>' if call else ''
    r = f'<span class="m-rel">{rel}</span>' if rel else ''
    return f'''      <a class="mini{tcls(t)}">{avatar(ini,'md',ph)}<span class="m-text"><span class="m-name">{name}</span>{c}{r}</span>{tap(t)}</a>'''

def strip(label, minis, link=None, cls=''):
    l = f'<a class="link">{link}</a>' if link else ''
    head = f'    <div class="sub-head">{label}{" " + l if l else ""}</div>\n' if label else ''
    return head + f'    <div class="strip{" "+cls if cls else ""}" role="list">\n' + '\n'.join(minis) + '\n    </div>'

def house(rows, strip_html, title=None, link=None, id=None):
    idv = f' id="{id}"' if id else ''
    t = ''
    if title:
        l = f'<a class="link">{link}</a>' if link else ''
        t = f'    <div class="house-title"><h3>{title}</h3>{l}</div>\n'
    return f'  <section class="house"{idv}>\n{t}' + '\n'.join(rows) + '\n' + strip_html + '\n  </section>'

def sec(title, link=None, id=None):
    l = f'<a class="link">{link}</a>' if link else ''
    idv = f' id="{id}"' if id else ''
    return f'  <div class="sec-head"{idv}><h2>{title}</h2>{l}</div>'

def focus(ini, name, call, rel, legal=None, tags=(), t=None, ph=False, button='View details', mem=False):
    if mem: rel = f'<span>{rel}</span><span class="tag">In memory</span>'
    tg = ''
    if tags:
        tg = '\n    <div class="f-tags">' + ''.join(f'<span class="tag wrap">{x}</span>' for x in tags) + '</div>'
    lg = f'\n        <div class="f-legal">Full name: {legal}</div>' if legal else ''
    b = f'\n    <a class="btn secondary{tcls(t)}">{button}{tap(t)}</a>' if button else ''
    return f'''  <section class="focus{" is-placeholder" if ph else ""}">
    <div class="f-top">
      {avatar(ini,'lg',ph)}
      <div class="f-text">
        <div class="f-name">{name}</div>
        <div class="f-call">{call}</div>
        <div class="f-rel">{rel}</div>{lg}
      </div>
    </div>{tg}{b}
  </section>'''

def crumbs(items, t=None):
    """items: list of labels; '...' renders the overflow button. Last is current."""
    out = []
    for i, x in enumerate(items):
        last = i == len(items) - 1
        if x == '...':
            out.append(f'<a class="crumb more{tcls(t)}" aria-label="How you got here">&hellip;{tap(t)}</a>')
        elif last:
            out.append(f'<span class="crumb current" aria-current="page">{x}</span>')
        else:
            out.append(f'<a class="crumb">{x}</a>')
    return '<nav class="crumbs" aria-label="How you got here">' + '<span class="sep">&rsaquo;</span>'.join(out) + '</nav>'

def nav(current='family'):
    def item(key, ico, label):
        c = ' is-current' if key == current else ''
        return f'<a class="nav-item{c}"><span class="pill"><span class="ico ico-{ico}"></span></span>{label}</a>'
    return '<nav class="nav">' + item('family','family','My family') + item('search','search','Search') + item('dates','dates','Dates') + '</nav>'

STATUS = '<div class="statusbar"><span>9:41</span><span class="sys"><i></i><i></i><i class="full"></i></span></div>'

def topbar(title, back=True, action=None):
    b = '<a class="back"><span class="ico ico-back"></span>Back</a>' if back else ''
    a = f'<a class="top-action">{action}</a>' if action else ''
    return f'<header class="topbar">{b}<h1>{title}</h1>{a}</header>'

def page(fname, title, caption, top, body, crumb='', scroll=None, height=None, cls='', foot='', overlay='', navcur='family'):
    m = ''
    if scroll: m += f'\n<meta name="scroll-to" content="{scroll}">'
    if height: m += f'\n<meta name="screen:height" content="{height}">'
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=375">
<meta name="screen:title" content="{title}">
<meta name="screen:caption" content="{caption}">{m}
<title>{title}</title>
<link rel="stylesheet" href="../kit.css">
</head>
<body class="screen{" "+cls if cls else ""}">
{STATUS}
{top}
{crumb}
<main class="body">
{body}
</main>
{foot}
{nav(navcur) if navcur else ''}
{overlay}
</body>
</html>
'''
    (OUT / fname).write_text(html)
    print('wrote', fname)
