#!/usr/bin/env python3
"""Legge z80_pocket_trainer.kicad_pcb e scrive quote_pcb.scad con le posizioni
reali (in mm) dei componenti che servono al case.

Sistema di riferimento del case: origine nell'angolo in basso a sinistra della
PCB vista da sopra, X verso destra, Y verso l'alto (in KiCad Y va verso il basso).

Uso:  python3 case/genera_quote.py   (dalla cartella principale della repo)
"""
import math, re, sys, os

QUI = os.path.dirname(os.path.abspath(__file__))
PCB = os.path.join(QUI, '..', 'z80_pocket_trainer.kicad_pcb')
OUT = os.path.join(QUI, 'quote_pcb.scad')

s = open(PCB, encoding='utf-8').read()

# --- contorno scheda (Edge.Cuts) ---
xs, ys = [], []
for m in re.finditer(r'\(gr_line\s+\(start ([-\d.]+) ([-\d.]+)\)\s+\(end ([-\d.]+) ([-\d.]+)\)[\s\S]{0,200}?\(layer "Edge\.Cuts"\)', s):
    a = list(map(float, m.groups()))
    xs += [a[0], a[2]]; ys += [a[1], a[3]]
X0, X1, Y0, Y1 = min(xs), max(xs), min(ys), max(ys)
LARG, ALT = X1 - X0, Y1 - Y0


def conv(x, y):
    """da coordinate KiCad a coordinate del case"""
    return (round(x - X0, 3), round(Y1 - y, 3))


def footprints():
    out = {}
    starts = [m.start() for m in re.finditer(r'\n\t\(footprint "', s)] + [len(s)]
    for a, b in zip(starts, starts[1:]):
        seg = s[a:b]
        name = re.search(r'\(footprint "([^"]+)"', seg).group(1)
        at = re.search(r'\n\t\t\(at ([-\d.]+) ([-\d.]+)(?: ([-\d.]+))?\)', seg)
        ref = re.search(r'\(property "Reference" "([^"]+)"', seg).group(1)
        fx, fy = float(at.group(1)), float(at.group(2))
        rot = float(at.group(3) or 0)
        out[ref] = dict(name=name, x=fx, y=fy, rot=rot, seg=seg)
    return out


def glob(fp, lx, ly):
    t = math.radians(fp['rot'])
    gx = fp['x'] + lx * math.cos(t) + ly * math.sin(t)
    gy = fp['y'] - lx * math.sin(t) + ly * math.cos(t)
    return gx, gy


def bbox(fp, layer):
    pts = []
    for m in re.finditer(r'\(fp_(?:line|rect)\s+\(start ([-\d.]+) ([-\d.]+)\)\s+\(end ([-\d.]+) ([-\d.]+)\)[\s\S]{0,160}?\(layer "%s"\)' % re.escape(layer), fp['seg']):
        a = list(map(float, m.groups()))
        if m.group(0).startswith('(fp_rect'):
            pts += [(a[0], a[1]), (a[2], a[1]), (a[0], a[3]), (a[2], a[3])]
        else:
            pts += [(a[0], a[1]), (a[2], a[3])]
    for m in re.finditer(r'\(fp_circle\s+\(center ([-\d.]+) ([-\d.]+)\)\s+\(end ([-\d.]+) ([-\d.]+)\)[\s\S]{0,160}?\(layer "%s"\)' % re.escape(layer), fp['seg']):
        cx, cy, ex, ey = map(float, m.groups())
        r = math.hypot(ex - cx, ey - cy)
        pts += [(cx - r, cy - r), (cx + r, cy + r), (cx - r, cy + r), (cx + r, cy - r)]
    if not pts:
        return None
    g = [conv(*glob(fp, *p)) for p in pts]
    return [round(min(p[0] for p in g), 3), round(min(p[1] for p in g), 3),
            round(max(p[0] for p in g), 3), round(max(p[1] for p in g), 3)]


def centro(fp, lx=0, ly=0):
    return list(conv(*glob(fp, lx, ly)))


fps = footprints()
L = []
w = L.append
w('// GENERATO da genera_quote.py partendo da z80_pocket_trainer.kicad_pcb: non modificare a mano.')
w('// Coordinate in mm, origine = angolo in basso a sinistra della PCB vista da sopra.')
w('pcb_larg = %g;' % LARG)
w('pcb_alt  = %g;' % ALT)

# fori di montaggio
fori = [centro(fps[r]) for r in sorted(fps) if r.startswith('H')]
w('fori = %s;  // H1..H4, M2.5' % fori)

# display: rettangolo del corpo (F.Fab) => [xmin, ymin, xmax, ymax]
ds = [bbox(fps['DS%d' % i], 'F.Fab') for i in range(1, 7)]
w('display = %s;  // corpo SC39-11 10 x 13 mm' % ds)

# zoccoli Z80 e EEPROM (F.Fab = corpo dello zoccolo)
w('zoccolo_z80    = %s;' % bbox(fps['U1'], 'F.Fab'))
w('zoccolo_eeprom = %s;' % bbox(fps['U2'], 'F.Fab'))

# pulsanti: centro del tasto = centro dei 4 piedini (0,0)-(6.5,4.5)
tasti = []
for i in range(1, 22):
    fp = fps['SW%d' % i]
    val = re.search(r'\(property "Value" "([^"]+)"', fp['seg']).group(1)
    tasti.append('[%s, %s, "%s"]' % (*centro(fp, 3.25, 2.25), val))
w('tasti = [%s];  // [x, y, scritta]' % ', '.join(tasti))

# LED 3 mm: centro tra i due piedini
w('led_pwr  = %s;' % centro(fps['L1'], 1.27, 0))
w('led_halt = %s;' % centro(fps['L2'], 1.27, 0))

# connettore USB-C: corpo (F.Fab)
w('usb = %s;  // corpo del connettore, sporge oltre il bordo in basso' % bbox(fps['J1'], 'F.Fab'))

# header DEBUG J2: il numero di piedini sta nel nome dell'impronta (PinHeader_1x09...)
n_j2 = int(re.search(r'_1x(\d+)_', fps['J2']['name']).group(1))
p1 = centro(fps['J2'], 0, 0); pn = centro(fps['J2'], 0, (n_j2 - 1) * 2.54)
w('debug_j2 = [%s, %s];  // primo e ultimo piedino' % (p1, pn))

# ingombri (courtyard) di tutti i componenti, per i controlli
w('ingombri = [')
for r in sorted(fps, key=lambda k: (re.sub(r'\d', '', k), int(re.sub(r'\D', '', k) or 0))):
    b = bbox(fps[r], 'F.CrtYd')
    if b:
        w('  ["%s", "%s", %s],' % (r, fps[r]['name'].split(':')[-1], b))
w('];')

# schedina programmatore (rev. B): stesso sistema di coordinate della scheda principale
PROG = os.path.join(QUI, '..', 'programmatore', 'programmatore.kicad_pcb')
if os.path.exists(PROG):
    s = open(PROG, encoding='utf-8').read()
    pf = footprints()
    segs = []
    for m in re.finditer(r'\(gr_line\s+\(start ([-\d.]+) ([-\d.]+)\)\s+\(end ([-\d.]+) ([-\d.]+)\)[\s\S]{0,200}?\(layer "Edge\.Cuts"\)', s):
        a = list(map(float, m.groups()))
        segs.append((conv(a[0], a[1]), conv(a[2], a[3])))
    cont = [segs[0][0]]
    while len(cont) < len(segs):   # concatena i segmenti in ordine
        cont.append(next(e for (a, e) in segs if a == cont[-1]))
    cont = [list(p) for p in cont]
    w('prog_contorno = %s;  // contorno della schedina' % cont)
    w('prog_fori = %s;  // H1, H2 della schedina' % [centro(pf[r]) for r in sorted(pf) if r.startswith('H')])
    w('prog_xiao = %s;  // modulo XIAO ESP32C3 (USB-C verso X = 0)' % bbox(pf['U1'], 'B.Fab'))
    w('prog_ingombri = [')
    for r in sorted(pf):
        b = bbox(pf[r], 'B.CrtYd')
        if b and not r.startswith('H'):
            w('  ["%s", "%s", %s],' % (r, pf[r]['name'].split(':')[-1], b))
    w('];')
open(OUT, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('scritto', OUT)
