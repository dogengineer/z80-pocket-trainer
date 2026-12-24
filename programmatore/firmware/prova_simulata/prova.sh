#!/bin/sh
# Prova il firmware del programmatore al computer, con MCP23S17, AT28C256 e Z80 simulati.
# Uso (da questa cartella): sh prova.sh   (serve g++)
set -e
python3 - <<'P'
src = open('../programmatore_eeprom/programmatore_eeprom.ino').read()
a = src.index('// ---- piedini del XIAO')
b = src.index('#include "rete.h"')
open('core.inc', 'w').write(src[a:b].replace('WebServer server(80);', ''))
P
g++ -std=c++17 -O1 -o prova test.cpp
./prova
g++ -std=c++17 -O1 -o prova rete.cpp     # rete di casa, password, indirizzi ammessi (rete.h)
./prova
rm -f prova core.inc
