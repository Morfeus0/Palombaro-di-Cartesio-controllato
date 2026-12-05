"""A che comando del servo chiudere il circuito, a qualsiasi quota (5 dicembre, Platania, circa 750 m).

Il circuito (siringa, bottiglia piccola, bottiglia G) si chiude infilando il tubo A con il servo fermo a un comando:
in quell'istante dentro c'è la pressione della stanza. Da lì ogni grado verso 146 spinge aria e alza la pressione
di circa 36 Pa a Roma (meno in montagna: Boyle, scala con la pressione assoluta).

P1 invece si stacca dal fondo a una pressione **assoluta** (la soglia p0): dipende da quanta aria ha dentro, non
da dove si trova il banco. Quindi a ogni sessione, e a ogni cambio di tempo o di quota, il comando di chiusura va
scelto in modo che la fascia di lavoro stia dentro la corsa del servo:

  da p0 − 0,5 kPa (sotto la soglia, per staccarlo dal fondo)
  a  p0 + 2,0 kPa (CALIBRAZIONE spinge 1,5 kPa sopra la partenza; HOLD a 17 cm chiede circa +1,7 kPa)

Se non ci sta, nessun comando di chiusura basta: P1 va ritarato. Obiettivo della taratura: soglia circa 0,75 kPa
sotto la stanza, cioè P1 appena pesante (a circuito aperto resta sul fondo) e circuito chiuso vicino al centro 91.

Uso:  .venv/bin/python pc/chiusura.py --stanza 93.66 --soglia 99.12 [--pa-grado 33]
      (stanza: riga «# stanza» del firmware 0.3.1 o tubo A staccato; soglia: p0 della CALIBRAZIONE, in kPa)
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass

SERVO_MIN = 26                  # limiti del firmware (siringa.h), provati al banco il 5 dicembre
SERVO_MAX = 156
CENTRO = 91                     # centro meccanico (croce in fase a 91, 5 dicembre)
PA_GRADO_ROMA = 36.0            # tabella comando → pressione, Roma (1 e 5 novembre)
STANZA_ROMA_PA = 101500.0
SOTTO_PA = 500.0                # fascia di lavoro sotto la soglia di P1
SOPRA_PA = 2000.0               # ... e sopra
OBIETTIVO_PA = -(SOPRA_PA - SOTTO_PA) / 2   # soglia − stanza che mette la fascia al centro della corsa: −750 Pa


@dataclass(frozen=True)
class Esito:
    comando: int                # a che comando chiudere il circuito
    comando_basso: float        # comando che dà soglia − 0,5 kPa
    comando_alto: float         # comando che dà soglia + 2,0 kPa
    ok: bool
    sposta_pa: float            # di quanto deve cambiare la soglia di P1 (0 se va bene; < 0: deve scendere)


def pa_per_grado(stanza_pa: float, misurato: float | None = None) -> float:
    """Pendenza comando → pressione: quella misurata (4.7, K,G) se c'è, altrimenti Roma scalata con la stanza."""
    return misurato if misurato is not None else PA_GRADO_ROMA * stanza_pa / STANZA_ROMA_PA


def chiusura(stanza_pa: float, soglia_pa: float, k: float | None = None) -> Esito:
    k = pa_per_grado(stanza_pa) if k is None else k
    basso = (soglia_pa - SOTTO_PA - stanza_pa) / k        # gradi dalla chiusura alla fine bassa della fascia
    alto = (soglia_pa + SOPRA_PA - stanza_pa) / k
    corsa = SERVO_MAX - SERVO_MIN
    ok = alto <= corsa and basso >= -corsa
    centrato = CENTRO - (basso + alto) / 2                # fascia al centro della corsa
    minimo, massimo = max(SERVO_MIN, SERVO_MIN - basso), min(SERVO_MAX, SERVO_MAX - alto)
    scelto = min(max(centrato, minimo), massimo) if ok else centrato
    comando = int(round(min(max(scelto, SERVO_MIN), SERVO_MAX)))
    if ok:
        sposta = 0.0
    elif alto > corsa:
        sposta = corsa * k - SOPRA_PA - (soglia_pa - stanza_pa)
    else:
        sposta = SOTTO_PA - corsa * k - (soglia_pa - stanza_pa)
    return Esito(comando, comando + basso, comando + alto, ok, sposta)


def verdetto(e: Esito) -> str:
    if e.ok:
        return (f"Chiudi il circuito a {e.comando}: servo a {e.comando} con il tubo A staccato, poi infila il tubo. "
                f"Fascia di lavoro fra i comandi {e.comando_basso:.0f} e {e.comando_alto:.0f}.")
    kpa = abs(e.sposta_pa) / 1000
    if e.sposta_pa < 0:
        return (f"P1 troppo leggero: la soglia deve scendere di almeno {kpa:.1f} kPa. "
                "Più acqua dentro (meno aria) o un po' di rame; obiettivo: soglia 0,75 kPa sotto la stanza.")
    return (f"P1 troppo pesante: la soglia deve salire di almeno {kpa:.1f} kPa. "
            "Meno acqua dentro (più aria) o meno rame; obiettivo: soglia 0,75 kPa sotto la stanza.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Comando di chiusura del circuito per la stanza e il P1 di oggi.")
    parser.add_argument("--stanza", type=float, required=True, help="pressione della stanza, kPa")
    parser.add_argument("--soglia", type=float, required=True, help="soglia di P1 (p0 della CALIBRAZIONE), kPa")
    parser.add_argument("--pa-grado", type=float, default=None, help="Pa per grado misurati (4.7); se no, stimati")
    a = parser.parse_args()
    if not (70 <= a.stanza <= 110 and 70 <= a.soglia <= 110):
        parser.error("stanza e soglia vanno in kPa, fra 70 e 110")
    if a.pa_grado is not None and not 5 <= a.pa_grado <= 500:
        parser.error("--pa-grado fra 5 e 500")
    stanza, soglia = a.stanza * 1000, a.soglia * 1000
    k = pa_per_grado(stanza, a.pa_grado)
    print(f"stanza {a.stanza:.2f} kPa, soglia di P1 {a.soglia:.2f} kPa ({(soglia - stanza) / 1000:+.2f}), {k:.1f} Pa/°")
    print(verdetto(chiusura(stanza, soglia, k)))


if __name__ == "__main__":
    main()
