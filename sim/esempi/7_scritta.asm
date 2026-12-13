;;titolo Scritta scorrevole HELLO
;;dati
;;cosa Fa scorrere la scritta HELLO da destra a sinistra sui sei display, come un'insegna luminosa. Un tasto qualsiasi la ferma.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (21, la prima istruzione).
;;passo RUN ~ _____H ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ La H entra da destra. Il programma manda al display 6 byte presi dalla memoria a partire da HL.
;;passo - ~ HELL0_ ~ Guarda la scritta scorrere finché HELLO è tutta a sinistra. ~ Ogni quarto di secondo HL avanza di 1: è come far scorrere una finestra larga 6 lettere su una striscia di carta.
;;passo - ~ PC.8021 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma esce e torni al monitor.
;;passo ADDR 802C ~ 802C.7E ~ Ora cambiamo una lettera. Premi ADDR e scrivi 8 0 2 C. ~ In 802C c'è la O: 7E = 0111 1110 in binario. I bit da 6 a 1 accendono i segmenti A, B, C, D, E, F: tutto il giro, senza la G in mezzo.
;;passo DATA 3E ~ 802C3E. ~ Premi DATA e scrivi 3 E. ~ 3E = 0011 1110: come la O ma senza il bit 6, cioè senza il segmento A in alto. Diventa una U.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR e scrivi 8 0 0 0. ~ Di nuovo all'inizio.
;;passo RUN ~ HELL*_ ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Guarda: ora scorre HELLU. Hai cambiato i dati, non il programma.
;;passo - ~ PC.8021 ~ Premi un tasto qualsiasi per tornare al monitor. ~ Esempio finito! Le lettere stanno da 8028 (H = 37) a 802C: puoi inventarne altre.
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
