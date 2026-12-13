;;titolo Scritta scorrevole HELLO
;;dati
;;cosa Fa scorrere la scritta HELLO da destra a sinistra sui sei display, come un'insegna luminosa. Un tasto qualsiasi la ferma.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (21, la prima istruzione). ~ Il monitor scandisce la tastiera ogni pochi millisecondi. Scrive sulla porta 74HCT273 un byte con un solo bit a 0, una riga di tasti alla volta, e legge dal 74HCT244 le 4 colonne: un tasto premuto collega la sua riga alla sua colonna e porta a 0 un bit. Da riga e colonna ricava il codice (ADDR = 10h). Ogni cifra che scrivi entra da destra e l'indirizzo scorre di 4 bit a sinistra: 0008, 0080, 0800, 8000. Poi lo Z80 mette 8000 sul bus indirizzi: A15 = 1 seleziona la SRAM, che risponde con 21 sul bus dati. Infine il monitor manda le 6 cifre al MAX7219 un bit alla volta (bit 5 = DIN, bit 6 = CLK della porta) e chiude con LOAD (bit 7).
;;passo RUN ~ _____H ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. Consiglio: per vedere la scritta scorrere spegni la «Modalità didattica», oppure togli «Mostra le fasi» e scegli 20 passi al secondo: ogni lettera richiede circa 150 istruzioni. ~ La H entra da destra. Il programma manda al display 6 byte presi dalla memoria a partire da HL. ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. LD HL,testo carica in HL l'indirizzo del testo, 8022. CALL 004Ch (SEGM) legge 6 byte da (HL) in poi e li manda così come sono al MAX7219, uno per cifra: ogni bit accende un segmento. All'inizio i 6 byte sono 00 (tutto spento). Al giro dopo HL = 8023 e l'ultimo byte della finestra è la H (37).
;;passo - ~ HELL0_ ~ Guarda la scritta scorrere finché HELLO è tutta a sinistra. ~ Ogni quarto di secondo HL avanza di 1: è come far scorrere una finestra larga 6 lettere su una striscia di carta. ~ Dopo ogni attesa INC HL sposta la finestra di un byte. LD A,L e CP confrontano solo il byte basso dell'indirizzo con 2D, la fine del testo (8022 + 6 + 5 = 802D). Quando sono uguali, JR inizio ricomincia da 8022.
;;passo - ~ PC.8021 ~ Premi un tasto qualsiasi, per esempio 1. ~ Il programma esce e torni al monitor. ~ Durante l'attesa LEGGI trova il tasto: JR NZ salta a «esci», TASTO aspetta il rilascio e l'FF in 8021 torna al monitor.
;;passo ADDR 802C ~ 802C.7E ~ Ora cambiamo una lettera. Premi ADDR e scrivi 8 0 2 C. ~ In 802C c'è la O: 7E = 0111 1110 in binario. I bit da 6 a 1 accendono i segmenti A, B, C, D, E, F: tutto il giro, senza la G in mezzo. ~ Il testo è un dato, non un'istruzione: lo Z80 non lo esegue mai, lo legge solo SEGM. 7E = 0111 1110: bit 6 = A, 5 = B, 4 = C, 3 = D, 2 = E, 1 = F, 0 = G (spento).
;;passo DATA 3E ~ 802C3E. ~ Premi DATA e scrivi 3 E. ~ 3E = 0011 1110: come la O ma senza il bit 6, cioè senza il segmento A in alto. Diventa una U. ~ Scrittura nella SRAM: 3E = 0011 1110 nella cella 802C. Rispetto a 7E è spento solo il bit 6, cioè il segmento A in alto.
;;passo ADDR 8000 ~ 8000.21 ~ Premi ADDR e scrivi 8 0 0 0. ~ Di nuovo all'inizio. ~ Il programma non è cambiato: è cambiato solo un byte dei dati.
;;passo RUN ~ HELL*_ ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Guarda: ora scorre HELLU. Hai cambiato i dati, non il programma. ~ Il monitor conta per quanto tempo RUN resta premuto: dopo 1 secondo scrive «run» e aspetta che lo lasci. Poi ricarica nei registri dello Z80 i valori salvati (lo stack pointer SP parte da FE00) e salta a 8000. Lo stesso programma rilegge i dati: quando la finestra passa su 802C, SEGM manda al MAX7219 il nuovo byte 3E.
;;passo - ~ PC.8021 ~ Premi un tasto qualsiasi per tornare al monitor. ~ Esempio finito! Le lettere stanno da 8028 (H = 37) a 802C: puoi inventarne altre. ~ LEGGI trova il tasto e l'FF in 8021 riporta al monitor.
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
