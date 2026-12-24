# Prima accensione

La prima scheda è un prototipo: conviene accenderla **un pezzo alla volta**, così se c'è un errore si trova subito e non si rovina
niente. Servono un tester (multimetro) e un caricatore USB-C. Calcola un'ora con calma.

Regole valide per tutti i passi:

- **Togli sempre corrente** (interruttore spento e cavo USB-C staccato) prima di inserire o togliere un pezzo.
- Se senti odore di bruciato, un chip scotta o i 5 volt mancano, stacca tutto e fermati a quel passo.
- **Niente batteria** fino al passo 5.

## 1. Controlli senza corrente

Zoccoli vuoti, display non inseriti, schedina innestata sotto la principale, batteria fuori.

1. Guarda le saldature con una lente: niente ponti di stagno tra piedini vicini.
2. Tester sul simbolo del **cicalino** (continuità). Non deve suonare tra:

| Dove | Puntale rosso | Puntale nero |
| --- | --- | --- |
| 5 volt della scheda | zoccolo di U1, piedino 11 | zoccolo di U1, piedino 29 |
| Batteria | J2, piedino + | J2, piedino − |
| Ingresso USB | J3, piedino + | J3, piedino − |

   Un bip breve che smette subito è normale: sono i condensatori che si caricano. Un suono continuo è un corto: cercalo prima di andare avanti.
3. Controlla il verso dei diodi: la fascetta va dalla parte segnata sulla serigrafia.

## 2. I 5 volt, con gli zoccoli vuoti

Tester su **tensione continua (V⎓)**, portata 20 V. Il puntale nero va sempre a massa: il piedino 29 dello zoccolo di U1.

1. Interruttore **spento**. Collega il caricatore alla presa USB-C davanti: si accende il LED di ricarica.
2. Interruttore **acceso**. Misura sul piedino 11 dello zoccolo di U1: devono esserci tra **4,5 e 5,2 volt**.
   Senza batteria qualche IP5306 non dà i 5 volt, oppure li dà a singhiozzo. Se ne trovi 0, misura J3: se lì i 5 volt ci sono e
   niente scalda, non è per forza un guasto. Fai i controlli della batteria del passo 5, inserisci la cella e torna qui.
3. Controlla che i 5 volt arrivino a tutti gli zoccoli, nel piedino giusto:

| Zoccolo | + (5 volt) | − (massa) |
| --- | --- | --- |
| U1 Z80 | 11 | 29 |
| U2 EEPROM, U3 RAM | 28 | 14 |
| U4, U9 | 14 | 7 |
| U5 | 16 | 8 |
| U6, U7 | 20 | 10 |
| U8 MAX7219 | 19 | 4 e 9 |

4. Tocca U5, L1 e D2 sulla schedina: devono essere al massimo tiepidi.

## 3. Lo XIAO

1. Accendi il trainer con l'interruttore, **poi** collega il cavo USB dello XIAO al computer e carica il programma
   (vedi [programmatore/README.md](programmatore/README.md#firmware-dellesp32)).
2. Stacca il cavo del computer. Con il telefono cerca la rete **Z80-Trainer** e apri `http://192.168.4.1`: se vedi la pagina, la schedina funziona.

## 4. Gli integrati, a gruppi

A ogni riga: togli corrente, inserisci i chip con la **tacca come sulla serigrafia**, ridai corrente, rimisura i 5 volt sul piedino 11 di U1
e tocca i chip nuovi. Se i 5 volt scendono sotto 4,5 o un chip scotta, l'ultimo pezzo inserito è girato o guasto.

| Ordine | Inserisci | Che cosa controllare |
| --- | --- | --- |
| 1 | U9 e U4 (clock e reset) | con il tester sul piedino 6 dello zoccolo di U1 (il clock) trovi circa 2,5 volt: è la media tra 0 e 5, vuol dire che oscilla |
| 2 | U5, U2 (EEPROM), U3 (RAM) e U1 (Z80) | dalla pagina dello XIAO scrivi `sim/firmware/monitor.bin`: alla fine deve dire che è tutto uguale |
| 3 | nessuno | dall'emulatore collega la scheda, apri il tab **Debug** e premi **Diagnosi**: Z80, EEPROM, linee e RAM devono andare bene. Display e tastiera per ora no: mancano i loro chip |
| 4 | U6, U8 e i sei display | sul display compare la scritta iniziale |
| 5 | U7 | i tasti rispondono. Rifai la **Diagnosi** completa: adesso deve andare bene tutto |

Come si collega l'emulatore è scritto in [programmatore/COLLEGAMENTO.md](programmatore/COLLEGAMENTO.md).

## 5. La batteria

Fallo **con il cavo USB-C staccato** e l'interruttore spento.

Usa solo una 18650 **protetta** che accetti una ricarica di almeno **2,1 A** (per esempio la Samsung INR18650-30Q; non la Panasonic
NCR18650B, che si ferma a 1,6 A).

1. Stacca il cavetto da J2 e metti la cella nel vano, con il **+ verso il segno + inciso nel fondo** (davanti, dalla parte dell'interruttore).
2. Misura sulla spina del cavetto: puntale rosso sul filo che andrà al **+ di J2**, nero sull'altro. Devi leggere **tra +3 e +4,2 volt**.
   Se il numero ha il segno meno, i fili sono invertiti: nei cavetti già pronti i colori non sono sempre gli stessi. Scambiali.
3. Solo adesso infila la spina in J2. (Q2 protegge la schedina se sbagli, ma solo a caricatore staccato: la misura resta la sicurezza vera.)
4. Accendi con l'interruttore. Se non parte, collega il caricatore per un secondo: sveglia il chip della batteria.
5. Durante la prima ricarica resta vicino e tocca ogni tanto la cella e U5: tiepidi va bene, bollenti no.

## 6. La misura da annotare

Con la batteria, i display accesi e l'emulatore collegato (Wi-Fi attivo), misura di nuovo i 5 volt sul piedino 11 di U1.

| Quanto leggi | Che cosa vuol dire |
| --- | --- |
| 4,6 volt o più | va bene |
| tra 4,5 e 4,6 | funziona, ma con poco margine: conviene cambiare D2 come sotto |
| meno di 4,5 | sotto il minimo di EEPROM e 74HCT: cambia D2 |

D2 (1N5819) si mangia circa 0,3 volt. Al suo posto entra negli stessi fori un **1N5817**, che ne perde circa 0,1 in meno.
Scrivi il valore che hai misurato: serve per decidere se cambiare il diodo nelle prossime schede.
