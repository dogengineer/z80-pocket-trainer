; ===========================================================================
; monitor.asm - firmware monitor dello Z80 Pocket Trainer rev. B
;
; Assemblare (Ubuntu: sudo apt install z80asm):
;     z80asm -i monitor.asm -o monitor.bin
;
; USO
;   All'accensione e dopo RESET scorre la scritta "Z80 MAIErOn" (circa 3,6 s);
;   un tasto qualsiasi la interrompe e vale gia' come primo tasto.
;   Display in modo MEMORIA:   AAAA DD   (indirizzo, contenuto)
;     ADDR        -> si scrive l'indirizzo con i tasti 0-F (punto sulla 4a cifra)
;     DATA        -> si scrive il byte con i tasti 0-F (punto sulla 6a cifra)
;     NEXT        -> cella successiva (resta in ADDR o DATA)
;     NEXT tenuto premuto 1 secondo -> cella precedente
;     RUN         -> esegue UNA istruzione dall'indirizzo mostrato (passo-passo)
;     RUN tenuto premuto 1 secondo -> "run": esegue il programma a piena velocita'
;     DATA tenuto premuto 1 secondo -> luminosita' del display: "Lu  n" con
;                    n = 1-4 (ogni volta il livello dopo; resta anche dopo RESET)
;     ADDR tenuto premuto 1 secondo -> apre i registri, senza eseguire niente:
;                    PC e' il punto in cui si e' fermato il programma
;
;   Display in modo REGISTRI:  nome + valore, es.  PC.8002   AF.4200
;     NEXT        -> registro successivo: PC AF bC dE HL SP IH(=IX) IY
;                    e i registri ombra A.F. b.C. d.E. H.L. (due punti)
;     NEXT tenuto -> registro precedente
;     RUN         -> un altro passo dal PC
;     RUN tenuto  -> continua a piena velocita' dal PC
;     DATA        -> registri in tempo reale: esegue da solo un'istruzione ogni
;                    mezzo secondo e aggiorna il valore sul display. Intanto
;                    NEXT cambia registro; DATA ferma (o RUN, un passo alla volta).
;                    Si ferma da solo alla fine del programma ("FinE"), su HALT
;                    ("HALt") e se il passo non si puo' fare ("Err")
;     1-9         -> velocita' del tempo reale: 1 = lento (2,5 s), 5 = mezzo
;                    secondo, 9 = veloce (0,05 s). 0 = quella di partenza.
;                    Scrive "UEL  n"; vale fino al RESET
;     ADDR        -> torna alla memoria, all'indirizzo del PC
;     ADDR tenuto -> resta nei registri e torna al primo, PC
;
;   Fine di un programma: invece di 76 (HALT) scrivere FF (RST 38h).
;   Il monitor riprende il controllo, salva tutti i registri e li mostra.
;   Con HALT invece la CPU si ferma (LED rosso) e serve il tasto RESET.
;
; MEMORIA
;   8000-FDFF  libera per i programmi (lo stack del programma parte da FE00)
;   FE00-FFFF  riservata al monitor
;   Il RESET non cancella la RAM: il programma resta dov'e'. Se arriva a meta'
;   di un passo, il monitor rimette a posto i byte sostituiti con FF.
;
; COLLEGAMENTO CON L'EMULATORE (facoltativo)
;   La schedina ESP32 ferma lo Z80 per un attimo (/BUSREQ) e legge o scrive
;   la "cassetta della posta" in FF50-FF6F: i tasti premuti, i tasti mandati
;   dall'emulatore, il "via" per il passo successivo. Senza schedina non
;   cambia niente. Spiegazione completa in programmatore/COLLEGAMENTO.md.
;
; LIMITI DEL PASSO-PASSO (tecnica a "breakpoint": il monitor mette un FF
; temporaneo dopo l'istruzione e sull'eventuale destinazione del salto)
;   - funziona solo con programmi in RAM (da 8000h);
;   - le CALL a routine in EEPROM vengono eseguite tutte in un passo;
;   - JP o JR verso se stessi (JR $) e i RST diversi da FF non si possono
;     eseguire passo-passo: il display mostra "Err";
;   - lo stack del programma (SP) deve stare in RAM: a ogni passo il monitor
;     scrive 4 byte subito sotto SP.
;   - durante il passo, nella cella subito dopo l'istruzione c'e' FF: chi la
;     legge come dato, o la copia (LDIR di un programma che copia se stesso),
;     trova FF. A piena velocita' (RUN tenuto) non succede.
; ===========================================================================

PORTA:   equ 0x00
RIGHE:   equ 0x1F
DIN:     equ 0x20
CLK:     equ 0x40
LOAD:    equ 0x80

USER_SP: equ 0xFE00
MON_SP:  equ 0xFF00
DISP:    equ 0xFF00      ; 6 byte di segmenti
INDIR:   equ 0xFF08      ; indirizzo mostrato (2 byte)
MODO:    equ 0xFF0A      ; 0 = memoria/indirizzo, 1 = memoria/dato, 2 = registri
REGN:    equ 0xFF0B      ; registro mostrato (0-11)
PASSO:   equ 0xFF0C      ; 1 = breakpoint piazzati
BP1:     equ 0xFF0D      ; indirizzo breakpoint 1 (0 = nessuno)
BP1V:    equ 0xFF0F      ; byte originale
BP2:     equ 0xFF10
BP2V:    equ 0xFF12
LUNG:    equ 0xFF13      ; lunghezza istruzione
TASTO:   equ 0xFF14
VIVO:    equ 0xFF15      ; 1 = registri in tempo reale: i passi vanno da soli
CONTO:   equ 0xFF16      ; quanto manca al prossimo passo (x 10 ms)
VIVO_T:  equ 50          ; tempo tra un passo e l'altro: 50 x 10 ms = mezzo secondo
RITMO:   equ 0xFF17      ; tempo scelto adesso con i tasti 0-9 (x 10 ms)
FERMO:   equ 0xFF18      ; dove sono i disegni dell'ultimo RISULTATO: TASTO li rimette sul display (0 = nessuno)
; luminosita' del display: fuori dalla zona azzerata all'avvio, cosi'
; resta dopo un RESET (LUMIK = LUMI xor 5Ah dice se il valore e' buono)
LUMI:    equ 0xFF40      ; livello 0-3
LUMIK:   equ 0xFF41      ; controllo
; cassetta della posta per la schedina ESP32 (FF50-FF6F)
P_FIRMA: equ 0xFF50      ; 5A C1 = questo monitor sa usare il collegamento
P_AVVII: equ 0xFF52      ; aumenta di 1 a ogni RESET
P_MODO:  equ 0xFF53      ; lo scrive l'ESP32: 0 scollegato, 1 collegato, 2 a passi
P_CMD:   equ 0xFF54      ; lo scrive l'ESP32, lo Z80 lo azzera quando lo prende:
                         ;   1 = tasto, 2 = esegui un passo, 3 = fine programma
P_ARG:   equ 0xFF55      ; codice del tasto (FF = nessuno; bit 6 e 7: vedi s_leggi)
P_STATO: equ 0xFF56      ; 0 = al lavoro, 1 = il monitor aspetta un tasto,
                         ;   2 = programma fermo tra due passi, 3 = servizio TASTO
P_SEQ:   equ 0xFF57      ; quanti tasti sono stati presi finora
P_PASSI: equ 0xFF58      ; quanti passi sono stati fatti finora
P_ESITO: equ 0xFF59      ; ultimo passo: 0 = fatto, 1 = non si puo' fare (o HALT)
P_TPASSO: equ 0xFF5A     ; tasto gia' pronto per TASTO e LEGGI (FF = nessuno)
P_ULT:   equ 0xFF5B      ; ultima risposta di LEGGI (per segnare il tasto una volta)
P_DENTRO: equ 0xFF5C     ; 1 = sta eseguendo un passo per l'emulatore
P_CODA:  equ 0xFF60      ; ultimi 16 tasti presi (posizione = P_SEQ and 0F)
NUMERO:  equ 0xFF70      ; i disegni di RISULTATO: 6 cifre spente, "= ", il numero (FF70-FF83)
; registri salvati del programma
S_PC:    equ 0xFF20
S_AF:    equ 0xFF22
S_BC:    equ 0xFF24
S_DE:    equ 0xFF26
S_HL:    equ 0xFF28
S_SP:    equ 0xFF2A
S_IX:    equ 0xFF2C
S_IY:    equ 0xFF2E
S_AF2:   equ 0xFF30          ; registri ombra AF' BC' DE' HL'
S_BC2:   equ 0xFF32
S_DE2:   equ 0xFF34
S_HL2:   equ 0xFF36
NREG:    equ 12              ; voci della tabella dei registri

         org 0x0000
         di
         jp avvio

; ---------------------------------------------------------------------------
; RST 38h (byte FF): fine programma o breakpoint del passo-passo
; ---------------------------------------------------------------------------
         defs 0x38-$, 0x00        ; riempimento fino a 0038h (z80asm non lo fa con org)
         jp rientro              ; 0038h: RST 38h (byte FF)

; ---------------------------------------------------------------------------
; SERVIZI DEL MONITOR per i programmi dell'utente: indirizzi FISSI, si usano
; con CALL. Conservano BC, DE, HL, IX, IY; cambiano solo A e i flag.
;   003Dh RISULTATO scrive "= " e il numero dei registri HL in decimale, per esempio "= 42":
;                 A = 0  numero intero (0-65535)
;                 A = 1  numero con segno: puo' essere sotto zero, allora scrive il meno
;                 A = 2  numero con la virgola: HL = parte intera, D = resto, E = divisore
;                        (la virgola e' il punto della cifra; al massimo 8 cifre dopo)
;                 Se non sta in 6 cifre scorre una volta, poi resta fermo l'inizio.
;                 Un tasto interrompe lo scorrimento.
;   0040h MOSTRA  display "HHHHAA": HL in 4 cifre esadecimali, A in 2
;   0043h PAUSA   aspetta A x 10 ms (A = 100 -> 1 secondo)
;   0046h TASTO   aspetta un tasto premuto e lasciato: A = codice 0-19
;   0049h LEGGI   A = tasto premuto in questo momento (0-19) o FF, senza aspettare
;   004Ch SEGM    mostra 6 byte di segmenti presi da (HL) (bit: DP A B C D E F G)
; ---------------------------------------------------------------------------
         defs 0x3D-$, 0x00
         jp s_risultato          ; 003Dh
         jp s_mostra             ; 0040h
         jp s_pausa              ; 0043h
         jp s_tasto              ; 0046h
         jp s_leggi              ; 0049h
         jp s_segm               ; 004Ch

rientro:
         ld (S_HL),hl
         pop hl                  ; indirizzo dopo l'FF
         dec hl                  ; = indirizzo dell'FF = nuovo PC
         ld (S_PC),hl
         ld (S_SP),sp
         ld sp,MON_SP
         push af
         pop hl
         ld (S_AF),hl
         ld (S_BC),bc
         ld (S_DE),de
         ld (S_IX),ix
         ld (S_IY),iy
         ex af,af'
         push af
         pop hl
         ld (S_AF2),hl
         ex af,af'
         exx
         ld (S_BC2),bc
         ld (S_DE2),de
         ld (S_HL2),hl
         exx
         call togli_trappole     ; togli i breakpoint, rimetti i byte veri
         ld a,RIGHE
         out (PORTA),a
         ld a,(P_DENTRO)         ; passo chiesto dall'emulatore: il display non cambia
         dec a
         jp z,pp_fatto
         ld a,(VIVO)             ; in tempo reale resta il registro che stai guardando
         or a
         jr nz,principale
rientro_mostra:
         call apri_registri
         jp principale

; apri_registri: passa a mostrare i registri salvati, a partire dal PC
apri_registri:
         ld a,2
         ld (MODO),a
         xor a
         ld (REGN),a
         ret

; ---------------------------------------------------------------------------
; togli_trappole: rimette nel programma i byte che il passo ha sostituito con FF
togli_trappole:
         ld a,(PASSO)
         dec a
         ret nz                  ; nessun passo in corso
         ld hl,(BP2)
         ld a,(BP2V)
         call tt_rimetti
         ld hl,(BP1)
         ld a,(BP1V)
         call tt_rimetti
         xor a
         ld (PASSO),a
         ret
tt_rimetti:                      ; HL = indirizzo (0 = nessuno), A = byte vero
         bit 7,h
         ret z                   ; nessuna trappola qui
         ld b,a
         ld a,(hl)
         inc a                   ; c'e' ancora la FF? (FF + 1 = 0)
         ret nz                  ; no: il programma ha riscritto la cella, vale la sua
         ld (hl),b
         ret

; ---------------------------------------------------------------------------
avvio:
         ld sp,MON_SP
         ld a,RIGHE
         out (PORTA),a
         ld hl,(P_FIRMA)         ; RESET a meta' di un passo? Allora nel programma c'e' ancora
         ld de,0xC15A            ; una trappola FF: va tolta prima di azzerare le variabili.
         or a                    ; Senza la firma e' la prima accensione: la RAM contiene
         sbc hl,de               ; valori a caso e non c'e' niente da rimettere a posto
         call z,togli_trappole
         ld hl,DISP              ; azzera le variabili del monitor
         ld b,0x40
av_zero: ld (hl),0
         inc hl
         djnz av_zero
         ld hl,0x8000
         ld (INDIR),hl
         ld (S_PC),hl
         ld hl,USER_SP
         ld (S_SP),hl
         ld a,VIVO_T
         ld (RITMO),a
         call ponte_avvio        ; prepara la cassetta della posta
         call max_init
         call presenta           ; scritta "Z80 MAIErOn" che scorre

principale:
         ld sp,MON_SP
         call aggiorna
pr_tasto:
         call attendi_tasto      ; A = codice tasto (RUN lungo = 20)
         cp 16
         jr c,cifra
         cp 18
         jr z,t_next
         cp 21                   ; DATA lungo: attendi_tasto ha gia' fatto tutto
         jr z,principale
         cp 24                   ; NEXT lungo: anche qui
         jr z,principale
         cp 23                   ; tempo reale: e' ora del prossimo passo
         jp z,vivo_passo
         ld hl,VIVO              ; tutti gli altri tasti fermano il tempo reale
         ld b,(hl)               ; B = 1 se stava andando
         ld (hl),0
         cp 16
         jr z,t_addr
         cp 17
         jr z,t_data
         cp 19
         jp z,t_passo
         cp 22                   ; ADDR lungo: attendi_tasto ha gia' aperto i registri
         jr z,principale
         jp t_run

; --- tasti 0-F
cifra:   ld c,a
         ld a,(MODO)
         or a
         jr z,cifra_ind
         dec a
         jr nz,cifra_reg
         ld hl,(INDIR)           ; modo dato: (INDIR) = (INDIR)*16 + cifra
         ld a,(hl)
         add a,a
         add a,a
         add a,a
         add a,a
         or c
scrivi_cifra:                    ; (l'emulatore riconosce questo punto)
         ld (hl),a               ; in EEPROM la scrittura viene ignorata
         jr principale
cifra_ind:
         ld hl,(INDIR)           ; INDIR = INDIR*16 + cifra
         add hl,hl
         add hl,hl
         add hl,hl
         add hl,hl
         ld a,l
         or c
         ld l,a
         ld (INDIR),hl
         jr principale

t_addr:  ld a,(MODO)
         cp 2
         jr nz,t_addr2
         ld hl,(S_PC)            ; dai registri: torna alla memoria sul PC
         ld (INDIR),hl
t_addr2: xor a
         ld (MODO),a
         jr principale
t_data:  ld a,(MODO)
         cp 2
         jr z,vivo_tasto         ; nei registri DATA avvia e ferma il tempo reale
         ld a,1
         ld (MODO),a
         jr principale

t_next:  ld a,(MODO)
         cp 2
         jr z,next_reg
         ld hl,(INDIR)
         inc hl
         ld (INDIR),hl
         jp principale
next_reg:
         ld a,(REGN)
         inc a
         cp NREG
         jr c,next_r2
         xor a
next_r2: ld (REGN),a
         jp principale

; indietro (NEXT tenuto): cella precedente, o registro precedente
indietro:
         ld a,(MODO)
         cp 2
         jr z,ind_reg
         ld hl,(INDIR)
         dec hl
         ld (INDIR),hl
         ret
ind_reg: ld a,(REGN)
         or a
         jr nz,ind_r2
         ld a,NREG               ; dal primo si passa all'ultimo
ind_r2:  dec a
         ld (REGN),a
         ret

cifra_reg:                       ; nei registri 0-9 scelgono la velocita' del tempo reale
         ld a,c
         cp 10
         jp nc,principale        ; A-F non fanno nulla
         push bc
         ld b,0
         ld hl,tab_ritmo
         add hl,bc
         ld a,(hl)
         ld (RITMO),a
         ld hl,txt_ritmo         ; "UEL  n": resta fino al prossimo passo o tasto
         ld de,DISP
         ld bc,6
         ldir
         pop bc
         ld a,c
         call cifra_seg
         ld (DISP+5),a
         call mostra
         jp pr_tasto
tab_ritmo: defb VIVO_T,250,200,150,100,50,35,20,10,5  ; tasti 0-9, x 10 ms

; --- registri in tempo reale (DATA nei registri): attendi_tasto risponde 23 ogni
; mezzo secondo (o il tempo scelto con 0-9) e il monitor esegue un'istruzione, come se premessi RUN
vivo_tasto:
         ld a,b                  ; stava andando? allora DATA lo ferma, e resta fermo
         xor 1
         ld (VIVO),a
         jp principale
vivo_passo:
         ld a,(VIVO)             ; con la scheda collegata il via puo' arrivare in ritardo, quando
         or a                    ; un tasto ha gia' fermato il tempo reale: allora non vale piu'
         jp z,principale
         ld hl,(S_PC)
         ld a,(hl)
         inc a                   ; FF: il programma e' finito (FF + 1 = 0)
         jr nz,t_passo
         ld (VIVO),a             ; A = 0: basta passi
         ld hl,txt_fine          ; "FinE" per un secondo, poi torna il registro
         call testo
         ld a,100
         call s_pausa
         jp principale

; --- RUN tenuto premuto: esecuzione a piena velocita'
t_run:   call pc_da_memoria
         ld a,(P_MODO)           ; collegato "a passi": aspetta l'emulatore
         cp 2
         jp z,ponte_passi
         jp riprendi

; --- RUN: un passo
t_passo: call pc_da_memoria
         ld hl,(S_PC)
         ld a,(hl)
         cp 0x76                 ; HALT: lo mostriamo senza eseguirlo
         jr nz,passo_2
         ld hl,txt_halt
         jr avviso
passo_2: call prepara_passo      ; piazza le trappole FF
         jp nc,riprendi
errore:  ld hl,txt_err
avviso:  call testo              ; la scritta resta finche' non premi un tasto
         xor a
         ld (VIVO),a             ; e il tempo reale si ferma
         jp pr_tasto

; prepara_passo: HL = PC. Mette gli FF dopo l'istruzione e sulla destinazione
; del salto. CY=1 se il passo non si puo' fare.
prepara_passo:
         ld a,h
         and 0x80
         jr z,passo_no           ; programma in EEPROM: niente passo-passo
         call analizza           ; B = lunghezza, C = 1 se c'e' un salto, DE = destinazione
         ld hl,(S_PC)            ; JR $ e JP $ saltano a se stessi e non finiscono mai: "Err"
         ld a,(hl)
         cp 0x18
         jr z,passo_se
         cp 0xC3
         jr nz,passo_1
passo_se:
         or a
         sbc hl,de
         jr z,passo_no
passo_1:
         ld a,b
         ld (LUNG),a
         ld hl,0
         ld (BP1),hl
         ld (BP2),hl
         push de
         ; breakpoint 1: istruzione successiva
         ld hl,(S_PC)
         ld e,b
         ld d,0
         add hl,de
         call ammesso
         jr nc,passo_3
         ld (BP1),hl
passo_3: pop de
         ld a,c
         or a
         jr z,passo_4
         ex de,hl                ; breakpoint 2: destinazione del salto
         call ammesso
         jr nc,passo_4
         ld de,(BP1)             ; uguale al primo? allora basta il primo
         or a
         sbc hl,de
         add hl,de
         jr z,passo_4
         ld (BP2),hl
passo_4: ld hl,(BP1)             ; almeno un breakpoint, altrimenti errore
         ld de,(BP2)
         ld a,h
         or l
         or d
         or e
         jr z,passo_no
         ld hl,(BP2)             ; prima mette al sicuro i byte originali e segna il passo,
         ld a,(hl)               ; poi piazza gli FF: cosi' un RESET a meta' li rimette sempre
         ld (BP2V),a
         ld hl,(BP1)
         ld a,(hl)
         ld (BP1V),a
         ld a,1
         ld (PASSO),a
         ld a,h
         or l
         jr z,passo_5
         ld (hl),0xFF
passo_5: ld hl,(BP2)
         ld a,h
         or l
         jr z,passo_6
         ld (hl),0xFF
passo_6: or a                    ; CY=0: tutto pronto
         ret
passo_no:
         scf
         ret

; In modo memoria il programma parte dall'indirizzo mostrato
pc_da_memoria:
         ld a,(MODO)
         cp 2
         ret z
         ld hl,(INDIR)
         ld (S_PC),hl
         ld hl,0                 ; programma nuovo: il risultato di prima non serve piu'
         ld (FERMO),hl
         ret

; ammesso: CY=1 se HL e' nella RAM dei programmi (8000-FDFF) e fuori
; dall'istruzione corrente. Da FE00 in su c'e' la memoria del monitor: un FF
; li' rovinerebbe lo stack o i registri salvati.
ammesso: ld a,h
         cp 0xFE
         jr nc,amm_mon
         bit 7,h
         jr nz,amm_ram
amm_mon: or a                    ; EEPROM o monitor: CY=0
         ret
amm_ram: push de
         ld de,(S_PC)
         or a
         sbc hl,de               ; HL - PC
         jr c,amm_si             ; prima del PC: va bene
         ld a,h
         or a
         jr nz,amm_si2
         ld a,(LUNG)
         dec a
         cp l                    ; L <= lunghezza-1 -> dentro l'istruzione
         jr nc,amm_no
amm_si2: add hl,de
         pop de
         scf
         ret
amm_si:  add hl,de
         pop de
         scf
         ret
amm_no:  add hl,de
         pop de
         or a
         ret

; ---------------------------------------------------------------------------
; riprendi: rimette i registri salvati e salta al PC del programma
; ---------------------------------------------------------------------------
riprendi:
         ld a,RIGHE
         out (PORTA),a
         ld hl,(S_AF2)           ; prima i registri ombra
         push hl
         pop af
         ex af,af'
         exx
         ld bc,(S_BC2)
         ld de,(S_DE2)
         ld hl,(S_HL2)
         exx
         ld sp,(S_SP)
         ld hl,(S_PC)
         push hl
         ld hl,(S_AF)
         push hl
         pop af
         ld bc,(S_BC)
         ld de,(S_DE)
         ld ix,(S_IX)
         ld iy,(S_IY)
         ld hl,(S_HL)
         ret

; ---------------------------------------------------------------------------
; analizza: HL = indirizzo istruzione.
;   B = lunghezza; C = 1 se puo' saltare altrove, con DE = destinazione
; ---------------------------------------------------------------------------
analizza:
         ld c,0
         ld a,(hl)
         cp 0xED
         jr z,an_ed
         cp 0xDD
         jr z,an_ix
         cp 0xFD
         jr z,an_iy
         push hl
         call lung_base
         pop hl
         and 3
         ld b,a
         ld a,(hl)
         cp 0xC3                 ; JP nn
         jr z,an_nn
         cp 0xCD                 ; CALL nn
         jr z,an_nn
         cp 0xC9                 ; RET
         jr z,an_ret
         cp 0xE9                 ; JP (HL)
         jr z,an_jphl
         cp 0x18                 ; JR e
         jr z,an_jr
         cp 0x10                 ; DJNZ e
         jr z,an_jr
         ld d,a
         and 0xE7
         cp 0x20                 ; JR NZ/Z/NC/C
         jr z,an_jr
         ld a,d
         and 0xC7
         cp 0xC2                 ; JP cc,nn
         jr z,an_nn
         cp 0xC4                 ; CALL cc,nn
         jr z,an_nn
         cp 0xC0                 ; RET cc
         jr z,an_ret
         cp 0xC7                 ; RST p
         ret nz
         ld a,d
         cp 0xFF                 ; RST 38h: fine programma, un passo normale
         ret z
         ld b,0                  ; altri RST: lunghezza 0 = nessun breakpoint, quindi "Err"
         ret
an_nn:   inc hl
         ld e,(hl)
         inc hl
         ld d,(hl)
         ld c,1
         ret
an_ret:  ld hl,(S_SP)
         ld e,(hl)
         inc hl
         ld d,(hl)
         ld c,1
         ret
an_jphl: ld de,(S_HL)
         ld c,1
         ret
an_jr:   inc hl
         ld a,(hl)               ; spostamento con segno
         inc hl                  ; HL = indirizzo dopo l'istruzione
         ld e,a
         rla
         sbc a,a                 ; D = 00 o FF
         ld d,a
         add hl,de
         ex de,hl
         ld c,1
         ret
an_ed:   inc hl
         ld a,(hl)
         ld b,2
         ld d,a
         and 0xC7
         cp 0x43                 ; LD (nn),rr / LD rr,(nn): 4 byte
         jr nz,an_ed2
         ld b,4
         ret
an_ed2:  cp 0x45                 ; RETN / RETI
         ret nz
         jr an_ret
an_ix:   ld de,(S_IX)
         jr an_idx
an_iy:   ld de,(S_IY)
an_idx:  inc hl
         ld a,(hl)
         cp 0xCB                 ; DD CB d op
         jr nz,an_idx2
         ld b,4
         ret
an_idx2: cp 0xE9                 ; JP (IX) / JP (IY)
         jr nz,an_idx3
         ld b,2
         ld c,1
         ret
an_idx3: ld b,0                  ; prefisso + HALT o due prefissi: "Err"
         cp 0x76
         ret z
         and 0xDF
         cp 0xDD
         ret z
         ld a,(hl)
         push hl
         call lung_base
         pop hl
         bit 2,a                 ; usa (HL)? allora c'e' lo spostamento d
         jr z,an_idx4
         and 3
         add a,2                 ; + il prefisso e lo spostamento
         ld b,a
         ret
an_idx4: call analizza           ; gli altri: come senza prefisso, salti compresi
         ld a,b
         or a
         ret z                   ; RST: resta "Err"
         inc b                   ; + il prefisso
         ret

; lung_base: A = codice operativo -> A = voce della tabella
lung_base:
         ld hl,tab_lung
         add a,l
         ld l,a
         ld a,0
         adc a,h
         ld h,a
         ld a,(hl)
         ret

; ---------------------------------------------------------------------------
; aggiorna: prepara il display secondo il modo e lo invia al MAX7219
; ---------------------------------------------------------------------------
aggiorna:
         ld a,(MODO)
         cp 2
         jr z,ag_reg
         ld de,DISP
         ld hl,(INDIR)
         ld a,h
         call byte_hex
         ld a,l
         call byte_hex
         ld a,(hl)
         call byte_hex
         ld a,(MODO)             ; punto decimale sulla cifra che si modifica
         or a
         ld hl,DISP+3
         jr z,ag_punto
         ld hl,DISP+5
ag_punto:
         set 7,(hl)
         jp mostra
ag_reg:  ld a,(REGN)
         ld l,a
         ld h,0
         add hl,hl
         add hl,hl               ; 4 byte per voce: 2 segmenti + indirizzo
         ld de,tab_reg
         add hl,de
         ld a,(hl)
         ld (DISP+0),a
         inc hl
         ld a,(hl)
         or 0x80                 ; punto dopo il nome
         ld (DISP+1),a
         inc hl
         ld e,(hl)
         inc hl
         ld d,(hl)
         ex de,hl                ; HL = dove e' salvato il registro
         ld e,(hl)
         inc hl
         ld d,(hl)               ; DE = valore
         push de
         ld de,DISP+2
         pop hl
         ld a,h
         call byte_hex
         ld a,l
         call byte_hex
         jp mostra

; nome (2 caratteri in segmenti) e indirizzo del valore salvato
tab_reg: defb 0x67,0x4E
         defw S_PC               ; PC
         defb 0x77,0x47
         defw S_AF               ; AF
         defb 0x1F,0x4E
         defw S_BC               ; bC
         defb 0x3D,0x4F
         defw S_DE               ; dE
         defb 0x37,0x0E
         defw S_HL               ; HL
         defb 0x5B,0x67
         defw S_SP               ; SP
         defb 0x06,0x37
         defw S_IX               ; IX (scritto "IH": la X non si puo' fare)
         defb 0x06,0x3B
         defw S_IY               ; IY
         defb 0xF7,0x47
         defw S_AF2              ; A.F. = AF' (due punti = registri ombra)
         defb 0x9F,0x4E
         defw S_BC2              ; b.C. = BC'
         defb 0xBD,0x4F
         defw S_DE2              ; d.E. = DE'
         defb 0xB7,0x0E
         defw S_HL2              ; H.L. = HL'

; ---------------------------------------------------------------------------
; attendi_tasto: aspetta un tasto e il suo rilascio. A = codice (0-19),
; oppure 20 se RUN e' stato tenuto premuto almeno 1 secondo,
; oppure 21 se DATA e' stato tenuto premuto 1 secondo (luminosita' cambiata),
; oppure 22 se ADDR e' stato tenuto premuto 1 secondo (registri aperti),
; oppure 23 se con i registri in tempo reale e' ora del prossimo passo,
; oppure 24 se NEXT e' stato tenuto premuto 1 secondo (gia' tornato indietro).
; ---------------------------------------------------------------------------
attendi_tasto:
         ld a,0xFF
         ld (P_TPASSO),a
         ld a,(RITMO)
         ld (CONTO),a
         ld a,1
         ld (P_STATO),a
at_ciclo:
         call ponte_tasto        ; tasto mandato dall'emulatore?
         jp c,at_remoto
         call leggi_tasto
         cp 0xFF
         jr nz,at_premuto
         ld a,(VIVO)
         or a
         jr z,at_ciclo           ; niente tempo reale: aspetta e basta
         ld a,(P_MODO)
         or a
         jr nz,at_ciclo          ; collegato: il 23 lo manda l'emulatore, cosi' vanno insieme
         call pausa10
         ld hl,CONTO
         dec (hl)
         jr nz,at_ciclo
         ld a,23
         jp ponte_evento
at_premuto:
         ld (TASTO),a
         call pausa10
         ld b,100                ; conta quanto resta premuto (100 x 10 ms)
at_tieni:
         push bc
         call leggi_tasto
         pop bc
         cp 0xFF
         jr z,at_lasciato
         call pausa10
         djnz at_tieni
         ld a,(TASTO)            ; tenuto 1 s
         cp 16
         jr z,at_registri
         cp 17
         jr z,at_luce
         cp 18
         jr z,at_indietro
         cp 19
         jr nz,at_rilascio
         ld hl,txt_run           ; RUN lungo: scrive "run" e aspetta il rilascio
         call testo
         ld a,20
         ld (TASTO),a
         jr at_rilascio
at_registri:                     ; ADDR lungo: i registri compaiono subito
         call apri_registri
         call aggiorna
         ld a,22
         ld (TASTO),a
         jr at_rilascio
at_luce:                         ; DATA lungo: livello di luce successivo
         call luce_su
         ld a,21
         ld (TASTO),a
         jr at_rilascio
at_indietro:                     ; NEXT lungo: cella o registro precedente, subito
         call indietro
         call aggiorna
         ld a,24
         ld (TASTO),a
at_rilascio:
         call leggi_tasto
         cp 0xFF
         jr nz,at_rilascio
at_lasciato:
         call pausa10
         ld a,(TASTO)
         jp ponte_evento         ; lo segna per l'emulatore e torna

at_remoto:                       ; tasto dell'emulatore: stessi effetti di quello vero
         and 0x3F
         ld (TASTO),a
         cp 20
         jr z,at_rem_run
         cp 22
         jr z,at_rem_registri
         cp 24
         jr z,at_rem_indietro
         cp 21
         jr nz,at_rem_fine
         call luce_su            ; DATA lungo
         ld a,80
         call s_pausa            ; "Lu  n" resta visibile 0,8 s
         jr at_rem_fine
at_rem_registri:
         call apri_registri      ; ADDR lungo: il display lo aggiorna "principale"
         jr at_rem_fine
at_rem_indietro:
         call indietro           ; NEXT lungo: anche qui il display lo aggiorna "principale"
         jr at_rem_fine
at_rem_run:
         ld hl,txt_run           ; RUN lungo
         call testo
at_rem_fine:
         ld a,(TASTO)
         jp ponte_evento

; leggi_tasto: A = codice (riga*4 + colonna) o 0xFF
leggi_tasto:
         ld c,0
         ld b,0xFE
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
         ld d,0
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

; --- implementazione dei servizi --------------------------------------------
s_mostra:
         push bc
         push de
         push hl
         push af
         ld de,DISP
         ld a,h
         call byte_hex
         ld a,l
         call byte_hex
         pop af
         push af
         call byte_hex
         call mostra
         ld hl,0                 ; sul display c'e' altro: niente risultato da rimettere
         ld (FERMO),hl
         pop af
         pop hl
         pop de
         pop bc
         ret

s_pausa: push af
         push bc
         or a
         jr z,sp_fine
         ld b,a
sp_ciclo:
         call pausa10
         djnz sp_ciclo
sp_fine: pop bc
         pop af
         ret

s_tasto: push bc
         push de
         ld a,(P_TPASSO)         ; a passi: il tasto arriva con il passo
         cp 0xFF
         jr z,st_nostro
         push af
         ld a,0xFF
         ld (P_TPASSO),a
         pop af
         jr st_fine
st_nostro:
         push hl                 ; un passo alla volta il monitor scrive sopra al risultato:
         ld hl,(FERMO)           ; mentre si aspetta il tasto va rimesso sul display
         ld a,h
         or a
         call nz,s_segm
         pop hl
         ld a,3
         ld (P_STATO),a
st_attendi:
         call ponte_tasto        ; tasto mandato dall'emulatore?
         jr c,st_remoto
         call leggi_tasto
         cp 0xFF
         jr z,st_attendi
         ld (TASTO),a
         call pausa10
st_rilascio:
         call leggi_tasto
         cp 0xFF
         jr nz,st_rilascio
         call pausa10
         ld a,(TASTO)
st_remoto:
         and 0x3F
         call ponte_evento
st_fine: pop de
         pop bc
         ret

s_leggi: push bc
         push de
         ld a,(P_DENTRO)         ; a passi: risponde l'emulatore, non la tastiera
         dec a
         jr nz,sl_nostro
         ld a,(P_TPASSO)
         jr sl_fine
; Un tasto vero, visto da LEGGI, di solito e' ancora premuto quando poi il programma
; chiama TASTO. Quello mandato dall'emulatore no: lo tengo pronto per TASTO. Nella coda
; il bit 6 dice "preso da LEGGI" e il bit 7 "tasto vero", cosi' l'emulatore puo' ripetere
; la stessa cosa.
sl_nostro:
         call ponte_tasto
         jr nc,sl_tastiera
         set 6,a
         call ponte_evento
         bit 7,a
         res 7,a                 ; (RES non cambia i flag)
         res 6,a
         jr nz,sl_fine
         ld (P_TPASSO),a
         jr sl_fine
sl_tastiera:
         call leggi_tasto
         ld b,a
         ld a,(P_ULT)            ; segna il tasto solo quando viene premuto
         cp b
         ld a,b
         jr z,sl_fine
         ld (P_ULT),a
         cp 0xFF
         jr z,sl_fine
         or 0xC0
         call ponte_evento
         and 0x3F
sl_fine:
         pop de
         pop bc
         ret

s_segm:  push bc
         push de
         push hl
         call testo
         ld hl,0                 ; sul display c'e' altro: niente risultato da rimettere
         ld (FERMO),hl
         pop hl
         pop de
         pop bc
         ret

; RISULTATO: prepara in NUMERO i disegni dell'uguale e delle cifre, poi li mostra
s_risultato:
         push af
         push bc
         push de
         push hl
         push de                 ; resto e divisore: servono dopo, per la virgola
         push af                 ; il modo (0, 1 o 2) serve due volte
         ex de,hl                ; il numero aspetta in DE
         push de
         ld hl,txt_ugual
         ld de,NUMERO
         ld bc,8
         ldir                    ; 6 cifre spente e "= "; DE = dove va il prossimo disegno
         pop hl                  ; HL = il numero
         pop af
         push af
         dec a
         jr nz,sr_intero         ; il segno conta solo con A = 1
         bit 7,h
         jr z,sr_intero          ; bit 7 a 0: il numero non e' sotto zero
         ld a,0x01
         ld (de),a               ; il meno e' il segmento G
         inc de
         xor a                   ; HL = 0 - HL: lo stesso numero senza il meno
         sub l
         ld l,a
         sbc a,a
         sub h
         ld h,a
sr_intero:
         ld bc,10000             ; quante decine di migliaia ci stanno? E cosi' via
         call sr_potenza
         ld bc,1000
         call sr_potenza
         ld bc,100
         call sr_potenza
         ld bc,10
         call sr_potenza
         ld a,l                  ; quello che resta sono le unita'
         call sr_scrivi
         pop af
         pop bc                  ; B = resto, C = divisore
         cp 2
         jr nz,sr_mostra         ; niente virgola
         ld a,b
         or a
         jr z,sr_mostra          ; resto zero: il numero e' gia' intero
         ld a,c
         or a
         jr z,sr_mostra          ; divisore zero: non c'e' niente da dividere
         dec de
         ld a,(de)
         or 0x80                 ; il punto dell'ultima cifra fa da virgola
         ld (de),a
         inc de
         ld a,8                  ; al massimo 8 cifre dopo la virgola
sr_virgola:                      ; come a scuola: resto x 10, diviso il divisore
         push af
         ld l,b
         ld h,0
         add hl,hl               ; resto x 2
         push de
         ld d,h
         ld e,l
         add hl,hl
         add hl,hl               ; resto x 8
         add hl,de               ; resto x 10
         pop de
         ld b,0                  ; BC = divisore
         call sr_quante
         ld b,l                  ; il resto nuovo
         call sr_scrivi
         pop af
         inc b
         dec b
         jr z,sr_mostra          ; resto zero: la divisione e' finita
         dec a
         jr nz,sr_virgola
sr_mostra:                       ; DE = subito dopo l'ultima cifra
         ld hl,-6
         add hl,de
         ex de,hl                ; DE = le ultime 6 cifre
         ld hl,NUMERO+7
         or a
         sbc hl,de
         jr c,sr_lungo
         jr z,sr_lungo
         ex de,hl                ; fino a 4 cifre: ci sta tutto, a destra
         jr sr_ferma
sr_lungo:                        ; da 5 cifre in su toglie lo spazio dopo l'uguale
         ld hl,NUMERO+6
         ld (hl),0
         inc hl
         ld (hl),0x09
         ld a,l
         cp e
         jr z,sr_ferma           ; 5 cifre: ora ci sta
         ld hl,NUMERO+2          ; HL = finestra di 6 cifre: il numero entra da destra
sr_scorre:
         call s_segm
         ld b,40                 ; 40 x 10 ms = 0,4 secondi per passo
sr_attesa:
         call pausa10
         push bc                 ; leggi_tasto usa BC e DE per se'
         push de
         call leggi_tasto
         pop de
         pop bc
         inc a                   ; FF + 1 = 0: nessun tasto
         jr nz,sr_inizio         ; un tasto: basta scorrere
         djnz sr_attesa
         ld a,l
         cp e                    ; siamo alle ultime 6 cifre?
         inc hl                  ; (INC HL non cambia i flag)
         jr nz,sr_scorre
sr_inizio:
         ld hl,NUMERO+7          ; alla fine resta fermo l'inizio: "=" e 5 cifre
sr_ferma:
         call s_segm
         ld (FERMO),hl           ; lo ricorda per TASTO
         pop hl
         pop de
         pop bc
         pop af
         ret

; sr_potenza: scrive quante volte BC sta in HL. Gli zeri davanti al numero non si scrivono
sr_potenza:
         call sr_quante
         or a
         jr nz,sr_scrivi
         dec de                  ; e' zero: prima c'e' gia' una cifra?
         ld a,(de)
         inc de
         cp 2                    ; 0 = spenta, 1 = il meno
         ret c                   ; no: questo zero non serve
         xor a
; sr_scrivi: aggiunge al numero la cifra che c'e' in A
sr_scrivi:
         call cifra_seg
         ld (de),a
         inc de
         ret
; sr_quante: A = quante volte BC sta in HL, HL = quello che resta
sr_quante:
         ld a,0xFF
sr_toglie:
         inc a
         or a                    ; CY = 0
         sbc hl,bc
         jr nc,sr_toglie
         add hl,bc               ; una volta di troppo: la rimette
         ret

; ---------------------------------------------------------------------------
; presenta: all'accensione e dopo RESET fa scorrere "Z80 MAIErOn" da destra a
; sinistra, una volta sola (circa 3,6 secondi). Un tasto qualsiasi la
; interrompe: il tasto resta premuto e il monitor lo usa subito.
; ---------------------------------------------------------------------------
presenta:
         ld hl,txt_nome          ; HL = finestra di 6 cifre sulla scritta
         ld b,NOME_PASSI         ; quante volte spostare la finestra
pr_giro: push bc
         push hl
         call testo              ; mostra i 6 byte da HL in poi
         ld b,20                 ; 20 x 10 ms = 0,2 secondi per passo
pr_att:  call pausa10
         ld a,(P_CMD)            ; un tasto dall'emulatore?
         or a
         jr nz,pr_salta
         push bc
         call leggi_tasto        ; un tasto premuto?
         pop bc
         cp 0xFF
         jr nz,pr_salta          ; si': basta scritta
         djnz pr_att
         pop hl
         pop bc
         inc hl                  ; la finestra avanza di una cifra
         djnz pr_giro
         ret
pr_salta:
         pop hl
         pop bc
         ret

; ---------------------------------------------------------------------------
; Collegamento con l'emulatore, attraverso la schedina ESP32
; ---------------------------------------------------------------------------
; ponte_avvio: dopo ogni RESET si riparte scollegati
ponte_avvio:
         ld hl,P_AVVII
         inc (hl)
         xor a
         ld hl,P_MODO            ; FF53-FF59 = 0
         ld b,7
pa_zero: ld (hl),a
         inc hl
         djnz pa_zero
         ld (P_DENTRO),a
         dec a
         ld (P_TPASSO),a         ; FF = nessun tasto
         ld (P_ULT),a
         ld hl,0xC15A            ; la firma per ultima: ora la cassetta e' valida
         ld (P_FIRMA),hl
         ret

; ponte_tasto: CY=1 e A = codice se l'emulatore ha mandato un tasto
ponte_tasto:
         ld a,(P_CMD)
         cp 1
         jr z,pt_preso
         or a                    ; CY=0
         ret
pt_preso:
         ld a,(P_ARG)
         push af
         xor a
         ld (P_CMD),a            ; preso: l'ESP32 puo' mandarne un altro
         pop af
         scf
         ret

; ponte_evento: segna il tasto A nella coda per l'ESP32. Conserva tutto.
ponte_evento:
         push hl
         push af
         xor a
         ld (P_STATO),a
         ld a,(P_SEQ)
         and 0x0F
         add a,0x60
         ld l,a
         ld h,0xFF               ; HL = P_CODA + (P_SEQ and 0F)
         pop af
         ld (hl),a
         push af
         ld hl,P_SEQ             ; il contatore per ultimo: la voce e' gia' scritta
         inc (hl)
         pop af
         pop hl
         ret

; ponte_passi: il programma e' fermo tra due istruzioni e aspetta il "via".
; Il display resta com'e' (lo tiene acceso il MAX7219 da solo). I tasti veri
; vengono segnati nella coda: decide l'emulatore quando darli al programma.
pp_fatto:
         xor a
         ld (P_ESITO),a
pp_conta:
         xor a
         ld (P_DENTRO),a
         dec a
         ld (P_TPASSO),a
         ld hl,P_PASSI
         inc (hl)
ponte_passi:
         ld sp,MON_SP
pp_aspetta:
         ld a,2
         ld (P_STATO),a
pp_ciclo:
         ld a,(P_MODO)           ; l'emulatore si e' staccato: avanti da solo
         cp 2
         jr nz,pp_libero
         ld a,(P_CMD)
         cp 2
         jr z,pp_passo
         cp 3
         jr z,pp_fine
         call leggi_tasto
         cp 0xFF
         jr z,pp_ciclo
         ld (TASTO),a
         call pausa10
pp_rilascio:
         call leggi_tasto
         cp 0xFF
         jr nz,pp_rilascio
         call pausa10
         ld a,(TASTO)
         call ponte_evento
         jr pp_aspetta
pp_libero:
         xor a
         ld (P_STATO),a
         jp riprendi
pp_passo:
         xor a
         ld (P_STATO),a
         ld a,(P_ARG)
         ld (P_TPASSO),a
         xor a
         ld (P_CMD),a
         ld hl,(S_PC)
         ld a,(hl)
         cp 0x76                 ; HALT fermerebbe lo Z80 fino al RESET: non si esegue
         jr z,pp_no
         call prepara_passo
         jr c,pp_no
         ld a,1
         ld (P_DENTRO),a
         jp riprendi
pp_no:   ld a,1
         ld (P_ESITO),a
         jr pp_conta
pp_fine: xor a
         ld (P_STATO),a
         ld (P_CMD),a
         jp rientro_mostra

; ---------------------------------------------------------------------------
; MAX7219 (vedi test_scheda.asm per i dettagli)
; ---------------------------------------------------------------------------
max_init:
         ld bc,0x0F00
         call max_scrivi
         ld bc,0x0900
         call max_scrivi
         ld bc,0x0B05
         call max_scrivi
         ld bc,0x0A08            ; luce di partenza (se non ne e' salvata una)
         call max_scrivi
         call luce_valida
         call z,luce_imposta     ; livello salvato prima del RESET
         ld bc,0x0C01
         jp max_scrivi

; --- luminosita' del display (4 livelli, DATA tenuto premuto 1 s) ----------
; luce_valida: A = livello salvato, Z se LUMI/LUMIK sono buoni
luce_valida:
         ld a,(LUMI)
         xor 0x5A
         ld b,a
         ld a,(LUMIK)
         cp b
         ld a,(LUMI)
         ret nz
         cp 4                    ; solo 0-3
         jr nc,lv_no
         cp a                    ; Z = buono
         ret
lv_no:   or a                    ; NZ (A >= 4)
         ret

; luce_imposta: manda al MAX7219 il livello A (0-3) e lo salva
luce_imposta:
         ld (LUMI),a
         ld c,a
         xor 0x5A
         ld (LUMIK),a
         ld b,0
         ld hl,tab_luce
         add hl,bc
         ld c,(hl)               ; intensita' MAX7219 (0-15)
         ld b,0x0A
         jp max_scrivi

; luce_su: passa al livello successivo e scrive "Lu  n" sul display
luce_su:
         call luce_valida
         jr z,ls_ok
         ld a,2                  ; nessun livello salvato: si parte da 8 = livello 3
ls_ok:   inc a
         and 3
         call luce_imposta
         ld hl,txt_luce
         ld de,DISP
         ld bc,6
         ldir
         ld a,(LUMI)
         inc a                   ; mostra 1-4
         call cifra_seg
         ld (DISP+5),a
         jp mostra

tab_luce: defb 1,4,8,15          ; intensita' per i livelli 1, 2, 3, 4

max_scrivi:
         push de
         ld a,b
         call max_8bit
         ld a,c
         call max_8bit
         ld a,RIGHE|LOAD
         out (PORTA),a
         ld a,RIGHE
         out (PORTA),a
         pop de
         ret

max_8bit:
         ld e,a
         ld d,8
m8_bit:  ld a,RIGHE
         sla e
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

mostra:  ld hl,DISP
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

testo:   ld de,DISP
         ld bc,6
         ldir
         jr mostra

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

pausa10: push bc
         ld bc,1540
p10:     dec bc
         ld a,b
         or c
         jr nz,p10
         pop bc
         ret

font:    defb 0x7E,0x30,0x6D,0x79,0x33,0x5B,0x5F,0x70
         defb 0x7F,0x7B,0x77,0x1F,0x4E,0x3D,0x4F,0x47
txt_run:  defb 0x00,0x05,0x1C,0x15,0x00,0x00     ; " run  "
txt_err:  defb 0x4F,0x05,0x05,0x00,0x00,0x00     ; "Err   "
txt_luce: defb 0x0E,0x1C,0x00,0x00,0x00,0x00     ; "Lu    " (+ livello)
txt_ritmo: defb 0x3E,0x4F,0x0E,0x00,0x00,0x00     ; "UEL  n"
txt_fine: defb 0x47,0x10,0x15,0x4F,0x00,0x00     ; "FinE  "
txt_halt: defb 0x37,0x77,0x0E,0x0F,0x00,0x00     ; "HALt  "
txt_ugual: defb 0x00,0x00,0x00,0x00,0x00,0x00,0x09,0x00 ; 6 spazi e "= ", per RISULTATO
; scritta di presentazione: 6 spazi, "Z80 MAIErOn", 6 spazi
txt_nome: defb 0x00,0x00,0x00,0x00,0x00,0x00
          defb 0x6D,0x7F,0x7E,0x00                    ; Z 8 0 spazio
          defb 0x76,0x77,0x06,0x4F,0x05,0x7E,0x15     ; M A I E r O n
          defb 0x00,0x00,0x00,0x00,0x00,0x00
NOME_PASSI: equ $-txt_nome-5

; Lunghezza delle istruzioni senza prefisso (bit 0-1) e bit 2 = usa (HL),
; che con i prefissi DD/FD diventa (IX+d)/(IY+d) con un byte in piu'.
tab_lung:
         defb 1,3,1,1,1,1,2,1,1,1,1,1,1,1,2,1   ; 00-0F
         defb 2,3,1,1,1,1,2,1,2,1,1,1,1,1,2,1   ; 10-1F
         defb 2,3,3,1,1,1,2,1,2,1,3,1,1,1,2,1   ; 20-2F
         defb 2,3,3,1,5,5,6,1,2,1,3,1,1,1,2,1   ; 30-3F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; 40-4F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; 50-5F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; 60-6F
         defb 5,5,5,5,5,5,1,5,1,1,1,1,1,1,5,1   ; 70-7F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; 80-8F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; 90-9F
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; A0-AF
         defb 1,1,1,1,1,1,5,1,1,1,1,1,1,1,5,1   ; B0-BF
         defb 1,1,3,3,3,1,2,1,1,1,3,2,3,3,2,1   ; C0-CF
         defb 1,1,3,2,3,1,2,1,1,1,3,2,3,1,2,1   ; D0-DF
         defb 1,1,3,1,3,1,2,1,1,1,3,1,3,2,2,1   ; E0-EF
         defb 1,1,3,1,3,1,2,1,1,1,3,1,3,1,2,1   ; F0-FF
