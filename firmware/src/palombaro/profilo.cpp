#include "profilo.h"

#include <cmath>
#include <cstring>

namespace profilo {

bool tipoDaNome(const char* nome, Tipo& tipo) {
  if (strcmp(nome, "GRADINI") == 0) { tipo = Tipo::GRADINI; return true; }
  if (strcmp(nome, "ONDA") == 0) { tipo = Tipo::ONDA; return true; }
  return false;
}

bool valido(const Profilo& p, float minM, float maxM) {
  return p.ampiezzaM >= 0.0f && p.centroM - p.ampiezzaM >= minM && p.centroM + p.ampiezzaM <= maxM &&
         p.periodoMs >= PERIODO_MIN_MS && p.periodoMs <= PERIODO_MAX_MS;
}

uint32_t durataMs(const Profilo& p) {
  return p.periodoMs * (p.tipo == Tipo::GRADINI ? LIVELLI_GRADINI : PERIODI_ONDA);
}

float riferimento(const Profilo& p, uint32_t msDallInizio) {
  if (msDallInizio >= durataMs(p)) return p.centroM;
  if (p.tipo == Tipo::GRADINI) {
    constexpr float LIVELLI[LIVELLI_GRADINI] = {-1.0f, 0.0f, 1.0f, 0.0f};
    return p.centroM + p.ampiezzaM * LIVELLI[msDallInizio / p.periodoMs];
  }
  constexpr float DUE_PI = 6.28318531f;
  const float fase = DUE_PI * static_cast<float>(msDallInizio % p.periodoMs) / static_cast<float>(p.periodoMs);
  return p.centroM + p.ampiezzaM * std::sin(fase);
}

}  // namespace profilo
