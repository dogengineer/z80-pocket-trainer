#!/usr/bin/env python3
"""BOM e CPL per far montare a JLCPCB le parti SMD della schedina programmatore
(sezione batteria: IP5306, bobina, condensatori, resistenze, Q1, D4). Sono tutte sul lato B (sotto).
Il resto (DIP, XIAO, connettori, D1/D2, elettrolitici) si salda a mano.

Uso (dalla cartella principale della repo, serve kicad-cli di KiCad 9):
    python3 programmatore/jlcpcb_pcba/genera_bom_cpl.py
"""
import csv, os, re, subprocess, tempfile, collections

QUI = os.path.dirname(os.path.abspath(__file__))
PCB = os.path.join(QUI, '..', 'programmatore.kicad_pcb')

# codice LCSC scritto nel campo "LCSC" di ogni componente
testo = open(PCB, encoding='utf-8').read()
lcsc = {}
for blocco in testo.split('\n\t(footprint ')[1:]:
    ref = re.search(r'\(property "Reference" "([^"]+)"', blocco).group(1)
    m = re.search(r'\(property "LCSC" "([^"]+)"', blocco)
    if m: lcsc[ref] = m.group(1)

with tempfile.TemporaryDirectory() as tmp:
    pos = os.path.join(tmp, 'pos.csv')
    subprocess.run(['kicad-cli', 'pcb', 'export', 'pos', '--format', 'csv', '--units', 'mm',
                    '--side', 'back', '--smd-only', '-o', pos, PCB], check=True, capture_output=True)
    righe = list(csv.DictReader(open(pos)))

bom = collections.OrderedDict()
with open(os.path.join(QUI, 'CPL_JLCPCB.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['Designator', 'Mid X', 'Mid Y', 'Layer', 'Rotation'])
    for r in righe:
        ref = r['Ref']
        if ref not in lcsc: continue
        w.writerow([ref, '%.3fmm' % float(r['PosX']), '%.3fmm' % float(r['PosY']), 'Bottom', '%g' % float(r['Rot'])])
        k = (r['Val'], r['Package'], lcsc[ref])
        bom.setdefault(k, []).append(ref)
with open(os.path.join(QUI, 'BOM_JLCPCB.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['Comment', 'Designator', 'Footprint', 'LCSC Part #'])
    for (val, pkg, code), refs in bom.items():
        w.writerow([val, ','.join(refs), pkg, code])
print('scritti BOM_JLCPCB.csv e CPL_JLCPCB.csv:', sum(len(v) for v in bom.values()), 'parti')
