#!/usr/bin/env python3
"""BOM e CPL per far montare a JLCPCB le parti SMD della schedina programmatore
(sezione batteria e resistenze R6-R13: IP5306, bobina, condensatori, fusibili, Q1, Q2, D4, D5).
Sono tutte sul lato B (sotto).
Il resto (DIP, XIAO, connettori, D1/D2, elettrolitici) si salda a mano.

Uso (dalla cartella principale della repo, serve kicad-cli di KiCad 9):
    python3 programmatore/jlcpcb_pcba/genera_bom_cpl.py

Angoli: JLCPCB non usa gli angoli di KiCad. Per i pezzi sul lato sotto vuole
180 - angolo di KiCad (cioe' l'angolo visto guardando la scheda da sotto), e in piu'
nella sua libreria alcuni pezzi hanno il piedino 1 da un'altra parte: la differenza
sta in GIRO, ricavata confrontando le impronte di KiCad con quelle della libreria
LCSC/EasyEDA dello stesso codice. La conferma finale resta l'anteprima di JLCPCB.
"""
import csv, os, re, subprocess, tempfile, collections

QUI = os.path.dirname(os.path.abspath(__file__))
# gradi in piu' da sommare per i codici LCSC disegnati girati rispetto a KiCad
GIRO = {
    'C181692': 270,  # U5 IP5306 (SOIC-8: piedino 1 in basso a sinistra)
    'C8545': 180,    # Q1 2N7002 (SOT-23)
    'C15127': 180,   # Q2 AO3401A (SOT-23)
    'C19077497': 0,  # D5 SMF5.0A (catodo a sinistra come in KiCad)
    'C8598': 0,      # D4 B5819W (catodo a sinistra come in KiCad)
}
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
