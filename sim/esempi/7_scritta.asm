;;titolo Scritta scorrevole HELLO
;;dati
;;cosa Fa scorrere la scritta HELLO da destra a sinistra sui sei display, come un'insegna luminosa. Un tasto qualsiasi la ferma.
;;prova Premi «Carica nella RAM». Vedi 8000.21. | Premi ADDR e scrivi 8 0 0 0. | Tieni premuto RUN finché compare «run», poi lascialo. | Guarda il display: la scritta HELLO entra da destra, una lettera ogni quarto di secondo, attraversa i display ed esce a sinistra. Poi ricomincia. | Premi un tasto qualsiasi, per esempio 1. Vedi PC.8021: sei nel monitor. | Ora cambia una lettera. La O è nella cella 802C. Premi ADDR e scrivi 8 0 2 C: vedi 802C.7E. | Premi DATA e scrivi 7 6: vedi 802C76. (76 accende i segmenti di una U). | Premi ADDR, scrivi 8 0 0 0 e tieni premuto RUN. Ora la scritta è HELLU. Le lettere stanno da 8028 (H = 37) a 802C.
;;mate Ogni cifra del display ha 8 led: i segmenti A-G e il punto. Un byte ha 8 bit: ogni bit accende un segmento (bit 7 = punto, bit 6 = A … bit 0 = G). La H accende B, C, E, F, G: 0011 0111 in binario = 37 in esadecimale. La E accende A, D, E, F, G = 4F, la L D, E, F = 0E, la O è uguale allo zero = 7E. Il testo in memoria è preceduto e seguito da 6 spazi (00); mostrando 6 byte a partire da una posizione che avanza di 1 la scritta sembra muoversi.
;;pratica È la stessa tecnica di tutti i tabelloni a led: la memoria contiene il disegno, e il programma sposta la "finestra" da cui guardarlo. Il servizio CALL 004Ch prende 6 byte da (HL) e li manda al MAX7219. L'attesa è fatta di 25 pause da 10 ms, e dopo ognuna il programma guarda la tastiera: così anche un tocco breve viene notato subito. I servizi del monitor non toccano BC, DE e HL, quindi B (il contatore dell'attesa) e HL (la finestra) restano al sicuro.
SEGM:    equ 0x004C         ; servizio: mostra 6 byte di segmenti da (HL)
PAUSA:   equ 0x0043         ; servizio: aspetta A x 10 ms
TASTO:   equ 0x0046         ; servizio: aspetta un tasto premuto e lasciato
LEGGI:   equ 0x0049         ; servizio: A = tasto premuto ora, oppure FF
         org 0x8000
inizio:  ld hl,testo        ; HL punta all'inizio del testo
passo:   call SEGM          ; mostro i 6 byte da HL in poi
         ld b,25            ; 25 giri da 10 ms = un quarto di secondo
attesa:  ld a,1
         call PAUSA         ; 10 ms
         call LEGGI         ; c'è un tasto premuto? (A = codice, oppure FF)
         cp 0xFF
         jr nz,esci         ; un tasto: esco
         djnz attesa        ; altrimenti continuo ad aspettare
         inc hl             ; la finestra avanza di una lettera
         ld a,l
         cp fine_testo & 0xFF ; sono arrivato in fondo?
         jr nz,passo        ; no: prossimo passo
         jr inizio          ; sì: ricomincio da capo
esci:    call TASTO         ; aspetto che il tasto venga lasciato
         rst 0x38           ; torno al monitor
testo:   defb 0,0,0,0,0,0   ; 6 spazi prima
         defb 0x37,0x4F,0x0E,0x0E,0x7E ; H E L L O
fine_testo: defb 0,0,0,0,0,0 ; 6 spazi dopo
