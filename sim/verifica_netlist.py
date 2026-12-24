#!/usr/bin/env python3
"""
Verifica logica dello schema dello Z80 Pocket Trainer, a partire dalla netlist.

Uso (dalla cartella della repo):
    python3 sim/verifica_netlist.py
oppure con una netlist gia' esportata:
    python3 sim/verifica_netlist.py percorso/net.xml

Se non si passa un file, lo script chiama `kicad-cli` (installato con KiCad 9)
per esportare la netlist dallo schema z80_pocket_trainer.kicad_sch.

Cosa controlla:
  1. chip per chip, che ogni piedino sia collegato al segnale giusto, usando
     le piedinature dei datasheet (scritte qui sotto a mano, non prese dai
     simboli KiCad: cosi' un simbolo sbagliato viene scoperto);
  2. la decodifica di memoria e I/O, ricavata dai collegamenti reali del
     74HCT139 e provata per tutte le combinazioni dei segnali;
  3. la tastiera: quale tasto sta su quale riga/colonna;
  4. il display: quale uscita del MAX7219 va a quale segmento/cifra.
"""
import os
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

QUI = os.path.dirname(os.path.abspath(__file__))
SCHEMA = os.path.join(QUI, "..", "z80_pocket_trainer.kicad_sch")

# --------------------------------------------------------------------------
# Piedinature dai datasheet: piedino -> nome della rete attesa nello schema.
# "GND" e "+5V" sono le alimentazioni. None = piedino da lasciare libero.
# --------------------------------------------------------------------------
Z80 = {  # Z84C00, DIP-40
    1: "/A11", 2: "/A12", 3: "/A13", 4: "/A14", 5: "/A15", 6: "/CLK",
    7: "/D4", 8: "/D3", 9: "/D5", 10: "/D6", 11: "+5V", 12: "/D2",
    13: "/D7", 14: "/D0", 15: "/D1", 16: "/~{INT}", 17: "/~{NMI}",
    18: "/~{HALT}", 19: "/~{MREQ}", 20: "/~{IORQ}", 21: "/~{RD}",
    22: "/~{WR}", 23: "/~{BUSACK}", 24: "/~{WAIT}", 25: "/~{BUSREQ}",
    26: "/~{RESET}", 27: "/~{M1}", 28: None, 29: "GND",
    30: "/A0", 31: "/A1", 32: "/A2", 33: "/A3", 34: "/A4", 35: "/A5",
    36: "/A6", 37: "/A7", 38: "/A8", 39: "/A9", 40: "/A10",
}
# 28C256 (EEPROM) e 62256 (SRAM) hanno la stessa piedinatura JEDEC
MEM_COMUNE = {
    1: "/A14", 2: "/A12", 3: "/A7", 4: "/A6", 5: "/A5", 6: "/A4", 7: "/A3",
    8: "/A2", 9: "/A1", 10: "/A0", 11: "/D0", 12: "/D1", 13: "/D2",
    14: "GND", 15: "/D3", 16: "/D4", 17: "/D5", 18: "/D6", 19: "/D7",
    21: "/A10", 22: "/~{RD}", 23: "/A11", 24: "/A9", 25: "/A8", 26: "/A13",
    28: "+5V",
}
EEPROM = {**MEM_COMUNE, 20: "/~{ROMCS}", 27: "/~{ROMWE}"}  # rev. B: /WE al connettore PROG, pull-up R18
SRAM = {**MEM_COMUNE, 20: "/~{RAMCS}", 27: "/~{WR}"}
HCT139 = {  # 1E 1A0 1A1 1Y0..1Y3 GND 2Y3..2Y0 2A1 2A0 2E VCC
    1: "/~{MREQ}", 2: "/A15", 3: "GND", 4: "/~{ROMCS}", 5: "/~{RAMCS}",
    6: None, 7: None, 8: "GND", 9: None, 10: "/~{IORD}", 11: "/~{IOWR}",
    12: None, 13: "/~{WR}", 14: "/~{RD}", 15: "/~{IORQ}", 16: "+5V",
}
HCT273 = {  # /MR Q0 D0 D1 Q1 Q2 D2 D3 Q3 GND CP Q4 D4 D5 Q5 Q6 D6 D7 Q7 VCC
    1: "/~{RESET}", 2: "/ROWQ0", 3: "/D0", 4: "/D1", 5: "/ROWQ1",
    6: "/ROWQ2", 7: "/D2", 8: "/D3", 9: "/ROWQ3", 10: "GND",
    11: "/~{IOWR}", 12: "/ROWQ4", 13: "/D4", 14: "/D5", 15: "/MAX_DIN",
    16: "/MAX_CLK", 17: "/D6", 18: "/D7", 19: "/MAX_LOAD", 20: "+5V",
}
HCT244 = {  # 1OE 1A0 2Y0 1A1 2Y1 1A2 2Y2 1A3 2Y3 GND 2A3 1Y3 2A2 1Y2 2A1 1Y1 2A0 1Y0 2OE VCC
    1: "/~{IORD}", 2: "/COL0", 3: "/D4", 4: "/COL1", 5: "/D5",
    6: "/COL2", 7: "/D6", 8: "/COL3", 9: "/D7", 10: "GND", 11: "GND",
    12: "/D3", 13: "GND", 14: "/D2", 15: "GND", 16: "/D1", 17: "GND",
    18: "/D0", 19: "/~{IORD}", 20: "+5V",
}
HCT14 = {  # 1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC
    1: "/OSC_OUT", 2: "/CLK_BUF", 3: "/RST_RC", 4: "/RST_INV",
    5: "/RST_INV", 6: "/~{RESET}", 7: "GND", 8: "/HALT_DRV",
    9: "/~{HALT}", 10: None, 11: "GND", 12: None, 13: "GND", 14: "+5V",
}
HCU04 = {  # stessa piedinatura del 74HC04
    1: "/XTAL_IN", 2: "/OSC_OUT", 3: "GND", 4: None, 5: "GND", 6: None,
    7: "GND", 8: None, 9: "GND", 10: None, 11: "GND", 12: None, 13: "GND",
    14: "+5V",
}
MAX7219 = {
    1: "/MAX_DIN", 2: "/DIG0", 3: "/DIG4", 4: "GND", 5: None, 6: "/DIG2",
    7: "/DIG3", 8: None, 9: "GND", 10: "/DIG5", 11: "/DIG1", 12: "/MAX_LOAD",
    13: "/MAX_CLK", 14: "/SEG_A", 15: "/SEG_F", 16: "/SEG_B", 17: "/SEG_G",
    18: "/ISET", 19: "+5V", 20: "/SEG_C", 21: "/SEG_E", 22: "/SEG_DP",
    23: "/SEG_D", 24: None,
}
DEBUG = {  # connettore per l'analizzatore logico
    1: "GND", 2: "/CLK", 3: "/~{MREQ}", 4: "/~{IORQ}", 5: "/~{RD}",
    6: "/~{WR}", 7: "/~{HALT}", 8: "/~{RESET}", 9: "/~{M1}",
}
CHIP = [
    ("U1", "Z80 CPU", Z80), ("U2", "EEPROM 28C256", EEPROM),
    ("U3", "SRAM 62256", SRAM), ("U4", "74HCT14", HCT14),
    ("U5", "74HCT139", HCT139), ("U6", "74HCT273", HCT273),
    ("U7", "74HCT244", HCT244), ("U8", "MAX7219", MAX7219),
    ("U9", "74HCU04", HCU04), ("J2", "DEBUG", DEBUG),
]

# Altri collegamenti che contano per il funzionamento
ALTRI = [
    ("pull-up /INT", "R1", "/~{INT}"), ("pull-up /NMI", "R2", "/~{NMI}"),
    ("pull-up /WAIT", "R3", "/~{WAIT}"), ("pull-up /BUSREQ", "R4", "/~{BUSREQ}"),
    ("pull-up COL0", "R5", "/COL0"), ("pull-up COL1", "R6", "/COL1"),
    ("pull-up COL2", "R7", "/COL2"), ("pull-up COL3", "R8", "/COL3"),
    ("R9 serie clock", "R9", "/CLK"), ("R10 reset RC", "R10", "/RST_RC"),
    ("C10 reset RC", "C10", "/RST_RC"), ("D6 scarica reset", "D6", "/RST_RC"),
    ("tasto RESET", "SW21", "/RST_RC"), ("ISET MAX7219", "R11", "/ISET"),
    ("10 uF del MAX7219", "C15", "+5V"), ("10 uF del MAX7219", "C15", "GND"),
    ("quarzo", "Y1", "/XTAL_IN"), ("quarzo", "Y1", "/XTAL_OUT"),
    ("R16 polarizzazione", "R16", "/XTAL_IN"), ("R16 polarizzazione", "R16", "/OSC_OUT"),
    ("R17 serie oscillatore", "R17", "/XTAL_OUT"), ("C13 22p", "C13", "/XTAL_IN"),
    ("C14 22p", "C14", "/XTAL_OUT"), ("LED HALT", "R15", "/HALT_DRV"),
    ("CC1 5,1k", "R12", "/CC1"), ("CC2 5,1k", "R13", "/CC2"),
    ("fusibile", "F1", "/VBUS"), ("fusibile", "F1", "+5V"),
]


def esporta_netlist():
    out = os.path.join(tempfile.mkdtemp(), "net.xml")
    cmd = ["kicad-cli", "sch", "export", "netlist", "--format", "kicadxml",
           "-o", out, SCHEMA]
    subprocess.run(cmd, check=True, capture_output=True)
    return out


def leggi(path):
    root = ET.parse(path).getroot()
    valori = {c.get("ref"): c.findtext("value") for c in root.find("components")}
    rete_di = {}   # (ref, pin) -> nome rete
    nodi = {}      # nome rete -> [(ref, pin)]
    for n in root.find("nets"):
        nome = n.get("name")
        if nome.startswith("unconnected-"):
            nome = None
        for x in n:
            rete_di[(x.get("ref"), x.get("pin"))] = nome
            if nome:
                nodi.setdefault(nome, []).append((x.get("ref"), x.get("pin")))
    return valori, rete_di, nodi


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else esporta_netlist()
    valori, rete_di, nodi = leggi(path)
    errori = 0

    print("=" * 70)
    print("1) COLLEGAMENTI CHIP PER CHIP (piedinature da datasheet)")
    print("=" * 70)
    for ref, nome, tab in CHIP:
        sbagliati = []
        for pin, atteso in tab.items():
            reale = rete_di.get((ref, str(pin)), "<manca>")
            if reale != atteso:
                sbagliati.append(f"   pin {pin}: atteso {atteso}, trovato {reale}")
        stato = "OK" if not sbagliati else f"{len(sbagliati)} ERRORI"
        print(f"{ref:4} {nome:16} ({valori.get(ref)}): {len(tab)} piedini -> {stato}")
        for s in sbagliati:
            print(s)
        errori += len(sbagliati)
    for desc, ref, rete in ALTRI:
        if (ref, rete) not in [(r, rete) for r, _ in nodi.get(rete, [])]:
            print(f"ERRORE: {desc}: {ref} non e' sulla rete {rete}")
            errori += 1
    print(f"Altri {len(ALTRI)} collegamenti (pull-up, reset, quarzo, USB): "
          f"{'OK' if errori == 0 else 'vedi sopra'}")

    print()
    print("=" * 70)
    print("2) DECODIFICA (calcolata dai collegamenti reali del 74HCT139)")
    print("=" * 70)

    def net(ref, pin):
        return rete_di.get((ref, str(pin)))

    def ingresso(nome, segnali):
        if nome == "GND":
            return 0
        if nome == "+5V":
            return 1
        return segnali[nome]

    def decoder(segnali, e, a0, a1, uscite):
        """Una meta' del 139: restituisce {rete: livello} per le uscite."""
        en = ingresso(net("U5", e), segnali)
        sel = ingresso(net("U5", a0), segnali) + 2 * ingresso(net("U5", a1), segnali)
        res = {}
        for i, p in enumerate(uscite):
            r = net("U5", p)
            if r:
                res[r] = 0 if (en == 0 and sel == i) else 1
        return res

    print("Memoria (/MREQ basso):")
    for a15 in (0, 1):
        for rd, wr, op in ((0, 1, "lettura"), (1, 0, "scrittura")):
            s = {"/~{MREQ}": 0, "/A15": a15, "/~{RD}": rd, "/~{WR}": wr, "/~{IORQ}": 1}
            o = decoder(s, 1, 2, 3, (4, 5, 6, 7))
            attivi = [k for k, v in o.items() if v == 0]
            # chi pilota il bus dati?
            rom = o.get("/~{ROMCS}") == 0 and rd == 0
            ram_r = o.get("/~{RAMCS}") == 0 and rd == 0
            ram_w = o.get("/~{RAMCS}") == 0 and wr == 0
            cosa = ("legge EEPROM" if rom else "legge SRAM" if ram_r
                    else "scrive SRAM" if ram_w
                    else "scrittura ignorata (la EEPROM la scrive solo il programmatore: /WE tenuto alto da R18)")
            ind = "8000-FFFF" if a15 else "0000-7FFF"
            print(f"  {ind} {op:9}: attivi {attivi} -> {cosa}")
    s = {"/~{MREQ}": 1, "/A15": 0, "/~{RD}": 1, "/~{WR}": 1, "/~{IORQ}": 1}
    o = decoder(s, 1, 2, 3, (4, 5, 6, 7))
    print(f"  /MREQ alto: nessun chip selezionato -> "
          f"{'OK' if all(v for v in o.values()) else 'ERRORE'}")

    print("I/O (/IORQ basso; nessun indirizzo decodificato: ogni porta va bene):")
    casi = [(0, 1, "IN  (lettura)"), (1, 0, "OUT (scrittura)"),
            (1, 1, "risposta a interrupt (/M1+/IORQ)")]
    for rd, wr, op in casi:
        s = {"/~{IORQ}": 0, "/~{RD}": rd, "/~{WR}": wr, "/A15": 0, "/~{MREQ}": 1}
        o = decoder(s, 15, 14, 13, (12, 11, 10, 9))
        attivi = [k for k, v in o.items() if v == 0] or ["nessuno"]
        print(f"  {op:34}: attivi {attivi}")
    print("  /IOWR -> CP del 74HCT273 (memorizza sul fronte di salita, a fine OUT)")
    print("  /IORD -> /OE del 74HCT244 (mette le colonne su D0-D3, D4-D7 = 0)")

    print()
    print("=" * 70)
    print("3) TASTIERA (riga = uscita 273 attraverso diodo, colonna = ingresso 244)")
    print("=" * 70)
    riga_di_q = {}
    for i in range(5):
        diodo = [r for r, p in nodi[f"/ROWQ{i}"] if r.startswith("D")][0]
        riga = rete_di[(diodo, "2")]
        q = [p for r, p in nodi[f"/ROWQ{i}"] if r == "U6"][0]
        riga_di_q[riga] = (i, diodo)
    bit_di_col = {}
    for c in range(4):
        pin244 = [p for r, p in nodi[f"/COL{c}"] if r == "U7"][0]
        # 1A0..1A3 (2,4,6,8) -> 1Y0..1Y3 -> D0..D3
        bit_di_col[f"/COL{c}"] = {"2": 0, "4": 1, "6": 2, "8": 3}[pin244]
    griglia = {}
    for sw in sorted((r for r in valori if r.startswith("SW") and r != "SW21"),
                     key=lambda r: int(r[2:])):
        r1, r2 = rete_di[(sw, "1")], rete_di[(sw, "2")]
        q, diodo = riga_di_q[r1]
        griglia[(q, bit_di_col[r2])] = valori[sw]
    print("        D0     D1     D2     D3    (bit letti con IN)")
    for q in range(5):
        print(f"  Q{q}  " + " ".join(f"{griglia.get((q, b), '-'):6}" for b in range(4)))
    print("  Diodi 1N5819: catodo verso il 273, anodo verso la riga -> niente "
          "corto tra uscite se si premono piu' tasti.")

    print()
    print("=" * 70)
    print("4) DISPLAY")
    print("=" * 70)
    for i in range(6):
        ds = sorted({r for r, _ in nodi[f"/DIG{i}"] if r.startswith("DS")})
        print(f"  DIG{i} (registro MAX7219 {i+1}) -> {', '.join(ds)}")
    segok = all(
        any(r == "U8" for r, _ in nodi[f"/SEG_{s}"]) and
        len([r for r, _ in nodi[f"/SEG_{s}"] if r.startswith("DS")]) == 6
        for s in ("A", "B", "C", "D", "E", "F", "G", "DP"))
    print(f"  Segmenti A-G e DP in comune sui 6 display: {'OK' if segok else 'ERRORE'}")

    print()
    if errori:
        print(f"RISULTATO: {errori} errori di collegamento")
        sys.exit(1)
    print("RISULTATO: nessun errore di collegamento trovato.")


if __name__ == "__main__":
    main()
