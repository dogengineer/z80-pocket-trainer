#include <cstdint>
#include <cstring>
#include <cstdio>
#include <string>
#include <algorithm>
using std::min;
#define LOW 0
#define HIGH 1
#define OUTPUT 1
#define MSBFIRST 1
#define SPI_MODE0 0
struct SPISettings{SPISettings(int,int,int){}};
typedef int portMUX_TYPE;
#define portMUX_INITIALIZER_UNLOCKED 0
extern bool inCrit;
extern double critLast;
#define portENTER_CRITICAL(m) (inCrit=true, critLast=-1)
#define portEXIT_CRITICAL(m) (inCrit=false)
extern double now_us;
inline unsigned long millis(){return (unsigned long)(now_us/1000);}
inline unsigned long micros(){return (unsigned long)now_us;}
inline void delay(unsigned long ms){now_us+=ms*1000.0;}
inline void delayMicroseconds(unsigned us){now_us+=us;}
inline void vTaskDelay(int){now_us+=1000;}
void digitalWrite(int,int);
uint8_t spiXfer(uint8_t);
struct SPIClass{uint8_t transfer(uint8_t v){return spiXfer(v);} };
extern SPIClass SPI;
struct String: std::string{
  String(){} String(const char*s):std::string(s){} String(const std::string&s):std::string(s){}
  String(unsigned v,int base){char b[16];snprintf(b,16,base==16?"%x":"%u",v);assign(b);}
  bool startsWith(const char*p)const{return rfind(p,0)==0;}
};
inline String operator+(const char*a,const String&b){return String(std::string(a)+std::string(b));}
inline String operator+(const String&a,const char*b){return String(std::string(a)+b);}
inline String operator+(const String&a,const String&b){return String(std::string(a)+std::string(b));}
#define HEX 16
