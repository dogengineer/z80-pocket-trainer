;;titolo Scritta scorrevole (la frase la scegli tu)
;;dati
;;cosa Fa scorrere una frase da destra a sinistra sui sei display, come un'insegna luminosa. La frase è scritta in memoria come testo normale (codici ASCII): il programma la traduce lettera per lettera nei segmenti da accendere, poi la fa scorrere. Un tasto qualsiasi la ferma.
;;passo ADDR 8000 ~ 8000.11 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR vuol dire «adesso ti dico un indirizzo», cioè il numero di una cella di memoria. 8000 è la prima cella della RAM: lì comincia il programma. Il display mostra l'indirizzo e, dopo il punto, il byte che c'è dentro: 11, il primo byte del programma. ~ 1. Il monitor, il programma che sta nella EEPROM, controlla la tastiera di continuo, una riga di tasti alla volta. | 2. Quando trova un tasto premuto, capisce quale è dalla sua riga e dalla sua colonna. | 3. Ogni cifra che premi entra da destra e spinge le altre a sinistra: 0008, 0080, 0800, 8000. | 4. Poi il monitor legge la cella 8000: lo Z80 mette 8000 sul bus indirizzi e risponde la RAM, perché il bit più alto dell'indirizzo (A15) è 1. La RAM mette 11 sul bus dati. | 5. Infine il monitor manda le 6 cifre al MAX7219, il chip che accende il display.
;;passo RUN ~ ****** ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma traduce la frase e la fa scorrere. ~ Prima prepara in 8400 la striscia dei segmenti, poi la mostra 6 byte alla volta.
;;passo - ~ PC.8056 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma si ferma e torni al monitor. ~ LEGGI trova il tasto, TASTO aspetta il rilascio e l'FF riporta al monitor.
;;mate Il computer non conosce le lettere: per lui ogni lettera è un numero, il suo codice ASCII. La C è 67 in decimale, cioè 43 in esadecimale; la I è 73, cioè 49. Il display invece vuole sapere quali segmenti accendere: un byte con un bit per segmento (bit 7 = punto, bit 6 = A … bit 0 = G). Per passare dall'uno all'altro serve una tabella. La tabella parte dallo spazio, che ha codice 20 in esadecimale (32 in decimale): il programma toglie 20 al codice della lettera e usa il risultato come posizione nella tabella. Lì trova il disegno della lettera.
;;pratica È lo stesso metodo che usano tutti i dispositivi con un display: il testo resta in codice ASCII, comodo da scrivere e da confrontare, e solo alla fine una tabella lo trasforma nel disegno da mostrare. Le minuscole diventano maiuscole togliendo 20 in esadecimale (in ASCII la a è 61, la A è 41). Sul display a 7 segmenti alcune lettere vengono bene, altre solo approssimate (K, M, V, W, X, Z). I servizi del monitor non toccano i registri BC, DE e HL. Quindi il registro B (il contatore dell'attesa), i registri DE (la fine della striscia) e i registri HL (la finestra) restano al sicuro.
SEGM:    equ 0x004C         ; servizio: mostra 6 byte di segmenti da (HL)
PAUSA:   equ 0x0043         ; servizio: aspetta A x 10 ms
TASTO:   equ 0x0046         ; servizio: aspetta un tasto premuto e lasciato
LEGGI:   equ 0x0049         ; servizio: A = tasto premuto ora, oppure FF
STRISCIA: equ 0x8400        ; qui il programma prepara i segmenti da mostrare
         org 0x8000
; --- 1. traduzione: da lettere ASCII a segmenti, nella striscia in 8400
inizio:  ld de,STRISCIA     ; DE = dove scrivo il prossimo disegno
         call spazi         ; 6 spazi prima della frase
         ld hl,testo        ; HL = la prima lettera della frase
traduci: ld a,(hl)          ; A = codice ASCII della lettera
         or a               ; è il byte 00, la fine della frase? (OR A accende il flag Z se A = 0)
         jr z,finito        ; sì: la frase è finita, salto a «finito»
         cp 0x61            ; confronto con 61 (la a): è una minuscola?
         jr c,maiusc        ; più piccolo di 61: non è minuscola, salto
         cp 0x7B            ; confronto con 7B (il codice subito dopo la z)
         jr nc,maiusc       ; da 7B in su: non è minuscola, salto
         sub 0x20           ; è minuscola: tolgo 20 e diventa maiuscola (a 61 -> A 41)
maiusc:  sub 0x20           ; tolgo 20 perché la tabella parte dallo spazio (codice 20)
         cp 0x40            ; la tabella ha 40 posti (64 in decimale): ci sta?
         jr c,cerca         ; sì: vado a cercare il disegno
         xor a              ; no: lo tratto come uno spazio (posizione 0)
cerca:   push hl            ; metto da parte la posizione nella frase
         ld hl,tabella      ; HL = inizio della tabella
         ld c,a             ; C = posizione della lettera nella tabella
         ld b,0             ; B = 0: così BC è la stessa posizione, a 16 bit
         add hl,bc          ; HL = tabella + posizione della lettera
         ld a,(hl)          ; A = disegno della lettera (segmenti)
         pop hl             ; riprendo la posizione nella frase
         ld (de),a          ; scrivo il disegno nella striscia
         inc de             ; DE passa al posto successivo della striscia
         inc hl             ; prossima lettera
         jr traduci         ; traduco la lettera dopo
finito:  push de            ; metto da parte DE: dove finisce la frase nella striscia
         call spazi         ; 6 spazi dopo la frase
         pop de             ; riprendo DE: la fine della frase nella striscia
; --- 2. scorrimento: mostro 6 byte alla volta, spostando la finestra
mostra:  ld hl,STRISCIA     ; HL = inizio della finestra
passo:   call SEGM          ; mostro i 6 byte da HL in poi
         ld b,25            ; 25 giri da 10 ms = un quarto di secondo
attesa:  ld a,1
         call PAUSA         ; 10 ms
         call LEGGI         ; c'è un tasto premuto? (A = codice, oppure FF)
         cp 0xFF
         jr nz,esci         ; un tasto: esco
         djnz attesa        ; nessun tasto: continuo ad aspettare
         inc hl             ; la finestra avanza di una lettera
         ld a,l             ; controllo se sono arrivato alla fine della frase
         cp e               ; confronto la metà bassa di HL con quella di DE
         jr nz,passo        ; non ancora alla fine: prossimo passo
         ld a,h             ; ora la metà alta
         cp d               ; confronto la metà alta di HL con quella di DE
         jr nz,passo        ; diversa: non sono alla fine, prossimo passo
         jr mostra          ; fine della frase: ricomincio da capo
esci:    call TASTO         ; aspetto che il tasto venga lasciato
         rst 0x38           ; torno al monitor
; --- sottoprogramma: scrive 6 spazi (00) da DE in poi
spazi:   ld b,6             ; B = 6 spazi da scrivere
         xor a              ; A = 0: lo spazio, nessun segmento acceso
spazio:  ld (de),a          ; scrivo uno spazio nella striscia
         inc de             ; DE passa al posto successivo della striscia
         djnz spazio        ; ripeto finché B arriva a 0
         ret                ; torno a chi ha chiamato il sottoprogramma
; --- tabella dei segmenti per i codici ASCII da 20 a 5F (bit 6 = A ... bit 0 = G)
tabella: defb 0x00,0xA0,0x22,0x00,0x5B,0x00,0x00,0x02 ; i disegni di: spazio ! " # $ % & '
         defb 0x4E,0x78,0x00,0x00,0x80,0x01,0x80,0x25 ; i disegni di: ( ) * + , - . /
         defb 0x7E,0x30,0x6D,0x79,0x33,0x5B,0x5F,0x70 ; i disegni di: 0 1 2 3 4 5 6 7
         defb 0x7F,0x7B,0x09,0x09,0x00,0x09,0x00,0x65 ; i disegni di: 8 9 : ; < = > ?
         defb 0x7D,0x77,0x1F,0x4E,0x3D,0x4F,0x47,0x5E ; i disegni di: @ A B C D E F G
         defb 0x37,0x06,0x3C,0x57,0x0E,0x76,0x15,0x7E ; i disegni di: H I J K L M N O
         defb 0x67,0x73,0x05,0x5B,0x0F,0x3E,0x1C,0x2A ; i disegni di: P Q R S T U V W
         defb 0x37,0x3B,0x6D,0x4E,0x13,0x78,0x62,0x08 ; i disegni di: X Y Z [ \ ] ^ _
; --- la frase, in codici ASCII, finita da un byte 00
testo:   defb 0x43,0x49,0x41,0x4F,0 ; le lettere in codice ASCII: C I A O, poi 00 che segna la fine della frase
