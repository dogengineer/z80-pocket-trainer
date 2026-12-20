#!/usr/bin/env python3
"""Copia test_scheda.bin e monitor.bin dentro sim/emulatore/index.html
(tra i segni <!--FIRMWARE--> e <!--/FIRMWARE-->), cosi' la pagina e' completa.
Uso: python3 sim/firmware/crea_js.py   (dopo aver riassemblato il firmware)"""
import os, re
qui = os.path.dirname(os.path.abspath(__file__))
righe = []
for nome, file in (("FIRMWARE_COLLAUDO", "test_scheda.bin"), ("FIRMWARE_MONITOR", "monitor.bin")):
    b = open(os.path.join(qui, file), "rb").read()
    righe.append(f"var {nome} = [" + ",".join(str(x) for x in b) + "];")
    print(f"{file}: {len(b)} byte")
# indirizzo dell'istruzione LD (HL),A con cui il monitor salva le cifre scritte (per la modalita' didattica)
import subprocess
lst = subprocess.run(["z80asm", "-l", "-o", "/dev/null", os.path.join(qui, "monitor.asm")], capture_output=True, text=True).stderr
riga = [l for l in lst.splitlines() if "ld (hl),a" in l and "EEPROM la scrittura" in l]
righe.append(f"var MON_SCRIVI_CIFRA = 0x{riga[0].split()[0]};")
# etichette e sorgente del monitor, per la scheda "Macchina a stati"
import json
lab = subprocess.run(["z80asm", "-L", "-o", os.devnull, os.path.join(qui, "monitor.asm")], capture_output=True, text=True).stderr
etichette = {}
for l in lab.splitlines():
    m = re.match(r"(\w+):\s+equ \$([0-9a-f]+)", l)
    if m and not m.group(1).isupper():
        etichette[m.group(1)] = int(m.group(2), 16)
righe.append("var MON_ETICHETTE = " + json.dumps(etichette, separators=(",", ":")) + ";")
righe.append("var MON_SORGENTE = " + json.dumps(open(os.path.join(qui, "monitor.asm")).read()).replace("<", "\\u003c") + ";")
pagina = os.path.join(qui, "..", "emulatore", "index.html")
html = open(pagina).read()
blocco = "<!--FIRMWARE--><script>\n// generato da sim/firmware/crea_js.py\n" + "\n".join(righe) + "\n</script><!--/FIRMWARE-->"
html = re.sub(r"<!--FIRMWARE-->.*?<!--/FIRMWARE-->", lambda m: blocco, html, flags=re.S)
open(pagina, "w").write(html)
