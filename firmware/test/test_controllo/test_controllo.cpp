// Test dei regolatori del firmware 0.2 (sottofasi 4.1/4.2): girano sul Mac, senza scheda.
// Uso (dalla cartella firmware): pio test -e protocollo
#include <unity.h>

#include "palombaro/controllo.h"

using namespace controllo;

void setUp() {}
void tearDown() {}

// --- PI della pressione: uscita in gradi del servo, errore in pascal -----------------------------------------
void test_pi_parte_dal_valore_iniziale() {
  Pi pi{0.02f, 0.4f, 0.01f, 36.0f, 146.0f};
  azzera(pi, 66.0f);
  TEST_ASSERT_FLOAT_WITHIN(1e-4f, 66.0f, passo(pi, 0.0f));
}

void test_pi_proporzionale_piu_integrale() {
  Pi pi{0.02f, 0.4f, 0.01f, 36.0f, 146.0f};
  azzera(pi, 66.0f);
  // 100 Pa di errore: 2° subito, e l'integrale cresce di 0,4 · 100 · 0,01 = 0,4° a ciclo
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 66.0f + 2.0f + 0.4f, passo(pi, 100.0f));
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 66.0f + 2.0f + 0.8f, passo(pi, 100.0f));
}

void test_pi_anti_windup_a_fine_corsa() {
  Pi pi{0.02f, 0.4f, 0.01f, 36.0f, 146.0f};
  azzera(pi, 145.0f);
  for (int i = 0; i < 500; i++) passo(pi, 2000.0f);       // errore grande e lungo: uscita ferma a 146
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 146.0f, passo(pi, 2000.0f));
  // appena l'errore cambia segno l'uscita scende subito: l'integrale non si è caricato oltre il limite
  TEST_ASSERT_TRUE(passo(pi, -200.0f) < 146.0f - 3.0f);
}

// --- PID della quota: uscita in pascal (correzione della pressione), quote in metri ---------------------------
Pid pidProva() {
  Pid pid{47000.0f, 0.0f, 29000.0f, 10.0f, 1.0f / 30.0f, -2000.0f, 2000.0f};
  azzera(pid, 0.10f);
  return pid;
}

void test_pid_proporzionale_sull_errore() {
  Pid pid = pidProva();
  azzera(pid, 0.11f);
  // P1 fermo 1 cm sopra il riferimento: più pressione (P1 deve scendere), 470 Pa
  TEST_ASSERT_FLOAT_WITHIN(1.0f, 470.0f, passo(pid, 0.10f, 0.11f));
}

void test_pid_derivata_sulla_misura_niente_colpo_al_cambio_di_riferimento() {
  Pid pid = pidProva();
  passo(pid, 0.10f, 0.10f);
  // il riferimento salta di 5 cm con P1 fermo: solo il proporzionale (−2350 Pa, limitato a −2000), niente derivata
  TEST_ASSERT_FLOAT_WITHIN(1.0f, -2000.0f, passo(pid, 0.15f, 0.10f));
  pid = pidProva();
  passo(pid, 0.10f, 0.10f);
  TEST_ASSERT_FLOAT_WITHIN(1.0f, -470.0f, passo(pid, 0.11f, 0.10f));
}

void test_pid_derivata_filtrata_quando_p1_sale() {
  Pid pid = pidProva();
  passo(pid, 0.10f, 0.10f);
  // P1 sale di 1 mm in un fotogramma (3 cm/s): la derivata spinge giù, ma filtrata (meno di Kd·v = 870 Pa)
  const float u = passo(pid, 0.10f, 0.101f);
  TEST_ASSERT_TRUE(u > 47.0f + 100.0f);
  TEST_ASSERT_TRUE(u < 47.0f + 870.0f);
}

void test_pid_integrale_corregge_un_errore_costante() {
  Pid pid{47000.0f, 3133.0f, 0.0f, 10.0f, 1.0f / 30.0f, -2000.0f, 2000.0f};
  azzera(pid, 0.10f);
  const float primo = passo(pid, 0.10f, 0.105f);
  float u = primo;
  for (int i = 0; i < 300; i++) u = passo(pid, 0.10f, 0.105f);   // 10 s con 5 mm di errore
  TEST_ASSERT_TRUE(u > primo + 100.0f);                           // l'integrale ha aggiunto pressione
}

// --- On-Off con isteresi: uscita ±ampiezza in pascal ------------------------------------------------------------
void test_on_off_cambia_solo_fuori_dall_isteresi() {
  OnOff oo{0.005f, 300.0f};
  azzera(oo);
  TEST_ASSERT_EQUAL_FLOAT(-300.0f, passo(oo, 0.10f, 0.10f));     // parte con meno pressione (P1 sale)
  TEST_ASSERT_EQUAL_FLOAT(-300.0f, passo(oo, 0.10f, 0.104f));    // dentro l'isteresi: non cambia
  TEST_ASSERT_EQUAL_FLOAT(300.0f, passo(oo, 0.10f, 0.106f));     // 6 mm sopra: più pressione
  TEST_ASSERT_EQUAL_FLOAT(300.0f, passo(oo, 0.10f, 0.097f));     // dentro l'isteresi dall'altra parte
  TEST_ASSERT_EQUAL_FLOAT(-300.0f, passo(oo, 0.10f, 0.094f));    // 6 mm sotto: meno pressione
}

// --- PID su un anello: quota → angolo del servo, feedforward dalla retta comando → pressione --------------------
UnAnello unAnelloProva() {
  // Guadagni della cascata divisi per 36 Pa/°; Ts dell'anello esterno (30 ms)
  UnAnello ua{Pid{47500.0f / 36.0f, 1190.0f / 36.0f, 0.0f, 10.0f, 0.03f, 0.0f, 0.0f}, 36.0f, 36.0f, 146.0f};
  azzera(ua, 0.07f, 80.0f, 101000.0f);   // all'avvio: P1 a 7 cm, servo a 80°, 101 000 Pa misurati
  return ua;
}

void test_un_anello_feedforward_sulla_retta() {
  UnAnello ua = unAnelloProva();
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 80.0f, angoloEquilibrio(ua, 101000.0f));
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 90.0f, angoloEquilibrio(ua, 101360.0f));   // 360 Pa in più = 10° in più
}

void test_un_anello_a_regime_da_l_angolo_di_equilibrio() {
  UnAnello ua = unAnelloProva();
  // Quota giusta, nessun errore: il servo va all'angolo della pressione di equilibrio
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 85.0f, passo(ua, 0.07f, 0.07f, 101180.0f));
}

void test_un_anello_p1_troppo_alto_spinge_di_piu() {
  UnAnello ua = unAnelloProva();
  // 1 cm sopra: proporzionale 47500/36 °/m · 0,01 m ≈ 13,2° in più, più un poco di integrale
  const float u = passo(ua, 0.07f, 0.08f, 101000.0f);
  TEST_ASSERT_FLOAT_WITHIN(0.1f, 80.0f + 13.19f + 0.01f, u);
}

void test_un_anello_resta_nei_limiti_e_non_carica_l_integrale() {
  UnAnello ua = unAnelloProva();
  for (int i = 0; i < 1000; i++) passo(ua, 0.07f, 0.15f, 101000.0f);   // 8 cm sopra a lungo: servo fermo a 146
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 146.0f, passo(ua, 0.07f, 0.15f, 101000.0f));
  // appena P1 torna sotto il riferimento l'angolo scende subito: l'integrale non si è caricato oltre il limite
  TEST_ASSERT_TRUE(passo(ua, 0.07f, 0.06f, 101000.0f) < 146.0f - 10.0f);
}

void test_un_anello_feedforward_tagliato_ai_limiti() {
  UnAnello ua = unAnelloProva();
  // pressione voluta irraggiungibile: anche il feedforward da solo resta dentro la corsa del servo
  TEST_ASSERT_FLOAT_WITHIN(1e-3f, 146.0f, passo(ua, 0.07f, 0.07f, 110000.0f));
}

// --- Prefiltro del riferimento (0.3.2): primo ordine, Ts = 30 ms --------------------------------------------
void test_prefiltro_spento_passa_il_riferimento_com_e() {
  Prefiltro pf{0.0f, 0.03f};
  azzera(pf, 0.045f);
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.095f, passo(pf, 0.095f));   // τ = 0: come la 0.3.1, gradino intero subito
}

void test_prefiltro_niente_salto_al_gradino() {
  Prefiltro pf{1.0f, 0.03f};
  azzera(pf, 0.045f);
  const float primo = passo(pf, 0.095f);
  // primo passo: Ts/(τ+Ts) = 0,03/1,03 del gradino di 5 cm, circa 1,5 mm (non 50)
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.045f + 0.05f * 0.03f / 1.03f, primo);
}

void test_prefiltro_dopo_tau_al_63_per_cento_e_poi_arriva() {
  Prefiltro pf{1.0f, 0.03f};
  azzera(pf, 0.0f);
  float r = 0.0f;
  for (int k = 0; k < 33; k++) r = passo(pf, 0.05f);             // circa 1 s
  TEST_ASSERT_FLOAT_WITHIN(0.0015f, 0.05f * 0.632f, r);
  for (int k = 0; k < 300; k++) r = passo(pf, 0.05f);            // altri 9 s
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, 0.05f, r);
  TEST_ASSERT_TRUE(r <= 0.05f);                                  // il primo ordine non supera mai il riferimento
}

void test_prefiltro_azzera_riparte_dal_valore_dato() {
  Prefiltro pf{2.0f, 0.03f};
  azzera(pf, 0.07f);
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.07f, passo(pf, 0.07f));      // già al riferimento: resta fermo
}

// --- Disturbo di prova sul servo (0.3.3) ---------------------------------------------------------------------
void test_disturbo_vale_solo_nella_finestra() {
  Disturbo d;
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.0f, valore(d, 5000));        // mai avviato: niente
  avvia(d, 15.0f, 1000, 2000);
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 15.0f, valore(d, 1000));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 15.0f, valore(d, 2999));
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.0f, valore(d, 3000));        // finita dopo 2 s esatti
}

void test_disturbo_fermato_prima_della_fine() {
  Disturbo d;
  avvia(d, -10.0f, 1000, 5000);
  ferma(d);
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 0.0f, valore(d, 1500));
}

void test_disturbo_regge_il_giro_di_millis() {
  Disturbo d;
  avvia(d, 5.0f, 0xFFFFFF00u, 1000);                             // parte 256 ms prima del giro
  TEST_ASSERT_FLOAT_WITHIN(1e-6f, 5.0f, valore(d, 100));         // dopo il giro: 356 ms dall'inizio
}

// --- Filtro α-β sulla quota (0.3.4) -------------------------------------------------------------------------
constexpr float FOTOGRAMMA_S = 1.0f / 60.0f;

void test_alfa_beta_spento_passa_la_quota_com_e() {
  AlfaBeta ab;                                                   // α = 1, β = 0 di base
  const float quote[] = {0.10f, 0.103f, 0.097f, 0.12f, 0.05f};
  for (float z : quote) TEST_ASSERT_FLOAT_WITHIN(1e-7f, z, passo(ab, z, FOTOGRAMMA_S));
}

void test_alfa_beta_primo_fotogramma_riparte_dalla_misura() {
  AlfaBeta ab{0.5f, 1.0f / 6.0f};
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.08f, passo(ab, 0.08f, FOTOGRAMMA_S));
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.0f, ab.v);
}

void test_alfa_beta_toglie_gran_parte_del_rumore() {
  AlfaBeta ab{0.5f, 1.0f / 6.0f};
  float scartoMax = 0.0f;
  for (int k = 0; k < 300; k++) {
    const float z = 0.10f + (k % 2 == 0 ? 0.002f : -0.002f);     // ±2 mm a ogni fotogramma
    const float x = passo(ab, z, FOTOGRAMMA_S);
    if (k > 100) scartoMax = fmaxf(scartoMax, fabsf(x - 0.10f));
  }
  TEST_ASSERT_TRUE(scartoMax < 0.001f);                          // meno della metà del rumore
}

void test_alfa_beta_insegue_una_rampa_senza_errore_a_regime() {
  AlfaBeta ab{0.5f, 1.0f / 6.0f};
  float x = 0.0f;
  float z = 0.0f;
  for (int k = 0; k < 400; k++) {
    z = 0.05f + 0.01f * k * FOTOGRAMMA_S;                        // 1 cm/s
    x = passo(ab, z, FOTOGRAMMA_S);
  }
  TEST_ASSERT_FLOAT_WITHIN(1e-5f, z, x);
  TEST_ASSERT_FLOAT_WITHIN(1e-4f, 0.01f, ab.v);
}

void test_alfa_beta_riparte_dopo_una_pausa_lunga_o_un_tempo_sbagliato() {
  AlfaBeta ab{0.5f, 1.0f / 6.0f};
  passo(ab, 0.10f, FOTOGRAMMA_S);
  passo(ab, 0.11f, FOTOGRAMMA_S);
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.20f, passo(ab, 0.20f, 0.8f)); // telecamera ferma 0,8 s
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.0f, ab.v);
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.15f, passo(ab, 0.15f, -0.01f));
  azzera(ab);
  TEST_ASSERT_FLOAT_WITHIN(1e-7f, 0.07f, passo(ab, 0.07f, FOTOGRAMMA_S));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_pi_parte_dal_valore_iniziale);
  RUN_TEST(test_pi_proporzionale_piu_integrale);
  RUN_TEST(test_pi_anti_windup_a_fine_corsa);
  RUN_TEST(test_pid_proporzionale_sull_errore);
  RUN_TEST(test_pid_derivata_sulla_misura_niente_colpo_al_cambio_di_riferimento);
  RUN_TEST(test_pid_derivata_filtrata_quando_p1_sale);
  RUN_TEST(test_pid_integrale_corregge_un_errore_costante);
  RUN_TEST(test_on_off_cambia_solo_fuori_dall_isteresi);
  RUN_TEST(test_un_anello_feedforward_sulla_retta);
  RUN_TEST(test_un_anello_a_regime_da_l_angolo_di_equilibrio);
  RUN_TEST(test_un_anello_p1_troppo_alto_spinge_di_piu);
  RUN_TEST(test_un_anello_resta_nei_limiti_e_non_carica_l_integrale);
  RUN_TEST(test_un_anello_feedforward_tagliato_ai_limiti);
  RUN_TEST(test_prefiltro_spento_passa_il_riferimento_com_e);
  RUN_TEST(test_prefiltro_niente_salto_al_gradino);
  RUN_TEST(test_prefiltro_dopo_tau_al_63_per_cento_e_poi_arriva);
  RUN_TEST(test_prefiltro_azzera_riparte_dal_valore_dato);
  RUN_TEST(test_disturbo_vale_solo_nella_finestra);
  RUN_TEST(test_disturbo_fermato_prima_della_fine);
  RUN_TEST(test_disturbo_regge_il_giro_di_millis);
  RUN_TEST(test_alfa_beta_spento_passa_la_quota_com_e);
  RUN_TEST(test_alfa_beta_primo_fotogramma_riparte_dalla_misura);
  RUN_TEST(test_alfa_beta_toglie_gran_parte_del_rumore);
  RUN_TEST(test_alfa_beta_insegue_una_rampa_senza_errore_a_regime);
  RUN_TEST(test_alfa_beta_riparte_dopo_una_pausa_lunga_o_un_tempo_sbagliato);
  return UNITY_END();
}
