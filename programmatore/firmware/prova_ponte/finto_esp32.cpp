// Il firmware vero dell'ESP32 compilato per il computer. Finti: Arduino, MCP23S17 e bus dello Z80.
// Lo Z80 e la RAM stanno in scheda_finta.js: qui si chiede un byte alla volta con stdin/stdout.
#include <arpa/inet.h>
#include <fcntl.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <signal.h>
#include <sys/socket.h>
#include <unistd.h>
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <map>
#include <string>
using std::min;
// ---------------- Arduino ----------------
#define LOW 0
#define HIGH 1
#define OUTPUT 1
#define MSBFIRST 1
#define SPI_MODE0 0
#define PROGMEM
#define HEX 16
#define ADC_11db 3
typedef int portMUX_TYPE;
#define portMUX_INITIALIZER_UNLOCKED 0
#define portENTER_CRITICAL(m)
#define portEXIT_CRITICAL(m)
struct String : std::string {
  String() {} String(const char *s) : std::string(s) {} String(const std::string &s) : std::string(s) {}
  String(unsigned v, int base = 10) { char b[16]; snprintf(b, 16, base == 16 ? "%x" : "%u", v); assign(b); }
  String(int v) : std::string(std::to_string(v)) {}
  bool startsWith(const char *p) const { return rfind(p, 0) == 0; }
};
inline String operator+(const char *a, const String &b) { return String(std::string(a) + std::string(b)); }
inline String operator+(const String &a, const char *b) { return String(std::string(a) + b); }
inline String operator+(const String &a, const String &b) { return String(std::string(a) + std::string(b)); }
unsigned long micros() { static auto t0 = std::chrono::steady_clock::now(); return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - t0).count(); }
unsigned long millis() { return micros() / 1000; }
void avanzaZ80();
void delay(unsigned long ms) { unsigned long t = millis(); do { usleep(500); avanzaZ80(); } while (millis() - t < ms); }
void delayMicroseconds(unsigned us) { usleep(us); }
void vTaskDelay(int) { delay(1); }
void pinMode(int, int) {}
void digitalWrite(int, int);
void esp_deep_sleep_start();
uint32_t analogReadMilliVolts(int) { return 1950; }
void analogSetPinAttenuation(int, int) {}
struct SPISettings { SPISettings(int, int, int) {} };
uint8_t spiXfer(uint8_t);
struct { void begin(int, int, int, int) {} void beginTransaction(SPISettings) {} uint8_t transfer(uint8_t v) { return spiXfer(v); } } SPI;
struct { int available() { return 0; } int read() { return -1; } void begin(int) {} void println(const char *) {} template <class... A> void printf(A...) {} } Serial;
// ---------------- Wi-Fi: porte vere del computer ----------------
struct WiFiClient {
  int fd = -1;
  operator bool() const { return fd >= 0; }
  int available() { int n = 0; if (fd < 0) return 0; char b[4096]; n = recv(fd, b, sizeof b, MSG_PEEK | MSG_DONTWAIT); return n > 0 ? n : 0; }
  bool connected() { if (fd < 0) return false; char b; int n = recv(fd, &b, 1, MSG_PEEK | MSG_DONTWAIT); return n != 0 && !(n < 0 && errno != EAGAIN); }
  int read() { uint8_t b; return recv(fd, &b, 1, 0) == 1 ? b : -1; }
  int read(uint8_t *b, size_t n) { return recv(fd, b, n, MSG_DONTWAIT); }
  size_t write(const uint8_t *b, size_t n) { size_t k = 0; while (k < n) { int r = send(fd, b + k, n - k, MSG_NOSIGNAL); if (r <= 0) break; k += r; } return k; }
  void setNoDelay(bool) { int x = 1; if (fd >= 0) setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &x, sizeof x); }
  void stop() { if (fd >= 0) close(fd); fd = -1; }
};
struct WiFiServer {
  int porta, fd = -1;
  WiFiServer(int p) : porta(p == 80 ? 8080 : p) {}
  void begin() {
    if (const char *e = getenv("PORTA_WS"); e && porta == 81) porta = atoi(e);
    fd = socket(AF_INET, SOCK_STREAM, 0); int x = 1; setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &x, sizeof x);
    sockaddr_in a{}; a.sin_family = AF_INET; a.sin_port = htons(porta); a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (bind(fd, (sockaddr *)&a, sizeof a) || listen(fd, 5)) { perror("porta occupata"); exit(1); }
    fcntl(fd, F_SETFL, O_NONBLOCK);
  }
  void setNoDelay(bool) {} void stop() { close(fd); }
  WiFiClient available() { WiFiClient c; c.fd = accept(fd, nullptr, nullptr); return c; }
};
const int HTTP_GET = 1, HTTP_POST = 2, UPLOAD_FILE_START = 0, UPLOAD_FILE_WRITE = 1, UPLOAD_FILE_END = 2, UPLOAD_FILE_ABORTED = 3;
struct HTTPUpload { int status; size_t currentSize; uint8_t buf[1]; };
struct WebServer {   // solo quello che serve per aprire la pagina
  WiFiServer s; WiFiClient c; std::map<std::string, std::function<void()>> pagine; HTTPUpload up{}; std::string testa, corpo;
  WebServer(int p) : s(p) {}
  template <class F> void on(const char *p, int, F f) { pagine[p] = f; }
  template <class F, class G> void on(const char *p, int, F f, G) { pagine[p] = f; }
  HTTPUpload &upload() { return up; }
  void begin() { s.begin(); } void stop() { s.stop(); }
  void collectHeaders(const char **, int) {}
  String header(const char *nome) {           // un'intestazione della richiesta, "" se non c'e'
    for (size_t i = testa.find("\r\n"); i != std::string::npos; i = testa.find("\r\n", i + 2)) {
      size_t n = strlen(nome); if (strncasecmp(testa.c_str() + i + 2, nome, n) || testa[i + 2 + n] != ':') continue;
      size_t a = testa.find_first_not_of(' ', i + 3 + n); return String(testa.substr(a, testa.find("\r\n", a) - a));
    }
    return String();
  }
  String hostHeader() { return header("Host"); }
  String arg(const char *nome) { std::string k = std::string(nome) + "="; return corpo.rfind(k, 0) == 0 ? String(corpo.substr(k.size())) : String(); }
  void sendHeader(const char *, const char *) {}
  void send(int st, const char *tipo, const std::string &t) { send_P(st, tipo, t.data(), t.size()); }
  void send_P(int st, const char *tipo, const char *t) { send_P(st, tipo, t, strlen(t)); }
  void send_P(int st, const char *tipo, const char *t, size_t n) {
    char h[200]; int k = snprintf(h, sizeof h, "HTTP/1.1 %d OK\r\nContent-Type: %s\r\nContent-Length: %zu\r\nConnection: close\r\n\r\n", st, tipo, n);
    c.write((uint8_t *)h, k); c.write((const uint8_t *)t, n);
  }
  void handleClient() {
    c = s.available(); if (!c) return;
    pollfd p{c.fd, POLLIN, 0}; if (poll(&p, 1, 200) <= 0) { c.stop(); return; }
    char b[4096]; int n = recv(c.fd, b, sizeof b - 1, 0); b[n > 0 ? n : 0] = 0;
    testa = b; size_t fineTesta = testa.find("\r\n\r\n"); corpo = fineTesta == std::string::npos ? "" : testa.substr(fineTesta + 4);
    if (fineTesta != std::string::npos) testa.resize(fineTesta + 2);
    size_t manca = atoi(header("Content-Length").c_str());
    while (corpo.size() < manca && poll(&p, 1, 200) > 0 && (n = recv(c.fd, b, sizeof b - 1, 0)) > 0) corpo.append(b, n);
    strcpy(b, testa.substr(0, 200).c_str());
    char *u = strchr(b, ' '); std::string via = u ? std::string(u + 1, strcspn(u + 1, " ?")) : "";
    auto f = pagine.find(via); if (f != pagine.end()) f->second(); else send(404, "text/plain", "?");
    shutdown(c.fd, SHUT_WR); c.stop();
  }
};
struct IPAddress { String toString() { return "127.0.0.1"; } };
struct Preferences {   // la memoria dell'ESP32 che resta anche da spento
  std::map<std::string, std::string> v; void begin(const char *, bool) {} void end() {} void remove(const char *k) { v.erase(k); }
  size_t getString(const char *k, char *p, size_t n) { if (!v.count(k)) return 0; snprintf(p, n, "%s", v[k].c_str()); return v[k].size() + 1; }
  size_t putString(const char *k, const char *p) { v[k] = p; return strlen(p); }
};
const int WIFI_STA = 1, WIFI_AP = 2, WIFI_AP_STA = 3, WIFI_OFF = 0, WL_CONNECTED = 3;
struct { int m = 0; void mode(int x) { m = x; } int getMode() { return m; } void begin(const char *, const char *) {} int status() { return 0; } void softAP(const char *, const char *) {}
  int softAPgetStationNum() { return 1; } void softAPdisconnect(bool) {} void disconnect(bool) {} IPAddress localIP() { return {}; } IPAddress softAPIP() { return {}; } } WiFi;
struct { void begin(const char *) {} void end() {} } MDNS;

#include "sketch.inc"

// ---------------- MCP23S17 e bus ----------------
struct MCP { uint8_t reg[0x16]{}; int st = 0; uint8_t addr = 0; bool rd = false; MCP() { reg[0] = reg[1] = 0xFF; } } U2m, U3m;
int csI = 1, csC = 1; bool wrPrima = true, resetPrima = true, ceduto = false; unsigned long ultimoZ80 = 0;
bool uscita(MCP &m, int p, int b) { return !(m.reg[p] & 1 << b); }
bool livello(MCP &m, int p, int b) { return uscita(m, p, b) ? m.reg[0x14 + p] >> b & 1 : true; }
extern bool ci5V;
int chiedi(const char *t) { printf("%s\n", t); fflush(stdout); int v = 0; if (scanf("%d", &v) != 1) exit(0); return v; }
void errore(const char *t) { fprintf(stderr, "ERRORE SUL BUS: %s\n", t); exit(3); }
void avanzaZ80() {                         // lo Z80 va avanti solo se il bus e' suo e non c'e' RESET
  unsigned long ora = micros(), us = ora - ultimoZ80; if (us < 200) return; ultimoZ80 = ora;
  if (!ci5V || ceduto || !livello(U3m, 1, 5)) return;
  char b[40]; snprintf(b, sizeof b, "X %lu", us); chiedi(b);
}
uint16_t indirizzoBus() { if (U2m.reg[0] || U2m.reg[1]) errore("indirizzi non pilotati"); return U2m.reg[0x14] | U2m.reg[0x15] << 8; }
void guardaBus() {
  bool req = !livello(U3m, 1, 3), rst = !livello(U3m, 1, 5);
  if (req && !ceduto && !rst) { ultimoZ80 = micros(); ceduto = true; }
  if (!req) { if (ceduto) ultimoZ80 = micros(); ceduto = false; }
  if (rst && resetPrima) chiedi("Z"); resetPrima = !rst;
  if (!ceduto && (U2m.reg[0] != 0xFF || U3m.reg[0] != 0xFF || uscita(U3m, 1, 0) || uscita(U3m, 1, 2))) errore("l'ESP32 pilota il bus mentre lo Z80 lavora");
  bool wr = livello(U3m, 1, 2), rd = livello(U3m, 1, 1), mreq = livello(U3m, 1, 0);
  if (!wr && !rd) errore("/WR e /RD bassi insieme");
  if (!rd && U3m.reg[0] != 0xFF) errore("dati pilotati da due parti");
  if (wr && !wrPrima) {                    // fronte di salita di /WR: la SRAM memorizza
    if (mreq || U3m.reg[0] != 0) errore("scrittura senza /MREQ o senza dati");
    char b[40]; snprintf(b, sizeof b, "W %u %u", indirizzoBus(), U3m.reg[0x14]); chiedi(b);
  }
  wrPrima = wr;
}
uint8_t leggiDati() { if (livello(U3m, 1, 0) || livello(U3m, 1, 1)) return 0xFF; char b[40]; snprintf(b, sizeof b, "R %u", indirizzoBus()); return chiedi(b); }
// L'IP5306 finto. CHIP=vero: KEY premuto piu' di 2 s toglie i 5 V; CHIP=clone: li tolgono due tocchi brevi vicini;
// CHIP=sordo: non si spegne mai. Senza 5 V gli MCP23S17 perdono tutto e non rispondono (l'ESP32 resta acceso dal suo cavo USB).
bool ci5V = true;
void tastoKey(bool giu) {
  static bool prima = false; static unsigned long da = 0, ultimoBreve = 0;
  if (giu == prima) return;
  prima = giu; unsigned long ora = millis(); if (giu) { da = ora; return; }
  const char *e = getenv("CHIP"); std::string chip = e ? e : "vero"; unsigned long durata = ora - da;
  bool doppio = durata < 2000 && ultimoBreve && ora - ultimoBreve < 1000; ultimoBreve = durata < 2000 ? ora : 0;
  if (!ci5V) { if (durata < 2000) ci5V = true; return; }                      // un tocco breve lo riaccende
  if (chip == "vero" ? durata > 2000 : chip == "clone" && doppio) { ci5V = false; U2m = U3m = MCP(); }
}
void esp_deep_sleep_start() { chiedi(ci5V ? "DORME ACCESA" : "DORME"); exit(0); }
uint8_t spiXfer(uint8_t v) {
  if (!ci5V) return 0;
  MCP *m = !csI ? &U2m : !csC ? &U3m : nullptr; if (!m) return 0;
  uint8_t r = 0;
  if (m->st == 0) { m->rd = v & 1; m->st = 1; } else if (m->st == 1) { m->addr = v; m->st = 2; }
  else {
    if (m->rd) r = m == &U3m && m->addr == 0x12 ? leggiDati() : m == &U3m && m->addr == 0x13 ? (ceduto ? 0xEF : 0xFF) : m->reg[m->addr];
    else { if (m->addr < 0x16) m->reg[m->addr] = v; guardaBus(); }
    m->addr++;
  }
  return r;
}
void digitalWrite(int p, int v) {
  if (p == P_KEY) tastoKey(v);
  if (p == P_CS_IND) { csI = v; if (v) U2m.st = 0; } if (p == P_CS_CTL) { csC = v; if (v) U3m.st = 0; } }
int main() { signal(SIGPIPE, SIG_IGN); setup(); chiedi("PRONTO"); for (;;) { loop(); avanzaZ80(); usleep(100); } }
