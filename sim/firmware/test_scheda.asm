; ===========================================================================
; test_scheda.asm - firmware di collaudo per lo Z80 Pocket Trainer rev. A
;
; Serve sia nell'emulatore sia sulla scheda vera, appena montata:
;   1. prova tutta la SRAM (8000-FFFF) con due passate;
;   2. accende il MAX7219 e scrive "PASS" (oppure "Er" + indirizzo guasto
;      e si ferma con HALT: si accende il LED rosso);
;   3. poi mostra "000000" e legge la tastiera:
;        tasti 0-F -> la cifra entra da destra, come su una calcolatrice
;        ADDR      -> azzera (000000)
;        DATA      -> scrive "dAtA"
;        NEXT      -> scrive "nE  "
;        RUN       -> scrive "run"
;
; Assemblare (Ubuntu: sudo apt install z80asm):
;     z80asm -i test_scheda.asm -o test_scheda.bin
;
; Hardware (dalla netlist):
;   OUT (qualsiasi porta) -> 74HCT273: D0-D4 righe tastiera (attive basse),
;                            D5 = DIN, D6 = CLK, D7 = LOAD del MAX7219
;   IN  (qualsiasi porta) <- 74HCT244: D0-D3 colonne (0 = tasto premuto),
;                            D4-D7 sempre 0
; ===========================================================================

PORTA:   equ 0x00        ; l'I/O non e' decodificato: va bene ogni numero
RIGHE:   equ 0x1F        ; D0-D4 alte = nessuna riga selezionata
DIN:     equ 0x20
CLK:     equ 0x40
LOAD:    equ 0x80

DISP:    equ 0x8000      ; 6 byte: segmenti da mostrare (DS1..DS6)
HEXBUF:  equ 0x8008      ; 6 byte: cifre esadecimali scritte con i tasti
ULTIMO:  equ 0x8010      ; ultimo tasto letto

         org 0x0000
inizio:
         di
         ld a,RIGHE
         out (PORTA),a

; ---------------------------------------------------------------------------
; Prova RAM senza usare lo stack (lo stack sta proprio nella RAM da provare).
; Passata 1: scrive in ogni cella (byte basso XOR byte alto dell'indirizzo),
; cosi' un piedino d'indirizzo scollegato o in corto si nota.
; Passata 2: rilegge, poi scrive e rilegge il valore complementato.
; ---------------------------------------------------------------------------
         ld hl,0x8000
scrivi:  ld a,l
         xor h
         ld (hl),a
         inc hl
         ld a,h
         or l
         jr nz,scrivi            ; HL torna a 0000 dopo FFFF
         ld hl,0x8000
leggi:   ld a,l
         xor h
         cp (hl)
         jr nz,ram_ko
         cpl
         ld (hl),a
         cp (hl)
         jr nz,ram_ko
         inc hl
         ld a,h
         or l
         jr nz,leggi

         ld sp,0x0000            ; il primo PUSH va in FFFF
         call max_init
         ld hl,txt_pass
         call testo
         ld b,100                ; circa 1 secondo
attesa:  call pausa10
         djnz attesa
         jr tastiera

ram_ko:  ld sp,0x0000            ; HL = indirizzo che non funziona
         push hl
         call max_init
         pop hl
         ld a,0x4F               ; "E"
         ld (DISP+0),a
         ld a,0x05               ; "r"
         ld (DISP+1),a
         ld a,h
         ld de,DISP+2
         call byte_hex
         ld a,l
         call byte_hex
         call mostra
         halt                    ; LED HALT acceso = errore

; ---------------------------------------------------------------------------
; Ciclo principale: legge la tastiera e aggiorna il display
; ---------------------------------------------------------------------------
tastiera:
         ld hl,HEXBUF
         ld b,6
azzera:  ld (hl),0
         inc hl
         djnz azzera
         call mostra_hex
ciclo:   call leggi_tasto
         cp 0xFF
         jr z,ciclo              ; nessun tasto
         ld (ULTIMO),a
         call pausa10            ; antirimbalzo
rilascio:
         call leggi_tasto        ; aspetta che il tasto venga lasciato
         cp 0xFF
         jr nz,rilascio
         call pausa10
         ld a,(ULTIMO)
         cp 16
         jr nc,funzione
         ; tasto 0-F: le cifre scorrono a sinistra, la nuova entra a destra
         push af
         ld hl,HEXBUF+1
         ld de,HEXBUF
         ld bc,5
         ldir
         pop af
         ld (HEXBUF+5),a
         call mostra_hex
         jr ciclo
funzione:
         cp 16
         jr z,tastiera           ; ADDR: azzera
         ld hl,txt_data
         cp 17
         jr z,f_testo
         ld hl,txt_next
         cp 18
         jr z,f_testo
         ld hl,txt_run
f_testo: call testo
         jr ciclo

; ---------------------------------------------------------------------------
; leggi_tasto: A = codice del tasto (0-15 cifre, 16 ADDR, 17 DATA, 18 NEXT,
; 19 RUN) oppure 0xFF se nessun tasto e' premuto. Codice = riga*4 + colonna.
; ---------------------------------------------------------------------------
leggi_tasto:
         ld c,0                  ; riga 0..4
         ld b,0xFE               ; maschera: riga 0 bassa
lt_riga: ld a,b
         and RIGHE
         out (PORTA),a
         in a,(PORTA)
         and 0x0F
         cp 0x0F
         jr nz,lt_trovato
         rlc b
         inc c
         ld a,c
         cp 5
         jr nz,lt_riga
         ld a,RIGHE
         out (PORTA),a
         ld a,0xFF
         ret
lt_trovato:
         ld d,0                  ; colonna = primo bit a 0
lt_col:  rrca
         jr nc,lt_fine
         inc d
         jr lt_col
lt_fine: ld a,RIGHE
         out (PORTA),a
         ld a,c
         add a,a
         add a,a
         add a,d
         ret

; ---------------------------------------------------------------------------
; MAX7219: invio di un comando (B = registro, C = dato) a 16 bit, MSB prima.
; Il dato entra sul fronte di salita di CLK, si memorizza sul fronte di
; salita di LOAD.
; ---------------------------------------------------------------------------
max_init:
         ld bc,0x0F00            ; display test spento
         call max_scrivi
         ld bc,0x0900            ; nessuna decodifica: comandiamo i segmenti
         call max_scrivi
         ld bc,0x0B05            ; scan limit: 6 cifre (DIG0-DIG5)
         call max_scrivi
         ld bc,0x0A08            ; luminosita' media
         call max_scrivi
         ld bc,0x0C01            ; esce dallo shutdown
         jp max_scrivi

max_scrivi:
         ld a,b
         call max_8bit
         ld a,c
         call max_8bit
         ld a,RIGHE|LOAD
         out (PORTA),a
         ld a,RIGHE
         out (PORTA),a
         ret

max_8bit:
         ld e,a
         ld d,8
m8_bit:  ld a,RIGHE
         sla e                   ; bit 7 nel carry
         jr nc,m8_zero
         or DIN
m8_zero: out (PORTA),a
         or CLK
         out (PORTA),a
         and 0xFF-CLK
         out (PORTA),a
         dec d
         jr nz,m8_bit
         ret

; mostra: copia i 6 byte di DISP nelle cifre 1..6 del MAX7219
mostra:
         ld hl,DISP
         ld b,1
mo_cifra:
         ld c,(hl)
         push hl
         push bc
         call max_scrivi
         pop bc
         pop hl
         inc hl
         inc b
         ld a,b
         cp 7
         jr nz,mo_cifra
         ret

; testo: copia 6 byte di segmenti da (HL) e li mostra
testo:
         ld de,DISP
         ld bc,6
         ldir
         jr mostra

; mostra_hex: converte HEXBUF in segmenti e li mostra
mostra_hex:
         ld hl,HEXBUF
         ld de,DISP
         ld b,6
mh_cifra:
         ld a,(hl)
         call cifra_seg
         ld (de),a
         inc hl
         inc de
         djnz mh_cifra
         jr mostra

; byte_hex: scrive A come due cifre in (DE), DE += 2
byte_hex:
         push af
         rrca
         rrca
         rrca
         rrca
         call cifra_seg
         ld (de),a
         inc de
         pop af
         call cifra_seg
         ld (de),a
         inc de
         ret

; cifra_seg: A (0-15) -> segmenti
cifra_seg:
         push hl
         and 0x0F
         ld hl,font
         add a,l
         ld l,a
         ld a,0
         adc a,h
         ld h,a
         ld a,(hl)
         pop hl
         ret

; pausa10: circa 10 ms a 4 MHz
pausa10:
         push bc
         ld bc,1540
p10:     dec bc
         ld a,b
         or c
         jr nz,p10
         pop bc
         ret

; Segmenti senza decodifica: bit 7..0 = DP A B C D E F G
font:    defb 0x7E,0x30,0x6D,0x79,0x33,0x5B,0x5F,0x70   ; 0-7
         defb 0x7F,0x7B,0x77,0x1F,0x4E,0x3D,0x4F,0x47   ; 8-F
txt_pass: defb 0x67,0x77,0x5B,0x5B,0x00,0x00          ; "PASS  "
txt_data: defb 0x3D,0x77,0x0F,0x77,0x00,0x00          ; "dAtA  "
txt_next: defb 0x15,0x4F,0x00,0x00,0x00,0x00          ; "nE    "
txt_run:  defb 0x05,0x1C,0x15,0x00,0x00,0x00          ; "run   "
