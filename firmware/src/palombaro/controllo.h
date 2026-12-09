#pragma once
#include <cstdint>
// Regolatori del firmware 0.2 (sottofasi 4.1–4.5): funzioni pure, senza Arduino, provate sul Mac (pio test).
// Progetto e guadagni: analisi/progetto_controllori.m.
//
// Cascata (docs/protocollo.md): l'anello esterno sulla quota sceglie una correzione della pressione, che si somma
// all'equilibrio stimato alla quota voluta; l'anello interno PI muove il servo finché la pressione è quella voluta.
// Convenzioni: quote in metri, pressioni in pascal, servo in gradi. Più pressione = P1 scende.

namespace controllo {

// PI sulla pressione: errore = p_voluta − p_misurata [Pa] → angolo del servo [°], con anti-windup a fine corsa.
struct Pi {
  float kp;      // °/Pa
  float ki;      // °/(Pa·s)
  float ts;      // s
  float uMin;    // °
  float uMax;    // °
  float integrale = 0.0f;
};

// PID sulla quota: correzione della pressione [Pa] = Kp·e + Ki·∫e + derivata filtrata della MISURA,
// con e = h_misurata − h_voluta (P1 troppo in alto → più pressione). La derivata sulla misura non dà un colpo
// quando cambia il riferimento; è filtrata (N) e discretizzata con Tustin.
struct Pid {
  float kp;      // Pa/m
  float ki;      // Pa/(m·s)
  float kd;      // Pa·s/m
  float n;       // 1/s, banda del filtro sul derivativo
  float ts;      // s
  float uMin;    // Pa
  float uMax;    // Pa
  float integrale = 0.0f;
  float derivata = 0.0f;
  float misuraPrec = 0.0f;
};

// On-Off con isteresi: ±ampiezza [Pa]; cambia solo quando l'errore esce dalla fascia ±isteresi [m].
struct OnOff {
  float isteresi;   // m
  float ampiezza;   // Pa
  bool spinge = false;
};

void azzera(Pi& pi, float uIniziale);           // l'integrale parte dal comando attuale: nessun salto del servo
float passo(Pi& pi, float errorePa);

void azzera(Pid& pid, float misuraIniziale);
float passo(Pid& pid, float rifM, float misuraM);

void azzera(OnOff& oo);                          // parte tirando: P1 sale (dal fondo è l'unica cosa che serve)
float passo(OnOff& oo, float rifM, float misuraM);

// PID su un anello (0.3, sottofase 5.2): la quota comanda direttamente l'angolo del servo, senza l'anello della
// pressione. Serve come confronto con la cascata. Uscita = angolo di equilibrio + PID (gradi; guadagni in °/m).
// Feedforward statico: la retta comando → pressione, fissata all'avvio sul punto in cui si trova il banco (angolo e
// pressione misurata in quell'istante) con la pendenza paPerGrado della tabella della 4.7. Dopo l'avvio la pressione
// non si legge più: l'integrale corregge la perdita d'aria e l'errore della retta.
struct UnAnello {
  Pid pid;              // uMin e uMax li ricalcola passo(): sono i limiti del servo meno il feedforward
  float paPerGrado;     // Pa/°, pendenza della tabella comando → pressione
  float angoloMin;      // °
  float angoloMax;      // °
  float angoloAvvio = 0.0f;
  float pressioneAvvio = 0.0f;
};

void azzera(UnAnello& ua, float misuraIniziale, float angoloAvvio, float pressioneAvvioPa);
float angoloEquilibrio(const UnAnello& ua, float pressioneVolutaPa);
float passo(UnAnello& ua, float rifM, float misuraM, float pressioneEquilibrioPa);  // angolo del servo [°]

// Prefiltro del riferimento della quota (0.3.2, gradino della F5): primo ordine 1/(1 + τs), discretizzato con
// Eulero all'indietro, r_f(k) = r_f(k−1) + Ts/(τ + Ts)·(r(k) − r_f(k−1)). Il PID e il feedforward della pressione
// vedono un riferimento che arriva in qualche secondo invece che a scalino: niente più colpo del proporzionale
// (al 7 dicembre 475 Pa/cm × 5 cm, tagliato a 2000 Pa, sovraelongazione 31–35 %). τ = 0: filtro spento, come la 0.3.1.
struct Prefiltro {
  float tau;     // s
  float ts;      // s
  float valore = 0.0f;
};

void azzera(Prefiltro& pf, float valoreIniziale);  // il riferimento filtrato riparte da qui: nessun salto
float passo(Prefiltro& pf, float rifM);            // riferimento filtrato [m]

// Disturbo di prova sul servo (0.3.3, sottofase 5.2): per durataMs si sommano `gradi` al comando del servo, dopo il
// controllore, sempre uguali (al posto della stretta a mano, diversa ogni volta). Entra nell'anello della pressione:
// la cascata lo vede subito come errore di pressione e il PI lo toglie; il PID su un anello solo quando P1 si muove.
struct Disturbo {
  float gradi = 0.0f;
  uint32_t inizioMs = 0;
  uint32_t durataMs = 0;
};

void avvia(Disturbo& d, float gradi, uint32_t adessoMs, uint32_t durataMs);
void ferma(Disturbo& d);
float valore(const Disturbo& d, uint32_t adessoMs);  // gradi da sommare adesso: 0 fuori dalla finestra


// Filtro α-β sulla quota della telecamera (0.3.4, sottofase 5.3; provato offline in pc/filtro_ab.py). A ogni fotogramma
// nuovo, con T il tempo dal fotogramma precedente: x⁻ = x + T·v; r = z − x⁻; x = x⁻ + α·r; v = v + (β/T)·r.
// Toglie al PID i «buchi» di qualche millimetro della quota (3 mm × 475 Pa/cm ≈ 140 Pa di proporzionale, molto di più
// sul derivativo) al prezzo di un po' di ritardo. α = 1, β = 0: filtro spento, x = z, identico alla 0.3.3.
struct AlfaBeta {
  float alfa = 1.0f;
  float beta = 0.0f;
  float x = 0.0f;          // m, quota filtrata
  float v = 0.0f;          // m/s, velocità stimata
  bool avviato = false;
};

void azzera(AlfaBeta& ab);                          // il prossimo fotogramma riparte da capo: x = z, v = 0
float passo(AlfaBeta& ab, float zM, float dtS);     // quota filtrata [m]

}  // namespace controllo
