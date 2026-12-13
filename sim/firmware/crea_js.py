#!/usr/bin/env python3
"""Copia test_scheda.bin e monitor.bin dentro sim/emulatore/firmware.js (per la pagina web).
Uso: python3 sim/firmware/crea_js.py   (dopo aver riassemblato il firmware)"""
import os
qui = os.path.dirname(os.path.abspath(__file__))
righe = ["// Generato da sim/firmware/crea_js.py: non modificare a mano\n"]
for nome, file in (("FIRMWARE_COLLAUDO", "test_scheda.bin"), ("FIRMWARE_MONITOR", "monitor.bin")):
    b = open(os.path.join(qui, file), "rb").read()
    righe.append(f"var {nome} = [" + ",".join(str(x) for x in b) + "];\n")
    print(f"{file}: {len(b)} byte")
open(os.path.join(qui, "..", "emulatore", "firmware.js"), "w").writelines(righe)
