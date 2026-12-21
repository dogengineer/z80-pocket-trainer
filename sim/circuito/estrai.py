"""Estrae dai file KiCad le posizioni dei componenti (schema e PCB) e il disegno della PCB.
Si lancia dentro il docker di KiCad (serve il modulo pcbnew):
  python3 estrai.py <file.kicad_sch> <file.kicad_pcb> <uscita.json> [sotto]
"""
import re, json, math, sys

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
def num(v): return float(v)

# ------------------------------------------------------------- schema
def punti_lib(sym, unit):
    """punti (coordinate della libreria, y in su) del corpo e dei pin per l'unita' scelta"""
    pts = []
    for sub in find(sym, 'symbol'):
        m = re.search(r'_(\d+)_(\d+)$', sub[1])
        u, st = int(m.group(1)), int(m.group(2))
        if u not in (0, unit) or st not in (0, 1): continue
        for e in sub[2:]:
            if not isinstance(e, list): continue
            k = e[0]
            if k == 'rectangle':
                for t in ('start', 'end'):
                    p = find1(e, t); pts.append((num(p[1]), num(p[2])))
            elif k == 'polyline' or k == 'bezier':
                for p in find(find1(e, 'pts'), 'xy'): pts.append((num(p[1]), num(p[2])))
            elif k == 'circle':
                c = find1(e, 'center'); r = num(find1(e, 'radius')[1])
                pts += [(num(c[1]) - r, num(c[2]) - r), (num(c[1]) + r, num(c[2]) + r)]
            elif k == 'arc':
                for t in ('start', 'mid', 'end'):
                    p = find1(e, t); pts.append((num(p[1]), num(p[2])))
            elif k == 'pin':
                a = find1(e, 'at'); L = num(find1(e, 'length')[1]); ang = math.radians(num(a[3]) if len(a) > 3 else 0)
                x, y = num(a[1]), num(a[2])
                pts += [(x, y), (x + L * math.cos(ang), y + L * math.sin(ang))]
    return pts

def box_schema(sch):
    doc = parse(open(sch).read())[0]
    libs = {s[1]: s for s in find(find1(doc, 'lib_symbols'), 'symbol')}
    res = {}
    for s in find(doc, 'symbol'):
        lid = find1(s, 'lib_id')[1]
        ref = [p[2] for p in find(s, 'property') if p[1] == 'Reference'][0]
        if ref.startswith('#'): continue
        unit = int(find1(s, 'unit')[1]) if find1(s, 'unit') else 1
        at = find1(s, 'at'); X, Y = num(at[1]), num(at[2]); rot = num(at[3]) if len(at) > 3 else 0
        mir = find1(s, 'mirror'); mir = mir[1] if mir else None
        pts = punti_lib(libs[lid], unit)
        if not pts: continue
        th = math.radians(rot); co, si = math.cos(th), math.sin(th)
        q = []
        for px, py in pts:
            x, y = px, -py
            if mir == 'x': y = -y
            if mir == 'y': x = -x
            x, y = x * co + y * si, -x * si + y * co
            q.append((X + x, Y + y))
        xs = [p[0] for p in q]; ys = [p[1] for p in q]
        res.setdefault(ref, []).append([round(min(xs) - 1, 2), round(min(ys) - 1, 2),
                                        round(max(xs) - min(xs) + 2, 2), round(max(ys) - min(ys) + 2, 2)])
    return res

# ------------------------------------------------------------- PCB
def pcb(pcbf, sotto):
    import pcbnew
    to = pcbnew.ToMM
    b = pcbnew.LoadBoard(pcbf)
    lato = pcbnew.B_Cu if sotto else pcbnew.F_Cu
    silk = pcbnew.B_SilkS if sotto else pcbnew.F_SilkS
    r2 = lambda v: round(v, 2)
    out = {'tracce': [], 'via': [], 'piazzole': [], 'serigrafia': [], 'testi': [], 'comp': {}, 'bordo': []}
    bb = b.GetBoardEdgesBoundingBox()
    out['box'] = [r2(to(bb.GetLeft())), r2(to(bb.GetTop())), r2(to(bb.GetWidth())), r2(to(bb.GetHeight()))]
    # bordo: poligono del contorno
    ol = pcbnew.SHAPE_POLY_SET(); b.GetBoardPolygonOutlines(ol)
    o = ol.Outline(0)
    out['bordo'] = [[r2(to(o.CPoint(i).x)), r2(to(o.CPoint(i).y))] for i in range(o.PointCount())]
    for t in b.GetTracks():
        if t.GetClass() == 'PCB_VIA':
            out['via'].append([r2(to(t.GetPosition().x)), r2(to(t.GetPosition().y))]); continue
        l = 0 if t.GetLayer() == lato else 1          # 0 = lato visto, 1 = lato opposto
        out['tracce'].append([l, r2(to(t.GetStart().x)), r2(to(t.GetStart().y)), r2(to(t.GetEnd().x)), r2(to(t.GetEnd().y)), r2(to(t.GetWidth()))])
    for p in b.GetPads():
        sh = p.GetShape()
        forma = {pcbnew.PAD_SHAPE_CIRCLE: 'c', pcbnew.PAD_SHAPE_RECTANGLE: 'r', pcbnew.PAD_SHAPE_OVAL: 'o',
                 pcbnew.PAD_SHAPE_ROUNDRECT: 'q'}.get(sh, 'r')
        sz = p.GetSize(pcbnew.F_Cu) if hasattr(p, 'GetSize') else p.GetSize()
        dr = p.GetDrillSize()
        out['piazzole'].append([p.GetParentFootprint().GetReference(), forma, r2(to(p.GetPosition().x)), r2(to(p.GetPosition().y)),
                                r2(to(sz.x)), r2(to(sz.y)), r2(p.GetOrientationDegrees()), r2(to(dr.x)), r2(to(dr.y)),
                                p.GetNumber(), p.GetNetname()])
    for f in b.GetFootprints():
        ref = f.GetReference()
        # ingombro: piazzole + serigrafia del componente
        xs, ys = [], []
        def aggiungi(bb):
            xs.extend([to(bb.GetLeft()), to(bb.GetRight())]); ys.extend([to(bb.GetTop()), to(bb.GetBottom())])
        for p in f.Pads(): aggiungi(p.GetBoundingBox())
        for g in f.GraphicalItems():
            if isinstance(g, pcbnew.PCB_SHAPE) and g.GetLayer() == silk: aggiungi(g.GetBoundingBox())
        if not xs: aggiungi(f.GetBoundingBox(False))
        out['comp'][ref] = {'box': [r2(min(xs)), r2(min(ys)), r2(max(xs) - min(xs)), r2(max(ys) - min(ys))],
                            'lato': 'B' if f.IsFlipped() else 'F', 'valore': f.GetValue(), 'impronta': f.GetFPIDAsString().split(':')[-1]}
        for g in f.GraphicalItems():
            if isinstance(g, pcbnew.PCB_SHAPE) and g.GetLayer() == silk:
                out['serigrafia'].append(forma_shape(g, to, r2, pcbnew))
            elif isinstance(g, pcbnew.PCB_TEXT) and g.GetLayer() == silk and g.IsVisible():
                out['testi'].append(testo(g, to, r2))
        for fld in (f.Reference(),):
            if fld.GetLayer() == silk and fld.IsVisible(): out['testi'].append(testo(fld, to, r2))
    for d in b.GetDrawings():
        if isinstance(d, pcbnew.PCB_TEXT) and d.GetLayer() == silk: out['testi'].append(testo(d, to, r2))
        elif isinstance(d, pcbnew.PCB_SHAPE) and d.GetLayer() == silk: out['serigrafia'].append(forma_shape(d, to, r2, pcbnew))
    out['serigrafia'] = [s for s in out['serigrafia'] if s]
    return out

def testo(t, to, r2):
    return [t.GetShownText(False), r2(to(t.GetPosition().x)), r2(to(t.GetPosition().y)), r2(to(t.GetTextHeight())),
            r2(t.GetTextAngleDegrees()), {1: 's', 0: 'c', -1: 'c'}.get(0, 'c')]

def forma_shape(g, to, r2, pcbnew):
    w = r2(to(g.GetWidth()))
    s = g.GetShape()
    if s == pcbnew.SHAPE_T_SEGMENT:
        return ['l', w, r2(to(g.GetStart().x)), r2(to(g.GetStart().y)), r2(to(g.GetEnd().x)), r2(to(g.GetEnd().y))]
    if s == pcbnew.SHAPE_T_RECTANGLE:
        return ['r', w, r2(to(g.GetStart().x)), r2(to(g.GetStart().y)), r2(to(g.GetEnd().x)), r2(to(g.GetEnd().y)), 1 if g.IsFilled() else 0]
    if s == pcbnew.SHAPE_T_CIRCLE:
        return ['c', w, r2(to(g.GetCenter().x)), r2(to(g.GetCenter().y)), r2(to(g.GetRadius())), 1 if g.IsFilled() else 0]
    if s == pcbnew.SHAPE_T_ARC:
        return ['a', w, r2(to(g.GetStart().x)), r2(to(g.GetStart().y)), r2(to(g.GetArcMid().x)), r2(to(g.GetArcMid().y)), r2(to(g.GetEnd().x)), r2(to(g.GetEnd().y))]
    if s == pcbnew.SHAPE_T_POLY:
        ps = g.GetPolyShape()
        if ps.OutlineCount() == 0: return None
        o = ps.Outline(0)
        return ['p', w, [[r2(to(o.CPoint(i).x)), r2(to(o.CPoint(i).y))] for i in range(o.PointCount())], 1 if g.IsFilled() else 0]
    return None

if __name__ == '__main__':
    sch, pcbf, uscita = sys.argv[1:4]
    sotto = len(sys.argv) > 4 and sys.argv[4] == 'sotto'
    d = pcb(pcbf, sotto)
    d['schema_box'] = box_schema(sch)
    json.dump(d, open(uscita, 'w'), separators=(',', ':'), ensure_ascii=False)
    print('componenti', len(d['comp']), 'nello schema', len(d['schema_box']))
