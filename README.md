# Z80 Pocket Trainer, rev. A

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
| Alimentazione | 5 V da USB-C, fusibile PTC 500 mA |
| PCB | 120 x 100 mm, 2 strati, tutto a foro passante, integrati su zoccolo |
| Debug | Connettore J2 a 8 pin per oscilloscopio o analizzatore logico |

## File

- `z80_pocket_trainer.kicad_pro`, `.kicad_sch`, `.kicad_pcb`: progetto KiCad 9
- `z80_pocket_trainer.kicad_dru`: regole DRC aggiuntive (USB-C a passo fine)
- `gerber_JLCPCB_z80_pocket_trainer.zip`: Gerber e forature pronti per JLCPCB
- `produzione/jlcpcb_pcba/`: BOM e CPL per farsi montare i componenti da JLCPCB, con la guida passo passo
- `sim/`: prove digitali prima della produzione (verifica collegamenti, emulatore, firmware monitor, esempi): istruzioni in [sim/README.md](sim/README.md)
- `case/`: case stampabile in 3D (OpenSCAD + STL pronti), con display a raso, finestre su Z80 ed EEPROM (vano per power bank opzionale): istruzioni in [case/README.md](case/README.md)

Stato verifiche: ERC 0 errori, DRC 0 errori e 0 collegamenti mancanti.

## Stato

Revisione A preliminare: il firmware monitor in Assembly Z80 è da scrivere e la scheda va provata su un prototipo.
