// =====================================================================
//  ponte.h - collegamento tra la scheda vera e l'emulatore
// =====================================================================
//  La finestra aperta dall'emulatore si collega qui con un WebSocket (porta 81) e
//  scambia messaggi di testo; l'elenco e' in sim/emulatore/ponte.js e in COLLEGAMENTO.md.
//
//  Lo scambio con lo Z80 passa dalla RAM: ogni 15 ms l'ESP32 prende il bus, guarda la
//  "cassetta della posta" del monitor (FF50-FF5F) e lo restituisce subito. Lo Z80 si ferma
//  per meno di un millisecondo e riprende da dov'era. Il display non se ne accorge: lo tiene
//  acceso il MAX7219 da solo.
// =====================================================================

const uint16_t P_CASSETTA = 0xFF50;          // stessi indirizzi di sim/firmware/monitor.asm
const uint16_t P_MODO = 0xFF53, P_CMD = 0xFF54, P_ARG = 0xFF55;
const int PEZZO = 256;                       // byte al massimo in un messaggio L o W
const uint32_t OGNI_MS = 15;                 // quante volte si guarda la cassetta

// ----------------------------- RAM -----------------------------------
// Il bus deve essere gia' preso. /MREQ basso + A15 = 1 accende la SRAM (/RAMCS), /WR la fa scrivere.
void scriviRam(uint16_t a, const uint8_t *v, int n) {
  datiUscita(true);
  ctl(B_MREQ, LOW);
  for (int i = 0; i < n; i++) {
    indirizzo(a + i);
    mcpScrivi(P_CS_CTL, OLATA, v[i]);
    ctl(B_WR, LOW);                          // qualche microsecondo: alla SRAM bastano 50 ns
    ctl(B_WR, HIGH);
  }
  ctl(B_MREQ, HIGH);
  datiUscita(false);
}
// Prove del terminale di debug, col bus gia' preso: scrivono, rileggono e rimettono tutto com'era.
void provaCelle(uint16_t a, uint8_t *v, int n);
uint16_t provaIndirizzi();
void leggiMemoria(uint16_t a, uint8_t *v, int n) { leggiBlocco(a, (uint32_t)a + n, v); }

void provaCelle(uint16_t a, uint8_t *v, int n) {              // in v entrano i byte da provare, escono quelli riletti
  static uint8_t prima[PEZZO];
  leggiMemoria(a, prima, n); scriviRam(a, v, n); leggiMemoria(a, v, n); scriviRam(a, prima, n);
}
uint16_t provaIndirizzi() {                  // un bit a 1 per ogni linea A0-A14 che non funziona
  const uint16_t base = 0x8000; const uint8_t v5 = 0x55, vA = 0xAA; uint16_t guaste = 0;
  for (int i = 0; i < 15; i++) {
    uint16_t o = base | (1 << i); uint8_t p, q, x, y;
    leggiMemoria(base, &p, 1); leggiMemoria(o, &q, 1);
    scriviRam(base, &v5, 1); scriviRam(o, &vA, 1);
    leggiMemoria(base, &x, 1); leggiMemoria(o, &y, 1);
    if (x == y) guaste |= 1 << i;            // la seconda scrittura e' finita nella stessa cella
    scriviRam(base, &p, 1); scriviRam(o, &q, 1);
  }
  return guaste;
}

// ----------------------------- WEBSOCKET -----------------------------
// Il minimo indispensabile, senza librerie da installare: un collegamento alla volta.
WiFiServer wsServer(81);
WiFiClient wsClient;
bool wsAperto = false;                       // stretta di mano fatta
char wsTesta[1024]; int wsTestaN = 0;        // intestazione HTTP in arrivo
uint8_t wsDati[1100]; int wsN = 0;           // pezzi di messaggio in arrivo
uint32_t wsUltimo = 0, wsPing = 0;

void sha1(const uint8_t *m, size_t n, uint8_t out[20]) {      // serve solo per la stretta di mano
  uint32_t h[5] = {0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0};
  size_t tot = ((n + 8) / 64 + 1) * 64;
  for (size_t b = 0; b < tot; b += 64) {
    uint32_t w[80];
    for (int i = 0; i < 16; i++) {
      w[i] = 0;
      for (int j = 0; j < 4; j++) {
        size_t p = b + i * 4 + j;
        uint8_t v = p < n ? m[p] : p == n ? 0x80 : p >= tot - 4 ? (uint8_t)((n * 8) >> (8 * (tot - 1 - p))) : 0;
        w[i] = w[i] << 8 | v;
      }
    }
    for (int i = 16; i < 80; i++) { uint32_t x = w[i-3] ^ w[i-8] ^ w[i-14] ^ w[i-16]; w[i] = x << 1 | x >> 31; }
    uint32_t a = h[0], c1 = h[1], c = h[2], d = h[3], e = h[4];
    for (int i = 0; i < 80; i++) {
      uint32_t f = i < 20 ? ((c1 & c) | (~c1 & d)) + 0x5A827999 : i < 40 ? (c1 ^ c ^ d) + 0x6ED9EBA1
                 : i < 60 ? ((c1 & c) | (c1 & d) | (c & d)) + 0x8F1BBCDC : (c1 ^ c ^ d) + 0xCA62C1D6;
      uint32_t t = (a << 5 | a >> 27) + f + e + w[i];
      e = d; d = c; c = c1 << 30 | c1 >> 2; c1 = a; a = t;
    }
    h[0] += a; h[1] += c1; h[2] += c; h[3] += d; h[4] += e;
  }
  for (int i = 0; i < 20; i++) out[i] = h[i / 4] >> (24 - 8 * (i % 4));
}
void base64(const uint8_t *v, int n, char *out) {
  const char *T = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  int k = 0;
  for (int i = 0; i < n; i += 3) {
    uint32_t x = v[i] << 16 | (i + 1 < n ? v[i + 1] << 8 : 0) | (i + 2 < n ? v[i + 2] : 0);
    out[k++] = T[x >> 18 & 63]; out[k++] = T[x >> 12 & 63];
    out[k++] = i + 1 < n ? T[x >> 6 & 63] : '='; out[k++] = i + 2 < n ? T[x & 63] : '=';
  }
  out[k] = 0;
}
// copia in dest il valore di una riga dell'intestazione ("nome" minuscolo, senza i due punti)
bool wsRiga(const char *nome, char *dest, size_t max) {
  size_t ln = strlen(nome);
  for (char *r = strstr(wsTesta, "\r\n"); r; r = strstr(r, "\r\n")) {
    r += 2;
    if (strncasecmp(r, nome, ln) == 0 && r[ln] == ':') {
      char *v = r + ln + 1; while (*v == ' ') v++;
      size_t n = strcspn(v, "\r\n"); if (n >= max) return false;
      memcpy(dest, v, n); dest[n] = 0; return true;
    }
  }
  return false;
}
void wsManda(uint8_t tipo, const char *t, size_t n) {
  static uint8_t f[1100];
  if (n > sizeof f - 4) return;
  int k = 0;
  f[k++] = 0x80 | tipo;
  if (n < 126) f[k++] = n; else { f[k++] = 126; f[k++] = n >> 8; f[k++] = n & 0xFF; }
  memcpy(f + k, t, n);
  wsClient.write(f, k + n);
}
void manda(const char *t) { wsManda(1, t, strlen(t)); }
bool wsStretta() {                           // risponde alla richiesta del browser
  char chiave[64], origine[96], host[80];
  if (!wsRiga("sec-websocket-key", chiave, sizeof chiave) || strlen(chiave) > 30) return false;
  // solo la pagina di questa schedina puo' collegarsi: un altro sito aperto nel browser no
  if (!wsRiga("origin", origine, sizeof origine) || !wsRiga("host", host, sizeof host)) return false;
  if (!hostAmmesso(host)) return false;        // nome di un altro sito fatto puntare qui
  host[strcspn(host, ":")] = 0;
  if (strncmp(origine, "http://", 7) != 0) return false;
  origine[7 + strcspn(origine + 7, ":/")] = 0;
  if (strcasecmp(origine + 7, host) != 0) return false;
  char m[104]; uint8_t h[20]; char b[32], r[200];
  snprintf(m, sizeof m, "%s258EAFA5-E914-47DA-95CA-C5AB0DC85B11", chiave);
  sha1((const uint8_t *)m, strlen(m), h); base64(h, 20, b);
  int n = snprintf(r, sizeof r, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n", b);
  wsClient.write((const uint8_t *)r, n);
  return true;
}

// ----------------------------- MESSAGGI ------------------------------
struct Comando { uint8_t cosa, arg; };
Comando coda[8]; int codaN = 0;              // comandi che aspettano la cassetta libera
bool inviato = false; uint8_t inviatoArg = 0; uint32_t inviatoQuando = 0;
int modoDopo = -1;                           // cambio di modo che aspetta la fine del passo in corso (-1 = nessuno)
bool inviatoPasso = false;                   // l'ultimo comando messo nella cassetta era un passo o la fine
uint8_t vista[7]; bool vistaOk = false; uint32_t ultimaGuardata = 0, ultimoStato = 0;

const char *CIFRE = "0123456789ABCDEF";
void mettiHex(char *&p, uint8_t v) { *p++ = CIFRE[v >> 4]; *p++ = CIFRE[v & 15]; }
int valHex(char c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'A' && c <= 'F' ? c - 'A' + 10 : c >= 'a' && c <= 'f' ? c - 'a' + 10 : -1; }
long leggiHex(const char *t, int n) { long v = 0; for (int i = 0; i < n; i++) { int c = valHex(t[i]); if (c < 0) return -1; v = v << 4 | c; } return v; }

void mandaErroreBus() { char t[160]; snprintf(t, sizeof t, "E %s", motivoBus); manda(t); }
void codaVuota() { codaN = 0; inviato = inviatoPasso = false; modoDopo = -1; }   // lo Z80 riparte da capo
void premiResetZ80() { codaVuota(); ctlUscita(B_RESET, LOW); delay(50); ctlLibera(B_RESET); }

void ponteMessaggio(const char *m, int n) {
  static uint8_t b[PEZZO]; static char r[PEZZO * 2 + 8];
  if (n < 1) return;
  switch (m[0]) {
    case 'M': {                              // modo: 0 scollegato, 1 collegato, 2 a passi
      uint8_t v = n > 1 ? (m[1] - '0') & 3 : 0;
      bool passo = inviatoPasso;             // un passo o una fine ancora da prendere: il modo cambia dopo,
      for (int i = 0; i < codaN; i++) passo |= coda[i].cosa > 1;   // se no resterebbero nella cassetta per sempre
      if (passo) { modoDopo = v; break; }
      modoDopo = -1;
      if (!prendiBus(5)) { mandaErroreBus(); return; }
      scriviRam(P_MODO, &v, 1); rilasciaBus(false); vistaOk = false; break;
    }
    case 'T': case 'P': case 'F': {          // tasto, passo, fine: aspettano il loro turno
      long a = m[0] == 'F' ? 0 : n >= 3 ? leggiHex(m + 1, 2) : -1;
      if (a >= 0 && codaN < 8) coda[codaN++] = {(uint8_t)(m[0] == 'T' ? 1 : m[0] == 'P' ? 2 : 3), (uint8_t)a};
      break;
    }
    case 'R': premiResetZ80(); vistaOk = false; break;
    case 'S': vistaOk = false; break;
    case 'L': {                              // Laaaa nnnn
      long a = n >= 10 ? leggiHex(m + 1, 4) : -1, q = n >= 10 ? leggiHex(m + 6, 4) : -1;
      if (a < 0 || q < 1 || q > PEZZO || a + q > 0x10000) { manda("E lettura non valida"); return; }
      if (!prendiBus(5)) { mandaErroreBus(); return; }
      leggiMemoria(a, b, q); rilasciaBus(false);
      char *p = r; *p++ = 'D'; mettiHex(p, a >> 8); mettiHex(p, a & 0xFF); *p++ = ' ';
      for (int i = 0; i < q; i++) mettiHex(p, b[i]);
      *p = 0; manda(r); break;
    }
    case 'A': {                              // prova delle linee A0-A14
      if (!prendiBus(5)) { mandaErroreBus(); return; }
      uint16_t g = provaIndirizzi(); rilasciaBus(false);
      snprintf(r, 8, "A%04X", g); manda(r); break;
    }
    case 'C':                                // Caaaa bbbb...: prova delle celle, il contenuto resta quello di prima
    case 'W': {                              // Waaaa bbbb...: solo in RAM, la EEPROM si scrive dalla pagina
      long a = n >= 8 ? leggiHex(m + 1, 4) : -1; int q = (n - 6) / 2;
      if (a < 0x8000 || q < 1 || q > PEZZO || a + q > 0x10000) { manda("E scrittura non valida"); return; }
      for (int i = 0; i < q; i++) { long v = leggiHex(m + 6 + 2 * i, 2); if (v < 0) { manda("E scrittura non valida"); return; } b[i] = v; }
      if (!prendiBus(5)) { mandaErroreBus(); return; }
      if (m[0] == 'C') {
        provaCelle(a, b, q); rilasciaBus(false);
        char *p = r; *p++ = 'C'; mettiHex(p, a >> 8); mettiHex(p, a & 0xFF); *p++ = ' ';
        for (int i = 0; i < q; i++) mettiHex(p, b[i]);
        *p = 0; manda(r); break;
      }
      scriviRam(a, b, q); rilasciaBus(false);
      snprintf(r, 8, "K%04lX", a); manda(r); break;
    }
  }
}

// guarda la cassetta della posta; se e' cambiato qualcosa manda lo stato all'emulatore
void ponteGuarda(uint32_t ora) {
  uint8_t c[32];
  static bool detto = false;
  if (!prendiBus(5)) {                       // RESET premuto: si riprova al prossimo giro. Trainer spento: lo dico una volta
    if (motivoBus == SPENTO && !detto) { detto = true; mandaErroreBus(); }
    return;
  }
  detto = false;
  leggiMemoria(P_CASSETTA, c, 16);
  char nessuno[4] = "";
  uint8_t cmd = c[4];
  if (inviato && (cmd == 0 || ora - inviatoQuando > 2000)) {
    if (cmd == 1) {                          // il programma non legge la tastiera: ritiro il tasto
      uint8_t z = 0; scriviRam(P_CMD, &z, 1); cmd = 0;
      char *p = nessuno; *p++ = 'N'; mettiHex(p, inviatoArg); *p = 0;
    }
    if (cmd == 0) inviato = inviatoPasso = false;
  }
  if (cmd > 1 && c[3] != 2) {                // un passo per un monitor che non va piu' a passi: non lo prenderebbe nessuno
    uint8_t z = 0; scriviRam(P_CMD, &z, 1); cmd = 0; inviato = inviatoPasso = false;
  }
  if (!inviato && cmd == 0 && modoDopo >= 0) {
    bool passo = false;
    for (int i = 0; i < codaN; i++) passo |= coda[i].cosa > 1;
    if (!passo) { c[3] = modoDopo; scriviRam(P_MODO, &c[3], 1); modoDopo = -1; }
  }
  if (!inviato && cmd == 0 && codaN > 0) {
    scriviRam(P_ARG, &coda[0].arg, 1);       // prima il tasto, poi il comando: lo Z80 non lo trova mai a meta'
    scriviRam(P_CMD, &coda[0].cosa, 1);
    inviato = true; inviatoPasso = coda[0].cosa > 1; inviatoArg = coda[0].arg; inviatoQuando = ora;
    codaN--; memmove(coda, coda + 1, codaN * sizeof coda[0]);
  }
  const uint8_t chiave[7] = {c[0], c[1], c[2], c[3], c[6], c[7], c[8]};   // firma, avvii, modo, stato, tasti, passi
  bool invia = !vistaOk || memcmp(chiave, vista, 7) != 0 || ora - ultimoStato > 1000;
  uint8_t d[12], g[24];
  if (invia) { leggiMemoria(P_CASSETTA + 16, c + 16, 16); leggiMemoria(0xFF00, d, 12); leggiMemoria(0xFF20, g, 24); }
  rilasciaBus(false);
  if (nessuno[0]) manda(nessuno);
  if (!invia) return;
  memcpy(vista, chiave, 7); vistaOk = true; ultimoStato = ora;
  char r[140], *p = r; *p++ = 'S';
  for (uint8_t v : c) mettiHex(p, v);
  for (uint8_t v : d) mettiHex(p, v);
  for (uint8_t v : g) mettiHex(p, v);
  *p = 0; manda(r);
}

// l'emulatore se n'e' andato: la scheda torna a lavorare da sola
void ponteChiudi() {
  if (wsAperto && prendiBus(5)) { const uint8_t z[2] = {0, 0}; scriviRam(P_MODO, z, 2); rilasciaBus(false); }
  wsAperto = false; wsN = 0; wsTestaN = 0; codaVuota(); vistaOk = false;
  wsClient.stop();
}

void ponteInizio() { wsServer.begin(); wsServer.setNoDelay(true); }

// legge i messaggi completi arrivati; false = collegamento da chiudere
bool wsRicevi() {
  while (wsClient.available() > 0 || wsN > 0) {
    int spazio = (int)sizeof wsDati - wsN, disp = wsClient.available();
    if (disp > 0 && spazio > 0) { int l = wsClient.read(wsDati + wsN, min(disp, spazio)); if (l > 0) { wsN += l; wsUltimo = millis(); } }
    if (wsN < 2) return true;
    int tipo = wsDati[0] & 15, lung = wsDati[1] & 127, k = 2;
    if (!(wsDati[0] & 0x80) || !(wsDati[1] & 0x80) || lung == 127) return false;   // i browser mandano messaggi interi e mascherati
    if (lung == 126) { if (wsN < 4) return true; lung = wsDati[2] << 8 | wsDati[3]; k = 4; }
    if (k + 4 + lung > (int)sizeof wsDati) return false;
    if (wsN < k + 4 + lung) { if (wsClient.available() > 0) continue; return true; }
    static char msg[sizeof wsDati + 1];
    for (int i = 0; i < lung; i++) msg[i] = wsDati[k + 4 + i] ^ wsDati[k + (i & 3)];
    msg[lung] = 0;
    int usati = k + 4 + lung; wsN -= usati; memmove(wsDati, wsDati + usati, wsN);
    if (tipo == 8) return false;
    if (tipo == 9) wsManda(10, msg, lung);
    if (tipo == 1) ponteMessaggio(msg, lung);
  }
  return true;
}

// da chiamare in loop(); true se l'emulatore e' collegato
bool ponteGiro() {
  uint32_t ora = millis();
  if (!wsClient || !wsClient.connected()) {
    if (wsAperto || wsTestaN) ponteChiudi();
    wsClient = wsServer.available();
    if (!wsClient) return false;
    wsClient.setNoDelay(true); wsTestaN = 0; wsN = 0; wsUltimo = ora;
  }
  if (!wsAperto) {                           // sto ancora ricevendo l'intestazione
    while (wsClient.available() > 0 && wsTestaN < (int)sizeof wsTesta - 1) {
      wsTesta[wsTestaN++] = wsClient.read(); wsTesta[wsTestaN] = 0;
      if (wsTestaN >= 4 && memcmp(wsTesta + wsTestaN - 4, "\r\n\r\n", 4) == 0) {
        if (!wsStretta()) { ponteChiudi(); return false; }
        wsAperto = true; vistaOk = false; wsUltimo = wsPing = ora; return true;
      }
    }
    if (wsTestaN >= (int)sizeof wsTesta - 1 || ora - wsUltimo > 3000) ponteChiudi();
    return false;
  }
  if (!wsRicevi()) { ponteChiudi(); return false; }
  ora = millis();
  if (ora - wsPing > 5000) { wsPing = ora; wsManda(9, "", 0); }      // il browser risponde da solo
  if (ora - wsUltimo > 16000) { ponteChiudi(); return false; }       // nessuna risposta: Wi-Fi perso
  if (ora - ultimaGuardata >= OGNI_MS) { ultimaGuardata = ora; ponteGuarda(ora); }
  return true;
}
