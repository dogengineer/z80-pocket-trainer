;;titolo Moltiplicazione (somme ripetute)
;;dati 9000=0C 9001=0A
;;cosa Moltiplica 9000 × 9001. Il risultato può arrivare a FE01 (255 × 255 = 65025), quindi serve un numero a 16 bit: lo scrive in 9002 (byte basso) e 9003 (byte alto).
;;prova Il pulsante mette 0C (12) e 0A (10). ADDR 8000, RUN tenuto premuto. Poi ADDR 9002 → 78, NEXT → 9003 = 00. Insieme fanno 0078 = 120. Prova anche con FF × FF: ottieni 01 in 9002 e FE in 9003, cioè FE01. Bello da guardare passo passo: ADDR 8000 e poi RUN una volta alla volta, guardando HL crescere di 000C a ogni giro.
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
