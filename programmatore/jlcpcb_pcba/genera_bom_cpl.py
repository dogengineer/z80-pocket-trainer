#!/usr/bin/env python3
"""BOM e CPL per far montare a JLCPCB parte della schedina programmatore: tutti i pezzi SMD
(sezione batteria e resistenze R6-R15) e i pezzi a foro passante elencati in FORO.
Sono tutti sul lato B (sotto). Il resto (DIP, XIAO, J1, D1, resistenze, C1-C3) si salda a mano.

Uso (dalla cartella principale della repo, serve kicad-cli di KiCad 9):
    python3 programmatore/jlcpcb_pcba/genera_bom_cpl.py

Angoli: JLCPCB non usa gli angoli di KiCad. Per i pezzi sul lato sotto vuole
180 - angolo di KiCad (cioe' l'angolo visto guardando la scheda da sotto), e in piu'
nella sua libreria alcuni pezzi hanno il piedino 1 da un'altra parte: la differenza
sta in GIRO, ricavata confrontando le impronte di KiCad con quelle della libreria
LCSC/EasyEDA dello stesso codice. La conferma finale resta l'anteprima di JLCPCB.
"""
import csv, math, os, re, subprocess, tempfile, collections

QUI = os.path.dirname(os.path.abspath(__file__))
# gradi in piu' da sommare per i codici LCSC disegnati girati rispetto a KiCad
GIRO = {
    'C181692': 270,  # U5 IP5306 (SOIC-8: piedino 1 in basso a sinistra)
    'C8545': 180,    # Q1 2N7002 (SOT-23)
    'C15127': 180,   # Q2 AO3401A (SOT-23)
    'C19077497': 0,  # D5 SMF5.0A (catodo a sinistra come in KiCad)
    'C8598': 0,      # D4 B5819W (catodo a sinistra come in KiCad)
    # J2, J3, J4: nell'anteprima di JLC del 25/12/2026 l'apertura era verso l'interno, mezzo giro
    'C157931': 180, 'C157928': 180, 'C173752': 180,
}
# pezzi a foro passante scelti da Davide (25/12/2026): riferimento -> (commento, codice LCSC).
# J1 non c'e': sta sul lato opposto e obbligherebbe al montaggio su due lati, molto piu' caro.
FORO = {
    'C4': ('10uF 25V elettrolitico basso 4x5mm (gambe allargate a 2mm)', 'C43846'),
    'C5': ('47uF 16V elettrolitico basso 5x7mm P2.0', 'C30224'),
    'J2': ('JST S2B-XH-A(LF)(SN) apertura verso il bordo', 'C157931'),
    'J3': ('JST S3B-XH-A(LF)(SN) apertura verso il bordo', 'C157928'),
    'J4': ('JST S2B-PH-K-S(LF)(SN) apertura verso il bordo', 'C173752'),
    'RN1': ('Rete 4x10k SIP-5 comune sul piedino 1', 'C11394'),
}
PCB = os.path.join(QUI, '..', 'programmatore.kicad_pcb')

# codice LCSC scritto nel campo "LCSC" di ogni componente
testo = open(PCB, encoding='utf-8').read()
lcsc = {}
for blocco in testo.split('\n\t(footprint ')[1:]:
    ref = re.search(r'\(property "Reference" "([^"]+)"', blocco).group(1)
    m = re.search(r'\(property "LCSC" "([^"]+)"', blocco)
    if m: lcsc[ref] = m.group(1)

def centro_pad(ref):
    """Baricentro dei piedini nelle coordinate del CPL (Y verso l'alto)."""
    blocco = next(b for b in testo.split('\n\t(footprint ')[1:] if f'"Reference" "{ref}"' in b)
    x0, y0, rot = re.search(r'\n\t\t\(at ([-\d.]+) ([-\d.]+)(?: ([-\d.]+))?\)', blocco).groups()
    pads = [(float(x), float(y)) for x, y in
            re.findall(r'\(pad "\d+" thru_hole \w+\s*\(at ([-\d.]+) ([-\d.]+)', blocco)]
    mx, my = (sum(v) / len(pads) for v in zip(*pads))
    a = math.radians(float(rot or 0))
    return float(x0) + mx * math.cos(a) + my * math.sin(a), -(float(y0) - mx * math.sin(a) + my * math.cos(a))

with tempfile.TemporaryDirectory() as tmp:
    pos = os.path.join(tmp, 'pos.csv')
    subprocess.run(['kicad-cli', 'pcb', 'export', 'pos', '--format', 'csv', '--units', 'mm',
                    '--side', 'back', '-o', pos, PCB], check=True, capture_output=True)
    righe = list(csv.DictReader(open(pos)))

bom = collections.OrderedDict()
with open(os.path.join(QUI, 'CPL_JLCPCB.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['Designator', 'Mid X', 'Mid Y', 'Layer', 'Rotation'])
    for r in righe:
        ref = r['Ref']
        if ref in FORO:
            r['Val'], lcsc[ref] = FORO[ref]
            r['PosX'], r['PosY'] = centro_pad(ref)
        if ref not in lcsc: continue
        angolo = (180 - float(r['Rot']) + GIRO.get(lcsc[ref], 0)) % 360
        w.writerow([ref, '%.3fmm' % float(r['PosX']), '%.3fmm' % float(r['PosY']), 'Bottom', '%g' % angolo])
        k = (r['Val'], r['Package'], lcsc[ref])
        bom.setdefault(k, []).append(ref)
with open(os.path.join(QUI, 'BOM_JLCPCB.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['Comment', 'Designator', 'Footprint', 'LCSC Part #'])
    for (val, pkg, code), refs in bom.items():
        w.writerow([val, ','.join(refs), pkg, code])
print('scritti BOM_JLCPCB.csv e CPL_JLCPCB.csv:', sum(len(v) for v in bom.values()), 'parti')
