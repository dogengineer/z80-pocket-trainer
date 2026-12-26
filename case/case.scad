// =====================================================================
//  Z80 Pocket Trainer rev. B - case stampabile in 3D (OpenSCAD)
// =====================================================================
//  Parti:  coperchio, fondo, sportellino, tasti (21 cappucci), prova (pezzo di prova)
//  Le posizioni dei componenti arrivano da quote_pcb.scad, generato da
//  genera_quote.py leggendo il file della PCB: non vanno scritte a mano.
//
//  Riferimento:  X e Y come la PCB vista da sopra (origine nell'angolo in
//  basso a sinistra), Z = 0 sulla faccia superiore della PCB.
//
//  Esempio da terminale:
//    openscad -D 'parte="coperchio"' -o stl/coperchio.stl case.scad
// =====================================================================

include <quote_pcb.scad>

/* [Cosa mostrare] */
// tutto = montato; esploso = parti separate in verticale; le altre = una parte sola, gia' orientata per la stampa
parte = "tutto"; // [tutto, assieme, esploso, sezione, coperchio, fondo, sportellino, tasti_cifre, tasti_comandi, tasti, prova]
// mostra una PCB finta con i componenti (solo per tutto/esploso)
mostra_pcb = true;

/* [Display su zoccolo] */
// true = display alzati su strip femmina 2,54 mm: coperchio tutto piatto, display a raso col piano
zoccoli_display = true;
// altezza della plastica della strip femmina (quelle comuni: 8,5 mm). Il display ci appoggia sopra.
altezza_zoccolo_display = 8.5;

/* [Misure da controllare col calibro] */
// altezza del corpo dei display (SC39-11: 7,0 mm). Determina il "raso".
altezza_display = 7.0;
// altezza del pulsante dalla PCB alla cima del pistoncino (6x6x6 = 6; 6x6x5 = 5)
altezza_pulsante = 6.0;
// lunghezza del corpo dei distanziali M2,5 maschio-femmina (senza la vite)
lunghezza_distanziale = 10;
// lunghezza delle viti M2,5 che fissano il coperchio ai distanziali (sotto la testa)
lunghezza_vite = 6;
// spessore della PCB
spessore_pcb = 1.6;

/* [Programmatore ESP32 sotto la scheda (rev. B)] */
// true = schedina programmatore innestata sotto la PCB: fondo piu' alto, sportellino e fessura USB-C
con_programmatore = true;
// distanza tra le due schede: plastica del maschio 2x20 (2,5) + strip femmina Samtec CES (4,6)
alt_connettore = 7.1;
// componenti sotto la schedina: MCP23S17 DIP saldati (max 5,33 mm), XIAO saldato a raso (circa 4,2 mm)
alt_comp_prog = 5.4;
// gioco dello sportellino nella sua sede
gioco_sportellino = 0.2;

/* [Batteria 18650 (rev. B)] */
// true = vano per una cella 18650 stampato nel fondo, con i contatti a molla, presa USB-C e interruttore
con_batteria = true;
// diametro e lunghezza della cella (protetta: circa 69-70 mm, senza protezione 65 mm)
batt_diam = 18.6;
batt_lung = 70;
// spazio occupato dai due contatti con la cella inserita, misurato tra i dorsi delle due lamelle.
// Il catalogo Keystone da' 6,3-7,6 mm per la coppia 5201 (molla) + 5223 (piastrina): con 6,5 una cella
// da 69 mm schiaccia la molla di 4,4 mm e una da 70 di 5,4 mm (molla libera 10,5 mm)
spazio_contatti = 6.5;
// contatto: larghezza della sede (lamella 11,2 mm, entrano anche quelle generiche da 12), altezza del centro sopra il bordo in basso con la
// linguetta in alto (5 mm), altezza della lamella senza linguetta (12 mm), larghezza della tacca per la linguetta (3 mm)
contatto_sede = 12.4;
contatto_centro = 5;
contatto_alt = 12;
contatto_tacca = 5;
// centro del vano (X) e inizio (Y): sotto la zona dei tasti 0/4/8/C, accanto alla schedina.
// 77 = spostata a destra quanto basta per lasciare la presa USB-C al centro della parete davanti
// (oltre tocca le colonnine sotto la tastiera, X 88,25)
batt_cx = 77;
batt_y0 = 10;   // 10: lascia posto al raccordo davanti (14 mm)
// quanto la cella affonda nel pavimento (il pavimento resta di 0,8 mm sotto la cella)
batt_affondo = 1.2;
// presa USB-C di ricarica (modulino a 2 poli) e interruttore KCD11 sulla parete davanti.
// La presa e' al centro della parete, come sui telefoni (centro del case = 60)
usb_batt_cx = 60;
usb_mod = [12.6, 10, 1.6];          // modulino: larghezza, profondita', spessore della sua PCB
interruttore_cx = 33.5;
// LED di ricarica: LED da 3 mm in un forellino accanto alla presa USB-C, saldato con una resistenza da 1k
// ai piedini + e - del modulino USB-C: si accende quando il caricatore e' collegato
led_carica = true;
led_carica_cx = 47;
foro_interruttore = [13.2, 8.9];    // foro per KCD11 (13 x 8,7)
// pulsante ACCENDI (J5 della schedina): un pulsantino 6 x 6 mm alto 6, uguale a quelli della tastiera.
// Si infila da sopra nella sua sede, col pistoncino nel foro: sveglia il chip della batteria
pulsante_accendi = true;
pulsante_cx = 17;
pulsante_corpo = [6.0, 6.0, 3.5];   // lato, lato, spessore del corpo nero (senza pistoncino)
pulsante_foro = 3.9;                // pistoncino da 3,5 mm
// fessure per il calore: sotto la sezione batteria della schedina e nella parete dietro
fessure_aria = true;
// la presa USB-C della scheda principale (J1) non e' montata: nessuna apertura
usb_principale = false;

/* [Power bank sotto la scheda] */
con_powerbank = false;
// dimensioni del power bank (X = larghezza, Y = profondita', Z = spessore)
powerbank = [65, 95, 13];
// posizione dell'angolo in basso a sinistra del power bank (X, Y)
powerbank_pos = [8.5, 1.0];
// centro della presa USB del power bank misurato dal suo lato sinistro (X)
powerbank_porta_x = 32.5;
// altezza del centro della presa sopra il fondo del power bank
powerbank_porta_z = 6.5;

/* [Giochi e spessori] */
// gioco per lato attorno ai display (0,15 = incastro preciso; vedi pezzo "prova")
gioco_display = 0.15;
// gioco per lato attorno ai cappucci dei tasti
gioco_tasti = 0.3;
// gioco tra bordo PCB e parete interna
gioco_pcb = 0.5;
parete = 2.2;
spessore_piano = 2.0;   // spessore del piano superiore e della fascia display
spessore_fondo = 2.0;
// spazio libero sopra la PCB sotto il coperchio, usato solo SENZA zoccoli per i display
// (con gli zoccoli il piano sta alla quota dei display e i componenti piu' alti hanno una tasca sotto il piano)
interno = 15;
// raggio degli angoli visti da sopra (fuori); dentro gli angoli restano quasi vivi per la PCB.
// Oltre 4,5 mm la parete negli angoli scende sotto 1,6 mm (la PCB ha gli angoli vivi).
raggio_angoli = 4.5;
raggio_angoli_interno = 1;
// altezza del bordino che centra il coperchio sul fondo
bordino = 2;

/* [Forma ed ergonomia] */
// arrotondamento del bordo superiore del coperchio
raggio_bordo = 3;
// sul lato destro (dove passa il pollice per i tasti) il bordo superiore e' piu' tondo:
// 5 mm e' il massimo, i fori dei tasti arrivano a 117,65 e il bordo e' a 122,7
raggio_bordo_destra = 5;
// arrotondamento dei bordi inferiori del fondo, per tenerlo comodo in mano (sinistra, destra, dietro, davanti).
// A destra e' al massimo: la curva occupa quasi tutta l'altezza del fondo e finisce appena sotto la PCB,
// cosi' il fianco destro riempie il palmo e il pollice arriva ai tasti anche con una mano piccola.
// Davanti e' uguale a dietro (14): presa USB-C e interruttore stanno piu' in alto, sopra la curva.
raggio_fondo_lati = 12;
raggio_fondo_destra = 24;
// raccordi morbidi: la curva arriva tangente all'appoggio (true) invece di finire con uno smusso a 45 gradi (false).
// Con true stampa il fondo con i supporti "solo dal piatto" (toccano solo la curva esterna, si staccano facilmente)
fondo_morbido = true;
// a sinistra la curva e' schiacciata: in pianta rientra solo di 7 mm (alta 12), cosi' lo sportellino dello XIAO
// resta abbastanza largo da arrivare ai tastini RESET e BOOT
larghezza_raccordo_sinistra = 7;
raggio_fondo_dietro = 14;
raggio_fondo_davanti = 14;
// fianchi leggermente inclinati (gradi): il case si allarga salendo, sia il coperchio sia il fondo,
// con la stessa pendenza, cosi' la linea scende continua dal bordo superiore fino ai raccordi
inclinazione_fianchi = 2;
// solco decorativo dove si incontrano coperchio e fondo (profondita' dello smusso, tutto sul fondo:
// il bordo del coperchio e' gia' assottigliato per far posto al bordino e li' non si puo' togliere altro)
solco = 0.8;
// gommini adesivi sotto il fondo (sedi profonde 0,6 mm)
diam_piedino = 10;
// cappucci dei tasti (lato) e smusso sul bordo della cima
tasto_lato = 8.2;
smusso_tasto = 0.5;
// guide dei tasti: sotto il coperchio una griglia prolunga i fori di 4,5 mm (guida totale 6,5 mm con il piano),
// cosi' il tasto scorre dritto e non balla. 4,5 e' il massimo: sotto la griglia restano la flangia del tasto
// e 1 mm sopra i condensatori C4/C9/C13 (alti 8 mm). Il tasto RESET non ce l'ha: sotto c'e' lo zoccolo della RAM
guida_tasti = 4.5;
// spessore delle pareti della griglia attorno a ogni foro
parete_guida = 1.2;
// solco inciso attorno ai display, come una cornice
cornice_display = true;
// smusso sul bordo dei fori dei tasti e dei LED
smusso_fori = 0.5;
// raggio degli angoli delle finestre (Z80, EEPROM, DEBUG)
raggio_finestre = 1.5;
// tocco anni '80: righe incise tutto intorno al fianco del coperchio (quote in mm sopra la PCB)
righe_fianco = [4, 6, 8];
// tocco anni '80: strisce incise di spessore crescente accanto alla finestra EEPROM (spessori dall'alto)
strisce = [0.6, 0.9, 1.2, 1.5, 1.8, 2.1];

/* [Scritte] */
carattere = "Liberation Sans:style=Bold";
titolo = "Z80 POCKET TRAINER";
sottotitolo = "rev. B";
// firma sotto il titolo (lasciala vuota "" per toglierla)
firma = "Mayer";
carattere_firma = "Liberation Sans:style=Bold Italic";
profondita_incisione = 0.6;

$fn = 48;
eps = 0.01;

// ----------------------------- quote derivate -----------------------
base_display = zoccoli_display ? altezza_zoccolo_display : 0;
quota_display = base_display + altezza_display;  // faccia dei display
quota_sotto_fascia = quota_display - spessore_piano;
quota_cima = zoccoli_display ? quota_display : interno + spessore_piano;   // cima del coperchio
quota_cielo = quota_cima - spessore_piano;       // sotto del piano
// tasche sotto il piano sopra i componenti piu' alti (fusibile, elettrolitico, quarzo): lasciano 0,8 mm di piano
spessore_tasca = spessore_piano - 0.8;

// quota su cui appoggia la testa delle viti del coperchio
sede_vite = min(quota_cima - 1, max(lunghezza_distanziale + 2, lunghezza_distanziale + lunghezza_vite - 3));

// fascia ribassata dei display: angolo in alto a sinistra della scheda
fascia_x = 82;      // la fascia finisce qui a destra (MAX7219 comincia a 84,4)
fascia_y = 83.6;    // e comincia qui verso l'alto (display da 84,2)

// spazio sotto la PCB
spazio_piedini = 3;                              // reofori saldati sotto la PCB
sotto_pcb = max(con_powerbank ? powerbank[2] + 0.8 + spazio_piedini
              : con_programmatore ? alt_connettore + spessore_pcb + alt_comp_prog + 1 : 6,
              con_batteria ? batt_diam + 0.4 + spazio_piedini - batt_affondo : 0);
quota_pcb_sotto = -spessore_pcb;
quota_pavimento = quota_pcb_sotto - sotto_pcb;   // faccia superiore del fondo
quota_base = quota_pavimento - spessore_fondo;   // appoggio sul tavolo

// schedina programmatore: facce superiore e inferiore
quota_prog_sopra = quota_pcb_sotto - alt_connettore;
quota_prog_sotto = quota_prog_sopra - spessore_pcb;
// sportellino sotto lo XIAO (apertura nel fondo) e fessura per la spina USB-C nella parete sinistra
apertura_sportellino = [max(int0x() + 1.5, prog_xiao[0] - 1, -gioco_pcb - parete + (fondo_morbido ? larghezza_raccordo_sinistra : 0.5858 * raggio_fondo_lati) + 3.4), prog_xiao[1] - 2, prog_xiao[2] + 3.5, prog_xiao[3] + 2.5];
function int0x() = -gioco_pcb;
bordo_sportellino = 2;            // battuta tutto intorno all'apertura
spessore_sportellino = 1;         // il resto del fondo (1 mm) fa da battuta
usb_prog_cy = (prog_xiao[1] + prog_xiao[3]) / 2;
usb_prog_cz = quota_prog_sotto - 1.0 - 1.6;   // sotto la PCB dello XIAO, centro della presa (alta 3,2)

// contorni esterno e interno
ext0 = [-gioco_pcb - parete, -gioco_pcb - parete];
ext1 = [pcb_larg + gioco_pcb + parete, pcb_alt + gioco_pcb + parete];
int0 = [-gioco_pcb, -gioco_pcb];
int1 = [pcb_larg + gioco_pcb, pcb_alt + gioco_pcb];

// USB-C: centro del connettore e apertura per la spina del cavo
usb_cx = (usb[0] + usb[2]) / 2;
usb_cz = 1.65;                     // centro della presa sopra la PCB
spina_usb = [13.0, 7.5];           // apertura per la parte in gomma della spina

// cappucci tasti
tasto_flangia = tasto_lato + 1.4;
sporgenza_tasto = 1.5;
sporgenza_reset = 0.6;             // il RESET sporge meno: difficile premerlo per sbaglio

// ----------------------------- utilita' ------------------------------
module rett_arrotondato(p0, p1, r) {
    translate([p0[0] + r, p0[1] + r])
        offset(r = r) square([p1[0] - p0[0] - 2 * r, p1[1] - p0[1] - 2 * r]);
}
module contorno_esterno() rett_arrotondato(ext0, ext1, raggio_angoli);
module contorno_interno() rett_arrotondato(int0, int1, raggio_angoli_interno);
// guscio esterno pieno da z0 a z1, con smusso sotto (s0), arrotondamento sopra (r1) o smusso sopra (s1).
// Il contorno e' convesso, quindi basta l'inviluppo (hull) di fette sottili.
module guscio(z0, z1, s0 = 0, r1 = 0, s1 = 0) {
    hull() {
        fetta(z0, s0);
        if (s0 > 0) fetta(z0 + s0, 0);
        if (r1 > 0) for (i = [0 : 8]) let(a = 90 * i / 8)
            fetta(z1 - r1 + r1 * sin(a), r1 * (1 - cos(a)));
        else { if (s1 > 0) fetta(z1 - s1, 0); fetta(z1 - eps, s1); }
    }
}
// guscio del coperchio: bordo superiore arrotondato (piu' tondo a destra)
function arco(r, d) = d >= r ? 0 : r - sqrt(r * r - (r - d) * (r - d));
module guscio_coperchio() hull() {
    fetta(0, 0);
    for (d = concat([for (i = [0 : 12]) raggio_bordo_destra * (1 - sin(90 * i / 12))],
                    [for (i = [0 : 8]) raggio_bordo * (1 - sin(90 * i / 8))])) {
        z = quota_cima - d;
        a = arco(raggio_bordo, d); b = arco(raggio_bordo_destra, d);
        k = z * tan(inclinazione_fianchi);   // il fianco si allarga salendo
        p0 = [ext0[0] + a - k, ext0[1] + a - k]; p1 = [ext1[0] - b + k, ext1[1] - a + k];
        translate([0, 0, min(z, quota_cima - eps)]) linear_extrude(eps)
            rett_arrotondato(p0, p1, max(0.5, raggio_angoli + k - max(a, b) * 0.5));
    }
}
module fetta(z, rientro) translate([0, 0, z]) linear_extrude(eps) offset(delta = -rientro) contorno_esterno();
module prisma(z0, z1) translate([0, 0, z0]) linear_extrude(z1 - z0) children();
module box(b, z0, z1) translate([b[0], b[1], z0]) cube([b[2] - b[0], b[3] - b[1], z1 - z0]);
function allarga(b, m) = [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
function allarga_xy(b, mx, my) = [b[0] - mx, b[1] - my, b[2] + mx, b[3] + my];

module scritta(t, s, h = profondita_incisione + eps) {
    linear_extrude(h) text(t, size = s, font = carattere, halign = "center", valign = "center");
}

// zona (in pianta) della fascia display, compresa la parete a gradino
module zona_fascia(margine = 0)
    if (!zoccoli_display) translate([ext0[0] - 1, fascia_y - margine]) square([fascia_x + margine - ext0[0] + 1, ext1[1] - fascia_y + margine + 1]);

// ----------------------------- COPERCHIO -----------------------------
// finestre: EEPROM con spazio alle estremita' per l'estrattore
// finestra Z80: il lato verso i display e' 1,5 mm dentro lo zoccolo (il chip si vede ancora tutto), cosi' tra il suo smusso e la sede
// della vite H2 (3,5; 78,5) restano circa 1,9 mm di plastica in superficie (prima quasi zero)
finestra_z80    = [zoccolo_z80[0] - 0.5, zoccolo_z80[1] - 0.5, zoccolo_z80[2] + 0.5, zoccolo_z80[3] - 1.5];
finestra_eeprom = [max(int0[0] + 1.2, zoccolo_eeprom[0] - 5), zoccolo_eeprom[1] - 2,
                   zoccolo_eeprom[2] + 5, zoccolo_eeprom[3] + 2];
// fessura per l'header DEBUG (J2)
fessura_j2 = [debug_j2[0][0] - 1.6, debug_j2[0][1] - 1.7, debug_j2[1][0] + 1.6, debug_j2[1][1] + 1.7];

module coperchio() {
    difference() {
        union() {
            difference() {
                // pieno esterno, alto fino alla cima
                guscio_coperchio();
                // cavita' sotto il piano alto
                prisma(-eps, quota_cielo) difference() {
                    contorno_interno();
                    zona_fascia(spessore_piano);
                }
                // cavita' sotto la fascia display (anche sotto la parete a gradino)
                prisma(-eps, quota_sotto_fascia) intersection() {
                    contorno_interno();
                    zona_fascia(spessore_piano);
                }
                // abbasso la fascia: tolgo tutto sopra la quota dei display
                prisma(quota_display, quota_cima + 1) zona_fascia(0);
            }
            // griglia delle guide dei tasti, sotto il piano (i fori la attraversano)
            if (guida_tasti > 0) difference() {
                prisma(quota_cielo - guida_tasti, quota_cielo + eps)
                    for (t = tasti) if (guida_di(t) > 0) translate([t[0], t[1]])
                        offset(r = 1 + parete_guida) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
                // posto per i distanziali (esagono da 5 mm, 5,8 sugli spigoli): quello di H3 sfiora il tasto RUN
                for (f = fori) translate([f[0], f[1], 0]) cylinder(d = 6.2, h = lunghezza_distanziale + 0.2);
            }
            // colonnine sopra i distanziali
            for (f = fori) translate([f[0], f[1], lunghezza_distanziale + 0.2])
                cylinder(d = 6.5, h = quota_cielo - lunghezza_distanziale - 0.2 + eps);
            // camini dei LED (portano la luce fino al piano)
            for (l = [led_pwr, led_halt]) translate([l[0], l[1], 7])
                cylinder(d = 5.4, h = quota_cielo - 7 + eps);
        }
        // tasche per i componenti alti
        for (c = ingombri) if (is_in(c[1], "Fuse") || is_in(c[1], "CP_Radial") || is_in(c[1], "Crystal"))
            box(allarga(c[2], 0.5), quota_cielo - 1, quota_cielo + spessore_tasca);
        // fori viti con svasatura per vite a testa piana/cilindrica M2,5
        for (f = fori) translate([f[0], f[1], 0]) {
            cylinder(d = 2.9, h = 50);
            // la testa della vite sta in fondo a una sede: cosi' bastano viti corte (3 mm nel distanziale)
            translate([0, 0, sede_vite]) cylinder(d = 5.2, h = 20);
        }
        // finestre dei display
        for (d = display) box(allarga(d, gioco_display), quota_sotto_fascia - 1, quota_display + 1);
        // finestra Z80 (estetica) con bordo smussato
        finestra_smussata(finestra_z80);
        // finestra EEPROM (estrazione e riprogrammazione)
        finestra_smussata(finestra_eeprom);
        // fori dei tasti (quadrati, cosi' i cappucci non ruotano)
        for (t = tasti) translate([t[0], t[1], quota_cielo - guida_tasti - 1])
            linear_extrude(guida_tasti + 10) offset(r = 1) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
        // smusso sul bordo dei fori dei tasti
        for (t = tasti) translate([t[0], t[1], 0]) hull() {
            translate([0, 0, quota_cima - smusso_fori]) linear_extrude(eps) offset(r = 1) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
            translate([0, 0, quota_cima]) linear_extrude(eps) offset(r = 1 + smusso_fori) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
        }
        // LED
        for (l = [led_pwr, led_halt]) translate([l[0], l[1], 0]) {
            cylinder(d = 3.4, h = 50);
            translate([0, 0, quota_cima - smusso_fori]) cylinder(d1 = 3.4, d2 = 3.4 + 2 * smusso_fori + 2 * eps, h = smusso_fori + eps);
        }
        // fessura header DEBUG
        finestra_smussata(fessura_j2, 0, 0.6);
        // USB-C: apertura per la spina del cavo
        if (usb_principale) apertura_usb();
        // sede del bordino del fondo (parte interna della parete, in basso)
        prisma(-eps, bordino + 0.2) difference() {
            intersection() {
                offset(delta = parete / 2 + 0.15) contorno_interno();
                offset(delta = -(parete / 2 - 0.15)) contorno_esterno();
            }
            offset(delta = -eps) contorno_interno();
        }
        // scritte incise
        incisioni();
        // righe sul fianco e strisce sul piano (stile anni '80)
        decorazioni();
        // cornice incisa attorno ai display
        if (cornice_display) translate([0, 0, quota_cima - 0.4]) linear_extrude(1) difference() {
            offset(r = 2.2) offset(delta = -0.01) cornice2d();
            offset(r = 1.6) offset(delta = -0.01) cornice2d();
        }
    }
}

module decorazioni() {
    // righe incise tutto intorno al fianco (0,6 mm alte, 0,4 profonde)
    for (z = righe_fianco) prisma(z - 0.3, z + 0.3) difference() {
        offset(delta = 2) contorno_esterno();
        offset(delta = -0.4 + z * tan(inclinazione_fianchi)) contorno_esterno();
    }
    // strisce: dal bordo della finestra EEPROM fino quasi ai tasti, piu' spesse in basso
    x0 = finestra_eeprom[2] + 4; x1 = 75; y_cima = finestra_eeprom[3] - 1.5; passo = 1.6;
    if (len(strisce) > 0) for (i = [0 : len(strisce) - 1]) {
        y = y_cima - i * passo - (i > 0 ? sum_fino(strisce, i - 1) : 0);
        translate([x0, y - strisce[i], quota_cima - profondita_incisione]) linear_extrude(1)
            offset(r = min(0.3, strisce[i] / 2 - 0.01)) offset(delta = -min(0.3, strisce[i] / 2 - 0.01))
                square([x1 - x0, strisce[i]]);
    }
}
function sum_fino(v, i) = i < 0 ? 0 : v[i] + sum_fino(v, i - 1);

module cornice2d() translate([display[0][0], display[0][1]]) square([display[5][2] - display[0][0], display[0][3] - display[0][1]]);

// finestra con gli angoli arrotondati e lo smusso sul bordo superiore
module finestra_smussata(b, z0 = quota_cielo - 1, s = 1) {
    r = min(raggio_finestre, (b[2] - b[0]) / 2 - eps, (b[3] - b[1]) / 2 - eps);
    module pianta(m) rett_arrotondato([b[0] - m, b[1] - m], [b[2] + m, b[3] + m], r + m);
    translate([0, 0, z0]) linear_extrude(quota_cima + 1 - z0) pianta(0);
    hull() {
        translate([0, 0, quota_cima - s]) linear_extrude(eps) pianta(0);
        translate([0, 0, quota_cima]) linear_extrude(eps) pianta(s);
    }
}

module apertura_usb() {
    // la spina del cavo entra dal bordo in basso (lato Y = 0)
    translate([usb_cx - spina_usb[0] / 2, ext0[1] - 1, usb_cz - spina_usb[1] / 2])
        cube([spina_usb[0], -ext0[1] + 1 + 0.6, spina_usb[1]]);
    // il corpo del connettore entra un po' nella parete
    translate([usb[0] - 0.3, ext0[1] - 1, -0.1]) cube([usb[2] - usb[0] + 0.6, -ext0[1] + 1 + 1, 3.8]);
}

module incisioni() {
    z = quota_cima - profondita_incisione;
    // titolo sotto la finestra della EEPROM
    translate([40, 22, z]) scritta(titolo, 4.2);
    if (firma != "") translate([40, 15.5, z]) linear_extrude(profondita_incisione + eps)
        text(firma, size = 3.6, font = carattere_firma, halign = "center", valign = "center");
    translate([16, 5, z]) scritta(sottotitolo, 2.4);
    translate([led_pwr[0], led_pwr[1] + 4.6, z]) scritta("PWR", 2.4);
    translate([led_halt[0], led_halt[1] + 4.6, z]) scritta("HALT", 2.4);
    translate([fessura_j2[0] - 6.6, (fessura_j2[1] + fessura_j2[3]) / 2, z]) scritta("DEBUG", 2.4);
    // centrata sopra la finestra della CPU, nello spazio tra finestra e display
    translate([(finestra_z80[0] + finestra_z80[2]) / 2, (finestra_z80[3] + display[0][1]) / 2, z]) scritta("CPU Z80", 2.6);
    translate([(finestra_eeprom[0] + finestra_eeprom[2]) / 2, finestra_eeprom[1] - 3, z]) scritta("EEPROM", 2.4);
}

// ----------------------------- FONDO ---------------------------------
module fondo() {
    difference() {
        union() { intersection() { guscio_fondo(); union() {
            // pavimento + pareti fino alla faccia superiore della PCB
            difference() {
                guscio_fondo();
                cavita_fondo();
            }
            // colonnine sotto i fori della PCB
            for (f = fori) translate([f[0], f[1], quota_pavimento - eps])
                cylinder(d = con_programmatore ? 6 : 7, h = quota_pcb_sotto - quota_pavimento + eps);
            // colonnine di appoggio sotto la tastiera (tra i piedini dei pulsanti)
            for (p = appoggi_tastiera()) translate([p[0], p[1], quota_pavimento - eps])
                cylinder(d = 3.2, h = quota_pcb_sotto - quota_pavimento + eps);
            // guide del power bank
            if (con_powerbank) guide_powerbank();
            // culla della 18650, supporto della presa USB-C
            if (con_batteria) {
                difference() { culla_batteria(); spazio_modulino(); }
                difference() { supporto_usb_batt(); sede_batteria_pavimento(); }
                if (pulsante_accendi) supporto_pulsante();
            }
            // colonnine della schedina programmatore
            if (con_programmatore) for (f = prog_fori) translate([f[0], f[1], quota_pavimento - eps])
                cylinder(d = 6, h = quota_prog_sotto - quota_pavimento + eps);
        } }
        // bordino che entra nel coperchio: sta sopra il guscio, quindi fuori dall'intersezione
        prisma(-3 * eps, bordino) difference() {
            intersection() {
                offset(delta = parete / 2 - 0.15) contorno_interno();
                offset(delta = -(parete / 2 + 0.15)) contorno_esterno();
            }
            contorno_interno();
        }
        }
        // foro per il filetto maschio del distanziale (si autofilettta nella plastica)
        for (f = fori) translate([f[0], f[1], quota_pcb_sotto - 7]) cylinder(d = 2.2, h = 8);
        // USB-C della scheda
        if (usb_principale) apertura_usb();
        if (con_batteria) aperture_batteria();
        if (con_programmatore) {
            // viti autofilettanti M2,5 della schedina
            for (f = prog_fori) translate([f[0], f[1], quota_pavimento + 0.6]) cylinder(d = 2.2, h = 20);
            // apertura dello sportellino, con la battuta ribassata da sotto
            box(apertura_sportellino, quota_base - 1, quota_pavimento + 1);
            box(allarga(apertura_sportellino, bordo_sportellino), quota_base - 1, quota_base + spessore_sportellino);
            // incavo per aprirlo con un'unghia
            translate([(apertura_sportellino[0] + apertura_sportellino[2]) / 2 - 4, apertura_sportellino[3] + bordo_sportellino - 0.5, quota_base - 1])
                cube([8, 2.5, spessore_sportellino + 1 + 0.6]);
            // spina USB-C dello XIAO dalla parete sinistra
            translate([ext0[0] - 1, usb_prog_cy - spina_usb[0] / 2, usb_prog_cz - spina_usb[1] / 2])
                cube([-ext0[0] + 1 + 3, spina_usb[0], spina_usb[1]]);
        }
        if (con_programmatore && fessure_aria) fessure_calore();
        // segni + e - accanto al vano della batteria: il + e' davanti, dalla parte del connettore J2
        if (con_batteria) for (v = [["+", batt_y0 + 6], ["-", batt_y0 + vano_lung - 6]])
            translate([batt_cx + 15.5, v[1], quota_pavimento - profondita_incisione]) segno(v[0]);
        // presa del power bank
        if (con_powerbank)
            translate([powerbank_pos[0] + powerbank_porta_x - 8, ext0[1] - 1,
                       quota_pavimento + powerbank_porta_z - 4.5])
                cube([16, parete + 2, 9]);
        // sedi dei gommini adesivi, dentro la parte piatta del fondo
        for (p = pos_piedini()) translate([p[0], p[1], quota_base - eps]) cylinder(d = diam_piedino + 0.4, h = 0.6);
        // scritta sotto
        // (con la batteria su due righe, lontano dal vano: li' il pavimento e' spesso solo 0,8 mm)
        if (con_programmatore) for (riga = [["Z80 POCKET TRAINER", 61], ["rev. B", 54]])
            translate([50.5, riga[1], quota_base - eps]) mirror([1, 0, 0]) scritta(riga[0], 2.6);
        else translate([pcb_larg / 2, pcb_alt / 2 - 6, quota_base - eps]) mirror([1, 0, 0])
            scritta("Z80 POCKET TRAINER - rev. B", 5);
    }
}

// segno + o - inciso, largo 7 mm (fatto di rettangoli: si legge bene anche stampato)
module segno(s) linear_extrude(profondita_incisione + eps) {
    square([7, 1.6], center = true);
    if (s == "+") square([1.6, 7], center = true);
}
// l'aria entra dal fondo, sotto l'IP5306 e la bobina, ed esce in alto dalla parete dietro
module fessure_calore() {
    for (x = [26 : 4 : 50]) hull() for (y = [18, 31]) translate([x, y, quota_base - 1]) cylinder(d = 2, h = spessore_fondo + 2, $fn = 24);
    for (x = [40 : 4 : 80]) translate([x - 0.8, int1[1] - 1, quota_base + raggio_fondo_dietro + 1]) cube([1.6, parete + 2, 6]);
}

// ----------------------------- BATTERIA ------------------------------
batt_z = quota_pavimento - batt_affondo + batt_diam / 2;   // asse della cella
sede_piu = 0.7;                                   // profondita' della sede della piastrina (lamella 0,5 mm)
sede_meno = 0.9; labbro_meno = 1.2;               // fessura della molla e labbro che la trattiene
dorso_piu = batt_y0 - sede_piu;                   // piano su cui appoggia la piastrina del +
dorso_meno = dorso_piu + batt_lung + spazio_contatti;   // piano su cui appoggia la molla del -
vano_lung = dorso_meno - sede_meno - labbro_meno - batt_y0;   // distanza tra le facce interne delle testate
module culla_batteria() {
    r = batt_diam / 2 + 0.3; w = 2 * r + 3.2;
    y0 = batt_y0; y1 = batt_y0 + vano_lung;
    base = batt_z - contatto_centro;              // appoggio del bordo in basso delle lamelle
    difference() {
        union() {
            // sponde basse (fino a meta' cella) per tutta la lunghezza
            translate([batt_cx - w / 2, y0, quota_pavimento - eps]) cube([w, vano_lung, batt_z - quota_pavimento]);
            // testate: tengono i contatti
            translate([batt_cx - w / 2, y0 - 2.4, quota_pavimento - eps]) cube([w, 2.4, batt_diam - 2.5]);
            translate([batt_cx - w / 2, y1, quota_pavimento - eps]) cube([w, dorso_meno + 1.8 - y1, batt_diam - 2.5]);
        }
        // sede della cella
        translate([batt_cx, y0 - eps, batt_z]) rotate([-90, 0, 0]) cylinder(r = r, h = vano_lung + 2 * eps, $fn = 72);
        // sede della piastrina del + : aperta verso la cella, cosi' il bottone sporge e tocca il polo
        translate([batt_cx - contatto_sede / 2, dorso_piu, base]) cube([contatto_sede, sede_piu + eps, 30]);
        // fessura della lamella del - e finestra nel labbro da cui esce la molla
        translate([batt_cx - contatto_sede / 2, dorso_meno - sede_meno, base]) cube([contatto_sede, sede_meno, 30]);
        hull() for (z = [batt_z, batt_z + 30]) translate([batt_cx, y1 - eps, z]) rotate([-90, 0, 0])
            cylinder(d = 9, h = labbro_meno + 2 * eps, $fn = 48);
        // tacche in cima: la linguetta da saldare sta in alto e si piega all'indietro, fuori dal vano
        for (y = [y0 - 3, dorso_meno - eps]) translate([batt_cx - contatto_tacca / 2, y, base + contatto_alt]) cube([contatto_tacca, 3, 30]);
    }
}
// la cella affonda un po' nel pavimento
module sede_batteria_pavimento() {
    translate([batt_cx, batt_y0, batt_z]) rotate([-90, 0, 0]) cylinder(d = batt_diam + 0.6, h = vano_lung, $fn = 72);
}
usb_batt_cz = quota_pavimento + 14;     // centro della presa USB-C del modulino: alla stessa altezza dell'interruttore
module supporto_usb_batt() {
    // piedistallo su cui appoggia il modulino (la presa sta sul bordo davanti); fissalo con colla a caldo
    sotto = usb_batt_cz - 1.65 - usb_mod[2];
    translate([usb_batt_cx - usb_mod[0] / 2 - 1.6, int0[1] - eps, quota_pavimento - eps]) difference() {
        cube([usb_mod[0] + 3.2, usb_mod[1] + 1, sotto - quota_pavimento + usb_mod[2] + 1.2]);
        // sede del modulino (aperta sopra)
        translate([1.6 - 0.2, -eps, sotto - quota_pavimento]) cube([usb_mod[0] + 0.4, usb_mod[1] + 2, 10]);
    }
}
// sede del pulsante ACCENDI: il corpo scende da sopra tra la parete e un montante, che regge la spinta del dito.
// I quattro piedini escono dietro, ai lati del montante, e li' si saldano i due fili
module supporto_pulsante() {
    l = pulsante_corpo[0] + 0.3; prof = pulsante_corpo[2] + 0.2; lato = 1.4;
    y0 = int0[1]; appoggio = usb_batt_cz - l / 2; cima = usb_batt_cz + l / 2 - 1;
    translate([pulsante_cx, 0, 0]) {
        // base che regge il corpo, e due sponde ai lati (corte: dietro sporgono i piedini)
        translate([-l / 2 - lato, y0 - eps, quota_pavimento - eps]) cube([l + 2 * lato, prof + eps, appoggio - quota_pavimento + eps]);
        for (x = [-l / 2 - lato, l / 2]) translate([x, y0 - eps, quota_pavimento - eps]) cube([lato, 2.2, cima - quota_pavimento]);
        // montante dietro, largo 4,6 mm: i piedini stanno a 3,25 mm dal centro
        translate([-2.3, y0 + prof - eps, quota_pavimento - eps]) cube([4.6, 2.4, cima - quota_pavimento]);
    }
}
// spazio del modulino USB-C, tolto alla testata della culla che gli sta accanto
module spazio_modulino() {
    sotto = usb_batt_cz - 1.65 - usb_mod[2];
    translate([usb_batt_cx - usb_mod[0] / 2 - 0.2, int0[1] - 1, sotto - 0.2]) cube([usb_mod[0] + 0.4, usb_mod[1] + 1.4, 8]);
}
module aperture_batteria() {
    // presa USB-C di ricarica: foro per la presa e incavo per la spina
    translate([usb_batt_cx - 4.8, ext0[1] - 1, usb_batt_cz - 1.85]) cube([9.6, parete + 2, 3.7]);
    translate([usb_batt_cx - spina_usb[0] / 2, ext0[1] - 1, usb_batt_cz - spina_usb[1] / 2]) cube([spina_usb[0], 1 + 0.8, spina_usb[1]]);
    // LED di ricarica: foro da 3,1 mm con un piccolo smusso fuori (la flangia del LED si appoggia dentro)
    if (led_carica) translate([led_carica_cx, ext0[1] - 1, usb_batt_cz]) rotate([-90, 0, 0]) {
        cylinder(d = 3.1, h = parete + 3);
        cylinder(d1 = 4.3, d2 = 3.1, h = 1 + 0.6 + 0.6);
    }
    // interruttore a bilanciere KCD11: foro e parete assottigliata a 1,5 mm intorno (lo scatto tiene fino a 2 mm)
    izc = quota_pavimento + 14;
    translate([interruttore_cx - foro_interruttore[0] / 2, ext0[1] - 1, izc - foro_interruttore[1] / 2])
        cube([foro_interruttore[0], parete + 2, foro_interruttore[1]]);
    translate([interruttore_cx - 9, ext0[1] + 1.5, izc - 6.5]) cube([18, parete, 13]);
    // pulsante ACCENDI: foro del pistoncino in fondo a un incavo tondo di 1 mm, cosi' non si preme per sbaglio
    if (pulsante_accendi) translate([pulsante_cx, ext0[1], izc]) rotate([-90, 0, 0]) {
        translate([0, 0, -1]) cylinder(d = pulsante_foro, h = parete + 2);
        translate([0, 0, -2]) cylinder(d = 11, h = 3);
    }
    // la cella affonda nel pavimento
    sede_batteria_pavimento();
}
// contatto Keystone 5201 / 5223: lamella 11,2 x 12 x 0,5 mm col dorso in y = 0, sporgenza verso +y
module contatto_finto(sporgenza, diametro, verso) {
    translate([-5.6, 0, -contatto_centro]) cube([11.2, 0.51, 12]);
    rotate([-90, 0, 0]) cylinder(d = diametro, h = sporgenza, $fn = 32);
    translate([-1.5, verso < 0 ? -5.8 : 0, 12 - contatto_centro]) cube([3, 6.3, 0.51]);
}
module batteria_finta() {
    // piastrina del + (bottone alto 1,4 mm, dorso compreso) e molla del -, con le linguette gia' piegate
    color("silver") {
        translate([batt_cx, dorso_piu, batt_z]) contatto_finto(1.4, 6, -1);
        translate([batt_cx, dorso_meno, batt_z]) mirror([0, 1, 0]) contatto_finto(spazio_contatti - 1.4, 7.6, -1);
    }
    color([0.15, 0.45, 0.75]) translate([batt_cx, dorso_piu + 1.4, batt_z]) rotate([-90, 0, 0]) cylinder(d = batt_diam, h = batt_lung, $fn = 48);
}

// punti di appoggio a meta' tra quattro pulsanti (lontani dai piedini)
function appoggi_tastiera() = [
    for (i = [0, 2]) for (j = [0, 2]) let(a = tasti[i + 4 * j], b = tasti[i + 1 + 4 * (j + 1)])
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
];

module guide_powerbank() {
    p = powerbank_pos; s = powerbank; g = 0.6;
    // sponde basse (4 mm) sui lati e dietro, il davanti resta libero per la presa
    translate([0, 0, quota_pavimento - eps]) {
        translate([p[0] - g - 1.6, p[1] + 8]) cube([1.6, s[1] - 8 + g, 4]);
        translate([p[0] + s[0] + g, p[1] + 8]) cube([1.6, s[1] - 8 + g, 4]);
        translate([p[0] + 6, p[1] + s[1] + g]) cube([s[0] - 12, 1.6, 4]);
    }
}

// ----------------------------- SPORTELLINO ---------------------------
// Piastrina da 1 mm che sta a filo sotto il fondo, con due ganci a scatto sui lati corti.
// Si apre facendo leva con l'unghia nell'incavo.
module sportellino() {
    a = apertura_sportellino; g = gioco_sportellino;
    lx = a[2] - a[0]; ly = a[3] - a[1];
    translate([0, 0, quota_base]) {
        // piastra nella battuta
        box(allarga(a, bordo_sportellino - g), 0, spessore_sportellino);
        // ganci: linguette flessibili sui due lati sinistro e destro dell'apertura
        for (lato = [0, 1]) let(x = lato == 0 ? a[0] + g : a[2] - g - 1.2, dx = lato == 0 ? -1 : 1)
            translate([x, a[1] + ly / 2 - 4, spessore_sportellino - eps]) {
                cube([1.2, 8, spessore_fondo - spessore_sportellino + 0.3 + 1.0]);
                // dentino che si aggancia sopra il pavimento
                translate([lato == 0 ? -0.6 : 1.2, 0, spessore_fondo - spessore_sportellino + 0.3])
                    hull() {
                        cube([0.6, 8, 0.3]);
                        translate([lato == 0 ? 0.6 : 0, 0, 0.9]) cube([eps, 8, eps]);
                    }
            }
        // scritta
        translate([(a[0] + a[2]) / 2, (a[1] + a[3]) / 2, -eps]) mirror([1, 0, 0]) scritta("ESP32", 3.5);
    }
}

module schedina_finta() {
    color("darkgreen") translate([0, 0, quota_prog_sotto]) linear_extrude(spessore_pcb)
        difference() { polygon(prog_contorno); for (f = prog_fori) translate(f) circle(d = 2.7); }
    // connettore tra le due schede
    color([0.1, 0.1, 0.1]) translate([0, 0, quota_prog_sopra]) linear_extrude(alt_connettore)
        hull() for (p = prog_contorno) if (p[1] > 80) translate([p[0], p[1] - 3]) square(0.01);
    for (c = prog_ingombri) {
        n = c[1];
        h = is_in(n, "XIAO") ? 4.2 : is_in(n, "DIP") ? 5.0 : is_in(n, "CP_Radial") ? 5.0 : is_in(n, "JST_XH") ? 6.1 : is_in(n, "JST_PH") ? 5.0 : 2.5;
        col = is_in(n, "XIAO") ? "silver" : is_in(n, "DIP") ? [0.12, 0.12, 0.12] : "tan";
        color(col) box(allarga(c[2], -0.6), quota_prog_sotto - h, quota_prog_sotto);
    }
}

// ----------------------------- FORMA DEL FONDO ----------------------
// Il fondo e' un "guscio" con i bordi in basso arrotondati: raggio diverso per lato.
// rientro(r, h) = di quanto il bordo esterno rientra all'altezza h sopra l'appoggio.
// Sotto il punto in cui la curva e' a 45 gradi diventa uno smusso dritto a 45 gradi: cosi' il fondo,
// stampato col pavimento sul piatto, non ha sbalzi e non servono supporti.
function rientro(r, h, a = -1) = fondo_morbido ? rientro_ellisse(a < 0 ? r : a, r, h)
    : h >= r ? 0 : h < 0.2929 * r ? 0.5858 * r - h : r - sqrt(r * r - (r - h) * (r - h));
// raccordo a quarto di ellisse: a = quanto rientra in pianta, b = quanto e' alto (a = b: quarto di cerchio)
function rientro_ellisse(a, b, h) = h >= b ? 0 : a * (1 - sqrt(max(0, 1 - pow((b - h) / b, 2))));
function rientro_int_ellisse(a, b, h) = h >= b ? parete : h <= parete ? a
    : a - (a - parete) * sqrt(max(0, 1 - pow((b - h) / (b - parete), 2)));
// stesso arrotondamento visto dall'interno (parete di spessore costante)
function rientro_int(r, h, a = -1) = fondo_morbido ? rientro_int_ellisse(a < 0 ? r : a, r, h)
    : h >= r ? parete : r - sqrt(max(0, (r - parete) * (r - parete) - (r - h) * (r - h)));
module fetta_fondo(z, interna = false) {
    h = z - quota_base;
    il = interna ? rientro_int(raggio_fondo_lati, h, larghezza_raccordo_sinistra) : rientro(raggio_fondo_lati, h, larghezza_raccordo_sinistra);
    ir = interna ? rientro_int(raggio_fondo_destra, h) : rientro(raggio_fondo_destra, h);
    ib = interna ? rientro_int(raggio_fondo_dietro, h) : rientro(raggio_fondo_dietro, h);
    iff = interna ? rientro_int(raggio_fondo_davanti, h) : rientro(raggio_fondo_davanti, h);
    // in alto: piccolo smusso del solco tra coperchio e fondo
    is = interna ? 0 : max(0, solco - (0 - z));
    // inclinazione dei fianchi: fuori il fondo si stringe scendendo (dentro resta dritto)
    k = interna ? 0 : -min(0, z) * tan(inclinazione_fianchi);
    p0 = [ext0[0] + max(il, is) + k, ext0[1] + max(iff, is) + k];
    p1 = [ext1[0] - max(ir, is) - k, ext1[1] - max(ib, is) - k];
    rc = interna ? raggio_angoli_interno : max(0.5, raggio_angoli - is - k);
    translate([0, 0, z]) linear_extrude(eps) rett_arrotondato(p0, p1, min(rc, (p1[0] - p0[0]) / 2 - eps, (p1[1] - p0[1]) / 2 - eps));
}
function quote_fondo(z0, z1) = let(rm = max(raggio_fondo_lati, raggio_fondo_destra, raggio_fondo_dietro, raggio_fondo_davanti))
    concat([for (i = [0 : 32]) z0 + rm * (1 - cos(90 * i / 32))], [z1]);
module guscio_fondo() hull() {
    for (z = quote_fondo(quota_base, -solco)) if (z <= -solco) fetta_fondo(z);
    fetta_fondo(-eps);
}
module cavita_fondo() hull() {
    for (z = quote_fondo(quota_base, 1)) if (z >= quota_pavimento) fetta_fondo(z, true);
    fetta_fondo(quota_pavimento, true);
    fetta_fondo(1, true);
}
// gommini: nella parte piatta sotto il fondo
function pos_piedini() = [for (y = [ext0[1] + raggio_fondo_davanti + 8, ext1[1] - raggio_fondo_dietro - 8])
    for (x = [ext0[0] + raggio_fondo_lati + 8, ext1[0] - raggio_fondo_destra - 6]) [x, y]];

// ----------------------------- TASTI ---------------------------------
module cappuccio(scritta_tasto, sporgenza, guida = 0) {
    base_stelo = altezza_pulsante + 0.3;
    // la flangia sta sotto la guida (piano + griglia)
    flangia0 = quota_cielo - guida - 1.4;
    cima = quota_cima + sporgenza;
    difference() {
        union() {
            // corpo che passa nel foro, con la cima smussata
            translate([0, 0, flangia0]) linear_extrude(cima - flangia0 - smusso_tasto)
                offset(r = 1) square(tasto_lato - 2, center = true);
            hull() {
                translate([0, 0, cima - smusso_tasto - eps]) linear_extrude(eps)
                    offset(r = 1) square(tasto_lato - 2, center = true);
                translate([0, 0, cima - eps]) linear_extrude(eps)
                    offset(r = 1) square(tasto_lato - 2 - 2 * smusso_tasto, center = true);
            }
            // flangia che impedisce al tasto di uscire; parte alta a 45 gradi
            translate([0, 0, flangia0]) linear_extrude(0.8)
                offset(r = 1) square(tasto_flangia - 2, center = true);
            hull() {
                translate([0, 0, flangia0 + 0.8 - eps]) linear_extrude(eps)
                    offset(r = 1) square(tasto_flangia - 2, center = true);
                translate([0, 0, flangia0 + 0.8 + (tasto_flangia - tasto_lato) / 2]) linear_extrude(eps)
                    offset(r = 1) square(tasto_lato - 2, center = true);
            }
            // stelo che preme il pulsante
            translate([0, 0, base_stelo]) cylinder(d = 3.6, h = flangia0 - base_stelo + eps);
        }
        // scritta incisa sulla cima
        s = len(scritta_tasto) == 1 ? 4.8 : (len(scritta_tasto) <= 4 ? 1.9 : 1.6);
        translate([0, 0, cima - 0.5]) scritta(scritta_tasto, s, 1);
    }
}
function sporgenza_di(t) = t[2] == "RESET" ? sporgenza_reset : sporgenza_tasto;
function guida_di(t) = t[2] == "RESET" ? 0 : guida_tasti;

function e_comando(t) = len(t[2]) > 1;   // ADDR, DATA, NEXT, RUN, RESET
// capovolti (cima sul piatto), in griglia. quali: "cifre" (0-F), "comandi" (ADDR, DATA, NEXT, RUN, RESET) o "tutti"
module tasti_per_stampa(quali = "tutti") {
    scelti = [for (t = tasti) if (quali == "tutti" || (quali == "comandi") == e_comando(t)) t];
    for (i = [0 : len(scelti) - 1]) translate([(i % 6) * 13, floor(i / 6) * 13, 0])
        let(t = scelti[i], cima = quota_cima + sporgenza_di(t))
            translate([0, 0, cima]) rotate([180, 0, 0]) cappuccio(t[2], sporgenza_di(t), guida_di(t));
}

// ----------------------------- PEZZO DI PROVA ------------------------
// Piastrina 2 mm con 3 finestre display (gioco 0,10 / 0,15 / 0,25) e un foro tasto:
// si stampa in 15 minuti e dice quale gioco usare con la propria stampante.
module prova() {
    giochi = [0.10, 0.15, 0.25];
    difference() {
        translate([0, 0, 0]) linear_extrude(spessore_piano) rett_arrotondato([0, 0], [56, 26], 2);
        for (i = [0 : 2]) translate([4 + i * 13, 8, -1]) {
            translate([-giochi[i], -giochi[i]]) cube([10 + 2 * giochi[i], 13 + 2 * giochi[i], 5]);
        }
        for (i = [0 : 2]) translate([9 + i * 13, 3.6, spessore_piano - 0.5])
            scritta(str(giochi[i]), 2.2, 1);
        translate([48, 14.5, -1]) linear_extrude(spessore_piano + guida_tasti + 2)
            offset(r = 1) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
    }
    // la stessa guida del coperchio, qui rivolta in su cosi' la piastrina si stampa senza supporti
    translate([48, 14.5, spessore_piano - eps]) linear_extrude(guida_tasti + eps) difference() {
        offset(r = 1 + parete_guida) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
        offset(r = 1) square(tasto_lato + 2 * gioco_tasti - 2, center = true);
    }
}

// ----------------------------- PCB FINTA (anteprima) -----------------
module pcb_finta() {
    color("darkgreen") translate([0, 0, -spessore_pcb]) linear_extrude(spessore_pcb)
        difference() { square([pcb_larg, pcb_alt]); for (f = fori) translate(f) circle(d = 2.7); }
    for (c = ingombri) {
        n = c[1]; b = c[2];
        h = is_in(n, "Sx39") ? 0 :
            is_in(n, "DIP") ? 9.0 :
            is_in(n, "SW_PUSH") ? 3.5 :
            is_in(n, "CP_Radial") ? 11 :
            is_in(n, "Fuse") ? 12 :
            is_in(n, "Crystal") ? 4 :
            is_in(n, "C_Disc") ? 6 :
            is_in(n, "PinHeader") ? 8.5 :
            is_in(n, "USB") ? 3.3 :
            is_in(n, "LED") ? 5 :
            is_in(n, "Mounting") ? 0 : 2.5;
        col = is_in(n, "Sx39") ? "dimgray" : is_in(n, "DIP") ? [0.12, 0.12, 0.12] :
              is_in(n, "SW_PUSH") ? "black" : is_in(n, "USB") ? "silver" :
              is_in(n, "LED") ? "red" : is_in(n, "PinHeader") ? [0.1, 0.1, 0.1] : "tan";
        m = is_in(n, "Sx39") ? 0.25 : is_in(n, "SW_PUSH") ? 1.5 : is_in(n, "DIP") ? 0.4 : 0.6;
        if (h > 0) color(col) box(allarga(b, -m), 0, h);
    }
    // display, eventualmente sopra le due strip femmina
    for (d = display) {
        color("dimgray") box(d, base_display, quota_display);
        if (zoccoli_display) for (x = [d[0] + 1.19, d[0] + 1.19 + 7.62]) color([0.1, 0.1, 0.1])
            box([x - 1.27, d[1] + 1.42 - 1.27, x + 1.27, d[1] + 1.42 + 4 * 2.54 + 1.27], 0, base_display);
    }
    // segmenti accesi dei display (un "8" stilizzato)
    for (d = display) color("red") translate([(d[0] + d[2]) / 2, (d[1] + d[3]) / 2, quota_display])
        linear_extrude(0.05) text("8", size = 9, font = carattere, halign = "center", valign = "center");
    // pistoncini dei pulsanti
    for (t = tasti) color("dimgray") translate([t[0], t[1], 0]) cylinder(d = 3.5, h = altezza_pulsante);
    // distanziali
    for (f = fori) color("gold") translate([f[0], f[1], 0]) cylinder(d = 5, h = lunghezza_distanziale, $fn = 6);
}
function is_in(s, k) = len(s) >= len(k) && len(sottostringhe(s, k)) > 0;
function sottostringhe(s, k) = [for (i = [0 : len(s) - len(k)]) if (substr(s, i, len(k)) == k) i];
function substr(s, i, n) = n == 0 ? "" : str(s[i], substr(s, i + 1, n - 1));

module powerbank_finto() {
    color([0.2, 0.3, 0.6]) translate([powerbank_pos[0], powerbank_pos[1], quota_pavimento + eps])
        cube(powerbank);
}

module taglio() intersection() { children(); translate([-50, -50, -50]) cube([300, (display[0][1] + display[0][3]) / 2 + 50, 150]); }

// ----------------------------- SCELTA PARTE --------------------------
module tasti_montati() for (t = tasti) color(e_comando(t) ? colore_comandi : colore_cifre)
    translate([t[0], t[1], 0]) cappuccio(t[2], sporgenza_di(t), guida_di(t));
colore_cifre = [0.92, 0.55, 0.12];
colore_comandi = [0.25, 0.25, 0.28];

if (parte == "tutto") {
    color([0.93, 0.93, 0.9]) coperchio();
    color([0.35, 0.35, 0.38]) fondo();
    tasti_montati();
    if (mostra_pcb) pcb_finta();
    if (con_programmatore && mostra_pcb) schedina_finta();
    if (con_programmatore) color([0.25, 0.25, 0.28]) sportellino();
    if (con_powerbank && mostra_pcb) powerbank_finto();
    if (con_batteria && mostra_pcb) batteria_finta();
} else if (parte == "assieme") {
    // per stl/assieme.stl: il case montato con display, distanziali e batteria; le due schede con tutti i
    // componenti le aggiunge genera_assieme.py, esportandole da KiCad
    coperchio(); fondo(); tasti_montati();
    if (con_programmatore) sportellino();
    for (d = display) box(d, base_display, quota_display);
    for (f = fori) translate([f[0], f[1], 0]) cylinder(d = 5, h = lunghezza_distanziale, $fn = 6);
    if (con_batteria) batteria_finta();
} else if (parte == "esploso") {
    translate([0, 0, 45]) color([0.93, 0.93, 0.9]) coperchio();
    translate([0, 0, 25]) tasti_montati();
    translate([0, 0, -25]) color([0.35, 0.35, 0.38]) fondo();
    if (con_programmatore) translate([0, 0, -45]) color([0.25, 0.25, 0.28]) sportellino();
    if (mostra_pcb) pcb_finta();
    if (con_programmatore && mostra_pcb) translate([0, 0, -12]) schedina_finta();
    if (con_powerbank && mostra_pcb) translate([0, 0, -25]) powerbank_finto();
    if (con_batteria && mostra_pcb) translate([0, 0, -25]) batteria_finta();
} else if (parte == "sezione") {
    // taglio all'altezza del centro dei display: si vede il "raso" e un tasto
    taglio() color([0.93, 0.93, 0.9]) coperchio();
    taglio() color([0.35, 0.35, 0.38]) fondo();
    taglio() pcb_finta();
    taglio() if (con_powerbank) powerbank_finto();
    for (t = tasti) taglio() color([0.85, 0.55, 0.15]) translate([t[0], t[1], 0]) cappuccio(t[2], sporgenza_di(t), guida_di(t));
} else if (parte == "coperchio") {
    coperchio();                                   // si stampa cosi' com'e' (pareti sul piatto)
} else if (parte == "fondo") {
    translate([0, 0, -quota_base]) fondo();        // pavimento sul piatto
} else if (parte == "sportellino") {
    translate([0, 0, -quota_base]) sportellino();  // piastra sul piatto, ganci verso l'alto
} else if (parte == "tasti") {
    tasti_per_stampa("tutti");
} else if (parte == "tasti_cifre") {
    tasti_per_stampa("cifre");
} else if (parte == "tasti_comandi") {
    tasti_per_stampa("comandi");

} else if (parte == "prova") {
    prova();
}
