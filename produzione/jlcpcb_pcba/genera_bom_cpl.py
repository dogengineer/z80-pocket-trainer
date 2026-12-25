#!/usr/bin/env python3
"""Genera BOM e CPL per l'assemblaggio JLCPCB (PCBA) dal file .kicad_pcb.

Uso (dalla cartella principale della repo):
    python3 produzione/jlcpcb_pcba/genera_bom_cpl.py

Le coordinate sono le stesse dei Gerber (origine assoluta di KiCad, Y invertita),
il centro di ogni componente e' il baricentro dei suoi pad.
"""
import csv, math, re, os, collections

QUI = os.path.dirname(os.path.abspath(__file__))
PCB = os.path.join(QUI, '..', '..', 'z80_pocket_trainer.kicad_pcb')

# riferimento -> (commento per JLC, codice LCSC). Chi non e' qui non viene montato da JLC.
PARTI = {}
def metti(refs, commento, lcsc):
    for r in refs:
        PARTI[r] = (commento, lcsc)

metti([f'C{i}' for i in range(1, 10)], '100nF 50V X7R radiale P5.08', 'C2836428')
metti(['C10', 'C12'], '1uF 50V X7R radiale P5.08', 'C3148309')
metti(['C11'], '10uF 16V elettrolitico 5x11 P2.0', 'C713147')
metti(['C13', 'C14'], '22pF 50V C0G radiale P5.08', 'C123150')
metti(['C15'], '10uF 25V X5R radiale P5.08', 'C2761733')
metti([f'D{i}' for i in range(1, 6)], '1N5819 DO-41', 'C2474')
metti(['D6'], '1N4148 DO-35', 'C116001')
# F1 (fusibile della USB-C) non montato: serve solo con J1.
# J1 (USB-C) non montata: la scheda e' alimentata dalla schedina con la batteria. L'impronta resta.
metti(['J2'], 'Pin header 1x9 2.54mm', 'C492408')
metti(['L1'], 'LED 3mm verde', 'C2895476')
metti(['L2'], 'LED 3mm rosso', 'C2895470')
metti([f'R{i}' for i in range(1, 9)] + ['R18'], '10k 1% 1/4W', 'C57436')
metti(['R9'], '33R 1% 1/4W', 'C58650')
metti(['R10'], '100k 1% 1/4W', 'C58597')
metti(['R11'], '62k 1% 1/4W', 'C58632')
# R12, R13 (5,1k sui piedini CC della USB-C) non montate: servono solo con J1.
metti(['R14', 'R15', 'R17'], '1k 1% 1/4W', 'C57435')
metti(['R16'], '1M 1% 1/4W', 'C58596')
metti([f'SW{i}' for i in range(1, 22)], 'Pulsante 6x6 THT h6mm', 'C455093')
metti(['U1'], 'Zoccolo DIP-40 largo (solo zoccolo, senza integrato)', 'C2332')
metti(['U2', 'U3'], 'Zoccolo DIP-28 largo (solo zoccolo, senza integrato)', 'C72121')
metti(['U4', 'U9'], 'Zoccolo DIP-14 (solo zoccolo, senza integrato)', 'C2325')
metti(['U5'], 'Zoccolo DIP-16 (solo zoccolo, senza integrato)', 'C2326')
metti(['U6', 'U7'], 'Zoccolo DIP-20 (solo zoccolo, senza integrato)', 'C2328')
metti(['U8'], 'Zoccolo DIP-24 stretto (solo zoccolo, senza integrato)', 'C5289490')
metti(['Y1'], 'Quarzo 4MHz HC-49S 20pF', 'C13761')
# Gradi da aggiungere all'angolo di KiCad: nella libreria di JLC (EasyEDA) alcuni pezzi sono disegnati girati.
# - Zoccoli e pettine: da JLC sono sdraiati (piedino 1 a sinistra in basso), in KiCad in piedi: -90.
# - C2474 (D1-D5): da JLC il piedino 1 e' l'anodo, in KiCad il catodo: mezzo giro. Senza, i diodi della tastiera finirebbero al contrario.
# - C2895476 (L1, LED verde): nell'anteprima di JLC compariva al contrario (visto il 24/12/2026): mezzo giro.
# Gli altri pezzi hanno lo stesso verso. Se cambi un codice LCSC, ricontrolla il suo verso nell'anteprima.
GIRO = {'C2474': 180, 'C2895476': 180, 'C492408': -90,
        'C2332': -90, 'C72121': -90, 'C2325': -90, 'C2326': -90, 'C2328': -90, 'C5289490': -90}

# DS1-DS6 (display) e H1-H4 (fori) restano esclusi: i display li salda Davide.


def leggi_pcb(path):
    s = open(path, encoding='utf-8').read()
    out = []
    for blocco in s.split('\n\t(footprint ')[1:]:
        nome = blocco.split('"')[1]
        ref = re.search(r'\(property "Reference" "([^"]+)"', blocco).group(1)
        m = re.search(r'\n\t\t\(at ([-\d.]+) ([-\d.]+)(?: ([-\d.]+))?\)', blocco)
        x0, y0 = float(m.group(1)), float(m.group(2))
        rot = float(m.group(3) or 0)
        lato = re.search(r'\(layer "([^"]+)"\)', blocco).group(1)
        pads = [(float(a), float(b)) for a, b in
                re.findall(r'\(pad "[^"]*" thru_hole \w+\s*\(at ([-\d.]+) ([-\d.]+)', blocco)]
        out.append((ref, nome, x0, y0, rot, lato, pads))
    return out


def centro(x0, y0, rot, pads):
    if not pads:
        return x0, y0
    mx = sum(p[0] for p in pads) / len(pads)
    my = sum(p[1] for p in pads) / len(pads)
    # in KiCad i pad sono nel sistema del footprint; rotazione antioraria con Y verso il basso
    a = math.radians(rot)
    dx = mx * math.cos(a) + my * math.sin(a)
    dy = -mx * math.sin(a) + my * math.cos(a)
    return x0 + dx, y0 + dy


def chiave(ref):
    m = re.match(r'([A-Z]+)(\d+)', ref)
    return (m.group(1), int(m.group(2)))


def main():
    fps = leggi_pcb(PCB)
    impronte = {r: n.split(':')[-1] for r, n, *_ in fps}
    # BOM
    gruppi = collections.OrderedDict()
    for ref in sorted(PARTI, key=chiave):
        if ref not in impronte:
            raise SystemExit(f'{ref} non esiste nel PCB')
        comm, lcsc = PARTI[ref]
        gruppi.setdefault((comm, impronte[ref], lcsc), []).append(ref)
    with open(os.path.join(QUI, 'BOM_JLCPCB.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['Comment', 'Designator', 'Footprint', 'LCSC Part #'])
        for (comm, fp, lcsc), refs in gruppi.items():
            w.writerow([comm, ','.join(refs), fp, lcsc])
    # CPL (solo i componenti montati da JLC)
    with open(os.path.join(QUI, 'CPL_JLCPCB.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['Designator', 'Mid X', 'Mid Y', 'Layer', 'Rotation'])
        for ref, nome, x0, y0, rot, lato, pads in sorted(fps, key=lambda t: chiave(t[0])):
            if ref not in PARTI:
                continue
            cx, cy = centro(x0, y0, rot, pads)
            w.writerow([ref, f'{cx:.3f}mm', f'{-cy:.3f}mm',
                        'Top' if lato.startswith('F') else 'Bottom', f'{(rot + GIRO.get(PARTI[ref][1], 0)) % 360:g}'])
    giunti = sum(len(p[6]) for p in fps if p[0] in PARTI)
    print(f'{len(PARTI)} componenti montati da JLC, {len(gruppi)} righe di BOM, {giunti} saldature per scheda')


if __name__ == '__main__':
    main()
