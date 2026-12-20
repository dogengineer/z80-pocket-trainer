// =====================================================================
//  Z80 Pocket Trainer rev. B - programmatore della EEPROM (XIAO ESP32C3)
// =====================================================================
//  Cosa fa:
//    1. crea la rete Wi-Fi "Z80-Trainer" (password "z80trainer") oppure si
//       collega alla rete di casa, se scrivi nome e password qui sotto;
//    2. mostra una pagina su http://192.168.4.1 (o http://z80.local) dove
//       scegli il file .bin, oppure lo ricevi dal pulsante "Invia alla scheda"
//       dell'emulatore;
//    3. prende il bus dello Z80 (/BUSREQ -> aspetta /BUSACK), scrive la
//       AT28C256 a pagine da 64 byte, la rilegge per verificarla,
//       rilascia il bus e fa ripartire lo Z80.
//
//  Collegamenti (vedi programmatore/schema_programmatore.pdf):
//    D8  = SCK    D10 = MOSI   D1 = MISO   (tramite 74HCT125 e partitore)
//    D3  = /CS di U2 (indirizzi A0-A15)
//    D2  = /CS di U3 (dati D0-D7 e segnali di controllo)
//
//  Si carica con l'IDE Arduino: scheda "XIAO_ESP32C3" (pacchetto esp32 di
//  Espressif), cavo USB-C nella fessura sul lato sinistro del case.
// =====================================================================

#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <SPI.h>

// ---- Wi-Fi: lascia vuoto RETE_CASA per usare solo la rete del trainer ----
const char *RETE_CASA = "";
const char *PASSWORD_CASA = "";
const char *RETE_TRAINER = "Z80-Trainer";
const char *PASSWORD_TRAINER = "z80trainer";   // almeno 8 caratteri

// ---- piedini del XIAO ESP32C3 (numeri GPIO) ----
const int P_SCK = 8;    // D8
const int P_MISO = 3;   // D1  (D9 non si usa: e' il tasto BOOT)
const int P_MOSI = 10;  // D10
const int P_CS_IND = 5; // D3 -> U2
const int P_CS_CTL = 4; // D2 -> U3

// ---- MCP23S17 (BANK = 0) ----
const uint8_t IODIRA = 0x00, IODIRB = 0x01, IOCON = 0x0A, GPIOA = 0x12, GPIOB = 0x13, OLATA = 0x14, OLATB = 0x15;
// bit della porta B di U3
const uint8_t B_MREQ = 0, B_RD = 1, B_WR = 2, B_BUSREQ = 3, B_BUSACK = 4, B_RESET = 5, B_WE = 6, B_IORQ = 7;

const uint32_t DIM_EEPROM = 32768;
const uint16_t PAGINA = 64;

SPISettings spiMcp(8000000, MSBFIRST, SPI_MODE0);
WebServer server(80);

uint8_t buf[DIM_EEPROM];      // immagine da scrivere
uint32_t lunghezza = 0;       // byte ricevuti
uint8_t olatB = 0xFF, iodirB = 0xFF;
String ultimoEsito = "nessuna scrittura";

// ----------------------------- MCP23S17 ------------------------------
void mcpScrivi(int cs, uint8_t reg, uint8_t val) {
  SPI.beginTransaction(spiMcp);
  digitalWrite(cs, LOW);
  SPI.transfer(0x40); SPI.transfer(reg); SPI.transfer(val);
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
}
void mcpScrivi2(int cs, uint8_t reg, uint8_t a, uint8_t b) {   // due registri consecutivi
  SPI.beginTransaction(spiMcp);
  digitalWrite(cs, LOW);
  SPI.transfer(0x40); SPI.transfer(reg); SPI.transfer(a); SPI.transfer(b);
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
}
uint8_t mcpLeggi(int cs, uint8_t reg) {
  SPI.beginTransaction(spiMcp);
  digitalWrite(cs, LOW);
  SPI.transfer(0x41); SPI.transfer(reg);
  uint8_t v = SPI.transfer(0);
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
  return v;
}

// segnali di controllo (porta B di U3)
void ctlUscita(uint8_t bit, bool livello) {          // il bit diventa un'uscita al livello scelto
  if (livello) olatB |= (1 << bit); else olatB &= ~(1 << bit);
  mcpScrivi(P_CS_CTL, OLATB, olatB);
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

void tuttoIngresso() {
  mcpScrivi2(P_CS_IND, IODIRA, 0xFF, 0xFF);
  mcpScrivi(P_CS_CTL, IODIRA, 0xFF);
  iodirB = 0xFF; olatB = 0xFF;
  mcpScrivi(P_CS_CTL, OLATB, olatB);
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
}

// ----------------------------- BUS DELLO Z80 -------------------------
bool prendiBus() {
  ctlUscita(B_BUSREQ, LOW);
  uint32_t t0 = millis();
  while (mcpLeggi(P_CS_CTL, GPIOB) & (1 << B_BUSACK)) {
    if (millis() - t0 > 200) { ctlLibera(B_BUSREQ); return false; }
  }
  // lo Z80 ha lasciato il bus: prima i controlli a riposo (alti), poi indirizzi e dati
  olatB |= (1 << B_MREQ) | (1 << B_RD) | (1 << B_WR) | (1 << B_IORQ) | (1 << B_WE);
  mcpScrivi(P_CS_CTL, OLATB, olatB);
  iodirB &= ~((1 << B_MREQ) | (1 << B_RD) | (1 << B_WR) | (1 << B_IORQ) | (1 << B_WE));
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
  mcpScrivi2(P_CS_IND, OLATA, 0, 0);
  mcpScrivi2(P_CS_IND, IODIRA, 0x00, 0x00);
  return true;
}

void rilasciaBus(bool riavvia) {
  ctl(B_MREQ, HIGH);
  mcpScrivi(P_CS_CTL, IODIRA, 0xFF);                  // dati
  mcpScrivi2(P_CS_IND, IODIRA, 0xFF, 0xFF);           // indirizzi
  iodirB |= (1 << B_MREQ) | (1 << B_RD) | (1 << B_WR) | (1 << B_IORQ) | (1 << B_WE);
  mcpScrivi(P_CS_CTL, IODIRB, iodirB);
  ctlLibera(B_BUSREQ);
  if (riavvia) {                                      // come premere RESET
    ctlUscita(B_RESET, LOW);
    delay(50);
    ctlLibera(B_RESET);
  }
}

void indirizzo(uint16_t a) { mcpScrivi2(P_CS_IND, OLATA, a & 0xFF, (a >> 8) & 0x7F); }   // A15 = 0: EEPROM

void datiUscita(bool uscita) { mcpScrivi(P_CS_CTL, IODIRA, uscita ? 0x00 : 0xFF); }

uint8_t leggiByte(uint16_t a) {
  indirizzo(a);
  ctl(B_MREQ, LOW); ctl(B_RD, LOW);
  uint8_t v = mcpLeggi(P_CS_CTL, GPIOA);
  ctl(B_RD, HIGH); ctl(B_MREQ, HIGH);
  return v;
}

// un ciclo di scrittura (dati gia' in uscita): /MREQ basso = /CE, impulso su /WE
void scriviByte(uint16_t a, uint8_t v) {
  indirizzo(a);
  mcpScrivi(P_CS_CTL, OLATA, v);
  ctl(B_WE, LOW);
  ctl(B_WE, HIGH);
}

// aspetta la fine della scrittura interna (data polling su D7)
bool aspettaFine(uint16_t a, uint8_t v) {
  datiUscita(false);
  uint32_t t0 = millis();
  bool ok = false;
  while (millis() - t0 < 20) {
    if ((leggiByte(a) & 0x80) == (v & 0x80)) { ok = true; break; }
  }
  ctl(B_MREQ, LOW);
  datiUscita(true);
  return ok;
}

// toglie la protezione software (SDP) se qualcuno l'aveva attivata
void togliProtezione() {
  datiUscita(true);
  ctl(B_MREQ, LOW);
  const uint16_t ind[6] = {0x5555, 0x2AAA, 0x5555, 0x5555, 0x2AAA, 0x5555};
  const uint8_t val[6] = {0xAA, 0x55, 0x80, 0xAA, 0x55, 0x20};
  for (int i = 0; i < 6; i++) scriviByte(ind[i], val[i]);
  ctl(B_MREQ, HIGH);
  datiUscita(false);
  delay(10);
}

// ----------------------------- PROGRAMMAZIONE ------------------------
String programma() {
  if (lunghezza == 0) return "nessun file ricevuto";
  uint32_t t0 = millis();
  if (!prendiBus()) return "lo Z80 non lascia il bus (/BUSACK non arriva): la schedina e' innestata bene?";
  togliProtezione();
  uint32_t scritte = 0;
  for (uint32_t p = 0; p < lunghezza; p += PAGINA) {
    uint32_t fine = min(p + PAGINA, lunghezza);
    // scrivo solo le pagine che cambiano: piu' veloce e consuma meno la EEPROM
    bool uguale = true;
    datiUscita(false);
    for (uint32_t a = p; a < fine && uguale; a++) uguale = leggiByte(a) == buf[a];
    if (uguale) continue;
    datiUscita(true);
    ctl(B_MREQ, LOW);
    for (uint32_t a = p; a < fine; a++) scriviByte(a, buf[a]);
    bool ok = aspettaFine(fine - 1, buf[fine - 1]);
    ctl(B_MREQ, HIGH);
    if (!ok) { rilasciaBus(true); return "la EEPROM non risponde a " + String(fine - 1, HEX) + "h: il ponticello WP e' al suo posto?"; }
    scritte++;
  }
  // verifica
  datiUscita(false);
  for (uint32_t a = 0; a < lunghezza; a++) {
    uint8_t v = leggiByte(a);
    if (v != buf[a]) {
      rilasciaBus(true);
      char m[96];
      snprintf(m, sizeof m, "verifica fallita a %04Xh: letto %02Xh, atteso %02Xh", (unsigned)a, v, buf[a]);
      return m;
    }
  }
  rilasciaBus(true);
  char m[120];
  snprintf(m, sizeof m, "ok: %u byte verificati, %u pagine riscritte in %.1f s, Z80 ripartito",
           (unsigned)lunghezza, (unsigned)scritte, (millis() - t0) / 1000.0);
  return m;
}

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
<script>
let dati=null,nome='';
const $=i=>document.getElementById(i);
function pronto(d,n){dati=new Uint8Array(d);nome=n;$('info').textContent=n+': '+dati.length+' byte pronti';$('scrivi').disabled=!(dati.length>0&&dati.length<=32768);}
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;f.arrayBuffer().then(b=>pronto(b,f.name));};
$('scrivi').onclick=async()=>{$('scrivi').disabled=true;$('esito').textContent='Scrittura in corso...';
 const fd=new FormData();fd.append('bin',new Blob([dati]),nome||'monitor.bin');
 try{const r=await fetch('/scrivi',{method:'POST',body:fd});$('esito').textContent=await r.text();}catch(e){$('esito').textContent='Errore: '+e;}
 $('scrivi').disabled=false;
 if(window.opener)window.opener.postMessage({tipo:'esito',testo:$('esito').textContent},'*');};
$('leggi').onclick=()=>{location.href='/leggi';};
// dall'emulatore: ricevo il .bin con postMessage
window.addEventListener('message',e=>{const m=e.data||{};if(m.tipo==='bin'){pronto(m.dati,m.nome||'emulatore.bin');if(m.scrivi)$('scrivi').click();}});
if(window.opener)window.opener.postMessage({tipo:'pronto'},'*');
fetch('/stato').then(r=>r.json()).then(s=>{$('esito').textContent='Ultima operazione: '+s.esito;});
</script></body></html>)HTML";

uint32_t ricevuti = 0;
void ricevi() {   // upload a pezzi del file .bin
  HTTPUpload &u = server.upload();
  if (u.status == UPLOAD_FILE_START) ricevuti = 0;
  else if (u.status == UPLOAD_FILE_WRITE) {
    size_t n = u.currentSize;
    if (ricevuti + n > DIM_EEPROM) n = DIM_EEPROM - ricevuti;
    memcpy(buf + ricevuti, u.buf, n);
    ricevuti += n;
  } else if (u.status == UPLOAD_FILE_END) lunghezza = ricevuti;
}

void setup() {
  Serial.begin(115200);
  pinMode(P_CS_IND, OUTPUT); digitalWrite(P_CS_IND, HIGH);
  pinMode(P_CS_CTL, OUTPUT); digitalWrite(P_CS_CTL, HIGH);
  SPI.begin(P_SCK, P_MISO, P_MOSI, -1);
  mcpScrivi(P_CS_IND, IOCON, 0x00);
  mcpScrivi(P_CS_CTL, IOCON, 0x00);
  tuttoIngresso();                                    // all'avvio non tocco il bus

  bool casa = false;
  if (strlen(RETE_CASA) > 0) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(RETE_CASA, PASSWORD_CASA);
    for (int i = 0; i < 30 && WiFi.status() != WL_CONNECTED; i++) delay(500);
    casa = WiFi.status() == WL_CONNECTED;
  }
  if (!casa) {
    WiFi.mode(WIFI_AP);
    WiFi.softAP(RETE_TRAINER, PASSWORD_TRAINER);
  }
  MDNS.begin("z80");
  Serial.printf("Programmatore pronto su http://%s (o http://z80.local)\n",
                (casa ? WiFi.localIP() : WiFi.softAPIP()).toString().c_str());

  server.on("/", HTTP_GET, [] { server.send_P(200, "text/html", PAGINA_HTML); });
  server.on("/stato", HTTP_GET, [] {
    server.send(200, "application/json", "{\"esito\":\"" + ultimoEsito + "\",\"byte\":" + String(lunghezza) + "}");
  });
  server.on("/scrivi", HTTP_POST, [] {
    ultimoEsito = programma();
    server.send(ultimoEsito.startsWith("ok") ? 200 : 500, "text/plain", ultimoEsito);
  }, ricevi);
  server.on("/leggi", HTTP_GET, [] {
    if (!prendiBus()) { server.send(500, "text/plain", "lo Z80 non lascia il bus"); return; }
    datiUscita(false);
    for (uint32_t a = 0; a < DIM_EEPROM; a++) buf[a] = leggiByte(a);
    rilasciaBus(false);
    lunghezza = 0;                                    // il buffer ora contiene la lettura
    server.sendHeader("Content-Disposition", "attachment; filename=eeprom.bin");
    server.send_P(200, "application/octet-stream", (const char *)buf, DIM_EEPROM);
  });
  server.begin();
}

void loop() { server.handleClient(); }
