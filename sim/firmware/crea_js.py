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
import subprocess, sys, tempfile
def z80asm(opzione):
    """Quello che z80asm scrive con -l o -L. Il file va in una cartella provvisoria: se il sorgente ha un errore
    z80asm cancella il file di uscita, e con /dev/null (da amministratore) cancellava proprio /dev/null."""
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run(["z80asm", opzione, "-o", os.path.join(d, "m.bin"), os.path.join(qui, "monitor.asm")], capture_output=True, text=True)
        if r.returncode: sys.exit("monitor.asm non si traduce, la pagina resta com'era:\n" + r.stderr[-2000:])
        return r.stderr
lst = z80asm("-l")
riga = [l for l in lst.splitlines() if "ld (hl),a" in l and "EEPROM la scrittura" in l]
righe.append(f"var MON_SCRIVI_CIFRA = 0x{riga[0].split()[0]};")
# etichette e sorgente del monitor, per la scheda "Macchina a stati"
import json
lab = z80asm("-L")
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
