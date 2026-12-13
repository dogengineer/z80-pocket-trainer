;;titolo Moltiplicazione (somme ripetute)
;;dati 9000=0C 9001=0A
;;cosa Moltiplica 9000 × 9001. Il risultato può arrivare a FE01 (255 × 255 = 65025), quindi serve un numero a 16 bit: lo scrive in 9002 (byte basso) e 9003 (byte alto).
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (3A, la prima istruzione).
;;passo RUN ~ PC.8016 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma somma 0C per 0A volte (12 × 10) e torna al monitor sul byte FF in 8016.
;;passo ADDR 9002 ~ 9002.78 ~ Premi ADDR e scrivi 9 0 0 2. ~ Il risultato è a 16 bit: il byte basso sta in 9002 (78)...
;;passo NEXT ~ 9003.00 ~ Premi NEXT. ~ ...e quello alto in 9003 (00). Insieme 0078 = 7×16 + 8 = 120 = 12 × 10.
;;passo ADDR 8000 ~ 8000.3A ~ Ora guardiamolo un'istruzione alla volta. Premi ADDR e scrivi 8 0 0 0. ~ Si riparte dall'inizio.
;;passo RUN RUN RUN RUN RUN RUN RUN RUN ~ PC.8010 ~ Premi RUN brevemente 8 volte, senza tenerlo premuto, guardando il PC. ~ Ogni pressione breve esegue una sola istruzione: PC.8003, 8004, 8006, 8009, 800A, 800d, 800E, 8010. Le istruzioni sono lunghe 1, 2 o 3 byte, per questo il PC fa salti diversi. In 8010 inizia il ciclo.
;;passo NEXT NEXT NEXT NEXT ~ HL.0000 ~ Premi NEXT 4 volte. ~ Scorri i registri: AF, bC (B = 0A giri da fare), dE (DE = 000C, il numero da sommare) e HL (il risultato, ancora 0000).
;;passo RUN ~ PC.8011 ~ Premi RUN una volta. ~ Eseguita ADD HL,DE: HL = HL + DE.
;;passo NEXT NEXT NEXT NEXT ~ HL.000C ~ Premi NEXT 4 volte. ~ HL è diventato 000C: una somma fatta.
;;passo RUN RUN ~ PC.8011 ~ Premi RUN 2 volte. ~ DJNZ toglie 1 a B e, se B non è zero, torna a 8010; poi un altro ADD HL,DE.
;;passo NEXT NEXT NEXT NEXT ~ HL.0018 ~ Premi NEXT 4 volte, guardando anche bC. ~ B è sceso a 09 e HL = 0018 = 24 = 12 + 12. Moltiplicare è sommare più volte: altri 8 giri e si arriva a 0078. Esempio finito! Premi ADDR per tornare alla memoria.
;;mate Lo Z80 non ha un'istruzione per moltiplicare. 12 × 10 vuol dire "somma 12 per 10 volte": 12 + 12 + … + 12. Il programma lo fa con HL (registro a 16 bit) che parte da 0 e a ogni giro riceve + DE. DJNZ ("decrementa B e salta se non è zero") conta i giri. Il risultato a 16 bit si scrive in memoria "al contrario": prima il byte basso (78), poi quello alto (00). Si chiama little-endian ed è il modo in cui lo Z80 salva sempre i numeri a 16 bit.
;;pratica È semplice ma lento: con × 255 fa 255 giri. I programmi veri usano "scorrimento e somma", come la moltiplicazione in colonna ma in binario: al massimo 8 giri. Per un principiante però questa versione mostra bene cosa vuol dire moltiplicare.
         org 0x8000
         ld a,(0x9000)      ; A = primo numero
         ld e,a             ; E = primo numero...
         ld d,0             ; ...e D = 0: DE è lo stesso numero, ma a 16 bit
         ld a,(0x9001)      ; A = secondo numero = quante volte sommare
         ld b,a             ; B fa da contatore dei giri
         ld hl,0            ; HL = risultato, parte da zero
         or a               ; il secondo numero è zero? (OR A accende Z se A = 0)
         jr z,fine          ; se sì, il risultato è 0: salto alla fine
ciclo:   add hl,de          ; HL = HL + DE (un'altra somma)
         djnz ciclo         ; B = B - 1; se B non è zero, rifai il giro
fine:    ld (0x9002),hl     ; scrive L in 9002 e H in 9003
         rst 0x38           ; torno al monitor
