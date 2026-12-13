;;titolo Sottrazione e numeri negativi
;;dati 9000=05 9001=07
;;cosa Calcola 9000 − 9001 e mette il risultato in 9002. Se il secondo numero è più grande del primo, il risultato è "negativo": in 9003 scrive 01 per dire che c'è stato un prestito.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR, poi scrivi 8 0 0 0. ~ ADDR dice al monitor che stai per scrivere un indirizzo. 8000 è la prima cella della RAM, dove il pulsante ha messo il programma: il display mostra l'indirizzo e, dopo il punto, il byte che contiene (3A, la prima istruzione).
;;passo RUN ~ PC.8012 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Il programma calcola 9000 − 9001, cioè 05 − 07, e torna al monitor sul byte FF in 8012.
;;passo ADDR 9002 ~ 9002.FE ~ Premi ADDR e scrivi 9 0 0 2. ~ 5 − 7 = −2, ma un byte non ha il segno meno. Lo Z80 conta «all'indietro» oltre lo zero: 00 − 1 = FF, 00 − 2 = FE. È il complemento a due: −2 si scrive 256 − 2 = 254 = FE.
;;passo NEXT ~ 9003.01 ~ Premi NEXT. ~ 01 = c'è stato un prestito (flag C acceso): il secondo numero era più grande, quindi FE va letto come numero negativo.
;;passo ADDR 9000 ~ 9000.** ~ Ora proviamo 30 − 12. Premi ADDR e scrivi 9 0 0 0. ~ Torni sul primo numero.
;;passo DATA 30 ~ 900030. ~ Premi DATA e scrivi 3 0. ~ 30 esadecimale = 48.
;;passo NEXT 12 ~ 900112. ~ Premi NEXT e scrivi 1 2. ~ 12 esadecimale = 18.
;;passo ADDR 8000 ~ 8000.3A ~ Premi ADDR e scrivi 8 0 0 0. ~ Di nuovo all'inizio del programma.
;;passo RUN ~ PC.8012 ~ Tieni premuto RUN finché sul display compare «run», poi lascialo. ~ Esegui con i nuovi numeri.
;;passo ADDR 9002 ~ 9002.1E ~ Premi ADDR e scrivi 9 0 0 2. ~ 30 − 12 = 1E, in decimale 48 − 18 = 30 (1×16 + 14).
;;passo NEXT ~ 9003.00 ~ Premi NEXT. ~ 00: nessun prestito, il risultato è positivo. Esempio finito!
;;mate 5 − 7 = −2. Ma un byte non ha il segno meno! Lo Z80 conta "girando la ruota" all'indietro: 00 − 1 = FF, 00 − 2 = FE. È il complemento a 2: FE si legge come −2 se decidi che i numeri da 80 a FF sono negativi (da −128 a −1). Per trovare il valore: 100 − FE = 02, quindi −2. Il flag C (qui vuol dire "prestito") si accende quando il secondo numero è più grande del primo.
;;pratica Con lo stesso byte puoi intendere due cose: da 0 a 255 (senza segno) oppure da −128 a +127 (con segno). È il programma a deciderlo; la CPU fa sempre la stessa operazione. Il flag C serve per i numeri senza segno, il flag S (bit 7) dice se il risultato "con segno" è negativo.
         org 0x8000
         ld a,(0x9001)      ; A = secondo numero (quello da togliere)
         ld b,a             ; lo metto in B
         ld a,(0x9000)      ; A = primo numero
         sub b              ; A = A - B. Se B era più grande, C = 1 (prestito)
         ld (0x9002),a      ; scrivo il risultato nella cella 9002
         ld a,0             ; A = 0, i flag restano
         adc a,0            ; A = 00 oppure 01 secondo il prestito
         ld (0x9003),a      ; scrivo il prestito nella cella 9003
         rst 0x38           ; torno al monitor
