;;titolo Scritta scorrevole (la frase la scegli tu)
;;dati
;;cosa Fa scorrere una frase da destra a sinistra sui sei display, come un'insegna luminosa. La frase è scritta in memoria come testo normale (codici ASCII): il programma la traduce lettera per lettera nei segmenti da accendere, poi la fa scorrere. Un tasto qualsiasi la ferma.
;;passo ADDR 8000 ~ 8000.11 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ 8000 è la prima cella della RAM, dove inizia il programma. ~ Il monitor legge la cella 8000 e mostra il primo byte del programma, 11.
;;passo RUN ~ ****** ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma traduce la frase e la fa scorrere. ~ Prima prepara in 8400 la striscia dei segmenti, poi la mostra 6 byte alla volta.
;;passo - ~ PC.8056 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma si ferma e torni al monitor. ~ LEGGI trova il tasto, TASTO aspetta il rilascio e l'FF riporta al monitor.
;;mate Il computer non conosce le lettere: per lui ogni lettera è un numero, il suo codice ASCII. La C è 67 in decimale, cioè 43 in esadecimale; la I è 73 = 49. Il display invece vuole sapere quali segmenti accendere: un byte con un bit per segmento (bit 7 = punto, bit 6 = A … bit 0 = G). Per passare dall'uno all'altro serve una tabella: il programma toglie 20 al codice (la tabella parte dallo spazio, che ha codice 20) e usa il risultato come posizione nella tabella. Lì trova il disegno della lettera.
;;pratica È lo stesso metodo che usano tutti i dispositivi con un display: il testo resta in codice ASCII, comodo da scrivere e da confrontare, e solo alla fine una tabella lo trasforma nel disegno da mostrare. Le minuscole diventano maiuscole togliendo 20 (in ASCII la a è 61, la A è 41). Sul display a 7 segmenti alcune lettere vengono bene, altre solo approssimate (K, M, V, W, X, Z). I servizi del monitor non toccano BC, DE e HL, quindi B (il contatore dell'attesa), DE (la fine della striscia) e HL (la finestra) restano al sicuro.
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
         or a               ; il byte 00 segna la fine della frase
         jr z,finito
         cp 0x61            ; minuscola? (da a = 61 ...
         jr c,maiusc
         cp 0x7B            ; ... a z = 7A)
         jr nc,maiusc
         sub 0x20           ; sì: diventa maiuscola (a 61 -> A 41)
maiusc:  sub 0x20           ; la tabella parte dallo spazio (codice 20)
         cp 0x40            ; fuori tabella?
         jr c,cerca
         xor a              ; sì: la tratto come uno spazio
cerca:   push hl            ; metto da parte la posizione nella frase
         ld hl,tabella
         ld c,a
         ld b,0
         add hl,bc          ; HL = tabella + posizione della lettera
         ld a,(hl)          ; A = disegno della lettera (segmenti)
         pop hl             ; riprendo la posizione nella frase
         ld (de),a          ; scrivo il disegno nella striscia
         inc de
         inc hl             ; prossima lettera
         jr traduci
finito:  push de            ; DE = dove finisce la frase nella striscia
         call spazi         ; 6 spazi dopo la frase
         pop de
; --- 2. scorrimento: mostro 6 byte alla volta, spostando la finestra
mostra:  ld hl,STRISCIA     ; HL = inizio della finestra
passo:   call SEGM          ; mostro i 6 byte da HL in poi
         ld b,25            ; 25 giri da 10 ms = un quarto di secondo
attesa:  ld a,1
         call PAUSA         ; 10 ms
         call LEGGI         ; c'è un tasto premuto? (A = codice, oppure FF)
         cp 0xFF
         jr nz,esci         ; un tasto: esco
         djnz attesa        ; altrimenti continuo ad aspettare
         inc hl             ; la finestra avanza di una lettera
         ld a,l             ; sono arrivato alla fine della frase?
         cp e
         jr nz,passo        ; no: prossimo passo
         ld a,h
         cp d
         jr nz,passo
         jr mostra          ; sì: ricomincio da capo
esci:    call TASTO         ; aspetto che il tasto venga lasciato
         rst 0x38           ; torno al monitor
; --- sottoprogramma: scrive 6 spazi (00) da DE in poi
spazi:   ld b,6
         xor a
spazio:  ld (de),a
         inc de
         djnz spazio
         ret
; --- tabella dei segmenti per i codici ASCII da 20 a 5F (bit 6 = A ... bit 0 = G)
tabella: defb 0x00,0xA0,0x22,0x00,0x5B,0x00,0x00,0x02 ; spazio ! " # $ % & '
         defb 0x4E,0x78,0x00,0x00,0x80,0x01,0x80,0x25 ; ( ) * + , - . /
         defb 0x7E,0x30,0x6D,0x79,0x33,0x5B,0x5F,0x70 ; 0 1 2 3 4 5 6 7
         defb 0x7F,0x7B,0x09,0x09,0x00,0x09,0x00,0x65 ; 8 9 : ; < = > ?
         defb 0x7D,0x77,0x1F,0x4E,0x3D,0x4F,0x47,0x5E ; @ A B C D E F G
         defb 0x37,0x06,0x3C,0x57,0x0E,0x76,0x15,0x7E ; H I J K L M N O
         defb 0x67,0x73,0x05,0x5B,0x0F,0x3E,0x1C,0x2A ; P Q R S T U V W
         defb 0x37,0x3B,0x6D,0x4E,0x13,0x78,0x62,0x08 ; X Y Z [ \ ] ^ _
; --- la frase, in codici ASCII, finita da un byte 00
testo:   defb 0x43,0x49,0x41,0x4F,0 ; C I A O e 00 = fine
