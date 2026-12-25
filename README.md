# Z80 Pocket Trainer, rev. B

**Prova l'emulatore nel browser:** [dogengineer.github.io/z80-pocket-trainer](https://dogengineer.github.io/z80-pocket-trainer/)

Microcomputer didattico a 8 bit basato sullo Zilog Z80, ispirato ai sistemi di fine anni '70. Si programma in linguaggio macchina dalla tastiera esadecimale, senza un computer collegato.

## Caratteristiche

| | |
| --- | --- |
| CPU | Zilog Z84C0020PEC a 4 MHz |
| Memoria | 32 KB EEPROM AT28C256 (0000h-7FFFh) e 32 KB SRAM AS6C62256 (8000h-FFFFh) |
| Display | 6 cifre LED a 7 segmenti pilotate da MAX7219 (4 indirizzo, 2 dato) |
| Tastiera | 20 tasti (0-F, ADDR, DATA, NEXT, RUN) e RESET separato |
| I/O | 74HCT273 in uscita (righe tastiera e MAX7219), 74HCT244 in ingresso (colonne) |
| Alimentazione | batteria 18650 sulla schedina programmatore (IP5306, fusibili PTC 3 A su USB e batteria); USB-C J1 con fusibile 500 mA predisposta ma **da non montare insieme alla schedina** |
| PCB | 120 x 100 mm, 2 strati, tutto a foro passante, integrati su zoccolo |
| Debug | Connettore J2 a 9 pin per oscilloscopio o analizzatore logico: GND, CLK, /MREQ, /IORQ, /RD, /WR, /HALT, /RESET, /M1 |
| Programmatore | (rev. B) schedina sotto la scheda con ESP32 Wi-Fi che scrive la EEPROM senza toglierla: connettore PROG J3 2 x 20 |

## File

- `z80_pocket_trainer.kicad_pro`, `.kicad_sch`, `.kicad_pcb`: progetto KiCad 9 (schema «classico» con i fili, diviso in blocchi)
- `schema_z80_pocket_trainer.pdf`: lo schema in PDF
- `lib/` e `fp-lib-table`: impronte del progetto (la USB-C J1 con la serigrafia fermata al bordo della scheda)
- `z80_pocket_trainer.kicad_dru`: regole DRC aggiuntive (USB-C a passo fine)
- `gerber_JLCPCB_z80_pocket_trainer.zip`: Gerber e forature pronti per JLCPCB
- `produzione/jlcpcb_pcba/`: BOM e CPL per farsi montare i componenti da JLCPCB, con la guida passo passo
- `sim/`: prove digitali prima della produzione (verifica collegamenti, emulatore, firmware monitor, esempi): istruzioni in [sim/README.md](sim/README.md)
- [PRIMA_ACCENSIONE.md](PRIMA_ACCENSIONE.md): come dare corrente alla prima scheda, un pezzo alla volta
- `programmatore/`: (rev. B) schedina con XIAO ESP32-C3 che scrive la EEPROM via Wi-Fi, con firmware Arduino: istruzioni in [programmatore/README.md](programmatore/README.md), ordine a JLCPCB in [GUIDA_ORDINE_SCHEDINA.md](programmatore/jlcpcb_pcba/GUIDA_ORDINE_SCHEDINA.md); può anche collegare la scheda all'emulatore, vedi [programmatore/COLLEGAMENTO.md](programmatore/COLLEGAMENTO.md)
- `case/`: case stampabile in 3D (OpenSCAD + STL pronti), con display a raso, finestre su Z80 ed EEPROM sportellino sotto per lo XIAO e fessura per la sua USB-C (vano per power bank opzionale): istruzioni in [case/README.md](case/README.md)

Stato verifiche: ERC 0 errori, DRC 0 errori e 0 collegamenti mancanti.

## Novità della rev. B

- Connettore PROG (J3, 2 x 20) sul lato saldature, nella fascia tra display e Z80.
- /WE della EEPROM non più fisso a +5 V: va al connettore, con pull-up R18 da 10k (senza schedina la EEPROM resta protetta come prima).
- /BUSACK dello Z80 portato al connettore (nella rev. A era scollegato).
- /M1 dello Z80 portato al connettore DEBUG, che ora ha 9 piedini.
- C15 da 10 µF accanto al MAX7219, come chiede il costruttore.
- Schedina: lo XIAO prende i 5 V con un solo diodo in serie (D4) quando si va a batteria; batteria, ricarica e uscita passano in zone di rame larghe.
- Schedina: protezione dai picchi della presa USB-C (D5) e se la batteria è messa al contrario (Q2), segni + e −, connettori da 3 A per batteria e USB-C, resistenze R10-R13 tra XIAO e U4.
- Sbroglio rifatto; ERC 0 errori, DRC 0 errori e 0 collegamenti mancanti.
- Case più alto (circa 40 mm invece di 25) per far stare sotto la schedina e la batteria 18650.
- Alimentazione dalla schedina: batteria 18650 con caricatore IP5306, presa USB-C di ricarica e interruttore sul case; fessure per il calore nel fondo e dietro.

La scheda funziona anche senza schedina, ma allora va alimentata dalla sua presa USB-C: in quel caso monta J1, R12, R13 e F1 (nella rev. B sono segnati «non montare» perché la corrente arriva dalla schedina) e puoi lasciare vuoto J3. **Mai le due cose insieme**: con la schedina e il suo ponticello JP2 saldato, J1 e F1 non vanno montati.

## Stato

Revisione B, pronta per il primo prototipo. Verificato al computer: ERC e DRC senza errori su tutte e due le schede, collegamenti controllati chip per chip, firmware monitor e programmi d'esempio provati nell'emulatore, firmware della schedina ESP32 provato in simulazione. Resta da provare la scheda vera.
