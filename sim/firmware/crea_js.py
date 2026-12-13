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
pagina = os.path.join(qui, "..", "emulatore", "index.html")
html = open(pagina).read()
blocco = "<!--FIRMWARE--><script>\n// generato da sim/firmware/crea_js.py\n" + "\n".join(righe) + "\n</script><!--/FIRMWARE-->"
html = re.sub(r"<!--FIRMWARE-->.*?<!--/FIRMWARE-->", lambda m: blocco, html, flags=re.S)
open(pagina, "w").write(html)
