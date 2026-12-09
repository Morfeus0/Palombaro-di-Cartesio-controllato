"""Sottofase 5.6: misure real-time dal registro del ponte (età della quota, irregolarità del ciclo, carico della CPU).

Dal registro di una giornata (`dati/<giorno>/<giorno>_bridge.log`, anche `.gz`) prende:
  - righe C (anello esterno, 30 ms, solo in HOLD e TRACKING): età della quota quando arriva all'ESP32 (campo 4), cioè
    il tempo dall'arrivo del fotogramma nel programma della telecamera all'arrivo della riga Z sulla scheda;
  - righe A (una al secondo): scarto massimo del periodo da 10 ms nell'ultimo secondo (campo 8, µs), cicli in ritardo
    (campo 9, contatore dall'avvio: si contano gli aumenti), tempo di calcolo massimo e medio del ciclo (campi 11 e 12, µs; firmware 0.3 in poi).
Il carico della CPU è il tempo di calcolo medio diviso per il periodo dell'anello interno (10 ms).
pc/verifica_firmware.py resta il controllo della 2.5 (solo lo scarto massimo, superato o no); questo dà le
distribuzioni per la relazione.

Ritardo dalla scena al controllore, per i margini (analisi/tempo_reale.m):
  scena → programma 156 ms (pc/latenza.py, 1 novembre) + età della quota + attesa del prossimo passo dell'anello
  esterno (in media mezzo periodo, 15 ms; al peggio un periodo, 30 ms).

Uso:  .venv/bin/python pc/tempo_reale.py dati/2026-12-07/2026-12-07_bridge.log [altri registri…]
"""
from __future__ import annotations

import gzip
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from protocollo import analizza

PERIODO_INTERNO_MS = 10.0
PERIODO_ESTERNO_MS = 30.0
SCENA_PROGRAMMA_MS = 156.0     # pc/latenza.py, 1 novembre, a 60 fps
SOGLIA_SCARTO_US = 1000        # scarti oltre 1 ms: un ciclo davvero spostato (limite della 2.5)


@dataclass(frozen=True)
class Misure:
    eta_ms: np.ndarray          # età della quota, una per riga C
    scarto_us: np.ndarray       # scarto massimo del periodo, uno per secondo
    ritardi: np.ndarray         # cicli in ritardo di più di un periodo, contatore dall'avvio della scheda
    calcolo_max_us: np.ndarray
    calcolo_medio_us: np.ndarray


def apri(percorso: Path):
    if percorso.suffix == ".gz":
        return gzip.open(percorso, "rt", encoding="utf-8", errors="replace")
    return percorso.open(encoding="utf-8", errors="replace")


def leggi(righe) -> Misure:
    """Righe del registro («HH:MM:SS.mmm $…*CS»): tiene solo le C e le A con il controllo giusto."""
    eta: list[float] = []
    a: list[list[float]] = []
    for riga in righe:
        _, _, corpo = riga.rstrip("\n").partition(" ")
        pezzi = analizza(corpo)
        if pezzi is None:
            continue
        tipo, campi = pezzi
        if tipo == "C" and len(campi) == 9:
            eta.append(float(campi[3]))
        elif tipo == "A" and len(campi) == 12:
            a.append([float(campi[i]) for i in (7, 8, 10, 11)])
    tabella = np.array(a, dtype=float).reshape(-1, 4)
    return Misure(np.array(eta), tabella[:, 0], tabella[:, 1], tabella[:, 2], tabella[:, 3])


def percentili(x: np.ndarray, quali=(50, 95, 99)) -> list[float]:
    return [float(np.percentile(x, q)) for q in quali] if x.size else [float("nan")] * len(quali)


def aumenti(contatore: np.ndarray) -> int:
    """Quanto è cresciuto un contatore dall'avvio; quando cala la scheda si è riavviata e riparte da zero."""
    if contatore.size < 2:
        return 0
    passi = np.diff(contatore)
    return int(passi[passi > 0].sum() + contatore[1:][passi < 0].sum())


def ritardo_controllore_ms(eta_ms: float, attesa_ms: float) -> float:
    return SCENA_PROGRAMMA_MS + eta_ms + attesa_ms


def rapporto(m: Misure) -> str:
    if not m.eta_ms.size or not m.scarto_us.size:
        return "Servono righe C (HOLD o TRACKING) e righe A del firmware 0.3 o successivo."
    e50, e95, e99 = percentili(m.eta_ms)
    s50, s99, s999 = percentili(m.scarto_us, (50, 99, 99.9))
    cmax50, cmax99, _ = percentili(m.calcolo_max_us)
    cmed50, cmed95, _ = percentili(m.calcolo_medio_us)
    periodo_us = PERIODO_INTERNO_MS * 1000
    return "\n".join([
        f"Età della quota all'ESP32 ({m.eta_ms.size} righe C): mediana {e50:.0f} ms, 95° perc. {e95:.0f} ms, "
        f"99° perc. {e99:.0f} ms, massimo {m.eta_ms.max():.0f} ms",
        f"Scarto del periodo da 10 ms ({m.scarto_us.size} secondi): mediana {s50:.0f} µs, 99° perc. {s99:.0f} µs, "
        f"99,9° perc. {s999:.0f} µs; secondi con uno scarto oltre 1 ms: {int((m.scarto_us > SOGLIA_SCARTO_US).sum())}; "
        f"cicli in ritardo nel registro: {aumenti(m.ritardi)}",
        f"Tempo di calcolo del ciclo: massimo per secondo mediana {cmax50 / 1000:.2f} ms, 99° perc. "
        f"{cmax99 / 1000:.2f} ms, peggiore {m.calcolo_max_us.max() / 1000:.2f} ms; medio mediana "
        f"{cmed50 / 1000:.2f} ms (carico {100 * cmed50 / periodo_us:.0f} %), 95° perc. {cmed95 / 1000:.2f} ms",
        f"Secondi con un ciclo più lungo del periodo (calcolo massimo > 10 ms): "
        f"{int((m.calcolo_max_us > periodo_us).sum())}",
        f"Ritardo dalla scena al controllore: tipico {ritardo_controllore_ms(e50, PERIODO_ESTERNO_MS / 2):.0f} ms "
        f"(156 + età mediana + 15), sfavorevole {ritardo_controllore_ms(e95, PERIODO_ESTERNO_MS):.0f} ms "
        f"(156 + età al 95° perc. + 30)",
    ])


def main(argomenti: list[str]) -> int:
    if not argomenti:
        print(__doc__)
        return 2
    tutte: list[str] = []
    for nome in argomenti:
        with apri(Path(nome)) as f:
            tutte.extend(f)
    print(rapporto(leggi(tutte)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
