// =====================================================================
//  Z80 Pocket Trainer rev. B - programmatore della EEPROM (XIAO ESP32C3)
// =====================================================================
//  Cosa fa:
//    1. crea la rete Wi-Fi "Z80-Trainer" (password di fabbrica "z80trainer",
//       si cambia dalla pagina) oppure si collega alla rete di casa, se scrivi
//       nome e password qui sotto; se quella di casa cade, crea la sua (file rete.h);
//    2. mostra una pagina su http://192.168.4.1 (o http://z80.local) dove
//       scegli il file .bin, oppure lo ricevi dal pulsante "Invia alla scheda"
//       dell'emulatore;
//    3. prende il bus dello Z80 (/BUSREQ -> aspetta /BUSACK), scrive la
//       AT28C256 a pagine da 64 byte, la rilegge per verificarla,
//       rilascia il bus e fa ripartire lo Z80;
//    4. fa da ponte tra la scheda e l'emulatore (file ponte.h): tasti nei due
//       sensi, passo-passo insieme, confronto di registri e RAM.
//
//  Collegamenti (vedi programmatore/schema_programmatore.pdf):
//    D8  = SCK    D10 = MOSI   D1 = MISO   (tramite 74HCT125 e partitore)
//    D3  = /CS di U2 (indirizzi A0-A15)
//    D4  = /CS di U3 (dati D0-D7 e segnali di controllo)
//    D2  = meta' della tensione della batteria (partitore R6/R7)
//    D5  = tramite Q1 "preme" il tasto KEY dell'IP5306 (tiene accesa o spegne la scheda)
//
//  Batteria e Wi-Fi:
//    - il Wi-Fi resta acceso 10 minuti dall'accensione o dall'ultimo uso della
//      pagina, poi si spegne per far durare di piu' la batteria; per riaccenderlo
//      basta spegnere e riaccendere il trainer con l'interruttore;
//    - ogni 20 s un tocco breve su KEY tiene acceso l'IP5306 anche quando la
//      scheda consuma poco (da solo si spegnerebbe sotto i 45 mA);
//    - la pagina mostra la carica della batteria e ha il pulsante "Spegni": KEY premuto
//      per 2,5 s spegne l'uscita dell'IP5306 (due tocchi brevi, invece, sono la torcia).
//
//  Si carica con l'IDE Arduino: scheda "XIAO_ESP32C3" (pacchetto esp32 di
//  Espressif), cavo USB-C nella fessura sul lato sinistro del case.
// =====================================================================

#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <SPI.h>

// ---- Wi-Fi: lascia vuoto RETE_CASA per usare solo la rete del trainer ----
const char *RETE_CASA = "";
const char *PASSWORD_CASA = "";
const char *RETE_TRAINER = "Z80-Trainer";
const char *PASSWORD_TRAINER = "z80trainer";   // di fabbrica: conviene cambiarla dalla pagina

// ---- piedini del XIAO ESP32C3 (numeri GPIO) ----
const int P_SCK = 8;    // D8
const int P_MISO = 3;   // D1  (D9 non si usa: e' il tasto BOOT)
const int P_MOSI = 10;  // D10
const int P_CS_IND = 5; // D3 -> U2
const int P_CS_CTL = 6; // D4 -> U3
const int P_BAT = 4;    // D2: batteria / 2 (ingresso analogico)
const int P_KEY = 7;    // D5: gate di Q1 (alto = tasto KEY premuto)

// ---- MCP23S17 (BANK = 0) ----
const uint8_t IODIRA = 0x00, IODIRB = 0x01, IOCON = 0x0A, GPPUA = 0x0C, GPPUB = 0x0D, GPIOA = 0x12, GPIOB = 0x13, OLATA = 0x14, OLATB = 0x15;
const uint8_t DEFVALA = 0x06;   // registro che qui non serve ad altro: ci tengo un segno per capire se i 5 V sono andati via
// bit della porta B di U3
const uint8_t B_MREQ = 0, B_RD = 1, B_WR = 2, B_BUSREQ = 3, B_BUSACK = 4, B_RESET = 5, B_WE = 6, B_IORQ = 7;

const uint32_t DIM_EEPROM = 32768;
const uint16_t PAGINA = 64;

// 4 MHz: tra R10, U4, la risposta dell'MCP23S17 (45 ns al massimo) e il partitore il dato puo' tornare dopo circa 90 ns;
// a 8 MHz lo XIAO lo legge gia' dopo 62 ns, a 4 MHz dopo 125.
SPISettings spiMcp(4000000, MSBFIRST, SPI_MODE0);
WebServer server(80);

uint8_t buf[DIM_EEPROM];      // immagine da scrivere
uint32_t lunghezza = 0;       // byte ricevuti
uint8_t olatB = 0xFF, iodirB = 0xFF;
String ultimoEsito = "nessuna scrittura";

// ----------------------------- MCP23S17 ------------------------------
// Sul bus SPI c'e' solo la schedina: la transazione SPI si apre una volta in setup() e resta aperta.
// Cosi' le funzioni qui sotto non usano i semafori della libreria e si possono chiamare anche
// dentro una sezione critica (interrupt spenti), che serve per la scrittura a pagine.
void mcpScrivi(int cs, uint8_t reg, uint8_t val) {
  digitalWrite(cs, LOW);
  SPI.transfer(0x40); SPI.transfer(reg); SPI.transfer(val);
  digitalWrite(cs, HIGH);
}
void mcpScrivi2(int cs, uint8_t reg, uint8_t a, uint8_t b) {   // due registri consecutivi
  digitalWrite(cs, LOW);
  SPI.transfer(0x40); SPI.transfer(reg); SPI.transfer(a); SPI.transfer(b);
  digitalWrite(cs, HIGH);
}
uint8_t mcpLeggi(int cs, uint8_t reg) {
  digitalWrite(cs, LOW);
  SPI.transfer(0x41); SPI.transfer(reg);
  uint8_t v = SPI.transfer(0);
  digitalWrite(cs, HIGH);
  return v;
}

// segnali di controllo (porta B di U3)
void ctlUscita(uint8_t bit, bool livello) {          // il bit diventa un'uscita al livello scelto
  if (livello) olatB |= (1 << bit); else olatB &= ~(1 << bit);
  mcpScrivi(P_CS_CTL, OLATB, olatB);                  // prima il livello, poi l'uscita: niente impulsi spuri
  iodirB &= ~(1 << bit);
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
}
void ctlLibera(uint8_t bit) {                         // il bit torna ingresso (alta impedenza)
  iodirB |= (1 << bit);
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
}
void ctl(uint8_t bit, bool livello) {                 // cambia il livello di un'uscita gia' attiva
  if (livello) olatB |= (1 << bit); else olatB &= ~(1 << bit);
  mcpScrivi(P_CS_CTL, OLATB, olatB);
}
bool busPreso() { return !(mcpLeggi(P_CS_CTL, GPIOB) & (1 << B_BUSACK)); }

void tuttoIngresso() {
  mcpScrivi2(P_CS_IND, IODIRA, 0xFF, 0xFF);
  mcpScrivi(P_CS_CTL, IODIRA, 0xFF);
  iodirB = 0xFF; olatB = 0xFF;
  mcpScrivi(P_CS_CTL, OLATB, olatB);
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
}

// ----------------------------- BUS DELLO Z80 -------------------------
const uint8_t CONTROLLI = (1 << B_MREQ) | (1 << B_RD) | (1 << B_WR) | (1 << B_IORQ) | (1 << B_WE);

const char *SENZA_BUS = "lo Z80 non lascia il bus (/BUSACK non arriva): la schedina e' innestata bene? RESET e' premuto?";
const char *SPENTO = "la scheda non risponde: il trainer e' acceso? (l'ESP32 puo' essere acceso solo dal suo cavo USB)";
const char *motivoBus = SENZA_BUS;    // perche' l'ultimo prendiBus() non e' riuscito

// Senza i 5 V l'MCP23S17 non risponde e ogni lettura da' 0: /BUSACK sembrerebbe basso, cioe' bus preso.
// Per questo prendiBus() rilegge un registro appena scritto e si fida di /BUSACK solo se torna il valore giusto.
bool prendiBus(uint32_t attesaMs = 200) {
  // Resistenze interne verso i 5 V su D0-D7 e /BUSACK: gli MCP23S17 leggono "1" con certezza solo sopra 4 V, mentre EEPROM e RAM
  // ne garantiscono 2,4. Le riscrivo ogni volta: se i 5 V sono mancati, l'MCP23S17 le ha dimenticate.
  mcpScrivi2(P_CS_CTL, GPPUA, 0xFF, 1 << B_BUSACK);
  if (mcpLeggi(P_CS_CTL, GPPUB) != 1 << B_BUSACK) { motivoBus = SPENTO; return false; }
  motivoBus = SENZA_BUS;
  ctlUscita(B_BUSREQ, LOW);
  uint32_t t0 = millis();
  while (!busPreso()) {                               // lo Z80 risponde entro pochi microsecondi
    if (millis() - t0 > attesaMs) { ctlLibera(B_BUSREQ); return false; }
  }
  // lo Z80 ha lasciato il bus: prima i controlli a riposo (alti), poi gli indirizzi; i dati restano ingressi
  olatB |= CONTROLLI;
  mcpScrivi(P_CS_CTL, OLATB, olatB);
  iodirB &= ~CONTROLLI;
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
  mcpScrivi2(P_CS_IND, OLATA, 0, 0);
  mcpScrivi2(P_CS_IND, IODIRA, 0x00, 0x00);
  return true;
}

void rilasciaBus(bool riavvia) {
  if (riavvia) ctlUscita(B_RESET, LOW);               // RESET prima di ridare il bus: lo Z80 non esegue nulla a meta'
  ctl(B_MREQ, HIGH); ctl(B_RD, HIGH); ctl(B_WE, HIGH);
  mcpScrivi(P_CS_CTL, IODIRA, 0xFF);                  // dati
  mcpScrivi2(P_CS_IND, IODIRA, 0xFF, 0xFF);           // indirizzi
  iodirB |= CONTROLLI;                                // RN1 tiene alti /MREQ /RD /WR /IORQ, R18 tiene alto /WE
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
  ctlLibera(B_BUSREQ);
  if (riavvia) {                                      // come premere RESET per 50 ms
    delay(50);
    ctlLibera(B_RESET);
  }
}

// Da chiamare all'avvio, prima di toccare U3. Se l'ESP32 si e' riavviato mentre teneva il bus (guasto, watchdog), gli
// MCP23S17 sono rimasti accesi e lo Z80 e' ancora fermo a meta' di un programma, magari con la EEPROM scritta in parte:
// il bus si rende con un RESET. true se e' successo.
bool busRimastoPreso() {
  uint8_t dir = mcpLeggi(P_CS_CTL, IODIRB), val = mcpLeggi(P_CS_CTL, OLATB);
  mcpScrivi(P_CS_CTL, GPPUB, 1 << B_BUSACK);
  if (mcpLeggi(P_CS_CTL, GPPUB) != 1 << B_BUSACK) return false;       // senza 5 V si legge sempre 0: non vuol dire niente
  if ((dir | val) & (1 << B_BUSREQ)) return false;                    // /BUSREQ non era un'uscita bassa
  iodirB = dir; olatB = val;
  rilasciaBus(true);
  return true;
}

void indirizzo(uint16_t a) { mcpScrivi2(P_CS_IND, OLATA, a & 0xFF, a >> 8); }   // A15 = 0: EEPROM, A15 = 1: RAM

void datiUscita(bool uscita) { mcpScrivi(P_CS_CTL, IODIRA, uscita ? 0x00 : 0xFF); }

// lettura di un byte (dati gia' come ingressi): /MREQ basso = /CE, /RD basso = /OE
uint8_t leggiByte(uint16_t a) {
  indirizzo(a);
  ctl(B_MREQ, LOW); ctl(B_RD, LOW);
  uint8_t v = mcpLeggi(P_CS_CTL, GPIOA);              // la EEPROM risponde in 150 ns, l'SPI ci mette microsecondi
  ctl(B_RD, HIGH); ctl(B_MREQ, HIGH);
  return v;
}

// lettura veloce di un blocco: /CE e /OE restano bassi, cambia solo l'indirizzo
void leggiBlocco(uint32_t da, uint32_t a, uint8_t *dest) {
  ctl(B_MREQ, LOW); ctl(B_RD, LOW);
  for (uint32_t i = da; i < a; i++) {
    indirizzo(i);
    dest[i - da] = mcpLeggi(P_CS_CTL, GPIOA);
  }
  ctl(B_RD, HIGH); ctl(B_MREQ, HIGH);
}

// un ciclo di scrittura (dati in uscita, /MREQ gia' basso): l'indirizzo si aggancia sul fronte
// di discesa di /WE, il dato sul fronte di salita. /RD resta alto (uscite della EEPROM spente).
void scriviByte(uint16_t a, uint8_t v) {
  indirizzo(a);
  mcpScrivi(P_CS_CTL, OLATA, v);
  ctl(B_WE, LOW);                                     // impulso di qualche microsecondo (minimo 100 ns)
  ctl(B_WE, HIGH);
}

// Scrive una serie di byte della stessa pagina da 64 byte. Tra un byte e il successivo devono passare
// meno di 150 us (tBLC della AT28C256), altrimenti la EEPROM chiude la pagina a meta': per questo gli
// interrupt (anche quelli del Wi-Fi) sono spenti mentre carico la pagina (circa 2-3 ms).
portMUX_TYPE muxPagina = portMUX_INITIALIZER_UNLOCKED;
uint32_t usPerByte = 0;                               // tempo tra un byte e il successivo, misurato: finisce nel messaggio finale
void caricaPagina(const uint16_t *ind, const uint8_t *val, int n) {
  datiUscita(true);
  ctl(B_MREQ, LOW);
  portENTER_CRITICAL(&muxPagina);
  uint32_t t0 = micros();
  for (int i = 0; i < n; i++)                         // senza ind: val punta dentro buf, l'indirizzo e' la posizione
    scriviByte(ind ? ind[i] : (uint16_t)(val - buf + i), val[i]);
  uint32_t us = (micros() - t0) / n;
  portEXIT_CRITICAL(&muxPagina);
  if (us > usPerByte) usPerByte = us;
  ctl(B_MREQ, HIGH);
  datiUscita(false);
}

// aspetta la fine della scrittura interna (data polling: D7 torna uguale al dato scritto), al massimo 20 ms
bool aspettaFine(uint16_t a, uint8_t v) {
  uint32_t t0 = millis();
  do {
    // il bit 7 puo' tornare giusto un attimo prima degli altri: conferma leggendo il byte intero
    if ((leggiByte(a) & 0x80) == (v & 0x80) && leggiByte(a) == v) return true;
    delayMicroseconds(200);
  } while (millis() - t0 < 20);
  return false;
}

// toglie la protezione software (SDP), se qualcuno l'aveva attivata: si usa solo se una scrittura non riesce
void togliProtezione() {
  const uint16_t ind[6] = {0x5555, 0x2AAA, 0x5555, 0x5555, 0x2AAA, 0x5555};
  const uint8_t val[6] = {0xAA, 0x55, 0x80, 0xAA, 0x55, 0x20};
  caricaPagina(ind, val, 6);
  delay(10);                                          // tWC: 10 ms
}

// scrive e ricontrolla una pagina; true se ora la EEPROM contiene esattamente buf[p..fine)
bool scriviPagina(uint32_t p, uint32_t fine) {
  caricaPagina(nullptr, buf + p, fine - p);
  if (!aspettaFine(fine - 1, buf[fine - 1])) return false;
  uint8_t letto[PAGINA];
  leggiBlocco(p, fine, letto);
  return memcmp(letto, buf + p, fine - p) == 0;
}

// ----------------------------- PROGRAMMAZIONE ------------------------
String programma() {
  if (lunghezza == 0) return "nessun file ricevuto";
  uint32_t t0 = millis();
  if (!prendiBus()) return motivoBus;
  usPerByte = 0;
  uint32_t scritte = 0, riprovate = 0;
  bool protezioneTolta = false;
  uint8_t letto[PAGINA];
  auto interrotta = [](uint32_t p) -> String {        // qualcuno ha premuto RESET durante la scrittura
    rilasciaBus(true);
    return "scrittura interrotta a " + String(p, HEX) + "h: lo Z80 ha ripreso il bus (RESET premuto?). Riprova.";
  };
  for (uint32_t p = 0; p < lunghezza; p += PAGINA) {
    uint32_t fine = min(p + PAGINA, lunghezza);
    if (!busPreso()) return interrotta(p);
    // scrivo solo le pagine che cambiano: piu' veloce e consuma meno la EEPROM
    leggiBlocco(p, fine, letto);
    if (memcmp(letto, buf + p, fine - p) == 0) continue;
    bool ok = false;
    for (int prova = 0; prova < 3 && !ok; prova++) {
      if (prova > 0) {
        riprovate++;
        if (!protezioneTolta) { togliProtezione(); protezioneTolta = true; }
      }
      ok = scriviPagina(p, fine);
      if (!ok && !busPreso()) return interrotta(p);   // RESET a meta' pagina: inutile insistere, la EEPROM non c'entra
    }
    if (!ok) {
      rilasciaBus(true);
      return "la EEPROM non accetta la scrittura a " + String(p, HEX) +
             "h: il ponticello WP (filo) e' saldato? La EEPROM e' una AT28C256 ben inserita?";
    }
    scritte++;
    vTaskDelay(1);                                    // lascia respirare Wi-Fi e watchdog tra una pagina e l'altra
  }
  // verifica finale di tutto il file
  for (uint32_t p = 0; p < lunghezza; p += PAGINA) {
    uint32_t fine = min(p + PAGINA, lunghezza);
    leggiBlocco(p, fine, letto);
    if (!busPreso()) return interrotta(p);
    for (uint32_t a = p; a < fine; a++) {
      if (letto[a - p] != buf[a]) {
        rilasciaBus(true);
        char m[96];
        snprintf(m, sizeof m, "verifica fallita a %04Xh: letto %02Xh, atteso %02Xh", (unsigned)a, letto[a - p], buf[a]);
        return m;
      }
    }
  }
  rilasciaBus(true);
  char m[200], tempo[60] = "";
  if (scritte) snprintf(tempo, sizeof tempo, " (un byte ogni %u us, limite 150)", (unsigned)usPerByte);
  snprintf(m, sizeof m, "ok: %u byte verificati, %u pagine riscritte%s in %.1f s%s, Z80 ripartito",
           (unsigned)lunghezza, (unsigned)scritte, riprovate ? " (con qualche nuovo tentativo)" : "",
           (millis() - t0) / 1000.0, tempo);
  return m;
}

#include "rete.h"    // Wi-Fi, password e protezioni
#include "ponte.h"   // collegamento con l'emulatore

// ----------------------------- PAGINA WEB ----------------------------
const char PAGINA_HTML[] PROGMEM = R"HTML(<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Z80 Pocket Trainer - programmatore</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:2em auto;padding:0 1em;background:#16181d;color:#e8e8e8}
h1{font-size:1.3em}button,input{font-size:1em;margin:.3em 0}button{padding:.5em 1em;border-radius:6px;border:0;background:#e0a030;color:#000;cursor:pointer}
#esito{white-space:pre-wrap;background:#222;padding:.8em;border-radius:6px;min-height:2em}</style></head><body>
<h1>Z80 Pocket Trainer &middot; programmatore EEPROM</h1>
<p>1. Scegli il file <b>.bin</b> (massimo 32768 byte) oppure usa &laquo;Invia alla scheda&raquo; nell'emulatore.</p>
<input type="file" id="file" accept=".bin"><br>
<p>2. Scrivi: lo Z80 si ferma, la EEPROM viene scritta e verificata, poi lo Z80 riparte.</p>
<button id="scrivi" disabled>Scrivi nella EEPROM</button>
<button id="leggi">Scarica il contenuto attuale</button>
<p id="info">Nessun file.</p><div id="esito"></div>
<p id="batt">Batteria: ...</p><button id="spegni">Spegni il trainer</button>
<div id="pw"><p id="pwStato"></p>
<input type="password" id="pwNuova" minlength="8" maxlength="63" autocomplete="new-password" placeholder="Nuova password del Wi-Fi" aria-label="Nuova password del Wi-Fi">
<button id="pwSalva">Cambia password</button></div>
<script>
let dati=null,nome='';
const $=i=>document.getElementById(i);
// ogni richiesta che cambia qualcosa porta X-Trainer: un altro sito non puo' aggiungerla, e la schedina lo rifiuta
const manda=(via,corpo)=>fetch(via,{method:'POST',headers:{'X-Trainer':'1'},body:corpo});
function pronto(d,n){dati=new Uint8Array(d);nome=n;$('info').textContent=n+': '+dati.length+' byte pronti';$('scrivi').disabled=!(dati.length>0&&dati.length<=32768);}
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;f.arrayBuffer().then(b=>pronto(b,f.name));};
$('scrivi').onclick=async()=>{$('scrivi').disabled=true;$('esito').textContent='Scrittura in corso...';
 const fd=new FormData();fd.append('bin',new Blob([dati]),nome||'monitor.bin');
 try{const r=await manda('/scrivi',fd);$('esito').textContent=await r.text();}catch(e){$('esito').textContent='Errore: '+e;}
 $('scrivi').disabled=false;
 if(window.opener)window.opener.postMessage({tipo:'esito',testo:$('esito').textContent},'*');};
$('leggi').onclick=async()=>{$('esito').textContent='Lettura in corso...';
 try{const r=await fetch('/leggi',{headers:{'X-Trainer':'1'}});if(!r.ok){$('esito').textContent=await r.text();return;}
 const u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download='eeprom.bin';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);$('esito').textContent='Scaricato eeprom.bin (32768 byte).';}catch(e){$('esito').textContent='Errore: '+e;}};
// dall'emulatore: ricevo il .bin con postMessage. Si scrive solo se premi tu «Scrivi nella EEPROM»
window.addEventListener('message',e=>{const m=e.data||{};if(!window.opener||e.source!==window.opener||m.tipo!=='bin')return;
 pronto(m.dati,String(m.nome||'emulatore.bin'));$('info').textContent+=' (mandati da '+e.origin+')';});
if(window.opener)window.opener.postMessage({tipo:'pronto'},'*');
if(!location.search.includes('collega'))fetch('/stato').then(r=>r.json()).then(s=>{$('esito').textContent='Ultima operazione: '+s.esito;
 $('pwStato').textContent=s.password?'La rete Z80-Trainer usa la password scelta da te.':'La rete Z80-Trainer usa ancora la password di fabbrica, che chiunque trova nella guida: scegline una tua.';});
$('pwSalva').onclick=async()=>{const p=$('pwNuova').value;if(!/^[ -~]{8,63}$/.test(p)){$('esito').textContent='La password deve avere da 8 a 63 caratteri, senza accenti.';return;}
 try{const r=await manda('/password',new URLSearchParams({p}));$('esito').textContent=await r.text();if(r.ok)$('pwNuova').value='';}catch(e){$('esito').textContent='Errore: '+e;}};
function batt(){fetch('/batteria').then(r=>r.json()).then(b=>{$('batt').textContent=b.mv<2500?'Batteria: non collegata (alimentato da USB)':'Batteria: '+(b.mv/1000).toFixed(2)+' V, circa '+b.pc+'%';});}
batt();setInterval(batt,15000);
// collegamento con l'emulatore: questa finestra passa i messaggi tra l'emulatore (postMessage) e la scheda (WebSocket)
if(location.search.includes('collega')&&window.opener){
 const em=window.opener;for(const e of document.querySelectorAll('body > p, body > input, body > button, #pw'))e.hidden=true;
 $('batt').hidden=false;document.querySelector('h1').textContent='Scheda collegata all\u2019emulatore';
 const dillo=x=>{$('esito').textContent=x;};dillo('Mi collego alla scheda...');
 const ws=new WebSocket('ws://'+location.hostname+':81/');
 // chi ha aperto questa finestra comanda la scheda: l'emulatore pubblico e il tuo computer si', gli altri siti solo se lo permetti
 const FIDATI=/^(https:\/\/dogengineer\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
 let chi=null,attesa=[];const passa=t=>{if(ws.readyState===1)ws.send(t);};
 const permetti=o=>{chi=o;dillo('Collegata. Lascia aperta questa finestra e torna all\u2019emulatore.');attesa.forEach(passa);attesa=[];};
 ws.onopen=()=>{em.postMessage({tipo:'ponte-pronto'},'*');};
 ws.onmessage=e=>{if(chi)em.postMessage({tipo:'ponte',t:e.data},chi==='null'?'*':chi);};
 ws.onclose=()=>{em.postMessage({tipo:'ponte-chiuso'},'*');dillo('Collegamento finito.');};
 window.addEventListener('message',e=>{if(e.source!==em||!e.data||e.data.tipo!=='ponte'||typeof e.data.t!=='string')return;
  if(chi===e.origin){passa(e.data.t);return;}
  if(chi||attesa.length>50)return;
  attesa.push(e.data.t);
  if(FIDATI.test(e.origin)){permetti(e.origin);return;}
  if(attesa.length>1)return;
  dillo('Il sito \u00ab'+(e.origin==='null'?'file sul computer':e.origin)+'\u00bb vuole comandare la scheda. Se non lo hai aperto tu, chiudi questa finestra.');
  const b=document.createElement('button');b.textContent='Permetti';b.onclick=()=>{b.remove();permetti(e.origin);};document.body.append(b);});
}
$('spegni').onclick=()=>{if(confirm('Spegnere il trainer? Per riaccenderlo spegni e riaccendi l\'interruttore.'))manda('/spegni').then(r=>{$('esito').textContent=r.ok?'Si spegne in circa 3 secondi. Per riaccenderlo spegni e riaccendi l\'interruttore.':'Non spento: c\'è una scrittura in corso.';});};
</script></body></html>)HTML";

uint32_t ultimoUso = 0;       // quando qualcuno ha usato la pagina
uint32_t ricevuti = 0;
bool troppoGrande = false, occupato = false;

// risponde solo a chi ha scritto l'indirizzo della schedina; «cambia» = la richiesta deve partire dalla sua pagina
bool permessa(bool cambia) {
  return hostAmmesso(server.hostHeader().c_str()) && (!cambia || server.header("X-Trainer") == "1");
}
bool rifiutata(bool cambia = false) {
  if (permessa(cambia)) { ultimoUso = millis(); return false; }
  server.send(403, "text/plain; charset=utf-8", "Richiesta rifiutata: apri http://z80.local o l'indirizzo della schedina, e usa i pulsanti della sua pagina.");
  return true;
}

void ricevi() {   // upload a pezzi del file .bin
  if (!permessa(true)) return;                      // il buffer non si tocca
  HTTPUpload &u = server.upload();
  if (u.status == UPLOAD_FILE_START) { ricevuti = 0; lunghezza = 0; troppoGrande = false; }
  else if (u.status == UPLOAD_FILE_WRITE) {
    size_t n = u.currentSize;
    if (ricevuti + n > DIM_EEPROM) { troppoGrande = true; n = DIM_EEPROM - ricevuti; }
    memcpy(buf + ricevuti, u.buf, n);
    ricevuti += n;
  } else if (u.status == UPLOAD_FILE_END) lunghezza = troppoGrande ? 0 : ricevuti;
  else if (u.status == UPLOAD_FILE_ABORTED) lunghezza = 0;   // file arrivato a meta': non si scrive
}

// ----------------------------- BATTERIA E ACCENSIONE ----------------
const uint32_t WIFI_ACCESO_MS = 10UL * 60 * 1000;   // poi il Wi-Fi si spegne
uint32_t ultimoTocco = 0;
bool wifiAcceso = true;

void tocca(uint16_t ms) { digitalWrite(P_KEY, HIGH); delay(ms); digitalWrite(P_KEY, LOW); }
// Un tocco breve se dall'ultimo sono passati almeno «dopo» ms: l'IP5306 si spegne da solo dopo 32 s di consumo basso.
// millis() si legge qui: un'ora presa prima potrebbe essere piu' vecchia di ultimoTocco, e la differenza senza segno enorme.
void tieniSveglio(uint32_t dopo) { if (millis() - ultimoTocco > dopo) { tocca(100); ultimoTocco = millis(); } }

// Spegne il trainer. L'IP5306 toglie i 5 V con una pressione di KEY piu' lunga di 2 s; alcuni chip compatibili
// vogliono invece due tocchi brevi. Per sapere se i 5 V sono andati via scrivo un segno in un registro di U3:
// se la corrente manca lo perde. Con la batteria si spegne anche l'ESP32, che non arriva in fondo; se resta
// acceso dal suo cavo USB va a dormire, cosi' il tocco ogni 20 s non riaccende il trainer.
const uint8_t SEGNO = 0x5A;
bool spenta() {
  digitalWrite(P_CS_CTL, LOW); digitalWrite(P_CS_IND, LOW);   // niente 3,3 V verso la scheda: i condensatori si svuotano
  delay(1500);
  digitalWrite(P_CS_CTL, HIGH); digitalWrite(P_CS_IND, HIGH);
  return mcpLeggi(P_CS_CTL, DEFVALA) != SEGNO;
}
bool spegni() {
  mcpScrivi(P_CS_CTL, DEFVALA, SEGNO);
  tocca(2500);
  bool ok = spenta();
  if (!ok) { tocca(100); delay(300); tocca(100); ok = spenta(); }
  return ok;
}
uint32_t batteriaMv() {                               // R6/R7 dimezzano la tensione
  uint32_t s = 0;
  for (int i = 0; i < 8; i++) s += analogReadMilliVolts(P_BAT);
  return s / 8 * 2;
}
int batteriaPercento(uint32_t mv) {                   // cella al litio: 3,3 V vuota, 4,15 V piena
  long p = ((long)mv - 3300) * 100 / (4150 - 3300);
  return p < 0 ? 0 : p > 100 ? 100 : (int)p;
}

void setup() {
  Serial.begin(115200);
  pinMode(P_KEY, OUTPUT); digitalWrite(P_KEY, LOW);   // Q1 spento: nessun tasto premuto
  analogSetPinAttenuation(P_BAT, ADC_11db);
  pinMode(P_CS_IND, OUTPUT); digitalWrite(P_CS_IND, HIGH);
  pinMode(P_CS_CTL, OUTPUT); digitalWrite(P_CS_CTL, HIGH);
  SPI.begin(P_SCK, P_MISO, P_MOSI, -1);
  SPI.beginTransaction(spiMcp);                       // resta aperta: sul bus c'e' solo la schedina
  mcpScrivi(P_CS_IND, IOCON, 0x00);
  mcpScrivi(P_CS_CTL, IOCON, 0x00);
  if (busRimastoPreso()) ultimoEsito = "la schedina si e' riavviata mentre usava la scheda: se stavi scrivendo la EEPROM, scrivila di nuovo";
  tuttoIngresso();                                    // all'avvio non tocco il bus

  reteInizio();
  Serial.printf("Programmatore pronto su http://%s (o http://z80.local)\n",
                (rete == IN_CASA ? WiFi.localIP() : WiFi.softAPIP()).toString().c_str());

  static const char *INTESTAZIONI[] = {"X-Trainer"};
  server.collectHeaders(INTESTAZIONI, 1);
  server.on("/", HTTP_GET, [] { if (rifiutata()) return; server.send_P(200, "text/html", PAGINA_HTML); });
  server.on("/batteria", HTTP_GET, [] { if (rifiutata()) return;
    uint32_t mv = batteriaMv();
    server.send(200, "application/json", "{\"mv\":" + String(mv) + ",\"pc\":" + String(batteriaPercento(mv)) + "}");
  });
  server.on("/spegni", HTTP_POST, [] { if (rifiutata(true)) return;
    if (occupato) { server.send(500, "text/plain", "c'e' una scrittura in corso"); return; }
    server.send(200, "text/plain", "spengo");
    delay(200);
    if (spegni()) esp_deep_sleep_start();             // acceso solo dal cavo USB: dorme fino al suo tasto RESET
    ultimoTocco = millis();
  });
  server.on("/stato", HTTP_GET, [] { if (rifiutata()) return;
    server.send(200, "application/json", "{\"esito\":\"" + ultimoEsito + "\",\"byte\":" + String(lunghezza) + ",\"password\":" + (passwordCambiata ? "true" : "false") + "}");
  });
  server.on("/password", HTTP_POST, [] { if (rifiutata(true)) return;
    bool ok = salvaPassword(server.arg("p").c_str());
    server.send(ok ? 200 : 400, "text/plain; charset=utf-8", ok ? "Password salvata: vale dalla prossima accensione." : "Password non valida: da 8 a 63 caratteri, senza accenti.");
  });
  server.on("/scrivi", HTTP_POST, [] { if (rifiutata(true)) return;
    if (troppoGrande) ultimoEsito = "file troppo grande: la EEPROM contiene al massimo 32768 byte";
    else if (occupato) ultimoEsito = "c'e' gia' una scrittura in corso";
    else { occupato = true; tieniSveglio(5000);         // una scrittura completa dura 11 s senza altri tocchi (mai due tocchi vicini: sono un comando)
      ultimoEsito = programma(); occupato = false; codaVuota(); }   // lo Z80 e' ripartito: i comandi vecchi non valgono piu'
    server.send(ultimoEsito.startsWith("ok") ? 200 : 500, "text/plain", ultimoEsito);
  }, ricevi);
  server.on("/leggi", HTTP_GET, [] { if (rifiutata(true)) return;   // ferma lo Z80 per un attimo
    if (occupato) { server.send(500, "text/plain", "c'e' una scrittura in corso"); return; }
    if (!prendiBus()) { server.send(500, "text/plain", motivoBus); return; }
    datiUscita(false);
    for (uint32_t p = 0; p < DIM_EEPROM; p += PAGINA) leggiBlocco(p, p + PAGINA, buf + p);
    rilasciaBus(false);                               // lettura: lo Z80 riprende da dove era, senza RESET
    lunghezza = 0;                                    // il buffer ora contiene la lettura
    server.sendHeader("Content-Disposition", "attachment; filename=eeprom.bin");
    server.send_P(200, "application/octet-stream", (const char *)buf, DIM_EEPROM);
  });
  server.begin();
  ponteInizio();
}

void loop() {
  uint32_t ora = millis();
  ascoltaSeriale();
  if (wifiAcceso) {
    server.handleClient();
    bool emulatore = ponteGiro();
    if (emulatore) ultimoUso = ora;                   // emulatore collegato: il Wi-Fi resta acceso
    if (rete == NEL_TRAINER && WiFi.softAPgetStationNum() > 0) ultimoUso = ora;   // un telefono e' collegato
    if (reteGiro(emulatore || occupato)) ultimoUso = millis();   // rete cambiata: 10 minuti per ritrovare la scheda
    // millis() va riletto qui: handleClient() puo' aver messo in ultimoUso un tempo piu' recente di «ora»,
    // e la differenza senza segno diventerebbe enorme, spegnendo subito il Wi-Fi
    if (millis() - ultimoUso > WIFI_ACCESO_MS && !occupato) {   // nessuno usa la pagina: Wi-Fi spento
      server.stop(); wsServer.stop(); MDNS.end();
      WiFi.softAPdisconnect(true); WiFi.disconnect(true); WiFi.mode(WIFI_OFF);
      wifiAcceso = false;
      Serial.println("Wi-Fi spento per risparmiare la batteria (spegni e riaccendi per riaverlo)");
    }
  } else delay(50);
  tieniSveglio(20000);
}
