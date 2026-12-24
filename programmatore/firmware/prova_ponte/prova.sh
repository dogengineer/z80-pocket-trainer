#!/bin/sh
# Prova il collegamento con l'emulatore senza la scheda: il firmware dell'ESP32 gira sul computer, con gli
# MCP23S17 simulati, e comanda lo Z80 emulato di scheda_finta.js. Il Wi-Fi sono porte vere del computer.
#   sh prova.sh          prova automatica del protocollo (serve g++ e Node.js 22)
#   sh prova.sh resta    resta acceso: nell'emulatore scrivi l'indirizzo 127.0.0.1:8080 e premi «Collega la scheda vera»
#                        (tasti e display della scheda finta: http://127.0.0.1:8090)
set -e
cd "$(dirname "$0")"
python3 - <<'P'
import re
src = open('../programmatore_eeprom/programmatore_eeprom.ino').read()
open('sketch.inc', 'w').write(re.sub(r'#include <.*>\n', '', src))
P
g++ -std=c++17 -O1 -I../programmatore_eeprom -o prova finto_esp32.cpp
trap 'rm -f prova sketch.inc' EXIT
if [ "$1" = resta ]; then node scheda_finta.js; else
  CHIP=vero node scheda_finta.js spegni spenta
  CHIP=clone node scheda_finta.js spegni spenta
  CHIP=sordo node scheda_finta.js spegni sveglia
  node scheda_finta.js prova
fi
