"""Legge i fili dello schema KiCad e li raggruppa per rete (segnale), per poterli toccare
nella scheda «Circuito scheda» dell'emulatore.

    reti(file.kicad_sch, netlist.net) -> {'reti': {nome: {'s': [[x1,y1,x2,y2],...], 'p': [[ref,pin,funzione],...]}},
                                          'bus': [{'n': nome, 'm': [membri], 's': [...]}]}

Le coordinate sono quelle del foglio (mm), le stesse dello schema esportato in SVG.
I nomi vengono dalla netlist di KiCad (kicad-cli sch export netlist), senza la «/» iniziale.
"""
import math, re

TOK = re.compile(r'\s*(?:(\()|(\))|("(?:[^"\\]|\\.)*")|([^\s()"]+))', re.S)


def parse(text):
    stack = [[]]
    for m in TOK.finditer(text):
        o, c, s, a = m.groups()
        if o: stack.append([])
        elif c: x = stack.pop(); stack[-1].append(x)
        elif s is not None: stack[-1].append(s[1:-1].replace('\\"', '"').replace('\\\\', '\\'))
        else: stack[-1].append(a)
    return stack[0]


def find(x, k): return [e for e in x if isinstance(e, list) and e and e[0] == k]


def find1(x, k):
    r = find(x, k); return r[0] if r else None


def P(x, y): return (round(float(x), 2), round(float(y), 2))


def pin_lib(sym, unit):
    out = []
    for sub in find(sym, 'symbol'):
        m = re.search(r'_(\d+)_(\d+)$', sub[1])
        u, st = int(m.group(1)), int(m.group(2))
        if u not in (0, unit) or st not in (0, 1): continue
        for p in find(sub, 'pin'):
            a = find1(p, 'at')
            out.append((find1(p, 'number')[1], float(a[1]), float(a[2])))
    return out


def netlist(path):
    d = parse(open(path).read())[0]
    pin2net, pins = {}, {}
    for n in find(find1(d, 'nets'), 'net'):
        nome = find1(n, 'name')[1].lstrip('/')
        for x in find(n, 'node'):
            ref, pin = find1(x, 'ref')[1], find1(x, 'pin')[1]
            fn = find1(x, 'pinfunction'); fn = fn[1] if fn else ''
            pin2net[(ref, pin)] = nome
            pins.setdefault(nome, []).append([ref, pin, fn])
    return pin2net, pins


def sul_tratto(p, a, b):
    """p sta dentro il tratto a-b (esclusi gli estremi)?"""
    if a[0] == b[0] == p[0]: return min(a[1], b[1]) < p[1] < max(a[1], b[1])
    if a[1] == b[1] == p[1]: return min(a[0], b[0]) < p[0] < max(a[0], b[0])
    return False


def gruppi(tratti):
    """unisce i tratti che si toccano (estremo con estremo, o estremo a meta' di un altro)"""
    padre = list(range(len(tratti)))
    def radice(i):
        while padre[i] != i: padre[i] = padre[padre[i]]; i = padre[i]
        return i
    def unisci(i, j): padre[radice(i)] = radice(j)
    per_punto = {}
    for i, (a, b) in enumerate(tratti):
        for p in (a, b): per_punto.setdefault(p, []).append(i)
    for lst in per_punto.values():
        for j in lst[1:]: unisci(lst[0], j)
    for p, lst in per_punto.items():
        for k, (a, b) in enumerate(tratti):
            if sul_tratto(p, a, b): unisci(lst[0], k)
    g = {}
    for i in range(len(tratti)): g.setdefault(radice(i), []).append(i)
    return list(g.values())


def reti(sch, net):
    doc = parse(open(sch).read())[0]
    libs = {s[1]: s for s in find(find1(doc, 'lib_symbols'), 'symbol')}
    pin2net, pins = netlist(net)
    fili, bus = [], []
    for e in doc:
        if isinstance(e, list) and e and e[0] in ('wire', 'bus'):
            a, b = [P(q[1], q[2]) for q in find(find1(e, 'pts'), 'xy')]
            (fili if e[0] == 'wire' else bus).append((a, b))
    ingressi = []
    for e in find(doc, 'bus_entry'):
        a = find1(e, 'at'); s = find1(e, 'size')
        ingressi.append((P(a[1], a[2]), P(float(a[1]) + float(s[1]), float(a[2]) + float(s[2]))))
    # nome della rete in un punto: piedini dei componenti, simboli di alimentazione, etichette
    nomi = {}
    for s in find(doc, 'symbol'):
        prop = {p[1]: p[2] for p in find(s, 'property')}
        ref = prop.get('Reference', '')
        if ref.startswith('#FLG'): continue
        unit = int(find1(s, 'unit')[1]) if find1(s, 'unit') else 1
        at = find1(s, 'at'); X, Y = float(at[1]), float(at[2]); rot = float(at[3]) if len(at) > 3 else 0
        mir = find1(s, 'mirror'); mir = mir[1] if mir else None
        th = math.radians(rot); co, si = math.cos(th), math.sin(th)
        for num, px, py in pin_lib(libs[find1(s, 'lib_id')[1]], unit):
            x, y = px, -py
            if mir == 'x': y = -y
            if mir == 'y': x = -x
            x, y = x * co + y * si, -x * si + y * co
            p = P(X + x, Y + y)
            if ref.startswith('#PWR'): nomi.setdefault(p, prop['Value'])
            elif (ref, num) in pin2net: nomi.setdefault(p, pin2net[(ref, num)])
    for e in find(doc, 'label'):
        a = find1(e, 'at'); nomi.setdefault(P(a[1], a[2]), e[1])
    out = {}
    for g in gruppi(fili):
        nome = None
        for i in g:
            for p in fili[i]:
                if p in nomi: nome = nomi[p]; break
            if not nome:
                for p, n in nomi.items():
                    if sul_tratto(p, *fili[i]): nome = n; break
            if nome: break
        if not nome: continue
        punti = {p for i in g for p in fili[i]}
        seg = [list(fili[i][0] + fili[i][1]) for i in g]
        seg += [list(a + b) for a, b in ingressi if a in punti]
        out.setdefault(nome, {'s': [], 'p': pins.get(nome, [])})['s'] += seg
    # bus: nome dall'etichetta che sta sopra (A[0..15], D[0..7], {SEG_A SEG_B ...})
    lb = [(P(find1(e, 'at')[1], find1(e, 'at')[2]), e[1]) for e in find(doc, 'label') if '[' in e[1] or '{' in e[1]]
    ob = []
    for g in gruppi(bus):
        nome = None
        for p, n in lb:
            if any(p in bus[i] or sul_tratto(p, *bus[i]) for i in g): nome = n; break
        if not nome: continue
        m = re.match(r'^(\w*)\[(\d+)\.\.(\d+)\]$', nome)
        membri = ['%s%d' % (m.group(1), k) for k in range(int(m.group(2)), int(m.group(3)) + 1)] if m else \
            re.findall(r'[^\s{}]+', nome.split('{', 1)[1]) if '{' in nome else []
        punti = {p for i in g for p in bus[i]}
        seg = [list(bus[i][0] + bus[i][1]) for i in g]
        ob.append({'n': nome, 'm': membri, 's': seg})
    # stesso bus disegnato in piu' pezzi: un solo elemento
    uniti = {}
    for b in ob:
        if b['n'] in uniti: uniti[b['n']]['s'] += b['s']
        else: uniti[b['n']] = b
    # reti senza fili (solo alimentazione o un solo piedino): restano senza tratti
    return {'reti': out, 'bus': list(uniti.values())}


if __name__ == '__main__':
    import sys, json
    r = reti(sys.argv[1], sys.argv[2])
    print(len(r['reti']), 'reti', sum(len(v['s']) for v in r['reti'].values()), 'tratti;', [(b['n'], len(b['s'])) for b in r['bus']])
    print(sorted(r['reti'])[:200])
