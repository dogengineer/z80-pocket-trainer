#!/usr/bin/env python3
"""Assembla gli esempi sim/esempi/*.asm con z80asm e li copia dentro
sim/emulatore/index.html (tra <!--ESEMPI--> e <!--/ESEMPI-->), con le
spiegazioni (righe ;;titolo ;;dati ;;cosa ;;mate ;;pratica, e ;;passo per la guida) e il
listato riga per riga.
Uso: python3 sim/esempi/crea_esempi.py"""
import glob, json, os, re, subprocess, sys

qui = os.path.dirname(os.path.abspath(__file__))
esempi = []
for asm in sorted(glob.glob(os.path.join(qui, "*.asm"))):
    nome = os.path.splitext(os.path.basename(asm))[0]
    binario = os.path.join(qui, nome + ".bin")
    r = subprocess.run(["z80asm", "-l", "-o", binario, asm], capture_output=True, text=True)
    if r.returncode or re.search(r": error: ", r.stderr):
        sys.exit(f"{nome}: errore di assemblaggio\n{r.stderr}")
    es = {"id": nome, "bin": list(open(binario, "rb").read()), "righe": [], "passi": []}
    for riga in open(asm, encoding="utf-8"):
        m = re.match(r";;(\w+)\s+(.*)", riga)
        if m and m[1] == "passo":
            # ;;passo TASTI ~ DISPLAY ~ COSA FARE ~ PERCHE' ~ COSA SUCCEDE DENTRO
            campi = [x.strip() for x in m[2].split("~")]
            if len(campi) != 5:
                sys.exit(f"{nome}: ;;passo vuole 5 campi separati da ~, non {len(campi)}")
            tasti, disp, fai, perche, dentro = campi
            seq = []
            for t in ([] if tasti == "-" else tasti.split()):
                seq += [t] if t in ("ADDR", "DATA", "NEXT", "RUN") else list(t.upper())
            if len(disp.replace(".", "")) != 6 or " " in disp:
                sys.exit(f"{nome}: display di 6 cifre atteso, non {disp!r}")
            disp = disp.replace("_", " ")   # _ = cifra spenta, * = qualsiasi
            # " | " va a capo: serve per scrivere i passi numerati («1. … | 2. …»)
            es["passi"].append({"tasti": seq, "display": disp, "fai": fai, "perche": perche.replace(" | ", "\n"), "dentro": dentro.replace(" | ", "\n")})
        elif m:
            es[m[1]] = m[2].strip().replace(" | ", "\n")
    es["dati"] = [[int(a, 16), int(v, 16)] for a, v in
                  (x.split("=") for x in es.get("dati", "").split())]
    for riga in r.stderr.splitlines():
        if riga.startswith("#") or "\t" not in riga:
            continue
        testa, sorgente = riga.split("\t", 1)
        sorgente = sorgente.strip("\t").rstrip()
        if not sorgente or sorgente.startswith(";;") or re.match(r"\s*org\b", sorgente):
            continue
        parti = testa.split()
        codice, _, commento = sorgente.partition(";")
        etichetta = ""
        m = re.match(r"(\w+):\s*(.*)", codice.strip())
        if m:
            etichetta, codice = m[1], m[2]
        byte = " ".join(parti[1:]).upper()
        es["righe"].append([parti[0].upper() if byte else "", byte, etichetta,
                            " ".join(codice.split()), commento.strip()])
    for k in ("titolo", "cosa", "mate", "pratica"):
        if k not in es:
            sys.exit(f"{nome}: manca la riga ;;{k}")
    if not es["passi"]:
        sys.exit(f"{nome}: mancano le righe ;;passo")
    esempi.append(es)
    print(f"{nome}: {len(es['bin'])} byte")

pagina = os.path.join(qui, "..", "emulatore", "index.html")
html = open(pagina, encoding="utf-8").read()
dati = json.dumps(esempi, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
blocco = ("<!--ESEMPI--><script>\n// generato da sim/esempi/crea_esempi.py\nvar ESEMPI = "
          + dati + ";\n</script><!--/ESEMPI-->")
if "<!--ESEMPI-->" not in html:
    sys.exit("index.html: mancano i segni <!--ESEMPI--> <!--/ESEMPI-->")
html = re.sub(r"<!--ESEMPI-->.*?<!--/ESEMPI-->", lambda m: blocco, html, flags=re.S)
open(pagina, "w", encoding="utf-8").write(html)
