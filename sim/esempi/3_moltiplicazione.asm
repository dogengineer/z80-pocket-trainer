;;titolo Moltiplicazione (somme ripetute)
;;dati 9000=0C 9001=0A
;;cosa Moltiplica 9000 × 9001. Il risultato può arrivare a FE01 (255 × 255 = 65025), quindi serve un numero a 16 bit: lo scrive in 9002 (byte basso) e 9003 (byte alto).
;;prova Premi «Carica nella RAM». In 9000 c'è 0C (12) e in 9001 c'è 0A (10). | Premi ADDR e scrivi 8 0 0 0. | Tieni premuto RUN finché compare «run», poi lascialo. Vedi PC.8016: finito. | Premi ADDR e scrivi 9 0 0 2. Vedi 9002.78. Premi NEXT: vedi 9003.00. Insieme fanno 0078 = 120. | Ora guardalo passo passo. Premi ADDR e scrivi 8 0 0 0. | Premi RUN una volta alla volta (senza tenerlo premuto). A ogni pressione si esegue un'istruzione e vedi il nuovo PC: PC.8003, PC.8004, PC.8006, PC.8009, PC.800A, PC.800d, PC.800E, PC.8010. Ora sei all'inizio del ciclo (etichetta «ciclo»). | Premi NEXT 4 volte: vedi AF, bC, dE.000C (il numero da sommare) e HL.0000 (il risultato, ancora zero). | Premi RUN: si esegue ADD HL,DE e vedi PC.8011. Premi NEXT 4 volte: ora vedi HL.000C. | Premi RUN due volte (DJNZ torna indietro a 8010, poi di nuovo ADD HL,DE) e premi NEXT 4 volte: vedi HL.0018 = 24. Passando da bC vedi che B è sceso da 0A a 09: è il contatore dei giri. | Per tornare alla memoria premi ADDR. | Prova anche FF × FF: metti FF in 9000 e in 9001, poi esegui con RUN tenuto. In 9002 trovi 01 e in 9003 FE, cioè FE01 = 65025.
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
