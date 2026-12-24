#!/usr/bin/env python3
"""Assembla diagnosi.asm e copia i tre programmi di prova in sim/emulatore/ponte.js
(tra i segni DIAGNOSI). Uso: python3 sim/firmware/crea_diagnosi.py"""
import json, os, re, subprocess, tempfile
qui = os.path.dirname(os.path.abspath(__file__))
sorgente = open(os.path.join(qui, "diagnosi.asm")).read()
i = [sorgente.index("; --- %d)" % n) for n in (1, 2, 3)]
testa, pezzi = sorgente[:i[0]], [sorgente[i[0]:i[1]], sorgente[i[1]:i[2]], sorgente[i[2]:]]
P = {}
for nome, pezzo in zip(("veloce", "schermo", "tasti"), pezzi):       # ognuno parte da 8000h
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, "p.asm"), os.path.join(d, "p.bin")
        open(a, "w").write(testa + pezzo)
        lab = subprocess.run(["z80asm", "-L", "-i", a, "-o", b], check=True, capture_output=True, text=True).stderr
        fine = re.search(r"^[vs]_fine:\s+equ \$([0-9a-f]+)", lab, re.M)
        P[nome] = {"bin": list(open(b, "rb").read()), "fine": int(fine.group(1), 16) if fine else 0}
        assert len(P[nome]["bin"]) <= 0x1D0
        print(nome, len(P[nome]["bin"]), "byte")
f = os.path.join(qui, "..", "emulatore", "ponte.js")
t = open(f).read()
riga = "  /*DIAGNOSI*/const PROVE = " + json.dumps(P, separators=(",", ":")) + ";/*FINE*/"
t, n = re.subn(r"  /\*DIAGNOSI\*/.*?/\*FINE\*/", lambda m: riga, t, flags=re.S)
assert n == 1
open(f, "w").write(t)
