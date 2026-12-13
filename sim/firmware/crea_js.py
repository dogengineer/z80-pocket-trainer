#!/usr/bin/env python3
"""Copia test_scheda.bin dentro sim/emulatore/firmware.js (per la pagina web).
Uso: python3 sim/firmware/crea_js.py   (dopo aver riassemblato il firmware)"""
import os
qui = os.path.dirname(os.path.abspath(__file__))
b = open(os.path.join(qui, "test_scheda.bin"), "rb").read()
with open(os.path.join(qui, "..", "emulatore", "firmware.js"), "w") as f:
    f.write("// Generato da sim/firmware/crea_js.py da test_scheda.bin: non modificare a mano\n")
    f.write("var FIRMWARE_COLLAUDO = [" + ",".join(str(x) for x in b) + "];\n")
print(f"firmware.js scritto ({len(b)} byte)")
