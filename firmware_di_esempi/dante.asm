; ===========================================================================
; dante.asm - firmware di prova: Dante, Inferno, canto V, versi 100-108
;
; Fa scorrere le tre terzine sui sei display, da capo all'infinito.
; Non usa il monitor: prende il suo posto nella EEPROM, da 0000.
;
; Nell'emulatore: tab Firmware, «Modifica il codice», «Carica firmware»
; (oppure «Carica .bin» con dante.bin, che è lo stesso programma già tradotto).
;
; Assemblare a mano:   z80asm -i dante.asm -o dante.bin
;
; Sui 7 segmenti niente accenti (sì diventa si), M, V e Q sono approssimate.
; ===========================================================================

PORTA:   equ 0x00           ; porta di uscita (74HCT273): comanda anche il display
DIN:     equ 0x20           ; bit 5: il dato per il MAX7219
CLK:     equ 0x40           ; bit 6: il «tac» che gli fa leggere il dato
LOAD:    equ 0x80           ; bit 7: «ho finito, usa quello che ti ho mandato»
CIFRE:   equ 6              ; quanti display ci sono
LENTO:   equ 25             ; attesa per ogni lettera: 25 x 10 ms = 0,25 secondi

         org 0x0000
; --- 1. partenza: lo Z80 comincia da qui dopo l'accensione o il RESET
inizio:  di                 ; niente interruzioni
         ld sp,0xFF00       ; lo stack sta in cima alla RAM: serve per CALL e PUSH
         ld hl,comandi      ; HL = elenco dei comandi che accendono il display
prepara: ld b,(hl)          ; B = numero del registro del MAX7219
         inc hl
         ld c,(hl)          ; C = valore da metterci
         inc hl
         call manda         ; lo mando al MAX7219
         ld a,b
         cp 0x0C            ; era il comando 0C, l'ultimo dell'elenco?
         jr nz,prepara      ; no: mando il prossimo

; --- 2. scorrimento: una finestra di 6 lettere che avanza lungo il testo
daccapo: ld hl,versi        ; HL = prima lettera della finestra
passo:   push hl            ; metto da parte l'inizio della finestra
         ld b,1             ; B = display da scrivere: comincio dal primo a sinistra
lettera: ld a,(hl)          ; A = codice ASCII della lettera
         or a               ; è il byte 00, la fine del testo?
         jr z,finito        ; sì: ricomincio da capo
         call disegno       ; C = segmenti da accendere per quella lettera
         call manda         ; li mando al display numero B
         inc hl             ; lettera dopo
         inc b              ; display dopo
         ld a,b
         cp CIFRE+1         ; ho riempito tutti e sei i display?
         jr nz,lettera      ; no: continuo
         call attesa        ; lascio il tempo di leggere
         pop hl             ; riprendo l'inizio della finestra
         inc hl             ; e la sposto avanti di una lettera
         jr passo
finito:  pop hl             ; tolgo dallo stack l'inizio della finestra
         jr daccapo         ; si ricomincia, per sempre

; --- da lettera a segmenti: entra A = codice ASCII, esce C. Conserva B e HL
disegno: cp 0x61            ; confronto con 61 (la a): è una minuscola?
         jr c,maiusc        ; più piccolo di 61: no
         sub 0x20           ; sì: togliendo 20 diventa maiuscola
maiusc:  sub 0x20           ; la tabella parte dallo spazio, che ha codice 20
         push hl
         ld hl,tabella
         ld e,a
         ld d,0             ; DE = posizione della lettera nella tabella
         add hl,de
         ld c,(hl)          ; C = disegno della lettera
         pop hl
         ret

; --- manda al MAX7219 16 bit: prima B (registro), poi C (valore). Conserva BC e HL
manda:   ld a,b
         call otto          ; i primi 8 bit
         ld a,c
         call otto          ; gli altri 8
         ld a,LOAD
         out (PORTA),a      ; LOAD sale: il MAX7219 usa i 16 bit ricevuti
         xor a
         out (PORTA),a      ; LOAD scende
         ret

; --- manda gli 8 bit di A, uno alla volta, dal più pesante
otto:    ld e,a             ; E = byte da mandare
         ld d,8             ; D = bit che mancano
bit1:    xor a
         sla e              ; il bit più a sinistra esce e finisce nel flag C
         jr nc,bit2         ; era 0: DIN resta a 0
         ld a,DIN           ; era 1: DIN va a 1
bit2:    out (PORTA),a      ; metto il bit sulla linea DIN, con CLK basso
         or CLK
         out (PORTA),a      ; CLK sale: il MAX7219 legge il bit
         and 0xFF-CLK
         out (PORTA),a      ; CLK scende
         dec d
         jr nz,bit1         ; ripeto per tutti gli 8 bit
         ret

; --- aspetta LENTO x 10 millisecondi
attesa:  ld b,LENTO
dieci:   ld de,1540         ; 1540 giri da 26 cicli = 10 ms a 4 MHz
giro:    dec de
         ld a,d
         or e               ; DE è arrivato a 0?
         jr nz,giro
         djnz dieci
         ret

; --- comandi per il MAX7219: registro, valore
comandi: defb 0x0F,0x00     ; prova dei segmenti: spenta
         defb 0x09,0x00     ; decido io i segmenti, uno per uno
         defb 0x0B,CIFRE-1  ; usa 6 display
         defb 0x0A,0x08     ; luminosità media (da 0 a F)
         defb 0x0C,0x01     ; acceso (deve restare l'ultimo)

; --- disegni delle lettere, codici ASCII da 20 a 5F (bit 7 = punto, bit 6 = A ... bit 0 = G)
tabella: defb 0x00,0xA0,0x22,0x00,0x5B,0x00,0x00,0x02 ; spazio ! " # $ % & '
         defb 0x4E,0x78,0x00,0x00,0x80,0x01,0x80,0x25 ; ( ) * + , - . /
         defb 0x7E,0x30,0x6D,0x79,0x33,0x5B,0x5F,0x70 ; 0 1 2 3 4 5 6 7
         defb 0x7F,0x7B,0x09,0x09,0x00,0x09,0x00,0x65 ; 8 9 : ; < = > ?
         defb 0x7D,0x77,0x1F,0x4E,0x3D,0x4F,0x47,0x5E ; @ A B C D E F G
         defb 0x37,0x06,0x3C,0x57,0x0E,0x76,0x15,0x7E ; H I J K L M N O
         defb 0x67,0x73,0x05,0x5B,0x0F,0x3E,0x1C,0x2A ; P Q R S T U V W
         defb 0x37,0x3B,0x6D,0x4E,0x13,0x78,0x62,0x08 ; X Y Z [ \ ] ^ _

; --- il testo: 6 spazi, i versi, 6 spazi e un byte 00 che segna la fine
versi:   defm "      "
         defm "Amor, ch'al cor gentil ratto s'apprende   "
         defm "prese costui de la bella persona   "
         defm "che mi fu tolta; e 'l modo ancor m'offende.      "
         defm "Amor, ch'a nullo amato amar perdona,   "
         defm "mi prese del costui piacer si forte,   "
         defm "che, come vedi, ancor non m'abbandona.      "
         defm "Amor condusse noi ad una morte:   "
         defm "Caina attende chi a vita ci spense.   "
         defm "Queste parole da lor ci fuor porte."
         defm "      "
         defb 0
