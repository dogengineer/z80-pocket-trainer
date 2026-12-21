# Circuito scheda (quarta scheda dell'emulatore)

Questa cartella crea, dai file KiCad, quello che serve alla scheda «Circuito scheda» dell'emulatore:
lo schema elettrico, l'immagine della scheda con i componenti (come il visualizzatore 3D di KiCad)
e la posizione di ogni componente in tutti e due, con la sua spiegazione.

**Regola:** ogni volta che si cambia lo schema o la PCB (anche della schedina programmatore) si
rilancia lo script, e se si aggiunge un componente si scrive la sua spiegazione in `descrizioni.py`.
Lo script si ferma e dice quali componenti non hanno ancora la spiegazione.

```
python3 sim/circuito/crea_circuito.py            # con KiCad 9 installato (kicad-cli e python con pcbnew)
python3 sim/circuito/crea_circuito.py --docker   # con l'immagine docker kicad/kicad:9.0
```

Se KiCad non trova i modelli 3D, indicare la cartella con `KICAD9_3DMODEL_DIR=...`.
Su Ubuntu, se `python3` non vede il modulo `pcbnew`, usare `KICAD_PYTHON=/usr/bin/python3`.

| File | Cosa fa |
|---|---|
| `crea_circuito.py` | esporta schema (SVG) e render 3D, ritaglia l'immagine, scrive `sim/emulatore/circuito.js` e `sim/emulatore/circuito/` |
| `estrai.py` | (gira dentro KiCad) legge dove sta ogni componente nello schema e sulla PCB |
| `svg_leggero.py` | alleggerisce lo schema: testo vero al posto delle scritte a tratti, barre sopra i segnali attivi bassi |
| `reti.py` | raggruppa i fili dello schema per rete (segnale): servono per toccare un filo e per i segnali dal vivo |
| `descrizioni.py` | la spiegazione in italiano di ogni componente |

La schedina programmatore è mostrata **da sotto**, come si vede aprendo lo sportellino; il modulo
XIAO non ha un modello 3D in KiCad e viene disegnato dallo script.
