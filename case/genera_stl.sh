#!/bin/sh
# Rigenera le quote dalla PCB, gli STL e le immagini di anteprima.
# Uso (dalla cartella case):  sh genera_stl.sh
set -e
cd "$(dirname "$0")"
python3 genera_quote.py
mkdir -p stl render
for p in coperchio fondo sportellino tasti_cifre tasti_comandi prova; do
    echo "STL: $p"
    xvfb-run -a openscad -D "parte=\"$p\"" -o "stl/$p.stl" case.scad
done
# assieme completo con le schede vere esportate da KiCad: solo da guardare (non da stampare)
echo "STL: assieme"
python3 genera_assieme.py
# immagini (su un PC senza schermo serve xvfb-run davanti a openscad)
img() { xvfb-run -a openscad -o "render/$1.png" --imgsize=1600,1200 --colorscheme=Tomorrow -D "parte=\"$2\"" --camera=$3 case.scad; }
img montato   tutto     60,50,-5,55,0,-25,320
img esploso   esploso   60,50,10,62,0,-30,400
img display   tutto     40,85,14,55,0,200,170
img fondo     fondo     60,50,10,45,0,-25,280
img fianco    tutto     60,50,-5,90,0,90,260
img davanti   tutto     60,50,-5,90,0,0,380
img sinistra  tutto     60,50,-5,90,0,-90,330
img sotto     tutto     60,50,-10,135,0,-35,320
xvfb-run -a openscad -o render/dall_alto.png --imgsize=1600,1200 --colorscheme=Tomorrow -D 'parte="tutto"' --camera=60,50,0,0,0,0,300 --projection=o case.scad
