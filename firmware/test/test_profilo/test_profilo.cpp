// Test dei profili di riferimento di TRACKING (firmware 0.3, sottofase 5.4): sul Mac, senza scheda.
// Uso (dalla cartella firmware): pio test -e protocollo
#include <unity.h>

#include "palombaro/profilo.h"

using namespace profilo;

void setUp() {}
void tearDown() {}

// Stessi profili di analisi/tracking_5_4.m: gradini 4 → 7 → 10 → 7 cm ogni 20 s, onda 7 ± 3 cm.
const Profilo GRADINI_PROVA{Tipo::GRADINI, 0.07f, 0.03f, 20000};
const Profilo ONDA_PROVA{Tipo::ONDA, 0.07f, 0.03f, 40000};

void test_gradini_quattro_livelli() {
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.04f, riferimento(GRADINI_PROVA, 0));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.04f, riferimento(GRADINI_PROVA, 19999));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, riferimento(GRADINI_PROVA, 20000));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.10f, riferimento(GRADINI_PROVA, 45000));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, riferimento(GRADINI_PROVA, 79999));
  TEST_ASSERT_EQUAL_UINT32(80000, durataMs(GRADINI_PROVA));
}

void test_onda_seno_attorno_al_centro() {
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.07f, riferimento(ONDA_PROVA, 0));
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.10f, riferimento(ONDA_PROVA, 10000));   // un quarto di periodo: massimo
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.04f, riferimento(ONDA_PROVA, 30000));   // tre quarti: minimo
  TEST_ASSERT_EQUAL_UINT32(120000, durataMs(ONDA_PROVA));                  // tre periodi
}

void test_finito_il_profilo_resta_al_centro() {
  // Il passaggio a HOLD alla fine non deve dare un salto: entrambi i profili finiscono al centro.
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, riferimento(GRADINI_PROVA, 80000));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, riferimento(GRADINI_PROVA, 500000));
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.07f, riferimento(ONDA_PROVA, 120000));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, riferimento(ONDA_PROVA, 500000));
}

void test_tipo_dal_nome() {
  Tipo t = Tipo::ONDA;
  TEST_ASSERT_TRUE(tipoDaNome("GRADINI", t));
  TEST_ASSERT_TRUE(t == Tipo::GRADINI);
  TEST_ASSERT_TRUE(tipoDaNome("ONDA", t));
  TEST_ASSERT_TRUE(t == Tipo::ONDA);
  TEST_ASSERT_FALSE(tipoDaNome("RAMPA", t));
  TEST_ASSERT_FALSE(tipoDaNome("", t));
}

void test_limiti_del_profilo() {
  // Tutto il profilo deve stare fra 1 e 17 cm (come R) e il periodo fra 2 e 120 s.
  TEST_ASSERT_TRUE(valido(GRADINI_PROVA, 0.01f, 0.17f));
  TEST_ASSERT_FALSE(valido(Profilo{Tipo::ONDA, 0.15f, 0.03f, 40000}, 0.01f, 0.17f));   // arriva a 18 cm
  TEST_ASSERT_FALSE(valido(Profilo{Tipo::GRADINI, 0.03f, 0.03f, 20000}, 0.01f, 0.17f)); // scende a 0 cm
  TEST_ASSERT_FALSE(valido(Profilo{Tipo::ONDA, 0.07f, 0.03f, 1000}, 0.01f, 0.17f));    // periodo troppo corto
  TEST_ASSERT_FALSE(valido(Profilo{Tipo::ONDA, 0.07f, 0.03f, 200000}, 0.01f, 0.17f));  // troppo lungo
  TEST_ASSERT_FALSE(valido(Profilo{Tipo::ONDA, 0.07f, -0.01f, 40000}, 0.01f, 0.17f));  // ampiezza negativa
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_gradini_quattro_livelli);
  RUN_TEST(test_onda_seno_attorno_al_centro);
  RUN_TEST(test_finito_il_profilo_resta_al_centro);
  RUN_TEST(test_tipo_dal_nome);
  RUN_TEST(test_limiti_del_profilo);
  return UNITY_END();
}
